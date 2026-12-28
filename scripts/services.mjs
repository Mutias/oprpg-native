import {handlers,ranged,special} from './technique-runtime.mjs';
import {checkTechniqueAction,techniqueRules,comfortCredit} from './technique-effects.mjs';
import {basicActivity,applyBasicDifficulty,basicParameter,basicAbility,basicEffect,basicRetreatEligible,basicCriticalAllowed,basicMeleeRound,basicDamageFloor} from './basic-rules.mjs';
import {buildChatRollMeta,consumeSheetRollToken,createAuthorizedChatMessage,sendAuthorizedRollMessage} from './chat-auth.mjs';
import {bookTechniqueResolution,bookVariantMinimum} from './technique-book.mjs';
import {expandedMasteryMitigation,masteryOutgoingComponents,masteryStatuses,masteryCommonSource,masteryMelee} from './mastery-expanded-rules.mjs';
import {expandedMasteryAfterUseInside,gainMalandragemInside,clearExpandedMasteryRestInside,masteryDistance} from './mastery-expanded-runtime.mjs';
import {hakiRestInside} from './haki-special.mjs';
import {fruitActivity,fruitMitigation,fruitIntangible,fruitAfterActivity} from './fruit-effects.mjs';
import {fruitEffect,fruitParameter,fruitAwake,fruitAwakeningBenefit,fruitPointActive} from './fruit-rules.mjs';
import {hakiShieldTypes,hakiEffect,hakiRank,hakiState,hakiEnabled,hakiParameter} from './haki-rules.mjs';
import {masteryActivity,masteryParameter,masteryEffect,masteryTrait,masteryState,assertMasteryActivity} from './mastery-rules.mjs';
import {professionBenefit,professionBenefitParameter,clearProfessionRestInside,recoverChefHitDice,professionState,professionHealingFormula,professionHealingFloor} from './profession-services.mjs';
import {hasIndividuality,individualityRestProfile,individualityState,individualityEffect,individualityDamage} from './individuality-rules.mjs';
import {spendItemUse,showRecoveryRoll,recoverRestResources} from './use-recovery.mjs';
import {featureUseStatus} from './feature-uses.mjs';
import {isTekkai,isKamie,rokushikiActivity,rokushikiLevel,rokushikiEffect,rokushikiLearned,rokushikiFreeCore} from './rokushiki-rules.mjs';
import {classParameter,classEffectRules} from './class-effects.mjs';
import {rokushikiPlan,rokushikiActivityEffect,rokushikiDamageInside,clearRokushikiRestInside} from './rokushiki-services.mjs';
import {cyborgActivity,cyborgLevel,cyborgEffect,cyborgState,cyborgModification} from './cyborg-rules.mjs';
import {cyborgActivityPlan,cyborgActivityEffect} from './cyborg-services.mjs';
import {guerrilheiroActivity,guerrilheiroEffect,guerrilheiroLevel} from './guerrilheiro-rules.mjs';
import {guerrilheiroPlan,guerrilheiroActivityEffect,orderResource} from './guerrilheiro-services.mjs';
import {atiradorActivity,atiradorEffect,atiradorLevel,atiradorState} from './atirador-rules.mjs';
import {atiradorPlan,atiradorDamageFloor} from './atirador-services.mjs';
import {aventureiroActivity,aventureiroLevel,aventureiroState,isAventureiroWhip} from './aventureiro-rules.mjs';
import {aventureiroPlan,aventureiroRecoverDice} from './aventureiro-services.mjs';
import {brutamontesActivity,brutamontesLevel} from './brutamontes-rules.mjs';
import {espadachimActivity,espadachimLevel,espadachimState,espadachimWieldedBlades} from './espadachim-rules.mjs';
import {lutadorActivity,lutadorLevel,lutadorActivePositions} from './lutador-rules.mjs';
import {ninjaActivity} from './ninja-rules.mjs';
import {okamaActivity,okamaLevel,OKAMA_RESOURCES} from './okama-rules.mjs';
import {samuraiActivity,samuraiEffect,samuraiLevel,samuraiState,samuraiArmorMax} from './samurai-rules.mjs';
import {npcHakiActivity} from './npc-haki.mjs';
import {deliverActivityCard,standaloneDamageCardHTML} from './activity-chat.mjs';
import {blacklegActivity,blacklegEffect,blacklegKick,blacklegLevel,blacklegMoved,blacklegPrimary,blacklegMartial,blacklegExpertise,blacklegAdvanceSequence,blacklegHits,blacklegPactPenalty,reviewedBlackleg} from './blackleg-rules.mjs';
import {blacklegActivityPlan,blacklegActivityEffect,blacklegCreditPlan} from './blackleg-services.mjs';
import {swordDamageFloor,rememberSwordDamage} from './swordsman-damage.mjs';
import {swordActivityPlan,swordActivityEffect} from './swordsman-activity.mjs';
import {swordsmanActivity,swordsmanCriticalFormula,swordsmanStableDamage,swordsmanLevel,swordsmanState,swordsmanWielded,swordsmanPosture,swordsmanEffect,swordsmanExhaustion,swordsmanLearned,swordsmanGrip,swordTechnique} from './swordsman-rules.mjs';
import {karateAuxiliaryEffect,blessingBudget} from './karate-services.mjs';
import {karateEffect,removeKarateDice} from './karate-rules.mjs';
import {karateActivity,karateTrait,reviewedKarate,karateLevel} from './karate-rules.mjs';
import {meditationPlan} from './engine.mjs';
import {configuredDamageComponents,effectDamageComponents,effectAttackBonus,validateDamageComponent,validateDamageFormula} from './damage-formula.mjs';
import {hakiMaximizesCommonDamage,hakiDamageComponents,hakiActivity,applyInternalDestructionToComponents} from './haki-effects.mjs';
import {weaponAttackSetup,weaponProperties,resolveWeaponAttribute,effectiveWeaponRanges} from './weapon-mechanics.mjs';
import {resolveWeaponExpertise} from './expertise.mjs';
import {hasLearnedTraining} from './training-catalog-rules.mjs';
import {actorNumbers} from './actor-numbers.mjs';
import {racialBoostPlan} from './racial-combat.mjs';
import {applicableLeaderAura} from './auras.mjs';
import {lifecycleOf,copyData,canConcentrate,checkConcentration,turnMark,timedBoundary} from './lifecycle.mjs';
import {ammunitionPlan,resolveAmmunitionItem,weaponProficient} from "./inventory.mjs";
import {resolveDamage,resolveHealing,powerCostPlan,temporaryHP,longRestPlan,DAMAGE_TYPES,RuleDecisionRequired,attackResult} from "./engine.mjs";
import {d20Formula} from "./rules.mjs";
import {RULE_DECISIONS} from "./rule-decisions.mjs";
import {combatContext,activationPlan} from "./combat-rules.mjs";
import {conditionSet,conditionModifiers,targetAttackModifiers} from "./conditions.mjs";
import {activityCost,underwaterContext,underwaterBudget} from './mechanics.mjs';
import {activeItemRules} from './item-rules.mjs';
import {automaticSuffocation,automaticRegeneration} from './automation-policy.mjs';
import {attackRollBreakdown,damageRollBreakdown} from './buff-attribution.mjs';

