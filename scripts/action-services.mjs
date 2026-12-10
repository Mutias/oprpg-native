import {blacklegLevel,blacklegState,blacklegCredit} from './blackleg-rules.mjs';
import {swordsmanAura,swordsmanPosture,swordsmanLevel,swordsmanState} from './swordsman-rules.mjs';
import {blessingBudget} from './karate-services.mjs';
import {karateGrabs} from './karate-rules.mjs';
import {actorCommand} from './services.mjs';
import {bleedingBeforeMovement} from './runtime-events.mjs';
import {combatContext,activationPlan} from './combat-rules.mjs';
import {activeItemRules} from './item-rules.mjs';
import {conditionSet,conditionModifiers} from './conditions.mjs';
import {movementSpeeds,movementPlan,movementCounterPlan,underwaterBudget} from './mechanics.mjs';

export const COMMON_ACTIONS=Object.freeze({help:'Ajudar',dash:'Disparada',hide:'Esconder',dodge:'Esquivar',study:'Estudar',influence:'Influenciar',ready:'Preparar',search:'Procurar',useObject:'Usar um objeto',improvise:'Ação improvisada',release:'Executar ação preparada'});
function allowed(actor,movement=false){
  const conditions=conditionModifiers(conditionSet(actor.statuses,{...actor.system.vitality,dead:actor.system.vitalityState?.dead}),{});
  if(actor.type==='ship')throw new Error('Use as ações de embarcação para este documento.');
  return conditions;
}
export function performCommonAction(actor,{action,useBonus=false,useBlessing=false,useDiableCredit=false,trigger=''}){
  return actorCommand(actor,async()=>{
    const conditions=allowed(actor);if(!Object.hasOwn(COMMON_ACTIONS,action))throw new Error('Ação desconhecida.');
    const context=combatContext(game.combat,actor);
    let activation=action==='release'?'reaction':'action';
    if(useBonus)activation='bonus';
    const blessing=useBlessing?blessingBudget(actor,{activation},{type:'common'},context):null;
    const credit=useDiableCredit?blacklegCredit(actor):null;
    const plan=activationPlan(actor.system.combat.state,{context,category:'common',activation:useBlessing||useDiableCredit?'other':activation});
    plan.state=underwaterBudget(actor.system,plan.state,{context,kind:activation});
    if(action==='dash')plan.state.dashes=(plan.state.dashes??0)+1;
    if(action==='dodge')plan.state.dodging=true;
    if(action==='ready')plan.state.readyTrigger=trigger.trim();
    if(action==='release')plan.state.readyTrigger='';
    const leg=credit?blacklegState(actor):null;
    if(credit)leg.diableCredit={...credit,used:true};
    const sword=swordsmanLevel(actor.system)?{...swordsmanState(actor),worldPreparation:null}:null;
    await actor.update({'system.combat.state':plan.state,...(leg?{'flags.oprpg-native.blackleg':leg}:{}),...(sword?{'flags.oprpg-native.swordsman':sword}:{}),...(blessing?{'flags.oprpg-native.karate':blessing}:{})});
    const data={speaker:ChatMessage.getSpeaker({actor}),content:`<article class="oprpg-chat"><h3>${COMMON_ACTIONS[action]}</h3><p>${activation==='bonus'?'Ação bônus':activation==='reaction'?'Reação':'Ação'} registrada.</p>${action==='ready'?`<p>Gatilho: ${foundry.utils.escapeHTML(trigger)}</p>`:''}<p>Confira com o Narrador o teste, alvo e resultado. Preparar uma técnica também exige ação poderosa, PP e concentração; este botão prepara somente uma ação comum.</p></article>`};
    ChatMessage.applyMode(data);
    try{await ChatMessage.create(data);}catch(error){ui.notifications.warn('Ação registrada, mas o cartão não foi enviado.');}
    return plan;
  });
}

