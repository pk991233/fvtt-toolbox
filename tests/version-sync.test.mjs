import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  MODULE_IDS, OWNER, PUBLISHED_SNAPSHOT, SyncError,
  createClient, fetchModule, formatStepSummary, mergePrevious, repositoryUrl, runCli, syncModules
} from "../scripts/sync-modules.mjs";

const NOW = "2026-12-18T00:17:00.000Z";
const BEFORE = "2026-12-17T00:17:00.000Z";
const OLDER = "2026-12-16T00:17:00.000Z";
const apiLatest = id => "https://api.github.com/repos/" + OWNER + "/" + id + "/releases/latest";
const repoUrl = id => "https://github.com/" + OWNER + "/" + id;
const latestManifest = id => repoUrl(id) + "/releases/latest/download/module.json";
const rawMain = id => "https://raw.githubusercontent.com/" + OWNER + "/" + id + "/main/module.json";
const httpError = status => new SyncError("HTTP_" + status, status);

function fixture(id, {
  version = "1.2.3",
  canonical = latestManifest(id),
  rawDownload = false
} = {}) {
  const tag = "v" + version;
  const source = repoUrl(id) + "/releases/download/" + tag + "/module.json";
  const zip = rawDownload
    ? "https://raw.githubusercontent.com/" + OWNER + "/" + id + "/main/downloads/" + id + "-v" + version + ".zip"
    : repoUrl(id) + "/releases/download/" + tag + "/" + id + ".zip";
  const manifest = {
    id, version, manifest: canonical, download: zip,
    compatibility: { minimum: "13", verified: "13.351", maximum: "13" },
    relationships: { systems: [{ id: "dnd5e", compatibility: { minimum: "5.0.0", verified: "5.3.3" } }] }
  };
  const release = {
    tag_name: tag, draft: false, prerelease: false, published_at: BEFORE,
    html_url: repoUrl(id) + "/releases/tag/" + tag,
    assets: [
      { name: "module.json", state: "uploaded", size: 1000, browser_download_url: source },
      { name: id + ".zip", state: "uploaded", size: 8000,
        browser_download_url: repoUrl(id) + "/releases/download/" + tag + "/" + id + ".zip" }
    ]
  };
  const json = new Map([
    [apiLatest(id), release], [source, manifest], [canonical, manifest],
    [latestManifest(id), manifest]
  ]);
  return { id, release, manifest, json, zip, source };
}

function fakeClient(fixtures = [], { extraJson = [], zipFailures = [] } = {}) {
  const values = new Map(fixtures.flatMap(item => [...item.json]).concat(extraJson));
  const failures = new Map(zipFailures);
  const calls = [];
  return {
    calls,
    async json(url) {
      calls.push({ type: "json", url });
      const value = values.get(url);
      if (value instanceof Error) throw value;
      if (value === undefined) throw httpError(404);
      return structuredClone(value);
    },
    async zip(url) {
      calls.push({ type: "zip", url });
      if (failures.has(url)) throw failures.get(url);
      if (!fixtures.some(item => item.zip === url)) throw httpError(404);
    }
  };
}

function seed(id, version, checkedAt = OLDER, overrides = {}) {
  return {
    id, repository: OWNER + "/" + id, version,
    manifestUrl: latestManifest(id),
    downloadUrl: repoUrl(id) + "/releases/download/v" + version + "/" + id + ".zip",
    releaseUrl: repoUrl(id) + "/releases/tag/v" + version,
    publishedAt: OLDER, source: "release", sourceRef: "v" + version,
    sourceManifestUrl: repoUrl(id) + "/releases/download/v" + version + "/module.json",
    compatibility: { foundry: { minimum: "13" }, systems: [] },
    checkedAt, attemptedAt: checkedAt, syncStatus: "ok", syncWarnings: [],
    ...overrides
  };
}

test("published release wins when the canonical main manifest is ahead", async () => {
  const id = "optional-damage";
  const f = fixture(id, { version: "1.0.0", canonical: rawMain(id), rawDownload: true });
  f.json.set(rawMain(id), { ...f.manifest, version: "9.0.0" });
  const client = fakeClient([f]);
  const result = await fetchModule(id, client, NOW);
  assert.equal(result.version, "1.0.0");
  assert.equal(result.sourceRef, "v1.0.0");
  assert.equal(result.manifestUrl, latestManifest(id));
  assert.equal(result.downloadUrl, f.zip);
  assert.deepEqual(result.syncWarnings, ["CANONICAL_MANIFEST_FALLBACK"]);
  assert.ok(client.calls.some(call => call.type === "json" && call.url === latestManifest(id)));
  assert.ok(client.calls.some(call => call.type === "zip" && call.url === f.zip));
});

