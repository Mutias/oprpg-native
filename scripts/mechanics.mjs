import {basicRetreatEligible} from './basic-rules.mjs';
import {masteryStatuses,masteryPrepared} from './mastery-expanded-rules.mjs';
import {masteryDiscount,masteryParameter,masteryEffect} from './mastery-rules.mjs';
import {rokushikiLevel,rokushikiEffect} from './rokushiki-rules.mjs';
import {classParameter} from './class-effects.mjs';
import {cyborgEffect} from './cyborg-rules.mjs';
import {guerrilheiroEffect,guerrilheiroState,activeAptitude} from './guerrilheiro-rules.mjs';
import {blacklegLevel,blacklegMovement,blacklegEffect,blacklegBlocked} from './blackleg-rules.mjs';
import {swordsmanApogee,swordsmanDiscount,swordsmanAura,swordsmanPosture,swordsmanExhaustion,swordsmanEffect,swordsmanFeintSlow} from './swordsman-rules.mjs';
import {karateTrait,karateEffect,karateDiscount,karateGrabs} from './karate-rules.mjs';
import {zoanProfile} from './fruit.mjs';
import {fruitDiscount,fruitEffect,fruitPointActive,fruitParameter} from './fruit-rules.mjs';
import {activeItemRules} from './item-rules.mjs';
import {movementFromConditions,conditionSet} from './conditions.mjs';
import {hakiEffect} from './haki-rules.mjs';
import {hasLearnedTraining} from './training-catalog-rules.mjs';
import {espadachimActivePostures} from './espadachim-rules.mjs';
import {aventureiroLevel,aventureiroHasWhipEquipped} from './aventureiro-rules.mjs';

const matches=(rule,item)=>!rule.key||rule.key===item.type||rule.key===item.system.identifier;
export function activityCost(item,activity,system,items=[]){
  const base=activity.powerCost;
  if(!Number.isInteger(base)||base<0)throw new Error('Custo em PP inválido.');
  let creationDiscount=0,limitedDiscount=0;
  if(activity.costMode==='construction'){
    if(!['technique','auxiliary'].includes(item.type))throw new Error('O custo de construção se aplica a técnicas.');
    if(!Number.isInteger(item.system.grade??1)||(item.system.grade??1)<1)throw new Error('Grau inválido.');
    const cap=item.type==='auxiliary'?6:2*item.system.grade;
    limitedDiscount=Math.min(cap,activity.creationReduction??0);
    if(activity.costFamily!=='fruit')creationDiscount=item.type==='auxiliary'?1:Math.floor(item.system.grade/2);
  }
  const rules=activeItemRules(system,items).filter(rule=>matches(rule,item));
  const discounts=rules.filter(rule=>rule.kind==='powerReduction');
  const masteryReduction=masteryDiscount(system.parent);
  const reduction=masteryReduction+discounts.reduce((sum,rule)=>sum+Math.max(0,rule.value),0)+karateDiscount(item,system,activity)+swordsmanDiscount(item,activity,system)+(activity.rokushikiReduction??0)+fruitDiscount(item,activity,system);
  // Different identical multipliers do not multiply one another; the most favorable source applies.
  const coreDestroy=item.type==='technique'&&masteryPrepared(system.parent,'destruicao-de-nucleo')?masteryParameter(system.parent,'destruicao-de-nucleo','cost',.5):1;
  const factor=Math.min(basicRetreatEligible(system,item,activity)?.5:1,coreDestroy,...rules.filter(rule=>rule.kind==='powerMultiplier').map(rule=>Math.max(0,rule.value)));
  const apogee=swordsmanApogee(item,activity,system,base-creationDiscount-limitedDiscount);
  const minimum=apogee.zero||base===0?0:Math.max(['technique','auxiliary'].includes(item.type)?1:0,masteryReduction>0?masteryParameter(system.parent,'energia-impetuosa','minimum',1):0);
  const free=['technique','auxiliary'].includes(item.type)&&activity.costFamily==='fruit'&&/instant/i.test(activity.duration)&&fruitEffect(system.parent,'free-technique')||activity.costFamily==='fruit'&&item.type==='technique'&&item.system.grade===1&&fruitEffect(system.parent,'prepared-technique');
  return {base,creationDiscount,limitedDiscount,reduction,factor,cost:activity.rokushikiFree||free?0:Math.max(minimum,Math.floor((apogee.base-reduction)*factor)),sources:discounts.map(rule=>rule.source)};
}

export function proficiencyFactor(manual=1,rules=[]){
  return Math.max(manual,...rules.map(rule=>rule.value));
}

