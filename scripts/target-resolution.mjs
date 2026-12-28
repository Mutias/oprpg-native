import {handlers,special} from './technique-runtime.mjs';
import {applySaveEffects} from './technique-effects.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {masteryOutgoingComponents,masteryStatuses} from './mastery-expanded-rules.mjs';
import {expandedMasteryTargetInside,expandedMasteryFailureInside} from './mastery-expanded-runtime.mjs';
import {fruitDamageComponents,applyFruitTarget} from './fruit-effects.mjs';
import {fruitActivity,masteryEffect,masteryTrait} from './mastery-rules.mjs';
import {saveDamageFactor} from './area-rules.mjs';
import {applyHakiAttackInside} from './haki-targets.mjs';
import {hakiEnabled,hakiRank,hakiState,hakiTalent} from './haki-rules.mjs';
import {applyMasteryTargetInside} from './mastery-runtime.mjs';
import {rokushikiEffect} from './rokushiki-rules.mjs';
import {applyRokushikiTarget} from './rokushiki-services.mjs';
import {cyborgEffect,cyborgModification} from './cyborg-rules.mjs';
import {cyborgEffectData} from './cyborg-services.mjs';
import {consumeSheetRollToken,sendAuthorizedRollMessage} from './chat-auth.mjs';
import {guerrilheiroEffect} from './guerrilheiro-rules.mjs';
import {guerrilheiroEffectData} from './guerrilheiro-services.mjs';
import {applyBlacklegTarget,recordBlacklegResults} from './blackleg-targets.mjs';
import {blacklegEffect,blacklegState} from './blackleg-rules.mjs';
import {blacklegEffectData} from './blackleg-services.mjs';
import {swordEffectData} from './swordsman-services.mjs';
import {swordsmanLearned,swordsmanEffect,swordsmanEffectActive,swordsmanState,swordsmanPrimary} from './swordsman-rules.mjs';
import {combatContext} from './combat-rules.mjs';
import {shipDamageInside} from './naval.mjs';
import {karateEffect} from './karate-rules.mjs';
import {karateEffectData} from './karate-services.mjs';
import {actorCommand,damageActor,damageInside,healInside,damageRollPlan} from './services.mjs';
import {temporaryHP} from './engine.mjs';
import {professionBenefit} from './profession-services.mjs';
import {actorNumbers} from './actor-numbers.mjs';
import {CONDITIONS,conditionSet,conditionModifiers} from './conditions.mjs';
import {activeItemRules,itemRuleAdvantage} from './item-rules.mjs';
import {applicableLeaderAura} from './auras.mjs';
import {timedBoundary,lifecycleOf} from './lifecycle.mjs';
export async function savingThrow(actor,attribute,dc,{advantage=false,disadvantage=false,useLegendary=false,bonus=0,automaticFailure=false,createMessage=true,sheetToken=null}={}){
  return actorCommand(actor,()=>savingThrowInside(actor,attribute,dc,{advantage,disadvantage,useLegendary,bonus,automaticFailure,createMessage,sheetToken}));
}
export async function savingThrowInside(actor,attribute,dc,{advantage=false,disadvantage=false,useLegendary=false,bonus=0,automaticFailure=false,createMessage=true,sheetToken=null}={}){
    if(!Number.isFinite(dc)||dc<0)throw new Error('CD inválida.');
    const authorized=createMessage?consumeSheetRollToken(sheetToken):false;
    ({advantage,disadvantage}=await applySaveEffects(actor,attribute,{advantage,disadvantage}));
    const numbers=actorNumbers(actor.system,actor.type),value=numbers.attributes[attribute];if(!value)throw new Error('Atributo desconhecido.');
    const conditions=conditionModifiers(conditionSet(masteryStatuses(actor),{...actor.system.vitality,dead:actor.system.vitalityState?.dead}),{kind:'save',attribute});
    const eclipse=masteryEffect(actor,'eclipse-next-save');if(eclipse){disadvantage=true;await eclipse.delete();}
    const individuality=individualityRollModifiers(actor,'save',attribute);conditions.automaticFailure||=automaticFailure||individuality.automaticFailure;disadvantage||=individuality.disadvantage;advantage||=Boolean(karateEffect(actor,'dai-uzu'));
    advantage||=conditions.advantage||itemRuleAdvantage(actor.system,[...(actor.items??[])],'saveAdvantage',attribute);disadvantage||=conditions.disadvantage;
    let roll=null,success=false;
    const expertise=actor.getFlag('oprpg-native','expertise');
    if(masteryEffect(actor,'furia')&&['strength','dexterity','constitution'].includes(attribute)&&!actor.statuses?.has('weakened')&&!actor.statuses?.has('unconscious'))success=true;
    else if(attribute==='dexterity'&&expertise?.kind==='autoDexSave'){success=!conditions.automaticFailure;await actor.update({'flags.oprpg-native.expertise':null});}
    else if(!conditions.automaticFailure){const aura=applicableLeaderAura(actor);roll=await new Roll(`${advantage===disadvantage?'1d20':advantage?'2d20kh':'2d20kl'} + ${value.saveTotal+bonus}${aura?' + '+aura.dice:''}`).evaluate();success=roll.total>=dc;}
    if(!success&&useLegendary&&!conditions.automaticFailure){const remaining=actor.system.npcFeatures?.legendaryResistance?.value??0;if(remaining<1)throw new Error('Sem resistências lendárias.');await actor.update({'system.npcFeatures.legendaryResistance.value':remaining-1});success=true;}
    if(roll&&createMessage)try{
      if(authorized)await sendAuthorizedRollMessage(roll,{speaker:ChatMessage.getSpeaker({actor}),flavor:`Salvaguarda · CD ${dc} · ${success?'sucesso':'falha'}`,flags:{'oprpg-native':{rollCard:{category:'save',title:`Salvaguarda (${ATTRIBUTES[attribute]})`,actorName:actor.name,actorImg:actor.img,advantage,disadvantage,sources:[{value:`CD ${dc}`,source:'Dificuldade da salvaguarda'}],sourceNotes:[success?'Sucesso':'Falha']}}}},{rollMode:game.settings.get('core','rollMode')});
      else await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`Salvaguarda · CD ${dc} · ${success?'sucesso':'falha'}`},{rollMode:game.settings.get('core','rollMode')});
    }catch{}
    if(!success)await expandedMasteryFailureInside(actor,'save:'+foundry.utils.randomID());
    return {success,roll,automaticFailure:conditions.automaticFailure};
}
// These conditions keep the end criteria printed in their own rules.
const ownConditionDuration=new Set(['grappled','drunk','enraged','burned','bleeding','suffocated']);

