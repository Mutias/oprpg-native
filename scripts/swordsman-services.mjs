import {DAMAGE_TYPES} from './engine.mjs';
import {actorCommand} from './services.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
import {combatContext,activationPlan} from './combat-rules.mjs';
import {timedBoundary,lifecycleOf,canConcentrate} from './lifecycle.mjs';
import {SWORDSMAN,POSTURES,swordsmanLevel,swordsmanState,swordsmanLearned,swordsmanPosture,swordsmanWielded,swordsmanPrimary,swordsmanEffect,swordsmanKokuto,cuttingWeapon,stolenSwordTechnique,swordTechnique,swordsmanRestEpoch} from './swordsman-rules.mjs';
export function swordReserve(resources,key,name,max,recovery='long'){
  const id=`espadachim:${key}`;let resource=resources.find(value=>value.id===id);
  if(!resource){resource={id,name,value:max,max,recovery,source:SWORDSMAN};resources.push(resource);}
  if(resource.max!==max){resource.value=Math.min(max,resource.value+Math.max(0,max-resource.max));resource.max=max;}
  if(resource.value<1)throw new Error(`${name}: sem usos disponíveis.`);resource.value--;return resource;
}
export function swordEffectData(actor,kind,{name=kind,seconds=null,boundary=null,startBoundary=null,statuses=[],changes=[],concentrationId=null,...extra}={}){
  return {name,img:'icons/skills/melee/weapons-crossed-swords-purple.webp',statuses,system:{changes},...(seconds!==null?{duration:{value:seconds,units:'seconds'},start:foundry.documents.ActiveEffect.getEffectStart()}:{}),flags:{'oprpg-native':{swordsman:{kind,...(seconds!==null?{until:game.time.worldTime+seconds}:{}),boundary,startBoundary,...extra},...(concentrationId?{concentrationSource:actor.uuid,concentrationId}:{})}}};
}
function requireFeature(actor,id,level=1){const gifted=actor.items.find(item=>item.system.identifier===id&&item.getFlag?.('oprpg-native','masteryGift')==='aptidao-sensorial');if(gifted&&swordsmanLearned(actor,id))return gifted;if(swordsmanLevel(actor.system)<level||!swordsmanLearned(actor,id))throw new Error('Esta característica não foi aprendida ou seu nível é insuficiente.');return actor.items.find(item=>item.system.identifier===id&&item.system.tags?.includes(`style:${SWORDSMAN}`));}
function once(state,key,epoch){if(state[key]===epoch)throw new Error('Esta característica já foi usada nesta janela.');state[key]=epoch;}
export async function performSwordsman(actor,action,options={}){
 const requestId=options.requestId??foundry.utils.randomID();
 return actorCommand(actor,async()=>{
  if((actor.getFlag('oprpg-native','operations')??[]).includes(requestId))return {duplicate:true};
  const level=swordsmanLevel(actor.system),context=combatContext(game.combat,actor),epoch=context?.globalEpoch??`time:${game.time.worldTime}`,state=swordsmanState(actor),resources=structuredClone(actor.system.resources),updates={};
  let item,cost=0,activation='other',effect=null,operation=null;
  const feature=(id,min=1)=>item=requireFeature(actor,id,min);
  const followup=(formula,extra={})=>({activity:{attribute:swordsmanPrimary(actor.system),damageFormula:formula,range:'Alvo da característica'},resolution:{kind:'utility',damageType:'slashing',excludeCritical:true,...extra}});
  if(['provoke','counter','focus','never'].includes(action)&&!swordsmanWielded(actor).length)throw new Error('Empunhe ao menos uma arma cortante.');
  if(action==='feint'){
   feature('movimento-enganador');
   if(state.encounter!==(context?.encounter??null)){state.encounter=context?.encounter??null;state.freeFeints=0;}
   state.freeFeints??=0;
   if(options.free){if(state.freeFeints>=3)throw new Error('Os três usos gratuitos disponíveis já foram gastos.');state.freeFeints++;}else activation='reaction';
   effect=swordEffectData(actor,'feint',{name:'Movimento Enganador · ataques comuns com desvantagem',boundary:timedBoundary(game.combat,actor,{point:'start'})});
   state.feintSlow={start:timedBoundary(game.combat,actor,{point:'start'}),end:timedBoundary(game.combat,actor,{point:'end'})};
  }else if(action==='provoke'){
   feature('golpe-provocativo');cost=1;
   operation=followup('',{swordsmanEffect:{kind:'provoked',name:'Golpe Provocativo · ataques comuns contra terceiros com desvantagem',sourceUUID:actor.uuid,point:'end'}});
  }else if(action==='focus'){
   feature('golpe-concentrado');cost=1;operation=followup(level>=11?'2d10':'1d10');
  }else if(action==='never'){
   feature('nunca-recuar');cost=1;
   if(!Object.hasOwn(DAMAGE_TYPES,options.damageType))throw new Error('Selecione o tipo do dano recebido.');
   const roll=await new Roll('1d6').evaluate();
   operation=followup('',{kind:'save',saveAttribute:'constitution',saveDC:8+actor.system.proficiency.bonus+actor.system.attributes[swordsmanPrimary(actor.system)].modifier,onSave:'none',swordsmanEffect:{kind:'no-bonus-reaction',name:'Nunca Recuar · sem ações bônus e reações',point:'end',onlyOnFailure:true}});
   operation.note=`Ataque manual: acrescente ${roll.total} de dano ${DAMAGE_TYPES[options.damageType]} ao dano original antes de aplicar reduções. Resolva a salvaguarda do atacante depois do dano. Para ataques do sistema, use Nunca Recuar no painel Resolver atividade, que reúne e aplica o dano automaticamente.`;
  }else if(action==='cross'){
   feature('nitoryu');operation=followup(level>=11?'3d6':'2d6');operation.activity.range='Outras criaturas a até 1,5 m do alvo original';
  }else if(action==='mantle'){
   feature('hattoryu');if(!swordsmanPosture(actor,'hattoryu'))throw new Error('Ative Hattoryu para usar Manto.');
   operation=followup(`1d${level>=17?12:level>=13?10:level>=9?8:level>=5?6:4}`);operation.activity.range='Atacante a até 1,5 m';
  }else if(action==='move-four'||action==='move-six'){
   const id=action==='move-four'?'yontoryu':'rokutoryu';feature(id);if(!swordsmanPosture(actor,id))throw new Error('Ative a postura correspondente para usar o movimento.');
   operation=followup('');operation.activity.range='Movimento adicional de 3 m';operation.note=id==='yontoryu'?'Não provoca ataques de oportunidade da criatura atingida.':'Não provoca ataques de oportunidade.';
  }else if(action==='cling'){
   feature('rokutoryu');if(!swordsmanPosture(actor,'rokutoryu')||!canConcentrate(actor))throw new Error('Rokutoryu e concentração são necessários.');
   if(lifecycleOf(actor).concentration)throw new Error('Encerre a concentração atual antes de se fixar à superfície.');
   effect=swordEffectData(actor,'cling',{name:'Rokutoryu · superfície vertical',seconds:60,concentrationId:requestId});updates['flags.oprpg-native.lifecycle']={...lifecycleOf(actor),concentration:{id:requestId,itemUUID:item.uuid,name:item.name}};
  }else if(action==='containment'){
   feature('consciencia-expandida',6);if(!swordsmanWielded(actor).length)throw new Error('Empunhe uma arma cortante.');
   const target=options.targetUUID?await fromUuid(options.targetUUID):null;
   operation=followup('');operation.note=target?`Corte de Contenção contra ${target.name}: ataque comum sem causar dano reduz o deslocamento do alvo pela metade.`:'Corte de Contenção: ataque comum sem causar dano reduz o deslocamento do alvo pela metade.';
  }else if(action==='world'){
   feature('consciencia-expandida',2);if(!swordsmanWielded(actor).length)throw new Error('Empunhe uma arma cortante.');
   const sizes={small:[2,0,0,0],medium:[6,1,0,0],large:[13,2,1,30],immense:[16,3,1,60]},rule=sizes[options.size];if(!rule||level<rule[0])throw new Error('Tamanho acima da capacidade atual.');
   if(swordsmanKokuto(actor)){activation='bonus';state.worldPreparation=null;operation=followup('');operation.note='Corte Negro: corte concluído, sem PP, exaustão ou preparação. O Narrador representa o corte no objeto ou construção.';}
   else{cost=rule[1];updates['system.exhaustion']=Math.min(6,actor.system.exhaustion+rule[2]);state.worldPreparation=null;operation=followup('');operation.note='Cortar Mundos concluído. O Narrador representa o corte completo no objeto ou construção.';}
  }else if(action==='honor-power'){
   feature('honra-de-um-espadachim',5);swordReserve(resources,'honor-power','Honra · recuperar PP',1,'shortOrLong');updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+actor.system.proficiency.bonus);
  }else if(action==='demon'){
   feature('aura-demoniaca',14);if(swordsmanEffect(actor,'demon'))throw new Error('Aura Demoníaca já está ativa.');
   if(!swordsmanWielded(actor).length||!Object.hasOwn(POSTURES,options.posture)||!swordsmanLearned(actor,options.posture))throw new Error('Empunhe uma arma cortante e selecione uma postura aprendida.');
   activation='bonus';cost=6;swordReserve(resources,'demon','Aura Demoníaca',2);state.demonicPosture=options.posture;effect=swordEffectData(actor,'demon',{name:'Aura Demoníaca',seconds:60});
  }else if(action==='rupture'){
   feature('aura-demoniaca',14);if(!swordsmanEffect(actor,'demon'))throw new Error('Ruptura da Guarda exige Aura Demoníaca ativa.');operation=followup('',{swordsmanEffect:{kind:'rupture',name:'Ruptura da Guarda · −2 CR',point:'start',sourceBoundary:true,sourceUUID:actor.uuid}});
  }else if(action==='reflect'){
   feature('kiri-shigure');const reflected=state.reflection;if(!reflected||reflected.used)throw new Error('Resolva Kiri Shigure para registrar o dano disponível para reflexão.');
   reflected.used=true;const components=reflected.components??[{type:reflected.type,amount:reflected.damage}];operation=followup(String(components[0]?.amount??0),{kind:'save',damageType:components[0]?.type??'slashing',saveAttribute:'dexterity',saveDC:8+actor.system.proficiency.bonus+actor.system.attributes[swordsmanPrimary(actor.system)].modifier,onSave:'half',...(reflected.deflect?{masteryMaximumTargets:1,reflectedAttacker:reflected.sourceUUID,techniqueTarget:true}:{})});operation.extraDamageComponents=components.slice(1).map(value=>({formula:String(value.amount),type:value.type,label:'Reflexão · dano adicional'}));operation.activity.range=reflected.range??(reflected.deflect?'Somente atacante original, visível a até 9 m':'Cone de 6 m à frente');
  }else if(action==='rhino'){
   feature('aura-rinoceronte',6);cost=4;effect=swordEffectData(actor,'rhino',{name:'Fôlego Imparável · ignorar efeitos de exaustão até nível 5',seconds:300});
  }else if(action==='rhino-rest'){
   feature('aura-rinoceronte',6);cost=8;state.rhinoRest=swordsmanRestEpoch(actor);updates['system.exhaustion']=Math.max(0,actor.system.exhaustion-1);
  }else if(action==='ogre'){
   feature('aura-ogro',6);
   activation='bonus';cost=2;if(options.effectId){const target=actor.effects.get(options.effectId);if(!target)throw new Error('Efeito não encontrado.');updates.removeEffect=target.id;}else if(options.status&&actor.statuses.has(options.status))updates.removeStatus=options.status;else throw new Error('Selecione uma condição ou efeito negativo presente na ficha.');
  }else if(action==='wolf'){
   feature('aura-lobo',6);const previous=actor.getFlag('oprpg-native','lastActivity');if(!previous||previous.swordsman?.type!=='technique')throw new Error('Execute a técnica cujo gasto será ajustado.');
   once(state,'wolfRequest',previous.requestId);const paid=previous.swordsman.paid??0,newCost=Math.max(1,(previous.activity.swordsmanGrade??actor.items.find(item=>item.uuid===previous.itemUUID)?.system.grade??1)-1);if(paid<=newCost)throw new Error('A troca não reduz o gasto desta técnica.');updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+paid-newCost);
  }else if(action==='prepare-techniques'){
   feature('roubar-tecnicas',10);
   const ids=options.techniques??[];if(ids.length>2||new Set(ids).size!==ids.length||ids.some(id=>{const item=actor.items.get(id);return !item||item.type!=='technique'||stolenSwordTechnique(item)||!swordTechnique(item);}))throw new Error('Escolha até duas técnicas de combate próprias com arma cortante.');state.preparedTechniques=ids;state.preparedRest=swordsmanRestEpoch(actor);
  }else if(action==='kokuto'){
   feature('espada-lendaria',19);const weapon=actor.items.get(options.weaponId);if(!cuttingWeapon(weapon))throw new Error('Selecione uma arma cortante da ficha.');if(state.kokuto&&state.kokuto!==weapon.id)throw new Error('A Kokuto já foi escolhida. O Narrador precisa revisar a escolha para substituir a arma.');state.kokuto=weapon.id;
  }else throw new Error('Característica de Espadachim desconhecida.');
  if(!item)throw new Error('Fonte da característica não encontrada.');
  if(cost>actor.system.power.value)throw new Error(`PP insuficientes: precisa de ${cost}.`);
  if(updates['system.exhaustion']>=6)updates['system.vitality.value']=0;
  if(options.honorReaction){if(state.honorReaction)state.honorReaction.used=true;activation='other';}
  const budget=activationPlan(actor.system.combat.state,{context,category:'feature',activation,countsAsTechnique:false});if(activation!=='other')state.worldPreparation=null;
  const removeEffect=updates.removeEffect,removeStatus=updates.removeStatus;delete updates.removeEffect;delete updates.removeStatus;
  if(operation){operation={...operation,requestId,epoch,itemUUID:item.uuid,activityId:'primary',extraDamageComponents:operation.extraDamageComponents??[],activity:{...operation.activity,activation}};updates['flags.oprpg-native.lastActivity']=operation;}
  Object.assign(updates,{'system.resources':resources,'system.combat.state':budget.state,'system.power.value':updates['system.power.value']??actor.system.power.value-cost,'flags.oprpg-native.swordsman':state,'flags.oprpg-native.operations':[...(actor.getFlag('oprpg-native','operations')??[]),requestId].slice(-128)});
  const created=effect?await actor.createEmbeddedDocuments('ActiveEffect',[effect]):[];
  try{await actor.update(updates);}catch(error){if(created.length)await actor.deleteEmbeddedDocuments('ActiveEffect',created.map(effect=>effect.id));throw error;}
  if(removeEffect)await actor.deleteEmbeddedDocuments('ActiveEffect',[removeEffect]);if(removeStatus)await actor.toggleStatusEffect(removeStatus,{active:false});
  const lines=[
    `${cost} PP gastos.`,
    operation?.note??effect?.name??'Característica registrada.',
    ...(operation?.activity.damageFormula?[`Dano: ${operation.activity.damageFormula}. O Narrador resolve os alvos pelo cartão.`]:[])
  ];
  const dmgRoll=operation?.activity.damageFormula?new Roll(operation.activity.damageFormula):null;
  try{await postNauticalNotice(actor,{title:item.name,lines,roll:dmgRoll,category:'feature',flags:{'oprpg-native':{actorUUID:actor.uuid,requestId,operation}}});}catch(error){return {committed:true,deliveryError:error.message,operation};}return {committed:true,operation};
 });
}
export async function executeSwordSentence(actor,target){
 if(!game.user.isGM||!actor.isOwner||!target?.isOwner||target.type==='ship')throw new Error('O Narrador confirma a Sentença contra uma criatura.');
 const request=await actorCommand(actor,async()=>{
  requireFeature(actor,'espada-lendaria',19);const previous=actor.getFlag('oprpg-native','lastActivity'),state=swordsmanState(actor);
  if(!previous?.swordsman||previous.swordsman.type!=='technique'||previous.swordsman.weaponId!==state.kokuto||!(target.getFlag('oprpg-native','resolvedActivities')??[]).includes(previous.requestId))throw new Error('Resolva primeiro o dano de uma técnica executada com sua Kokuto contra este alvo.');
  if(target.system.vitality.value<=0||target.system.vitality.value>Math.floor(actor.system.vitality.max/5))throw new Error('O alvo precisa ter PV restantes entre 1 e um quinto dos seus PV máximos.');
  if(state.sentence?.sourceRequest===previous.requestId&&state.sentence.targetUUID!==target.uuid)throw new Error('Esta técnica já recebeu uma Sentença para outra criatura.');
  if(state.sentence?.sourceRequest===previous.requestId&&state.sentence.targetUUID===target.uuid)return state.sentence;
  const resources=structuredClone(actor.system.resources);swordReserve(resources,'sentence','Sentença da Lâmina',1,'shortOrLong');state.sentence={requestId:foundry.utils.randomID(),sourceRequest:previous.requestId,targetUUID:target.uuid};await actor.update({'system.resources':resources,'flags.oprpg-native.swordsman':state});return state.sentence;
 });
 return actorCommand(target,async()=>{const marks=target.getFlag('oprpg-native','swordSentences')??[];if(marks.includes(request.requestId))return {duplicate:true};if(target.system.vitality.value>Math.floor(actor.system.vitality.max/5))throw new Error('Os PV do alvo mudaram; a Sentença paga permanece pendente para nova conferência.');await target.update({'system.vitality.value':0,'system.vitality.negative':0,'flags.oprpg-native.swordSentences':[...marks,request.requestId].slice(-32)});return {success:true};});
}
export function updateSwordContent(actor){
 return actorCommand(actor,async()=>{
  if(!swordsmanLevel(actor.system))throw new Error('Registre os níveis desta revisão antes de atualizar o conteúdo.');
  const {CATALOG}=await import('./catalog.mjs'),sources=CATALOG.filter(item=>item.type!=='style'&&item.system.tags?.includes('style:espadachim-careca')),changes=[],originals=[],missing=[];
  for(const source of sources){
   const owned=actor.items.filter(item=>item.type===source.type&&item.system.identifier===source.system.identifier&&item.system.tags?.includes('style:espadachim-careca')&&!stolenSwordTechnique(item));
   for(const item of owned){originals.push(item.toObject());changes.push({_id:item.id,system:structuredClone(source.system),'flags.oprpg-native.swordsmanReviewed':1,'flags.oprpg-native.swordsmanProfiles':structuredClone(source.flags?.['oprpg-native']?.swordsmanProfiles??{})});}
   if(!owned.length&&source.type==='feature'&&source.system.levelRequirement<=swordsmanLevel(actor.system)&&!source.system.tags.some(tag=>['swordsman:posture','swordsman:maneuver','swordsman:aura'].includes(tag))){const data=structuredClone(source);delete data.id;missing.push(data);}
  }
  if(!actor.getFlag('oprpg-native','swordsmanContentBackup'))await actor.update({'flags.oprpg-native.swordsmanContentBackup':{time:game.time.worldTime,items:originals}});
  const created=missing.length?await actor.createEmbeddedDocuments('Item',missing):[];
  try{if(changes.length)await actor.updateEmbeddedDocuments('Item',changes);}catch(error){if(created.length)await actor.deleteEmbeddedDocuments('Item',created.map(item=>item.id));throw error;}
  return {updated:changes.length,added:created.length};
 });
}
