import {swordsmanPosture,POSTURES} from '../swordsman-rules.mjs';
import {individualityMetadata,individualityState,hasIndividuality} from '../individuality-rules.mjs';
import {hakiControls} from '../haki-use.mjs';
import {effectSourceInfo,activeCharacterBuffs} from '../buff-attribution.mjs';
const toggles=new Set(['diable-jambe','enfer-de-flammes','overdrive','aura-bestial','aura-demoniaca','apogeu','filho-do-mar','super-soldado','overclock','piloto-automatico','cyborg-tech-giga-arm','cyborg-tech-proto-body','6-habilidades']);
const kinds={'diable-jambe':'diable','enfer-de-flammes':'enfer','aura-demoniaca':'demon','piloto-automatico':'autopilot'};
const controlOriginLabel=item=>{
 const tags=item.system?.tags??[],meta=item.flags?.['oprpg-native']??{};
 if(meta.swordsmanReviewed||tags.includes('style:espadachim-careca'))return Object.hasOwn(POSTURES,item.system?.identifier)?'Espadachim Revisado · Postura':'Espadachim Revisado';
 if(meta.blacklegReviewed||tags.includes('style:black-leg'))return 'Black Leg';
 if(meta.karateReviewed||tags.includes('style:carateca-homem-peixe'))return 'Carateca Homem-Peixe';
 if(meta.guerrilheiroReviewed||tags.includes('style:guerrilheiro'))return 'Guerrilheiro';
 if(meta.cyborgReviewed||tags.includes('style:ciborgue'))return 'Ciborgue';
 if(meta.rokushikiReviewed||tags.includes('style:rokushiki'))return 'Rokushiki';
 if(item.type==='hakiTalent')return 'Haki';
 if(meta.mastery)return 'Maestria';
 if(individualityMetadata(item))return 'Singularidade / Defeito';
 return 'Característica';
};
export function playerEffectContext(actor,rows){
 const documents=[...(actor.allApplicableEffects?.()??actor.effects??[])],items=[...actor.items];
 const visible=rows.filter(row=>{
  const effect=documents.find(effect=>effect.uuid===row.uuid),meta=effect?.flags?.['oprpg-native']??{};
  if(!effect)return false;
  if(effect.parent?.documentName==='Item')return false;
  if(Object.values(meta).some(value=>value&&typeof value==='object'&&(value.hidden||/(?:-pending|-ready|^prepared:)/.test(value.kind??''))))return false;
  return row.active||row.disabled&&row.editable&&!effect.isSuppressed;
 }).map(row=>{
  const effect=documents.find(effect=>effect.uuid===row.uuid);
  const info=effect?effectSourceInfo(actor,effect):{sourceCategory:'Efeito Ativo',buffSummary:''};
  return Object.assign(row,{sourceCategory:info.sourceCategory,buffSummary:info.buffSummary});
 });
 const controls=[];
 for(const item of items){
  const id=item.system.identifier,meta=item.flags?.['oprpg-native']??{},individuality=individualityMetadata(item),mastery=meta.mastery;
  const posture=meta.swordsmanReviewed&&Object.hasOwn(POSTURES,id);
  const haki=item.type==='hakiTalent'&&actor.system.haki?.learned?.includes(item.uuid)?hakiControls(item).filter(control=>control.kind==='toggle'):[];
  if(posture&&!swordsmanPosture(actor,id))continue;
  if(individuality&&!hasIndividuality(actor,id))continue;
  if(individuality?.action==='addiction'&&!(individualityState(actor).addiction?.days>0))continue;
  if(!posture&&!haki.length&&!(item.type==='feature'&&toggles.has(id))&&!individuality?.action&&!(mastery?.kind==='trait'&&mastery.action&&!['passive','damage','reference','voice'].includes(mastery.action)))continue;
  const source=documents.find(effect=>effect.active&&visible.some(row=>row.uuid===effect.uuid)&&(effect.origin===item.uuid||Object.values(effect.flags?.['oprpg-native']??{}).some(value=>value&&typeof value==='object'&&(value.sourceItem===item.uuid||value.kind===(kinds[id]??id)))));
  if(source){const row=visible.find(row=>row.uuid===source.uuid);row.controlId=item.id;continue;}
  const active=Boolean(posture||haki.some(control=>control.active));
  controls.push({id:item.id,name:item.name,img:item.img,active,sourceCategory:controlOriginLabel(item),label:posture?'Ativo automaticamente':active?'Ativo':'Disponível para usar'});
 }
 return {referencePlayerEffects:visible,referenceEffectControls:controls,referenceActiveBuffs:activeCharacterBuffs(actor)};
}
