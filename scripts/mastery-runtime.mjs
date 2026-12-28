import {masteryStatuses} from './mastery-expanded-rules.mjs';
import {expandedMasteryTickInside,expandedMasteryTargetInside,observeExpandedMasteryMessage} from './mastery-expanded-runtime.mjs';
import {masteryMetadata,masteryTrait,masteryParameter,masteryEffect,fruitActivity} from './mastery-rules.mjs';
import {masteryEffectData,synchronizeMasteryInside} from './mastery-services.mjs';
import {actorCommand,damageInside} from './services.mjs';
import {savingThrowInside} from './target-resolution.mjs';
import {timedBoundary,timerExpired,lifecycleOf} from './lifecycle.mjs';
import {individualityImmunities} from './individuality-rules.mjs';
import {royalSusceptible} from './haki-targets.mjs';
import {hakiEffectData} from './haki-use.mjs';

const authority=()=>game.user?.isGM&&(!game.users.activeGM||game.users.activeGM.id===game.user.id);
export async function applyMasteryTargetInside(item,target,operation,{amount=0,damage=0}={}){
 await expandedMasteryTargetInside(item,target,operation,{hit:true,damage});
 const id=item.system.identifier;
 if(id==='forca-lendaria'){
  if(!masteryTrait(item.actor,id))return;
  if(!target.effects.some(effect=>effect.flags?.['oprpg-native']?.mastery?.operation===operation.requestId))await target.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,'legendary-psychic',{operation:operation.requestId,formula:masteryParameter(item.actor,id,'recurring','3d8'),encounter:game.combat?.started?game.combat.id:null})]);
 }
 if(['emissao-deifica','noryoku-hunter'].includes(id)){
  const kind=id==='emissao-deifica'?'deific-paralysis':'noryoku-lock';
  if(!target.effects.some(effect=>effect.flags?.['oprpg-native']?.mastery?.operation===operation.requestId))await target.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,kind,{operation:operation.requestId,boundary:timedBoundary(game.combat,target),...(!game.combat?.started?{seconds:6}:{}),...(id==='emissao-deifica'?{statuses:['paralyzed']}:{})})]);
 }
}
export async function masteryTickInside(actor,{start=false,encounterEnded=null}={}){
 const remove=[];
 for(const effect of actor.effects){
  const meta=effect.flags?.['oprpg-native']?.mastery;if(!meta)continue;
  if(meta.kind==='fruit-lock'&&meta.aura){const aura=await fromUuid(meta.aura);if(!aura||aura.disabled){remove.push(effect.id);continue;}}
  if(meta.until!==undefined&&meta.until<=game.time.worldTime||meta.boundary&&timerExpired(meta.boundary,game.combat)||encounterEnded&&meta.encounter===encounterEnded){remove.push(effect.id);continue;}
  if(meta.kind==='legendary-psychic'){
   if(!meta.encounter&&game.combat?.started){meta.encounter=game.combat.id;await effect.update({'flags.oprpg-native.mastery.encounter':meta.encounter});}
   const source=await fromUuid(meta.sourceUUID);
   if(!source||source.statuses.has('unconscious')||source.system.vitalityState?.dead){remove.push(effect.id);continue;}
   const epoch=game.combat?.started?game.combat.id+':'+game.combat.round+':'+game.combat.turn:null;
   if(start&&epoch&&meta.lastTick!==epoch){const roll=await new Roll(meta.formula).evaluate();await effect.update({'flags.oprpg-native.mastery.lastTick':epoch});await damageInside(actor,{components:[{type:'psychic',amount:roll.total}],requestId:effect.uuid+':'+epoch});try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:'Força Lendária · dano Psíquico'});}catch{}}
  }
 }
 if(remove.length)await actor.deleteEmbeddedDocuments('ActiveEffect',remove);
 await expandedMasteryTickInside(actor,{start,encounterEnded});
}
function inAura(source,target,radius){
 if(!canvas?.grid?.measurePath)return false;
 return (source.getActiveTokens?.()??[]).some(a=>(target.getActiveTokens?.()??[]).some(b=>a.scene?.id===b.scene?.id&&(source.uuid===target.uuid||a.document.disposition*b.document.disposition<0)&&canvas.grid.measurePath([a.center,b.center]).distance<=radius));
}
export async function suppressFruitInside(actor){
 const ids=new Set(actor.items.filter(fruitActivity).map(item=>item.uuid)),effects=actor.effects.filter(effect=>ids.has(effect.origin)||ids.has(effect.flags?.['oprpg-native']?.sourceItem));
 if(effects.length)await actor.deleteEmbeddedDocuments('ActiveEffect',effects.map(effect=>effect.id));
 if(actor.system.fruit.category!=='none'&&actor.system.fruit.form!=='normal')await actor.update({'system.fruit.form':'normal','system.fruit.point':'','system.fruit.heavyPoint':false});
 const state=lifecycleOf(actor);if(state.concentration&&ids.has(state.concentration.itemUUID)){delete state.concentration;await actor.update({'flags.oprpg-native.lifecycle':state});}
}
let auraQueue=Promise.resolve();
export function synchronizeMasteryAuras(){
 if(!authority()||!globalThis.canvas?.ready)return Promise.resolve();
 const run=async()=>{
  const actors=[...new Map(canvas.tokens.placeables.filter(token=>token.actor).map(token=>[token.actor.uuid,token.actor])).values()],sources=actors.flatMap(actor=>{return [masteryEffect(actor,'royal-aura'),masteryEffect(actor,'aura-abissal')].filter(Boolean).map(effect=>({actor,effect}));});
  for(const target of actors){
   const nearby=sources.filter(({actor,effect})=>inAura(actor,target,effect.flags['oprpg-native'].mastery.radius));
   await actorCommand(target,async()=>{
    const locks=target.effects.filter(effect=>effect.flags?.['oprpg-native']?.mastery?.kind==='fruit-lock'),stale=locks.filter(effect=>!nearby.some(source=>source.effect.flags['oprpg-native'].mastery.kind==='royal-aura'&&source.effect.uuid===effect.flags['oprpg-native'].mastery.aura));
    if(stale.length)await target.deleteEmbeddedDocuments('ActiveEffect',stale.map(effect=>effect.id));
    for(const {actor:source,effect} of nearby){
     const meta=effect.flags['oprpg-native'].mastery,item=await fromUuid(meta.sourceItem);if(!item)continue;
     if(meta.kind==='royal-aura'&&!locks.some(lock=>lock.flags['oprpg-native'].mastery.aura===effect.uuid)){await target.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,'fruit-lock',{seconds:Math.max(0,meta.until-game.time.worldTime),aura:effect.uuid})]);await suppressFruitInside(target);}
     if(source.uuid===target.uuid||meta.seen?.includes(target.uuid))continue;
     await effect.update({'flags.oprpg-native.mastery.seen':[...new Set([...(meta.seen??[]),target.uuid])]});
     const deific=Boolean(masteryTrait(source,'emissao-deifica'));
     if(!royalSusceptible(source,target,{fear:meta.outcome==='frightened',deific}))continue;
     const dc=8+source.system.proficiency.bonus+source.system.attributes.will.modifier+masteryParameter(source,'emissao-deifica','sovereigntyDC'),save=await savingThrowInside(target,'will',dc,{disadvantage:true});
     if(!save.success)await target.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,'royal-presence',{seconds:meta.outcome==='unconscious'?300:180,statuses:[meta.outcome],wakeOnDamage:meta.outcome==='unconscious',sovereignFear:deific})]);
     else if(royalSusceptible(source,target,{deific}))await target.createEmbeddedDocuments('ActiveEffect',[hakiEffectData(item,'royal-pressure',{seconds:Math.max(0,meta.until-game.time.worldTime),auraUUID:effect.uuid,radius:meta.radius})]);
    }
   });
  }
 };
 auraQueue=auraQueue.catch(()=>{}).then(run);return auraQueue;
}
export function registerMasteryRuntime(){
 if(!Hooks.on)return;
 Hooks.on('preCreateActiveEffect',(effect,data)=>{const actor=effect.parent;if(actor?.documentName==='Actor'&&data.statuses?.length)effect.updateSource({statuses:[...masteryStatuses(actor,data.statuses)]});});
 for(const event of ['createChatMessage','updateChatMessage'])Hooks.on(event,message=>{if(authority())void observeExpandedMasteryMessage(message).catch(error=>console.error('OP RPG · Maestrias no chat',error));});
 Hooks.on('preUpdateActor',(actor,changes)=>{const form=changes.system?.fruit?.form??changes['system.fruit.form'];if(form&&form!=='normal'&&masteryEffect(actor,'fruit-lock')){ui.notifications.warn('Liberação Magnífica está suprimindo as transformações de Akuma no Mi.');return false;}});
 const sync=actor=>{if(!authority()||actor?.type==='ship'||!actor?.isOwner||!actor.items.some(item=>masteryMetadata(item)?.kind==='trait'))return;void actorCommand(actor,()=>synchronizeMasteryInside(actor)).catch(error=>console.error('OP RPG · Maestrias',error));};
 Hooks.once('ready',()=>{for(const actor of game.actors)sync(actor);});
 Hooks.on('updateActor',(actor,changes)=>{if(changes.system?.progression||changes.system?.haki||changes.system?.fruit||changes.system?.attributes)sync(actor);if(changes.system?.vitality||changes.effects)for(const target of game.actors)if(target.effects.some(effect=>effect.flags?.['oprpg-native']?.mastery?.kind==='legendary-psychic'))void actorCommand(target,()=>masteryTickInside(target)).catch(console.error);});
 for(const name of ['createItem','updateItem','deleteItem','createActiveEffect','updateActiveEffect','deleteActiveEffect'])Hooks.on(name,document=>{const actor=document.parent?.documentName==='Actor'?document.parent:document.parent?.actor;if(masteryMetadata(document)||document.flags?.['oprpg-native']?.classAutomation?.style==='mastery')sync(actor);if(document.flags?.['oprpg-native']?.mastery?.kind&&['royal-aura','aura-abissal'].includes(document.flags['oprpg-native'].mastery.kind))void synchronizeMasteryAuras().catch(console.error);if(name==='createActiveEffect'&&document.parent?.documentName==='Actor'&&document.statuses?.has?.('unconscious'))for(const target of game.actors)if(target.effects.some(effect=>effect.flags?.['oprpg-native']?.mastery?.kind==='legendary-psychic'&&effect.flags['oprpg-native'].mastery.sourceUUID===document.parent.uuid))void actorCommand(target,()=>masteryTickInside(target)).catch(console.error);});
 Hooks.on('updateCombat',combat=>{if(!authority())return;for(const actor of new Set(combat.turns.map(turn=>turn.actor).filter(Boolean)))void actorCommand(actor,()=>masteryTickInside(actor,{start:combat.combatant?.actor?.uuid===actor.uuid})).catch(console.error);});
 Hooks.on('deleteCombat',combat=>{if(!authority())return;for(const actor of new Set([...game.actors,...(combat.turns??[]).map(turn=>turn.actor).filter(Boolean)]))if(actor.effects.some(effect=>effect.flags?.['oprpg-native']?.mastery))void actorCommand(actor,()=>masteryTickInside(actor,{encounterEnded:combat.id})).catch(console.error);});
 Hooks.on('updateWorldTime',()=>{if(!authority())return;for(const actor of game.actors)if(actor.effects.some(effect=>effect.flags?.['oprpg-native']?.mastery))void actorCommand(actor,()=>masteryTickInside(actor)).catch(console.error);void synchronizeMasteryAuras().catch(console.error);});
 Hooks.on('updateToken',()=>{void synchronizeMasteryAuras().catch(console.error);});Hooks.on('canvasReady',()=>{void synchronizeMasteryAuras().catch(console.error);});
}
