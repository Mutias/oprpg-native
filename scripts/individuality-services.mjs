import {ambitionSourceChanges} from './ambition-sources.mjs';
import {synchronizeRoyalAmbition} from './haki.mjs';
import {spendItemUse,showRecoveryRoll,recoverTimedUsesInside} from './use-recovery.mjs';
import {INDIVIDUALITY_CATALOG} from './individuality-catalog.mjs';
import {individualityMetadata,individualityState,individualitySelectionQuote,hasIndividuality,individualityEffect,isIndividualityFree} from './individuality-rules.mjs';
import {actorCommand,healInside,damageInside} from './services.mjs';
import {consumeSheetRollToken,issueSheetRollToken} from './chat-auth.mjs';
import {HAKI_CATALOG} from './haki-catalog.mjs';
import {validateDamageFormula} from './damage-formula.mjs';

const clone=structuredClone;
const owned=actor=>[...actor.items].filter(item=>item.type==='personalization'&&individualityMetadata(item)&&!item.getFlag('oprpg-native','masteryGift'));
export async function synchronizeIndividualityProgressInside(actor){
 const state=individualityState(actor),changes={};
 const closed=actor.items.find(item=>item.system.identifier==='corpo-fechado');
 if(closed&&hasIndividuality(actor,'corpo-fechado')&&closed.system.uses.max!==actor.system.proficiency.bonus){
  const maximum=actor.system.proficiency.bonus,resources=clone(actor.toObject().system.resources),row=resources.find(row=>row.id==='item:'+closed.id);
  if(row){row.value=Math.max(0,maximum-(row.max-row.value));row.max=maximum;changes['system.resources']=resources;}
  await closed.update({'system.uses.max':maximum,'system.uses.value':maximum});
 }
 if(hasIndividuality(actor,'disciplinado')){const total=Math.floor(actor.system.progression.level/2),previous=state.disciplineHighWater??total;if(total>previous)changes['system.training.points']=actor.system.training.points+total-previous;state.disciplineHighWater=Math.max(total,previous);}
 if(hasIndividuality(actor,'haki-da-observacao-inato')&&actor.system.haki.awakened){ambitionSourceChanges(actor,'observacao-inata','Haki da Observação Inato',5,{previous:state.observationGiftGranted?5:0,changes});state.observationGiftGranted=true;}
 if(JSON.stringify(state)!==JSON.stringify(individualityState(actor)))changes['flags.oprpg-native.individualities']=state;
 if(Object.keys(changes).length)await actor.update(changes);
 return changes;
}
export function selectIndividualities(actor,ids,options={}){
 return actorCommand(actor,async()=>{
  const before=individualityState(actor),mode=options.mode??before.mode??'paired',cloneExemption=options.cloneExemption??before.cloneExemption??'none';
  if(mode!==(before.mode??'paired')&&!game.user.isGM)throw new Error('O Narrador escolhe a regra de compensação.');
  const current=owned(actor);
  const existingFreeIds=new Set(current.filter(isIndividualityFree).map(item=>item.system.identifier));
  const existingGmIds=new Set(current.filter(item=>item.getFlag?.('oprpg-native','gmGranted')).map(item=>item.system.identifier));
  const gmUpdatingFree=Boolean(game.user.isGM&&(options.freeIds!==undefined||options.gmGrantedIds!==undefined));
  const freeSet=gmUpdatingFree?new Set([...(options.freeIds??[]),...(options.gmGrantedIds??[])]):existingFreeIds;
  const gmSet=gmUpdatingFree?new Set(options.gmGrantedIds??options.freeIds??[]):existingGmIds;
  const effectiveIds=game.user.isGM?[...ids]:[...new Set([...ids,...existingGmIds])];
  const quote=individualitySelectionQuote(actor,effectiveIds,{mode,cloneExemption,freeIds:freeSet});
  if(quote.used>quote.capacity)throw new Error('As singularidades ultrapassam os espaços disponíveis.');
  if(!quote.valid)throw new Error(mode==='paired'?'Escolha os defeitos exigidos de cada categoria.':'Os espaços de defeitos devem compensar os espaços de singularidades.');
  if(effectiveIds.includes('ambicao-do-rei')&&!actor.system.haki.kingAllowed&&!game.user.isGM)throw new Error('Ambição do Rei depende da autorização do Narrador na aba Haki.');
  const skills=['history','investigation','medicine','nature','survival'],skill=options.skill??before.skill??'';
  if(effectiveIds.includes('estudioso')&&(!skills.includes(skill)||!actor.system.skills[skill].proficient))throw new Error('Estudioso exige uma das perícias indicadas, já proficiente.');
  const armorAttribute=options.armorAttribute??before.armorAttribute??'';if(!['','dexterity','constitution','wisdom','will','presence'].includes(armorAttribute))throw new Error('Atributo de substituição inválido.');
  const remove=current.filter(item=>!effectiveIds.includes(item.system.identifier)),created=[],backups=current.map(item=>item.toObject()),haki=clone(actor.toObject().system.haki),resourcesBefore=clone(actor.toObject().system.resources),rootEffectsBackup=actor.effects.map(effect=>effect.toObject()),kingBefore=actor.items.find(item=>item.type==='hakiTalent'&&item.system.identifier==='rei')?.toObject();
  try{
   for(const entry of quote.chosen){
    const id=entry.system.identifier,free=freeSet.has(id),gmGranted=gmSet.has(id);
    const grantNote=options.grantNotes?.[id];
    const existing=current.find(item=>item.system.identifier===id);
    if(existing){
     if(existing.system.origin==='official'&&!existing.getFlag('oprpg-native','individualityReviewed')){await existing.createEmbeddedDocuments('ActiveEffect',clone(entry.effects));await existing.update({'flags.oprpg-native.individuality':entry.flags['oprpg-native'].individuality,'flags.oprpg-native.individualityReviewed':1,'flags.oprpg-native.classEffectsVersion':1});}
     const nextFree=Boolean(free),nextGm=Boolean(gmGranted),nextNote=grantNote!==undefined?String(grantNote).trim().slice(0,500):undefined;
     if(Boolean(existing.getFlag?.('oprpg-native','individualityFree'))!==nextFree||Boolean(existing.getFlag?.('oprpg-native','gmGranted'))!==nextGm||nextNote!==undefined){
      await existing.update({'flags.oprpg-native.individualityFree':nextFree,'flags.oprpg-native.gmGranted':nextGm,...(nextNote!==undefined?{'flags.oprpg-native.individualityGrantNote':nextNote}:{})});
     }
     continue;
    }
    const data=clone(entry);delete data.id;
    data.flags={...data.flags,'oprpg-native':{...data.flags?.['oprpg-native'],individualityFree:Boolean(free),gmGranted:Boolean(gmGranted),...(grantNote?{individualityGrantNote:String(grantNote).trim().slice(0,500)}:{})}};
    if(id==='corpo-fechado')data.system.uses={value:actor.system.proficiency.bonus,max:actor.system.proficiency.bonus,recovery:'long'};
    if(id==='estudioso'){
     data.flags['oprpg-native'].classEffectsVersion=1;
     data.effects=[{name:'Estudioso · '+skill,transfer:true,system:{changes:[]},flags:{'oprpg-native':{individuality:true,individualityKind:'singularity',classAutomation:{version:1,style:'individuality',identifier:'estudioso',parameters:[],rules:[{kind:'skillMultiplier',key:skill,amount:2,scale:'fixed'}]}}}}];
    }
    created.push(...await actor.createEmbeddedDocuments('Item',[data]));
   }
   const armor=[...current,...created].find(item=>item.system.identifier==='armadura-de-musculos');if(armor&&effectiveIds.includes('armadura-de-musculos'))for(const effect of armor.effects){const data=effect.getFlag('oprpg-native','classAutomation');if(data?.identifier==='armadura-de-musculos')await effect.update({'flags.oprpg-native.classAutomation':{...data,rules:data.rules.map(rule=>rule.kind==='defenseAttributeReplacement'?{...rule,key:armorAttribute||'dexterity',amount:armorAttribute?1:0}:rule)}});}
   const studied=current.find(item=>item.system.identifier==='estudioso');
   if(studied&&effectiveIds.includes('estudioso'))for(const effect of studied.effects){const data=effect.getFlag('oprpg-native','classAutomation');if(data?.identifier==='estudioso')await effect.update({'flags.oprpg-native.classAutomation':{...data,rules:data.rules.map(rule=>rule.kind==='skillMultiplier'?{...rule,key:skill}:rule)}});}
   const state={...before,mode,cloneExemption,armorAttribute,skill,notes:String(options.notes??before.notes??'').slice(0,10000)};
   const resources=clone(resourcesBefore);state.reserves??={};
   for(const item of remove){const row=resources.find(row=>row.id==='item:'+item.id);if(row){const saved=clone(row);delete saved.id;delete saved.source;state.reserves[item.system.identifier]=saved;}if(state.meal?.source===item.uuid)delete state.meal;}
   for(const item of created){const saved=state.reserves[item.system.identifier];if(saved)resources.push({...saved,id:'item:'+item.id,source:item.uuid,name:item.name});}
   const changes={'flags.oprpg-native.individualities':state,'system.resources':resources.filter(row=>!remove.some(item=>row.id==='item:'+item.id))};
   if(effectiveIds.includes('disciplinado')&&!current.some(item=>item.system.identifier==='disciplinado')){const count=Math.floor(actor.system.progression.level/2);state.disciplineHighWater=options.creditPastLevels&&before.disciplineHighWater===undefined?0:Math.max(before.disciplineHighWater??0,count);}
   if(effectiveIds.includes('haki-da-observacao-inato')){state.previousHakiPrimary??=haki.primary;changes['system.haki.primary']='observation';}
   else if(current.some(item=>item.system.identifier==='haki-da-observacao-inato')&&haki.primary==='observation')changes['system.haki.primary']=state.previousHakiPrimary??'armament';
   if(effectiveIds.includes('ambicao-do-rei')){
    state.kingOriginallyAllowed??=haki.kingAllowed;
    changes['system.haki.kingAllowed']=true;
    if(!actor.items.some(item=>item.type==='hakiTalent'&&item.system.identifier==='rei'&&actor.system.haki.learned.includes(item.uuid))){
     let root=actor.items.find(item=>item.type==='hakiTalent'&&item.system.identifier==='rei');
     if(!root){const data=clone(HAKI_CATALOG.find(item=>item.system.identifier==='rei'));delete data.id;data.system.hakiTalent.rank=1;data.flags={...data.flags,'oprpg-native':{...data.flags?.['oprpg-native'],individualityKingGift:true}};[root]=await actor.createEmbeddedDocuments('Item',[data]);created.push(root);}else await root.update({'system.hakiTalent.rank':Math.max(1,root.system.hakiTalent.rank)});
     changes['system.haki.learned']=[...new Set([...haki.learned,root.uuid])];
    }
   }
   if(!effectiveIds.includes('ambicao-do-rei')&&current.some(item=>item.system.identifier==='ambicao-do-rei')){
    const root=actor.items.find(item=>item.getFlag('oprpg-native','individualityKingGift'));
    if(root){if(actor.items.some(item=>item.type==='hakiTalent'&&item.system.hakiTalent.focus==='king'&&item.id!==root.id&&haki.learned.includes(item.uuid)))throw new Error('Revise os talentos do Rei aprendidos antes de remover Ambição do Rei.');changes['system.haki.learned']=haki.learned.filter(uuid=>uuid!==root.uuid);await root.delete();}
    if(!before.kingOriginallyAllowed)changes['system.haki.kingAllowed']=false;
   }
   await actor.update(changes);
   if(remove.length){
    const rootEffects=actor.effects.filter(effect=>remove.some(item=>effect.getFlag('oprpg-native','individuality')?.source===item.uuid));
    if(rootEffects.length)await actor.deleteEmbeddedDocuments('ActiveEffect',rootEffects.map(effect=>effect.id));
    await actor.deleteEmbeddedDocuments('Item',remove.map(item=>item.id));
   }
  }catch(error){
   for(const data of backups){
    const item=actor.items.get(data._id);if(!item){await actor.createEmbeddedDocuments('Item',[data],{keepId:true});continue;}
    const added=item.effects.filter(effect=>!data.effects?.some(old=>old._id===effect.id));if(added.length)await item.deleteEmbeddedDocuments('ActiveEffect',added.map(effect=>effect.id));
    for(const effectData of data.effects??[]){const effect=item.effects.get(effectData._id);if(effect)await effect.update(effectData);else await item.createEmbeddedDocuments('ActiveEffect',[effectData],{keepId:true});}
    await item.update({flags:data.flags},{recursive:false});
   }
   if(created.length)await actor.deleteEmbeddedDocuments('Item',created.filter(item=>actor.items.has(item.id)).map(item=>item.id));
   if(kingBefore){const root=actor.items.get(kingBefore._id);if(root)await root.update(kingBefore);else await actor.createEmbeddedDocuments('Item',[kingBefore],{keepId:true});}
   for(const data of rootEffectsBackup)if(!actor.effects.has(data._id))await actor.createEmbeddedDocuments('ActiveEffect',[data],{keepId:true});
   await actor.update({'flags.oprpg-native.individualities':before,'system.haki':haki,'system.resources':resourcesBefore});throw error;
  }
  await synchronizeIndividualityProgressInside(actor);return quote;
 }).then(async quote=>{await synchronizeRoyalAmbition(actor);return quote;});
}
const effectData=(item,kind,{seconds=null,rules=[],changes=[],statuses=[]}={})=>({name:item.name,img:item.img,statuses,system:{changes},...(seconds!==null?{duration:{value:seconds,units:'seconds'},start:foundry.documents.ActiveEffect.getEffectStart()}:{}),flags:{'oprpg-native':{individuality:{kind,source:item.uuid,category:individualityMetadata(item).kind,...(seconds!==null?{until:game.time.worldTime+seconds}:{})},...(rules.length?{classAutomation:{version:1,style:'individuality',identifier:item.system.identifier,parameters:[],rules}}:{})}}});
const allTests=amount=>['strength','dexterity','constitution','wisdom','will','presence'].flatMap(key=>[{kind:'attributeBonus',key,amount,scale:'fixed'},{kind:'saveBonus',key,amount,scale:'fixed'}]);
async function roll(actor,formula,label){validateDamageFormula(formula,actor.getRollData());const result=await new Roll(formula,actor.getRollData()).evaluate();await result.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:label},{rollMode:game.settings.get('core','rollMode')});return result;}
export function operateIndividuality(item,options={}){
 return actorCommand(item.actor,()=>operateIndividualityInside(item,options));
}
export async function individualityTimeInside(actor){
 const state=individualityState(actor);
 if(state.meal&&state.meal.until<=game.time.worldTime){
  const {healing}=state.meal;delete state.meal;
  await actor.update({'flags.oprpg-native.individualities':state});
  await healInside(actor,healing);
 }
}
export async function operateIndividualityInside(item,options={}){
  const authorized=consumeSheetRollToken(options?.sheetToken);
  const actor=item.actor,meta=individualityMetadata(item);if(!actor?.isOwner)throw new Error('Sem permissão.');if(!hasIndividuality(actor,item.system.identifier))throw new Error('A individualidade está desativada.');if(!meta)throw new Error('Individualidade desconhecida.');
  if(item.system.uses.max>0)await recoverTimedUsesInside(actor);
  const action=meta.action,resources=clone(actor.toObject().system.resources),state=individualityState(actor),updates={};let spent=false,output=null,effect=null,note='';
  const amount=action==='determination'?Number(options.amount??1):1;
  if(!Number.isInteger(amount)||amount<1)throw new Error('Informe uma quantidade inteira positiva.');
  const toggles={hero:'hero',personality:'personality',narcissist:'narcissist',seducer:'seducer',dependent:'dependent',empathy:'empathy',harmless:'harmless'};
  if(toggles[action]){const existing=individualityEffect(actor,toggles[action]);if(existing){await actor.deleteEmbeddedDocuments('ActiveEffect',[existing.id]);return {ended:true};}}
  let recoveryRoll;
  if(item.system.uses.max>0){recoveryRoll=await spendItemUse(item,resources);const row=resources.find(row=>row.id==='item:'+item.id);if(row.value<amount-1)throw new Error('Sem usos ou pontos suficientes.');row.value-=amount-1;spent=true;}
  if(action==='determination'){note=`Some +${Number(options.amount??1)} ao resultado do teste ou salvaguarda relacionado à ambição.`;}
  else if(['reroll','routine'].includes(action)){output=await roll(actor,'1d20',item.name+' · nova rolagem');note='Compare com a rolagem anterior e escolha o resultado aplicável; mantenha os modificadores da jogada original.';}
  else if(action==='save-success'){note='A falha contra Sangramento ou Queimado se torna sucesso. Aplique esse resultado à salvaguarda.';}
  else if(action==='treasure'){updates['system.exhaustion']=Math.min(6,actor.system.exhaustion+1);if(updates['system.exhaustion']===6)updates['system.vitality.value']=0;note='A falha na salvaguarda se torna sucesso. Exaustão acrescentada à ficha.';}
  else if(action==='hero')effect=effectData(item,'hero',{seconds:300});
  else if(action==='zone')effect=effectData(item,'zone',{seconds:60});
  else if(action==='personality')effect=effectData(item,'personality');
  else if(action==='seducer')effect=effectData(item,'seducer');
  else if(action==='empathy')effect=effectData(item,'empathy');
  else if(action==='narcissist')effect=effectData(item,'narcissist',{rules:allTests(-3).filter(rule=>rule.kind!=='saveBonus')});
  else if(action==='dependent')effect=effectData(item,'dependent',{rules:[...allTests(-2),{kind:'attackBonus',key:'',amount:-2,scale:'fixed'}]});
  else if(action==='harmless')effect=effectData(item,'harmless',{rules:[{kind:'attackBonus',key:'',amount:5,scale:'fixed'}]});
  else if(action==='greedy'||action==='trauma'){
   let seconds=60;if(action==='greedy'){output=await roll(actor,'1d6',item.name+' · duração em dias');seconds=output.total*86400;}
   else{const {savingThrowInside}=await import('./target-resolution.mjs');const save=await savingThrowInside(actor,'will',17);if(save.success)return {success:true};}
   const amount=action==='greedy'?-2:-5;effect=effectData(item,action,{seconds,rules:[...allTests(amount),{kind:'attackBonus',key:'',amount,scale:'fixed'}]});
  }else if(action==='meal'){const meals=Number(options.amount??1);if(!Number.isInteger(meals)||meals<1)throw new Error('Informe a quantidade de refeições.');effect=effectData(item,'meal',{seconds:60,statuses:['paralyzed']});state.meal={until:game.time.worldTime+60,healing:meals,source:item.uuid};note='A cura será aplicada após um minuto pelo relógio do mundo.';}
  else if(action==='innate'){const source=HAKI_CATALOG.find(entry=>['perceber-emocoes','perceber-presenca','perceber-desafio'].includes(options.talent)&&entry.system.identifier===options.talent);if(!source)throw new Error('Escolha uma das três características inatas.');await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor}),content:`<article class="op-info-chat"><header><h3>${foundry.utils.escapeHTML(source.name)} · Observação Inata</h3></header><div class="op-info-description"><p>Disponível fora de batalha, pela singularidade.</p>${source.system.fullDescriptionHTML??source.system.description}</div></article>`});}
  else if(action==='vocation'){
   if((state.vocationReadyAt??0)>game.time.worldTime)throw new Error('Vocação estará disponível após sete dias.');
   if(!['vitality','power','exhaustion'].includes(options.benefit))throw new Error('Escolha o benefício de Vocação.');
   if(options.benefit==='vitality')await healInside(actor,3*actor.system.progression.level);else if(options.benefit==='power')updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+actor.system.progression.level);else updates['system.exhaustion']=Math.max(0,actor.system.exhaustion-1);
   state.vocationReadyAt=game.time.worldTime+7*86400;
  }else if(action==='planner'){output=await roll(actor,'1d10',item.name+' · custo semanal × 200.000 ฿');const amount=output.total*200000;if(actor.system.currency<amount)throw new Error('Dinheiro insuficiente para o custo semanal rolado.');updates['system.currency']=actor.system.currency-amount;note='Custo semanal pago. O Narrador define duração e resultado do plano.';}
  else if(action==='favor'){output=await roll(actor,'3d6',item.name+' · prazo em dias');note='O Narrador define a informação ou favor e sua chegada.';}
  else if(action==='direction'){output=await roll(actor,options.accompanied?'2d6kh':'1d6',item.name);note=output.total<=3?'Perdeu-se. O Narrador reposiciona a até 500 m.':'Não se perdeu.';}
  else if(action==='sleepy'){output=await roll(actor,'1d6',item.name);if(output.total<=3)effect=effectData(item,'sleepy',{seconds:options.inEncounter?6:600,statuses:['unconscious']});}
  else if(action==='lazy'){
   if(options.operation==='start'){output=await roll(actor,'1d4',item.name+' · limite de tarefas');state.lazy={day:Math.floor(game.time.worldTime/86400),limit:output.total,tasks:0,penalized:false};}
   else{if(!state.lazy)throw new Error('Role primeiro o limite de tarefas do dia.');state.lazy.tasks++;if(state.lazy.tasks>state.lazy.limit&&!state.lazy.penalized){updates['system.power.value']=Math.floor(actor.system.power.value/2);state.lazy.penalized=true;}}
  }else if(action==='addiction'){const days=Number(options.days??0);if(!Number.isInteger(days)||days<0||days>36500)throw new Error('Informe os dias de abstinência.');state.addiction={days,satisfied:Boolean(options.satisfied)};}
  else if(action==='stubborn'){output=await roll(actor,'1d4',item.name+' · semanas de recuperação');effect=effectData(item,'stubborn',{seconds:output.total*7*86400,changes:[{key:'system.attributes.will.base',type:'subtract',value:1,phase:'initial',priority:null}]});}
  else if(action==='shopping'){const {savingThrowInside}=await import('./target-resolution.mjs');const save=await savingThrowInside(actor,'will',18);if(!save.success)updates['system.currency']=Math.ceil(actor.system.currency/2);}
  else if(action==='wound'){const limit=options.disadvantage?6:3;if((state.woundUses??0)>=limit)throw new Error('Limite de Ferida Fantasma neste descanso atingido.');state.woundUses=(state.woundUses??0)+1;const {savingThrowInside}=await import('./target-resolution.mjs');const save=await savingThrowInside(actor,'will',16,{disadvantage:Boolean(options.disadvantage)});if(!save.success){await damageInside(actor,{components:[{type:'psychic',amount:10}]});note='Não realiza ações nem ações poderosas até o próximo turno; controle pela mesa.';}}
  else if(action==='terminal'){effect=effectData(item,'terminal',{changes:[{key:'system.attributes.constitution.base',type:'subtract',value:1,phase:'initial',priority:null}]});if(actor.system.attributes.constitution.base<=1)updates['system.vitalityState.dead']=true;note='Registrada a perda permanente de 1 Constituição após cair a 0 PV.';}
  else if(action==='chief'){output=await actor.rollSkill('intimidation',{sheetToken:authorized?issueSheetRollToken():null});note='CD 16. Em sucesso, registre o alvo e aplique vantagem nos testes de Presença contra ele até o fim do dia.';}
  else if(action==='marriage'){output=await actor.rollSkill('luck',{sheetToken:authorized?issueSheetRollToken():null});note='CD 18. O Narrador resolve os emissários em caso de falha.';}
  else if(action==='hypochondria'){const {savingThrowInside}=await import('./target-resolution.mjs');const save=await savingThrowInside(actor,'constitution',16);if(!save.success){output=await roll(actor,'1d4',item.name+' · dias de sintomas após o próximo descanso longo');note='O Narrador aplica os sintomas da doença pelo prazo rolado.';}}
  else if(action==='debt'){output=await roll(actor,'10d10',item.name+' · cobrança em milhões de Bellys');note='Registre as semanas em atraso. A salvaguarda e as consequências são resolvidas pelo Narrador.';}
  else if(action==='actor'){const target=String(options.target??'').trim();if(!target)throw new Error('Informe o alvo da interpretação.');state.actorTargets??={};const key=encodeURIComponent(target),old=state.actorTargets[key],entry=old&&old.until>game.time.worldTime?old:{uses:0,until:game.time.worldTime+86400};if(entry.uses>=3)throw new Error('Os três benefícios contra esse alvo retornam após 24 horas.');note=['Primeiro teste: sucesso automático.','Segundo teste: faça o teste de Atuação com vantagem.','Terceiro teste: acrescente +2 ao teste de Atuação.'][entry.uses++];state.actorTargets[key]=entry;}
  else note=action==='bad-luck'?'O Narrador transforma uma rolagem bem-sucedida em falha, para atrapalhar o personagem.':action==='clumsy'?'O Narrador escolhe a consequência da falha crítica: dano até 5, arma caída ou condição Caído.':'Consulte a descrição integral; a aplicação desta característica depende da situação da cena.';
  if(spent)updates['system.resources']=resources;
  if(JSON.stringify(state)!==JSON.stringify(individualityState(actor)))updates['flags.oprpg-native.individualities']=state;
  if(Object.keys(updates).length)await actor.update(updates);
  if(recoveryRoll)await showRecoveryRoll(actor,recoveryRoll);
  if(effect)await actor.createEmbeddedDocuments('ActiveEffect',[effect]);
  if(note)await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor}),content:`<article class="op-info-chat"><header><h3>${foundry.utils.escapeHTML(item.name)}</h3></header><div class="op-info-description">${foundry.utils.escapeHTML(note)}</div></article>`});
  return {output,note};
}

