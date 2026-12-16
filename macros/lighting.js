const tokens = canvas.tokens.controlled;
if (!tokens.length) return ui.notifications.warn("請先選取 Token");
const result = await foundry.applications.api.DialogV2.prompt({window:{title:"燈光設定"},content:'<label>方案<select name="preset"><option value="torch">火把</option><option value="lantern">附蓋提燈</option><option value="light">光亮術</option><option value="off">關閉</option><option value="custom">自訂</option></select></label><label>自訂明亮<input name="bright" type="number" min="0" value="20"></label><label>自訂昏暗總半徑<input name="dim" type="number" min="0" value="40"></label>',ok:{callback:(e,b)=>{const f=b.form.elements;return [f.preset.value,f.bright.valueAsNumber,f.dim.valueAsNumber]}},rejectClose:false});
if (!result) return;
const [preset,b,d]=result;
const [bright,dim]=({torch:[20,40],lantern:[30,60],light:[20,40],off:[0,0],custom:[b,d]})[preset];
if (![bright,dim].every(n=>Number.isFinite(n)&&n>=0)||dim<bright) return ui.notifications.warn("範圍不正確");
await canvas.scene.updateEmbeddedDocuments("Token",tokens.map(t=>({_id:t.id,"light.bright":bright,"light.dim":dim})));