test("a broken latest alias falls back to the already verified pinned manifest", async () => {
  const f = fixture("shared-token-turns");
  f.json.set(latestManifest(f.id), httpError(404));
  const result = await fetchModule(f.id, fakeClient([f]), NOW);
  assert.equal(result.manifestUrl, f.source);
  assert.equal(result.syncStatus, "ok");
  assert.deepEqual(result.syncWarnings, ["CANONICAL_MANIFEST_FALLBACK", "PINNED_INSTALL_MANIFEST"]);
});

test("a newer manifest at the latest alias is not substituted for the fetched release", async () => {
  const id = "optional-damage";
  const f = fixture(id, { canonical: rawMain(id), rawDownload: true });
  f.json.set(rawMain(id), { ...f.manifest, version: "1.3.0" });
  f.json.set(latestManifest(id), { ...f.manifest, version: "1.3.0" });
  const result = await fetchModule(id, fakeClient([f]), NOW);
  assert.equal(result.version, "1.2.3");
  assert.equal(result.manifestUrl, f.source);
});

test("the release latest download alias is resolved to an uploaded ZIP asset", async () => {
  const f = fixture("reusable-spell-zones");
  f.manifest.download = repoUrl(f.id) + "/releases/latest/download/" + f.id + ".zip";
  const result = await fetchModule(f.id, fakeClient([f]), NOW);
  assert.equal(result.downloadUrl, f.zip);
});

test("a release with no uploaded manifest is rejected", async () => {
  const f = fixture("dnd5e-rules-qol");
  f.release.assets[0].state = "starter";
  await assert.rejects(fetchModule(f.id, fakeClient([f]), NOW), { code: "MISSING_MANIFEST_ASSET" });
});

test("missing ZIP asset retains the last successful version instead of advertising it", async () => {
  const f = fixture("reusable-spell-zones");
  f.release.assets = f.release.assets.filter(asset => asset.name === "module.json");
  const previous = { modules: { [f.id]: seed(f.id, "1.1.0") } };
  const result = await syncModules({ previous, client: fakeClient([f]), now: NOW, ids: [f.id] });
  const item = result.snapshot.modules[f.id];
  assert.equal(item.version, "1.1.0");
  assert.equal(item.checkedAt, OLDER);
  assert.equal(item.attemptedAt, NOW);
  assert.equal(item.syncStatus, "stale");
  assert.equal(item.syncError, "MISSING_ZIP_ASSET");
  assert.equal(result.successCount, 0);
});

test("all seven modules retain their baseline on release 404 without using main", async t => {
  for (const id of MODULE_IDS) {
    await t.test(id, async () => {
      const f = fixture(id, { version: "99.0.0", canonical: rawMain(id), rawDownload: true });
      f.json.set(apiLatest(id), httpError(404));
      const client = fakeClient([f]);
      const previous = { modules: { [id]: seed(id, "1.1.0") } };
      const result = await syncModules({ previous, client, now: NOW, ids: [id] });
      const item = result.snapshot.modules[id];
      assert.equal(item.version, "1.1.0");
      assert.equal(item.source, "release");
      assert.equal(item.checkedAt, OLDER);
      assert.equal(item.attemptedAt, NOW);
      assert.equal(item.syncStatus, "stale");
      assert.equal(item.syncError, "NO_PUBLISHED_RELEASE");
      assert.deepEqual(client.calls, [{ type: "json", url: apiLatest(id) }]);
    });
  }
});

test("draft, prerelease and mismatched release tags cannot become latest versions", async t => {
  for (const mode of ["draft", "prerelease", "mismatch"]) {
    await t.test(mode, async () => {
      const f = fixture("region-control-extensions");
      if (mode === "mismatch") f.release.tag_name = "v9.0.0";
      else f.release[mode] = true;
      await assert.rejects(fetchModule(f.id, fakeClient([f]), NOW), {
        code: mode === "mismatch" ? "RELEASE_VERSION_MISMATCH" : "NOT_A_PUBLISHED_RELEASE"
      });
    });
  }
});

test("raw Optional Damage ZIP must be reachable even when release metadata exists", async () => {
  const f = fixture("optional-damage", { canonical: rawMain("optional-damage"), rawDownload: true });
  const client = fakeClient([f], { zipFailures: [[f.zip, httpError(404)]] });
  await assert.rejects(fetchModule(f.id, client, NOW), { code: "HTTP_404" });
  assert.ok(client.calls.some(call => call.type === "zip" && call.url === f.zip));
});

