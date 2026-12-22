import {swordsmanLevel,swordsmanState,swordsmanWielded,swordsmanGrip,swordsmanLearned,swordsmanAura,swordsmanEffect,swordTechnique,stolenSwordTechnique,swordsmanAddDice} from './swordsman-rules.mjs';
import {swordReserve,swordEffectData} from './swordsman-services.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
import {timedBoundary} from './lifecycle.mjs';
export function swordActivityPlan(item,activity,resolution,{context,options={},resources,releasePrepared=false,extraDamageComponents=[]}={}){
 const actor=item.actor,level=swordsmanLevel(actor.system),state=swordsmanState(actor),wielded=swordsmanWielded(actor),common=item.type==='weapon'&&resolution.kind==='attack'&&wielded.some(entry=>entry.item.id===item.id),technique=swordTechnique(item,activity),own=context?.ownEpoch;
 let activation=activity.activation,extraCost=0,exhaustion=0,advantage=false,extraAttack=false,attacksPerAction=actor.system.combat.attacksPerAction;
 if(activity.swordsmanMinimumLevel&&level<activity.swordsmanMinimumLevel)throw new Error('Nível de Espadachim abaixo do requisito da técnica ou variante.');
 if(!level)return {state:null,resources,activity,resolution,extraCost,exhaustion,advantage,activation,extraAttack,attacksPerAction};
 if(options.objectMaterial){
  const required={stone:2,iron:4,steel:6,tempered:8}[options.objectMaterial];
  if(!required||level<required||(!common&&!technique))throw new Error('Material acima da capacidade atual ou atividade incompatível.');
  resolution={...resolution,swordsmanObjectDice:true,swordsmanObjectMaterial:options.objectMaterial};
 }
 if(resolution.swordsmanReflect){
  const reflected=state.reflection;if(!reflected||reflected.used)throw new Error('Resolva Kiri Shigure para registrar o dano disponível para reflexão.');
  if(reflected.deflect&&options.targetActorUUID&&options.targetActorUUID!==reflected.sourceUUID)throw new Error('A deflexão exige atingir apenas o atacante original.');
  const components=reflected.components??[{type:reflected.type,amount:reflected.damage}];
  activity={...activity,damageFormula:String(components[0]?.amount??0),range:reflected.range??(reflected.deflect?'Atacante visível a até 9 metros':'Cone de 6 metros à frente'),...(reflected.deflect?{area:{shape:'none'}}:{})};
  resolution={...resolution,damageType:components[0]?.type??'slashing',excludeCritical:true,...(reflected.deflect?{reflectedAttacker:reflected.sourceUUID,masteryMaximumTargets:1,manualRegion:true,techniqueTarget:true}:{})};
  for(const extra of components.slice(1))extraDamageComponents.push({formula:String(extra.amount),type:extra.type,label:'Reflexão · componente adicional'});
  state.reflection={...reflected,used:true};
 }
 if(resolution.swordsmanShield){
  const points=options.shieldDice??0;if(!Number.isInteger(points)||points<0||points>8||resolution.swordsmanShield!=='kiri'&&points)throw new Error('Kiri Shigure permite até oito dados d8 adicionais.');
  if(options.defenseAgainst&&options.defenseAgainst!=='manual'&&![...game.actors].some(actor=>actor.getFlag('oprpg-native','lastActivity')?.requestId===options.defenseAgainst))throw new Error('Atividade recebida não encontrada.');
  extraCost+=points;resolution={...resolution,swordsmanShieldFormula:`${2+points}d8`};activity={...activity,swordsmanDefenseAgainst:options.defenseAgainst??'manual'};
 }
 if(technique){
  const selected=wielded.find(entry=>entry.item.id===options.weaponId)?.item??(wielded.length===1?wielded[0].item:null);
  const required=Number(activity.requirements.match(/(\d+)\s+Arma/i)?.[1]??1);
  if(wielded.reduce((sum,entry)=>sum+entry.count,0)<required||!selected)throw new Error('Empunhe as armas exigidas e escolha a arma usada nesta técnica.');
  if(options.swift){if(!stolenSwordTechnique(item)||activation!=='powerful')throw new Error('A execução rápida exige uma técnica roubada de ação poderosa.');swordReserve(resources,'stolen-swift','Técnica roubada como bônus',1);activation='bonus';}
  if(options.extraDice){if(level<10||item.type!=='technique'||!activity.damageFormula||stolenSwordTechnique(item))throw new Error('Dados adicionais exigem Técnica de Combate com dano não roubada e Espadachim 10.');swordReserve(resources,'own-extra','Dados adicionais em técnica própria',3);activity={...activity,damageFormula:swordsmanAddDice(activity.damageFormula,Math.floor(actor.system.proficiency.bonus/2))};}
  if(options.dragon){if(!swordsmanAura(actor,'dragao')||item.type!=='technique'||(activity.swordsmanGrade??item.system.grade)>4)throw new Error('Dragão exige técnica de combate de grau até 4.');exhaustion=(state.dragonUses??0)===0?1:2;state.dragonUses=(state.dragonUses??0)+1;resolution={...resolution,swordsmanMaximize:true};}
  if(options.demonic){if(level<14||!['attack','save'].includes(resolution.kind))throw new Error('Aplicação pontual exige Espadachim 14 e técnica com ataque ou salvaguarda.');extraCost+=2;advantage=true;resolution={...resolution,saveDisadvantage:true};}
 }
 if(options.lion){if(!swordsmanAura(actor,'leao')||(!common&&!technique)||resolution.kind==='utility'||!['all','partial'].includes(options.lionMode??'all'))throw new Error('Aura do Rei exige ataque comum ou técnica com arma cortante.');swordReserve(resources,'lion','Aura do Rei · converter dano',3);const mode=options.lionMode??'all';resolution={...resolution,swordsmanPsychic:mode,...(mode==='all'?{damageType:'psychic',swordsmanAdvantage:false,saveDisadvantage:options.demonic||(!resolution.swordsmanDemonSave&&resolution.saveDisadvantage)}:{})};}
 if(common){
  const mode=options.attackMode??'normal';
  if(mode==='rapidez'){
   if(!swordsmanGrip(actor,item,'gentle'))throw new Error('Rapidez exige Lâmina Gentil com a arma equipada.');activation='bonus';extraAttack=true;
  }else if(mode==='impeto'){
   if(!swordsmanGrip(actor,item,'strong')||weaponProperties(item).ranged)throw new Error('Ímpeto exige uma arma cortante corpo a corpo com Lâmina Forte.');
   if(!context?.isOwnTurn||state.impetusReadyTurn!==own||state.impetusTurn===own)throw new Error('Ímpeto exige um crítico elegível e só pode ser usado uma vez no seu turno.');
   state.impetusTurn=own;delete state.impetusReadyTurn;activation='other';extraAttack=true;
  }else if(mode==='counter'){
   if(!swordsmanLearned(actor,'contra-atacar'))throw new Error('Aprenda Contra-Atacar.');activation='reaction';extraAttack=true;
  }else if(mode==='tiger'){
   if(!swordsmanAura(actor,'tigre'))throw new Error('Aprenda a Aura do Tigre.');activation='reaction';extraAttack=true;resolution={...resolution,swordsmanEffect:{kind:'tiger-stop',name:'Caçada Selvagem · deslocamento zero',point:'end'}};
  }else if(mode!=='normal')throw new Error('Modo de ataque desconhecido.');
  if(['rapidez','impeto','counter','tiger'].includes(mode)&&options.throwing)throw new Error('Este ataque adicional exige corpo a corpo.');
  if(swordsmanAura(actor,'corvo')&&!extraAttack&&activation==='action'&&context?.isOwnTurn&&state.ravenTurn!==own){attacksPerAction++;state.ravenTurn=own;}
  const opening=state.opening;if(level>=8&&own&&opening?.ownEpoch===own&&opening.targetUUID&&opening.targetUUID===options.targetActorUUID&&!options.throwing){advantage=true;state.opening=null;}
 }
 if(options.honorReaction){if(state.honorReaction)state.honorReaction.used=true;activation='other';}
 activity={...activity,activation};
 if(activation!=='other')state.worldPreparation=null;
 return {state,resources,activity,resolution,extraCost,exhaustion,advantage:advantage||resolution.swordsmanAdvantage,activation,extraAttack,attacksPerAction,releasePrepared};
}
export async function swordActivityEffect(item,operation){
 const actor=item.actor,id=item.system.identifier,profile=operation.resolution;
 if(profile.swordsmanShield){
  let reduction=null;if(profile.swordsmanShield==='kiri'){const roll=await new Roll(profile.swordsmanShieldFormula).evaluate();reduction=roll.total;try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:'Kiri Shigure · redução compartilhada para o ataque recebido'});}catch{}}
  await actor.createEmbeddedDocuments('ActiveEffect',[swordEffectData(actor,'shield',{name:item.name,seconds:6,reduction,shield:profile.swordsmanShield,against:operation.activity.swordsmanDefenseAgainst,requestId:operation.requestId,deflect:profile.swordsmanDeflect,protectionRange:profile.swordsmanProtectionRange??operation.activity.range,reflectionRange:profile.swordsmanReflectionRange})]);return;
 }
 if(!profile.swordsmanSelfEffect)return;
 const kind=profile.swordsmanSelfEffect,context=game.combat;
 const boundary=kind==='sonson'?timedBoundary(context,actor,{point:'end',next:false}):['clear','kiai'].includes(kind)?timedBoundary(context,actor,{point:'end',next:context?.combatant?.actor?.uuid!==actor.uuid}):null;
 const seconds=boundary?null:6;
 await actor.createEmbeddedDocuments('ActiveEffect',[swordEffectData(actor,kind,{name:item.name,boundary,seconds,...(kind==='sonson'?{meters:operation.activity.swordsmanGrade===5?6:3}:{}),requestId:operation.requestId})]);
}
