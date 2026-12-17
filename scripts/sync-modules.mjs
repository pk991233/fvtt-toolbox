import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const OWNER = "pk991233";
export const MODULE_IDS = Object.freeze([
  "optional-damage",
  "reusable-spell-zones",
  "dnd5e-rules-qol",
  "region-control-extensions",
  "minion-auto-combat",
  "shared-token-turns",
  "fvtt-google-sheet-sync"
]);
export const PUBLISHED_SNAPSHOT = "https://pk991233.github.io/fvtt-toolbox/data/modules.json";
const API = "https://api.github.com";
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const VERSION = /^\d+(?:\.\d+){0,3}(?:[-+][A-Za-z0-9][A-Za-z0-9.-]*)?$/;
const PUBLIC_HOSTS = new Set([
  "api.github.com", "github.com", "raw.githubusercontent.com",
  "release-assets.githubusercontent.com", "objects.githubusercontent.com",
  "github-releases.githubusercontent.com", "pk991233.github.io"
]);
const METADATA_KEYS = Object.freeze([
  "id", "repository", "version", "manifestUrl", "downloadUrl", "releaseUrl",
  "publishedAt", "source", "sourceRef", "sourceManifestUrl", "compatibility",
  "checkedAt", "attemptedAt", "syncStatus", "syncError", "syncWarnings"
]);

export class SyncError extends Error {
  constructor(code, status) {
    super(code);
    this.name = "SyncError";
    this.code = code;
    this.status = status;
  }
}

function fail(code) {
  throw new SyncError(code);
}

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function iso(value) {
  return typeof value === "string" && Number.isFinite(Date.parse(value))
    ? new Date(value).toISOString() : null;
}

function cleanVersion(value, required = false) {
  if (typeof value === "string" && value.length <= 80 && VERSION.test(value)) return value;
  if (required) fail("INVALID_VERSION");
  return null;
}

export function repositoryUrl(value, id, kind) {
  let url;
  try { url = new URL(value); } catch { fail("INVALID_URL"); }
  if (url.protocol !== "https:" || url.port || url.username || url.password || url.search || url.hash) {
    fail("UNSAFE_URL");
  }
  if (!["github.com", "raw.githubusercontent.com"].includes(url.hostname)) fail("UNSAFE_URL");
  const pieces = url.pathname.split("/").filter(Boolean);
  if (pieces[0] !== OWNER || pieces[1] !== id) fail("WRONG_REPOSITORY");
  if (kind === "manifest" && !url.pathname.endsWith("/module.json")) fail("INVALID_MANIFEST_URL");
  if (kind === "download" && !url.pathname.toLowerCase().endsWith(".zip")) fail("INVALID_DOWNLOAD_URL");
  if (kind === "release" && (url.hostname !== "github.com" || !url.pathname.includes("/releases"))) {
    fail("INVALID_RELEASE_URL");
  }
  return url.href;
}

function compatibility(manifest) {
  const range = input => Object.fromEntries(["minimum", "verified", "maximum"]
    .map(key => [key, cleanVersion(input?.[key])])
    .filter(([, value]) => value !== null));
  return {
    foundry: range(manifest.compatibility),
    systems: (Array.isArray(manifest.relationships?.systems) ? manifest.relationships.systems : [])
      .filter(system => typeof system.id === "string" && /^[a-z0-9_-]{1,80}$/i.test(system.id))
      .map(system => ({ id: system.id, ...range(system.compatibility) }))
  };
}

function assertManifest(manifest, id) {
  if (!isRecord(manifest) || manifest.id !== id) fail("MANIFEST_ID_MISMATCH");
  cleanVersion(manifest.version, true);
  repositoryUrl(manifest.manifest, id, "manifest");
  repositoryUrl(manifest.download, id, "download");
  return manifest;
}

function sameVersion(left, right) {
  return String(left).replace(/^v(?=\d)/i, "") === String(right).replace(/^v(?=\d)/i, "");
}

/**
 * The token is sent only to api.github.com. Public downloads and redirects
 * never receive it. Bounded redirects also avoid following manifest URLs to
 * unrelated hosts. The injected fetch function keeps failure tests offline.
 */
