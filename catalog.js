/* 功能與測試紀錄人工核對；版本、下載及相容性由 data/modules.json 同步。 */
window.FVTT_CATALOG = {
  reviewedAt: "2026-12-18",
  modules: [
    {
      id: "optional-damage",
      title: "額外傷害選擇",
      description: "在傷害骰階段勾選額外傷害，整合法術位、資源扣除與互斥能力。",
      contentVersion: "1.0.0",
      features: [
        "支援獵人印記、至聖斬、閃耀斬等附加傷害；依角色能力與資源顯示可用項目。",
        "可自訂名稱、骰式、傷害類型與資源，設定起始法術環位及每次升環增加的傷害。",
        "互斥能力可切換選擇，並避免符合條件的 Midi-QOL 自動傷害重複加入；提供繁體中文、簡體中文與英文。"
      ],
      usage: [
        "啟用模組，依角色需求在設定中調整預設或自訂附傷。",
        "使用角色的武器或法術，在傷害擲骰視窗勾選能力；需要資源時選擇法術位或消耗項目。",
        "確認傷害骰式與資源後擲骰；取消擲骰不應消耗所選法術位。"
      ],
      testing: {
        label: "實機紀錄 v1.0.0",
        summary: "v1.0.0 已在 Foundry 13.351、dnd5e 5.3.3 與 Midi-QOL 13.0.63 的驗證場實測。至聖斬與閃耀斬可雙向切換，傷害卡只計入最後勾選的斬擊。閃耀斬二環為 2d6、三環為 3d6，三環至聖斬為 4d8。確認擲骰只消耗一個所選環位，取消傷害擲骰會保留環位。",
        records: [
          {version: "1.0.0", environment: "Foundry 13.351 · dnd5e 5.3.3 · Midi-QOL 13.0.63", result: "至聖斬／閃耀斬雙向切換、升環傷害只加入一次、環位只扣一次、取消保留環位。"}
        ],
        limitations: ["實測紀錄對應上列環境；自訂能力、其他模組組合與較舊系統版本需依實際設定確認。"]
      }
    },
    {
      id: "reusable-spell-zones",
      title: "持續範圍自動結算",
      description: "持續法術的進入、移動與回合觸發自動結算；多個目標各自豁免，共用一次傷害骰。",
      contentVersion: "0.9.7",
      features: [
        "支援跟隨施法者的光環、固定區域與可移動模板，內建靈體守衛、咒喚林地精群與火焰之雨等方案。",
        "可分段移動、顯示測距與路線，依設定使用沿途或終點判定，移動完成後統一批次結算。",
        "同一次觸發中的目標各自進行豁免，但共用一次傷害骰；依結果分別處理全傷、半傷等效果。",
        "可設定排除對象、每回合次數、各法術的逐目標豁免詢問，以及由 GM 或玩家控制；專注或持續時間結束時清除區域。",
        "可由中英文描述產生可手動修改的範圍設定；v0.9.7 補齊 dnd5e 5.0.0 施法訊息、實際環位與專注處理。"
      ],
      usage: [
        "GM 開啟法術或能力物品，在標題列「⋮」選擇「持續範圍設定」，套用預設或調整觸發、半徑與傷害活動。",
        "正常施放法術；跟隨型自動顯示光環，固定區域或可移動模板依提示放置。需要移動時使用模板控制點，或「測量工具 → 移動模板」。",
        "依模組的詢問選擇豁免與移動方式，檢查批次傷害卡；結束專注後確認區域與相關效果一起移除。"
      ],
      testing: {
        label: "實機紀錄 v0.9.7",
        summary: "已記錄 dnd5e 5.0.0 原生流程與 Midi-QOL 流程的世界實測；5.3.3 環境另有光環與移動模板的歷次實測紀錄。",
        records: [
          {version: "0.9.7", environment: "Foundry 13.351 · dnd5e 5.0.0 · 原生流程", result: "四環靈體守衛共用一次 20 點傷害，目標分別承受 20／10；次回合再進入可觸發，環位只扣一個，專注結束後速度由 15 恢復為 30 呎。"},
          {version: "0.9.7", environment: "Foundry 13.351 · dnd5e 5.0.0 · Midi-QOL 13.0.0", result: "共用一次 19 點傷害，目標分別承受 19／9；專注記錄四環，法術位由 2 扣到 1。"},
          {version: "0.9.5", environment: "Foundry 13.351 · dnd5e 5.3.3 · Midi-QOL 13.0.63", result: "雙光環隨角色沿直角路線移動，觀察的 52 幀中均保持與角色對齊。"},
          {version: "0.6.0–0.9.4", environment: "Foundry 13.351 · dnd5e 5.3.3", result: "移動模板、排除目標、豁免詢問與多人操作等歷次世界實測紀錄。"}
        ],
        limitations: [
          "Midi-QOL 13.0.63 要求 dnd5e 至少 5.2.0；dnd5e 5.0.0 的實測使用 Midi-QOL 13.0.0。",
          "描述解析產生的是設定草稿，部分回合開始文字、錐形與立方體仍須 GM 手動確認；不代表所有法術與形狀都已自動化。"
        ]
      },
      evidenceRef: "dc999606fa28f77785f06d89c50b27ec3b7c42ef"
    },
    {
      id: "dnd5e-rules-qol",
      title: "D&D 5e 規則輔助",
      description: "處理武器精通、先攻、治療與反應；v0.4.0 加入艾嘉西斯之鎧及升環反傷。",
      contentVersion: "0.4.0",
      features: [
        "艾嘉西斯之鎧（2024）：依實際消耗環位取得每環 5 點臨時生命值；近戰命中時對攻擊者造成每環 5 點寒冷傷害。三環為 15，五環契約位為 25。",
        "最後一擊耗盡臨時生命值仍會反傷；未命中、遠程、投擲與豁免傷害不觸發。反傷不因重擊加倍，並處理寒冷抗性、免疫與易傷。",
        "較高的既有臨時生命值可保留；效果持續期間取得其他臨時生命值仍以原施法環位反傷。臨時生命值歸零或一小時到期後，必須重施才能再次啟動。",
        "支援擦掠、削弱、緩速、失衡、侵擾（Vex）與推離。推離可獨立設定命中後詢問距離或不推；失衡的「目標至多大一級」房規預設關閉。",
        "另含癒合護身符、生存者先攻、警戒交換先攻、治療者與醫療包、攔截，以及武僧撥擋與轉移攻擊等規則輔助。"
      ],
      usage: [
        "在「遊戲設定 → 模組設定 → D&D 規則輔助」開啟需要的功能，分別設定推離詢問與失衡房規。",
        "艾嘉西斯之鎧照常從角色卡施放並選擇法術位；武器精通則確認武器的精通欄位，攻擊前選取目標。",
        "涉及生命值、效果或多人反應時讓 GM 保持連線；若物品已有舊版艾嘉西斯之鎧反傷 Macro，請停用重複反傷來源。"
      ],
      testing: {
        label: "實機紀錄 v0.4.0",
        summary: "艾嘉西斯之鎧已記錄 Foundry 13.351／dnd5e 5.3.3 的原生及 Midi-QOL 世界實測。",
        records: [
          {version: "0.4.0", environment: "Foundry 13.351 · dnd5e 5.3.3 · 原生及 Midi-QOL 13.0.63", result: "一環、三環、五環契約位，環位扣除、取消與重施；命中／未命中／遠程、寒冷抗性與免疫、最後一擊反傷、替換臨時生命值、一小時到期；玩家與非連結 Token 的 GM 端結算。"},
          {version: "0.2.0–0.3.0", environment: "Foundry 13.351 · dnd5e 5.3.3 · 原生及 Midi-QOL", result: "v0.2.0 原生流程驗證六種武器精通，Midi-QOL 另驗證削弱、擦掠與緩速；v0.3.0 以原生及 Midi-QOL 驗證推離詢問、失衡體型房規及玩家操作。"}
        ],
        limitations: ["dnd5e 5.0.0 的相容性目前依原始碼與介面比對；此版本尚無可核對的 5.0.0 世界實測結果。"]
      },
      evidenceRef: "98cb13361d88bc67a0542cf55da88de40e45d98b"
    },
    {
      id: "region-control-extensions",
      title: "區域控制擴展",
      description: "依 Token 在區域內的移動距離與高度結算持續傷害，合併擲骰並沿用 Midi-QOL 傷害卡。",
      contentVersion: "0.5.0",
      features: [
        "持續傷害的骰式與類型預設留白，可自行填寫；快速清單提供荊棘叢生模板。",
        "一次移動多格合併擲骰，例如五格以一次 10d4 結算；支援不足一格的累積、分段與折返路線。",
        "可分別設定最低及最高高度，邊界包含在內、留白代表該側不限；只計算同時位於區域及有效高度內的距離。",
        "支援垂直移動與跨越高度界線；傳送、建立 Token、放置區域及復原移動不應額外造成移動傷害。",
        "沿用 Midi-QOL 世界設定決定自動扣血或人工處理，提供傷害卡減半、加倍及復原；也可使用原生流程。"
      ],
      usage: [
        "在場景的區域圖層建立或選取區域，進入「行為 → 持續傷害」。",
        "手動填入傷害設定，或從快速清單選擇荊棘叢生；需要只影響地面時可把最低與最高高度都設為 0。",
        "移動 Token 後核對一次合併傷害及生命值變化，使用 Midi-QOL 傷害卡調整或復原。"
      ],
      testing: {
        label: "實機紀錄 v0.5.0",
        summary: "已記錄高度條件、一次移動合併傷害及 Midi-QOL 扣血的世界實測。",
        records: [
          {version: "0.5.0", environment: "Foundry 13.351 · dnd5e 5.3.3 · Midi-QOL 13.0.63", result: "高度上下限皆為 0：飛到 10 呎移動五格再降落，HP 維持 140；地面移動五格只產生一張 10d4 傷害卡，擲出 25，HP 降為 115。"},
          {version: "0.5.0", environment: "同上", result: "另有單側高度限制、負高度、部分路段交集、垂直與折返路線，以及設定儲存後重載的紀錄。"},
          {version: "0.4.0", environment: "Foundry 13.351 · dnd5e 5.3.3 · Midi-QOL", result: "傷害卡復原、減半、加倍、手動／自動扣血設定，以及 GM／玩家操作只結算一次的歷次實測。"}
        ],
        limitations: ["dnd5e 5.0.0 已做原始碼相容性比對，該版本的世界實測結果尚待補入。"]
      }
    },
    {
      id: "minion-auto-combat",
      title: "自動戰鬥",
      description: "為 NPC 尋找可攻擊位置、移動並依序攻擊；支援共用回合群組逐一行動。",
      contentVersion: "0.1.6",
      features: [
        "每個 NPC Token 可個別啟用，自動選擇目標與可到達的攻擊位置；考量速度、牆壁、關門、佔位、射程、體型與高度。",
        "可指定攻擊活動與次數，例如一次啃咬加兩次爪擊；每次攻擊後重新確認目標，處理起身、疾走與相關狀態。",
        "閃避的攻擊劣勢會檢查視線、光線與感官；敏捷豁免優勢不以看見攻擊者為條件。失能或速度為零時失效，並處理優劣勢抵銷。",
        "與共用回合 v0.1.2 整合時，代表先行動，再按群組順序逐一移動、攻擊與完成傷害；整組完成後只推進回合一次。每個成員仍須各自啟用自動戰鬥。",
        "v0.1.6 修正 Midi-QOL 把非代表成員的正常攻擊當成反應／藉機攻擊的情況；等待攻擊、傷害及反應流程完成後才繼續。群組內有手動成員時，由 GM 結束群組回合。"
      ],
      usage: [
        "右鍵 NPC Token，在 HUD 左側點選機器人圖示，開啟「小怪自動戰鬥設定」。",
        "選擇攻擊活動、次數與自動化選項，再啟用該 Token；有多個群組成員時逐一設定。",
        "由主要 GM 開啟戰鬥所在場景並解除暫停；需要共用回合時另以「共用回合與先攻」模組編組。"
      ],
      testing: {
        label: "歷次實機＋本版模擬紀錄",
        summary: "目前可核對的 v0.1.6 共用回合與反應修正紀錄為本機模擬及回歸測試；本版整合的世界複測結果尚待補入。",
        records: [
          {version: "0.1.6", environment: "本機模擬／回歸測試", result: "共用回合順序、傷害完成後再繼續，以及非代表成員不誤用反應的修正紀錄。此項不等同世界實測。"},
          {version: "0.1.2–0.1.4", environment: "Foundry 13.351 · dnd5e 5.3.3 · 原生及 Midi-QOL 13.0.63", result: "既有移動、狀態處理與閃避功能有歷次世界實測紀錄。"}
        ],
        limitations: [
          "dnd5e 5.0.0 目前為介面比對，六角格與無格線場景仍待實測。",
          "飛行、攀爬、困難地形、藉機攻擊與特殊戰術仍需 GM 判斷；尋路有搜尋上限。"
        ]
      },
      related: ["shared-token-turns"]
    },
    {
      id: "shared-token-turns",
      title: "共用回合與先攻",
      description: "讓多個 Token 共用先攻與回合；同一場戰鬥可建立多個獨立群組。",
      contentVersion: "0.1.2",
      features: [
        "每組共用代表與回合，可在同一場戰鬥建立複數群組；每個成員同時只能屬於一組，重新編組前需先解除原組。",
        "先編組再使用全部擲先攻／NPC 擲先攻時，每組由代表只擲一次，成員共用結果；未編組的戰鬥員維持個別擲骰。",
        "整組重擲會更新群組成員；已經各自擲好先攻後再編組或解散，會保留各自的先攻資料。",
        "與自動戰鬥整合，按代表及成員順序執行；建議搭配 v0.1.6，包含非代表成員的反應誤判修正。"
      ],
      usage: [
        "將需要共用回合的 Token 加入同一場戰鬥，在畫布選取至少兩個成員。",
        "在戰鬥追蹤器使用「共用回合」編組，再擲先攻；建立另一組時改選另一批 Token。",
        "選取任一成員即可解除該組；搭配自動戰鬥時，逐一啟用各成員的自動戰鬥設定。"
      ],
      testing: {
        label: "已發布；世界複測紀錄待補",
        summary: "v0.1.2 已正式發布，並提供整組先攻與編組回歸測試。目前網站尚無可核對的本版共用回合整合的完整世界複測結果。",
        records: [
          {version: "0.1.2", environment: "倉庫回歸測試", result: "涵蓋群組只擲一次、NPC 擲先攻、重擲、解散保留先攻、未擲骰成員、代表失效及權限等情境；公開測試程式不等同世界實測通過。"}
        ],
        limitations: ["相容性資訊以發布 manifest 的宣告為準；此模組未填寫 verified 欄位，網站不推測填入已驗證版本。"]
      },
      related: ["minion-auto-combat"]
    },
    {
      id: "fvtt-google-sheet-sync",
      title: "Google 試算表同步",
      description: "透過 Google Apps Script 同步角色卡與 Google 試算表，保護公式並保留雙邊衝突供選擇。",
      contentVersion: "0.1.0",
      features: [
        "v0.1.0 已有正式 Release、可安裝的 module.json 與 ZIP。由 GM 的 Foundry 瀏覽器連接自行部署的 Google Apps Script。",
        "提供萬象界域 v1.4.1 角色卡格式：10 個欄位中 9 個雙向同步，經驗值僅匯入以保留試算表公式。",
        "自訂格式可映射 15 個欄位：名稱、目前與臨時生命值、經驗值、六項屬性及五種貨幣。",
        "兩邊同時修改的欄位保留衝突，交由使用者決定；無衝突欄位可繼續同步。公式格維持唯讀，並處理數值 0、初次空值及過期的衝突選擇。",
        "Foundry 端變更會安排同步；試算表輪詢在前一次完成後等待 30 秒。GM 離開世界或關閉瀏覽器時暫停。"
      ],
      usage: [
        "依 GitHub README 建立角色試算表與 Google Apps Script 網路應用程式，設定部署網址與配對金鑰。",
        "在角色卡標題列「⋮ → Google 試算表同步」填入部署網址、配對金鑰與試算表資料，選擇預設或自訂欄位格式。",
        "首次連結時確認欄位及衝突選擇；先用測試角色與試算表確認資料流向，再用於正式角色。"
      ],
      testing: {
        label: "已發布；完整連線實測待補",
        summary: "v0.1.0 已發布，倉庫提供同步邏輯測試；目前尚無可核對的 Foundry ↔ Apps Script ↔ 真實 Google 試算表完整端對端實測結果。",
        records: [
          {version: "0.1.0", environment: "倉庫同步邏輯測試", result: "涵蓋欄位合併、雙邊衝突、公式保護、配對驗證與語系。這些結果不代表實際部署權限、網路與完整連線已驗證。"}
        ],
        limitations: ["需自行設定 Apps Script 部署與試算表存取權限；完整連線實測及各角色卡格式的實際寫入結果仍待補入。"]
      }
    }
  ],
  macros: [
  {
    "id": "darkvision",
    "title": "快速調整黑暗視覺",
    "description": "批次設定選取 Token 的黑暗視覺，自訂距離或使用 30、60、120、150 呎預設。",
    "code": "const tokens = canvas.tokens.controlled;\nif (!tokens.length) return ui.notifications.warn(\"請先選取 Token\");\nconst range = await foundry.applications.api.DialogV2.prompt({window:{title:\"黑暗視覺\"},content:'<label>距離（呎）<input name=\"range\" type=\"number\" min=\"0\" value=\"60\" list=\"ranges\"><datalist id=\"ranges\"><option value=\"30\"><option value=\"60\"><option value=\"120\"><option value=\"150\"></datalist></label>',ok:{callback:(event,button)=>button.form.elements.range.valueAsNumber},rejectClose:false});\nif (range == null || !Number.isFinite(range) || range < 0) return;\nawait canvas.scene.updateEmbeddedDocuments(\"Token\",tokens.map(t=>({_id:t.id,\"sight.enabled\":true,\"sight.range\":range,\"sight.visionMode\":range?\"darkvision\":\"basic\"})));"
  },
  {
    "id": "lighting",
    "title": "快速開關燈光",
    "description": "批次調整 Token 燈光，提供火把、附蓋提燈、光亮術及自訂範圍。",
    "code": "const tokens = canvas.tokens.controlled;\nif (!tokens.length) return ui.notifications.warn(\"請先選取 Token\");\nconst result = await foundry.applications.api.DialogV2.prompt({window:{title:\"燈光設定\"},content:'<label>方案<select name=\"preset\"><option value=\"torch\">火把</option><option value=\"lantern\">附蓋提燈</option><option value=\"light\">光亮術</option><option value=\"off\">關閉</option><option value=\"custom\">自訂</option></select></label><label>自訂明亮<input name=\"bright\" type=\"number\" min=\"0\" value=\"20\"></label><label>自訂昏暗總半徑<input name=\"dim\" type=\"number\" min=\"0\" value=\"40\"></label>',ok:{callback:(e,b)=>{const f=b.form.elements;return [f.preset.value,f.bright.valueAsNumber,f.dim.valueAsNumber]}},rejectClose:false});\nif (!result) return;\nconst [preset,b,d]=result;\nconst [bright,dim]=({torch:[20,40],lantern:[30,60],light:[20,40],off:[0,0],custom:[b,d]})[preset];\nif (![bright,dim].every(n=>Number.isFinite(n)&&n>=0)||dim<bright) return ui.notifications.warn(\"範圍不正確\");\nawait canvas.scene.updateEmbeddedDocuments(\"Token\",tokens.map(t=>({_id:t.id,\"light.bright\":bright,\"light.dim\":dim})));"
  },
  {
    "id": "token-display",
    "title": "Token 名稱與屬性條顯示",
    "description": "將選取 Token 的名稱與屬性條設為始終向所有人顯示。",
    "code": "const tokens = canvas.tokens.controlled;\nif (!tokens.length) return ui.notifications.warn(\"請先選取 Token\");\nawait canvas.scene.updateEmbeddedDocuments(\"Token\",tokens.map(t=>({_id:t.id,displayName:CONST.TOKEN_DISPLAY_MODES.ALWAYS,displayBars:CONST.TOKEN_DISPLAY_MODES.ALWAYS})));"
  }
]
};
