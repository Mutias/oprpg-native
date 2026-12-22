import {hasIndividuality} from './individuality-rules.mjs';
import {isGenericArtwork,contentArtwork} from './content-art.mjs';
import {karateFeatureDC,karateFeature,karateItem,karateLevel,karateTrait,karateEffect,karateGrabs,TRAITS,pcPlan,encounterKaratePlan,seikenDice,jujutsuPlan,karateFollowupAttack} from './karate-rules.mjs';
import {attackResult} from './engine.mjs';
import {actorCommand} from './services.mjs';
import {consumeSheetRollToken,issueSheetRollToken} from './chat-auth.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
import {combatContext,activationPlan} from './combat-rules.mjs';
import {conditionSet,conditionModifiers} from './conditions.mjs';

import {KARATE_CATALOG} from './karate-catalog.mjs';

export async function synchronizeKarateInside(actor,combat=game.combat){
  if(!karateLevel(actor.system)&&!actor.getFlag('oprpg-native','karate')?.combatId)return;
  const plan=encounterKaratePlan(actor,combat);
  if(plan.changed)await actor.update({'system.resources':plan.resources,'flags.oprpg-native.karate':plan.state});
}
export const synchronizeKarate=(actor,combat)=>actorCommand(actor,()=>synchronizeKarateInside(actor,combat));
function reserve(resources,key,name,max,recovery){
  let resource=resources.find(value=>value.id===`carateca:${key}`);
  if(!resource){resource={id:`carateca:${key}`,name,value:max,max,recovery,source:'carateca-homem-peixe'};resources.push(resource);}
  resource.value=Math.min(max,resource.value+Math.max(0,max-resource.max));resource.max=max;
  if(resource.value<1)throw new Error(`${name}: sem usos; recupere com descanso.`);
  resource.value--;return resources;
}
export function karateEffectData(actor,kind,{seconds=60,name=TRAITS[kind]?.name??kind,requestId,concentration=false,untilTurn=null,statuses=[]}={}){
  const until=game.time.worldTime+seconds;
  return {name,img:'icons/svg/waterfall.svg',statuses,system:{changes:[]},duration:{value:seconds,units:'seconds'},start:foundry.documents.ActiveEffect.getEffectStart(),flags:{'oprpg-native':{karate:{kind,...(untilTurn?{}:{until}),untilTurn},operation:requestId,...(concentration?{concentrationSource:actor.uuid,concentrationId:requestId}:{})}}};
}
export async function karateAuxiliaryEffect(item,operation){
  const kind={'gyojin-karate-giganteum':'giganteum','dai-uzu':'dai-uzu'}[item.system.identifier];
  if(!kind)return [];
  return item.actor.createEmbeddedDocuments('ActiveEffect',[karateEffectData(item.actor,kind,{seconds:kind==='giganteum'?60:600,name:item.name,requestId:operation.requestId,concentration:true,statuses:kind==='dai-uzu'?['incapacitated']:[]})]);
}
function assertReady(actor){
  if(!actor.isOwner)throw new Error('Sem permissão sobre esta ficha.');
  const modifiers=conditionModifiers(conditionSet(actor.statuses,{...actor.system.vitality,dead:actor.system.vitalityState?.dead}),{});
  return modifiers;
}
function featureItem(actor,id,level){
  if(!karateFeature(actor,id,level))throw new Error('Esta característica ainda não está disponível. Atualize o conteúdo do estilo e confira o nível de Carateca.');
  return actor.items.find(item=>karateItem(item)&&item.system.identifier===id);
}
function counterPlan(actor,state,options,context){
  featureItem(actor,'samehada-shotei',2);
  if(!options.attackerUUID)throw new Error('Selecione o atacante para acompanhar o custo do redirecionamento.');
  const attacker=[...game.actors,...(game.combat?.turns??[]).map(turn=>turn.actor).filter(Boolean)].find(value=>value.uuid===options.attackerUUID);
  if(!attacker||attacker.uuid===actor.uuid)throw new Error('Atacante inválido.');
  let cost=0;
  if(options.incomingHit){state.samehadaHit??=[];if(state.samehadaHit.includes(attacker.uuid))cost=3;else state.samehadaHit.push(attacker.uuid);}
  const continuing=state.samehada?.ownEpoch===(context?.ownEpoch??null);
  state.samehada={ownEpoch:context?.ownEpoch??null};
  return {cost,activation:continuing?'other':'reaction'};
}
export async function performKarate(actor,action,options={}){
  const authorized=consumeSheetRollToken(options?.sheetToken);
  const requestId=options.requestId??foundry.utils.randomID();
  return actorCommand(actor,async()=>{
    if((actor.getFlag('oprpg-native','operations')??[]).includes(requestId))return {duplicate:true};
    const modifiers=assertReady(actor);await synchronizeKarateInside(actor);
    const context=combatContext(game.combat,actor),level=karateLevel(actor.system);
    const state=structuredClone(actor.getFlag('oprpg-native','karate')??{});
    let resources=structuredClone(actor.system.resources),cost=0,activation='other',category='feature',item,effectData=null,roll=null,operation=null;
    const updates={},now=game.time.worldTime,epoch=context?.globalEpoch??`time:${now}`;
    if(action==='trait'){
      const trait=TRAITS[options.trait];if(!trait)throw new Error('Selecione um traço.');
      item=featureItem(actor,trait.feature,trait.level);
      if(karateTrait(actor,options.trait))throw new Error('Este traço já está ativo.');
      resources=pcPlan(actor,{spend:2,resources});effectData=karateEffectData(actor,options.trait,{requestId});
    }else if(action==='seiken'){
      if(context&&state.seikenTurn===epoch)throw new Error('Seiken só pode ser usado uma vez por turno.');
      const combatState=actor.system.combat.state;
      if(context?.isOwnTurn&&combatState.ownEpoch===context.ownEpoch&&combatState.movementSpent>0)throw new Error('Seiken exige que você ainda não tenha se movido neste turno.');
      item=featureItem(actor,'seiken',1);category='weapon';activation='action';
      resources=reserve(resources,options.alternate?'seiken-single':'seiken',options.alternate?'Seiken — alvo único':'Seiken — cone',options.alternate?1:actor.system.proficiency.bonus,'long');state.seikenTurn=epoch;
      operation={activity:{attribute:'strength',proficient:true,damageFormula:seikenDice(level,options.alternate),range:options.alternate?'Um alvo a até 6 m':'Cone de 6 m'},resolution:{kind:'attack',damageType:'bludgeoning',addAttributeToDamage:true,ignoreResistanceImmunity:true,ignoreReductions:level>=10,bypassTemporaryHP:level>=10,structureMultiplier:karateEffect(actor,'giganteum')?2:1},unarmed:true};
    }else if(action==='jujutsu'){
      item=featureItem(actor,'jujutsu-homem-peixe',3);activation='bonus';
      if(options.reaction){const counter=counterPlan(actor,state,options,context);activation=counter.activation;cost+=counter.cost;}
      const plan=jujutsuPlan(actor,options);resources=plan.resources;
      const move=options.move,dc=['hikishio','uzushio'].includes(move)?karateFeatureDC(actor):null;
      operation={activity:{attribute:'strength',proficient:true,damageFormula:plan.formula,range:move==='nageru'?'12 m; criatura ao toque':'Toque'},resolution:{kind:['hikishio','uzushio'].includes(move)?'save':move==='hinowara'?'attack':'utility',saveAttribute:'strength',saveDC:dc,damageType:'bludgeoning',onSave:'none',addAttributeToDamage:Boolean(plan.formula),status:move==='hikishio'?'prone':move==='hinowara'?'grappled':null,...(move==='hinowara'?{maximumTargetSize:'large'}:{}),saveDisadvantage:plan.saveDisadvantage,automaticFailure:plan.automaticFailure,push:plan.push},karate:{move,pcSpent:plan.spend,pcGained:plan.gain}};
    }else if(action==='secondary'){
      const previous=actor.getFlag('oprpg-native','lastActivity');item=actor.items.find(item=>item.system.identifier==='samegawara-seiken'&&karateItem(item));
      if(!item||previous?.itemUUID!==item.uuid||previous.epoch!==epoch||!previous.attack||!Number.isInteger(options.damage)||options.damage<0)throw new Error('Execute Samegawara neste turno e informe o dano já rolado.');
      const target=[...(game.user?.targets??[])].find(token=>token.actor?.uuid===previous.targetActorUUID)?.actor;
      if(previous.attack.hit===false||(previous.attack.hit==null&&target&&!(previous.attack.natural!==1&&previous.attack.total>=target.system.defense.rating)))throw new Error('Samegawara exige que o ataque original tenha acertado. Confira o alvo original.');
      if(state.secondaryRequest===previous.requestId)throw new Error('A onda deste Samegawara já foi registrada.');
      state.secondaryRequest=previous.requestId;
      operation={activity:{attribute:previous?.activity?.attribute??'strength',damageFormula:String(options.damage),range:'Outro inimigo em linha a até 9 m',area:{shape:'none'}},resolution:{kind:'save',damageType:previous?.resolution?.damageType??'bludgeoning',saveAttribute:'dexterity',saveDC:karateFeatureDC(actor),onSave:'half',saveDisadvantage:previous?.resolution?.saveDisadvantage,techniqueTarget:true},karate:{secondary:true,primaryTargetUUID:previous.targetActorUUID}};
    }else if(action==='wave'){
      item=featureItem(actor,'umidaiko',10);const previous=karateFollowupAttack(actor.getFlag('oprpg-native','lastUnarmedActivity'),epoch);
      if(!previous||!previous.targetActorUUID)throw new Error('Marque o alvo e acerte o ataque comum desarmado cujo resultado será reutilizado.');
      if(state.waveRequest===previous.requestId)throw new Error('A onda deste ataque já foi registrada.');state.waveRequest=previous.requestId;
      operation={activity:{attribute:'strength',damageFormula:previous.baseUnarmedFormula??actor.system.combat.unarmedDamage,range:'Criaturas a até 1,5 m'},resolution:{kind:'attack',damageType:'bludgeoning',ignoreResistanceImmunity:true,ignoreReductions:true,bypassTemporaryHP:true},attack:{...previous.attack,critical:false},karate:{wave:true,primaryTargetUUID:previous.targetActorUUID}};
    }else if(action==='dragBoost'){
      item=featureItem(actor,'manipulacao-da-agua',5);
      if(!karateGrabs(actor).length)throw new Error('Arraste um alvo agarrado pelo Hinowara para aplicar o deslocamento comprado.');
      if(!Number.isInteger(options.points)||options.points<1)throw new Error('Informe uma quantidade inteira positiva de PC.');
      resources=pcPlan(actor,{spend:options.points});const before=state.dragBonus?.epoch===epoch?state.dragBonus.meters:0;state.dragBonus={epoch,meters:before+1.5*options.points};
    }else if(action==='samehada'){
      item=featureItem(actor,'samehada-shotei',2);const counter=counterPlan(actor,state,options,context);activation=counter.activation;cost=counter.cost;
      if(!Number.isInteger(options.attackTotal)||!Number.isInteger(options.natural)||options.natural<1||options.natural>20||!Number.isInteger(options.damage)||options.damage<0)throw new Error('Informe os valores originais do ataque e do dano.');
      operation={activity:{attribute:'strength',damageFormula:String(options.damage),range:'Atacante ou criatura a até 1,5 m dele'},resolution:{kind:'attack',damageType:options.damageType??'bludgeoning',counterDisadvantage:true},attack:{total:options.attackTotal+3,natural:options.natural},karate:{redirect:true}};
    }else if(action==='blessing'){
      item=featureItem(actor,'filho-do-mar',6);
      if(!karateTrait(actor,'blessing'))throw new Error('Bênção do Mar exige submersão, Kaikyo ou o traço ativado por PC.');
      if(!['action','powerful'].includes(options.kind))throw new Error('Escolha ação ou poderosa adicional.');
      resources=reserve(resources,'blessing','Bênção do Mar',1,'shortOrLong');state.blessing={kind:options.kind,ownEpoch:context?.ownEpoch??null,available:true};
    }else if(action==='atmosphere'){
      item=featureItem(actor,'mizugokoro',14);if(!karateTrait(actor,'atmosphere'))throw new Error('Ative Escudo Atmosférico ou fique totalmente submerso.');
      activation='reaction';cost=2;effectData=karateEffectData(actor,'atmosphere-window',{name:'Escudo Atmosférico — projéteis a até 15 m',requestId,untilTurn:context?.ownEpoch??null,seconds:6});
    }else if(action==='kaikyo'){
      item=featureItem(actor,'kaikyo',19);activation='bonus';if(karateEffect(actor,'kaikyo'))throw new Error('Kaikyo já está ativo.');
      resources=reserve(resources,'kaikyo','Kaikyo',1,'shortOrLong');updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+40);effectData=karateEffectData(actor,'kaikyo',{name:'Kaikyo — benefícios submersos',seconds:300,requestId});
    }else if(action==='strength'){
      item=featureItem(actor,'manipulacao-da-agua',5);resources=pcPlan(actor,{spend:1,resources});
      if(!['test','save'].includes(options.kind))throw new Error('Escolha teste ou salvaguarda de Força.');
    }else if(action==='stun'){
      item=featureItem(actor,'ataque-atordoante',11);
      if(state.stunTurn===epoch)throw new Error('Ataque Atordoante só pode ser usado uma vez por turno.');
      const previous=karateFollowupAttack(actor.getFlag('oprpg-native','lastUnarmedActivity'),epoch);
      if(!previous?.targetActorUUID)throw new Error('Marque o alvo e acerte um ataque comum desarmado antes de usar Ataque Atordoante.');
      cost=previous.attack.critical||previous.attack.hit==null&&previous.attack.criticalMargin?0:4;state.stunTurn=epoch;
      operation={targetActorUUID:previous.targetActorUUID,karate:{stun:true},activity:{attribute:'strength',damageFormula:'',range:'Alvo do ataque desarmado'},resolution:{kind:'save',saveAttribute:'constitution',saveDC:karateFeatureDC(actor),damageType:'bludgeoning',status:'stunned',statusOnSuccess:level>=14?'shaken':null,statusNextTurn:true}};
    }else throw new Error('Operação de Carateca desconhecida.');
    if(actor.system.power.value<cost)throw new Error(`PP insuficientes: precisa de ${cost}.`);
    if(options.useBlessing){if(action!=='seiken')throw new Error('Esta atividade não usa a ação adicional da Bênção.');state.blessing=blessingBudget(actor,{activation},{type:category},context).blessing;}
    const budget=activationPlan(actor.system.combat.state,{context,category,activation:options.useBlessing?'other':activation,countsAsTechnique:false,attacksPerAction:actor.system.combat.attacksPerAction});
    if(operation?.resolution.kind==='attack'&&!operation.attack){
      const advantage=Boolean(options.advantage||modifiers.advantage),disadvantage=Boolean(options.disadvantage||modifiers.disadvantage||karateEffect(actor,'counter-disadvantage')||karateEffect(actor,'shizurase'));
      roll=await new Roll(`${advantage===disadvantage?'1d20':advantage?'2d20kh':'2d20kl'} + ${actor.system.attributes.strength.modifier+actor.system.proficiency.bonus-2*actor.system.exhaustion}`).evaluate();
      const natural=roll.dice.find(die=>die.faces===20).results.find(result=>result.active!==false&&!result.discarded).result;
      const marked=[...(game.user?.targets??[])];
      const target=action==='seiken'&&options.alternate&&marked.length===1?marked[0].actor:null;
      operation.targetActorUUID=target?.uuid??null;
      operation.attack=attackResult({noCritical:hasIndividuality(actor,'mediocre'),natural,total:roll.total,targetCR:target?.system.defense.rating??null});
    }
    if(operation?.resolution.kind==='attack'&&karateEffect(actor,'shizurase'))operation.resolution.flatDamageReduction=10;
    if(operation)operation={requestId,epoch,itemUUID:item.uuid,activityId:'primary',extraDamageComponents:[],...operation,activity:{...operation.activity,activation}};
    Object.assign(updates,{'system.resources':resources,'system.power.value':updates['system.power.value']??actor.system.power.value-cost,'system.combat.state':budget.state,'system.rest.startedAt':null,'system.rest.shortEligible':false,'flags.oprpg-native.karate':state,'flags.oprpg-native.operations':[...(actor.getFlag('oprpg-native','operations')??[]),requestId].slice(-128),...(operation?{'flags.oprpg-native.lastActivity':operation}:{}),...(operation?.unarmed?{'flags.oprpg-native.lastUnarmedActivity':{...operation,baseUnarmedFormula:actor.system.combat.unarmedDamage}}:{})});
    const created=effectData?await actor.createEmbeddedDocuments('ActiveEffect',[effectData]):[];
    try{await actor.update(updates);}catch(error){if(created.length)await actor.deleteEmbeddedDocuments('ActiveEffect',created.map(effect=>effect.id));throw error;}
    if(operation?.resolution.kind==='attack'){const debuff=karateEffect(actor,'counter-disadvantage');if(debuff)await actor.deleteEmbeddedDocuments('ActiveEffect',[debuff.id]);const shizurase=karateEffect(actor,'shizurase');if(shizurase)await actor.deleteEmbeddedDocuments('ActiveEffect',[shizurase.id]);}
    if(action==='strength')return actor.rollAttribute('strength',{save:options.kind==='save',advantage:true,sheetToken:authorized?issueSheetRollToken():null});
    const lines=[
      `${effectData?`${effectData.name} ativo. `:''}${cost} PP gastos${operation?.karate?.pcSpent?`; ${operation.karate.pcSpent} PC gastos`:''}${operation?.karate?.pcGained?'; +1 PC após executar':''}.`,
      ...(operation?.activity.damageFormula?[`Dano: ${operation.activity.damageFormula}${operation.resolution.addAttributeToDamage?' + Força':''}.`]:[]),
      ...(operation?.resolution.push?[`Empurrão na falha: até ${operation.resolution.push} m; confirme o destino no mapa.`]:[])
    ];
    try{await postNauticalNotice(actor,{title:item.name,lines,roll,category:'feature',flags:{'oprpg-native':{actorUUID:actor.uuid,operation,requestId}}});}catch(error){return {committed:true,deliveryError:error.message,operation};}
    return {operation,committed:true};
  });
}
export function blessingBudget(actor,activity,item,context){
  const state=structuredClone(actor.getFlag('oprpg-native','karate')??{}),blessing=state.blessing;
  if(!blessing)return state;
  if(blessing.kind==='action'&&item.type==='weapon'){blessing.attackStarted=true;blessing.remainingAttacks=(blessing.remainingAttacks??actor.system.combat.attacksPerAction)-1;blessing.available=blessing.remainingAttacks>0;}
  else blessing.available=false;
  return state;
}
export async function updateKarateContent(actor){
  return actorCommand(actor,async()=>{
    if(!actor.isOwner||!karateLevel(actor.system))throw new Error('Registre primeiro os níveis do estilo.');
    const level=karateLevel(actor.system),changes=[],missing=[];
    const originals=[];
    for(const source of KARATE_CATALOG.filter(item=>item.type!=='style')){
      const owned=actor.items.filter(item=>item.type===source.type&&item.system.identifier===source.system.identifier&&(karateItem(item)||source.type==='style'));
      for(const item of owned){originals.push(item.toObject());changes.push({_id:item.id,...(isGenericArtwork(item.img)||item.img===contentArtwork({type:item.type})?{img:source.img}:{}),system:structuredClone(source.system),'flags.oprpg-native.karateReviewed':1});}
      if(!owned.length&&source.type==='feature'&&source.system.levelRequirement<=level){const data=structuredClone(source);delete data.id;missing.push(data);}
    }
    if(!actor.getFlag('oprpg-native','karateContentBackup'))await actor.update({'flags.oprpg-native.karateContentBackup':{time:game.time.worldTime,items:originals}});
    const created=missing.length?await actor.createEmbeddedDocuments('Item',missing):[];
    try{if(changes.length)await actor.updateEmbeddedDocuments('Item',changes);}catch(error){if(created.length)await actor.deleteEmbeddedDocuments('Item',created.map(item=>item.id));throw error;}
    await synchronizeKarateInside(actor);return {updated:changes.length,added:created.length};
  });
}
