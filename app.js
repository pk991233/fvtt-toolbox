"use strict";
(() => {
  const catalog = window.FVTT_CATALOG;
  const mods = catalog.modules.map(x => ({ ...x, type: "Mods" }));
  const macros = catalog.macros.map(x => ({ ...x, type: "Macros" }));
  const all = [...mods, ...macros];
  const nav = document.querySelector("#nav");
  const content = document.querySelector("#content");
  const search = document.querySelector("#search");
  const versionPattern = /^\d+(?:\.\d+){0,3}(?:[-+][A-Za-z0-9][A-Za-z0-9.-]*)?$/;
  let metadata = {};
  let generatedAt = null;
  let loading = true;
  let loadFailed = false;

  const esc = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
  const repo = id => "https://github.com/pk991233/" + id;
  const canonicalManifest = id => id === "optional-damage"
    ? "https://raw.githubusercontent.com/pk991233/optional-damage/main/module.json"
    : repo(id) + "/releases/latest/download/module.json";
  const external = (url, label, css = "") => `<a href="${esc(url)}" target="_blank" rel="noopener"${css ? ` class="${css}"` : ""}>${esc(label)}</a>`;
  const validDate = value => typeof value === "string" && Number.isFinite(Date.parse(value));
  const date = (value, time = true) => validDate(value)
    ? new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit", ...(time ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}) }).format(new Date(value))
    : "尚無紀錄";

  function safeUrl(value, id, kind) {
    try {
      const url = new URL(value);
      const parts = url.pathname.split("/").filter(Boolean);
      if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash) return null;
      if (!["github.com", "raw.githubusercontent.com"].includes(url.hostname) || parts[0] !== "pk991233" || parts[1] !== id) return null;
      if (kind === "manifest" && !url.pathname.endsWith("/module.json")) return null;
      if (kind === "download" && !url.pathname.toLowerCase().endsWith(".zip")) return null;
      if (kind === "release" && (url.hostname !== "github.com" || parts[2] !== "releases")) return null;
      return url.href;
    } catch { return null; }
  }

  const isStale = m => !m || m.syncStatus !== "ok" || !validDate(m.checkedAt) || Date.now() - Date.parse(m.checkedAt) > 48 * 60 * 60 * 1000;

  function badge(id) {
    const m = metadata[id];
    if (!m?.version) return `<span class="version unknown">${loading ? "讀取版本…" : "版本待確認"}</span>`;
    const stale = isStale(m);
    return `<span class="version${stale ? " stale" : ""}" title="${stale ? "上次確認的正式發布版本" : "最新核對的正式發布版本"}">v${esc(m.version)}${stale ? " · 待重查" : ""}</span>`;
  }

  function syncNote() {
    if (loading) return '<div class="sync-note" role="status">正在讀取最新版本資料…</div>';
    if (loadFailed) return '<div class="sync-note warning" role="status">版本資料暫時無法載入。功能介紹、GitHub 與安裝連結仍可使用；請稍後重新整理，或到各倉庫查看最新發布。</div>';
    const failed = mods.filter(x => metadata[x.id]?.syncStatus !== "ok");
    const aged = !validDate(generatedAt) || Date.now() - Date.parse(generatedAt) > 48 * 60 * 60 * 1000;
    return `<div class="sync-note${failed.length || aged ? " warning" : ""}"><p>版本資料更新：<time datetime="${esc(generatedAt)}">${date(generatedAt)}</time>（台灣時間）</p><p>${failed.length ? `${failed.length} 個模組未完成本次核對，保留上次確認的版本。` : aged ? "距離上次更新已超過 48 小時，請查看同步紀錄確認狀態。" : "每日台灣時間 08:17 排程核對 GitHub 正式發布；實際更新時間依 GitHub 排程而定。"} 功能介紹與實測紀錄另行核對。</p></div>`;
  }

  function menu() {
    const query = search.value.trim().toLocaleLowerCase();
    const filtered = all.filter(x => [x.id, x.title, x.description, metadata[x.id]?.version ?? "", metadata[x.id]?.version ? "v" + metadata[x.id].version : "", ...(x.features ?? [])].join(" ").toLocaleLowerCase().includes(query));
    nav.innerHTML = ["Mods", "Macros"].map(type => {
      const entries = filtered.filter(x => x.type === type);
      return `<div class="nav-group"><h2>${type}<span>${entries.length}</span></h2>${entries.map(x => `<a href="#${x.id}"${location.hash === "#" + x.id ? ' class="active" aria-current="page"' : ""}><span>${esc(x.title)}</span>${x.type === "Mods" && metadata[x.id]?.version ? `<small>v${esc(metadata[x.id].version)}</small>` : ""}</a>`).join("")}${!entries.length ? '<p class="no-results">沒有符合的項目</p>' : ""}</div>`;
    }).join("");
    document.querySelector("#search-status").textContent = query ? `找到 ${filtered.length} 個項目` : "";
  }

  function home() {
    document.title = "FVTT Toolbox · Mods & Macros";
    const type = location.hash === "#mods" ? "Mods" : location.hash === "#macros" ? "Macros" : null;
    content.innerHTML = `<div class="eyebrow">資源目錄 / 首頁</div><h1>Foundry VTT 工具箱</h1><p class="intro">集中查閱模組與巨集，快速取得安裝連結、完整程式碼及操作說明。</p><div class="counts"><a href="#mods">${mods.length} Mods</a><a href="#macros">${macros.length} Macros</a></div>${syncNote()}${["Mods", "Macros"].filter(t => !type || type === t).map(t => `<div class="section-heading"><h2>${t}</h2><small>${t === "Mods" ? "正式發布版本 · 安裝與測試紀錄" : "完整程式碼 · 複製與下載"}</small></div><div class="tiles">${all.filter(x => x.type === t).map(x => `<a class="tile" href="#${x.id}"><div class="tile-top"><b>${esc(x.title)}</b>${t === "Mods" ? badge(x.id) : ""}</div><p>${esc(x.description)}</p><span class="test-label">${esc(x.testing?.label ?? "Script Macro · Foundry 13")}</span></a>`).join("")}</div>`).join("")}<p class="review-date">所有項目均為 AI 協助生成。介紹核對日期：${catalog.reviewedAt}。</p>`;
  }

  function compatibility(m) {
    if (!m?.compatibility) return '<p class="muted">相容性資料暫時無法取得，請查看發布版本的 module.json。</p>';
    const items = [{ name: "Foundry VTT", ...m.compatibility.foundry }, ...(m.compatibility.systems ?? []).map(s => ({ ...s, name: s.id }))];
    const version = value => typeof value === "string" && versionPattern.test(value) ? esc(value) : "未填寫";
    return `<div class="compat-grid">${items.map(item => `<div class="compat-item"><b>${esc(item.name)}</b><p>最低：${version(item.minimum)}　最高：${version(item.maximum)}</p><p>作者宣告已驗證：${version(item.verified)}</p></div>`).join("")}</div><p class="muted">以上是發布檔的相容性宣告；實際測試版本與範圍請見下方紀錄。</p>`;
  }

  function sources(x, m) {
    const base = repo(x.id);
    return `<section class="detail-section"><h2>資料來源</h2><div class="sources">${external(`${base}/blob/${x.evidenceRef ?? "main"}/README.md`, "功能與測試說明（README）")}${external(m?.releaseUrl ?? base + "/releases", "GitHub 發布紀錄")}${external(m?.sourceManifestUrl ?? m?.manifestUrl ?? canonicalManifest(x.id), "module.json")}</div><p class="review-date">介紹對應 v${esc(x.contentVersion)} · 內容核對 ${catalog.reviewedAt}。版本、下載與相容性會自動同步；新的發布不會自動改寫實測結論。</p></section>`;
  }

  function modulePage(x) {
    const m = metadata[x.id];
    const manifest = m?.manifestUrl ?? canonicalManifest(x.id);
    content.innerHTML = `<div class="ai">AI 生成 / AI-GENERATED</div><div class="eyebrow">Mods / ${esc(x.id)}</div><h1>${esc(x.title)}</h1><div class="version-line">${badge(x.id)}<small>${m?.version ? `${!isStale(m) ? "最新核對的正式發布" : "上次確認的正式發布"} · ${date(m.publishedAt, false)}` : "正式發布版本"}</small></div><div class="actions">${m?.downloadUrl ? external(m.downloadUrl, "下載 ZIP", "primary") : ""}${external(m?.releaseUrl ?? repo(x.id) + "/releases", "發布版本")}${external(repo(x.id), "GitHub 原始碼")}${external(manifest, "FVTT 安裝連結")}<button id="copy-install" type="button">複製安裝連結</button></div><div class="install-link"><label for="manifest-url">Manifest URL · 貼到 FVTT 安裝</label><input id="manifest-url" type="text" value="${esc(manifest)}" readonly spellcheck="false" aria-describedby="manifest-help"><small id="manifest-help">在 FVTT「附加模組 → 安裝模組」將此網址貼入 Manifest URL，再按安裝。</small><p id="install-feedback" class="copy-status" role="status" aria-live="polite"></p></div>${m?.syncWarnings?.includes("PINNED_INSTALL_MANIFEST") ? '<div class="sync-note warning">安裝連結目前使用已核對的固定發布版本；最新版本別名恢復後，網站會在下次同步時重新確認。</div>' : ""}${m?.version && m.version !== x.contentVersion ? `<div class="sync-note">最新發布為 v${esc(m.version)}，以下功能介紹對應 v${esc(x.contentVersion)}；各筆測試保留當時的模組版本。</div>` : ""}${loadFailed ? syncNote() : m && isStale(m) ? `<div class="sync-note warning">${m.syncStatus === "ok" ? "距離上次成功核對已超過 48 小時" : "本次版本核對未完成"}，目前保留上次確認資料，請到 GitHub 發布頁或版本同步紀錄確認。</div>` : ""}${m?.checkedAt ? `<p class="review-date">版本與連結最後核對：${date(m.checkedAt)}（台灣時間）${m?.attemptedAt && m.attemptedAt !== m.checkedAt ? ` · 最近嘗試：${date(m.attemptedAt)}` : ""}</p>` : ""}<section class="detail-section"><h2>功能介紹</h2><p class="intro">${esc(x.description)}</p><ul>${x.features.map(f => `<li>${esc(f)}</li>`).join("")}</ul></section><section class="detail-section"><h2>如何使用</h2><ol>${x.usage.map(s => `<li>${esc(s)}</li>`).join("")}</ol></section><section class="detail-section"><h2>相容性宣告</h2>${compatibility(m)}</section><section class="detail-section"><h2>測試紀錄與目前限制</h2><p>${esc(x.testing.summary)}</p>${x.testing.records.map(t => `<div class="test-record"><b>v${esc(t.version)}</b><p class="test-env">${esc(t.environment)}</p><p>${esc(t.result)}</p></div>`).join("")}<div class="limitations"><h3>使用前請確認</h3><ul>${x.testing.limitations.map(l => `<li>${esc(l)}</li>`).join("")}</ul></div></section>${x.related ? `<section class="detail-section"><h2>搭配使用</h2><div class="related-links">${x.related.map(id => `<a href="#${id}">${esc(mods.find(m => m.id === id).title)} →</a>`).join("")}</div></section>` : ""}${sources(x, m)}`;
    const input = content.querySelector("#manifest-url");
    input.addEventListener("click", () => input.select());
    bindCopy(content.querySelector("#copy-install"), manifest, content.querySelector("#install-feedback"), () => { input.focus(); input.select(); }, "安裝連結");
  }

  function bindCopy(button, text, feedback, fallback, label) {
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = `已複製${label}`;
        feedback.textContent = label === "安裝連結" ? "已複製，可貼到 FVTT 的 Manifest URL 欄位。" : "已複製完整 Macro，可貼到 FVTT 的 Script 巨集。";
      } catch {
        fallback();
        button.textContent = "請手動複製";
        feedback.textContent = `已選取${label}，請按 Ctrl+C、⌘C 或長按複製。`;
      }
    });
  }

  function macroPage(x) {
    content.innerHTML = `<div class="ai">AI 生成 / AI-GENERATED</div><div class="eyebrow">Macros / ${esc(x.id)}</div><h1>${esc(x.title)}</h1><div class="actions"><a class="primary" href="macros/${x.id}.js" download>下載 Macro</a>${external(`https://github.com/pk991233/fvtt-toolbox/blob/main/macros/${x.id}.js`, "GitHub 原始碼")}<button id="copy" type="button">複製 Macro</button></div><p id="macro-feedback" class="copy-status" role="status" aria-live="polite"></p><h2 class="macro-code-title">Macro 本體</h2><pre id="macro-code" tabindex="0"><code>${esc(x.code)}</code></pre><section class="detail-section"><h2>功能介紹</h2><p>${esc(x.description)}</p><h3>如何使用</h3><ol><li>在 FVTT 建立一個 Script 類型的 Macro。</li><li>將上方完整程式碼貼入並儲存。</li><li>先選取一個或多個 Token，再執行 Macro。</li></ol></section><section class="detail-section"><h2>相容性與測試狀態</h2><p>目標環境：Foundry 13.351／dnd5e 5.3.3。Macro 為依需求重新建立的版本，非已核對的歷史原碼；目前尚未完成世界實測。</p><p>網站的複製與下載檢查只確認取得完整程式碼，不代表 Macro 在所有世界設定下都已驗證。</p></section>`;
    bindCopy(content.querySelector("#copy"), x.code, content.querySelector("#macro-feedback"), () => {
      const code = content.querySelector("#macro-code");
      code.focus();
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }, " Macro");
  }

  function render() {
    menu();
    const x = all.find(x => "#" + x.id === location.hash);
    if (!x) { home(); return; }
    document.title = `${x.title} · FVTT Toolbox`;
    if (x.type === "Mods") modulePage(x); else macroPage(x);
  }

  async function loadMetadata() {
    try {
      const response = await fetch("data/modules.json", { cache: "no-cache", signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error("Metadata unavailable");
      const data = await response.json();
      if (data.schemaVersion !== 1 || !data.modules || typeof data.modules !== "object") throw new Error("Invalid metadata");
      generatedAt = validDate(data.generatedAt) ? data.generatedAt : null;
      for (const x of mods) {
        const entry = data.modules[x.id];
        if (!entry || entry.id !== x.id || entry.repository !== "pk991233/" + x.id) continue;
        const hasVersion = typeof entry.version === "string" && entry.version.length <= 80 && versionPattern.test(entry.version);
        metadata[x.id] = {
          version: hasVersion ? entry.version : null,
          manifestUrl: safeUrl(entry.manifestUrl, x.id, "manifest") ?? canonicalManifest(x.id),
          downloadUrl: hasVersion ? safeUrl(entry.downloadUrl, x.id, "download") : null,
          releaseUrl: safeUrl(entry.releaseUrl, x.id, "release"),
          sourceManifestUrl: safeUrl(entry.sourceManifestUrl, x.id, "manifest"),
          compatibility: entry.compatibility && typeof entry.compatibility === "object" ? {
            foundry: entry.compatibility.foundry ?? {},
            systems: Array.isArray(entry.compatibility.systems) ? entry.compatibility.systems.filter(s => s && typeof s.id === "string") : []
          } : null,
          publishedAt: validDate(entry.publishedAt) ? entry.publishedAt : null,
          checkedAt: validDate(entry.checkedAt) ? entry.checkedAt : null,
          attemptedAt: validDate(entry.attemptedAt) ? entry.attemptedAt : null,
          syncWarnings: Array.isArray(entry.syncWarnings) ? entry.syncWarnings : [],
          syncStatus: entry.syncStatus === "ok" && hasVersion ? "ok" : "stale"
        };
      }
    } catch {
      loadFailed = true;
    } finally {
      loading = false;
      render();
    }
  }

  search.addEventListener("input", menu);
  document.querySelector(".skip-link").addEventListener("click", event => {
    event.preventDefault();
    content.scrollIntoView({ block: "start" });
    content.focus({ preventScroll: true });
  });
  window.addEventListener("hashchange", () => {
    if (location.hash === "#content") { content.focus(); return; }
    render();
    content.scrollIntoView({ block: "start" });
    content.focus({ preventScroll: true });
  });
  render();
  loadMetadata();
})();
