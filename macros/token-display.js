const tokens = canvas.tokens.controlled;
if (!tokens.length) return ui.notifications.warn("請先選取 Token");
await canvas.scene.updateEmbeddedDocuments("Token",tokens.map(t=>({_id:t.id,displayName:CONST.TOKEN_DISPLAY_MODES.ALWAYS,displayBars:CONST.TOKEN_DISPLAY_MODES.ALWAYS})));