export function createClient({ fetchImpl = globalThis.fetch, token = "", timeoutMs = 20000 } = {}) {
  async function request(input, { range = false } = {}) {
    let url = new URL(input);
    for (let count = 0; count <= 5; count++) {
      if (url.protocol !== "https:" || url.port || url.username || url.password || !PUBLIC_HOSTS.has(url.hostname)) {
        fail("UNSAFE_FETCH_URL");
      }
      const headers = { "User-Agent": "fvtt-toolbox-version-sync" };
      if (url.hostname === "api.github.com") {
        headers.Accept = "application/vnd.github+json";
        headers["X-GitHub-Api-Version"] = "2022-11-28";
        if (token) headers.Authorization = "Bearer " + token;
      }
      if (range) headers.Range = "bytes=0-3";
      const response = await fetchImpl(url.href, {
        headers, redirect: "manual", signal: AbortSignal.timeout(timeoutMs)
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        await response.body?.cancel();
        if (!location || count === 5) fail("REDIRECT_LIMIT");
        url = new URL(location, url);
        continue;
      }
      if (!response.ok) {
        await response.body?.cancel();
        throw new SyncError("HTTP_" + response.status, response.status);
      }
      return response;
    }
    fail("REDIRECT_LIMIT");
  }

  async function json(url) {
    const response = await request(url);
    const reader = response.body?.getReader();
    if (!reader) fail("EMPTY_RESPONSE");
    let size = 0;
    const chunks = [];
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_JSON_BYTES) fail("JSON_TOO_LARGE");
        chunks.push(value);
      }
    } finally {
      await reader.cancel();
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString("utf8").replace(/^\uFEFF/, ""));
    } catch {
      fail("INVALID_JSON");
    }
  }

  async function zip(url) {
    const response = await request(url, { range: true });
    const reader = response.body?.getReader();
    if (!reader) fail("EMPTY_ZIP");
    let prefix = Buffer.alloc(0);
    try {
      while (prefix.length < 4) {
        const { done, value } = await reader.read();
        if (done) break;
        prefix = Buffer.concat([prefix, Buffer.from(value).subarray(0, 4 - prefix.length)]);
      }
    } finally {
      await reader.cancel();
    }
    if (prefix.length !== 4 || prefix[0] !== 0x50 || prefix[1] !== 0x4b
      || !((prefix[2] === 3 && prefix[3] === 4) || (prefix[2] === 5 && prefix[3] === 6))) {
      fail("NOT_A_ZIP");
    }
  }
  return { json, zip };
}

function uploadedAssets(release) {
  return (Array.isArray(release.assets) ? release.assets : [])
    .filter(asset => asset.state === "uploaded" && Number(asset.size) > 0);
}

function matchingReleaseAsset(download, assets, id) {
  const url = new URL(download);
  if (url.hostname === "raw.githubusercontent.com") return null;
  const exact = assets.find(asset => asset.browser_download_url === download);
  if (exact) return exact;
  const latestPrefix = "/" + OWNER + "/" + id + "/releases/latest/download/";
  if (url.pathname.startsWith(latestPrefix)) {
    const name = decodeURIComponent(url.pathname.slice(latestPrefix.length));
    return assets.find(asset => asset.name === name) || fail("MISSING_ZIP_ASSET");
  }
  fail("MISSING_ZIP_ASSET");
}

async function fromRelease(id, release, client, now) {
  if (!isRecord(release) || release.draft || release.prerelease || !iso(release.published_at)) {
    fail("NOT_A_PUBLISHED_RELEASE");
  }
  const assets = uploadedAssets(release);
  const asset = assets.find(item => item.name === "module.json");
  if (!asset) fail("MISSING_MANIFEST_ASSET");
  const sourceManifestUrl = repositoryUrl(asset.browser_download_url, id, "manifest");
  const manifest = assertManifest(await client.json(sourceManifestUrl), id);
  if (!sameVersion(release.tag_name, manifest.version)) fail("RELEASE_VERSION_MISMATCH");
  const declaredDownload = repositoryUrl(manifest.download, id, "download");
  const zipAsset = matchingReleaseAsset(declaredDownload, assets, id);
  const downloadUrl = zipAsset
    ? repositoryUrl(zipAsset.browser_download_url, id, "download") : declaredDownload;
  // Includes raw-hosted Optional Damage packages; a version field alone is insufficient.
  await client.zip(downloadUrl);

  const canonical = repositoryUrl(manifest.manifest, id, "manifest");
  const warnings = [];
  let manifestUrl = canonical;
  const checkPublishedManifest = async url => {
    const current = assertManifest(await client.json(url), id);
    if (!sameVersion(current.version, manifest.version) || current.download !== manifest.download) {
      fail("CANONICAL_MANIFEST_DRIFT");
    }
  };
  if (canonical !== sourceManifestUrl) {
    try {
      await checkPublishedManifest(canonical);
    } catch {
      // The current main branch can contain an unreleased version. The latest
      // release asset is checked before use. If that alias is unavailable too,
      // the already-read, pinned release asset remains a working install URL.
      const latestManifest = "https://github.com/" + OWNER + "/" + id + "/releases/latest/download/module.json";
      manifestUrl = sourceManifestUrl;
      if (latestManifest !== canonical) {
        try {
          await checkPublishedManifest(latestManifest);
          manifestUrl = latestManifest;
        } catch {
          // sourceManifestUrl was read and validated above.
        }
      }
      warnings.push("CANONICAL_MANIFEST_FALLBACK");
      if (manifestUrl === sourceManifestUrl) warnings.push("PINNED_INSTALL_MANIFEST");
    }
  }
  return {
    id, repository: OWNER + "/" + id, version: manifest.version, manifestUrl,
    downloadUrl, releaseUrl: repositoryUrl(release.html_url, id, "release"),
    publishedAt: iso(release.published_at), source: "release", sourceRef: release.tag_name,
    sourceManifestUrl, compatibility: compatibility(manifest), checkedAt: now,
    attemptedAt: now, syncStatus: "ok", syncWarnings: warnings
  };
}