import {techniqueRules} from './technique-effects.mjs';
export function movementSpeeds(system,items=[],statuses=[]){
  // The prepared base includes the racial speed and core initial-phase effects.
  const raw=zoanProfile(system.fruit,system.movement,system.parent).speeds;
  const rules=activeItemRules(system,items);
  const weakened=new Set(statuses??[]).has('weakened');
  const furiaFree=Boolean(masteryEffect(system.parent,'furia')&&!weakened&&!new Set(statuses??[]).has('unconscious'));
  const result={},prePenalty={};
  for(const mode of ['distance','swimming','climbing','flying']){
    let speed=raw[mode]??0;if(mode==='distance')speed=Math.max(speed,classParameter(system.parent,'black-leg','godspeed','movement',blacklegMovement(blacklegLevel(system))));
    const applicable=weakened?[]:rules;
    speed=Math.max(speed,...applicable.filter(rule=>rule.kind==='movement'&&(!rule.key&&mode==='distance'||rule.key===mode)).map(rule=>rule.value));
    speed+=applicable.filter(rule=>rule.kind==='movementBonus'&&(!rule.key&&mode==='distance'||rule.key===mode)).reduce((sum,rule)=>sum+rule.value,0);
    speed*=Math.max(1,...applicable.filter(rule=>rule.kind==='movementMultiplier'&&(!rule.key&&mode==='distance'||rule.key===mode)).map(rule=>rule.value));
    const expertise=system.parent?.getFlag?.('oprpg-native','expertise');if(expertise?.kind==='movement')speed+=6;
    if(mode==='distance'&&swordsmanAura(system.parent,'cavalo'))speed=Math.max(speed,15);
    if(mode==='distance')speed+=swordsmanEffect(system.parent,'sonson')?.flags['oprpg-native'].swordsman.meters??0;
    prePenalty[mode]=Math.max(0,speed);
    result[mode]=movementFromConditions(Math.max(0,speed-1.5*(mode==='distance'&&swordsmanAura(system.parent,'cavalo')?0:swordsmanExhaustion(system))),conditionSet(masteryStatuses(system.parent,statuses),{...system.vitality,dead:system.vitalityState?.dead}));
    if(expertise?.kind==='slowHalf'||(!furiaFree&&masteryEffect(system.parent,'premeditated-half-move')))result[mode]/=2;
    if(guerrilheiroState(system.parent).safeStep&&activeAptitude(system.parent).includes('seguro'))result[mode]/=2;
    const sulong=system.parent?.getFlag?.('oprpg-native','lifecycle')?.sulong;if(sulong&&mode==='distance')result[mode]*=2;if(sulong&&mode==='flying')result[mode]=Math.max(result[mode],result.distance/2);
    if(sulong)prePenalty[mode]=Math.max(prePenalty[mode],result[mode]);
    if(weakened&&mode==='swimming')result[mode]=0;
    if(weakened&&!system.environment?.submerged){
      if(hasLearnedTraining(system.parent,'resistencia-a-kairoseki-superior'))result[mode]=Math.max(0,result[mode]*2);
      else if(hasLearnedTraining(system.parent,'resistencia-a-kairoseki'))result[mode]=Math.max(0,result[mode]*2-3);
    }
    if(system.environment?.chaseBlind)result[mode]/=2;
  }
  if(!weakened&&hasLearnedTraining(system.parent,'bom-nadador'))result.swimming=Math.max(result.swimming,15);
  if(swordsmanAura(system.parent,'cavalo'))result.distance=Math.max(result.distance,movementFromConditions(15,conditionSet(masteryStatuses(system.parent,statuses),{...system.vitality,dead:system.vitalityState?.dead})));
  if(swordsmanPosture(system.parent,'rokutoryu')||espadachimActivePostures(system.parent).includes('rokutoryu'))result.climbing=Math.max(result.climbing,result.distance);
  if(blacklegLevel(system)>=5&&system.environment?.submerged)result.swimming=result.distance;
  if(cyborgEffect(system.parent,'legs')?.flags['oprpg-native'].cyborg.mode==='climb')result.climbing=result.distance;
  if(guerrilheiroEffect(system.parent,'super'))result.distance=movementFromConditions(classParameter(system.parent,'guerrilheiro','super-soldado','movement',18),conditionSet(masteryStatuses(system.parent,statuses),{...system.vitality,dead:system.vitalityState?.dead}));
  if(guerrilheiroEffect(system.parent,'soru'))result.distance+=6;
  if(blacklegEffect(system.parent,'geppo')||guerrilheiroEffect(system.parent,'geppo'))result.flying=result.distance;
  if(blacklegBlocked(system.parent,'movement')||blacklegEffect(system.parent,'enfer')||blacklegEffect(system.parent,'enfer-stop'))for(const mode of Object.keys(result))result[mode]=0;
  if(swordsmanFeintSlow(system.parent))for(const mode of Object.keys(result))result[mode]/=2;
  if(swordsmanEffect(system.parent,'tiger-stop'))for(const mode of Object.keys(result))result[mode]=0;
  if(karateTrait(system.parent,'waves'))result.swimming=15;
  if(karateGrabs(system.parent).length){const combat=globalThis.game?.combat,bonus=system.parent?.getFlag?.('oprpg-native','karate')?.dragBonus;for(const mode of Object.keys(result))result[mode]=result[mode]/2+(bonus?.epoch===(combat?.started?`${combat.id}:${combat.round}:${combat.turn}`:`time:${globalThis.game?.time?.worldTime??0}`)?bonus.meters:0);}
  if(karateEffect(system.parent,'dai-uzu'))for(const mode of Object.keys(result))result[mode]=0;
  const blocked=system.parent?.getFlag?.('oprpg-native','karate')?.seikenTurn;
  const combat=globalThis.game?.combat;if(combat?.started&&blocked===`${combat.id}:${combat.round}:${combat.turn}`)for(const mode of Object.keys(result))result[mode]=0;
  const actor=system.parent;
  const soru=rokushikiEffect(actor,'soru');if(soru)result.distance+=movementFromConditions(soru.flags['oprpg-native'].rokushiki.meters,conditionSet(masteryStatuses(system.parent,statuses),{...system.vitality,dead:system.vitalityState?.dead}));
  if(rokushikiEffect(actor,'movement'))result.distance*=2;
  if(rokushikiLevel(system)>=2){result.climbing=Math.max(result.climbing,result.distance);result.swimming=Math.max(result.swimming,result.distance);}
  if(!weakened&&aventureiroLevel(system)>=2)result.swimming=Math.max(result.swimming,result.distance);
  if(aventureiroLevel(system)>=6&&aventureiroHasWhipEquipped(actor))result.climbing=Math.max(result.climbing,result.distance*2);
  if(rokushikiEffect(actor,'geppo'))result.flying=result.distance;
  const kenpo=rokushikiEffect(actor,'tekkai')?.flags['oprpg-native'].rokushiki.kenpo&&actor.getFlag('oprpg-native','temporarySource')==='rokushiki:tekkai'&&system.vitality.temporary>0;
  if(rokushikiEffect(actor,'immobile')&&!kenpo)for(const mode of Object.keys(result))result[mode]=0;
  if(fruitEffect(actor,'poison-sting'))for(const mode of Object.keys(result))result[mode]/=2;
  if(hakiEffect(actor,'royal-pressure'))for(const mode of Object.keys(result))result[mode]/=2;
  if(fruitEffect(actor,'strong-leg'))for(const mode of Object.keys(result))result[mode]=Math.max(result[mode],raw[mode]??0);
  if(!weakened&&fruitPointActive(actor,'walking-dead'))result.distance=result.distance>0?fruitParameter(actor,'walking-dead','speed',7.5):0;
  const effects=techniqueRules(actor);
  if(effects.length){
   const bonus=effects.reduce((sum,e)=>sum+(e.movementBonus??0),0);
   if(result.distance>0)result.distance+=bonus;
   if(effects.some(e=>e.movementHalf||e.halfMovement))for(const mode of Object.keys(result))result[mode]/=2;
   if(effects.some(e=>e.movementImmune))result.distance=Math.max(result.distance,(raw.distance??0)+bonus);
   if(effects.some(e=>e.noMove||e.noMovement))for(const mode of Object.keys(result))result[mode]=0;
  }
  if(furiaFree)for(const mode of Object.keys(result))result[mode]=Math.max(result[mode],prePenalty[mode]??0);
  if(masteryEffect(system.parent,'corpo-forjado-labareda')){
   const cap=masteryParameter(system.parent,'corpo-forjado-labareda','movement',6);
   for(const mode of Object.keys(result))result[mode]=Math.min(result[mode],cap);
  }
  return result;
}

