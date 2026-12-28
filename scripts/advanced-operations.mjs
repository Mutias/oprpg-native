import {attackResult,SKILLS} from './engine.mjs';
import {consumeSheetRollToken,sendAuthorizedRollMessage} from './chat-auth.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {hasIndividuality} from './individuality-rules.mjs';
import {basicCommonDamage,basicMeleeRound,basicActivity,basicCriticalAllowed} from './basic-rules.mjs';
import {expandedMasteryActivity,masteryStatuses} from './mastery-expanded-rules.mjs';
import {expandedMasteryAfterUseInside,masteryDistance} from './mastery-expanded-runtime.mjs';
import {assertMasteryActivity,masteryEffect,masteryParameter,masteryState,masteryTrait} from './mastery-rules.mjs';
import {fruitPointActive} from './fruit-rules.mjs';
import {hakiState,hakiEnabled,hakiParameter,hakiRank} from './haki-rules.mjs';
import {blacklegKick,blacklegEffect} from './blackleg-rules.mjs';
import {useActivity} from './services.mjs';
import {professionRollTotal,professionReserve} from './profession.mjs';
import {hakiDamageComponents,hakiActivity,hakiMaximizesCommonDamage} from './haki-effects.mjs';
import {actorCommand,damageInside,healActor} from './services.mjs';
import {karateFeature,karateEffect,karateTrait} from './karate-rules.mjs';
import {blessingBudget} from './karate-services.mjs';
import {performCommonAction,recordMovement} from './action-services.mjs';
import {combatContext,activationPlan} from './combat-rules.mjs';
import {actorNumbers} from './actor-numbers.mjs';
import {conditionSet,conditionModifiers} from './conditions.mjs';
import {movementSpeeds,professionBenefitPlan,underwaterBudget} from './mechanics.mjs';
import {lifecycleOf,turnMark} from './lifecycle.mjs';
import {racialBoostPlan} from './racial-combat.mjs';
import {swordsmanExhaustion} from './swordsman-rules.mjs';
import {buildProfessionRollSources} from './profession-services.mjs';
export async function breathe(actor,{hold=false,airConfirmed=false}={}){
 return actorCommand(actor,async()=>{
  const state=lifecycleOf(actor);
  if(hold){if(actor.statuses?.has('suffocated'))throw new Error('É preciso respirar antes de prender o fôlego.');state.breathStartedAt=game.time.worldTime;state.breathNormalUntil=game.time.worldTime+Math.max(30,60*(1+actor.system.attributes.constitution.modifier));state.breathUntil=karateTrait(actor,'waves')?Math.max(state.breathNormalUntil,game.time.worldTime+600):state.breathNormalUntil;state.karateBreath=karateTrait(actor,'waves');}
  else {if(!airConfirmed)throw new Error('Confirme que a criatura tem acesso ao ar.');delete state.breathUntil;delete state.breathStartedAt;delete state.breathNormalUntil;delete state.karateBreath;delete state.suffocation;state.timers=(state.timers??[]).filter(timer=>timer.reason!=='suffocation');await actor.toggleStatusEffect('suffocated',{active:false});}
  await actor.update({'flags.oprpg-native.lifecycle':state});return state.breathUntil;
 });
}
export async function unarmedAttack(actor,{advantage=false,disadvantage=false,racialBoost='',racialAlternative=false,useBlessing=false,sheetToken=null}={}){
 const kick=actor.items?.find(blacklegKick);if(kick)return useActivity(kick,{advantage,disadvantage,racialBoost,racialAlternative,useBlessing,sheetToken,requestId:foundry.utils.randomID()});
 const authorized=consumeSheetRollToken(sheetToken);
 return actorCommand(actor,async()=>{
  const meleeRound=basicMeleeRound(actor);if(meleeRound&&actor.getFlag('oprpg-native','basicMeleeRound')===meleeRound)throw new Error('Mira Treinada permite somente um ataque comum corpo a corpo por rodada.');
  const unarmedSource={actor,type:'weapon',flags:{},system:{identifier:'unarmed',tags:['unarmed'],weapon:{properties:[]},resolution:{kind:'attack'}}};
  assertMasteryActivity(unarmedSource,{activation:'action',powerCost:0},{kind:'attack'});
  const conditions=conditionModifiers(conditionSet(masteryStatuses(actor),{...actor.system.vitality,dead:actor.system.vitalityState?.dead}),{kind:'attack',category:'weapon'});
  const context=combatContext(game.combat,actor),blessing=useBlessing?blessingBudget(actor,{activation:'action'},{type:'weapon'},context):null,plan=activationPlan(actor.system.combat.state,{context,category:'weapon',activation:useBlessing?'other':'action',attacksPerAction:actor.system.combat.attacksPerAction});
  plan.state=underwaterBudget(actor.system,plan.state,{context,kind:'action'});
  let masteryRuntimeState=null;
  const ensureMasteryState=()=>masteryRuntimeState??(masteryRuntimeState=masteryState(actor));
  if(masteryEffect(actor,'corpo-forjado-labareda')&&context?.isOwnTurn){
    const st=ensureMasteryState(),maxAtk=Math.max(1,masteryParameter(actor,'corpo-forjado-labareda','attacks',1));
    const used=st.labaredaAttackEpoch===context.ownEpoch?(st.labaredaAttacks??0):0;
    if(used>=maxAtk)throw new Error('Corpo Forjado: Labareda limita a '+maxAtk+' jogada(s) de ataque comum por turno.');
    st.labaredaAttackEpoch=context.ownEpoch;st.labaredaAttacks=used+1;plan.state.attacksRemaining=0;
  }
  if(masteryEffect(actor,'corpo-forjado-ignicao')&&context?.isOwnTurn){
    const st=ensureMasteryState();
    if(st.ignitionAdvantageEpoch!==context.ownEpoch){advantage=true;st.ignitionAdvantageEpoch=context.ownEpoch;}
    if(!useBlessing&&st.ignitionAttackEpoch!==context.ownEpoch){st.ignitionAttackEpoch=context.ownEpoch;plan.state.attacksRemaining=(plan.state.attacksRemaining??0)+masteryParameter(actor,'corpo-forjado-ignicao','attacks',1);}
  }
  const numbers=actorNumbers(actor.system,actor.type),modifier=numbers.attributes.strength.modifier;
  const selectedTargets=[...(game.user?.targets??[])];if(selectedTargets.length===1&&karateEffect(selectedTargets[0].actor,'soshark')?.flags?.['oprpg-native']?.karate.sourceUUID===actor.uuid)advantage=true;
  if(selectedTargets.length===1&&masteryTrait(selectedTargets[0].actor,'jigoku-dohyo')){const dist=masteryDistance(actor,selectedTargets[0].actor);if(dist!==null&&dist<=masteryParameter(selectedTargets[0].actor,'jigoku-dohyo','range',3))disadvantage=true;}
  advantage||=conditions.advantage;disadvantage||=conditions.disadvantage||Boolean(karateEffect(actor,'counter-disadvantage')||karateEffect(actor,'shizurase'));
  const giant=actor.items.some(item=>item.system.identifier==='guerreiro-nato'&&item.system.training?.state==='learned');
  const boost=racialBoostPlan(actor,{kind:racialBoost,alternative:racialAlternative,context,state:plan.state,resources:actor.system.resources.map(resource=>({...resource}))});
  plan.state=boost.state;
  const hakiRuntime=hakiState(actor),royal=Boolean(hakiRuntime.royalReady),hakiBonus=hakiEnabled(actor,'previsao')?hakiParameter(actor,'previsao','attack',hakiRank(actor,'previsao')):0;
  const roll=await new Roll(royal?'20':`${advantage===disadvantage?'1d20':advantage?'2d20kh':'2d20kl'} + ${modifier+numbers.proficiency+(giant?1:0)+hakiBonus-2*numbers.exhaustion}`).evaluate();
  const natural=royal?20:roll.dice.find(die=>die.faces===20).results.find(value=>value.active!==false&&!value.discarded).result;
  const current=basicCommonDamage(actor,actor.system.combat.unarmedDamage,{unarmed:true});const formula=(actor.statuses?.has('empowered')||giant)&&['1','1d4','1d6','1d8','1d10'].includes(current)?'1d12':current;
  const damageFormula=`${formula} + ${Math.max(0,modifier,fruitPointActive(actor,'kung-fu')?numbers.attributes.dexterity.modifier:0)}`;
  const umidaiko=karateFeature(actor,'umidaiko',10);
  const operation={epoch:context?.globalEpoch??`time:${game.time.worldTime}`,maximizeDamage:hakiMaximizesCommonDamage(actor,natural,natural===20),requestId:foundry.utils.randomID(),itemUUID:null,activity:{attribute:'strength',proficient:true,damageFormula},resolution:{kind:'attack',damageType:'bludgeoning',ignoreResistanceImmunity:umidaiko,ignoreReductions:umidaiko,bypassTemporaryHP:umidaiko,flatDamageReduction:karateEffect(actor,'shizurase')?10:0,structureMultiplier:karateEffect(actor,'giganteum')?2:1},attack:{natural,total:roll.total},damageFormula,extraDamageComponents:boost.components,unarmed:true};
  const mastery=expandedMasteryActivity(unarmedSource,{...operation.activity,unarmed:true,range:'Corpo a corpo'},operation.resolution);Object.assign(operation,mastery);operation.extraDamageComponents.push(...mastery.resolution.masteryComponents);operation.damageFormula=operation.activity.damageFormula;const haki=hakiActivity(unarmedSource,operation.activity,operation.resolution);Object.assign(operation,haki);operation.extraDamageComponents.push(...hakiDamageComponents(unarmedSource,operation.activity,operation.resolution));if(royal){operation.attack={...operation.attack,critical:true,automatic:true,hit:true};delete hakiRuntime.royalReady;}
  const hb=basicActivity(unarmedSource,operation.activity,operation.resolution);Object.assign(operation,{activity:hb.activity,resolution:hb.resolution});operation.extraDamageComponents.push(...hb.components);if(!royal)operation.attack=attackResult({natural,total:roll.total,criticalThreshold:operation.resolution.criticalThreshold??20});const victim=selectedTargets.length===1?selectedTargets[0].actor:null;if(victim){operation.targetActorUUID=victim.uuid;if(!royal)operation.attack=attackResult({natural,total:roll.total,targetCR:victim.system.defense.rating,criticalThreshold:operation.resolution.criticalThreshold??20});}if(operation.attack.critical&&!basicCriticalAllowed(actor,victim))operation.attack.critical=false;
  await actor.update({... (meleeRound?{'flags.oprpg-native.basicMeleeRound':meleeRound}:{}),... (blessing?{'flags.oprpg-native.karate':blessing}:{}),...(royal?{'flags.oprpg-native.hakiState':hakiRuntime}:{}),...(masteryRuntimeState?{'flags.oprpg-native.masteries':masteryRuntimeState}:{}),'system.combat.state':plan.state,'system.resources':boost.resources,...(boost.round?{'flags.oprpg-native.racialBoostRound':boost.round}:{}),'flags.oprpg-native.lastActivity':operation,'flags.oprpg-native.lastUnarmedActivity':{...operation,baseUnarmedFormula:formula},'system.rest.startedAt':null});
  await expandedMasteryAfterUseInside(unarmedSource,operation);
  const shizurase=karateEffect(actor,'shizurase');if(shizurase)await actor.deleteEmbeddedDocuments('ActiveEffect',[shizurase.id]);
  const debuff=karateEffect(actor,'counter-disadvantage');if(debuff)await actor.deleteEmbeddedDocuments('ActiveEffect',[debuff.id]);
  const rollData={speaker:ChatMessage.getSpeaker({actor}),flavor:`Ataque desarmado · dano ${damageFormula}. Não ativa expertise de arma.`};
  try{
    if(authorized)await sendAuthorizedRollMessage(roll,{...rollData,flags:{'oprpg-native':{actorUUID:actor.uuid,operation,rollCard:{category:'attack',title:'Ataque desarmado',actorName:actor.name,actorImg:actor.img,advantage,disadvantage,noCritical:hasIndividuality(actor,'mediocre'),critical:Boolean(operation.attack?.critical),sources:[{value:`${modifier>=0?'+':''}${modifier}`,source:'Atributo'},{value:`+${numbers.proficiency}`,source:'Proficiência'},...(giant?[{value:'+1',source:'Gigante'}]:[]),...(hakiBonus?[{value:`+${hakiBonus}`,source:'Previsão (Haki)'}]:[]),...(numbers.exhaustion?[{value:`-${2*numbers.exhaustion}`,source:`Exaustão (${numbers.exhaustion})`}]:[])],sourceNotes:[`Dano base: ${damageFormula}`,'Não ativa expertise de arma.']}}}});
    else await roll.toMessage(rollData);
  }catch{ui.notifications.warn('Ataque registrado; cartão não enviado.');}
  const state=lifecycleOf(actor);if(actor.statuses?.has('burned')&&state.burnedEpoch!==turnMark(actor)){state.burnedEpoch=turnMark(actor);await actor.update({'flags.oprpg-native.lifecycle':state});await damageInside(actor,{components:[{type:'fire',amount:(await new Roll('1d6').evaluate()).total}],bypassMitigation:true,bypassTemporaryHP:true});}
  return operation;
 });
}
export async function mountCreature(actor,mount,{dismount=false,confirmed=false,controlled=false}={}){
 if(!confirmed||(!dismount&&(!mount||mount===actor)))throw new Error('Confirme consentimento, anatomia, tamanho e distância de até 1,5 m.');
 const context=combatContext(game.combat,actor);if(!context?.isOwnTurn)throw new Error('Monte ou desmonte no próprio turno.');
 const mark=actor.getFlag('oprpg-native','mounting');if(mark?.epoch===context.ownEpoch)throw new Error('Montar/desmontar já foi usado neste turno.');
 if(dismount&&!mark?.mountUUID)throw new Error('A criatura não está montada.');
 const previousMount=dismount?await fromUuid(mark.mountUUID):null;
 if(controlled&&!dismount&&(!game.user.isGM||!mount.isOwner))throw new Error('O Narrador controla a montaria treinada e não inteligente.');
 const riderTurn=game.combat.turns.find(turn=>turn.actor?.uuid===actor.uuid),mountTurns=game.combat.turns.filter(turn=>turn.actor?.uuid===mount?.uuid);
 if(controlled&&!dismount&&(mountTurns.length!==1||!Number.isFinite(riderTurn?.initiative)))throw new Error('Inclua cavaleiro e montaria no combate e role a iniciativa do cavaleiro.');
 if(!dismount){const sizes=['tiny','small','medium','large','huge','immense'];const riderSize=sizes.indexOf(actor.system.environment.sizeCategory),mountSize=sizes.indexOf(mount.system.environment.sizeCategory);if(riderSize<0||mountSize<=riderSize)throw new Error('A montaria deve ser ao menos uma categoria maior que o cavaleiro.');if(mark?.mountUUID)throw new Error('Desmonte antes de escolher outra montaria.');}
 const distance=movementSpeeds(actor.system,[...actor.items],actor.statuses).distance/2;
 if(distance<=0)throw new Error('Não há deslocamento para montar.');
 await recordMovement(actor,{distance,mode:'distance',stand:false,difficult:false});
 await actor.update({'flags.oprpg-native.mounting':{epoch:context.ownEpoch,mountUUID:dismount?null:mount.uuid}});
 if(dismount&&previousMount?.getFlag('oprpg-native','controlledMount')?.riderUUID===actor.uuid)await previousMount.update({'flags.oprpg-native.controlledMount':null});
 if(controlled&&!dismount){await mount.update({'flags.oprpg-native.controlledMount':{riderUUID:actor.uuid,combatId:game.combat.id}});await game.combat.setInitiative(mountTurns[0].id,riderTurn.initiative);}
}
export async function professionOperation(item,{attribute='wisdom',skill=null,cost=0,difficulty=0,die=0,restoration=false,target=null,resource='vitality',confirmed=false,advantage=false,disadvantage=false,rollMode='normal',forceSuccess=false,sheetToken=null}={}){
 const authorized=consumeSheetRollToken(sheetToken);
 const actor=item.actor;if(!actor?.isOwner||item.type!=='profession')throw new Error('Selecione uma profissão da sua ficha.');
 const rank=item.system.profession.rank;
 if(advantage&&rank==='professional'||forceSuccess&&rank!=='grandMaster')throw new Error('Graduação insuficiente para este benefício.');
 const quote=professionBenefitPlan({rank,cost,difficulty,die,restoration});
 if(!actor.system.attributes[attribute]||skill&&!actor.system.skills[skill])throw new Error('Selecione um teste válido.');
 if(restoration&&target?.statuses?.has('suffocated')&&resource==='vitality')throw new Error('Alvo sufocado não pode recuperar PV.');
 if(restoration&&(!target?.isOwner||!['vitality','power'].includes(resource)))throw new Error('Selecione o recurso e um alvo controlável.');
 const result=await actorCommand(actor,async()=>{
  if(actor.system.currency<quote.cost)throw new Error('Bellys insuficientes.');
  const modifier=skill?actor.system.skills[skill].total+(actor.system.skills[skill].proficient?0:actor.system.proficiency.bonus):actorNumbers(actor.system,actor.type).attributes[attribute].modifier+actor.system.proficiency.bonus-2*swordsmanExhaustion(actor.system);
  const resources=actor.system.resources.map(resource=>({...resource}));
  if(advantage)professionReserve(resources,item,'advantage');
  const situAdv=rollMode==='advantage',situDis=rollMode==='disadvantage'||Boolean(disadvantage);
  const finalAdv=Boolean(advantage||situAdv),finalDis=Boolean(situDis);
  const dieTerm=finalAdv===finalDis?'1d20':finalAdv?'2d20kh':'2d20kl';
  const modeTag=finalAdv===finalDis?'':finalAdv?' · Com Vantagem':' · Com Desvantagem';
  const roll=await new Roll(`${dieTerm} + ${modifier}`).evaluate();
  const natural=roll.dice.find(die=>die.faces===20)?.results.find(result=>result.active)?.result??20;
  const total=professionRollTotal(roll.total,natural,rank);
  let success=total>=quote.difficulty;
  let forcedSuccess=false;
  if(!success&&forceSuccess){professionReserve(resources,item,'success');success=true;forcedSuccess=true;}
  await actor.update({'system.currency':actor.system.currency-quote.cost,'system.rest.startedAt':null,'system.resources':resources});
  const restored=success&&restoration&&quote.die?Math.max(0,(await new Roll(`1d${quote.die}`).evaluate()).total):0;
  const shizurase=karateEffect(actor,'shizurase');if(shizurase)await actor.deleteEmbeddedDocuments('ActiveEffect',[shizurase.id]);
  const debuff=karateEffect(actor,'counter-disadvantage');if(debuff)await actor.deleteEmbeddedDocuments('ActiveEffect',[debuff.id]);
  const opSources=buildProfessionRollSources(actor,{attribute,skillKey:skill,modifier,bonus:0,difficulty:quote.difficulty,cost:quote.cost});
  const checkOutcome={
    difficulty:Number(quote.difficulty??0),
    success:Boolean(success),
    forcedSuccess,
    minTenApplied:total!==roll.total,
    advantage:Boolean(finalAdv&&!finalDis),
    disadvantage:Boolean(finalDis&&!finalAdv)
  };
  let descriptionHTML=String(item.system?.description??'').trim();
  if(typeof DOMParser!=='undefined'){try{const {enrichedItemDescription}=await import('./item-description.mjs');descriptionHTML=await enrichedItemDescription(item,{secrets:false});}catch{}}
  const msgData={speaker:ChatMessage.getSpeaker({actor}),flavor:`${item.name} · CD ${quote.difficulty} · ${quote.cost} ฿ · ${success?'sucesso':'falha'} · resultado profissional ${total}${modeTag}`};
  try{
    if(authorized)await sendAuthorizedRollMessage(roll,{...msgData,flags:{'oprpg-native':{actorUUID:actor.uuid,itemUUID:item.uuid,rollCard:{category:'profession',subtitle:`PROFISSÃO: ${item.name}`,title:item.name,itemUUID:item.uuid,actorName:actor.name,actorImg:actor.img,totalOverride:total,naturalOverride:natural,advantage:finalAdv,disadvantage:finalDis,noCritical:hasIndividuality(actor,'mediocre'),checkOutcome,sourcesHeading:'Detalhes da Profissão',sources:opSources,sourceNotes:[],statusNotes:[],descriptionHTML}}}});
    else await roll.toMessage(msgData);
  }catch{}
  return {success,restored,quote};
 });
 if(result.restored){if(resource==='vitality')await healActor(target,result.restored);else await actorCommand(target,()=>target.update({'system.power.value':Math.min(target.system.power.max,target.system.power.value+result.restored)}));}
 return result;
}
