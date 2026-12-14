import {convertAtelierTechnique} from './atelier-import.mjs';
import {nativePrompt} from './dialog-ui.mjs';
import {defenseStyle} from './defense.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {CONDITIONS} from './conditions.mjs';

function assertDestination(actor){
 if(actor?.type!=='character'||!actor.isOwner)throw new Error('Abra a ficha de um personagem sob seu controle.');
}

export async function importAtelierTechnique(actor){
 assertDestination(actor);
 const esc=value=>foundry.utils.escapeHTML(String(value??''));
 const dialog={classes:['oprpg-native','op-dialog','op-flow'],position:{width:540},rejectClose:false};
 const converted=await nativePrompt({
  ...dialog,
  window:{title:'Importar técnica do Grand Line Ateliê'},
  content:'<p>Selecione o JSON baixado em <strong>Arquivo Foundry</strong> no Ateliê.</p><label>Arquivo da técnica <input type="file" name="atelierFile" accept=".json,application/json" required></label>',
  ok:{label:'Conferir técnica',callback:async(_event,button)=>{
   const file=button.form?.elements.namedItem('atelierFile')?.files?.[0];
   if(!file)throw new Error('Selecione o arquivo JSON da técnica.');
   if(file.size>1_000_000)throw new Error('O arquivo deve ter até 1 MB.');
   let payload;
   try{payload=JSON.parse(await file.text());}
   catch{throw new Error('O arquivo não contém um JSON válido.');}
   const attribute=defenseStyle(actor).primary;
   return convertAtelierTechnique(payload,{attribute:attribute||undefined});
  }}
 });
 if(!converted)return;
 const {item,warnings}=converted;
 const activities=[{name:item.name,activity:item.system.activity,resolution:item.system.resolution},...item.system.variants];
 const activityRows=activities.map(({name,activity,resolution})=>{
  const save=resolution.kind==='save'?(' · Salvaguarda de '+ATTRIBUTES[resolution.saveAttribute]):'';
  const conditions=resolution.targetConditions.map(condition=>
   CONDITIONS[condition.status]+' · Salvaguarda de '+ATTRIBUTES[condition.saveAttribute]+(condition.seconds?' · repete a salvaguarda ao fim do turno':'')
  );
  return `<li><strong>${esc(name)}</strong> · ${activity.powerCost} PP${esc(save)}${activity.range?` · ${esc(activity.range)}`:''}${conditions.length?`<ul>${conditions.map(label=>`<li>${esc(label)}</li>`).join('')}</ul>`:''}</li>`;
 }).join('');
 const confirmed=await nativePrompt({
  ...dialog,
  window:{title:'Conferir técnica'},
  content:`<p><strong>${esc(item.name)}</strong> será adicionada à ficha de <strong>${esc(actor.name)}</strong>.</p><p>Atributo de uso — ${esc(ATTRIBUTES[item.system.activity.attribute])}</p><ul>${activityRows}</ul>${warnings.length?`<details open><summary>Conferir antes de usar</summary><ul>${warnings.map(warning=>`<li>${esc(warning)}</li>`).join('')}</ul></details>`:''}`,
  ok:{label:'Importar técnica',callback:async()=>{
   assertDestination(actor);
   const [created]=await actor.createEmbeddedDocuments('Item',[item]);
   if(!created)throw new Error('O Foundry não criou a técnica.');
   return created;
  }}
 });
 if(confirmed)ui.notifications.info('Técnica adicionada à ficha.');
 return confirmed;
}