export function correctCombatCounters(actor,{values,reason}={}){
  return actorCommand(actor,async()=>{
    if(!game.user.isGM||!reason?.trim())throw new Error('O Narrador informa o motivo da correção.');
    const context=combatContext(game.combat,actor);
    const fields=['actionUsed','powerfulUsed','bonusUsed','reactionUsed','dodging'];
    if(fields.some(key=>typeof values?.[key]!=='boolean')||['attacksRemaining','dashes'].some(key=>!Number.isInteger(values?.[key])||values[key]<0))throw new Error('Reservas inválidas.');
    const plan=movementCounterPlan(actor.system.combat.state,{context,speeds:movementSpeeds(actor.system,[...actor.items],actor.statuses),amount:0});
    const corrected={...plan.state,...Object.fromEntries([...fields,'attacksRemaining','dashes'].map(key=>[key,values[key]]))};
    await actor.update({'system.combat.state':corrected,'flags.oprpg-native.counterCorrection':{reason:reason.trim(),user:game.user.id,worldTime:game.time.worldTime,ownEpoch:context?.ownEpoch??null,before:plan.state,after:corrected}});
    return corrected;
  });
}

export function trackMovement(actor,options){
  return actorCommand(actor,async()=>{
    const plan=movementCounterPlan(actor.system.combat.state,{...options,context:combatContext(game.combat,actor),speeds:movementSpeeds(actor.system,[...actor.items],actor.statuses)});
    await actor.update({'system.combat.state':plan.state});
    return plan;
  });
}

export function recordMovement(actor,options){
  return actorCommand(actor,async()=>{
    allowed(actor,true);const statuses=conditionSet(actor.statuses,{...actor.system.vitality,dead:actor.system.vitalityState?.dead});
    if(['paralyzed','unconscious','stunned'].some(status=>statuses.has(status)))throw new Error('A condição impede se mover.');
    if(options.stand&&!statuses.has('prone'))throw new Error('A criatura não está caída.');
    if(statuses.has('weakened')&&options.mode==='swimming')throw new Error('Enfraquecido impede nadar.');
    if(statuses.has('prone')&&!options.stand&&options.mode!=='distance')throw new Error('Enquanto estiver caído, rasteje ou levante antes de mudar o modo.');
    const rules=activeItemRules(actor.system,[...actor.items]);
    const plan=movementPlan(actor.system.combat.state,{...options,context:combatContext(game.combat,actor),speeds:movementSpeeds(actor.system,[...actor.items],actor.statuses),prone:statuses.has('prone'),shaken:statuses.has('shaken'),ignoreDifficult:blacklegLevel(actor.system)>=2||swordsmanAura(actor,'cavalo')||swordsmanPosture(actor,'rokutoryu')||statuses.has('empowered')||rules.some(rule=>rule.kind==='ignoreDifficultTerrain')});
    if(!options.stand)plan.state=underwaterBudget(actor.system,plan.state,{context:combatContext(game.combat,actor),kind:'swim'});
    if(!options.stand&&options.distance>0){await bleedingBeforeMovement(actor);if(conditionSet(actor.statuses,{...actor.system.vitality,dead:actor.system.vitalityState?.dead}).has('unconscious'))throw new Error('O sangramento impediu o deslocamento.');}
    const grabs=karateGrabs(actor),leg=blacklegLevel(actor.system)?blacklegState(actor):null,context=combatContext(game.combat,actor);
    if(leg&&!options.stand&&options.distance>0){const epoch=context?.globalEpoch??`time:${game.time.worldTime}`;if(leg.movement?.epoch!==epoch)leg.movement={epoch,distance:0};leg.movement.distance+=options.distance;}
    await actor.update({'system.combat.state':plan.state,...(leg?{'flags.oprpg-native.blackleg':leg}:{}),...(!options.stand&&options.distance>0&&grabs.length?{'flags.oprpg-native.karateMovement':{id:foundry.utils.randomID(),distance:options.distance,targets:grabs.map(target=>target.uuid)}}:{})});
    if(options.stand)await actor.toggleStatusEffect('prone',{active:false});
    return plan;
  });
}
