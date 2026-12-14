import {actorCommand} from './services.mjs';
import {combatContext,activationPlan} from './combat-rules.mjs';
import {blacklegLevel,blacklegState,blacklegEffect,blacklegKick,blacklegPrimary,blacklegKicker,blacklegPact,blacklegCredit,blacklegParageDice,blacklegExtraKicks,blacklegParryCounter} from './blackleg-rules.mjs';
import {deliverActivityCard} from './activity-chat.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
import {consumeSheetRollToken,issueSheetRollToken} from './chat-auth.mjs';
import {timedBoundary} from './lifecycle.mjs';
import {swordsmanAddDice} from './swordsman-rules.mjs';
import {movementSpeeds,movementCounter,movementCounterPlan} from './mechanics.mjs';

export function blacklegEffectData(actor,kind,{name=kind,seconds=60,boundary=null,...data}={}){
 const combat=game.combat;
 return {name,img:'icons/magic/fire/flame-burning-fist-strike.webp',system:{changes:[]},duration:{value:seconds,units:'seconds'},start:foundry.documents.ActiveEffect.getEffectStart(),flags:{'oprpg-native':{blackleg:{kind,until:game.time.worldTime+seconds,...(combat?.started?{combat:combat.id,endRound:combat.round+Math.ceil(seconds/6),endTurn:combat.turn}:{}),...(boundary?{boundary}:{}),...data}}}};
}
function reserve(resources,key,name,max){
 let resource=resources.find(resource=>resource.id==='blackleg:'+key);
 if(!resource){resource={id:'blackleg:'+key,name,value:max,max,recovery:'long',source:'black-leg'};resources.push(resource);}
 resource.value=Math.min(max,resource.value+Math.max(0,max-resource.max));resource.max=max;
 if(resource.value<1)throw new Error(name+': sem usos. Recupere com descanso longo.');
 resource.value--;
}
export function performBlackleg(actor,action,{ifrit=false,confirmed=false,size='small',vocation='',targetUUID=null,parageDice=null,requestId=foundry.utils.randomID(),sheetToken=null}={}){
 const authorized=consumeSheetRollToken(sheetToken);
 return actorCommand(actor,async()=>{
  if(!actor.isOwner)throw new Error('Sem permissão sobre esta ficha.');
  const operations=actor.getFlag('oprpg-native','operations')??[];if(operations.includes(requestId))return {duplicate:true};
  const level=blacklegLevel(actor.system),state=blacklegState(actor),context=combatContext(game.combat,actor),resources=structuredClone(actor.system.resources);
  if(!level)throw new Error('Adquira o estilo Black Leg primeiro.');
  if(action==='end-diable'||action==='end-enfer'){
   const effect=blacklegEffect(actor,action==='end-diable'?'diable':'enfer');if(effect)await actor.deleteEmbeddedDocuments('ActiveEffect',[effect.id]);return {ended:true};
  }
  let effect=null,budget=null,cost=0,exhaustion=actor.system.exhaustion,operation=null,sourceItem=null;
  if(action==='diable'){
   if(level<3)throw new Error('Diable Jambe exige Black Leg 3.');
   if(blacklegEffect(actor,'diable'))throw new Error('Diable Jambe já está ativo; encerre-o antes de ativar outra vez.');
   if(ifrit&&level<15)throw new Error('Ifrit Jambe exige Black Leg 15.');
   if(level<19)reserve(resources,'diable','Diable Jambe',3);
   if(ifrit)reserve(resources,'ifrit','Ifrit Jambe',level>=19?3:1);
   state.sequence=0;effect=blacklegEffectData(actor,'diable',{name:ifrit?'Ifrit Jambe':'Diable Jambe',ifrit});
  }else if(action==='enfer'){
   if(blacklegEffect(actor,'enfer'))throw new Error('Enfer de Flammes já está ativo.');
   if(level<10)throw new Error('Enfer de Flammes exige Black Leg 10.');
   if(context&&state.enferEncounter===context.encounter)throw new Error('Enfer de Flammes só pode ser usado uma vez por encontro.');
   reserve(resources,'enfer','Enfer de Flammes',level>=15?3:1);state.enferEncounter=context?.encounter??null;
   effect=blacklegEffectData(actor,'enfer',{name:'Enfer de Flammes · sem turnos normais; interrupções pela ficha'});
  }else if(action==='way'){
   if(level<5)throw new Error('Way of the Kick exige Black Leg 5.');
   if(level>=11)throw new Error('Overdrive é ativado pelo primeiro chute comum do turno.');
   if(!context?.isOwnTurn||state.wayEpoch===context.ownEpoch)throw new Error('Way of the Kick está disponível uma vez no seu turno.');
   budget=activationPlan(actor.system.combat.state,{context,category:'feature',activation:'bonus'});
   state.wayEpoch=context.ownEpoch;state.extraKicks=Math.floor(level/5);
  }else if(action==='stealth'){
   if(level<10)throw new Error('Stealth Walk exige Black Leg 10.');
   if(blacklegEffect(actor,'stealth'))throw new Error('Stealth Walk já está ativo.');
   const speeds=movementSpeeds(actor.system,[...actor.items],actor.statuses),counter=movementCounter(actor.system.combat.state,{context,speeds});
   if(counter.remaining<9)throw new Error('Stealth Walk exige 9 m de deslocamento disponível.');
   budget=movementCounterPlan(actor.system.combat.state,{context,speeds,amount:9});
   effect=blacklegEffectData(actor,'stealth',{name:'Stealth Walk · invisível',boundary:timedBoundary(game.combat,actor,{point:'start'}),seconds:6});effect.statuses=['invisible'];
  }else if(action==='kicker'){
   const plan=blacklegKicker(level,size);
   cost=plan.power;exhaustion=Math.min(6,exhaustion+plan.exhaustion);
  }else if(action==='parage'){
   const target=targetUUID?await fromUuid(targetUUID):null;
   if(!target||target.documentName!=='Actor'||target.type==='ship')throw new Error('Selecione a criatura que receberá Parage Shoot.');
   const dice=parageDice??blacklegParageDice(target);
   if(!Number.isInteger(dice)||dice<0||dice>1000)throw new Error('Informe uma quantidade inteira de dados entre 0 e 1000. Para ND fracionário, combine a quantidade com o Narrador.');
   sourceItem=actor.items.find(item=>item.system.identifier==='shoot'&&item.flags?.['oprpg-native']?.blacklegReviewed);
   if(!sourceItem)throw new Error('Adicione a característica Shoot deste estilo à ficha.');
   operation={name:'Parage Shoot · alvo voluntário',requestId,itemUUID:sourceItem.uuid,activityId:'primary',epoch:context?.globalEpoch??`time:${game.time.worldTime}`,targetActorUUID:target.uuid,rollData:structuredClone(actor.getRollData()),damageModifier:0,attack:null,activity:{activation:'other',attribute:blacklegPrimary(actor.system),damageFormula:dice?`${dice}d4`:'0',range:target.name},resolution:{kind:'utility',damageType:'bludgeoning',excludeCritical:true,blacklegParage:true},extraDamageComponents:[]};
  }else if(action==='pact'){
   if(!blacklegPact(actor)||typeof vocation!=='string'||vocation.length>500)throw new Error('Pacto Sagrado indisponível ou descrição da vocação inválida.');
   state.vocation=vocation.trim();const item=actor.items.find(item=>item.flags?.['oprpg-native']?.blacklegReviewed&&item.system.identifier==='pacto-sagrado');if(!item)throw new Error('Pacto Sagrado não está na ficha.');
   operation={requestId,itemUUID:item.uuid,activityId:'primary',epoch:context?.globalEpoch??`time:${game.time.worldTime}`,activity:{activation:'other',attribute:blacklegPrimary(actor.system),damageFormula:'',range:'Criaturas não hostis que experimentaram a vocação'},resolution:{kind:'save',saveAttribute:'will',saveDC:8+actor.system.proficiency.bonus+actor.system.attributes[blacklegPrimary(actor.system)].modifier,damageType:'psychic',onSave:'none',blacklegPact:true},extraDamageComponents:[]};
  }else if(action==='break-pact'){
   if(!blacklegPact(actor)||!confirmed)throw new Error('Confirme a remoção definitiva de Pacto Sagrado.');
   state.pactBroken=true;
  }else throw new Error('Característica Black Leg desconhecida.');
  if(actor.system.power.value<cost)throw new Error('PP insuficientes para Kicker.');
  // Create the effect first; roll it back if spending its resources fails.
  const created=effect?await actor.createEmbeddedDocuments('ActiveEffect',[effect]):[];
  try{await actor.update({'system.resources':resources,'system.power.value':actor.system.power.value-cost,'system.exhaustion':exhaustion,...(exhaustion===6?{'system.vitality.value':0}:{}),'flags.oprpg-native.blackleg':state,'flags.oprpg-native.operations':[...operations,requestId].slice(-128),'system.rest.shortEligible':false,'system.rest.startedAt':null,...(budget?{'system.combat.state':budget.state}:{}),...(operation?{'flags.oprpg-native.lastActivity':operation}:{})});}
  catch(error){if(created.length)await actor.deleteEmbeddedDocuments('ActiveEffect',created.map(effect=>effect.id));throw error;}
  if(action==='parage'){
   try{await deliverActivityCard(sourceItem,{operation,cost:{cost:0},sheetToken:authorized?issueSheetRollToken():null});}catch(error){return {committed:true,deliveryError:error.message,operation};}
   return {committed:true,requestId,operation};
  }
  const title=action==='pact'?'Pacto Sagrado':action.startsWith('kicker')?'Kicker':effect?.name??'Black Leg';
  const text=action==='kicker'?`Objeto/construção a até 6 m; ${cost} PP e ${blacklegKicker(level,size).exhaustion} nível(is) de exaustão. O Narrador aplica a destruição no mapa.`:action==='break-pact'?'Pacto Sagrado perdido definitivamente. Kicker permanece.':action==='pact'?'O Narrador resolve Vontade nos alvos que experimentaram a vocação.':effect?'Efeito ativado.':'Característica aplicada.';
  try{await postNauticalNotice(actor,{title,text,category:'feature',flags:{'oprpg-native':{actorUUID:actor.uuid,operation,requestId}}});}catch(error){return {committed:true,deliveryError:error.message,operation};}
  return {requestId,action,ifrit,operation,remaining:resources.filter(resource=>resource.id.startsWith('blackleg:'))};
 });
}