export function movementCounter(state,{context,speeds,mode='distance',cap=null}={}){
  if(!Object.hasOwn(speeds,mode))throw new Error('Modo de deslocamento inválido.');
  const current=state.ownEpoch===(context?.ownEpoch??null);
  const speed=['swimming','climbing'].includes(mode)&&speeds[mode]===0?speeds.distance:speeds[mode];
  const spent=current?state.movementSpent??0:0,dashes=current?state.dashes??0:0;
  const rawMax=speed*(1+dashes),maximum=Number.isFinite(cap)&&cap!==null?Math.min(rawMax,cap):rawMax;
  return {speed,spent,dashes,maximum,remaining:Math.max(0,maximum-spent),exceeded:spent>maximum};
}

export function movementCounterPlan(state,{context,speeds,mode='distance',amount=0,replace=false,dashes=null,cap=null}={}){
  if(!Number.isFinite(amount)||amount<0)throw new Error('Gasto de deslocamento inválido.');
  const next={...state};
  if(next.ownEpoch!==(context?.ownEpoch??null))Object.assign(next,{ownEpoch:context?.ownEpoch??null,actionUsed:false,powerfulUsed:false,bonusUsed:false,reactionUsed:false,attacksRemaining:0,specialAttacks:0,movementSpent:0,dashes:0,dodging:false,readyTrigger:''});
  if(dashes!==null){if(!Number.isInteger(dashes)||dashes<0)throw new Error('Quantidade de Disparadas inválida.');next.dashes=dashes;}
  next.movementSpent=replace?amount:(next.movementSpent??0)+amount;
  return {state:next,...movementCounter(next,{context,speeds,mode,cap})};
}

