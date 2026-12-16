const tokens = canvas.tokens.controlled;
if (!tokens.length) return ui.notifications.warn("請先選取 Token");
const range = await foundry.applications.api.DialogV2.prompt({window:{title:"黑暗視覺"},content:'<label>距離（呎）<input name="range" type="number" min="0" value="60" list="ranges"><datalist id="ranges"><option value="30"><option value="60"><option value="120"><option value="150"></datalist></label>',ok:{callback:(event,button)=>button.form.elements.range.valueAsNumber},rejectClose:false});
if (range == null || !Number.isFinite(range) || range < 0) return;
await canvas.scene.updateEmbeddedDocuments("Token",tokens.map(t=>({_id:t.id,"sight.enabled":true,"sight.range":range,"sight.visionMode":range?"darkvision":"basic"})));