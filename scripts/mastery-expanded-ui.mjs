import {CATALOG} from './catalog.mjs';
import {nativePrompt} from './dialog-ui.mjs';
import {actorCommand} from './services.mjs';
import {masteryTrait,masteryParameter} from './mastery-rules.mjs';

export function masteryAurasDialog(item){
 const actor=item.actor,options=CATALOG.filter(i=>i.flags?.['oprpg-native']?.swordsmanReviewed===1&&i.name.startsWith('Aura Bestial · ')),esc=value=>foundry.utils.escapeHTML(String(value));
 const acquired=item.getFlag('oprpg-native','masteryAcquiredAt')??actor.system.progression.level,max=masteryParameter(actor,'aptidao-sensorial','initial',2)+(actor.system.progression.level>acquired?masteryParameter(actor,'aptidao-sensorial','next',2):0),owned=actor.items.filter(i=>i.getFlag('oprpg-native','masteryGift')==='aptidao-sensorial'),remaining=max-owned.length;
 if(remaining<=0){ui.notifications.info('Todas as auras disponíveis desta característica já foram escolhidas.');return;}
 return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Aptidão Sensorial · escolher auras'},position:{width:620},content:`<p>Escolha ${remaining} aura(s). Mais duas ficam disponíveis no nível seguinte à aquisição.</p><div class="op-picker">${options.filter(i=>!actor.items.some(old=>old.system.identifier===i.system.identifier)).map(i=>`<label class="op-checkbox"><input type="checkbox" name="aura" value="${i.system.identifier}"><strong>${esc(i.name)}</strong></label><details><summary>Ler regra</summary>${i.system.description}</details>`).join('')}</div>`,validate:ids=>{if(ids.length!==remaining)throw new Error('Escolha exatamente '+remaining+' auras.');},ok:{label:'Aprender auras',callback:(_e,_b,app)=>[...app.element.querySelectorAll('[name=aura]:checked')].map(i=>i.value)}}).then(ids=>{
  if(!ids)return;
  return actorCommand(actor,async()=>{if(!masteryTrait(actor,'aptidao-sensorial'))throw new Error('Aptidão Sensorial está desativada.');const present=actor.items.filter(i=>i.getFlag('oprpg-native','masteryGift')==='aptidao-sensorial');if(ids.length!==max-present.length||new Set(ids).size!==ids.length||ids.some(id=>!options.some(i=>i.system.identifier===id)||actor.items.some(i=>i.system.identifier===id)))throw new Error('As escolhas de auras mudaram. Reabra a característica.');const data=ids.map(id=>{const row=structuredClone(options.find(i=>i.system.identifier===id));delete row.id;row.flags['oprpg-native'].masteryGift='aptidao-sensorial';row.flags['oprpg-native'].swordsmanAcquiredAt=actor.system.progression.level;return row;});return actor.createEmbeddedDocuments('Item',data);});
 });
}