export async function applyTechniqueConditions(item,operation,target,{hit,success,cover=0,area=false,rollSave=savingThrowInside}){
  const source=operation.resolution;
  if(!hit||target.type==='ship'||!source.targetConditions?.length)return [];
  const conditions=source.targetConditions.filter(row=>(!area||row?.area!==false)&&Object.hasOwn(CONDITIONS,row?.status)&&Object.hasOwn(ATTRIBUTES,row?.saveAttribute)&&Number.isInteger(row.seconds)&&row.seconds>=0&&row.seconds<=60);
  if(!conditions.length)return [];
  const dc=source.saveDC??(item.actor.type==='npc'?item.actor.system.saveDifficulty:8+item.actor.system.attributes[operation.activity.attribute].modifier+item.actor.system.proficiency.bonus);
  const results=new Map(source.kind==='save'?[[source.saveAttribute,success]]:[]);
  const concentration=lifecycleOf(item.actor).concentration,applied=[],timers=[];
  const immunities=new Set([
    ...activeItemRules(target.system,[...(target.items??[])]).filter(rule=>rule.kind==='conditionImmunity'&&rule.value>0).map(rule=>rule.key==='Surpreso'?'surprised':rule.key),
    ...(target.system.damageMitigation?.conditionImmunities??[]),
    ...(target._source?.system?.damageMitigation?.conditionImmunities??[])
  ]);
  for(const {status,saveAttribute,seconds}of conditions){
    if(!results.has(saveAttribute)){
      const oniAdv=Boolean(masteryTrait(target,'oni-muso')&&['stunned','prone'].includes(status));
      const save=await rollSave(target,saveAttribute,dc,{advantage:oniAdv,disadvantage:source.saveDisadvantage,bonus:saveAttribute==='dexterity'?cover:0});
      results.set(saveAttribute,save.success);
    }
    if(results.get(saveAttribute)||immunities.has(status))continue;
    if(target.effects?.some(effect=>effect.flags?.['oprpg-native']?.operation===operation.requestId&&effect.statuses?.has(status)))continue;
    const flags={operation:operation.requestId};
    if(seconds)flags.techniqueCondition={until:game.time.worldTime+seconds,saveAttribute,dc};
    if(operation.activity.concentration&&concentration){flags.concentrationSource=item.actor.uuid;flags.concentrationId=concentration.id;}
    const [effect]=await target.createEmbeddedDocuments('ActiveEffect',[{
      name:`${operation.name??item.name} · ${CONDITIONS[status]}`,statuses:[status],system:{changes:[]},flags:{'oprpg-native':flags}
    }]);
    if(!effect)continue;
    applied.push(CONDITIONS[status]);
    if(!seconds&&!ownConditionDuration.has(status)){
      const boundary=timedBoundary(game.combat,item.actor,{point:'start'})??timedBoundary(game.combat,target,{point:'end'})??{time:game.time.worldTime+6};
      timers.push({...boundary,effectId:effect.id});
    }
  }
  if(timers.length){
    const state=lifecycleOf(target);state.timers=[...(state.timers??[]),...timers];
    await target.update({'flags.oprpg-native.lifecycle':state});
  }
  return applied;
}

