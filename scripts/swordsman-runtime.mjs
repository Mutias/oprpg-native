import {actorCommand,damageInside} from './services.mjs';
import {swordsmanEffect,swordsmanPosture,swordsmanLevel,swordsmanState} from './swordsman-rules.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
export async function observeSwordActivity(actor,changes){
 if(!changes.flags?.['oprpg-native']?.lastActivity&&!changes['flags.oprpg-native.lastActivity'])return;
 const operation=actor.getFlag('oprpg-native','lastActivity');if(!operation?.attack||operation.prepared)return;
 const item=actor.items.find(item=>item.uuid===operation.itemUUID);if(!item)return;
 if(item.type==='weapon'&&swordsmanEffect(actor,'clear'))await actorCommand(actor,async()=>{const ids=actor.effects.filter(effect=>effect.flags?.['oprpg-native']?.swordsman?.kind==='clear').map(effect=>effect.id);if(ids.length)await actor.deleteEmbeddedDocuments('ActiveEffect',ids);});
 const target=operation.targetActorUUID?await fromUuid(operation.targetActorUUID):null;if(!target||target.uuid===actor.uuid)return;
 if(item.type==='weapon'&&swordsmanEffect(target,'baki'))await actorCommand(target,async()=>{const ids=target.effects.filter(effect=>effect.flags?.['oprpg-native']?.swordsman?.kind==='baki').map(effect=>effect.id);if(ids.length)await target.deleteEmbeddedDocuments('ActiveEffect',ids);});
 const melee=operation.swordsman?.melee??(item.type==='weapon'?!weaponProperties(item).ranged:/toque|corpo a corpo/i.test(operation.activity.range??''));
 if(!melee||!Number.isFinite(operation.targetDistance)||operation.targetDistance>1.5||!swordsmanPosture(target,'hattoryu'))return;
 const pending=await actorCommand(target,async()=>{
  const state=swordsmanState(target);if(state.pendingMantle?.[operation.requestId])return state.pendingMantle[operation.requestId];if((state.mantleAttacks??[]).includes(operation.requestId))return null;
  const level=swordsmanLevel(target.system),roll=await new Roll(`1d${level>=17?12:level>=13?10:level>=9?8:level>=5?6:4}`).evaluate();
  state.mantleAttacks=[...(state.mantleAttacks??[]),operation.requestId].slice(-64);state.pendingMantle??={};state.pendingMantle[operation.requestId]={actorUUID:actor.uuid,amount:roll.total};await target.update({'flags.oprpg-native.swordsman':state});
  try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:target}),flavor:'Manto de Lâminas · dano automático ao atacante'});}catch{}return {amount:roll.total};
 });
 if(!pending)return;
 await actorCommand(actor,()=>damageInside(actor,{components:[{type:'slashing',amount:pending.amount}],requestId:`mantle:${operation.requestId}`}));
 await actorCommand(target,async()=>{const state=swordsmanState(target);delete state.pendingMantle?.[operation.requestId];await target.update({'flags.oprpg-native.swordsman':state});});
}