export function movementPlan(state,{context,speeds,mode='distance',distance=0,difficult=false,ignoreDifficult=false,prone=false,stand=false,shaken=false,cap=null}){
  if(!Object.hasOwn(speeds,mode)||!Number.isFinite(distance)||distance<0)throw new Error('Deslocamento inválido.');
  const next={...state};
  if(stand&&speeds.distance<=0)throw new Error('Sem deslocamento para se levantar.');
  if(next.ownEpoch!==(context?.ownEpoch??null)){Object.assign(next,{ownEpoch:context?.ownEpoch??null,actionUsed:false,powerfulUsed:false,bonusUsed:false,reactionUsed:false,attacksRemaining:0,movementSpent:0,dashes:0,dodging:false,readyTrigger:''});}
  const fallback=['swimming','climbing'].includes(mode)&&speeds[mode]===0;
  const speed=fallback?speeds.distance:speeds[mode];
  const extra=(difficult&&!ignoreDifficult?1:0)+(prone&&!stand?1:0)+(fallback&&!stand?1:0)+(shaken&&!stand?1:0);
  const cost=stand?speeds.distance/2:distance*(1+extra);
  const rawMax=speed*(1+(next.dashes??0)),maximum=Number.isFinite(cap)&&cap!==null?Math.min(rawMax,cap):rawMax;
  if(speed<=0||cost+(next.movementSpent??0)>maximum+1e-8)throw new Error('Deslocamento insuficiente.');
  next.movementSpent=(next.movementSpent??0)+cost;
  return {state:next,cost,remaining:Math.max(0,maximum-next.movementSpent)};
}

export function expertiseEligible({category,natural,proficient,resolutionKind='attack'}){
  return category==='weapon'&&resolutionKind==='attack'&&natural===20&&proficient;
}

export function commonActionActivation(system,items,action){
  const granted=action==='dash'&&blacklegLevel(system)>=4||activeItemRules(system,items).some(rule=>rule.kind==='bonusAction'&&rule.key===action);
  return granted?'bonus':'action';
}

export function professionBenefitPlan({rank,cost=0,difficulty=0,die=0,restoration=false}){
  const grades={professional:{discount:0,reduction:0,die:0},specialist:{discount:.1,reduction:1,die:8},master:{discount:.2,reduction:2,die:10},grandMaster:{discount:.5,reduction:3,die:12}};
  const grade=grades[rank];if(!grade)throw new Error('Graduação desconhecida.');
  if(![cost,difficulty,die].every(value=>Number.isInteger(value)&&value>=0))throw new Error('Valores profissionais inválidos.');
  if(die&&![4,6,8,10,12,20].includes(die))throw new Error('Dado profissional inválido.');
  return {cost:Math.floor(cost*(1-grade.discount)),difficulty:Math.max(0,difficulty-grade.reduction),die:restoration&&die?Math.max(die,grade.die):die};
}

export function underwaterContext(system){
  const identity=system.identity?.species;
  return {submerged:Boolean(system.environment?.submerged),aquatic:blacklegLevel(system)>=5||karateTrait(system.parent,'waves')||Boolean(system.environment?.aquatic)||String(identity?.identifier??'').startsWith('povo-do-mar')||(identity?.ancestries??[]).some(id=>String(id).startsWith('povo-do-mar'))};
}

export function underwaterBudget(system,state,{context,kind}){
  const environment=underwaterContext(system);if(!environment.submerged||environment.aquatic)return state;
  if(!context)return state;
  const epoch=`${context.encounter}:${context.round}`;
  return {...state,underwaterEpoch:epoch,underwaterKind:kind};
}