test("partial failure preserves the newest deployed metadata and local manual testing state", async () => {
  const failedId = "shared-token-turns";
  const succeededId = "fvtt-google-sheet-sync";
  const f = fixture(succeededId);
  const previous = {
    schemaVersion: 1,
    modules: {
      [failedId]: seed(failedId, "0.1.1", OLDER, {
        testing: { status: "pending", notes: "Waiting for Foundry test" }
      }),
      [succeededId]: seed(succeededId, "1.0.0", OLDER, {
        syncError: "HTTP_503", validation: { packageHttpChecked: false }
      })
    }
  };
  const published = { modules: {
    [failedId]: seed(failedId, "0.1.2", BEFORE, {
      testing: { status: "passed", notes: "Public data must not overwrite this field" }
    })
  } };
  const original = structuredClone(previous);
  const result = await syncModules({
    previous, published, now: NOW, ids: [failedId, succeededId],
    client: fakeClient([f], { extraJson: [[apiLatest(failedId), httpError(503)]] })
  });
  assert.equal(result.successCount, 1);
  assert.equal(result.failures.length, 1);
  assert.equal(result.snapshot.modules[failedId].version, "0.1.2");
  assert.equal(result.snapshot.modules[failedId].checkedAt, BEFORE);
  assert.equal(result.snapshot.modules[failedId].attemptedAt, NOW);
  assert.equal(result.snapshot.modules[failedId].syncStatus, "stale");
  assert.deepEqual(result.snapshot.modules[failedId].testing, previous.modules[failedId].testing);
  assert.equal(result.snapshot.modules[succeededId].version, "1.2.3");
  assert.equal(result.snapshot.modules[succeededId].checkedAt, NOW);
  assert.equal(result.snapshot.modules[succeededId].syncError, undefined);
  assert.deepEqual(result.snapshot.modules[succeededId].validation, { packageHttpChecked: false });
  assert.deepEqual(previous, original);
});

test("untrusted public fields and another repository's URLs cannot overwrite the seed", () => {
  const id = "reusable-spell-zones";
  const previous = { modules: { [id]: seed(id, "0.9.7") } };
  const published = { modules: { [id]: seed(id, "99.0.0", BEFORE, {
    downloadUrl: "https://github.com/other-owner/malware/releases/download/v1/package.zip",
    description: "<script>alert(1)</script>"
  }) } };
  const result = mergePrevious(previous, published);
  assert.equal(result.modules[id].version, "0.9.7");
  assert.equal(result.modules[id].description, undefined);
  published.modules[id] = seed(id, "1.0.0", BEFORE, {
    description: "<script>alert(1)</script>",
    compatibility: {
      foundry: { minimum: "13", verified: "<img>" },
      systems: [{ id: "<script>", verified: "1" }, { id: "dnd5e", verified: "5.3.3" }]
    }
  });
  const clean = mergePrevious(previous, published).modules[id];
  assert.equal(clean.version, "1.0.0");
  assert.equal(clean.description, undefined);
  assert.deepEqual(clean.compatibility, {
    foundry: { minimum: "13" }, systems: [{ id: "dnd5e", verified: "5.3.3" }]
  });
  published.modules[id].source = "repository-package";
  assert.equal(mergePrevious(previous, published).modules[id].version, "0.9.7");
});

test("step summary lists all seven results without importing unsafe markup or links", () => {
  const snapshot = { modules: Object.fromEntries(MODULE_IDS.map(id => [id, seed(id, "1.2.3")])) };
  const first = snapshot.modules[MODULE_IDS[0]];
  first.syncStatus = "stale";
  first.syncError = "HTTP_404";
  first.version = "1.2.3 | <script>alert(1)</script>";
  first.downloadUrl = "https://evil.example/payload.zip";
  first.testing = { status: "passed" };
  const summary = formatStepSummary(snapshot);
  for (const id of MODULE_IDS) assert.ok(summary.includes("[" + id + "]("));
  assert.ok(summary.includes("stale (HTTP\\_404)"));
  assert.ok(summary.includes(OLDER));
  assert.ok(summary.includes(latestManifest(MODULE_IDS[1])));
  assert.ok(summary.includes(snapshot.modules[MODULE_IDS[1]].downloadUrl));
  assert.ok(summary.includes(snapshot.modules[MODULE_IDS[1]].releaseUrl));
  assert.ok(summary.includes("&#124; &lt;script&gt;"));
  assert.ok(!summary.includes("<script>"));
  assert.ok(!summary.includes("evil.example"));
  assert.ok(!summary.includes("passed"));
});

test("a first-run failure is unavailable, and exception messages do not enter JSON", async () => {
  const id = "region-control-extensions";
  const result = await syncModules({
    now: NOW, ids: [id],
    client: { async json() { throw new Error("Secret-bearing transport detail"); } }
  });
  const value = result.snapshot.modules[id];
  assert.equal(value.syncStatus, "unavailable");
  assert.equal(value.checkedAt, undefined);
  assert.equal(value.version, undefined);
  assert.equal(value.syncError, "FETCH_FAILED");
  assert.ok(!JSON.stringify(result.snapshot).includes("Secret-bearing"));
});