export async function repeatTechniqueConditionsInside(actor,ended,rollSave=savingThrowInside){
  for(const effect of [...actor.effects]){
    const condition=effect.flags?.['oprpg-native']?.techniqueCondition;
    if(effect.disabled||effect.isSuppressed||!condition||condition.lastTurn===ended||condition.until<=game.time.worldTime)continue;
    await effect.update({'flags.oprpg-native.techniqueCondition.lastTurn':ended});
    if((await rollSave(actor,condition.saveAttribute,condition.dc)).success)await actor.deleteEmbeddedDocuments('ActiveEffect',[effect.id]);
  }
}
export async function resolveAgainstTargets(item,operation,{targets,damage,legendaryTargets=[],statuses=[],distance=null,coverage='none',area=false,extraDamage=[],collision=false,overlapOrder=null,structures=false,disasterResults={},acceptMiss=false,frontalAttack=false,psychicDamage=null,swordDefenseUUID=null,neverTargets=[],savedSaves=[],areaDamage=null}){
  if(!game.user.isGM)throw new Error('O Narrador confirma a aplicação aos alvos.');
  if(!operation?.requestId||operation.itemUUID!==item.uuid)throw new Error('Operação de origem inválida.');
  if(operation.prepared)throw new Error('Libere a técnica antes de aplicar ao alvo.');
  if(operation.resolution.reflectedAttacker&&targets.some(t=>t.uuid!==operation.resolution.reflectedAttacker))throw new Error('A deflexão exige o atacante original.');
  if(operation.resolution.masteryGalactic)area=true;
  if(!area&&operation.resolution.targetConditions?.length){
    if(targets.length!==1)throw new Error('Marque um único alvo para esta técnica.');
    if(operation.targetActorUUID&&targets[0].uuid!==operation.targetActorUUID)throw new Error('Marque o alvo original desta técnica.');
  }
  if(!Number.isInteger(damage)||damage<0)throw new Error('Dano inválido.');
  if(extraDamage.length!==(operation.extraDamageComponents??[]).length||extraDamage.some(amount=>!Number.isInteger(amount)||amount<0))throw new Error('Informe separadamente o valor de cada componente de dano adicional.');
  if(!['none','half','threeQuarters','total'].includes(coverage))throw new Error('Cobertura desconhecida.');
  if(coverage==='total'&&!area&&!operation.resolution.ignoreCoverage)throw new Error('Cobertura total impede alvo direto. Confirme um efeito de área quando aplicável.');
  const cover=operation.resolution.ignoreCoverage||(operation.resolution.atiradorIgnoreCover&&coverage!=='total')?0:operation.resolution.guerrilheiroEffects?.includes('perfurante')?0:coverage==='half'?2:coverage==='threeQuarters'?5:0;
  if(operation.resolution.masteryMaximumTargets&&targets.length>operation.resolution.masteryMaximumTargets)throw new Error('Esta atividade exige no máximo '+operation.resolution.masteryMaximumTargets+' alvo(s).');
  if(operation.resolution.masteryStructureOnly&&!structures&&targets.some(t=>t.type!=='ship'))throw new Error('Destruição de Núcleo exige que a Técnica afete apenas estruturas, sem criaturas.');
  if(operation.resolution.reflectedAttacker&&targets.some(target=>target.uuid!==operation.resolution.reflectedAttacker))throw new Error('A deflexão exige atingir apenas o atacante original.');
  const source=operation.resolution,results=[],shieldNotes=[],rokushikiReplies=[];
  if(source.swordsmanPsychic==='partial'&&psychicDamage===null)throw new Error('Informe a parcela de dano Psíquico escolhida para Leão.');
  const defender=swordDefenseUUID?await fromUuid(swordDefenseUUID):null;
  const shield=defender?[...(defender.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.swordsman?.kind==='shield'&&(effect.flags['oprpg-native'].swordsman.against===operation.requestId||effect.flags['oprpg-native'].swordsman.against==='manual')&&swordsmanEffectActive(defender,effect)):null;
  if(swordDefenseUUID&&!shield)throw new Error('Selecione uma defesa ativa para esta atividade.');
  if(shield?.flags['oprpg-native'].swordsman.against==='manual')await shield.update({'flags.oprpg-native.swordsman.against':operation.requestId});
  if(psychicDamage!==null&&(!Number.isInteger(psychicDamage)||psychicDamage<0))throw new Error('A conversão Psíquica exige um valor inteiro não negativo.');
  if(source.whirlpool&&lifecycleOf(item.actor).concentration?.id!==operation.requestId)throw new Error('A concentração do Dai Uzu já foi encerrada.');
  if(operation.karate?.stun&&targets.some(target=>target.uuid!==operation.targetActorUUID))throw new Error('Ataque Atordoante só se aplica ao alvo atingido pelo ataque desarmado.');
  if((operation.karate?.wave||operation.karate?.secondary)&&targets.some(target=>target.uuid===operation.karate.primaryTargetUUID))throw new Error('A onda só se aplica a outros alvos.');
  if(operation.karate?.secondary&&targets.length!==1)throw new Error('Samegawara pode atingir somente um alvo adicional.');
  if(source.techniqueTarget&&source.masteryMaximumTargets===1){
    const selected=targets[0];
    if(!selected?.isOwner||selected.type==='ship')throw new Error('Selecione uma criatura sob seu controle.');
    await actorCommand(item.actor,async()=>{
      const choices=item.actor.getFlag('oprpg-native','techniqueTargets')??[];
      const prior=choices.find(entry=>entry.id===operation.requestId);
      const original=operation.targetActorUUID??prior?.uuid;
      if(original&&selected.uuid!==original)throw new Error('Marque o alvo original desta técnica.');
      if(!original)await item.actor.update({'flags.oprpg-native.techniqueTargets':[...choices,{id:operation.requestId,uuid:selected.uuid}].slice(-128)});
    });
  }
  for(const target of targets){
    results.push(await actorCommand(target,async()=>{
    const marks=target.getFlag('oprpg-native','resolvedActivities')??[];
    if(marks.includes(operation.requestId))return {actor:target.uuid,duplicate:true};
    if(!target.isOwner)throw new Error('Sem permissão sobre o alvo.');
    if(target.getFlag('oprpg-native','cyborgProtoOwner')&&(area||source.cyborgArea)&&['attack','save'].includes(source.kind)){await target.update({'flags.oprpg-native.resolvedActivities':[...marks,operation.requestId].slice(-128)});return {actor:target.uuid,hit:false,amount:0,prevented:true};}
    if(guerrilheiroEffect(target,'crater')&&item.actor.uuid!==target.uuid){await target.update({'flags.oprpg-native.resolvedActivities':[...marks,operation.requestId].slice(-128)});return {actor:target.uuid,hit:false,amount:0,prevented:true};}
    if(blacklegEffect(target,'enfer')){await target.update({'flags.oprpg-native.resolvedActivities':[...marks,operation.requestId].slice(-128)});return {actor:target.uuid,hit:false,amount:0,prevented:true};}
    if(target.type==='ship'&&source.whirlpool){const total=disasterResults[target.uuid];if(!Number.isInteger(total))throw new Error(`Informe o resultado do Teste de Desastre Natural de ${target.name}.`);const success=total>=16;if(!success){const data=karateEffectData(target,'whirlpool-ship',{seconds:600,name:'Dai Uzu — embarcação presa',requestId:operation.requestId});Object.assign(data.flags['oprpg-native'],{concentrationSource:item.actor.uuid,concentrationId:operation.requestId});await target.createEmbeddedDocuments('ActiveEffect',[data]);}await target.update({'flags.oprpg-native.resolvedActivities':[...marks,operation.requestId].slice(-128)});return {actor:target.uuid,success,hit:true,amount:0};}
    if(target.type==='ship'&&!(source.structureMultiplier>1)&&!source.swordsmanObjectDice)throw new Error('Esta atividade exige o painel naval para este alvo.');
    if(!source.masteryGalactic&&!source.masteryDamageOnly&&source.maximumTargetSize&&['huge','immense'].includes(target.system.environment?.sizeCategory))throw new Error('Esta técnica exige alvo de tamanho Grande ou menor.');
    if(await special.intercept(item,operation,target)){
      await target.update({'flags.oprpg-native.resolvedActivities':[...marks,operation.requestId].slice(-128)});
      return {actor:target.uuid,hit:false,amount:0,result:{total:0,prevented:true}};
    }
    let factor=1,secondaryTotal;
    const beforeHP=target.system.vitality.value;let amount=damage,success=false,hit=true,acceptedMiss=false,infernalReduction=0;
    if((source.masteryGalactic||source.masteryCoverage)&&['half','total'].includes(coverage)){amount=0;success=true;hit=false;}
    else if(source.kind==='save'){
      const dc=source.saveDC??(item.actor.type==='npc'?item.actor.system.saveDifficulty:8+item.actor.system.attributes[operation.activity.attribute].modifier+item.actor.system.proficiency.bonus);
      const recorded=savedSaves.find(save=>save.actorUUID===target.uuid&&save.attribute===source.saveAttribute&&save.dc===dc);const save=recorded??await savingThrowInside(target,source.saveAttribute,dc,{automaticFailure:source.automaticFailure,disadvantage:source.saveDisadvantage,useLegendary:legendaryTargets.includes(target.uuid),bonus:source.saveAttribute==='dexterity'?cover:0});success=save.success;if(recorded&&!recorded.automaticFailure&&!success&&legendaryTargets.includes(target.uuid)){const remaining=target.system.npcFeatures?.legendaryResistance?.value??0;if(remaining<1)throw new Error('Sem resistências lendárias.');await target.update({'system.npcFeatures.legendaryResistance.value':remaining-1});success=true;}factor=await special.rolling(target,source,success,saveDamageFactor(target,source.saveAttribute,source.onSave,success,{ignoreEvasion:source.masteryNoEvasion||source.guerrilheiroIgnoreEvasion}));amount=Math.floor(damage*factor);
    }else if(source.kind==='attack'){
      const attack=operation.attack;if(!attack)throw new Error('Ataque ainda não foi rolado.');hit=source.autoHit||source.atiradorNeverMiss||attack.automatic||attack.natural===20||attack.natural!==1&&attack.total>=target.system.defense.rating+cover;
      const expertise=target.getFlag('oprpg-native','expertise');if(expertise?.kind==='autoMiss'){if(attack.natural!==20)hit=false;await target.update({'flags.oprpg-native.expertise':null});}if(!hit&&acceptMiss&&swordsmanLearned(target,'honra-de-um-espadachim'))acceptedMiss=true;if(!hit&&source.masteryInfernalMiss!==undefined){hit=true;const taken=Math.min(amount,source.masteryInfernalMiss);amount-=taken;infernalReduction=source.masteryInfernalMiss-taken;}else if(!hit&&!acceptedMiss)amount=attack.natural!==1?source.cyborgMissDamage??source.guerrilheiroMissDamage??0:0;
    }
    const kamie=rokushikiEffect(target,'kamie');
    if(hit&&(item.type==='weapon'||operation.unarmed)&&kamie&&operation.attack?.natural){
      const dodge=await new Roll('1d20 + '+target.system.proficiency.bonus).evaluate();
      if(dodge.total>operation.attack.natural){hit=false;amount=0;}
      try{await dodge.toMessage({speaker:ChatMessage.getSpeaker({actor:target}),flavor:'Kamie · superar d20 natural '+operation.attack.natural});}catch{}
    }
    const utsugi=rokushikiEffect(target,'utsugi');
    const melee=operation.cyborg?.melee??operation.swordsman?.melee??Boolean(operation.unarmed||/toque|corpo a corpo/i.test(operation.activity.range??''));
    if(hit&&utsugi&&source.kind==='attack'&&melee){
      const extra=await new Roll('2d8').evaluate();
      rokushikiReplies.push({targetUUID:target.uuid,components:[{type:source.damageType,amount},...(operation.extraDamageComponents??[]).map((c,i)=>({type:c.type,amount:extraDamage[i]})),{type:'bludgeoning',amount:extra.total}]});
      hit=false;amount=0;await target.deleteEmbeddedDocuments('ActiveEffect',[utsugi.id]);
      try{await extra.toMessage({speaker:ChatMessage.getSpeaker({actor:target}),flavor:'Tekkai Utsugi · dano Contundente adicional; turno do atacante encerrado'});}catch{}
    }
    let secondaryPassed=Boolean(source.secondarySaveDisabled)||Boolean((source.secondaryOnFailure||source.cyborgSecondaryOnFailure)&&success)||source.pushMaximumTargetSize==='large'&&['huge','immense'].includes(target.system.environment?.sizeCategory);if(hit&&!source.masteryGalactic&&!source.masteryDamageOnly&&source.secondarySaveAttribute&&!secondaryPassed){const oniAdv=Boolean(masteryTrait(target,'oni-muso')&&(['stunned','prone'].includes(source.secondaryStatus)||source.pushMeters||source.techniqueCollision||source.blacklegCollision||source.guerrilheiroCollision||source.cyborgCollision||source.swordsmanCollision||source.karateCollision));const secondary=await savingThrowInside(target,source.secondarySaveAttribute,source.saveDC,{advantage:oniAdv,disadvantage:source.saveDisadvantage,useLegendary:legendaryTargets.includes(target.uuid)});secondaryPassed=secondary.success;secondaryTotal=secondary.roll?.total??secondary.total;if(source.damageOnSecondaryFailure&&secondaryPassed)amount=0;}
    if(hit&&!source.masteryGalactic&&!source.masteryDamageOnly&&!success&&collision&&source.blacklegCollision&&!(source.pushMaximumTargetSize==='large'&&['huge','immense'].includes(target.system.environment?.sizeCategory))){const roll=await new Roll(source.blacklegCollision).evaluate();amount+=roll.total;try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:item.actor}),flavor:'Anti-Manner · colisão confirmada'});}catch{}}
    if(hit&&!secondaryPassed&&collision&&source.techniqueCollision){
      const roll=await new Roll(source.techniqueCollision).evaluate();
      amount+=roll.total;
      await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:item.actor}),flavor:'Dano de colisão'});
    }
    if(hit&&!secondaryPassed&&collision&&source.cyborgCollision){const roll=await new Roll(source.cyborgCollision).evaluate();amount+=roll.total;await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:item.actor}),flavor:'Canhão de Vento · colisão'});}
    if(hit&&!secondaryPassed&&collision&&source.guerrilheiroCollision){const roll=await new Roll(source.guerrilheiroCollision).evaluate();amount+=roll.total;try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:item.actor}),flavor:'Great Impact · colisão'});}catch{}}
    if(hit&&!secondaryPassed&&collision&&source.swordsmanCollision){const roll=await new Roll(source.swordsmanCollision).evaluate();amount+=roll.total;try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:item.actor}),flavor:'Kamusari · colisão confirmada'});}catch{}}
    if(hit&&!secondaryPassed&&collision&&(source.karateCollision||item.system?.identifier==='mawashigeri')){const roll=await new Roll(source.karateCollision||'2d8').evaluate();amount+=roll.total;try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:item.actor}),flavor:'Mawashigeri — dano de colisão'});}catch{}}
    const isStructure=structures||target.type==='ship';
    const structureMult=isStructure?(source.structureMultiplier??1):1;
    const baseMult=isStructure&&(!source.masteryStructureTypes?.length||source.masteryStructureTypes.includes(source.damageType))?structureMult:1;
    amount*=baseMult;
    let result=null;
    if(hit&&source.executeBelow!==undefined&&target.system.vitality.value<=source.executeBelow){await target.update({'system.vitality.value':0,'system.vitalityState.dead':true});amount=0;result={instantDeath:true};}
    else if(target.type==='ship')result=await shipDamageInside(target,amount+(hit?extraDamage.reduce((sum,value,index)=>{const cType=operation.extraDamageComponents?.[index]?.type;const cMult=!source.masteryStructureTypes?.length||source.masteryStructureTypes.includes(cType)?structureMult:1;return sum+value*cMult;},0):0),{bypassMitigation:source.ignoreReductions});
    else if(source.kind==='healing'){
      if(source.healingType==='temporary'){
        const current=target.system.vitality.temporary??0;
        const choice=current&&amount?(amount>=current?'replace':'keep'):'replace';
        await target.update({'system.vitality.temporary':temporaryHP(current,amount,choice),...(choice!=='keep'?{'flags.oprpg-native.temporarySource':null}:{})});
        result={temporary:choice==='keep'?current:amount,choice};
      }else{
        if(professionBenefit(target,'chef-meal')){const plan=damageRollPlan(item,operation,{snapshot:true});if(plan.roll.dice.length)amount=Math.floor((await plan.roll.evaluate({maximize:true})).total);}
        result=await healInside(target,amount);
      }
    }
    else {let components=[{type:source.damageType,amount,immunityHalf:source.immunityHalf,bypassTemporaryHP:source.bypassTemporaryHP,ignoreShieldResistance:source.ignoreShieldResistance,masteryUnreduced:source.masteryUnreduced,ignoreResistance:source.ignoreResistance,ignoreNonHakiResistance:source.ignoreNonHakiResistance},...(operation.extraDamageComponents??[]).map((value,index)=>{const cMult=isStructure&&(!source.masteryStructureTypes?.length||source.masteryStructureTypes.includes(value.type))?structureMult:1;return {type:value.type,immunityHalf:value.immunityHalf,bypassTemporaryHP:value.bypassTemporaryHP,ignoreShieldResistance:value.ignoreShieldResistance,masteryUnreduced:value.masteryUnreduced,ignoreResistance:value.ignoreResistance,ignoreImmunity:value.ignoreImmunity,ignoreNonHakiResistance:value.ignoreNonHakiResistance,blacklegHell:value.blacklegHell,amount:source.kind==='save'?Math.floor(extraDamage[index]*factor)*cMult:!hit&&!acceptedMiss?0:extraDamage[index]*cMult};})];
      if(infernalReduction)for(const component of components.slice(1)){const cMult=isStructure&&(!source.masteryStructureTypes?.length||source.masteryStructureTypes.includes(component.type))?structureMult:1;const taken=Math.min(component.amount,infernalReduction*cMult);component.amount-=taken;infernalReduction-=taken/cMult;}
      components=masteryOutgoingComponents(item.actor,fruitDamageComponents(operation,components));
      if(areaDamage)components=areaDamage(target,success,factor).map(component=>({...component,amount:source.damageOnSecondaryFailure&&secondaryPassed||source.kind==='attack'&&!hit&&!acceptedMiss?0:component.amount}));
      else if(source.cyborgProtoHalf)components=components.map(c=>({...c,amount:Math.floor(c.amount/2)}));
      if(neverTargets.includes(target.uuid)){
        const context=combatContext(game.combat,target),state=swordsmanState(target),round=context?`${context.encounter}:${context.round}`:null;
        if(!hit||source.kind!=='attack'||!swordsmanLearned(target,'nunca-recuar'))throw new Error('Nunca Recuar exige a manobra aprendida e um ataque recebido com dano para resolver.');
        state.neverPending??={};let pending=state.neverPending[operation.requestId];
        if(!pending){if(target.system.power.value<1)throw new Error('Nunca Recuar: PP insuficientes.');const roll=await new Roll('1d6').evaluate();pending={amount:roll.total,sourceUUID:item.actor.uuid,dc:8+target.system.proficiency.bonus+target.system.attributes[swordsmanPrimary(target.system)].modifier};state.neverPending[operation.requestId]=pending;state.neverRound=round;await target.update({'system.power.value':target.system.power.value-1,'flags.oprpg-native.swordsman':state});try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:target}),flavor:'Nunca Recuar · dado adicional do ataque recebido'});}catch{}}
        components[0].amount+=pending.amount;
      }
      if(source.swordsmanPsychic){let remaining=psychicDamage===null?Infinity:success?Math.floor(psychicDamage/2):psychicDamage;components=components.flatMap(component=>{const converted=Math.min(remaining,component.amount);remaining-=converted;return [...(component.amount>converted?[{...component,amount:component.amount-converted}]:[]),...(converted?[{type:'psychic',amount:converted}]:[])];});}
      const parry=blacklegEffect(target,'parry'),parryData=parry?.flags['oprpg-native'].blackleg,parryApplies=parryData&&(source.kind==='attack'||source.kind==='save'&&['strength','dexterity'].includes(source.saveAttribute))&&(parryData.against==='manual'||parryData.against===operation.requestId);
      let shieldReduction=parryApplies?parryData.reduction:0;if(shield){const protection=shield.flags['oprpg-native'].swordsman,total=components.reduce((sum,value)=>sum+value.amount,0);if(protection.shield==='blue-bird')components=components.map(value=>({...value,amount:0}));else{shieldReduction+=protection.reduction;if(total>0&&total<=shieldReduction&&defender.uuid===target.uuid)shieldNotes.push({defender,sourceUUID:item.actor.uuid,incoming:operation.requestId,damage:total,type:source.damageType,components:structuredClone(components),range:protection.reflectionRange,deflect:protection.deflect});}}
      if(components.some(value=>value.amount>0))result=await damageInside(target,{sourceUUID:item.actor.uuid,components,area,overlapOrder,flatReduction:(source.flatDamageReduction??0)+shieldReduction,ignoreResistanceImmunity:source.ignoreResistanceImmunity,ignoreReductions:source.ignoreReductions,bypassTemporaryHP:source.bypassTemporaryHP,ignoreResistanceTypes:source.ignoreResistanceTypes,ignoreImmunityTypes:source.ignoreImmunityTypes,fruitTechnique:fruitActivity(item),hakiAttack:Boolean(operation.cyborg?.haki||source.hakiAttack||source.hakiRoyal||source.ignoreNonHakiResistance),blacklegHell:source.blacklegHell,cyborgPistol:item.type==='weapon'&&['pistola','mosquete'].includes(item.system.identifier),cyborgHaki:operation.cyborg?.haki,attack:source.kind==='attack',frontalAttack,acceptedMiss,requestId:operation.requestId});
      if(parryApplies){const raw=components.reduce((sum,value)=>sum+value.amount,0);if(hit&&raw>0&&raw<=parryData.reduction&&!source.ignoreReductions){const state=blacklegState(target);state.parryCounter={sourceUUID:item.actor.uuid,epoch:combatContext(game.combat,target)?.globalEpoch??`time:${game.time.worldTime}`,used:false};await target.update({'flags.oprpg-native.blackleg':state});}await target.deleteEmbeddedDocuments('ActiveEffect',[parry.id]);}
    }
    if(source.masteryGalactic||source.masteryDamageOnly){await target.update({'flags.oprpg-native.resolvedActivities':[...marks,operation.requestId].slice(-128)});return {actor:target.uuid,success,hit,amount,result,masteryEffectsManual:true};}
    const {basicAfterDamageInside}=await import('./basic-services.mjs');await basicAfterDamageInside(item.actor,target,operation,result,hit);
    await applyHakiAttackInside(item,operation,target,{hit,result});
    await applyFruitTarget(item,operation,target,{hit,success});
    if(hit)await applyMasteryTargetInside(item,target,operation,{success,amount,damage:result?.total??0});else await expandedMasteryTargetInside(item,target,operation,{hit:false,success});
    if(hit){const applied=[...new Set([...(!success?statuses:[]),...(!success&&source.status?[source.status]:[]),...(success&&source.statusOnSuccess?[source.statusOnSuccess]:[]),...(source.secondaryStatus&&!secondaryPassed?[source.secondaryStatus]:[])])];if(applied.length){
      const concentration=lifecycleOf(item.actor).concentration,unbreakable=hakiRank(item.actor,'armamento-do-rei')>=3&&hakiEnabled(item.actor,'armamento-do-rei');
      const [effect]=await target.createEmbeddedDocuments('ActiveEffect',[{name:`${item.name??'Ataque desarmado'} · condições`,statuses:applied,system:{changes:[]},flags:{'oprpg-native':{...(unbreakable?{hakiUnbreakable:true}:{}),...(source.bleedingMultiplier>1?{bleedingMultiplier:source.bleedingMultiplier}:{}),operation:operation.requestId,...(source.repeatSave&&!secondaryPassed?{karate:{kind:item.system.identifier==='soshark'?'soshark':'buraikan',until:game.time.worldTime+60,sourceUUID:item.actor.uuid,saveAttribute:source.secondarySaveAttribute,saveDC:source.saveDC,saveDisadvantage:source.saveDisadvantage,damageFormula:operation.activity.damageFormula,damageType:source.damageType,damageOptions:{ignoreResistanceImmunity:source.ignoreResistanceImmunity,ignoreReductions:source.ignoreReductions,bypassTemporaryHP:source.bypassTemporaryHP}}}:{}),...(operation.karate?.move==='hinowara'?{karate:{kind:'hinowara',sourceUUID:item.actor.uuid}}:{}),...(operation.activity.concentration&&concentration?{concentrationSource:item.actor.uuid,concentrationId:concentration.id}:{})}}}]);
      if(source.statusNextTurn||source.secondaryStatusNextTurn&&!secondaryPassed){const boundary=timedBoundary(game.combat,target);if(boundary){const state=lifecycleOf(target);state.timers=[...(state.timers??[]),{...boundary,effectId:effect.id}];await target.update({'flags.oprpg-native.lifecycle':state});}}
    }}
    const techniqueConditions=await applyTechniqueConditions(item,operation,target,{hit,success,cover,area});
    const overclock=cyborgEffect(item.actor,'overclock');if(overclock&&result?.trace?.some((c,i)=>c.final>0&&operation.extraDamageComponents?.[i-1]?.cyborgOverclock)){const old=cyborgEffect(target,'overclock-mark');if(old)await target.deleteEmbeddedDocuments('ActiveEffect',[old.id]);await target.createEmbeddedDocuments('ActiveEffect',[cyborgEffectData('overclock-mark',{name:'Overclock · ataques comuns contra outros têm desvantagem',seconds:Math.max(0,overclock.flags['oprpg-native'].cyborg.until-game.time.worldTime),sourceUUID:item.actor.uuid})]);}
    if(hit&&!secondaryPassed&&source.blacklegNextDisadvantage)await target.createEmbeddedDocuments('ActiveEffect',[blacklegEffectData(target,'next-disadvantage',{name:'Kick Shot · próximo ataque com desvantagem',seconds:86400})]);
    if(hit&&!secondaryPassed&&source.blacklegEnferStop){const boundary=timedBoundary(game.combat,target,{point:'end',next:false});const effect=blacklegEffectData(target,'enfer-stop',{name:'Enfer de Flammes · turno interrompido',seconds:6,boundary});await target.createEmbeddedDocuments('ActiveEffect',[effect]);}
    if(hit&&source.swordsmanEffect&&(!source.swordsmanEffect.onlyOnFailure||!success)){const data=source.swordsmanEffect,expiry=data.point==='persistent'?null:timedBoundary(game.combat,data.sourceBoundary?item.actor:target,{point:data.point??'end'});if(data.kind==='rupture'){const existing=target.effects.filter(effect=>effect.flags?.['oprpg-native']?.swordsman?.kind==='rupture');if(existing.length)await target.deleteEmbeddedDocuments('ActiveEffect',existing.map(effect=>effect.id));}
      await target.createEmbeddedDocuments('ActiveEffect',[swordEffectData(target,data.kind,{name:data.name,boundary:expiry,sourceUUID:data.sourceUUID??item.actor.uuid,changes:data.kind==='rupture'?[{key:'system.defense.rating',type:'subtract',value:2,phase:'initial',priority:null}]:[]})]);}
    if(source.whirlpool){const concentration=lifecycleOf(item.actor).concentration;const data=karateEffectData(target,'whirlpool',{seconds:600,name:'Dai Uzu — conferir presença na área a cada turno',requestId:operation.requestId});Object.assign(data.flags['oprpg-native'],{concentrationSource:item.actor.uuid,concentrationId:concentration?.id});Object.assign(data.flags['oprpg-native'].karate,{trapped:!success,sourceUUID:item.actor.uuid,saveAttribute:'strength',saveDC:source.saveDC});await target.createEmbeddedDocuments('ActiveEffect',[data]);}
    if(source.shizurase)await target.createEmbeddedDocuments('ActiveEffect',[karateEffectData(target,'shizurase',{name:'Shizurase — próximo ataque com desvantagem e dano reduzido',seconds:6,requestId:operation.requestId})]);
    if(hit&&source.counterDisadvantage)await target.createEmbeddedDocuments('ActiveEffect',[karateEffectData(target,'counter-disadvantage',{name:'Samehada Shotei — próximo ataque comum com desvantagem',seconds:86400,requestId:operation.requestId})]);
    if(operation.cyborg?.melee&&!operation.cyborg.haki&&cyborgModification(target,'dureza-reforcada')){const sourceActor=item.actor,options={components:[{type:'bludgeoning',amount:target.system.proficiency.bonus}],requestId:operation.requestId+':hardness:'+target.uuid};await (sourceActor.uuid===target.uuid?damageInside:damageActor)(sourceActor,options);}
    for(const handler of handlers)await handler.target(item,operation,target,{hit,success,secondaryPassed,secondaryTotal,amount,beforeHP,result});
    await applyRokushikiTarget(item,operation,target,{hit,success,secondaryPassed});
    await applyBlacklegTarget(item,operation,target,{hit,success,secondaryPassed,amount,beforeHP});
    if(hit&&source.guerrilheiroCrater){const boundary=timedBoundary(game.combat,target,{point:'end'});if(boundary)boundary.round+=2;const crater=guerrilheiroEffectData(target,'crater',{name:'Blue Hole · cratera',seconds:18,boundary});crater.statuses=['paralyzed'];await target.createEmbeddedDocuments('ActiveEffect',[crater]);}
    await target.update({'flags.oprpg-native.resolvedActivities':[...marks,operation.requestId].slice(-128)});
    return {actor:target.uuid,success,hit,amount,result,targetCR:target.system.defense.rating+cover,...(techniqueConditions.length?{techniqueConditions}:{})};
    }));
  }
  for(const reply of rokushikiReplies)await damageActor(item.actor,{components:reply.components,requestId:operation.requestId+':utsugi:'+reply.targetUUID});
  await recordBlacklegResults(item,operation,results);
  if(item.type==='technique'&&source.kind==='attack'&&results.length&&results.every(result=>result.hit===false)&&hakiEnabled(item.actor,'previsao-sobrenatural'))await actorCommand(item.actor,async()=>{const state=hakiState(item.actor);if(!(state.extraordinaryOperations??[]).includes(operation.requestId)){state.extraordinary=Math.min(5,(state.extraordinary??0)+1);state.extraordinaryOperations=[...(state.extraordinaryOperations??[]),operation.requestId].slice(-64);await item.actor.update({'flags.oprpg-native.hakiState':state});}});
  for(const note of shieldNotes)await actorCommand(note.defender,async()=>{const state=swordsmanState(note.defender);state.reflection={incoming:note.incoming,damage:note.damage,type:note.type,sourceUUID:note.sourceUUID,deflect:note.deflect,components:note.components,range:note.range,used:false};await note.defender.update({'flags.oprpg-native.swordsman':state});});
  for(const target of targets){const pending=swordsmanState(target).neverPending?.[operation.requestId];if(!pending||!(target.getFlag('oprpg-native','resolvedActivities')??[]).includes(operation.requestId))continue;
    await actorCommand(item.actor,async()=>{const marks=item.actor.getFlag('oprpg-native','neverReplies')??[];const key=operation.requestId+':'+target.uuid;if(marks.includes(key))return;const save=await savingThrowInside(item.actor,'constitution',pending.dc);if(!save.success)await item.actor.createEmbeddedDocuments('ActiveEffect',[swordEffectData(item.actor,'no-bonus-reaction',{name:'Nunca Recuar · sem ações bônus e reações',boundary:timedBoundary(game.combat,item.actor,{point:'end'}),seconds:game.combat?.started?null:6})]);await item.actor.update({'flags.oprpg-native.neverReplies':[...marks,key].slice(-128)});});
    await actorCommand(target,async()=>{const state=swordsmanState(target);delete state.neverPending[operation.requestId];await target.update({'flags.oprpg-native.swordsman':state});});
  }
  return results;
}
import {individualityRollModifiers} from './individuality-rules.mjs';
