import {actorCommand,damageInside} from './services.mjs';
import {hakiRank,hakiState,hakiTalent,hakiParameter,hakiEnabled,hakiShieldMax,synchronizeHakiEffects} from './haki-rules.mjs';
import {hakiControls,hakiResourceId,hakiEffectData,synchronizeHakiReservesInside} from './haki-use.mjs';
import {timerExpired,lifecycleOf} from './lifecycle.mjs';
import {savingThrowInside} from './target-resolution.mjs';
const authority=()=>game.user?.isGM&&(!game.users.activeGM||game.users.activeGM.id===game.user.id);
export async function hakiTickInside(actor,{ended=null}={}){
 if(!actor.system.haki||!actor.isToken&&!actor.pack&&game.actors.get(actor.id)!==actor)return;
 const state=hakiState(actor),before=JSON.stringify(state),updates={},remove=[],life=lifecycleOf(actor),active=[...actor.system.haki.active];
 const combat=game.combat,inside=combat?.started&&combat.turns.some(turn=>turn.actor?.uuid===actor.uuid);
 if(inside&&!state.encounter)state.encounter=combat.id;
 if(state.encounter&&(!inside||ended===state.encounter)){
  delete state.encounter;delete state.extraordinary;delete state.extraordinaryReady;delete state.movementUses;delete state.royalEpoch;delete state.royalReady;delete state.commonCredit;
  updates['system.haki.shieldReadyAt']=game.time.worldTime+hakiParameter(actor,'endurecimento-defensivo','renewal',600);
  updates['system.resources']=actor.system.resources.map(row=>{const item=actor.items.get(row.source?.split('.').at(-1));return item?.type==='hakiTalent'&&hakiControls(item).some(control=>control.recovery==='encounter'&&hakiResourceId(item,control.key)===row.id)?{...row,value:row.max}:row;});
 }
 const shieldReadyAt=updates['system.haki.shieldReadyAt']??actor.system.haki.shieldReadyAt;
 if(!inside&&shieldReadyAt!==null&&shieldReadyAt<=game.time.worldTime&&actor.system.haki.shield<hakiShieldMax(actor)){updates['system.haki.shield']=hakiShieldMax(actor);updates['system.haki.shieldReadyAt']=game.time.worldTime+hakiParameter(actor,'endurecimento-defensivo','renewal',600);}
 for(const effect of actor.effects){const meta=effect.flags?.['oprpg-native']?.haki;if(!meta)continue;
  const concentrationLost=meta.concentration&&![life.concentration,...life.extraConcentrations??[]].some(row=>row?.id===meta.concentration);
  if(concentrationLost){const index=active.indexOf(meta.kind);if(index>=0)active.splice(index,1);continue;}
  if(meta.encounter&&(!combat?.started||combat.id!==meta.encounter)||meta.until!==undefined&&meta.until<=game.time.worldTime||meta.boundary&&timerExpired(meta.boundary,combat)||meta.itemUUID?.startsWith(actor.uuid+'.Item.')&&!actor.items.get(meta.itemUUID.split('.').at(-1))){remove.push(effect.id);const index=active.indexOf(meta.kind);if(index>=0)active.splice(index,1);}
 }
 if(state.royalRevivalAt!==undefined&&state.royalRevivalAt<=game.time.worldTime){
  delete state.royalRevivalAt;const levels=hakiParameter(actor,'vontade-do-rei','exhaustion',5);state.royalExhaustionRemaining=levels;
  updates['system.exhaustion']=Math.min(6,actor.system.exhaustion+levels);
  await actor.createEmbeddedDocuments('ActiveEffect',[hakiEffectData(hakiTalent(actor,'vontade-do-rei'),'royal-paralysis',{seconds:3600,statuses:['paralyzed']})]);
 }
 if(remove.length)await actor.deleteEmbeddedDocuments('ActiveEffect',remove);
 if(JSON.stringify(active)!==JSON.stringify(actor.system.haki.active))updates['system.haki.active']=active;
 if(JSON.stringify(state)!==before)updates['flags.oprpg-native.hakiState']=state;
 if(Object.keys(updates).length)await actor.update(updates);
}
function near(source,target,radius){return (source.getActiveTokens?.()??[]).some(a=>(target.getActiveTokens?.()??[]).some(b=>a.scene?.id===b.scene?.id&&a.document.disposition*b.document.disposition<0&&canvas.grid.measurePath([a.center,b.center]).distance<=radius));}
async function crushingTurn(actor,combat){
 for(const source of new Set(combat.turns.map(turn=>turn.actor).filter(Boolean))){
  if(source===actor||!hakiEnabled(source,'presenca-esmagadora')||hakiTalent(actor,'rei')||actor.system.haki?.kingAllowed||(actor.system.npcHaki?.kingStage&&actor.system.npcHaki.kingStage!=='none')||!near(source,actor,hakiParameter(source,'presenca-esmagadora','range',3)))continue;
  await actorCommand(actor,async()=>{const state=hakiState(actor),stamp=combat.id+':'+combat.round+':'+combat.turn+':'+source.uuid;if((state.crushingTicks??[]).includes(stamp))return;state.crushingTicks=[...(state.crushingTicks??[]),stamp].slice(-64);await actor.update({'flags.oprpg-native.hakiState':state});const save=await savingThrowInside(actor,'will',8+source.system.proficiency.bonus+source.system.attributes.will.modifier);if(!save.success){const roll=await new Roll(hakiParameter(source,'presenca-esmagadora','damage','2d6')).evaluate();await damageInside(actor,{components:[{type:'psychic',amount:roll.total}],requestId:'haki-presence:'+stamp});await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:source}),flavor:'Presença Esmagadora · '+actor.name});}});
 }
}
export function registerHakiRuntime(){
 const sync=async item=>{if(authority())try{await synchronizeHakiEffects(item);}catch(error){console.error('OP RPG · efeitos de Haki',item.uuid,error);}};
 Hooks.once('ready',async()=>{if(!authority())return;for(const item of [...game.items,...game.actors.contents.flatMap(actor=>[...actor.items])])await sync(item);for(const actor of game.actors)if(actor.system.haki)await actorCommand(actor,async()=>{await synchronizeHakiReservesInside(actor);await hakiTickInside(actor);});});
 Hooks.on('createItem',sync);Hooks.on('updateItem',sync);
 const reserves=item=>{if(authority()&&item?.type==='hakiTalent'&&item.actor)void actorCommand(item.actor,()=>synchronizeHakiReservesInside(item.actor)).catch(console.error);};
 Hooks.on('updateItem',(item,changes)=>{if(changes.system?.hakiTalent||changes['system.hakiTalent.rank']!==undefined)reserves(item);});
 Hooks.on('updateActiveEffect',effect=>reserves(effect.parent));
 const tick=(actor,options)=>{if(authority()&&actor?.system.haki)void actorCommand(actor,()=>hakiTickInside(actor,options)).catch(error=>console.error('OP RPG · ciclo de Haki',error));};
 Hooks.on('updateWorldTime',()=>{for(const actor of game.actors)if(actor.system.haki&&(actor.system.haki.shieldReadyAt!==null||actor.effects.some(effect=>effect.flags?.['oprpg-native']?.haki)||hakiState(actor).royalRevivalAt!==undefined))tick(actor);});
 Hooks.on('updateCombat',(combat,changes)=>{for(const actor of new Set(combat.turns.map(turn=>turn.actor).filter(Boolean)))tick(actor);if(authority()&&combat.started&&(changes.turn!==undefined||changes.round!==undefined)&&combat.combatant?.actor)void crushingTurn(combat.combatant.actor,combat).catch(console.error);});
 Hooks.on('deleteCombat',combat=>{for(const actor of game.actors)if(hakiState(actor).encounter===combat.id||actor.effects.some(effect=>effect.flags?.['oprpg-native']?.haki?.encounter===combat.id))tick(actor,{ended:combat.id});});
 Hooks.on('updateActor',(actor,changes)=>{if(changes.flags?.['oprpg-native']?.lifecycle||changes.system?.haki)tick(actor);});
}
