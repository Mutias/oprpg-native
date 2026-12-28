import {handlers,martial,ranged,special} from './technique-runtime.mjs';
import {atiradorEffectActive} from './atirador-rules.mjs';
import {syncKujaTraining} from './training-specials.mjs';
import {chooseZoneConcentration} from './individuality-ui.mjs';
import {professionTimeInside} from './profession-services.mjs';
import {individualityTimeInside,synchronizeIndividualityProgressInside,operateIndividualityInside} from './individuality-services.mjs';
import {hasIndividuality,individualityState} from './individuality-rules.mjs';
import {rokushikiEffectActive,rokushikiEffect} from './rokushiki-rules.mjs';
import {synchronizeClassEffects} from './class-effects.mjs';
import {rechargeUsesInside,recoverTimedUsesInside} from './use-recovery.mjs';
import {rokushikiTurnInside,rokushikiTargetTurnInside} from './rokushiki-services.mjs';
import {cyborgEffectActive,cyborgLevel,cyborgState} from './cyborg-rules.mjs';
import {cyborgTimeInside,synchronizeCyborgEncounterInside,cyborgGrabTurnInside} from './cyborg-services.mjs';
import {guerrilheiroEffectActive} from './guerrilheiro-rules.mjs';
import {synchronizeGuerrilheiroInside,regenerateSoldierInside} from './guerrilheiro-services.mjs';
import {observeBlacklegActivity} from './blackleg-targets.mjs';
import {blacklegEffectActive} from './blackleg-rules.mjs';
import {observeSwordActivity} from './swordsman-runtime.mjs';
import {swordsmanEffectActive} from './swordsman-rules.mjs';
import {repeatTechniqueConditionsInside} from './target-resolution.mjs';
import {karateTurnInside,hinowaraMovement} from './karate-runtime.mjs';
import {synchronizeKarateInside,synchronizeKarate} from './karate-services.mjs';
import {karateEffect,karateTrait} from './karate-rules.mjs';
import {combatContext} from './combat-rules.mjs';
import {actorCommand,damageInside} from './services.mjs';
import {lifecycleOf,timerExpired,canConcentrate} from './lifecycle.mjs';
import {actorNumbers} from './actor-numbers.mjs';
import {automaticSuffocation,automaticRegeneration} from './automation-policy.mjs';
import {limitResourceChanges} from './resource-limits.mjs';
const actorAvailable=actor=>actor.isToken||actor.pack||game.actors?.get(actor.id)===actor;
export function synchronizeResourceBounds(actor){
  return actorCommand(actor,async()=>{
    if(!actorAvailable(actor))return {};
    const changes=limitResourceChanges({},actor.system,actor.toObject().system);
    if(Object.keys(changes).length)await actor.update(changes);
    return changes;
  });
}
export function isRuntimeAuthority(){return game.user?.isGM&&(!game.users?.activeGM||game.users.activeGM.id===game.user.id);}
export async function cleanConcentrationEffects(source){
  const life=lifecycleOf(source),held=[life.concentration,...life.extraConcentrations??[],...life.pendingConcentrations??[]].filter(Boolean);
  const actors=new Map([...(game.actors??[]),...(game.combat?.turns??[]).map(turn=>turn.actor).filter(Boolean)].map(actor=>[actor.uuid,actor]));
  for(const target of actors.values()){const ids=[...(target.effects??[])].filter(effect=>{const flags=effect.flags?.['oprpg-native'];return flags?.concentrationSource===source.uuid&&!held.some(entry=>entry.id===flags.concentrationId);}).map(effect=>effect.id);if(ids.length&&target.isOwner)await target.deleteEmbeddedDocuments('ActiveEffect',ids);}
}
export async function expireActorTimers(actor,combat=game.combat){
  if(!actorAvailable(actor))return;
  if(actor.getFlag('oprpg-native','professions'))await professionTimeInside(actor);
  if(actor.type!=='ship'){await recoverTimedUsesInside(actor);await individualityTimeInside(actor);}
  const state=lifecycleOf(actor);
  const epoch=combat?.started&&combat.turns.some(turn=>turn.actor?.uuid===actor.uuid)?combatContext(combat,actor)?.ownEpoch:null;
  if(!actor.effects.some(effect=>!effect.disabled&&effect.flags?.['oprpg-native']?.individuality?.kind==='zone'&&(effect.flags['oprpg-native'].individuality.until??Infinity)>game.time.worldTime)&&(state.extraConcentrations?.length)){state.pendingConcentrations=[state.concentration,...state.extraConcentrations].filter(Boolean);delete state.concentration;delete state.extraConcentrations;await actor.update({'flags.oprpg-native.lifecycle':state});}
  const effects=[...(actor.effects??[])].filter(effect=>{const flags=effect.flags?.['oprpg-native'];
    if(flags?.atirador&&!effect.disabled&&!effect.isSuppressed)return !atiradorEffectActive(actor,effect);
    if(flags?.techniqueRule?.until<=game.time.worldTime)return true;
    const imported=effect.flags?.['oprpg-native']?.techniqueCondition;if(imported)return imported.until<=game.time.worldTime;const basic=effect.flags?.['oprpg-native']?.basic;if(basic?.until!==undefined)return basic.until<=game.time.worldTime;const individuality=effect.flags?.['oprpg-native']?.individuality;if(individuality?.until!==undefined)return individuality.until<=game.time.worldTime;if(effect.flags?.['oprpg-native']?.rokushiki)return !rokushikiEffectActive(actor,effect);if(effect.flags?.['oprpg-native']?.cyborg)return !cyborgEffectActive(actor,effect);if(effect.flags?.['oprpg-native']?.guerrilheiro)return !guerrilheiroEffectActive(actor,effect);if(effect.flags?.['oprpg-native']?.blackleg)return !blacklegEffectActive(actor,effect);const sword=effect.flags?.['oprpg-native']?.swordsman;if(sword)return !swordsmanEffectActive(actor,effect)||sword.boundary&&timerExpired(sword.boundary,combat);const data=effect.flags?.['oprpg-native']?.karate;return data&&(data.until!==undefined&&data.until<=game.time.worldTime||data.untilTurn&&data.untilTurn!==epoch);});
  if(effects.length){await actor.deleteEmbeddedDocuments('ActiveEffect',effects.map(effect=>effect.id));if(actor.system.exhaustion>=6&&effects.some(effect=>effect.flags?.['oprpg-native']?.guerrilheiro?.kind==='super'))await actor.update({'system.vitality.value':0});}
  if(actor.getFlag('oprpg-native','temporarySource')==='rokushiki:tekkai'&&!rokushikiEffect(actor,'tekkai'))await actor.update({'system.vitality.temporary':0,'flags.oprpg-native.temporarySource':null});
  if(state.karateBreath&&!karateTrait(actor,'waves')){state.breathUntil=Math.min(state.breathUntil,state.breathNormalUntil);delete state.karateBreath;await actor.update({'flags.oprpg-native.lifecycle':state});}
  if(automaticSuffocation()&&state.breathUntil!==undefined&&game.time.worldTime>=state.breathUntil){delete state.breathUntil;await actor.toggleStatusEffect('suffocated',{active:true});await actor.update({'flags.oprpg-native.lifecycle':state});}
  const expired=(state.timers??[]).filter(timer=>(timer.reason!=='suffocation'||automaticSuffocation())&&timerExpired(timer,combat));
  if(!expired.length)return;
  for(const timer of expired){
    if(timer.reason==='chaseBlind')await actor.update({'system.environment.chaseBlind':false});
    if(timer.reason==='anchorStop'&&actor.system.naval?.anchorDown)await actor.update({'system.naval.currentKnots':0});
    if(timer.reason==='navalImpulse'&&actor.type==='ship')await actor.update({'system.naval.currentBonusKnots':Number(timer.prevBonusKnots??0)});
    if(timer.effectId&&actor.effects?.get(timer.effectId))await actor.deleteEmbeddedDocuments('ActiveEffect',[timer.effectId]);
    if(timer.status&&timer.reason!=='suffocation'&&actor.toggleStatusEffect)await actor.toggleStatusEffect(timer.status,{active:false});
    if(timer.reason==='suffocation'&&actor.statuses?.has('suffocated'))await actor.update({'system.vitalityState.dead':true});
    if(timer.temporarySource&&actor.getFlag('oprpg-native','temporarySource')===timer.temporarySource)await actor.update({'system.vitality.temporary':0,'flags.oprpg-native.temporarySource':null});
    if(timer.clearExpertiseId&&actor.getFlag('oprpg-native','expertise')?.id===timer.clearExpertiseId)await actor.update({'flags.oprpg-native.expertise':null});
  }
  state.timers=(state.timers??[]).filter(timer=>!expired.includes(timer));
  if(state.concentration?.prepared&&combat?.started){const turn=combat.turns.findIndex(entry=>entry.actor?.uuid===actor.uuid);const epoch=`${combat.id}:${combat.turns[turn]?.id}:${combat.turn>=turn?combat.round:combat.round-1}`;if(state.concentration.ownEpoch!==epoch)delete state.concentration;delete state.extraConcentrations;delete state.pendingConcentrations;}
  await actor.update({'flags.oprpg-native.lifecycle':state});
}
export async function combatActorTick(actor,combat){
  return actorCommand(actor,async()=>{
    if(!actorAvailable(actor))return;
    const {basicEncounterInside}=await import('./basic-services.mjs');await basicEncounterInside(actor,combat);
    const individuality=actor.getFlag('oprpg-native','individualities')??{};if(combat.started&&hasIndividuality(actor,'sonolencia')&&individuality.sleepyCombat!==combat.id){await actor.update({'flags.oprpg-native.individualities':{...individuality,sleepyCombat:combat.id}});await operateIndividualityInside(actor.items.find(item=>item.system.identifier==='sonolencia'),{inEncounter:true});}
    await synchronizeCyborgEncounterInside(actor,combat);await synchronizeGuerrilheiroInside(actor,combat);await synchronizeKarateInside(actor,combat);await expireActorTimers(actor,combat);let state=lifecycleOf(actor);
    if(state.concentration&&!canConcentrate(actor)){delete state.concentration;delete state.extraConcentrations;delete state.pendingConcentrations;}
    const own=combat.combatant?.actor?.uuid===actor.uuid,epoch=`${combat.id}:${combat.round}:${combat.turn}`;
    if(own&&state.lastStart!==epoch){
      state.lastStart=epoch;await rechargeUsesInside(actor,{epoch:`${combat.id}:${combat.round}:${actor.uuid}`});await rokushikiTurnInside(actor,epoch);await cyborgGrabTurnInside(actor);await regenerateSoldierInside(actor,epoch);await karateTurnInside(actor,combat,'start');for(const handler of handlers)await handler.turn(actor,'start');state={...lifecycleOf(actor),lastStart:epoch};
      if(state.concentration?.prepared){const ownEpoch=`${combat.id}:${combat.combatant.id}:${combat.round}`;if(ownEpoch!==state.concentration.ownEpoch)delete state.concentration;delete state.extraConcentrations;delete state.pendingConcentrations;}
      const turnReset={};
      if((actor.system.legendaryActions?.max??0)>0&&actor.system.legendaryActions.value!==actor.system.legendaryActions.max)turnReset['system.legendaryActions.value']=actor.system.legendaryActions.max;
      if(actor.system.combat?.state?.reactionUsed)turnReset['system.combat.state.reactionUsed']=false;
      const regeneration=actor.system.npcFeatures?.regeneration??0;
      if(automaticRegeneration()&&regeneration>0&&actor.system.vitality.value>0&&!actor.system.vitalityState?.dead)turnReset['system.vitality.value']=Math.min(actor.system.vitality.max,actor.system.vitality.value+regeneration);
      if(Object.keys(turnReset).length)await actor.update(turnReset);
      if(actor.statuses?.has('suffocated')&&automaticSuffocation()){
        const suffocation=state.suffocation??{combat:combat.id,startRound:combat.round,checks:0};
        if(suffocation.combat!==combat.id){suffocation.combat=combat.id;suffocation.startRound=combat.round;suffocation.checks=0;}
        const grace=Math.max(1,1+actor.system.attributes.constitution.modifier);
        if(combat.round-suffocation.startRound>=grace&&!actor.statuses.has('unconscious')){
          const dc=10+2*suffocation.checks++;const bonus=actorNumbers(actor.system,actor.type).attributes.constitution.saveTotal;
          const roll=await new Roll(`1d20 + ${bonus}`).evaluate();
          if(roll.total<dc){await actor.toggleStatusEffect('unconscious',{active:true});suffocation.unconsciousRound=combat.round;suffocation.unconsciousAt=game.time.worldTime;state.timers=[...(state.timers??[]),{time:game.time.worldTime+60,status:'unconscious',reason:'suffocation'}];}
          try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`Sufocamento · CD ${dc}`},{rollMode:game.settings.get('core','rollMode')});}catch{}
        }
        if(suffocation.unconsciousRound!==undefined&&combat.round-suffocation.unconsciousRound>=10&&actor.statuses.has('suffocated'))await actor.update({'system.vitalityState.dead':true});
        state.suffocation=suffocation;
      }else if(!actor.statuses?.has('suffocated'))delete state.suffocation;
    }
    if(!own&&state.lastStart&&state.lastEnd!==state.lastStart){const ended=state.lastStart;await rokushikiTargetTurnInside(actor,ended);await karateTurnInside(actor,combat,'end');for(const handler of handlers)await handler.turn(actor,'end');await repeatTechniqueConditionsInside(actor,ended);state={...lifecycleOf(actor),lastEnd:ended};if(state.sulong&&(game.time.worldTime-state.sulong.startedAt>=60||state.sulong.combat===combat.id&&combat.round-state.sulong.round>=10)){const exhaustion=Math.min(6,actor.system.exhaustion+1);await actor.update({'system.exhaustion':exhaustion,...(exhaustion===6?{'system.vitality.value':0}:{})});if(exhaustion===6){delete state.sulong;const moonEffects=actor.effects.filter(e=>e.flags?.['oprpg-native']?.mastery?.kind==='amado-pela-lua');if(moonEffects.length)await actor.deleteEmbeddedDocuments('ActiveEffect',moonEffects.map(e=>e.id));}}}
    await actor.update({'flags.oprpg-native.lifecycle':state});
  });
}
export function registerRuntimeEvents(){
  Hooks.once('ready',async()=>{if(!isRuntimeAuthority())return;for(const item of [...game.items,...game.actors.contents.flatMap(actor=>[...actor.items])])try{await synchronizeClassEffects(item);}catch(error){console.error('OP RPG · efeitos das classes',item.uuid,error);}});
  if(!Hooks.on)return;
  ranged.registerRanged?.();
  Hooks.on('preUpdateToken',special.movement);
  Hooks.on('deleteActiveEffect',effect=>{if(isRuntimeAuthority()&&effect.flags?.['oprpg-native']?.techniqueRule)return special.removed(effect);});
  Hooks.on('updateActor',async actor=>{if(isRuntimeAuthority()&&actor.getFlag('oprpg-native','basicAidPending'))try{const {basicAidRecoilInside}=await import('./basic-services.mjs');await actorCommand(actor,()=>basicAidRecoilInside(actor));}catch(error){console.error('OP RPG · retorno de Primeiros Socorros',error);}});
  Hooks.on('updateActor',async(actor,_changes,options)=>{if(isRuntimeAuthority()&&options.opIndividualityTerminal&&hasIndividuality(actor,'doenca-terminal'))await actorCommand(actor,()=>operateIndividualityInside(actor.items.find(item=>item.system.identifier==='doenca-terminal')));});
  Hooks.on('updateActor',async actor=>{
    if(!actor.getFlag('oprpg-native','lifecycle')?.pendingConcentrations?.length)return;
    const owners=game.users.filter(user=>user.active&&!user.isGM&&actor.testUserPermission(user,'OWNER')).sort((a,b)=>a.id.localeCompare(b.id));
    if((owners[0]?.id??game.users.activeGM?.id)===game.user.id)try{await chooseZoneConcentration(actor);}catch(error){ui.notifications.error(error.message);}
  });
  Hooks.on('createChatMessage',message=>{
    if(!isRuntimeAuthority()||!message.rolls?.some(roll=>roll.dice.some(die=>die.faces===20&&die.results.some(result=>result.active!==false&&!result.discarded&&result.result===20))))return;
    const actor=game.actors.get(message.speaker.actor);if(!actor||!hasIndividuality(actor,'zona')||hasIndividuality(actor,'mediocre'))return;
    const item=actor.items.find(item=>item.system.identifier==='zona'),reserve=actor.system.resources.find(row=>row.id==='item:'+item.id);
    if(reserve?.value===0)return;
    void actorCommand(actor,()=>operateIndividualityInside(item)).catch(error=>console.error('OP RPG · Zona',error));
  });
  for(const event of ['createItem','updateItem','deleteItem','createActiveEffect','updateActiveEffect','deleteActiveEffect'])Hooks.on(event,async document=>{
    const actor=document.parent?.documentName==='Actor'?document.parent:document.parent?.actor;
    if(!isRuntimeAuthority()||!actor?.isOwner)return;
    const grappleSource=document.flags?.['oprpg-native']?.karate?.kind==='hinowara'?document.flags['oprpg-native'].karate.sourceUUID:null;if(grappleSource){const source=await fromUuid(grappleSource);if(source){source.reset();source.render(false);}}
    try{await synchronizeResourceBounds(actor);await actorCommand(actor,()=>expireActorTimers(actor));}catch(error){console.error('OP RPG · limites dos recursos',error);}
  });
  Hooks.on('updateActor',async(_actor,changes)=>{const claim=changes.flags?.['oprpg-native']?.lastActivity?.individualityAuraClaim;if(!isRuntimeAuthority()||!claim)return;const target=await fromUuid(claim.actorUUID);if(target?.isOwner)await actorCommand(target,()=>target.update({'flags.oprpg-native.individualities':{...individualityState(target),auraEncounter:claim.encounter}}));});
  Hooks.on('updateActor',async(actor,changes)=>{if(isRuntimeAuthority()&&(changes.system?.progression||changes.system?.haki))try{await actorCommand(actor,async()=>{await synchronizeIndividualityProgressInside(actor);await syncKujaTraining(actor);});}catch(error){console.error('OP RPG Â· individualidades',error);}});
  Hooks.on('updateActor',async(actor,changes)=>{if(isRuntimeAuthority())try{await observeSwordActivity(actor,changes);await observeBlacklegActivity(actor,changes);}catch(error){console.error('OP RPG · Espadachim',error);}});
  Hooks.on('updateActor',async(actor,changes)=>{if(!isRuntimeAuthority()||!changes.flags?.['oprpg-native']?.karateMovement)return;try{await hinowaraMovement(actor,changes.flags['oprpg-native'].karateMovement);}catch(error){console.error('OP RPG · arrasto do Hinowara',error);}});
  Hooks.on('updateActor',async actor=>{if(!isRuntimeAuthority()||actor.type==='ship')return;try{const state=lifecycleOf(actor);if(state.concentration&&!canConcentrate(actor)){delete state.concentration;delete state.extraConcentrations;delete state.pendingConcentrations;await actor.update({'flags.oprpg-native.lifecycle':state});}await cleanConcentrationEffects(actor);}catch(error){console.error('OP RPG · concentração',error);}});
  Hooks.on('deleteActiveEffect',async effect=>{const actor=effect.parent,flags=effect.flags?.['oprpg-native'];if(!isRuntimeAuthority()||actor?.documentName!=='Actor'||flags?.concentrationSource!==actor.uuid)return;await actorCommand(actor,async()=>{const state=lifecycleOf(actor);if(state.concentration?.id===flags.concentrationId&&![...actor.effects].some(other=>other.flags?.['oprpg-native']?.concentrationId===flags.concentrationId)){delete state.concentration;delete state.extraConcentrations;delete state.pendingConcentrations;await actor.update({'flags.oprpg-native.lifecycle':state});}});});
  Hooks.on('createActiveEffect',async effect=>{const actor=effect.parent;if(isRuntimeAuthority()&&actor?.documentName==='Actor'&&actor.type!=='ship'&&!canConcentrate(actor)){const state=lifecycleOf(actor);delete state.concentration;delete state.extraConcentrations;delete state.pendingConcentrations;await actor.update({'flags.oprpg-native.lifecycle':state});}});
  Hooks.on('deleteCombat',async combat=>{if(!isRuntimeAuthority())return;const actors=new Map([...(game.actors??[]),...(combat.turns??[]).map(turn=>turn.actor).filter(Boolean)].map(actor=>[actor.uuid,actor]));for(const actor of actors.values())await actorCommand(actor,async()=>{await synchronizeCyborgEncounterInside(actor,null);await synchronizeGuerrilheiroInside(actor,null);await synchronizeKarateInside(actor,null);await expireActorTimers(actor,null);});});
  for(const event of ['createCombatant','deleteCombatant'])Hooks.on(event,async combatant=>{if(!isRuntimeAuthority()||!combatant.actor)return;try{await synchronizeKarate(combatant.actor,event==='deleteCombatant'?null:combatant.parent);}catch(error){console.error('OP RPG · PC no encontro',error);}});
  Hooks.on('updateCombat',async combat=>{if(!isRuntimeAuthority())return;for(const actor of new Map(combat.turns.filter(turn=>turn.actor).map(turn=>[turn.actor.uuid,turn.actor])).values())try{if(actor.type==='ship')await actorCommand(actor,()=>expireActorTimers(actor,combat));else await combatActorTick(actor,combat);}catch(error){console.error('OP RPG · turno',error);}});
  Hooks.on('updateWorldTime',async()=>{if(!isRuntimeAuthority())return;for(const actor of new Map([...(game.actors??[]),...(game.scenes?.active?.tokens??[]),...(game.combat?.turns??[])].map(document=>document.actor??document).filter(actor=>actor.documentName==='Actor').map(actor=>[actor.uuid,actor])).values())if(actor.getFlag('oprpg-native','professions')||actor.getFlag('oprpg-native','individualities')||actor.system.resources?.some(resource=>['interval','day'].includes(resource.recovery))||cyborgLevel(actor.system)||actor.getFlag('oprpg-native','lifecycle')||[...actor.effects].some(effect=>effect.flags?.['oprpg-native']?.techniqueCondition||effect.flags?.['oprpg-native']?.rokushiki||effect.flags?.['oprpg-native']?.guerrilheiro||effect.flags?.['oprpg-native']?.blackleg||effect.flags?.['oprpg-native']?.karate||effect.flags?.['oprpg-native']?.swordsman||effect.flags?.['oprpg-native']?.techniqueRule||effect.flags?.['oprpg-native']?.atirador))try{await actorCommand(actor,async()=>{await martial.turn(actor,'time');if(cyborgLevel(actor.system))await cyborgTimeInside(actor);const state=lifecycleOf(actor);if(automaticSuffocation()&&state.suffocation?.unconsciousAt!==undefined&&game.time.worldTime-state.suffocation.unconsciousAt>=60&&actor.statuses?.has('suffocated')&&actor.statuses?.has('unconscious'))await actor.update({'system.vitalityState.dead':true});await expireActorTimers(actor);});}catch(error){console.error('OP RPG · duração',error);}});
}
export async function bleedingBeforeMovement(actor){
  if(!actor.statuses?.has('bleeding'))return;
  const epoch=game.combat?.started?`${game.combat.id}:${game.combat.round}:${game.combat.turn}`:`time:${game.time.worldTime}`;
  const state=lifecycleOf(actor);if(state.bleedingEpoch===epoch)return;
  const twisted=actor.effects.find(e=>!e.disabled&&e.flags?.['oprpg-native']?.mastery?.kind==='twist-bleeding');const roll=await new Roll(twisted?.flags['oprpg-native'].mastery.formula??'1d6').evaluate();state.bleedingEpoch=epoch;await actor.update({'flags.oprpg-native.lifecycle':state});
  const bleedMult=Math.max(1,...[...(actor.effects??[])].filter(e=>!e.disabled&&!e.isSuppressed&&e.statuses?.has?.('bleeding')).map(e=>Number(e.flags?.['oprpg-native']?.bleedingMultiplier)||1));
  if(twisted){const dc=twisted.flags['oprpg-native'].mastery.dc??21;try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`Twist the Knife · Sangramento (CD ${dc})`});}catch{}}
  return damageInside(actor,{components:[{type:'slashing',amount:roll.total*bleedMult}],bypassMitigation:true,bypassTemporary:true});
}
