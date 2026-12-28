import {actorCommand,healInside} from './services.mjs';
import {fruitAwake,fruitEffect,fruitItem,fruitState,fruitParameter,fruitSuppressed,fruitLocked,isNightChild,hasZoanFruit} from './fruit-rules.mjs';
import {timerExpired} from './lifecycle.mjs';
const authority=actor=>game.users.activeGM?game.users.activeGM.id===game.user.id:game.users.find(u=>u.active&&actor.testUserPermission(u,'OWNER'))?.id===game.user.id;
export async function clearFruitRestInside(actor){if(!actor.getFlag('oprpg-native','fruitState'))return;const state=fruitState(actor);delete state.monstrousSuccesses;delete state.regenerated;delete state.predatorHP;delete state.predatorPP;delete state.predatorEpoch;delete state.offensiveRound;delete state.prehistoricEncounter;await actor.update({'flags.oprpg-native.fruitState':state});const ids=actor.effects.filter(e=>['free-technique','prepared-technique','extra-damage','extra-dice','refined','elemental'].includes(e.flags?.['oprpg-native']?.fruit?.kind)).map(e=>e.id);if(ids.length)await actor.deleteEmbeddedDocuments('ActiveEffect',ids);}
export async function fruitTickInside(actor,{endEpoch=null,startEpoch=null,worldTime=false}={}){
 const state=fruitState(actor),before=JSON.stringify(state),remove=actor.effects.filter(e=>{const m=e.flags?.['oprpg-native']?.fruit;return m&&(m.until!==undefined&&m.until<=game.time.worldTime||m.boundary&&timerExpired(m.boundary,game.combat)||m.itemUUID?.startsWith(actor.uuid+'.')&&!actor.items.get(m.itemUUID.split('.').at(-1)));}).map(e=>e.id);
 if(remove.length)await actor.deleteEmbeddedDocuments('ActiveEffect',remove);
 const awake=actor.effects.find(e=>!e.disabled&&e.flags?.['oprpg-native']?.fruit?.kind==='awake');if(awake&&(!actor.system.fruit.awakened||fruitSuppressed(actor)))await awake.delete();
 if(fruitAwake(actor)){
  let periods=0;
  if(endEpoch&&state.lastEndEpoch!==endEpoch){state.lastEndEpoch=endEpoch;if(state.paidActivationEpoch!==endEpoch)periods=1;}
  if(worldTime&&!game.combat?.started&&game.time.worldTime>=(state.nextMaintenance??Infinity)){periods=1+Math.floor((game.time.worldTime-state.nextMaintenance)/6);state.nextMaintenance+=periods*6;}
  if(periods||actor.system.power.value===0){const cost=periods*(fruitParameter(actor,'awakening','maintenance',1)+(state.monstrousSuccesses??0));await actor.update({'system.power.value':Math.max(0,actor.system.power.value-cost)});if(actor.system.power.value===0){await awake.delete();await actor.update({'system.vitality.value':Math.min(actor.system.vitality.value,actor.system.vitality.max)});}}
 }
 if(startEpoch&&state.lastStartEpoch!==startEpoch){
  state.lastStartEpoch=startEpoch;
  if(fruitItem(actor,'regeneracao','trait')&&actor.system.vitality.value>0&&!actor.statuses.has('unconscious')){
   const max=fruitParameter(actor,'regeneracao','maximum',3*actor.system.progression.level+10),left=Math.max(0,max-(state.regenerated??0));if(left){const roll=await new Roll(fruitParameter(actor,'regeneracao','healing','1d6 + '+actor.system.attributes.constitution.modifier)).evaluate(),amount=Math.min(left,Math.max(0,roll.total));await healInside(actor,amount);state.regenerated=(state.regenerated??0)+amount;await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:'Regeneração · '+amount+' PV · '+state.regenerated+'/'+max});}
  }
 }
 if(endEpoch&&state.lastPoisonEpoch!==endEpoch){state.lastPoisonEpoch=endEpoch;for(const effect of actor.effects.filter(e=>e.flags?.['oprpg-native']?.fruit?.kind==='poison-sting')){const {savingThrowInside}=await import('./target-resolution.mjs'),save=await savingThrowInside(actor,'constitution',effect.flags['oprpg-native'].fruit.saveDC);if(save.success)await effect.delete();}}
 if(JSON.stringify(state)!==before)await actor.update({'flags.oprpg-native.fruitState':state});
}
export function registerFruitRuntime(){
 const turns=new Map(),tick=(actor,options)=>{if(actor?.type!=='ship'&&actor?.isOwner&&(actor.system.fruit?.category!=='none'||actor.effects.some(e=>e.flags?.['oprpg-native']?.fruit))&&authority(actor))void actorCommand(actor,()=>fruitTickInside(actor,options)).catch(error=>console.error('OP RPG · Akuma no Mi',error));};
 const stamp=c=>c?.started&&c.combatant?.actor?{actor:c.combatant.actor,epoch:c.id+':'+c.round+':'+c.turn}:null;
 Hooks.once('ready',()=>{for(const c of game.combats??[])turns.set(c.id,stamp(c));for(const a of game.actors)if(a.effects.some(e=>e.flags?.['oprpg-native']?.fruit))tick(a);});
 Hooks.on('updateCombat',(combat,changes)=>{if(changes.round===undefined&&changes.turn===undefined)return;const previous=turns.get(combat.id),current=stamp(combat);turns.set(combat.id,current);if(previous&&previous.epoch!==current?.epoch)tick(previous.actor,{endEpoch:previous.epoch});if(current&&current.epoch!==previous?.epoch)tick(current.actor,{startEpoch:current.epoch});});
 Hooks.on('deleteCombat',combat=>{turns.delete(combat.id);});
 Hooks.on('updateWorldTime',()=>{for(const a of game.actors)if(a.effects.some(e=>e.flags?.['oprpg-native']?.fruit))tick(a,{worldTime:true});});
 for(const hook of ['createActiveEffect','updateActiveEffect','deleteActiveEffect'])Hooks.on(hook,effect=>{if(effect.parent?.documentName==='Actor'&&(effect.flags?.['oprpg-native']?.fruit?.kind==='awake'||effect.flags?.['oprpg-native']?.mastery?.kind==='fruit-lock'))tick(effect.parent);});
 Hooks.on('updateActor',(actor,changes)=>{if(changes.system?.fruit||changes.system?.power?.value===0||changes['system.power.value']===0||Object.keys(changes).some(k=>k.startsWith('system.fruit.')))tick(actor);});
 Hooks.on('preCreateItem',item=>{
  const actor=item?.parent;
  if(actor?.documentName!=='Actor'||actor.type==='ship'||item.type!=='fruit')return;
  if(fruitLocked(actor.system)&&!isNightChild(actor.system)){
   ui.notifications?.error?.('Este personagem já consumiu sua Akuma no Mi permanentemente e não pode adicionar outra.');
   return false;
  }
 });
 Hooks.on('preUpdateActor',(actor,changes,options)=>{
  if(actor?.type==='ship'||!fruitLocked(actor?.system)||options?.oprpgFruitGMUnlock)return;
  const expanded=globalThis.foundry?.utils?.expandObject?foundry.utils.expandObject(changes):changes;
  const nextFruit=expanded?.system?.fruit;
  if(!nextFruit)return;
  if(nextFruit.locked===false){
   ui.notifications?.error?.('A Akuma no Mi está travada permanentemente. Apenas o Narrador pode destravá-la.');
   return false;
  }
  const old=actor.system.fruit??{};
  const night=isNightChild(actor.system);
  if(!night){
   const blocked=(nextFruit.category!==undefined&&nextFruit.category!==old.category)
    ||(old.name?.trim()&&nextFruit.name!==undefined&&String(nextFruit.name).trim()!==old.name.trim())
    ||((old.category==='zoan'||hasZoanFruit(actor.system))&&nextFruit.subtype!==undefined&&nextFruit.subtype!==old.subtype)
    ||(old.mode&&nextFruit.mode!==undefined&&nextFruit.mode!==old.mode)
    ||(old.rarity&&nextFruit.rarity!==undefined&&nextFruit.rarity!==old.rarity);
   if(blocked){
    ui.notifications?.error?.('Esta Akuma no Mi já foi consumida permanentemente e não pode ser alterada ou trocada.');
    return false;
   }
  }
 });
}