const queues=new WeakMap();
// Serializa comandos por documento neste cliente. Autoridade entre clientes ainda exige prova própria.
export function actorCommand(actor,callback) {
  if(!actor?.isOwner) return Promise.reject(new Error("Sem permissão para alterar este ator."));
  const before=queues.get(actor)??Promise.resolve();
  const next=before.catch(()=>{}).then(callback);
  const tail=next.catch(()=>{});queues.set(actor,tail);
  void tail.finally(()=>{if(queues.get(actor)===tail) queues.delete(actor);});
  return next;
}
export function activityFor(item,variantId=null,swordsman={}) {
  const variant=variantId?item.system.variants?.find(variant=>variant.id===variantId):null;
  if(variantId&&!variant)throw new Error('Atividade alternativa não encontrada.');
  const raw={...(variant?.activity??item.system.activity),blacklegVariant:variant?.id??'primary',rokushikiVariant:variant?.id??'primary'};
  const profile=item.flags?.['oprpg-native']?.swordsmanProfiles?.[variant?.id??'primary']??{};
  const source=swordsman.weaponId?{...raw,swordsmanWeaponId:swordsman.weaponId,...profile.activity}:{...raw,...profile.activity};
  let activity=source?.proficiencyMode==='style'?{...source,proficient:weaponProficient(item.actor,item)}:source;
  const {secondarySaveAttribute,...storedResolution}=variant?.resolution??item.system.resolution??{};
  let resolution={...storedResolution,...bookTechniqueResolution(item,variantId),...profile.resolution};
  if(variantId==='refletir'&&(resolution.martial==='kiri-shigure'||resolution.swordsmanReflect)){
    const reflection=item.actor?.getFlag('oprpg-native','swordsman')?.reflection;
    if(reflection&&!reflection.used){
      if(resolution.swordsmanReflect){
        const [first]=reflection.components??[{type:reflection.type,amount:reflection.damage}];
        activity={...activity,damageFormula:String(first?.amount??0),range:reflection.range??activity.range};
        resolution={...resolution,damageType:first?.type??'slashing',excludeCritical:true};
      }
      if(reflection.deflect){
        activity={...activity,range:reflection.range??'Atacante visível a até 9 metros',area:{shape:'none'}};
        resolution.manualRegion=true;
        resolution.masteryMaximumTargets=1;
        resolution.reflectedAttacker=reflection.sourceUUID;
        resolution.techniqueTarget=true;
      }
    }
  }
  if(item.system.origin==='official'&&item.system.identifier==='trueno-bastardo'){
    if(!variantId)delete resolution.saveDisadvantage;
    if(variantId==='cone')resolution.saveDisadvantage=true;
  }
  const ammo=resolveAmmunitionItem(item.actor,source,item);
  if(item.type==='weapon'&&resolution.kind==='attack'&&ammo?.system.ammunitionDamage){activity={...activity,damageFormula:ammo.system.ammunitionDamage};resolution={...resolution,damageType:ammo.system.ammunitionType};}
  if(item.type==='weapon'&&resolution.kind==='attack'){
    const props=weaponProperties(item);
    const resolvedAttr=blacklegKick(item)&&item.actor?.system?blacklegPrimary(item.actor.system):resolveWeaponAttribute(item,item.actor);
    activity={...activity,attribute:resolvedAttr};
    if(item.actor?.system&&props.unarmed&&(item.system.identifier==='ataque-desarmado'||['1',''].includes(String(activity.damageFormula??'').trim()))){
      activity={...activity,damageFormula:item.actor.system.combat?.unarmedDamage??activity.damageFormula};
    }
  }
  ({activity,resolution}=karateActivity(item,activity,resolution,variant?.id));
  ({activity,resolution}=swordsmanActivity(item,activity,resolution,swordsman));
  const guerrilla=guerrilheiroActivity(item,activity,resolution);({activity,resolution}=guerrilla);
  const cyborg=cyborgActivity(item,activity,resolution);({activity,resolution}=cyborg);
  ({activity,resolution}=rokushikiActivity(item,activity,resolution));
  const leg=blacklegActivity(item,activity,resolution);({activity,resolution}=leg);
  const atirador=atiradorActivity(item,activity,resolution);({activity,resolution}=atirador);
  const aventura=aventureiroActivity(item,activity,resolution);({activity,resolution}=aventura);
  const brutamontes=brutamontesActivity(item,activity,resolution);({activity,resolution}=brutamontes);
  const espadachim=espadachimActivity(item,activity,resolution);({activity,resolution}=espadachim);
  const lutador=lutadorActivity(item,activity,resolution);({activity,resolution}=lutador);
  const ninja=ninjaActivity(item,activity,resolution);({activity,resolution}=ninja);
  const okama=okamaActivity(item,activity,resolution);({activity,resolution}=okama);
  const samurai=samuraiActivity(item,activity,resolution);({activity,resolution}=samurai);
  const npcHaki=npcHakiActivity(item,activity,resolution);({activity,resolution}=npcHaki);
  ({activity,resolution}=masteryActivity(item,activity,resolution));
  if(!resolution.masteryNativeOnly)({activity,resolution}=hakiActivity(masteryCommonSource(item),activity,resolution));
  const fruit=fruitActivity(item,activity,resolution);({activity,resolution}=fruit);
  if(secondarySaveAttribute&&secondarySaveAttribute!=='auto'){
    if(secondarySaveAttribute==='none'){
      resolution.secondarySaveDisabled=true;
      resolution.secondarySaveAttribute=null;
    }else resolution.secondarySaveAttribute=secondarySaveAttribute;
  }
  const basic=basicActivity(item,activity,resolution);({activity,resolution}=basic);
  resolution.effectAttackBonus=resolution.masteryNativeOnly?0:(resolution.effectAttackBonus??0)+effectAttackBonus(item.actor,item);
  const rawExtraDamageComponents=[...basic.components,...(resolution.masteryComponents??[]).map(c=>c.masterySameType?{...c,type:resolution.damageType}:c),...fruit.components,...individualityDamage(item,activity,resolution),...cyborg.components,...guerrilla.components,...leg.components??[],...atirador.components,...aventura.components,...brutamontes.components,...espadachim.components,...lutador.components,...ninja.components,...okama.components,...samurai.components,...npcHaki.components,...configuredDamageComponents(item,variant?.id??'primary'),...(resolution?.swordsmanIttoryuDamage?[{formula:String(resolution.swordsmanIttoryuDamage),type:'slashing',label:'Ittoryu · Foco Único',swordsman:true,excludeFromCritical:true}]:[]),...(resolution?.swordsmanStrongDamage?[{formula:String(resolution.swordsmanStrongDamage),type:'slashing',label:'Empunhadura · Lâmina Forte',swordsman:true,excludeFromCritical:true}]:[]),...(!resolution?.swordsmanIttoryuDamage&&!resolution?.swordsmanStrongDamage&&resolution?.swordsmanFlatDamage?[{formula:String(resolution.swordsmanFlatDamage),type:'slashing',label:'Ittoryu / Lâmina Forte',swordsman:true,excludeFromCritical:true}]:[]),...(item.type==='weapon'&&swordsmanWielded(item.actor).some(entry=>entry.item.id===item.id)&&swordsmanEffect(item.actor,'demon')?[{formula:classParameter(item.actor,'espadachim-careca','aura-demoniaca','damage','1d10'),type:resolution.damageType,label:'Aura Demoníaca · Espadachim',swordsman:true}]:[])];
  const extraDamageComponents=resolution.masteryNativeOnly?rawExtraDamageComponents:applyInternalDestructionToComponents(item.actor,rawExtraDamageComponents);
  if(item.actor&&item.type==='weapon'&&['escopeta','metralhadora'].includes(item.system.identifier)&&hasLearnedTraining(item.actor,'gangster'))activity={...activity,area:{...(activity.area??{}),shape:'cone',distance:item.system.identifier==='escopeta'?4.5:9}};
  const result={activity,resolution,name:variant?`${item.name} — ${variant.name}`:item.name,id:variant?.id??'primary',extraDamageComponents};
  if(item.actor?.system){
    result.attackBreakdown=attackRollBreakdown(item.actor,item,activity,resolution);
    result.damageBreakdown=damageRollBreakdown(item.actor,item,result);
  }
  return result;
}
function vitalityFor(actor) {const virtual=cyborgState(actor).virtual;return {...actor.system.vitality,...(actor.getFlag('oprpg-native','temporarySource')==='rokushiki:tekkai'&&!rokushikiEffect(actor,'tekkai')?{temporary:0}:{}),...(virtual?{value:virtual.value,max:virtual.max,negative:0}:{}),shield:actor.system.haki?.active?.includes('endurecimento-defensivo')?actor.system.haki.shield:0,dead:actor.system.vitalityState?.dead??false};}
function vitalityUpdate(result,actor) {
  const updates={"system.vitality.value":result.value,"system.vitality.temporary":result.temporary,"system.vitality.negative":result.negative};
  if(actor.system.haki?.active?.includes('endurecimento-defensivo')&&Number.isFinite(result.shield))updates["system.haki.shield"]=result.shield;
  if(actor.type!=="ship") updates["system.vitalityState.dead"]=Boolean(result.dead);
  const state=cyborgState(actor);if(state.virtual){state.virtual.value=Math.max(0,result.value);updates['system.vitality.value']=0;updates['system.vitality.negative']=0;updates['system.vitalityState.dead']=false;updates['flags.oprpg-native.cyborg']=state;}
  return updates;
}
export async function damageActor(actor,options) {return actorCommand(actor,()=>damageInside(actor,options));}
export async function damageInside(actor,options) {
    if(!actor.isOwner)throw new Error("Sem permissão.");
    if(masteryEffect(actor,'seja-como-a-agua')&&options.components.some(c=>c.amount>0)){if(options.requestId&&(actor.getFlag('oprpg-native','damageOperations')??[]).includes(options.requestId))return {duplicate:true,total:0,vitality:vitalityFor(actor)};await actor.update({'system.power.value':Math.min(actor.system.power.max,actor.system.power.value+masteryParameter(actor,'seja-como-a-agua','power',2)),...(options.requestId?{'flags.oprpg-native.damageOperations':[...(actor.getFlag('oprpg-native','damageOperations')??[]),options.requestId].slice(-128)}:{})});return {total:0,prevented:true,vitality:vitalityFor(actor)};}
    if(blacklegEffect(actor,'enfer'))return {total:0,prevented:true,vitality:vitalityFor(actor)};
    if(guerrilheiroEffect(actor,'crater')&&options.sourceUUID&&options.sourceUUID!==actor.uuid)return {total:0,prevented:true,vitality:vitalityFor(actor)};
    if(actor.type==="ship") throw new RuleDecisionRequired("Dano de navio exige o pipeline marítimo; não aplicar regras de PV negativos de personagem.");
    if(options.requestId&&(actor.getFlag('oprpg-native','damageOperations')??[]).includes(options.requestId))return {duplicate:true,total:0,vitality:vitalityFor(actor)};
    if(fruitIntangible(actor,options)){if(options.requestId)await actor.update({'flags.oprpg-native.damageOperations':[...(actor.getFlag('oprpg-native','damageOperations')??[]),options.requestId].slice(-128)});return {total:0,prevented:true,vitality:vitalityFor(actor)};}
    const hakiBarrier=hakiEffect(actor,'barrier');if(hakiBarrier&&options.components.some(component=>component.amount>0)){await hakiBarrier.delete();if(options.requestId)await actor.update({'flags.oprpg-native.damageOperations':[...(actor.getFlag('oprpg-native','damageOperations')??[]),options.requestId].slice(-128)});return {total:0,prevented:true,vitality:vitalityFor(actor)};}
    const supreme=hakiEffect(actor,'defesa-suprema');if(supreme){options={...options,ignoreResistanceImmunity:false,ignoreResistanceTypes:[],ignoreImmunityTypes:[],components:options.components.map(component=>({...component,ignoreResistance:false,ignoreImmunity:false,ignoreNonHakiResistance:false,immunityHalf:false,ignoreShieldResistance:false}))};if(supreme.flags['oprpg-native'].haki.once)await supreme.delete();}
    const negation=masteryEffect(actor,'negate-damage');
    if(negation&&!options.ignoreReductions&&!options.bypassMitigation&&options.components.some(component=>component.amount>0)){if(options.requestId)await actor.update({'flags.oprpg-native.damageOperations':[...(actor.getFlag('oprpg-native','damageOperations')??[]),options.requestId].slice(-128)});await negation.delete();return {total:0,prevented:true,vitality:vitalityFor(actor)};}
    const fruitHalf=hakiEffect(actor,'fruit-half');if(fruitHalf&&options.fruitTechnique){options={...options,components:options.components.map(component=>({...component,amount:Math.floor(component.amount/2)}))};await fruitHalf.delete();}
    const wireFuFalling=masteryTrait(actor,'wire-fu')&&actor.system.vitality.value>actor.system.vitality.max/2&&!['restrained','grappled','stunned','paralyzed','unconscious','petrified'].some(s=>actor.statuses?.has(s))&&masteryParameter(actor,'wire-fu','fallingImmunity',1)>0;
    if(options.falling&&(brutamontesLevel(actor.system)>=19||masteryParameter(actor,'all-might','fallingImmunity')||wireFuFalling))return {total:0,prevented:true,vitality:vitalityFor(actor)};
    options={...options,flatReduction:(options.flatReduction??0)+masteryParameter(actor,'all-might','reduction')+(options.falling&&atiradorLevel(actor.system)>=4?5*atiradorLevel(actor.system):0)};
    const swordState=swordsmanState(actor),swordContext=combatContext(game.combat,actor),swordRound=swordContext?`${swordContext.encounter}:${swordContext.round}`:null;
    if(options.attack&&options.frontalAttack&&swordsmanLearned(actor,'honra-de-um-espadachim')&&swordRound&&swordState.frontRound!==swordRound&&!options.ignoreReductions&&!options.bypassMitigation){options={...options,flatReduction:(options.flatReduction??0)+classParameter(actor,'espadachim-careca','honra-de-um-espadachim','reduction',10)};swordState.frontRound=swordRound;}
    const robotState=cyborgState(actor);if(cyborgLevel(actor.system)>=15&&robotState.protocols?.includes('defensive'))options={...options,flatReduction:(options.flatReduction??0)+classParameter(actor,'ciborgue','protocolo-de-combate-avancado','reduction',cyborgLevel(actor.system))};
    const mitigation=expandedMasteryMitigation(actor,options,{...actor.system.damageMitigation});
    if(masteryTrait(actor,'jigoku-dohyo')&&options.sourceUUID&&!options.ignoreReductions&&!options.bypassMitigation){const source=await fromUuid(options.sourceUUID),distance=masteryDistance(source,actor);if(distance!==null&&distance>masteryParameter(actor,'jigoku-dohyo','range',3)){const eligible=options.components.find(c=>c.amount>0&&c.type!=='true'&&!c.masteryUnreduced&&(!(mitigation.immunities??[]).includes(c.type)||c.ignoreImmunity||c.immunityHalf));options={...options,flatReduction:(options.flatReduction??0)+masteryParameter(actor,'jigoku-dohyo','reduction',15),components:options.components.map(c=>c===eligible?{...c,minimumDamage:masteryParameter(actor,'jigoku-dohyo','minimum',1)}:c)};}}if(blacklegEffect(actor,'diable'))mitigation.resistances=[...new Set([...(mitigation.resistances??[]),'fire'])];if(underwaterContext(actor.system).submerged)mitigation.resistances=[...new Set([...(mitigation.resistances??[]),'fire'])];
    if(karateTrait(actor,'shield'))mitigation.resistances=[...new Set([...(mitigation.resistances??[]),'bludgeoning','slashing','piercing'])];
    const ruleResistances=activeItemRules(actor.system,[...(actor.items??[])]).filter(r=>r.kind==='resistance'&&r.key).map(r=>r.key);
    if(ruleResistances.length)mitigation.resistances=[...new Set([...(mitigation.resistances??[]),...ruleResistances])];
    if(options.area&&karateEffect(actor,'dai-uzu'))mitigation.vulnerabilities=[...new Set([...(mitigation.vulnerabilities??[]),...options.components.map(component=>component.type)])];
    if(!options.ignoreReductions&&!options.bypassMitigation){
      const eligible=options.components.reduce((sum,c)=>sum+(c.masteryUnreduced||c.type==='true'?0:Math.max(0,c.amount-(c.reduction??0)-(c.minimumDamage??0))),0);
      let remaining=eligible;
      for(const handler of handlers)if(remaining>0)remaining=await handler.damage(actor,remaining,options);
      options.flatReduction=(options.flatReduction??0)+eligible-remaining;
    }
    if((karateEffect(actor,'giganteum')||options.flatReduction)&&!options.ignoreReductions&&!options.bypassMitigation){let remaining=(karateEffect(actor,'giganteum')?classParameter(actor,'carateca-homem-peixe','gyojin-karate-giganteum','reduction',5):0)+(options.flatReduction??0);options={...options,components:options.components.map(component=>{const reduction=component.masteryUnreduced||component.type==='true'?0:Math.min(remaining,Math.max(0,component.amount-(component.reduction??0)-(component.minimumDamage??0)));remaining-=reduction;return {...component,reduction:(component.reduction??0)+reduction};})};}
    fruitMitigation(actor,options,mitigation);
    if(actor.system.haki?.shield>0)mitigation.shieldResistances=hakiShieldTypes(actor);
    if(options.blacklegHell&&!(mitigation.resistances??[]).includes('fire')&&!(mitigation.immunities??[]).includes('fire'))mitigation.vulnerabilities=[...new Set([...(mitigation.vulnerabilities??[]),'fire'])];
    options={...options,components:options.components.map(component=>component.blacklegHell&&component.type==='fire'&&!(mitigation.resistances??[]).includes('fire')&&!(mitigation.immunities??[]).includes('fire')?{...component,forceVulnerability:true}:component)};
    if(options.ignoreImmunityTypes)mitigation.immunities=(mitigation.immunities??[]).filter(type=>!options.ignoreImmunityTypes.includes(type));
    if(options.ignoreResistanceTypes)mitigation.resistances=(mitigation.resistances??[]).filter(type=>!options.ignoreResistanceTypes.includes(type));
    const fruitReduction=fruitEffect(actor,'reduction')??fruitEffect(actor,'guard');
    if(fruitReduction&&options.components.some(c=>c.amount>0&&!c.fruitExtreme)&&!options.ignoreReductions&&!options.bypassMitigation){const meta=fruitReduction.flags['oprpg-native'].fruit;const amount=meta.formula?(await new Roll(meta.formula).evaluate()).total:meta.amount;let left=amount;options={...options,components:options.components.map(c=>{if(c.fruitExtreme||c.masteryUnreduced)return c;const take=Math.min(left,c.amount);left-=take;return {...c,reduction:(c.reduction??0)+take};})};if(meta.once)await fruitReduction.delete();}
    const potential=guerrilheiroEffect(actor,'potential-damage'),types=[...new Set(options.components.filter(component=>component.amount>0).map(component=>component.type))];
    if(potential&&types.length>=1&&resolveDamage(vitalityFor(actor),{...options,...mitigation}).total>0){
      let chosenType=types.length===1?types[0]:(types.includes(options.potentialDamageType)?options.potentialDamageType:null);
      if(!chosenType&&types.length>1&&!options.suppressPotentialPrompt&&globalThis.foundry?.applications?.api?.DialogV2?.prompt){
        chosenType=await foundry.applications.api.DialogV2.prompt({
          classes:['oprpg-native','op-dialog','op-flow'],
          position:{width:420},
          window:{title:'Potencializador · Tipo de dano'},
          content:`<fieldset class="op-choice"><legend>Escolha o tipo do dano adicional (1d8)</legend>${types.map((t,i)=>`<label class="op-radio"><input type="radio" name="potentialType" value="${t}" ${i===0?'checked':''}> <span>${DAMAGE_TYPES[t]??t}</span></label>`).join('')}</fieldset>`,
          ok:{label:'Aplicar +1d8',callback:(_e,_b,app)=>app.element.querySelector('[name="potentialType"]:checked')?.value??types[0]}
        }).catch(()=>null);
      }
      if(!chosenType&&types.length>1)chosenType=types[0];
      if(chosenType){const extra=await new Roll('1d8').evaluate();options={...options,components:[...options.components,{type:chosenType,amount:extra.total}]};try{await extra.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`Potencializador · +1d8 ${DAMAGE_TYPES[chosenType]??chosenType}`});}catch{}}
    }
    options={...options,components:options.components.map(c=>({...c,...(c.ignoreNonHakiResistance?{ignoreResistance:true}:{}),...(options.cyborgPistol&&!options.cyborgHaki&&cyborgModification(actor,'dureza-reforcada')&&c.type==='bludgeoning'?{amount:0}:{})}))};
    const tekkai=actor.getFlag('oprpg-native','temporarySource')==='rokushiki:tekkai'&&rokushikiEffect(actor,'tekkai');
    const form=masteryEffect(actor,'kiryu-kirikugi');if(form){const raw=resolveDamage({...vitalityFor(actor),shield:0,temporary:0},{...options,...mitigation,overlapOrder:options.overlapOrder??RULE_DECISIONS.damageOverlapOrder,deathPolicy:actor.system.vitalityState.deathPolicy}),meta=form.flags['oprpg-native'].mastery,taken=Math.min(meta.remaining,raw.total);if(raw.total>=meta.remaining)await form.delete();else await form.update({'flags.oprpg-native.mastery.remaining':meta.remaining-raw.total});if(options.requestId)await actor.update({'flags.oprpg-native.damageOperations':[...(actor.getFlag('oprpg-native','damageOperations')??[]),options.requestId].slice(-128)});if(taken>0){await gainMalandragemInside(actor,'damage:'+options.requestId);await checkConcentration(actor,taken);}return {...raw,total:taken,vitality:vitalityFor(actor),formAbsorbed:taken};}
    let atiradorRompanteState=null;
    if(options.attack&&options.sourceUUID!==actor.uuid&&atiradorLevel(actor.system)>=2&&!options.ignoreReductions&&!options.bypassMitigation&&!actor.statuses?.has?.('blinded')&&!actor.statuses?.has?.('unconscious')){
      const rompanteCtx=combatContext(globalThis.game?.combat,actor),rKey=rompanteCtx?`${rompanteCtx.encounter}:${rompanteCtx.round}`:null;
      const st=atiradorState(actor);
      if(options.rompanteDefensivo||(rKey&&st.rompanteRound!==rKey)){
        options={...options,components:options.components.map(c=>({...c,amount:Math.floor(c.amount/2)}))};
        if(rKey){st.rompanteRound=rKey;atiradorRompanteState=st;}
      }
    }
    const samurai=samuraiState(actor),armorMax=samuraiArmorMax(samuraiLevel(actor.system));
    const samuraiArmor=samurai.armorMode==='reserve'?Math.min(armorMax,samurai.armorHP??armorMax):0;
    const makeup=okamaLevel(actor.system)>=15?actor.system.resources?.find(r=>r.id===OKAMA_RESOURCES.makeup)?.value??0:0;
    const forgedBody=lutadorLevel(actor.system)>=15;
    const forgedTrue=forgedBody&&actor.system.vitality.value>actor.system.vitality.max/2&&mitigation.resistances?.includes('bludgeoning');
    if(forgedTrue)mitigation.resistances=[...mitigation.resistances,'true'];
    const result=resolveDamage(vitalityFor(actor),{...options,samuraiArmor,makeup,forgedBody,resistTrue:brutamontesLevel(actor.system)>=19||forgedTrue,...(tekkai?{temporaryTypes:['bludgeoning','slashing','piercing']}:{}),overlapOrder:options.overlapOrder??RULE_DECISIONS.damageOverlapOrder,...mitigation,deathPolicy:actor.system.vitalityState.deathPolicy});
    const nakamaActive=Boolean(masteryEffect(actor,'nakama'));
    if((swordsmanEffect(actor,'kiai')||nakamaActive)&&actor.system.vitality.value>0&&result.vitality.value<1){const minHP=nakamaActive&&!swordsmanEffect(actor,'kiai')?Math.max(1,masteryParameter(actor,'nakama','minimumHP',1)):1;Object.assign(result.vitality,{value:minHP,negative:0,dead:false});}
    if(cyborgState(actor).virtual||actor.getFlag('oprpg-native','cyborgProtoOwner'))Object.assign(result.vitality,{dead:false,negative:0});
    const damageUpdates=vitalityUpdate(result.vitality,actor);if(result.shieldAbsorbed>0&&!combatContext(game.combat,actor))damageUpdates['system.haki.shieldReadyAt']=game.time.worldTime+hakiParameter(actor,'endurecimento-defensivo','renewal',600);if(options.requestId)damageUpdates['flags.oprpg-native.damageOperations']=[...(actor.getFlag('oprpg-native','damageOperations')??[]),options.requestId].slice(-128);
    if(options.acceptedMiss&&result.total>0&&swordsmanLearned(actor,'honra-de-um-espadachim')){damageUpdates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+Math.min(swordsmanLevel(actor.system),3*Math.floor(result.total/10)));if(swordRound&&swordState.honorReactionRound!==swordRound){swordState.honorReactionRound=swordRound;swordState.honorReaction={used:false,boundary:timedBoundary(game.combat,actor,{point:'end'})};}}
    if(result.armorAbsorbed)damageUpdates['flags.oprpg-native.samurai.armorHP']=samuraiArmor-result.armorAbsorbed;
    if(result.makeupAbsorbed)damageUpdates['system.resources']=actor.toObject().system.resources.map(r=>r.id===OKAMA_RESOURCES.makeup?{...r,value:makeup-result.makeupAbsorbed}:r);
    if(swordsmanLevel(actor.system))damageUpdates['flags.oprpg-native.swordsman']=swordState;
    if(atiradorRompanteState)damageUpdates['flags.oprpg-native.atirador']=atiradorRompanteState;
    const previousHP=actor.system.vitality.value;
    await actor.update(damageUpdates,{cyborgHealth:true});
    if(previousHP>actor.system.vitality.value)await special.lostHP(actor,previousHP-actor.system.vitality.value);
    if(cyborgState(actor).virtual?.value===0){const {endVirtualInside}=await import('./cyborg-services.mjs');await endVirtualInside(actor);}
    if(result.trace?.some((component,index)=>component.type==='fire'&&component.final>0&&(options.blacklegHell||options.blacklegBurn||options.components[index]?.blacklegHell)))await actor.toggleStatusEffect('burned',{active:true});
    if(result.total>0){await gainMalandragemInside(actor,'damage:'+options.requestId);const wake=actor.effects.filter(effect=>(effect.flags?.['oprpg-native']?.mastery?.wakeOnDamage||effect.flags?.['oprpg-native']?.haki?.wakeOnDamage));if(wake.length)await actor.deleteEmbeddedDocuments('ActiveEffect',wake.map(effect=>effect.id));await rokushikiDamageInside(actor,result.total);await checkConcentration(actor,result.total);
      const geppo=blacklegEffect(actor,'geppo')??guerrilheiroEffect(actor,'geppo');if(geppo){const dc=17-actor.system.attributes.constitution.modifier,roll=await new Roll('1d20 + '+actorNumbers(actor.system,actor.type).attributes.constitution.saveTotal).evaluate();if(roll.total<dc){await actor.deleteEmbeddedDocuments('ActiveEffect',[geppo.id]);ui.notifications.warn(actor.name+': Geppo interrompido. O Narrador deve posicionar a queda e aplicar seu dano.');}try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:'Geppo · manter voo · CD '+dc});}catch{}}
      if(automaticSuffocation()&&underwaterContext(actor.system).submerged&&!actor.system.environment.breathesUnderwater){
        const dc=Math.max(10,Math.floor(result.total/2)),numbers=actorNumbers(actor.system,actor.type);
        const roll=await new Roll(`1d20 + ${numbers.attributes.constitution.saveTotal}`).evaluate();
        if(roll.total<dc){await actor.toggleStatusEffect('suffocated',{active:true});const state=lifecycleOf(actor);delete state.breathUntil;await actor.update({'flags.oprpg-native.lifecycle':state});}
        try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`Manter respiração · CD ${dc}`});}catch{}
      }
      if(automaticRegeneration()&&result.total>=10&&actor.system.vitality.value>0&&!actor.system.vitalityState?.dead&&!actor.statuses?.has('unconscious')&&!actor.statuses?.has('suffocated')&&actor.items.some(item=>item.system.identifier==='guerreiro-nato'&&item.system.training?.state==='learned')){
        const regeneration=await new Roll(`1d6 + ${actor.system.attributes.constitution.modifier}`).evaluate();const healing=resolveHealing(vitalityFor(actor),Math.max(0,regeneration.total));await actor.update(vitalityUpdate(healing.vitality,actor));
      }
    }return result;
}
export async function healActor(actor,amount) {
  return actorCommand(actor,()=>healInside(actor,amount));
}
// Caller must already hold the actor queue, as with damageInside.
export async function healInside(actor,amount) {
    if(techniqueRules(actor).some(r=>r.noHealing))throw new Error('Uma técnica impede a recuperação de PV.');
    if(!actor.isOwner)throw new Error('Sem permissão.');
    if(actor.type==="ship") throw new RuleDecisionRequired("Reparo de navio é uma operação própria.");
    if(actor.statuses?.has('suffocated'))throw new Error('Não é possível recuperar PV enquanto estiver sufocado.');
    if(cyborgState(actor).virtual?.mode==='virtual'){const state=cyborgState(actor);if(!Number.isFinite(amount)||amount<0)throw new Error('Cura inválida.');state.virtual.healing=(state.virtual.healing??0)+amount;await actor.update({'flags.oprpg-native.cyborg':state});return {deferred:true,amount};}
    const wounds=actor.effects.filter(effect=>!effect.disabled&&effect.flags?.['oprpg-native']?.haki?.kind==='royal-wound').reduce((sum,effect)=>sum+effect.flags['oprpg-native'].haki.lost,0);
    amount=Math.min(amount,Math.max(0,actor.system.vitality.max-wounds-actor.system.vitality.value));
    const result=resolveHealing(vitalityFor(actor),amount);
    await actor.update(vitalityUpdate(result.vitality,actor),{cyborgHealth:true});return result;
}
export async function grantTemporary(actor,amount,choice) {
  return actorCommand(actor,()=>actor.update({"system.vitality.temporary":temporaryHP(actor.system.vitality.temporary,amount,choice),...(choice!=="keep"?{"flags.oprpg-native.temporarySource":null}:{})}));
}
export async function spendHitDie(actor,faces=null,{sheetToken=null}={}) {
  return actorCommand(actor,async()=>{
    const authorized=consumeSheetRollToken(sheetToken);
    if(actor.statuses?.has('suffocated'))throw new Error('Não é possível recuperar PV enquanto estiver sufocado.');
    if(!actor.system.rest.shortEligible) throw new Error("Conclua um descanso curto de pelo menos 30 minutos antes de gastar Dados de Vida.");
    if(actor.system.hitDice.available<1) throw new Error("Sem Dados de Vida disponíveis.");
    const pools=actor.system.hitDice.pools??[];const pool=pools.length?pools.find(pool=>pool.faces===(faces??actor.system.hitDice.faces)):null;
    if(pools.length&&(!pool||pool.available<1))throw new Error("Sem Dados de Vida deste tipo.");
    const die=pool?.faces??actor.system.hitDice.faces;
    const state=individualityState(actor),free=hasIndividuality(actor,'corpo-vigoroso')&&!state.vigorSpent;
    const roll=await new Roll(`${free?2:1}d${die} + ${Math.max(0,actor.system.attributes.constitution.modifier)}`).evaluate(professionBenefit(actor,'chef-meal')?{maximize:true}:{});
    const healed=resolveHealing(vitalityFor(actor),roll.total);
    const updates={...vitalityUpdate(healed.vitality,actor),...(free?{'flags.oprpg-native.individualities':{...state,vigorSpent:true}}:{})};
    if(pool)updates["system.training.spentHitDice"]={...actor.toObject().system.training.spentHitDice,[die]:(actor.system.training.spentHitDice[die]??0)+1};else updates["system.hitDice.available"]=actor.system.hitDice.available-1;
    recoverChefHitDice(actor,updates);
    await actor.update(updates);
    if(authorized)await sendAuthorizedRollMessage(roll,{speaker:ChatMessage.getSpeaker({actor}),flavor:"Dado de Vida — recuperação de descanso curto",flags:{'oprpg-native':{rollCard:{category:'healing',title:'Dado de Vida · Descanso Curto',actorName:actor.name,actorImg:actor.img,sources:[{value:`1d${die}`,source:'Dado de Vida'},{value:`+${Math.max(0,actor.system.attributes.constitution.modifier)}`,source:'Constituição'}]}}}} ,{rollMode:game.settings.get("core","rollMode")});
    else await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:"Dado de Vida — recuperação de descanso curto"},{rollMode:game.settings.get("core","rollMode")});
    return healed;
  });
}
export async function startLongRest(actor,kind="long") {
  if(!["short","long","meditation"].includes(kind))throw new Error("Descanso inválido.");
  if(kind==='long'&&actor.system.identity?.species?.rareVariation==='filho-da-noite')throw new Error('Filho da Noite utiliza meditação de seis horas.');
  if(kind==='meditation'&&actor.system.identity?.species?.rareVariation!=='filho-da-noite')throw new Error('Meditação reservada a Filho da Noite.');
  return actorCommand(actor,()=>actor.update({"system.rest.startedAt":game.time.worldTime,"system.rest.startHP":actor.system.vitality.value,"system.rest.startExhaustion":actor.system.exhaustion,"system.rest.kind":kind,"system.rest.shortEligible":false}));
}
function recoverRestDice(actor,updates,recoverDice,maximum){
  if(actor.system.hitDice.pools?.length) {
      const pools=actor.system.hitDice.pools;const limit=Math.min(pools.reduce((sum,p)=>sum+p.max-p.available,0),maximum);
      const selected=recoverDice??(pools.length===1?{[pools[0].faces]:limit}:null);
      if(!selected)throw new Error("Escolha os tipos de Dados de Vida a recuperar.");
      const spent={...actor.toObject().system.training.spentHitDice};let total=0;
      for(const [faces,amount] of Object.entries(selected)){const pool=pools.find(p=>p.faces===Number(faces));if(!pool||!Number.isInteger(amount)||amount<0||amount>pool.max-pool.available)throw new Error("Recuperação de Dados de Vida inválida.");total+=amount;spent[faces]=Math.max(0,(spent[faces]??0)-amount);}
      if(total!==limit)throw new Error(`Escolha ${limit} Dado(s) de Vida para recuperar.`);
      delete updates["system.hitDice.available"];updates["system.training.spentHitDice"]=spent;
    }
}
export async function finishMeditation(actor,{benefit,recoverDice=null,narratorConfirmed=false}={}){
 return actorCommand(actor,async()=>{
  if(narratorConfirmed&&!game.user.isGM)throw new Error('Somente o Narrador confirma a duração.');
  if(actor.system.rest.kind!=='meditation')throw new Error('Registre o início da meditação.');
  if(benefit==='vitality'&&actor.statuses?.has('suffocated'))throw new Error('Não é possível recuperar PV enquanto sufocado.');
  const updates=meditationPlan(actor.system,{startedAt:actor.system.rest.startedAt,completedAt:game.time.worldTime,benefit,durationConfirmed:narratorConfirmed});
  if(benefit==='vitality')recoverRestDice(actor,updates,recoverDice,Math.floor(actor.system.hitDice.max/2));
  if(benefit==='exhaustion'&&swordsmanLevel(actor.system))updates['flags.oprpg-native.swordsman']={...swordsmanState(actor),dragonUses:0,preparedTechniques:[],preparedRest:null,meditationRecoveryAt:game.time.worldTime};
  if(benefit==='exhaustion')updates['system.resources']=await recoverRestResources(actor,['long','shortOrLong']);
  await actor.update(updates);if(benefit==='exhaustion'){await clearExpandedMasteryRestInside(actor);await hakiRestInside(actor,'long');}return updates;
 });
}
export async function finishShortRest(actor,{narratorConfirmed=false}={}) {
  return actorCommand(actor,async()=>{
    if(narratorConfirmed&&!game.user.isGM)throw new Error('Somente o Narrador confirma um descanso sem avançar o relógio.');
    const profile=individualityRestProfile(actor);
    if(actor.system.rest.kind!=="short"||actor.system.rest.startedAt===null||(!narratorConfirmed&&game.time.worldTime-actor.system.rest.startedAt<60*(profile.shortExtra+Math.min(30,...activeItemRules(actor.system,[...(actor.items??[])]).filter(rule=>rule.kind==='shortRestMinutes'&&rule.value>0).map(rule=>rule.value)))))throw new Error("Descanso curto não concluído (30 minutos, salvo benefício). Avance o tempo ou solicite confirmação do Narrador.");
    const chase=actor.getFlag('oprpg-native','chase'),state=individualityState(actor),vigor={};
    state.vigorSpent=false;
    if(!profile.shortBlocked&&hasIndividuality(actor,'corpo-vigoroso')&&actor.system.hitDice.available===0){
      const pools=actor.system.hitDice.pools??[],pool=pools.find(pool=>pool.faces===actor.system.hitDice.faces&&pool.max>0)??pools.find(pool=>pool.max>0);
      if(pool)vigor['system.training.spentHitDice']={...actor.toObject().system.training.spentHitDice,[pool.faces]:Math.max(0,(actor.system.training.spentHitDice[pool.faces]??0)-1)};else vigor['system.hitDice.available']=Math.min(actor.system.hitDice.max,1);
      state.vigorSpent=true;
    }
    if(profile.shortBlocked){await actor.update({'system.rest.startedAt':null,'system.rest.shortEligible':false});return;}
    const profession=professionState(actor),paramedic=profession.paramedic;delete profession.paramedic;profession.chefDiceRecovered=false;
    await actor.update({...vigor,'flags.oprpg-native.professions':profession,'flags.oprpg-native.individualities':state,"system.rest.startedAt":null,"system.rest.shortEligible":true,...(chase?{"system.exhaustion":Math.max(0,actor.system.exhaustion-(chase.extraExhaustion??0)),"flags.oprpg-native.chase":null}:{}),"system.resources":await recoverRestResources(actor,['short','shortOrLong'])});
    await clearExpandedMasteryRestInside(actor);
    await hakiRestInside(actor,'short');
    if(paramedic)await actor.toggleStatusEffect('unconscious',{active:false});
  });
}
export async function finishLongRest(actor,recoverDice=null,{narratorConfirmed=false,fullRecovery=false}={}) {
  return actorCommand(actor,async()=>{
    if(narratorConfirmed&&!game.user.isGM)throw new Error('Somente o Narrador confirma um descanso sem avançar o relógio.');
    if(actor.system.rest.startedAt===null) throw new Error("Registre o início do descanso primeiro.");
    if(actor.system.rest.kind&&actor.system.rest.kind!=="long")throw new Error("O descanso registrado é curto.");
    const profile=individualityRestProfile(actor),extra=hasIndividuality(actor,'recuperacao-espantosa')&&fullRecovery;
    const state=individualityState(actor),clearAddiction=Boolean(state.addiction?.satisfied);if(clearAddiction)delete state.addiction;delete state.lazy;delete state.woundUses;
    for(const row of Object.values(state.reserves??{}))if(['long','shortOrLong'].includes(row.recovery))row.value=row.max;
    const restSystem=clearAddiction?{...actor.system,power:{...actor.system.power,max:actor.system.power.max+profile.powerPenalty}}:actor.system;
    const updates=longRestPlan(restSystem,{startedAt:actor.system.rest.startedAt,completedAt:game.time.worldTime,startHP:actor.system.rest.startHP,minimumHours:((extra?8:profile.longHours)+profile.longExtra)*(hakiState(actor).royalExhaustionRemaining&&hakiRank(actor,'vontade-do-rei')<2?2:1),exhaustionReduction:hakiState(actor).royalExhaustionRemaining?1:1+(rokushikiLearned(actor,'folego-treinado')||extra?1:0)+(aventureiroLevel(actor.system)>=2?1:0)+(actor.getFlag('oprpg-native','chase')?.extraExhaustion??0)+professionBenefitParameter(actor,'chef-meal','exhaustion',0),durationConfirmed:narratorConfirmed,intervalConfirmed:narratorConfirmed});
    recoverRestDice(actor,updates,recoverDice,Math.max(1,Math.floor(actor.system.hitDice.max/2)));
    if(swordsmanLevel(actor.system))updates['flags.oprpg-native.swordsman']={...swordsmanState(actor),dragonUses:0,preparedTechniques:[],preparedRest:null,meditationRecoveryAt:null};
    updates["system.rest.startedAt"]=null;
    updates['flags.oprpg-native.individualities']=state;
    const chase=actor.getFlag('oprpg-native','chase');
    if(chase)updates['flags.oprpg-native.chase']=null;
    updates["system.resources"]=await recoverRestResources(actor,['long','shortOrLong']);
    if(actor.getFlag('oprpg-native','basicAidTemporary')){updates['system.vitality.temporary']=0;updates['flags.oprpg-native.temporarySource']=null;updates['flags.oprpg-native.basicAidTemporary']=null;}
    updates['flags.oprpg-native.basicAidTreated']=false;
    const expired=actor.effects.filter(e=>e.flags?.['oprpg-native']?.techniqueRule?.longRest);
    const penalty=techniqueRules(actor).reduce((sum,r)=>sum+(r.restExhaustion??0),0);
    if(penalty)updates['system.exhaustion']=Math.min(6,(updates['system.exhaustion']??actor.system.exhaustion)+penalty);
    await actor.update(updates);
    if(expired.length)await actor.deleteEmbeddedDocuments('ActiveEffect',expired.map(e=>e.id));
    const personality=actor.effects.filter(effect=>effect.flags?.['oprpg-native']?.individuality?.kind==='personality');if(personality.length)await actor.deleteEmbeddedDocuments('ActiveEffect',personality.map(effect=>effect.id));
    await clearRokushikiRestInside(actor);
    await clearProfessionRestInside(actor);
    await clearExpandedMasteryRestInside(actor);
    await (await import('./fruit-runtime.mjs')).clearFruitRestInside(actor);
    await hakiRestInside(actor,'long');
    return updates;
  });
}
export function damageRollPlan(item,selected,{critical=false,snapshot=false}={}) {
  const actor=item.actor,data=selected.rollData??actor.getRollData(),{activity,resolution}=selected;
  if(selected.prepared)throw new Error('Libere a técnica preparada antes de rolar dano.');
  if(!activity?.damageFormula.trim())throw new Error(resolution.kind==='healing'?"Registre uma fórmula de cura no item.":"Registre uma fórmula de dano no item.");
  if(resolution.hakiRoyal)critical=true;
  if(resolution.kind==='healing'||hasIndividuality(actor,'mediocre')||selected.karate?.wave||resolution.excludeCritical||resolution.blacklegSpectre)critical=false;
  const damageOnly=selected.damageOnly;
  const targetCount=selected.basicTargetCount??new Set([...(globalThis.game?.user?.targets??[])].map(t=>t.actor?.uuid).filter(Boolean)).size;
  const modifier=resolution.basicPeritoModifier!==undefined?(targetCount>1?Math.floor(resolution.basicPeritoModifier/2):resolution.basicPeritoModifier):selected.damageModifier??resolution.basicDamageModifier??(!damageOnly&&resolution.addAttributeToDamage?data.attributes[activity.attribute].modifier:0);
  const formula=activity.damageFormula;
  validateDamageFormula(formula,data);
  const rawExtraComponents=(resolution.fruitBaseOnly||resolution.kind==='healing'?[]:[...(selected.extraDamageComponents??[]),...(snapshot?[]:[...effectDamageComponents(actor,item),...hakiDamageComponents(masteryCommonSource(item),activity,resolution)])]).filter(component=>!damageOnly||!component.swordsman).map(component=>({...component,...validateDamageComponent(component,data)}));
  const extraComponents=resolution.masteryNativeOnly?rawExtraComponents:applyInternalDestructionToComponents(actor,rawExtraComponents);
  let roll=new Roll(resolution.kind==='healing'&&resolution.healingType!=='temporary'?professionHealingFormula(item,`${formula} + ${modifier}`):`${formula} + ${modifier}`,data);
  if((resolution.rokushikiDoubleDice||resolution.atiradorBulletCount)&&!critical)roll=roll.alter(2,0,{multiplyNumeric:false});
  if(critical){
    roll=roll.alter(resolution.guerrilheiroTripleCritical||resolution.aventureiroTripleCritical?3:2,0,{multiplyNumeric:false});
    const faces=roll.dice?.[0]?.faces;
    if(resolution.styleCriticalDice&&faces)roll=new Roll(roll.formula+' + '+resolution.styleCriticalDice+'d'+faces,data);
    if(resolution.styleCriticalBonus)roll=new Roll(roll.formula+' + '+resolution.styleCriticalBonus,data);
  }
  if(resolution.swordsmanObjectDice)roll=roll.alter(2,0,{multiplyNumeric:false});
  const extras=[];
  for(const component of extraComponents){let extra=new Roll(component.formula,data);if(critical&&!component.excludeFromCritical||resolution.rokushikiDoubleDice&&!critical)extra=extra.alter(2,0,{multiplyNumeric:false});if(resolution.swordsmanObjectDice)extra=extra.alter(2,0,{multiplyNumeric:false});extras.push({...component,roll:extra});}
  return {roll,extras,critical};
}
export async function rollDamage(item,{critical=false,variantId=null,operation=null,createMessage=true,sheetToken=null}={}) {
  const actor=item.actor;
  if(!actor?.isOwner)throw new Error("Abra um item de um ator sob seu controle.");
  if(operation&&(operation.itemUUID!==item.uuid||operation.activityId!==(variantId??'primary')))throw new Error('O cartão pertence a outra atividade.');
  const previous=actor.getFlag('oprpg-native','lastActivity');
  const selected=operation??(previous?.itemUUID===item.uuid&&previous.activityId===(variantId??'primary')?previous:activityFor(item,variantId));
  const snapshot=Boolean(operation||selected===previous);
  const {activity,resolution,name:storedName}=selected,name=storedName??item.name;
  const authorized=createMessage?consumeSheetRollToken(sheetToken):false;
  const descriptionHTML=authorized?(typeof DOMParser==='undefined'?String(item.system?.description??'').trim():await import('./item-description.mjs').then(m=>m.enrichedItemDescription(item,{secrets:false})).catch(()=>String(item.system?.description??'').trim())):'';
  if(resolution.masteryRollTwice){
   const once={...selected,itemUUID:item.uuid,activityId:variantId??'primary',resolution:{...resolution,masteryRollTwice:false}},first=await rollDamage(item,{critical,variantId,operation:once,createMessage:false}),second=await rollDamage(item,{critical,variantId,operation:once,createMessage:false}),{navigationDialog}=await import('./dialog-ui.mjs'),total=result=>result.components.reduce((sum,c)=>sum+c.total,0),choice=await navigationDialog('Obliteração · escolher dano',[{id:'first',name:'Primeira rolagem · '+total(first)+' de dano'},{id:'second',name:'Segunda rolagem · '+total(second)+' de dano'}],'<p>As duas rolagens incluem os mesmos bônus. Escolha qual resultado aplicar.</p>');
   if(!choice)throw new Error('Nenhuma rolagem escolhida.');const result=choice==='first'?first:second;await rememberSwordDamage(item,result.roll,snapshot?selected:null);if(!createMessage)return result;
   if(!authorized)return result.roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`${name} — Dano`},{rollMode:game.settings.get('core','rollMode')});
   const rollMeta=buildChatRollMeta({actor});const breakdown=selected?.damageBreakdown??(actor?.system?damageRollBreakdown(actor,item,selected):null);const standaloneDamage={name,critical,breakdown,operation:selected,img:item.img,descriptionHTML};const message={speaker:ChatMessage.getSpeaker({actor}),rolls:result.components.map(c=>c.json),content:standaloneDamageCardHTML(name,result.components,{critical,breakdown,operation:selected,img:item.img,actorId:actor.id,actorName:actor.name,actorImg:actor.img,meta:rollMeta,descriptionHTML}),flags:{'oprpg-native':{actorUUID:actor.uuid,itemUUID:item.uuid,meta:rollMeta,damage:result.components,standaloneDamage}}};ChatMessage.applyMode(message);return createAuthorizedChatMessage(message,{actor});
  }
  if(resolution.cyborgMissiles===3||resolution.hanaShuriken){
    const hana=resolution.hanaShuriken,results=[];
    for(let i=0;i<(hana?6:3);i++){
      if(hana&&i>0){
        const roll=await new Roll('1d6').evaluate();
        results.push({roll,components:[{type:'piercing',formula:roll.formula,total:roll.total,json:roll.toJSON()}]});
        continue;
      }
      const missile={...selected,itemUUID:item.uuid,activityId:variantId??'primary',resolution:{...resolution,cyborgMissiles:0,hanaShuriken:false},extraDamageComponents:i===0?selected.extraDamageComponents:[{formula:'2d6',type:'fire',label:'Míssil · Fogo'}]};
      results.push(await rollDamage(item,{critical:false,variantId,operation:missile,createMessage:false}));
    }
    const components=results.flatMap((result,i)=>result.components.map(part=>({...part,label:`${hana?'Shuriken':'Míssil'} ${i+1} · ${part.label??DAMAGE_TYPES[part.type]}`})));
    if(!createMessage)return {roll:results[0].roll,components};
    if(!authorized)return results[0].roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`${name} — Dano`},{rollMode:game.settings.get('core','rollMode')});
    const rollMeta=buildChatRollMeta({actor});const breakdown=selected?.damageBreakdown??(actor?.system?damageRollBreakdown(actor,item,selected):null);const standaloneDamage={name,critical:false,breakdown,operation:selected,img:item.img,descriptionHTML};
    const message={speaker:ChatMessage.getSpeaker({actor}),rolls:components.map(p=>p.json),content:standaloneDamageCardHTML(name,components,{critical:false,breakdown,operation:selected,img:item.img,actorId:actor.id,actorName:actor.name,actorImg:actor.img,meta:rollMeta,descriptionHTML}),flags:{'oprpg-native':{actorUUID:actor.uuid,itemUUID:item.uuid,meta:rollMeta,damage:components,standaloneDamage}}};ChatMessage.applyMode(message);return createAuthorizedChatMessage(message,{actor});
  }
  const plan=damageRollPlan(item,selected,{critical,snapshot});critical=plan.critical;
  let roll=plan.roll;const extraRolls=[];
  for(let {roll:extra,...component}of plan.extras){await extra.evaluate(resolution.swordsmanMaximize||resolution.maximizeDamage||component.haki&&selected.maximizeDamage?{maximize:true}:{});if(component.type===resolution.fruitExtremeType||component.minimumHalf)extra=await swordDamageFloor(extra);extraRolls.push({...component,formula:extra.formula,total:extra.total,json:extra.toJSON()});}
  const expertiseMax=resolution.kind!=='healing'&&!resolution.blacklegSpectre&&actor.getFlag('oprpg-native','expertise')?.kind==='maximize'&&actor.getFlag('oprpg-native','expertise').source===item.uuid;
  const maximize=resolution.maximizeDamage||resolution.swordsmanMaximize||expertiseMax||(!critical&&selected.maximizeDamage)||(!critical&&item.type==='weapon'&&[...(actor.effects??[])].some(e=>!e.disabled&&!e.isSuppressed&&e.flags?.['oprpg-native']?.trainingEffect==='guerreiro-treinado'));
  await roll.evaluate(maximize?{maximize:true}:{});
  if(resolution.tecnicaAs&&!maximize){const alt=await new Roll(roll.formula,roll.data).evaluate();if(alt.total>roll.total)roll=alt;}
  if(resolution.kind==='healing'&&resolution.healingType!=='temporary')roll=await professionHealingFloor(item,roll);
  if(expertiseMax)await actor.update({'flags.oprpg-native.expertise':null});
  if((resolution.swordsmanMinimumHalf||resolution.hakiMinimumHalf||resolution.fruitMinimumHalf||resolution.masteryMinimumHalf)&&!resolution.swordsmanMaximize)roll=await swordDamageFloor(roll);
  let cappedExtra=0;for(const part of extraRolls.filter(part=>part.capAtMainMaximum)){const ceiling=(await plan.roll.clone().evaluate({maximize:true})).total;part.total=Math.max(0,Math.min(part.total,ceiling-roll.total-cappedExtra));cappedExtra+=part.total;part.capped=true;}
  if(resolution.basicMinimumHalf&&resolution.kind!=='healing')roll=await basicDamageFloor(roll,extraRolls);
  if(resolution.atiradorAmmoFloor&&resolution.kind!=='healing'&&item.type==='weapon')roll=await atiradorDamageFloor(roll,resolution.atiradorAmmoFloor);
  if(resolution.kind!=='healing'&&atiradorLevel(actor?.system)>=6){
    const targetUUID=operation?.targetActorUUID??null;
    const emissaryTarget=targetUUID&&typeof fromUuid==='function'?await fromUuid(targetUUID):([...(globalThis.game?.user?.targets??[])][0]?.actor??null);
    if(emissaryTarget?.system?.vitality?.max>0&&(emissaryTarget.system.vitality.value??0)<emissaryTarget.system.vitality.max/2){
      roll=await atiradorDamageFloor(roll,atiradorLevel(actor.system));
    }
  }
  if(resolution.kind!=='healing')await rememberSwordDamage(item,roll,snapshot?selected:null);
  const baseLabel=selected?.damageBreakdown?.entries?.[0]?.shortLabel??(actor?.system?damageRollBreakdown(actor,item,selected).entries?.[0]?.shortLabel:null);
  const components=[{type:resolution.damageType,formula:roll.formula,total:roll.total,json:roll.toJSON(),...(resolution.kind==='healing'?{healingType:resolution.healingType==='temporary'?'temporary':'vitality'}:{}),...(baseLabel?{label:baseLabel}:{})},...extraRolls];
  if(!createMessage)return {roll,components};
  if(!authorized)return roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`${name} — ${resolution.kind==='healing'?(resolution.healingType==='temporary'?'Cura (PVT)':'Cura (PV)'):'Dano'}`},{rollMode:game.settings.get('core','rollMode')});
  const rollMeta=buildChatRollMeta({actor});const breakdown=selected?.damageBreakdown??(actor?.system?damageRollBreakdown(actor,item,selected):null);const standaloneDamage={name,critical,breakdown,operation:selected,img:item.img,descriptionHTML};
  const message={speaker:ChatMessage.getSpeaker({actor}),content:standaloneDamageCardHTML(name,components,{critical,breakdown,operation:selected,img:item.img,actorId:actor.id,actorName:actor.name,actorImg:actor.img,meta:rollMeta,descriptionHTML}),rolls:components.map(part=>part.json),flags:{'oprpg-native':{actorUUID:actor.uuid,itemUUID:item.uuid,meta:rollMeta,damage:components,standaloneDamage}}};
  ChatMessage.applyMode(message);return createAuthorizedChatMessage(message,{actor});
}
export async function useActivity(item,{advantage=false,disadvantage=false,overload=false,consumeUse=true,requestId,variantId=null,targetDistance=null,targetCR=null,targetActorUUID=null,canSeeInvisible=false,prepare=false,trigger='',releasePrepared=false,expertiseAttack=false,attributeOverride=null,twoHands=false,throwing=false,racialBoost='',racialAlternative=false,useBlessing=false,swordsman={},blackleg={},guerrilheiro={},cyborg={},rokushiki={},atirador={},aventureiro={},attackModifier=0,extraDamageFormula='',extraDamageType='slashing',suppressChat=false,sheetToken=null,techniqueOptions={}}={}) {
  if(item.type==='feature'&&item.system.tags?.includes('basic-ability')){const {useBasicAbility}=await import('./basic-services.mjs');return useBasicAbility(item,{sheetToken});}
  if(reviewedBlackleg(item)&&item.type==='feature')throw new Error('Use Chutes e características na ficha para ativar este benefício.');
  if(item.flags?.['oprpg-native']?.swordsmanReviewed&&item.type==='feature')throw new Error('Use Posturas e características para executar esta característica com seus limites.');
  if(reviewedKarate(item)&&item.type==='feature')throw new Error('Use Movimentos e traços para executar esta característica com seus limites e custos.');
  const actor=item.actor;
  if(!actor?.isOwner) throw new Error("Abra um item de um ator sob seu controle.");
  if(actor.type==="ship") throw new RuleDecisionRequired("Atividade de navio precisa de configuração marítima própria.");
  if(!prepare)await ranged.beforeUse(item,techniqueOptions);
  let {activity,resolution,name,id:activityId,extraDamageComponents}=activityFor(item,variantId,swordsman);
  if(!Number.isFinite(attackModifier)||!Number.isInteger(attackModifier)||Math.abs(attackModifier)>1000)throw new Error('Informe um modificador de acerto inteiro entre −1000 e 1000.');
  if(!activity) throw new Error("Sem atividade.");
  if(!requestId) throw new Error("Identificador de operação obrigatório.");
  return actorCommand(actor,async()=>{
    const minimum=bookVariantMinimum(item,variantId);
    if(minimum)throw new Error(`Esta atividade exige nível ${minimum} de personagem.`);
    ({activity,resolution,name,id:activityId,extraDamageComponents}=activityFor(item,variantId,swordsman));
    const lifecycle=lifecycleOf(actor);
    if(reviewedKarate(item)){const required=variantId==='yabusame'?6:item.system.levelRequirement;if(karateLevel(actor.system)<required)throw new Error('Nível de Carateca abaixo do requisito.');}
    if(releasePrepared){
      const held=lifecycle.concentration;if(!held?.prepared||held.itemUUID!==item.uuid||!canConcentrate(actor))throw new Error('Não existe técnica preparada válida.');
      ({activity,resolution,name,activityId}=copyData(held));activity.activation='reaction';
    }
    if(prepare){if(releasePrepared||!['technique','auxiliary'].includes(item.type)||activity.activation!=='powerful')throw new Error('Escolha uma técnica de ação poderosa para preparar.');}
    if((prepare||activity.concentration)&&!canConcentrate(actor))throw new Error('A condição atual impede concentração.');
    const previous=actor.getFlag("oprpg-native","operations")??[];
    if(previous.includes(requestId)) return {duplicate:true};
    const context=combatContext(game.combat,actor);
    if(item.flags?.['oprpg-native']?.masteryAttack==='harite'){
      const harite=masteryState(actor).harite;
      if((harite?.remaining??0)<1)throw new Error('Ative uma sequência de Retsu Harite antes de usar este ataque.');
      if(harite?.ownEpoch&&context&&harite.ownEpoch!==context.ownEpoch)throw new Error('A sequência de Retsu Harite expirou ao fim do turno.');
    }
    if(rokushikiLevel(actor.system)<10&&rokushiki.mastered!==false&&rokushikiFreeCore(actor,item)){
      swordsman={};blackleg={};guerrilheiro={};cyborg={};racialBoost='';useBlessing=false;
    }
    const meleeRound=item.type==='weapon'&&!weaponProperties(item).ranged&&!throwing?basicMeleeRound(actor):null;
    if(meleeRound&&actor.getFlag('oprpg-native','basicMeleeRound')===meleeRound)throw new Error('Mira Treinada permite somente um ataque comum corpo a corpo por rodada.');
    let resources=actor.system.resources.map(resource=>({...resource}));
    if(prepare&&Object.values(swordsman).some(value=>value===true))throw new Error('Aplique as melhorias opcionais ao liberar a técnica preparada.');
    if(item.type==='weapon'&&resolution.kind==='attack'){const setup=weaponAttackSetup(item,actor,{attributeOverride:blacklegKick(item)?blacklegPrimary(actor.system):attributeOverride,twoHands,throwing,targetDistance,additionalReach:blacklegKick(item)&&blacklegLevel(actor.system)>=14&&blackleg.spectre==='reach'?1.5:0,baseFormula:resolution.swordsmanOriginalFormula??activity.damageFormula,overrideFormula:resolution.masteryImpactoPuro??null});const stable=swordsmanStableDamage(item,setup.damageFormula,{throwing});resolution={...resolution,damageType:stable.type??resolution.swordsmanOriginalType??resolution.damageType,swordsmanCriticalFormula:swordsmanCriticalFormula(item,stable.formula)};activity={...activity,attribute:setup.attribute,damageFormula:stable.formula};disadvantage||=setup.disadvantage;}
    else if(item.type==='weapon'&&weaponProperties(item).twoHands&&activity.activation==='action'&&!twoHands&&!masteryTrait(actor,'devorador-de-montanhas'))throw new Error('Confirme a empunhadura com duas mãos.');
    if(item.type==='technique'&&!variantId&&actor.getFlag?.('oprpg-native','tecnicaAsId')===item.id){if(resolution.kind==='attack')advantage=true;resolution={...resolution,tecnicaAs:true};}
    if(!resolution.masteryNativeOnly)({activity,resolution}=hakiActivity(masteryCommonSource(item),activity,resolution));
    const sword=swordActivityPlan(item,activity,resolution,{context,options:{...swordsman,throwing,targetActorUUID},resources,releasePrepared,extraDamageComponents});({activity,resolution,resources}=sword);advantage||=sword.advantage;
    if(blackleg.mode==='parry-counter'&&!targetActorUUID&&game.user?.targets?.size===1)targetActorUUID=[...game.user.targets][0].actor?.uuid??null;
    const leg=blacklegActivityPlan(item,activity,resolution,{context,options:{...blackleg,targetActorUUID},prepare});({activity,resolution}=leg);advantage||=resolution.blacklegAdvantage;
    blacklegCreditPlan(actor,leg,blackleg);
    const guerrilla=guerrilheiroPlan(item,activity,resolution,resources,prepare?{}:guerrilheiro);({activity,resolution,resources}=guerrilla);advantage||=guerrilla.advantage;
    if(resolution.guerrilheiroTransposition)extraDamageComponents=[];
    const robot=cyborgActivityPlan(item,activity,resolution,resources,prepare?{}:cyborg);({activity,resolution,resources}=robot);
    const roku=rokushikiPlan(item,activity,resolution,resources,{...(prepare?{}:rokushiki),prepare},targetActorUUID);({activity,resolution,resources}=roku);advantage||=roku.advantage;extraDamageComponents=roku.native?[]:[...extraDamageComponents,...roku.components];
    const gunner=atiradorPlan(item,activity,resolution,resources,prepare?{}:atirador,targetActorUUID);({activity,resolution,resources}=gunner);advantage||=gunner.advantage;disadvantage||=gunner.disadvantage;extraDamageComponents=[...extraDamageComponents,...gunner.components];
    const aventura=aventureiroPlan(item,activity,resolution,resources,prepare?{}:aventureiro);({activity,resolution,resources}=aventura);extraDamageComponents=[...extraDamageComponents,...aventura.components];
    const kicker=item.type==='weapon'&&blacklegLevel(actor.system)?Math.min(4,Math.floor(blacklegMoved(actor,context)/4.5)):0;
    if(kicker&&!resolution.blacklegSpectre)extraDamageComponents.push({formula:String(kicker),type:resolution.damageType,label:'Kicker · distância percorrida',excludeFromCritical:true,blackleg:true});
    const marked=[...(game.user?.targets??[])],targetActor=targetActorUUID?await fromUuid(targetActorUUID):marked.length===1?marked[0].actor:null;
    if(targetActorUUID&&!targetActor)throw new Error('Alvo não encontrado.');
    if(!prepare){
      const ctx={activity,resolution,options:{...techniqueOptions,throwing},context,advantage,disadvantage,targetActor,extraDamageComponents};
      for(const handler of handlers)await handler.prepare(item,ctx);
      ({activity,resolution,advantage,disadvantage,extraDamageComponents}=ctx);
    }
    if(resolution.techniqueTarget&&resolution.masteryMaximumTargets===1&&targetActor)targetActorUUID=targetActor.uuid;
    checkTechniqueAction(actor,context,activity.activation,item.type);
    if(activity.damageFormula?.trim())validateDamageFormula(activity.damageFormula,actor.getRollData());
    if(item.type==='weapon'&&resolution.masteryWoundedDice&&targetActor){const faces=activity.damageFormula.match(/d(\d+)/i)?.[1];if(targetActor.system.vitality.value<targetActor.system.vitality.max/2&&faces)extraDamageComponents.push({formula:resolution.masteryWoundedDice+'d'+faces,type:resolution.damageType,label:'Killer Instinct'});}
    const kabutoDist=targetDistance??(targetActor?masteryDistance(actor,targetActor):null);
    if(item.type==='weapon'&&/kabuto/i.test(item.system.identifier+' '+item.name)&&masteryTrait(actor,'mira-elastica')&&kabutoDist!==null){const bonus=Math.min(masteryParameter(actor,'mira-elastica','maximum',20),Math.floor(kabutoDist/masteryParameter(actor,'mira-elastica','step',4.5))*masteryParameter(actor,'mira-elastica','damage',2));if(bonus)extraDamageComponents.push({formula:String(bonus),type:resolution.damageType,label:'Mira Elástica · distância',excludeFromCritical:true});}
    const rawConfiguredExtra=!roku.native&&['attack','save'].includes(resolution.kind)?[...extraDamageComponents,...(resolution.guerrilheiroTransposition?[]:effectDamageComponents(actor,item)),...(extraDamageFormula.trim()?[{...validateDamageComponent({formula:extraDamageFormula,type:extraDamageType},actor.getRollData()),label:'Modificador desta jogada'}]:[])].filter(component=>!resolution.blacklegSpectre&&(!expertiseAttack||!component.swordsman)).map(component=>({...component,...validateDamageComponent(component,actor.getRollData())})):[];
    const configuredExtra=resolution.masteryNativeOnly?rawConfiguredExtra:applyInternalDestructionToComponents(actor,rawConfiguredExtra);
    if(resolution.masteryTriple){const count=game.user.targets.size,maximum=masteryParameter(actor,'ataque-triplo','targets',3);if(count<1||count>maximum)throw new Error('Marque de um a '+maximum+' alvos para calcular as flechas de Ataque Triplo.');activity.ammunitionCost=Math.max(1,activity.ammunitionCost)*count;resolution.masteryMaximumTargets=count;}
    const ammunition=prepare?null:ammunitionPlan(actor,activity,item);
    const conditions=conditionModifiers(conditionSet(masteryStatuses(actor),{...actor.system.vitality,dead:actor.system.vitalityState.dead}),{kind:"attack",category:item.type});
    advantage||=conditions.advantage||resolution.styleAdvantage||resolution.fruitAdvantage||resolution.fruitBroad||Boolean(targetActorUUID&&(resolution.fruitAdvantageTarget===targetActorUUID||resolution.fruitBrainTarget===targetActorUUID));disadvantage||=conditions.disadvantage;
    if(item.type==='weapon'&&swordsmanEffect(actor,'clear'))advantage=true;
    if(item.type==='weapon'&&[...(actor.effects??[])].some(effect=>effect.flags?.['oprpg-native']?.swordsman?.kind==='provoked'&&swordsmanEffect(actor,'provoked')&&effect.flags['oprpg-native'].swordsman.sourceUUID!==targetActorUUID))disadvantage=true;
    const blacklegDisadvantage=resolution.kind==='attack'?blacklegEffect(actor,'next-disadvantage'):null;if(blacklegDisadvantage)disadvantage=true;
    const counterDisadvantage=item.type==='weapon'?karateEffect(actor,'counter-disadvantage'):null;const shizurase=resolution.kind==='attack'?karateEffect(actor,'shizurase'):null;if(counterDisadvantage||shizurase)disadvantage=true;
    if(shizurase){if(item.type==='technique')activity={...activity,damageFormula:removeKarateDice(activity.damageFormula,2)};else resolution={...resolution,flatDamageReduction:(resolution.flatDamageReduction??0)+10};}

    if(targetActor&&masteryTrait(targetActor,'jigoku-dohyo')&&masteryMelee(item,activity)){const distance=targetDistance??masteryDistance(actor,targetActor);if(distance!==null&&distance<=masteryParameter(targetActor,'jigoku-dohyo','range',3))disadvantage=true;}
    if(item.type==='weapon'&&guerrilheiroEffect(actor,'potential-outgoing'))disadvantage=true;
    if(hakiEffect(actor,'authority-disadvantage')?.flags?.['oprpg-native']?.haki?.penalty==='attack')disadvantage=true;
    const robotMark=cyborgEffect(actor,'overclock-mark');if(robotMark&&item.type==='weapon'&&targetActorUUID&&targetActorUUID!==robotMark.flags['oprpg-native'].cyborg.sourceUUID)disadvantage=true;
    const auraItem=targetActor?.items.find(item=>item.system.identifier==='aura-assassina'),auraEncounter=targetActor&&game.combat?.started?combatContext(game.combat,targetActor)?.encounter:null;
    const auraClaim=item.type==='weapon'&&resolution.kind==='attack'&&auraEncounter&&auraItem&&hasIndividuality(targetActor,'aura-assassina')&&individualityState(targetActor).auraEncounter!==auraEncounter?{actorUUID:targetActor.uuid,encounter:auraEncounter}:null;
    if(auraClaim&&targetActor.system.vitality.value===targetActor.system.vitality.max&&classEffectRules(auraItem).some(rule=>rule.kind==='incomingCommonDisadvantage'&&rule.amount>0))disadvantage=true;
    if(targetActor&&item.type==='weapon'&&rokushikiEffect(targetActor,'analysis')?.flags['oprpg-native'].rokushiki.targetUUID===actor.uuid)disadvantage=true;
    if(targetActor&&item.type==='weapon'&&(guerrilheiroEffect(targetActor,'potential-incoming')||lutadorActivePositions(targetActor).includes('descuidado')||samuraiEffect(targetActor,'reckless')))advantage=true;
    if(targetActor){
     if(item.type==='weapon'&&hakiEnabled(targetActor,'antevisao-especial')&&![...(actor.items??[])].some(entry=>entry.type==='hakiTalent'&&entry.system?.hakiTalent?.focus==='observation'&&actor.system.haki?.learned?.includes(entry.uuid)))disadvantage=true;
     if(item.type==='weapon'&&swordsmanEffect(targetActor,'feint'))disadvantage=true;if(item.type==='weapon'&&swordsmanEffect(targetActor,'baki'))advantage=true;if(item.type==='weapon'&&swordsmanEffect(actor,'clear'))advantage=true;if(karateEffect(targetActor,'soshark')?.flags?.['oprpg-native']?.karate.sourceUUID===actor.uuid)advantage=true;const targetConditions=targetAttackModifiers(conditionSet(targetActor.statuses,{...targetActor.system.vitality,dead:targetActor.system.vitalityState?.dead}),{distance:targetDistance,canSeeInvisible});advantage||=targetConditions.advantage;disadvantage||=targetConditions.disadvantage;if(targetCR===null)targetCR=targetActor.system.defense.rating;
    }
    const wRanges=item.type==='weapon'?effectiveWeaponRanges(item):null;
    if(underwaterContext(actor.system).submerged&&item.type==='weapon'){
      if(item.system.tags?.includes('weaponCategory:armas-de-fogo'))throw new Error('Armas de fogo completamente submersas não funcionam.');
      if(item.system.identifier!=='tridente'&&!(blacklegKick(item)&&blacklegLevel(actor.system)>=5))disadvantage=true;
      if((weaponProperties(item).ranged||throwing)&&targetDistance!==null&&targetDistance>wRanges.normalMeters)throw new Error('Ataque submerso à distância erra automaticamente além do alcance normal.');
    }
    if(item.type==="legendary"&&!game.user.isGM) throw new Error("Ações lendárias são acionadas pelo mestre.");
    const shots=(actor.system.combat?.state?.weaponShots??[]).filter(key=>key.startsWith(`${context?.encounter}:${context?.round}:`));
    const shotKey=context?`${context.encounter}:${context.round}:${item.id}`:null;
    if(item.type==='weapon'&&targetDistance!==null){
      if(!Number.isFinite(targetDistance)||targetDistance<0)throw new Error('Distância do alvo inválida.');
      if(wRanges.maxMeters>0&&targetDistance>wRanges.maxMeters&&!resolution.atiradorUnlimitedRange)throw new Error('Alvo além do alcance máximo.');
      const ignoreThrowDisadvantage=throwing&&['adaga-kunai','kogatana'].includes(item.system.identifier)&&hasLearnedTraining(actor,'combatente-ardiloso');
      const atiradorNormal=atiradorEffect(actor,'alvo-na-mira')?wRanges.normalMeters*2:wRanges.normalMeters;
      if(atiradorNormal>0&&targetDistance>atiradorNormal&&!ignoreThrowDisadvantage&&!resolution.atiradorIgnoreRangeDisadvantage)disadvantage=true;
    }
    if(item.type==='weapon'&&targetActor&&atiradorLevel(targetActor.system)>=10&&!targetActor.statuses?.has?.('incapacitated'))advantage=false;
    const blessing=useBlessing?blessingBudget(actor,activity,item,context):null;
    const extraAttacks=techniqueRules(actor).reduce((n,r)=>n+(r.extraAttacks??0),0);
    const comfort=item.type==='weapon'&&activity.activation==='action'&&!expertiseAttack&&!useBlessing&&!leg.creditActivation&&comfortCredit(actor,context,'attack');
    const budget=activationPlan(actor.system.combat?.state??{}, {context,category:item.type,activation:comfort||useBlessing||leg.creditActivation?'other':expertiseAttack?"other":item.type==="legendary"?"legendary":activity.activation,reactive:actor.system.npcFeatures?.reactive,attacksPerAction:(sword.attacksPerAction??1)+extraAttacks,ignoreBudget:prepare?false:resolution.ignoreBudget,countsAsTechnique:!prepare&&resolution.countsAsTechnique!==false,legendaryCost:resolution.legendaryCost??1,legendaryValue:actor.system.legendaryActions?.value??0,legendaryMax:actor.system.legendaryActions?.max??0,authorityLimited:Boolean(hakiEffect(actor,'authority-limited'))&&!masteryEffect(actor,'furia')});
    if(leg.bonus&&!leg.creditUpgrade)budget.state=activationPlan(budget.state,{context,category:'auxiliary',activation:'bonus',countsAsTechnique:false}).state;
    if(useBlessing&&sword.state?.ravenTurn===context?.ownEpoch&&swordsmanState(actor).ravenTurn!==context?.ownEpoch){blessing.blessing.remainingAttacks=(blessing.blessing.remainingAttacks??0)+1;blessing.blessing.available=true;}
    if(expertiseAttack){if(item.type!=='weapon')throw new Error('O ataque de expertise usa uma arma.');budget.state.specialAttacks=Math.max(0,(budget.state.specialAttacks??0)-1);}
    let masteryRuntimeState=null;
    const ensureMasteryState=()=>masteryRuntimeState??(masteryRuntimeState=masteryState(actor));
    if(masteryEffect(actor,'corpo-forjado-labareda')&&(item.type==='weapon'||item.flags?.['oprpg-native']?.masteryCommon)&&context?.isOwnTurn){
      const st=ensureMasteryState(),maxAtk=Math.max(1,masteryParameter(actor,'corpo-forjado-labareda','attacks',1));
      const used=st.labaredaAttackEpoch===context.ownEpoch?(st.labaredaAttacks??0):0;
      if(used>=maxAtk)throw new Error('Corpo Forjado: Labareda limita a '+maxAtk+' jogada(s) de ataque comum por turno.');
      st.labaredaAttackEpoch=context.ownEpoch;st.labaredaAttacks=used+1;budget.state.attacksRemaining=0;
    }
    if(masteryEffect(actor,'corpo-forjado-ignicao')&&(item.type==='weapon'||item.flags?.['oprpg-native']?.masteryCommon)&&context?.isOwnTurn){
      const st=ensureMasteryState();
      if(st.ignitionAdvantageEpoch!==context.ownEpoch){advantage=true;st.ignitionAdvantageEpoch=context.ownEpoch;}
      if(activity.activation==='action'&&st.ignitionAttackEpoch!==context.ownEpoch){st.ignitionAttackEpoch=context.ownEpoch;budget.state.attacksRemaining=(budget.state.attacksRemaining??0)+masteryParameter(actor,'corpo-forjado-ignicao','attacks',1);}
    }
    if(resolution.masteryDragonClawFree&&context){const st=ensureMasteryState();st.dragonClawRound=context.encounter+':'+context.round;}
    if(prepare)budget.state=activationPlan(budget.state,{context,category:'common',activation:'action'}).state;
    if(['action','powerful','bonus','reaction'].includes(activity.activation))budget.state=underwaterBudget(actor.system,budget.state,{context,kind:activity.activation});
    if(racialBoost&&(prepare||resolution.kind!=='attack'))throw new Error('Aplique Electro/Heat apenas quando executar a jogada de ataque.');
    const boost=!roku.native&&!prepare&&!resolution.blacklegSpectre&&resolution.kind==='attack'?racialBoostPlan(actor,{kind:racialBoost,alternative:racialAlternative,context,state:budget.state,resources}):{state:budget.state,resources,components:[]};budget.state=boost.state;resources=boost.resources;
    const recovery=!releasePrepared&&consumeUse!==false&&featureUseStatus(item,actor)?.limited?await spendItemUse(item,resources):null;
    if(resolution.fruitArea){if(!fruitAwakeningBenefit(actor,'area'))throw new Error('Ative um despertar com Área Afetada.');if(!resolution.fruitTargetUUIDs?.length)throw new Error('Marque pela mira as criaturas escolhidas para Área Afetada.');const {fruitReserve}=await import('./fruit-services.mjs'),reserve=fruitReserve(actor,'Área Afetada',fruitParameter(actor,'awakening','areaUses',actor.system.proficiency.bonus),'long',resources);if(reserve.row.value<1)throw new Error('Não há usos disponíveis de Área Afetada.');reserve.row.value--;}
    if(resolution.masteryGalactic||resolution.masteryGalacticDamagePoints){const power=masteryTrait(actor,'alcance-galatico');if(!power)throw new Error('Alcance Galático está desativado.');await spendItemUse(power,resources);const points=resolution.masteryGalacticDamagePoints??1,row=resources.find(row=>row.id==='item:'+power.id);if(!Number.isInteger(points)||points<1||row.value<points-1)throw new Error('Dados de Poder insuficientes.');row.value-=points-1;}
    const quote=activityCost(item,activity,actor.system,[...(actor.items??[])]);
    const cyborgHealth=cyborgState(actor),pilot=cyborgHealth.virtual?.mode==='pilot',virtualPayment=pilot&&actor.system.power.value===0&&item.type==='technique';
    const cost=powerCostPlan({current:virtualPayment?cyborgHealth.virtual.value:actor.system.power.value,cost:(releasePrepared||robot.freePower||roku.freePower||resolution.aventureiroFreePower?0:quote.cost)+sword.extraCost+leg.extraCost+guerrilla.extraCost+roku.extraCost+(aventura.extraPP??0),grade:item.type==="technique"?(resolution.variantGrade??activity.rokushikiGrade??activity.cyborgGrade??activity.guerrilheiroGrade??activity.blacklegGrade??activity.karateGrade??activity.swordsmanGrade??item.system.grade):null,exhaustion:actor.system.exhaustion,overload:releasePrepared||virtualPayment?false:overload,category:item.type});
    assertMasteryActivity(item,{...activity,powerCost:cost.cost},resolution);
    if(sword.exhaustion||guerrilla.exhaustion)cost.exhaustion=Math.min(6,cost.exhaustion+(sword.exhaustion??0)+guerrilla.exhaustion);
    if(pilot&&item.type==='technique'&&!resolution.cyborgFollowup){const spent=(virtualPayment?cost.cost:0)+5;if(cyborgHealth.virtual.value<spent)throw new Error('PVV insuficientes para a técnica e os 5 PVV do Piloto Automático.');cyborgHealth.virtual.value-=spent;}
    const updates={...(pilot&&item.type==='technique'&&!resolution.cyborgFollowup?{'flags.oprpg-native.cyborg':cyborgHealth}:{}),...(cost.exhaustion===6&&!guerrilheiroEffect(actor,'super')?{'system.vitality.value':0}:{}),...(sword.state?{'flags.oprpg-native.swordsman':sword.state}:{}),...(leg.state?{'flags.oprpg-native.blackleg':leg.state}:{}),...(blessing?{'flags.oprpg-native.karate':blessing}:{}),...(gunner.stateUpdates?{'flags.oprpg-native.atirador':gunner.stateUpdates}:{}),"system.power.value":virtualPayment?actor.system.power.value:cost.power,"system.exhaustion":cost.exhaustion,"system.resources":resources,"system.rest.shortEligible":false,"system.rest.startedAt":null,"flags.oprpg-native.operations":[...previous,requestId].slice(-128),...(boost.round?{'flags.oprpg-native.racialBoostRound':boost.round}:{})};
    if(comfort)updates['flags.oprpg-native.comfortEpoch']=context.ownEpoch;
    if(masteryRuntimeState)updates['flags.oprpg-native.masteries']=masteryRuntimeState;
    if(context){const gangsterNoReload=['escopeta','metralhadora'].includes(item.system.identifier)&&hasLearnedTraining(actor,'gangster');budget.state.weaponShots=item.type==='weapon'&&item.system.weapon?.reload&&!gangsterNoReload?[...shots,shotKey]:shots;updates['system.combat.state']=budget.state;}
    if(item.type==="legendary"&&actor.system.legendaryActions)updates["system.legendaryActions.value"]=budget.legendaryValue;
    let roll=null;
    if(roku.native)advantage=false;
    if(!prepare&&resolution.kind==="attack"&&!resolution.autoHit) {
      // Técnica só adiciona atributo quando sua configuração/fonte o determina.
      const giantBonus=item.type==='weapon'&&!weaponProperties(item).ranged&&!throwing&&(actor.items??[]).some(item=>item.system.identifier==='guerreiro-nato'&&item.system.training?.state==='learned')?1:0;
      const itemBonus=resolution.masteryNativeOnly?attackModifier:roku.native?attackModifier+(hakiEnabled(actor,'previsao')?hakiParameter(actor,'previsao','attack',hakiRank(actor,'previsao')):0):attackModifier+giantBonus+kicker+(item.type==='weapon'?blacklegPactPenalty(actor,targetActorUUID,context):0)+(resolution.swordsmanAttackBonus??0)+(resolution.guerrilheiroAttackBonus??0)+(resolution.cyborgAttackBonus??0)+(resolution.atiradorAttackBonus??0)+(resolution.brutamontesAttackBonus??0)+(resolution.espadachimAttackBonus??0)+(resolution.ninjaAttackBonus??0)+(resolution.samuraiAttackBonus??0)+(resolution.effectAttackBonus??0)+activeItemRules(actor.system,[...(actor.items??[])]).filter(rule=>rule.kind==='attackBonus'&&(!rule.key||rule.key==='all'||rule.key===item.type||rule.key===item.system.identifier)).reduce((sum,rule)=>sum+rule.value,0);
      const expertise=actor.getFlag('oprpg-native','expertise');
      const expertiseBonus=resolution.masteryNativeOnly?0:expertise?.kind==='accuracy'?3:0;
      const modifier=(resolution.attackBonus ?? (resolution.addAttributeToAttack?actor.system.attributes[activity.attribute].modifier:0)+(activity.proficient?actor.system.proficiency.bonus:0))+itemBonus+expertiseBonus;
      const aura=roku.native||resolution.masteryNativeOnly?null:applicableLeaderAura(actor);roll=await new Roll(d20Formula({advantage,disadvantage,modifier:modifier-2*swordsmanExhaustion(actor.system)})+(aura?` + ${aura.dice}`:'')).evaluate();
    }
    let attack=null;
    let aventureiroWhipFumble=false;
    if(roll) {
      const rawNatural=roll.dice.find(die=>die.faces===20)?.results.find(result=>result.active!==false&&!result.discarded)?.result;
      const floorMin=resolution.samuraiMinD20&&Number.isFinite(rawNatural)&&rawNatural<resolution.samuraiMinD20?resolution.samuraiMinD20:null;
      const natural=floorMin??rawNatural;
      const effectiveTotal=floorMin!==null?roll.total+(floorMin-rawNatural):roll.total;
      const baseThreshold=item.type==='weapon'&&actor.getFlag('oprpg-native','expertise')?.kind==='critical'?16:resolution.criticalThreshold;
      const cunningThreshold=item.type==='weapon'&&!throwing&&['adaga-kunai','kogatana'].includes(item.system.identifier)&&hasLearnedTraining(actor,'combatente-ardiloso')?Math.min(baseThreshold??20,18):baseThreshold;
      attack=attackResult({noCritical:hasIndividuality(actor,'mediocre'),natural,total:effectiveTotal,targetCR,criticalThreshold:cunningThreshold});
      if(resolution.atiradorNeverMiss&&attack){attack.hit=true;if(attack.criticalMargin)attack.critical=true;}
      if(resolution.aventureiroForceCritical&&attack?.hit)attack.critical=true;
      const avenLv=aventureiroLevel(actor.system);
      if(avenLv>=3&&!prepare){
        const avState=aventureiroState(actor);
        let avChanged=false;
        if(isAventureiroWhip(item)&&(attack.natural===20||attack.natural===1)){
          const enc=context?.encounter??null;
          const baseStacks=avState.excitingEncounter&&enc&&avState.excitingEncounter!==enc?0:(avState.excitingCritStacks??0);
          avState.excitingEncounter=enc;
          avState.excitingCritStacks=Math.min(5,baseStacks+1);
          avChanged=true;
          if(attack.natural===1)aventureiroWhipFumble=true;
        }
        if(avenLv>=5&&attack.hit===false){
          const turnKey=context?context.ownEpoch:`time:${globalThis.game?.time?.worldTime??0}`;
          if(!(context&&avState.recoverDieTurn===turnKey)){
            aventureiroRecoverDice(resources,avenLv,1);
            if(context)avState.recoverDieTurn=turnKey;
            avChanged=true;
            updates['system.resources']=resources;
          }
        }
        if(avChanged)updates['flags.oprpg-native.aventureiro']=avState;
      }
      if(avenLv>=14&&!prepare&&item.type==='technique'&&attack.hit===false&&cost.cost>0){
        updates['system.power.value']=actor.system.power.value;cost.power=actor.system.power.value;cost.cost=0;
        resolution={...resolution,aventureiroNotes:[...(resolution.aventureiroNotes??[]),'Domador (nv. 14): PP preservados na falha; alvos fazem Salv. Sabedoria para metade Psíquico']};
      }
      const expert=actor.getFlag('oprpg-native','expertise');if(expert&&(['accuracy'].includes(expert.kind)||item.type==='weapon'&&expert.kind==='critical'))updates['flags.oprpg-native.expertise']=null;
      if(attack.hit===false&&context){lifecycle.missedOwnTurn=context.ownEpoch;updates['flags.oprpg-native.lifecycle']=lifecycle;}
      if(item.type==='technique'&&actor.statuses?.has('empowered')&&attack.hit===false){updates['system.power.value']=actor.system.power.value;cost.power=actor.system.power.value;cost.cost=0;}
    }
    if(!prepare&&resolution.autoHit)attack={natural:null,total:0,critical:Boolean(resolution.hakiRoyal),hit:true,automatic:true};
    if((prepare||activity.concentration)&&individualityEffect(actor,'zone')&&lifecycle.concentration)lifecycle.extraConcentrations=[...(lifecycle.extraConcentrations??[]),lifecycle.concentration];
    if(prepare)lifecycle.concentration={id:requestId,prepared:true,itemUUID:item.uuid,ownEpoch:context?.ownEpoch??null,trigger:trigger.trim(),activity:copyData(activity),resolution:copyData(resolution),name,activityId};
    else if(activity.concentration)lifecycle.concentration={id:requestId,prepared:false,itemUUID:item.uuid,name};
    else if(releasePrepared)delete lifecycle.concentration;
    if(lifecycle.sulong&&!lifecycle.sulong.controlled&&!game.user.isGM)throw new Error('O Narrador controla a forma Sulong sem Leão da Lua.');
    if(prepare||releasePrepared||activity.concentration)updates['flags.oprpg-native.lifecycle']=lifecycle;
    if(sword.state&&item.type==='weapon'&&swordsmanLevel(actor.system)>=8&&context?.isOwnTurn&&attack?.hit===false&&targetActorUUID&&swordsman.opening!==false&&sword.state.openingTurn!==context.ownEpoch){sword.state.openingTurn=context.ownEpoch;sword.state.opening={ownEpoch:context.ownEpoch,targetUUID:targetActorUUID};}
    if(attack?.critical&&!basicCriticalAllowed(actor,targetActor)){attack.critical=false;attack.basicNormalCritical=true;}
    if(attack?.critical&&item.type==='weapon'&&targetActor&&hakiRank(targetActor,'armadura-suprema')>=2&&hakiEnabled(targetActor,'armadura-suprema')){attack.critical=false;attack.hakiCriticalImmune=true;}
    if(attack?.critical&&item.type==='weapon'&&(throwing||weaponProperties(item).ranged)&&basicAbility(actor,'mira-treinada'))resolution.basicMiraRicochet=true;
    if(attack?.critical&&!expertiseAttack&&resolution.swordsmanCriticalFormula)configuredExtra.push({formula:resolution.swordsmanCriticalFormula,type:resolution.damageType,label:'Empunhadura · dados após o crítico',swordsman:true,excludeFromCritical:true});
    if(attack?.critical&&!throwing&&item.system.identifier==='foice'&&resolution.damageType==='slashing'&&hasLearnedTraining(actor,'ceifador'))attack.ceifadorDecapitate=true;
    if(attack?.hit&&(attack.natural===19||attack.natural===20)&&!throwing&&item.system.identifier==='martelo-de-guerra'&&hasLearnedTraining(actor,'guerreiro-atroz'))attack.atrozStunSave=true;
    if(item.type==='weapon'&&throwing&&['machado','machado-pequeno'].includes(item.system.identifier)&&hasLearnedTraining(actor,'lutar-com-machado'))configuredExtra.push({formula:'1d6',type:'slashing',label:'Lutar com Machado'});
    if(item.type==='weapon'&&throwing&&['lanca','tridente'].includes(item.system.identifier)&&hasLearnedTraining(actor,'lanceiro-treinado'))configuredExtra.push({formula:'1d8',type:'piercing',label:'Lanceiro Treinado'});
    if(resolution.blacklegSpectre&&attack)attack.critical=false;
    if(item.system.identifier==='carta-na-manga'&&masteryTrait(actor,'carta-na-manga')){const state=masteryRuntimeState??masteryState(actor),every=Math.max(1,masteryParameter(actor,'carta-na-manga','criticalEvery',3)),count=(state.cardAttacks??0)+1;state.cardAttacks=count%every;if(count>=every&&attack&&attack.natural!==1&&attack.hit!==false)attack.critical=true;masteryRuntimeState=state;updates['flags.oprpg-native.masteries']=state;}
    if(attack?.critical&&context?.isOwnTurn&&!throwing&&sword.state?.impetusTurn!==context.ownEpoch){
      const originalLevel=espadachimLevel(actor.system);
      const originalStrong=originalLevel>=6||(originalLevel>=3&&espadachimState(actor).grip==='forte');
      const originalBlades=originalStrong?espadachimWieldedBlades(actor):[];
      const revisedBlades=swordsmanWielded(actor);
      let weaponId=null;
      if(item.type==='weapon'&&!weaponProperties(item).ranged)weaponId=item.id;
      if(item.type==='technique'&&swordTechnique(item,activity)&&/toque|corpo a corpo/i.test(activity.range??'')){
        const blades=sword.state?revisedBlades:originalBlades;
        weaponId=swordsman.weaponId??activity.swordsmanWeaponId??(blades.length===1?blades[0].item.id:null);
      }
      if(weaponId){
        const weapon=revisedBlades.find(entry=>entry.item.id===weaponId)?.item;
        attack.swordsmanImpetus=Boolean((weapon&&swordsmanGrip(actor,weapon,'strong'))||
          originalBlades.some(entry=>entry.item.id===weaponId&&!weaponProperties(entry.item).finesse));
        if(attack.swordsmanImpetus&&sword.state)sword.state.impetusReadyTurn=context.ownEpoch;
      }
    }
    if(context&&!prepare&&item.type==='weapon'&&guerrilheiroLevel(actor.system)>=7&&attack?.critical){const po=orderResource(resources,actor.system);po.value=Math.min(po.max,po.value+1);}
    const firstDie=roll?.dice.find(die=>die.faces===20),firstNatural=firstDie?.results[0]?.result,blacklegFirst=firstNatural?{natural:firstNatural,total:roll.total-attack.natural+firstNatural}:null;
    if(leg.state&&item.type==='weapon'&&context?.isOwnTurn&&blacklegEffect(actor,'diable')&&!prepare){
      const effectId=blacklegEffect(actor,'diable').id;if(leg.state.sequence?.effectId!==effectId)leg.state.sequence={effectId,events:[],hits:0};
      leg.state.sequence.events=leg.state.sequence.events.slice(-127);
      leg.state.sequence.events.push({requestId,ownEpoch:context.ownEpoch,boundary:timedBoundary(game.combat,actor,{point:'start'}),resolved:attack?.hit===false||blackleg.excludeSequence?false:null});blacklegAdvanceSequence(actor,leg.state);
    }
    if(blacklegKick(item)&&!resolution.blacklegSpectre&&blacklegLevel(actor.system)>=6&&attack?.natural>=16&&!prepare&&blackleg.festival!==false){
      const prior=blacklegHits(actor,context,targetActorUUID),shift=blackleg.festivalShift??0,penalty=blackleg.festivalDisadvantage?1:0,value=attack.natural+shift;
      if(!Number.isInteger(shift)||Math.abs(shift)+penalty>prior||value<16||value>20)throw new Error('Kick Festival: ajuste limitado aos acertos anteriores no mesmo alvo e turno; desvantagem usa um desses pontos.');
      const statuses={16:['lethargic','Letárgico'],17:['prone','Caído'],18:['restrained','Impedido'],19:['blinded','Cego'],20:['stunned','Atordoado']};resolution={...resolution,blacklegFestivalBudget:prior,blacklegFestival:{status:statuses[value][0],label:statuses[value][1],disadvantage:Boolean(blackleg.festivalDisadvantage)}};
    }
    const resolvedExpertise=item.type==='weapon'&&!resolution.blacklegSpectre?resolveWeaponExpertise(item,actor):null;
    const weaponExpertise=resolvedExpertise?{id:resolvedExpertise.id,name:resolvedExpertise.name,description:resolvedExpertise.description,proficient:Boolean(activity.proficient)}:null;
    const operation={name,...(auraClaim?{individualityAuraClaim:auraClaim}:{}),...(rokushikiLevel(actor.system)?{attackFormula:roll?.formula,attackDisadvantage:disadvantage}:{}),cyborg:{melee:resolution.kind==='attack'&&(item.type==='weapon'?!weaponProperties(item).ranged&&!throwing:/toque|corpo a corpo/i.test(activity.range)),haki:Boolean(actor.system.haki?.active?.some(id=>['endurecimento-ofensivo','emissao-ofensiva','destruicao-interna'].includes(id))),assimilated:Boolean(resolution.cyborgAssimilated)},guerrilheiroPaid:cost.cost,powerPaid:virtualPayment?0:cost.cost,rollData:copyData(actor.getRollData()),damageModifier:resolution.basicDamageModifier??(!expertiseAttack&&resolution.addAttributeToDamage?actor.system.attributes[activity.attribute].modifier:0),blacklegFirst,epoch:context?.globalEpoch??`time:${game.time.worldTime}`,maximizeDamage:!resolution.blacklegSpectre&&item.type==='weapon'&&hakiMaximizesCommonDamage(actor,attack?.natural,attack?.critical),requestId,itemUUID:item.uuid,activityId,activity:copyData(activity),resolution:{...copyData(resolution),...(resolution.kind==='save'||resolution.secondarySaveAttribute||resolution.targetConditions?.length?{saveDC:resolution.saveDC??(actor.type==='npc'?actor.system.saveDifficulty:8+actor.system.attributes[activity.attribute].modifier+actor.system.proficiency.bonus)}:{})},attack:copyData(attack),prepared:prepare,damageOnly:expertiseAttack,extraDamageComponents:[...boost.components,...configuredExtra,...hakiDamageComponents(masteryCommonSource(item),activity,resolution)],expertiseIdentifier:resolvedExpertise?.id??(blacklegKick(item)&&blacklegMartial(actor.system)?blacklegExpertise(actor.system):item.system.identifier),...(weaponExpertise?{weaponExpertise}:{}),targetActorUUID,targetDistance,...(sword.state?{swordsman:{type:item.type,cutting:item.type==='weapon'?swordsmanWielded(actor).some(entry=>entry.item.id===item.id):/arma[s]?\s+cortante/i.test(activity.requirements??''),melee:item.type==='weapon'?!throwing&&!weaponProperties(item).ranged:/toque|corpo a corpo/i.test(activity.range??''),postures:Object.keys({ittoryu:1,nitoryu:2,santoryu:3,yontoryu:4,rokutoryu:6,hattoryu:8,kyutoryu:9}).filter(id=>swordsmanPosture(actor,id)),paid:cost.cost,weaponId:item.type==='weapon'?item.id:swordsman.weaponId??activity.swordsmanWeaponId??(swordsmanWielded(actor).length===1?swordsmanWielded(actor)[0].item.id:null)}}:{})};
    if(basicRetreatEligible(actor.system,item,activity)){operation.basicRetreat=true;updates['flags.oprpg-native.basicRetreat']={...actor.getFlag('oprpg-native','basicRetreat'),used:true,requestId:operation.requestId};}
    operation.basicTargetCount=new Set([...(game.user?.targets??[])].map(t=>t.actor?.uuid).filter(Boolean)).size;
    if(overload&&actor.getFlag('oprpg-native','basicOverloadReady')&&basicAbility(actor,'superando-limites')&&cost.exhaustion<=3){const {spendBasic}=await import('./basic-services.mjs');spendBasic(actor,'superando-limites',resources);updates['system.exhaustion']=actor.system.exhaustion;updates['flags.oprpg-native.basicOverloadReady']=false;}
    if(meleeRound)updates['flags.oprpg-native.basicMeleeRound']=meleeRound;
    applyBasicDifficulty(item,operation);
    updates['flags.oprpg-native.lastActivity']=operation;
    if(blacklegKick(item)&&fruitPointActive(actor,'kung-fu'))operation.damageModifier=Math.max(operation.damageModifier,actor.system.attributes.dexterity.modifier);
    if(resolution.fruitBaseOnly){operation.extraDamageComponents=[];operation.damageModifier=0;}
    operation.extraDamageComponents=masteryOutgoingComponents(actor,operation.extraDamageComponents.map(c=>c.masterySameType?{...c,type:operation.resolution.damageType}:c));const {type:masteryType,amount:masteryAmount,...masteryFlags}=masteryOutgoingComponents(actor,[{type:operation.resolution.damageType,amount:0}])[0];Object.assign(operation.resolution,masteryFlags);
    operation.attackBreakdown=attackRollBreakdown(actor,item,operation.activity,operation.resolution,{
      kickerBonus:kicker,
      pactPenalty:item.type==='weapon'?blacklegPactPenalty(actor,targetActorUUID,context):0,
      expertiseAttack:actor.getFlag('oprpg-native','expertise')?.kind==='accuracy'?3:0,
      attackModifier
    });
    operation.damageBreakdown=damageRollBreakdown(actor,item,operation,{
      extraDice:swordsman.extraDice?Math.floor((actor.system.proficiency?.bonus??0)/2):0,
      strikeDice:blackleg.strike?5:0
    });
    const hakiRuntime=hakiState(actor);if(!prepare&&!resolution.masteryNativeOnly&&(item.type==='weapon'||item.flags?.['oprpg-native']?.masteryCommon)&&hakiRuntime.commonCredit){delete hakiRuntime.commonCredit;updates['flags.oprpg-native.hakiState']=hakiRuntime;}if(!prepare&&!resolution.masteryNativeOnly&&(item.type==='weapon'||item.flags?.['oprpg-native']?.masteryCommon)&&hakiRuntime.royalReady){delete hakiRuntime.royalReady;updates['flags.oprpg-native.hakiState']=hakiRuntime;}if(!prepare&&item.type==='technique'){const appliedCrushing=operation.extraDamageComponents.some(component=>component.hakiCrushing),appliedExtraordinary=operation.extraDamageComponents.some(component=>component.hakiExtraordinary);if(appliedCrushing)delete hakiRuntime.crushingDice;if(appliedExtraordinary)delete hakiRuntime.extraordinaryReady;if(appliedCrushing||appliedExtraordinary)updates['flags.oprpg-native.hakiState']=hakiRuntime;}
    if(ammunition)await ammunition.item.update({"system.equipment.quantity":ammunition.after});
    try{await actor.update(updates);}catch(error){if(ammunition)await ammunition.item.update({"system.equipment.quantity":ammunition.before});throw error;}
    if(!prepare){
      try{for(const handler of handlers)await handler.after(item,operation);}
      catch(error){return {operation,cost,roll,committed:true,deliveryError:'Atividade paga. Falha ao aplicar a técnica: '+error.message};}
    }
    await showRecoveryRoll(actor,recovery);
    if(blacklegDisadvantage&&!prepare)await actor.deleteEmbeddedDocuments('ActiveEffect',[blacklegDisadvantage.id]);
    if(counterDisadvantage)await actor.deleteEmbeddedDocuments('ActiveEffect',[counterDisadvantage.id]);
    if(shizurase&&!prepare)await actor.deleteEmbeddedDocuments('ActiveEffect',[shizurase.id]);
    if(sword.state&&!prepare){try{await swordActivityEffect(item,operation);}catch(error){return {operation,cost,roll,committed:true,deliveryError:'Atividade paga; falha ao criar efeito: '+error.message};}}
    if(pilot&&cyborgHealth.virtual.value===0){const {endVirtualInside}=await import('./cyborg-services.mjs');await endVirtualInside(actor);}
    if((cyborgLevel(actor.system)||actor.getFlag('oprpg-native','cyborgProtoOwner'))&&!prepare){try{await cyborgActivityEffect(item,operation);}catch(error){return {operation,cost,roll,committed:true,deliveryError:'Atividade paga; falha ao criar efeito: '+error.message};}}
    if(guerrilheiroLevel(actor.system)&&!prepare){try{await guerrilheiroActivityEffect(item,operation);}catch(error){return {operation,cost,roll,committed:true,deliveryError:'Atividade paga; falha ao criar efeito: '+error.message};}}
    if(!prepare&&(rokushikiLevel(actor.system)||isTekkai(item)||isKamie(item))){try{await rokushikiActivityEffect(item,operation);}catch(error){return {operation,cost,roll,committed:true,deliveryError:'Atividade paga; falha ao criar efeito: '+error.message};}}
    if(blacklegLevel(actor.system)&&!prepare){try{await blacklegActivityEffect(item,operation);}catch(error){return {operation,cost,roll,committed:true,deliveryError:'Atividade paga; falha ao criar efeito: '+error.message};}}
    if(reviewedKarate(item)&&!prepare){try{await karateAuxiliaryEffect(item,operation);}catch(error){return {operation,cost,roll,committed:true,deliveryError:'A atividade foi paga, mas seu efeito não pôde ser criado: '+error.message};}}
    if(roll&&actor.statuses?.has('burned')&&lifecycle.burnedEpoch!==turnMark(actor)){
      const after=lifecycleOf(actor);after.burnedEpoch=turnMark(actor);await actor.update({'flags.oprpg-native.lifecycle':after});
      const burn=await new Roll('1d6').evaluate();await damageInside(actor,{components:[{type:'fire',amount:burn.total}],bypassMitigation:true,bypassTemporary:true});
    }
    if(resolution.masteryGalactic||resolution.masteryGalacticDamagePoints){const pending=masteryEffect(actor,resolution.masteryGalactic?'galactic-ready':'galactic-damage-ready');if(pending)await pending.delete();}
    if(item.type==='weapon'){const pending=masteryEffect(actor,'premeditated-attack');if(pending)await pending.delete();}
    if(aventureiroWhipFumble){
      const fumbleRoll=await new Roll('2d12').evaluate();
      await damageInside(actor,{components:[{type:'true',amount:fumbleRoll.total}],bypassMitigation:true,bypassTemporary:false});
    }
    await expandedMasteryAfterUseInside(item,operation);
    if(!prepare)await fruitAfterActivity(item,operation);
    if(!suppressChat){
      try{
        const healingDamage=!prepare&&operation.resolution?.kind==='healing'&&operation.activity?.damageFormula?.trim()
          ?(await rollDamage(item,{operation,variantId,critical:false,createMessage:false})).components
          :[];
        await deliverActivityCard(item,{operation,cost,roll,damage:healingDamage,sheetToken});
      }
      catch(error){return {operation,cost,roll,committed:true,deliveryError:error.message};}
    }
    return {operation,cost,roll,attack,prepared:prepare};
  });
}