export function blacklegActivityPlan(item,activity,resolution,{context,options={},prepare=false}={}){
 const actor=item.actor,level=blacklegLevel(actor.system);let state=level?blacklegState(actor):null,extraCost=0,bonus=false;
 if(options.strike&&item.type==='technique'&&!item.flags?.['oprpg-native']?.blacklegReviewed){
  if(level<12||resolution.damageType!=='bludgeoning'||!actor.items.some(item=>item.flags?.['oprpg-native']?.blacklegReviewed&&item.system.identifier==='strike')||prepare)throw new Error('Strike exige técnica Contundente executada, auxiliar aprendida e Black Leg 12.');
  activity={...activity,damageFormula:swordsmanAddDice(activity.damageFormula,5)};extraCost=4;bonus=true;
 }
 if(!item.flags?.['oprpg-native']?.blacklegReviewed)return {activity,resolution,state,extraCost,bonus};
 if(level<(activity.blacklegMinimumLevel??item.system.levelRequirement))throw new Error('Nível de Black Leg abaixo do requisito.');
 if(item.flags['oprpg-native'].blacklegManual)throw new Error('Use Strike como melhoria na janela da técnica Contundente. O bônus e os 4 PP serão gastos junto com essa técnica.');
 if(prepare&&options.strike)throw new Error('Aplique Strike ao liberar a técnica preparada.');
 if(prepare)return {activity,resolution,state,extraCost};
 if(options.strike){
  if(level<12||item.type!=='technique'||resolution.damageType!=='bludgeoning'||!actor.items.some(item=>item.flags?.['oprpg-native']?.blacklegReviewed&&item.system.identifier==='strike'))throw new Error('Strike exige a auxiliar aprendida, Black Leg 12 e técnica de dano Contundente.');
  activity={...activity,damageFormula:swordsmanAddDice(activity.damageFormula,5)};extraCost=4;bonus=true;
 }
 if(resolution.blacklegParry){
  const points=options.parryPoints??0;if(!Number.isInteger(points)||points<0||points>6)throw new Error('Parry Shot permite de 0 a 6 PP adicionais.');
  const incoming=[...game.actors].map(actor=>actor.getFlag('oprpg-native','lastActivity')).find(operation=>operation?.requestId===options.against);
  if(options.against&&options.against!=='manual'&&!incoming)throw new Error('Atividade recebida não encontrada.');
  extraCost+=points;resolution={...resolution,blacklegParryDice:8+2*points,blacklegAgainst:options.against??'manual'};
 }
 if(blacklegKick(item)){
  const mode=options.mode??'normal';
  if(mode==='extra'){
   if(level<5||blacklegExtraKicks(state,context)<1)throw new Error('Sem chutes adicionais disponíveis neste turno.');
   state.extraKicks--;activity={...activity,activation:'other'};
  }else if(mode==='parry-counter'){
   const counter=blacklegParryCounter(state,context);
   if(!counter||counter.sourceUUID!==options.targetActorUUID)throw new Error('Parry Shot exige um contra-ataque imediato contra a criatura que causou o dano.');
   counter.used=true;activity={...activity,activation:'other'};
  }else if(mode==='enfer'){
   if(!blacklegEffect(actor,'enfer'))throw new Error('Ative Enfer de Flammes para interromper na área.');
   activity={...activity,activation:'other'};resolution={...resolution,secondarySaveAttribute:'constitution',blacklegEnferStop:true};
  }else if(mode!=='normal')throw new Error('Modo de chute desconhecido.');
  if(mode==='normal'&&level>=11&&context?.isOwnTurn&&state.wayEpoch!==context.ownEpoch){state.wayEpoch=context?.ownEpoch??null;state.extraKicks=Math.floor(level/5)+2;}
  const ifrit=blacklegEffect(actor,'diable')?.flags['oprpg-native'].blackleg.ifrit;
  if(options.ifrit&&options.ifrit!=='none'&&ifrit){
   if(!['advantage','burn'].includes(options.ifrit))throw new Error('Escolha uma melhoria válida de Ifrit Jambe.');
   bonus=true;if(options.ifrit==='advantage')resolution={...resolution,blacklegAdvantage:true};else resolution={...resolution,blacklegBurnSave:true};
  }
  if(options.spectre&&options.spectre!=='none'){
   if(level<14||!['area','push','reach'].includes(options.spectre))throw new Error('Spectre exige Black Leg 14 e uma opção válida.');
   if(options.spectre==='area'){
    activity={...activity,damageFormula:activity.blacklegBaseDamage,range:'Todas as criaturas a até 1,5 m'};resolution={...resolution,blacklegSpectre:true,addAttributeToDamage:false,blacklegBurnSave:false,blacklegEnferStop:false,secondarySaveAttribute:null,push:0};
   }else if(options.spectre==='push')resolution={...resolution,push:3};else activity={...activity,range:'Corpo a corpo · 3 m + aumentos de alcance ativos'};
  }
 }
 return {activity,resolution,state,extraCost,bonus};
}
export function blacklegCreditPlan(actor,leg,options){
 if(!options.credit||options.credit==='none')return;
 const state=leg.state??blacklegState(actor),credit=blacklegCredit(actor);
 if(options.credit==='upgrade')leg.creditUpgrade=true;else leg.creditActivation=true;
 state.diableCredit={...credit,used:true};leg.state=state;
}
export async function blacklegActivityEffect(item,operation){
 const stealth=blacklegEffect(item.actor,'stealth');if(stealth&&operation.resolution.kind==='attack')await item.actor.deleteEmbeddedDocuments('ActiveEffect',[stealth.id]);
 if(operation.resolution.blacklegGeppo){const boundary=timedBoundary(game.combat,item.actor,{point:'start'});await item.actor.createEmbeddedDocuments('ActiveEffect',[blacklegEffectData(item.actor,'geppo',{name:'Geppo · voo até o próximo turno',seconds:6,boundary})]);}
 if(operation.resolution.blacklegParry){
  const roll=await new Roll(operation.resolution.blacklegParryDice+'d8').evaluate();
  await item.actor.createEmbeddedDocuments('ActiveEffect',[blacklegEffectData(item.actor,'parry',{name:'Parry Shot · redução '+roll.total,seconds:6,boundary:timedBoundary(game.combat,item.actor,{point:'start'}),reduction:roll.total,against:operation.resolution.blacklegAgainst})]);
  try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:item.actor}),flavor:'Parry Shot · redução para a atividade recebida'});}catch{}
 }
}
export function blacklegSheetContext(actor){
 const level=blacklegLevel(actor.system);if(!level)return null;
 const state=blacklegState(actor),context=combatContext(game.combat,actor);
 const remaining=(key,max)=>{const resource=actor.system.resources.find(resource=>resource.id==='blackleg:'+key);return `${resource?Math.min(max,resource.value+Math.max(0,max-resource.max)):max} / ${max}`;};
 const uses=[];if(level>=3)uses.push('Diable: '+(level>=19?'ilimitado':remaining('diable',3)));if(level>=15)uses.push('Ifrit: '+remaining('ifrit',level>=19?3:1));if(level>=10)uses.push('Enfer: '+remaining('enfer',level>=15?3:1));
 return {level,primary:blacklegPrimary(actor.system)==='dexterity'?'Destreza':'Força',uses:uses.join(' · '),flames:blacklegEffect(actor,'diable')?.name??'Chamas apagadas',enfer:Boolean(blacklegEffect(actor,'enfer')),extraKicks:blacklegExtraKicks(state,context)};
}