export async function fetchModule(id, client, now) {
  if (!MODULE_IDS.includes(id)) fail("UNKNOWN_MODULE");
  let release;
  try {
    release = await client.json(API + "/repos/" + OWNER + "/" + id + "/releases/latest");
  } catch (error) {
    if (error.status !== 404) throw error;
    // All listed modules use formal releases. A missing release must never
    // promote an unpublished main-branch version, including Optional Damage.
    fail("NO_PUBLISHED_RELEASE");
  }
  return fromRelease(id, release, client, now);
}

function safeMetadata(entry, id) {
  try {
    if (!isRecord(entry) || entry.id !== id || entry.repository !== OWNER + "/" + id) return null;
    cleanVersion(entry.version, true);
    repositoryUrl(entry.manifestUrl, id, "manifest");
    repositoryUrl(entry.downloadUrl, id, "download");
    repositoryUrl(entry.releaseUrl, id, "release");
    if (!iso(entry.checkedAt) || entry.source !== "release") return null;
    if (typeof entry.sourceRef !== "string" || !/^[A-Za-z0-9._/-]{1,128}$/.test(entry.sourceRef)) return null;
    if (entry.sourceManifestUrl) repositoryUrl(entry.sourceManifestUrl, id, "manifest");
    const clean = Object.fromEntries(METADATA_KEYS.filter(key => entry[key] !== undefined)
      .map(key => [key, entry[key]]));
    clean.checkedAt = iso(entry.checkedAt);
    clean.attemptedAt = iso(entry.attemptedAt) || clean.checkedAt;
    clean.publishedAt = iso(entry.publishedAt);
    clean.syncStatus = ["ok", "stale", "unavailable"].includes(entry.syncStatus) ? entry.syncStatus : "stale";
    clean.syncError = /^[A-Z0-9_]{1,80}$/.test(entry.syncError || "") ? entry.syncError : undefined;
    clean.syncWarnings = Array.isArray(entry.syncWarnings)
      ? entry.syncWarnings.filter(value => typeof value === "string" && /^[A-Z0-9_]{1,80}$/.test(value)) : [];
    clean.compatibility = compatibility({
      compatibility: entry.compatibility?.foundry,
      relationships: { systems: (entry.compatibility?.systems || []).filter(isRecord)
        .map(system => ({ id: system.id, compatibility: system })) }
    });
    return clean;
  } catch {
    return null;
  }
}

/** Only machine-owned metadata can come back from the public site. */
export function mergePrevious(local = {}, published = {}) {
  const modules = {};
  for (const id of MODULE_IDS) {
    const localEntry = isRecord(local.modules?.[id]) ? local.modules[id] : {};
    const localMetadata = safeMetadata(localEntry, id);
    const liveMetadata = safeMetadata(published.modules?.[id], id);
    const newer = liveMetadata && (!localMetadata
      || Date.parse(liveMetadata.checkedAt) >= Date.parse(localMetadata.checkedAt))
      ? liveMetadata : localMetadata;
    modules[id] = { ...localEntry, ...(newer || {}) };
  }
  return { ...(isRecord(local) ? local : {}), schemaVersion: 1, modules };
}