export async function grantFreeIndividuality(actor,identifier,{free=true,gmGranted=true,note='',skill='',armorAttribute=''}={}){
 if(!game.user?.isGM||!actor?.isOwner)throw new Error('Somente o Narrador pode conceder Singularidades ou Defeitos gratuitos.');
 if(!INDIVIDUALITY_CATALOG.some(entry=>entry.system.identifier===identifier))throw new Error('Individualidade desconhecida.');
 const current=owned(actor);
 if(current.some(item=>item.system.identifier===identifier))throw new Error('Este item já está presente na ficha.');
 const ids=[...current.map(item=>item.system.identifier),identifier];
 const freeIds=[...current.filter(isIndividualityFree).map(item=>item.system.identifier),...(free?[identifier]:[])];
 const gmGrantedIds=[...current.filter(item=>item.getFlag?.('oprpg-native','gmGranted')).map(item=>item.system.identifier),...(gmGranted?[identifier]:[])];
 return selectIndividualities(actor,ids,{freeIds,gmGrantedIds,...(note?{grantNotes:{[identifier]:note}}:{}),...(skill?{skill}:{}),...(armorAttribute?{armorAttribute}:{})});
}

export async function toggleIndividualityFreeFlag(actor,itemId,{free,gmGranted}={}){
 if(!game.user?.isGM||!actor?.isOwner)throw new Error('Somente o Narrador pode alterar a condição de Gratuito / Concedido pelo Mestre.');
 const current=owned(actor),target=current.find(item=>item.id===itemId);
 if(!target)throw new Error('Singularidade ou Defeito não encontrado.');
 const targetId=target.system.identifier;
 const nextFree=free!==undefined?Boolean(free):!isIndividualityFree(target);
 const nextGm=gmGranted!==undefined?Boolean(gmGranted):nextFree;
 const ids=current.map(item=>item.system.identifier);
 const freeSet=new Set(current.filter(isIndividualityFree).map(item=>item.system.identifier));
 const gmSet=new Set(current.filter(item=>item.getFlag?.('oprpg-native','gmGranted')).map(item=>item.system.identifier));
 if(nextFree)freeSet.add(targetId);else freeSet.delete(targetId);
 if(nextGm)gmSet.add(targetId);else gmSet.delete(targetId);
 return selectIndividualities(actor,ids,{freeIds:[...freeSet],gmGrantedIds:[...gmSet]});
}

export async function removeIndividualityItem(actor,itemId){
 if(!actor?.isOwner)throw new Error('Sem permissão.');
 const current=owned(actor),target=current.find(item=>item.id===itemId);
 if(!target)throw new Error('Singularidade ou Defeito não encontrado.');
 if(target.getFlag?.('oprpg-native','gmGranted')&&!game.user?.isGM)throw new Error('Itens concedidos pelo Mestre só podem ser removidos pelo Narrador.');
 const remaining=current.filter(item=>item.id!==itemId);
 return selectIndividualities(actor,remaining.map(item=>item.system.identifier),{
  freeIds:remaining.filter(isIndividualityFree).map(item=>item.system.identifier),
  gmGrantedIds:remaining.filter(item=>item.getFlag?.('oprpg-native','gmGranted')).map(item=>item.system.identifier)
 });
}