test("manifest URLs with external hosts, credentials or unexpected ports are rejected", async t => {
  for (const url of [
    "javascript:alert(1)",
    "https://evil.example/optional-damage/module.json",
    "https://user:secret@github.com/pk991233/optional-damage/main/module.json",
    "https://github.com:444/pk991233/optional-damage/main/module.json"
  ]) {
    await t.test(url.replace("user:secret", "credentials"), () => {
      assert.throws(() => repositoryUrl(url, "optional-damage", "manifest"), SyncError);
    });
  }
});

test("API token is never forwarded to a release CDN redirect", async () => {
  const calls = [];
  const client = createClient({
    token: "test-token",
    async fetchImpl(url, options) {
      calls.push({ url, headers: options.headers });
      if (url.startsWith("https://api.github.com/")) {
        return new Response(null, { status: 302, headers: {
          location: "https://release-assets.githubusercontent.com/example/file?signature=fixture"
        } });
      }
      return Response.json({ safe: true });
    }
  });
  assert.deepEqual(await client.json(apiLatest("optional-damage")), { safe: true });
  assert.equal(calls[0].headers.Authorization, "Bearer test-token");
  assert.equal(calls[1].headers.Authorization, undefined);
});

test("redirects to unrelated hosts are blocked before fetching them", async () => {
  let calls = 0;
  const client = createClient({ async fetchImpl() {
    calls++;
    return new Response(null, { status: 302, headers: { location: "https://evil.example/payload" } });
  } });
  await assert.rejects(client.json(rawMain("optional-damage")), { code: "UNSAFE_FETCH_URL" });
  assert.equal(calls, 1);
});

test("ZIP probe requests only its signature and cancels a larger response stream", async () => {
  let canceled = false;
  let observedRange;
  const client = createClient({ async fetchImpl(url, options) {
    observedRange = options.headers.Range;
    return new Response(new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([0x50, 0x4b]));
        controller.enqueue(new Uint8Array([0x03, 0x04, 0xff, 0xff]));
      },
      cancel() { canceled = true; }
    }), { status: 206 });
  } });
  await client.zip(fixture("optional-damage").zip);
  assert.equal(observedRange, "bytes=0-3");
  assert.equal(canceled, true);
});

test("a 200 HTML error page is not accepted as a ZIP", async () => {
  const client = createClient({
    async fetchImpl() { return new Response("<html>Not found</html>", { status: 200 }); }
  });
  await assert.rejects(client.zip(fixture("optional-damage").zip), { code: "NOT_A_ZIP" });
});

test("JSON responses have a size bound", async () => {
  const client = createClient({
    async fetchImpl() { return new Response(" ".repeat(2 * 1024 * 1024 + 1)); }
  });
  await assert.rejects(client.json(apiLatest("optional-damage")), { code: "JSON_TOO_LARGE" });
});

test("CLI leaves the seed unchanged when both the deployed snapshot and a source are unavailable", async t => {
  const directory = await mkdtemp(join(tmpdir(), "fvtt-version-sync-"));
  const output = join(directory, "modules.json");
  const original = JSON.stringify({ schemaVersion: 1, modules: {
    "shared-token-turns": seed("shared-token-turns", "0.1.1")
  } }) + "\n";
  await writeFile(output, original);
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 404 }));
  t.mock.method(console, "warn", () => {});
  try {
    await assert.rejects(runCli(["--output", output]), { code: "CANNOT_PRESERVE_PUBLISHED_SNAPSHOT" });
    assert.equal(await readFile(output, "utf8"), original);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("a malformed deployed entry cannot silently restore an older seed on source failure", async t => {
  const directory = await mkdtemp(join(tmpdir(), "fvtt-version-sync-"));
  const output = join(directory, "modules.json");
  const failedId = "shared-token-turns";
  const original = JSON.stringify({ schemaVersion: 1, modules: {
    [failedId]: seed(failedId, "0.1.1")
  } }) + "\n";
  await writeFile(output, original);
  const fixtures = MODULE_IDS.filter(id => id !== failedId).map(id => fixture(id));
  const values = new Map(fixtures.flatMap(f => [...f.json]));
  t.mock.method(globalThis, "fetch", async url => {
    if (url === PUBLISHED_SNAPSHOT) return Response.json({ schemaVersion: 1, modules: {} });
    if (url === apiLatest(failedId)) return new Response(null, { status: 503 });
    if (values.has(url)) return Response.json(values.get(url));
    if (fixtures.some(f => f.zip === url)) return new Response(new Uint8Array([0x50, 0x4b, 3, 4]));
    return new Response(null, { status: 404 });
  });
  t.mock.method(console, "warn", () => {});
  try {
    await assert.rejects(runCli(["--output", output]), { code: "CANNOT_PRESERVE_PUBLISHED_SNAPSHOT" });
    assert.equal(await readFile(output, "utf8"), original);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