export async function syncModules({
  previous = {}, published = {}, client = createClient(),
  now = new Date().toISOString(), ids = MODULE_IDS
} = {}) {
  const baseline = mergePrevious(previous, published);
  const results = await Promise.allSettled(ids.map(id => fetchModule(id, client, now)));
  const failures = [];
  for (let index = 0; index < ids.length; index++) {
    const id = ids[index];
    const result = results[index];
    const prior = baseline.modules[id] || {};
    if (result.status === "fulfilled") {
      baseline.modules[id] = { ...prior, ...result.value };
      delete baseline.modules[id].syncError;
    } else {
      const errorCode = result.reason instanceof SyncError ? result.reason.code : "FETCH_FAILED";
      failures.push({ id, error: errorCode });
      baseline.modules[id] = {
        ...prior, id, repository: OWNER + "/" + id, attemptedAt: now,
        syncStatus: safeMetadata(prior, id) ? "stale" : "unavailable", syncError: errorCode
      };
    }
  }
  return {
    snapshot: { ...baseline, schemaVersion: 1, generatedAt: now, modules: baseline.modules },
    failures, successCount: ids.length - failures.length
  };
}

export function formatStepSummary(snapshot) {
  const cell = value => String(value ?? "—")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\|/g, "&#124;").replace(/[\r\n]/g, " ")
    .replace(/([\\`*_{}\[\]])/g, "\\$1");
  const link = (url, id, kind, label) => {
    try {
      const safe = repositoryUrl(url, id, kind)
        .replace(/\(/g, "%28").replace(/\)/g, "%29");
      return "[" + label + "](" + safe + ")";
    } catch {
      return "—";
    }
  };
  return [
    "## Module release metadata",
    "",
    "Each status describes release metadata synchronization.",
    "",
    "| Module | Version | Sync status | Last verified (UTC) | Manifest | ZIP | Release |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...MODULE_IDS.map(id => {
      const entry = snapshot.modules?.[id] || {};
      const status = cell(entry.syncStatus || "unavailable")
        + (entry.syncError ? " (" + cell(entry.syncError) + ")" : "");
      return "| " + [
        "[" + id + "](https://github.com/" + OWNER + "/" + id + ")",
        cell(entry.version), status, cell(entry.checkedAt),
        link(entry.manifestUrl, id, "manifest", "Manifest"),
        link(entry.downloadUrl, id, "download", "ZIP"),
        link(entry.releaseUrl, id, "release", "Release")
      ].join(" | ") + " |";
    }),
    ""
  ].join("\n");
}

export async function runCli(argv = process.argv.slice(2)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  let output = resolve(root, "data/modules.json");
  let previousUrl = PUBLISHED_SNAPSHOT;
  for (let index = 0; index < argv.length; index++) {
    if (argv[index] === "--output" && argv[index + 1]) output = resolve(argv[++index]);
    else if (argv[index] === "--no-published-cache") previousUrl = null;
    else if (argv[index] === "--previous-url" && argv[index + 1]) previousUrl = argv[++index];
    else throw new Error("Unknown or incomplete option: " + argv[index]);
  }
  // The saved snapshot endpoint is deliberately fixed to this public website.
  if (previousUrl && previousUrl !== PUBLISHED_SNAPSHOT) fail("UNSAFE_SNAPSHOT_URL");
  let previous = {};
  try { previous = JSON.parse(await readFile(output, "utf8")); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  const client = createClient({ token: process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "" });
  let published = {};
  let publishedRead = false;
  if (previousUrl) {
    try {
      published = await client.json(previousUrl);
      if (published.schemaVersion !== 1 || !isRecord(published.modules)) fail("INVALID_SNAPSHOT");
      publishedRead = true;
    } catch {
      console.warn("Published snapshot unavailable; checking repository snapshot and live sources.");
    }
  }
  const result = await syncModules({ previous, published, client });
  // A partial source outage plus an unreadable current snapshot could otherwise
  // roll a newer deployed version back to the older checked-in seed.
  if (previousUrl && result.failures.length && (!publishedRead
    || result.failures.some(({ id }) => !safeMetadata(published.modules?.[id], id)))) {
    fail("CANNOT_PRESERVE_PUBLISHED_SNAPSHOT");
  }
  await mkdir(dirname(output), { recursive: true });
  const temporary = output + ".tmp";
  await writeFile(temporary, JSON.stringify(result.snapshot, null, 2) + "\n", "utf8");
  await rename(temporary, output);
  console.log("Module metadata: " + result.successCount + " updated, " + result.failures.length + " retained.");
  for (const failure of result.failures) console.warn(failure.id + ": " + failure.error);
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runCli().catch(error => {
    // Never log URLs from redirect failures, raw response bodies, or token-bearing options.
    console.error(error instanceof SyncError ? error.code : "VERSION_SYNC_FAILED");
    process.exitCode = 1;
  });
}
