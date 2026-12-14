import {classParameter} from './class-effects.mjs';
import {actorCommand} from './services.mjs';
import {combatContext} from './combat-rules.mjs';
import {guerrilheiroLevel,guerrilheiroPrimary,guerrilheiroState,guerrilheiroEffect,poMaximum,PO_ID,activeAptitude,specialNames,guerrilheiroArea,guerrilheiroHiddenRange} from './guerrilheiro-rules.mjs';
import {timedBoundary} from './lifecycle.mjs';
import {savingThrow,savingThrowInside} from './target-resolution.mjs';
export function setGuerrilheiroWielding(actor,weapons){
 return actorCommand(actor,async()=>{
  if(!actor.isOwner||!guerrilheiroLevel(actor.system))throw new Error('Escolha uma ficha de Guerrilheiro sob seu controle.');
  if(!Array.isArray(weapons)||new Set(weapons.map(entry=>entry.id)).size!==weapons.length)throw new Error('Lista de armas inválida.');
  const changes=weapons.map(entry=>{const item=actor.items.get(entry.id);if(item?.type!=='weapon'||item.system.identifier==='guerrilheiro-corporal'||!Number.isInteger(entry.count)||entry.count<0||entry.count>item.system.equipment.quantity)throw new Error('A quantidade empunhada deve estar entre zero e o estoque da arma.');return {_id:item.id,'system.equipment.equipped':entry.count>0,'flags.oprpg-native.wieldedCount':entry.count};});
  return changes.length?actor.updateEmbeddedDocuments('Item',changes):[];
 });
}
export function orderResource(resources,system){let row=resources.find(row=>row.id===PO_ID);if(!row){row={id:PO_ID,name:'Pontos de Ordem',value:0,max:poMaximum(system),recovery:'none',source:'guerrilheiro'};resources.push(row);}row.max=poMaximum(system);row.value=Math.min(row.max,row.value);return row;}
function reserve(resources,key,name,max,recovery){let row=resources.find(row=>row.id==='guerrilheiro:'+key);if(!row){row={id:'guerrilheiro:'+key,name,value:max,max,recovery,source:'guerrilheiro'};resources.push(row);}if(row.value<1)throw new Error(name+': sem usos disponíveis.');row.value--;return row;}
export function guerrilheiroEffectData(actor,kind,{name=kind,seconds=60,boundary=null,...data}={}){return {name,img:'icons/skills/melee/weapons-crossed-swords-purple.webp',system:{changes:[]},duration:{value:seconds,units:'seconds'},start:foundry.documents.ActiveEffect.getEffectStart(),flags:{'oprpg-native':{guerrilheiro:{kind,until:game.time.worldTime+seconds,...(boundary?{boundary}:{}),...data}}}};}
export function guerrilheiroPlan(item,activity,resolution,resources,options={}){
 const actor=item.actor,level=guerrilheiroLevel(actor.system);let extraCost=0,exhaustion=0,advantage=false;
 if(!level)return {activity,resolution,resources,extraCost,exhaustion,advantage};
 if(item.flags?.['oprpg-native']?.guerrilheiroReviewed&&level<(activity.guerrilheiroMinimumLevel??item.system.levelRequirement))throw new Error('Nível de Guerrilheiro insuficiente para esta técnica.');
 if(item.type==='technique'){
  const selected=options.special??[];if(!Array.isArray(selected)||new Set(selected).size!==selected.length||selected.length>2)throw new Error('Escolha até dois efeitos diferentes de Especialista em Combate.');
  for(const key of selected)if(!Object.hasOwn(specialNames,key)||!actor.items.some(item=>item.system.identifier==='guerrilheiro-special-'+key))throw new Error('Efeito de Especialista em Combate não aprendido.');
  if(selected.length===2)reserve(resources,'combinar','Combinar efeitos de Especialista',3,'shortOrLong');
  const grade=activity.guerrilheiroGrade??item.system.grade;
  if(selected.includes('escondida'))activity=guerrilheiroHiddenRange(activity);
  if(selected.includes('insistente')){advantage=resolution.kind==='attack';if(resolution.kind==='save'&&guerrilheiroArea(activity))resolution={...resolution,onSave:'half',guerrilheiroIgnoreEvasion:true};}
  if(selected.includes('otimizada')){if(grade>4)throw new Error('Técnica Otimizada alcança até o 4º grau.');let free=resources.find(row=>row.id==='guerrilheiro:otimizada');if(!free){free={id:'guerrilheiro:otimizada',name:'Técnica Otimizada · uso sem exaustão',value:1,max:1,recovery:'long',source:'guerrilheiro'};resources.push(free);}if(free.value)free.value--;else exhaustion=1;resolution={...resolution,maximizeDamage:true};}
  if(selected.includes('veloz')){if(grade>3||activity.activation!=='powerful')throw new Error('Técnica Veloz exige técnica de ação poderosa de até 3º grau.');extraCost+=Math.floor(grade/2);}
  resolution={...resolution,guerrilheiroSpecial:selected};
 }
 if(item.type==='weapon'){
  const soru=guerrilheiroEffect(actor,'soru');advantage||=Boolean(guerrilheiroEffect(actor,'seiretsu')||soru&&!soru.flags['oprpg-native'].guerrilheiro.attackUsed);
  if(options.transposition){if(!activeAptitude(actor,item).includes('transposicao'))throw new Error('Ative uma aptidão com Transposição para esta arma.');const die=activity.damageFormula.match(/^(\d+)d(\d+)$/);activity={...activity,damageFormula:die?`${Number(die[1])+1}d${die[2]}`:activity.damageFormula,range:'Todas as criaturas a até 1,5 m'};resolution={...resolution,addAttributeToDamage:false,excludeCritical:true,guerrilheiroTransposition:true};}
 }
 return {activity,resolution,resources,extraCost,exhaustion,advantage};
}
export async function guerrilheiroActivityEffect(item,operation){
 const actor=item.actor,kind=operation.resolution.guerrilheiroSelf;
 if(kind){const old=guerrilheiroEffect(actor,kind);if(old)await actor.deleteEmbeddedDocuments('ActiveEffect',[old.id]);await actor.createEmbeddedDocuments('ActiveEffect',[guerrilheiroEffectData(actor,kind,{name:item.name,seconds:kind==='seiretsu'?60:6,boundary:kind==='seiretsu'?null:timedBoundary(game.combat,actor,{point:'start'})})]);}
 if(operation.resolution.guerrilheiroReckless&&operation.attack&&game.combat?.started)await actor.update({'flags.oprpg-native.guerrilheiro':{...guerrilheiroState(actor),recklessTurn:operation.epoch}});
 // Soru's speed lasts the whole turn; only its first-attack advantage is consumed.
 if(item.type==='weapon'){const soru=guerrilheiroEffect(actor,'soru');if(soru)await soru.update({'flags.oprpg-native.guerrilheiro.attackUsed':true});}
}
async function rollToChat(actor,formula,label){const roll=await new Roll(formula).evaluate();try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:label});}catch{}return roll;}
export async function regenerateSoldierInside(actor,epoch=null){
 if(!guerrilheiroEffect(actor,'super')||actor.system.vitalityState.dead||actor.system.vitality.value<=0)return;
 const state=guerrilheiroState(actor);if(epoch&&state.regenerationEpoch===epoch)return;state.regenerationEpoch=epoch;
 const hp=await rollToChat(actor,classParameter(actor,'guerrilheiro','super-soldado','regenerationHP','12d10'),'Super Soldado · PV'),pp=await rollToChat(actor,classParameter(actor,'guerrilheiro','super-soldado','regenerationPP','4d6'),'Super Soldado · PP');await actor.update({'system.vitality.value':Math.min(actor.system.vitality.max,actor.system.vitality.value+hp.total),'system.power.value':Math.min(actor.system.power.max,actor.system.power.value+pp.total),'flags.oprpg-native.guerrilheiro':state});
}
export async function synchronizeGuerrilheiroInside(actor,combat){
 const level=guerrilheiroLevel(actor.system);if(level<6)return;
 const state=guerrilheiroState(actor),encounter=combat?.started&&combat.turns.some(turn=>turn.actor?.uuid===actor.uuid)?combat.id:null;
 if(state.encounter===encounter)return;state.encounter=encounter;
 const resources=structuredClone(actor.system.resources),po=orderResource(resources,actor.system);po.value=encounter&&level>=15?3:0;
 for(const row of resources)if(['guerrilheiro:ordem-recuperacao','guerrilheiro:galaxy'].includes(row.id))row.value=row.max;
 await actor.update({'system.resources':resources,'flags.oprpg-native.guerrilheiro':state});
}
export function performGuerrilheiro(actor,action,{aptitude='',unarmed=[],safeStep=false,reckless=false,targetUUID=null,targets=[],mode='damage',amount=1,requestId=foundry.utils.randomID()}={}){
 return actorCommand(actor,async()=>{
  if(!actor.isOwner)throw new Error('Sem permissão sobre esta ficha.');
  const level=guerrilheiroLevel(actor.system);if(!level&&action!=='support-die')throw new Error('Adquira Guerrilheiro primeiro.');
  const operations=actor.getFlag('oprpg-native','operations')??[];if(operations.includes(requestId))return {duplicate:true};
  const context=combatContext(game.combat,actor);
  const state=guerrilheiroState(actor),resources=structuredClone(actor.system.resources),po=level>=6?orderResource(resources,actor.system):null;let effect=null,roll=null;
  const target=targetUUID?await fromUuid(targetUUID):actor;
  if(target?.documentName!=='Actor'||!target.isOwner||target.type==='ship')throw new Error('Selecione uma criatura sob seu controle ou peça ao Narrador para aplicar.');
  if(action==='aptitude'){
   const {learnedAptitudes,effectNames}=await import('./guerrilheiro-rules.mjs');
   if(aptitude&&!learnedAptitudes(actor).includes(aptitude)&&!(aptitude==='suprema'&&level>=11))throw new Error('Aptidão não aprendida.');
   if(!Array.isArray(unarmed)||new Set(unarmed).size!==unarmed.length||unarmed.length>(level>=11?3:level>=5?2:1)||unarmed.some(key=>!Object.hasOwn(effectNames,key)))throw new Error('Escolha efeitos desarmados diferentes dentro do limite do nível.');
   Object.assign(state,{aptitude,unarmed,safeStep:Boolean(safeStep),reckless:Boolean(reckless)});
  }else if(action==='encounter'){if(context)throw new Error('O encontro atual já acompanha os Pontos de Ordem e os usos automaticamente.');if(!po)throw new Error('Ordens Táticas exige nível 6.');po.value=level>=15?3:0;for(const row of resources)if(['guerrilheiro:ordem-recuperacao','guerrilheiro:galaxy'].includes(row.id))row.value=row.max;
  }else if(action==='order-point'){if(!po)throw new Error('Ordens Táticas exige nível 6.');po.value=Math.min(po.max,po.value+1);
  }else if(action==='spend-order'){if(level<11||!po||!Number.isInteger(amount)||amount<1||po.value<amount)throw new Error('Pontos de Ordem insuficientes.');po.value-=amount;
  }else if(action==='order-recover'){
   if(level<6||!['power','vitality'].includes(mode))throw new Error('Escolha PV ou PP para a ordem.');reserve(resources,'ordem-recuperacao','Ordens · recuperação em vez de PO',5,'none');roll=await rollToChat(actor,mode==='power'?'2d10':'5d10','Ordem cumprida · '+(mode==='power'?'PP':'PV'));await target.update({['system.'+mode+'.value']:Math.min(target.system[mode].max,target.system[mode].value+roll.total)});
  }else if(action==='tactical'){
   if(level<14)throw new Error('Ação Tática exige nível 14.');
   const round=context?`${context.encounter}:${context.round}`:null;
   if(round&&state.tacticalRound===round)throw new Error('Ação Tática só pode ser usada uma vez por rodada.');
   reserve(resources,'tactical','Ação Tática',3,'long');
   state.tacticalRound=round;
  }else if(action==='super'){
   if(level<19)throw new Error('Super Soldado exige nível 19.');if(guerrilheiroEffect(actor,'super'))throw new Error('Super Soldado já está ativo.');reserve(resources,'super','Super Soldado',1,'shortOrLong');effect=guerrilheiroEffectData(actor,'super',{name:'Super Soldado',seconds:300});
  }else if(action==='end-super'){const current=guerrilheiroEffect(actor,'super');if(current)await actor.deleteEmbeddedDocuments('ActiveEffect',[current.id]);if(actor.system.exhaustion>=6)await actor.update({'system.vitality.value':0});
  }else if(action==='regenerate'){if(context)throw new Error('Em combate, Super Soldado recupera PV e PP automaticamente no início do seu turno.');await regenerateSoldierInside(actor);return {action};
  }else if(action==='galaxy'){
   if(level<11)throw new Error('Galaxy Revolution exige nível 11.');reserve(resources,'galaxy','Galaxy Revolution',1,'none');
   const recipients=[...new Set([actor.uuid,...targets])];for(const uuid of recipients){const recipient=await fromUuid(uuid);if(!recipient?.isOwner||recipient.type==='ship')throw new Error('Os aliados devem estar sob seu controle ou do Narrador.');}
   for(const uuid of recipients){const recipient=await fromUuid(uuid);await recipient.update({'system.power.value':Math.min(recipient.system.power.max,recipient.system.power.value+Math.ceil(recipient.system.power.max/2))});}
  }else if(action==='potential'){
   if(level<7||!['damage','incoming','outgoing'].includes(mode))throw new Error('Escolha um efeito de Potencializador.');if(amount!==0&&amount!==1)throw new Error('Potencializador custa 1 PO em acerto normal ou zero no crítico.');if(po.value<amount)throw new Error('Pontos de Ordem insuficientes.');po.value-=amount;
   effect=guerrilheiroEffectData(target,'potential-'+mode,{name:'Potencializador',seconds:6,boundary:timedBoundary(game.combat,actor,{point:'start'}),sourceUUID:actor.uuid});
  }else if(action==='support'){
   if(!['conselho','comando'].includes(mode))throw new Error('Apoio desconhecido.');const last=actor.getFlag('oprpg-native','lastActivity');if(last?.resolution.guerrilheiroSupport!==mode)throw new Error('Use a técnica auxiliar para pagar os PP antes de distribuir seus dados.');
   state.supportRecipients??={};const recipients=state.supportRecipients[last.requestId]??[],limit=mode==='comando'?5:1;if(recipients.includes(target.uuid)||recipients.length>=limit)throw new Error('Dados já entregues a este alvo ou limite desta utilização atingido.');
   effect=guerrilheiroEffectData(target,mode,{name:mode==='conselho'?'Conselho Precioso · d4':'Comando · 6d6',seconds:mode==='comando'?60:6,boundary:mode==='comando'?null:timedBoundary(game.combat,target,{point:'end',next:target.uuid!==actor.uuid}),dice:mode==='comando'?6:1});state.supportRecipients={[last.requestId]:[...recipients,target.uuid]};
  }else if(action==='support-die'){
   const current=guerrilheiroEffect(actor,mode),data=current?.flags['oprpg-native'].guerrilheiro;if(!data?.dice)throw new Error('Sem dados de apoio disponíveis.');roll=await rollToChat(actor,mode==='comando'?'1d6':'1d4',current.name+' · adicionar à jogada / CR');if(data.dice===1)await actor.deleteEmbeddedDocuments('ActiveEffect',[current.id]);else await current.update({'flags.oprpg-native.guerrilheiro.dice':data.dice-1});
  }else if(action==='refund'){
   const last=actor.getFlag('oprpg-native','lastActivity');if(!last?.resolution.guerrilheiroSpecial?.includes('cirurgica')||state.refunded===last.requestId)throw new Error('A última técnica deve usar Cirúrgica e ainda não ter sido reembolsada.');state.refunded=last.requestId;await actor.update({'system.power.value':Math.min(actor.system.power.max,actor.system.power.value+(last.guerrilheiroPaid??0))});
  }else throw new Error('Ação do Guerrilheiro desconhecida.');
  const created=effect?await target.createEmbeddedDocuments('ActiveEffect',[effect]):[];
  try{await actor.update({'system.resources':resources,'flags.oprpg-native.guerrilheiro':state,'flags.oprpg-native.operations':[...operations,requestId].slice(-128)});}catch(error){if(created.length)await target.deleteEmbeddedDocuments('ActiveEffect',created.map(effect=>effect.id));throw error;}
  if(action==='potential'){const result=await (target.uuid===actor.uuid?savingThrowInside:savingThrow)(target,'constitution',8+actor.system.proficiency.bonus+actor.system.attributes[guerrilheiroPrimary(actor.system)].modifier);if(!result.success){const stunned=guerrilheiroEffectData(target,'potential-stunned',{name:'Potencializador · Atordoado',boundary:timedBoundary(game.combat,actor,{point:'start'}),seconds:6});stunned.statuses=['stunned'];await target.createEmbeddedDocuments('ActiveEffect',[stunned]);}}
  return {action,roll,resources};
 });
}
