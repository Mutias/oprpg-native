import {HAKI_CATALOG} from './haki-catalog.mjs';
import {synchronizeRoyalAmbitionInside} from './haki.mjs';
import {swordsmanState} from './swordsman-rules.mjs';
import {masteryStyleAttributes} from './mastery-expanded-rules.mjs';
import {EXPANDED_MASTERY_DEFINITIONS} from './mastery-expanded-catalog.mjs';
import {operateExpandedMasteryInside,masteryReserve} from './mastery-expanded-services.mjs';
import {ambitionSourceChanges} from './ambition-sources.mjs';
import {MASTERIES,MASTERY_CATALOG,NORYOKU_HUNTER} from './mastery-catalog.mjs';
import {masteryMetadata,masteryState,masteryTrait,masteryParameter,masteryPurchaseOptions,masteryEffect,masteryGrantsPA,masteryTraitLabel,hasAkumaNoMi,hasPremeditatedHakiActive,assertMasteryActivity} from './mastery-rules.mjs';
import {activationPlan,combatContext} from './combat-rules.mjs';
import {hakiTalent,hakiRank,hakiParameter,hakiEffect} from './haki-rules.mjs';
import {hakiEffectData} from './haki-use.mjs';
import {videnteValues} from './mastery-vidente.mjs';
import {actorCommand} from './services.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
import {spendItemUse,showRecoveryRoll} from './use-recovery.mjs';
import {INDIVIDUALITY_CATALOG} from './individuality-catalog.mjs';
import {timedBoundary} from './lifecycle.mjs';

export function masteryEffectData(item,kind,{seconds,boundary,statuses=[],rules=[],...extra}={}){
 return {name:item.name,img:item.img,statuses,system:{changes:[]},...(seconds!==undefined?{duration:{value:seconds,units:'seconds'},start:foundry.documents.ActiveEffect.getEffectStart()}:{}),flags:{'oprpg-native':{mastery:{kind,sourceUUID:item.actor.uuid,sourceItem:item.uuid,...(seconds!==undefined?{until:game.time.worldTime+seconds}:{}),...(boundary?{boundary}:{}),...extra},...(rules.length?{classAutomation:{version:1,style:'mastery',identifier:item.system.identifier,parameters:[],rules}}:{})}}};
}
export async function synchronizeMasteryInside(actor){
 if(!actor.system.haki)return;
 const state=masteryState(actor),before=JSON.stringify(state),changes={},even=Math.floor(actor.system.progression.level/2);
 state.ambition??={};state.progress??={};
 for(const [id,focus] of [['voz-soberana','king'],['all-might','armament'],['mente-espirituosa','observation'],['corpo-espirituoso','any']]){
  const item=masteryTrait(actor,id);if(!masteryGrantsPA(item))continue;
  const row=state.progress[id]??{even:0},previous=row.even;row.even=Math.max(previous,even);state.progress[id]=row;
  const increment=Math.max(0,even-previous)*Math.max(0,masteryParameter(actor,id,'ambition'));
  if(focus==='any'){
   const label=masteryTraitLabel(id,item.name);
   if(!hasAkumaNoMi(actor)&&increment){const prevCredited=row.credited??0;row.credited=prevCredited+increment;ambitionSourceChanges(actor,id,label,row.credited,{previous:prevCredited,changes});}
   else if((row.credited??0)>0){const existing=actor.getFlag?.('oprpg-native','ambitionSources')?.[id];if(existing&&existing.name!==label)ambitionSourceChanges(actor,id,label,row.credited,{previous:row.credited,changes});}
  }else if(increment){const pool=state.ambition[id]??{focus,granted:0,spent:0};pool.granted+=increment;state.ambition[id]=pool;}
 }
 const resources=structuredClone(actor.toObject().system.resources);let resourceChange=false;
 for(const id of ['alcance-galatico','batalha-premeditada',...Object.keys(EXPANDED_MASTERY_DEFINITIONS).filter(id=>EXPANDED_MASTERY_DEFINITIONS[id].usesParameter)]){
  const item=masteryTrait(actor,id);if(!item)continue;
  const maximum=Math.max(0,Math.floor(masteryParameter(actor,id,'uses',1))),oldMax=item.system.uses.max;
  if(maximum!==oldMax){await item.update({'system.uses.max':maximum,'system.uses.value':Math.max(0,maximum-(oldMax-item.system.uses.value))});const row=resources.find(r=>r.id==='item:'+item.id);if(row){row.value=Math.max(0,maximum-(row.max-row.value));row.max=maximum;resourceChange=true;}}
 }
 if(masteryTrait(actor,'visao-mistica')&&hakiTalent(actor,'vidente')){
  const recovery=hakiRank(actor,'vidente')>=2?'shortOrLong':'long';
  for(const number of videnteValues(actor)){
   const rid='mastery:vidente:'+number;
   let row=resources.find(r=>r.id===rid);
   if(!row){resources.push({id:rid,name:'Vidente · '+number,value:1,max:1,recovery});resourceChange=true;}
   else if(row.recovery!==recovery||row.max!==1){row.recovery=recovery;row.max=1;resourceChange=true;}
  }
 }
 for(const [id,key,max] of [['malandragem','PM',masteryParameter(actor,'malandragem','maximum',actor.system.proficiency.bonus)],['forcar-bravura','PB',masteryParameter(actor,'forcar-bravura','maximum',12)],['rei-do-mundo','Pontos de Soberano',actor.items.filter(i=>masteryMetadata(i)?.mastery==='soberano'&&masteryMetadata(i)?.kind==='trait').length*masteryParameter(actor,'rei-do-mundo','maximum',1)]]){const item=masteryTrait(actor,id);if(item){const before=JSON.stringify(resources);masteryReserve(actor,item,resources,key,max);resourceChange||=JSON.stringify(resources)!==before;}}
 if(resourceChange)changes['system.resources']=resources;
 if(JSON.stringify(state)!==before)changes['flags.oprpg-native.masteries']=state;
 if(Object.keys(changes).length)await actor.update(changes);
}
export function chooseMasteryTrait(actor,masteryId,traitId,{hakiTalent,contextConfirmed=false,primary=null}={}){return actorCommand(actor,async()=>{
 const definition=MASTERIES.find(m=>m.id===masteryId);if(!definition?.traits.includes(traitId))throw new Error('Característica de Maestria desconhecida.');
 const purchase=masteryPurchaseOptions(actor,masteryId);
 if(!purchase.sources.length)throw new Error(purchase.reason);
 hakiTalent=hakiTalent===undefined?purchase.sources[0].id:hakiTalent;
 if(!purchase.sources.some(source=>source.id===hakiTalent))throw new Error(hakiTalent?'O talento dominado não concede esta escolha ou já foi utilizado.':purchase.reason);
 if(definition.contextRequirement&&!contextConfirmed&&!actor.items.some(i=>masteryMetadata(i)?.kind==='mastery'&&i.system.identifier===masteryId))throw new Error('Confirme o histórico de capitão para aprender esta Maestria.');
 const chosen=actor.items.find(item=>masteryMetadata(item)?.kind==='mastery');
 if(actor.items.some(item=>masteryMetadata(item)?.kind==='trait'&&item.system.identifier===traitId))throw new Error('Esta característica já foi adquirida.');
 const attributes=masteryStyleAttributes(actor);if(primary&&!attributes.includes(primary))throw new Error('Escolha o atributo primário de um dos estilos aprendidos.');const selectedPrimary=primary??attributes[0];
 const data=MASTERY_CATALOG.filter(entry=>entry.system.identifier===traitId||!hakiTalent&&!chosen&&entry.system.identifier===masteryId).map(entry=>{const row=structuredClone(entry);delete row.id;if(hakiTalent){row.flags['oprpg-native'].masteryNoPA=true;row.flags['oprpg-native'].masteryHakiSource=hakiTalent;}row.flags['oprpg-native'].masteryAcquiredAt=actor.system.progression.level;if(selectedPrimary&&row.flags['oprpg-native'].mastery?.kind==='trait'&&row.flags['oprpg-native'].mastery.expanded)row.system.activity.attribute=selectedPrimary;return row;});
 const gift=EXPANDED_MASTERY_DEFINITIONS[traitId]?.gift;if(gift&&!actor.items.some(i=>i.system.identifier===gift)){const row=structuredClone(INDIVIDUALITY_CATALOG.find(i=>i.system.identifier===gift));if(!row)throw new Error('Singularidade concedida não encontrada.');delete row.id;row.flags['oprpg-native'].masteryGift=traitId;data.push(row);}
 if(traitId==='voz-soberana'&&!actor.items.some(item=>item.system.identifier==='voz-de-todas-as-coisas')){
  const row=structuredClone(INDIVIDUALITY_CATALOG.find(item=>item.system.identifier==='voz-de-todas-as-coisas'));if(!row)throw new Error('Voz de Todas as Coisas não foi encontrada no catálogo.');delete row.id;row.flags['oprpg-native'].masteryGift=traitId;data.push(row);
 }
 if(traitId==='estrategias-do-imaculado'&&!actor.items.some(item=>item.system.identifier==='noryoku-hunter')){const row=structuredClone(NORYOKU_HUNTER);delete row.id;if(selectedPrimary)row.system.activity.attribute=selectedPrimary;row.flags['oprpg-native'].masteryGift=traitId;data.push(row);}
 if(gift==='ambicao-do-rei'&&!actor.items.some(i=>i.system.identifier===gift)&&!actor.items.some(i=>i.type==='hakiTalent'&&i.system.identifier==='rei'&&actor.system.haki.learned.includes(i.uuid))){const existing=actor.items.find(i=>i.type==='hakiTalent'&&i.system.identifier==='rei');if(existing)data.find(i=>i.system.identifier===traitId).flags['oprpg-native'].masteryKingReused=existing.uuid;else{const root=structuredClone(HAKI_CATALOG.find(i=>i.system.identifier==='rei'));delete root.id;root.system.hakiTalent.rank=1;root.flags={...root.flags,'oprpg-native':{...root.flags?.['oprpg-native'],masteryGift:traitId}};data.push(root);}}
 const before=masteryState(actor),sourcesBefore=structuredClone(actor.getFlag('oprpg-native','ambitionSources')??{}),haki=structuredClone(actor.toObject().system.haki),created=await actor.createEmbeddedDocuments('Item',data);
 try{const reused=created.find(i=>i.system.identifier===traitId)?.getFlag('oprpg-native','masteryKingReused'),king=created.find(i=>i.type==='hakiTalent'&&i.system.identifier==='rei')??(reused?actor.items.find(i=>i.uuid===reused):null);if(king){const trait=created.find(i=>i.system.identifier===traitId);await trait.setFlag('oprpg-native','masteryKingOriginallyAllowed',haki.kingAllowed);if(king.system.hakiTalent.rank<1)await king.update({'system.hakiTalent.rank':1});await actor.update({'system.haki.kingAllowed':true,'system.haki.learned':[...haki.learned,king.uuid]});await synchronizeRoyalAmbitionInside(actor);}await synchronizeMasteryInside(actor);}catch(error){await actor.deleteEmbeddedDocuments('Item',created.map(item=>item.id));const restoreSources={'flags.oprpg-native.ambitionSources':sourcesBefore};for(const key of Object.keys(actor.getFlag('oprpg-native','ambitionSources')??{}))if(!Object.hasOwn(sourcesBefore,key))restoreSources['flags.oprpg-native.ambitionSources.-='+key]=null;await actor.update({...restoreSources,'flags.oprpg-native.masteries':before,'system.haki':haki});throw error;}
 return created;
});}
export function removeMasteryTrait(item){return actorCommand(item.actor,async()=>{
 const actor=item.actor,id=item.system.identifier,pool=masteryState(actor).ambition?.[id],noPA=!masteryGrantsPA(item);
 if(!noPA&&id==='corpo-espirituoso'&&(masteryState(actor).progress?.[id]?.credited??0)>0)throw new Error('O Narrador precisa revisar os PA concedidos por Corpo Espirituoso antes de remover a característica.');
 if(!noPA&&pool?.spent)throw new Error('Esta característica já financiou talentos de Haki. O Narrador precisa revisar esses investimentos antes de removê-la.');
 const kingGift=actor.items.find(i=>i.type==='hakiTalent'&&(i.getFlag('oprpg-native','masteryGift')===id||i.uuid===item.getFlag('oprpg-native','masteryKingReused')));if(kingGift&&actor.system.haki.learned.includes(kingGift.uuid))throw new Error('Desmarque Rei na árvore de Haki para devolver seus PA antes de retirar esta escolha.');
 if(id==='aptidao-sensorial'&&(swordsmanState(actor).lionSpent??0)>0&&actor.items.some(i=>i.system.identifier==='aura-leao'&&i.getFlag('oprpg-native','masteryGift')===id))throw new Error('Devolva os PA investidos da Aura Leão antes de retirar Aptidão Sensorial.');
 const linked=actor.items.filter(entry=>entry.getFlag('oprpg-native','masteryGift')===id),effects=actor.effects.filter(effect=>effect.flags?.['oprpg-native']?.mastery?.sourceItem===item.uuid);
 if(effects.length)await actor.deleteEmbeddedDocuments('ActiveEffect',effects.map(effect=>effect.id));
 await actor.deleteEmbeddedDocuments('Item',[item.id,...linked.map(item=>item.id)]);
 if(!actor.items.some(entry=>masteryMetadata(entry)?.kind==='trait'&&!entry.getFlag('oprpg-native','masteryNoPA'))){const parent=actor.items.find(entry=>masteryMetadata(entry)?.kind==='mastery');if(parent)await parent.delete();}
 if(kingGift&&item.getFlag('oprpg-native','masteryKingOriginallyAllowed')===false)await actor.update({'system.haki.kingAllowed':false});
 const actorUpdates={'system.resources':actor.system.resources.filter(row=>row.id!=='item:'+item.id&&!linked.some(entry=>row.id==='item:'+entry.id))};
 if(!noPA&&['voz-soberana','all-might','mente-espirituosa','corpo-espirituoso'].includes(id)){
  if(!(pool?.spent>0))actorUpdates['flags.oprpg-native.masteries.ambition.-='+id]=null;
  if(!(id==='corpo-espirituoso'&&(masteryState(actor).progress?.[id]?.credited??0)>0))actorUpdates['flags.oprpg-native.masteries.progress.-='+id]=null;
 }
 await actor.update(actorUpdates);
});}
export function operateMastery(item,{choice='defense',voice='message',points=1,...options}={}){return actorCommand(item.actor,async()=>{
 if(masteryMetadata(item)?.expanded)return operateExpandedMasteryInside(item,{...options,choice:choice==='defense'?undefined:choice,points});
 const actor=item.actor,id=item.system.identifier,meta=masteryMetadata(item);if(!masteryTrait(actor,id))throw new Error('A característica está desativada.');
 const toggle=id==='liberacao-magnifica'?'royal-aura':id==='alcance-galatico'?{cone:'galactic-ready',damage:'galactic-damage-ready'}[choice]:null;
 if(toggle==='galactic-damage-ready'&&(!Number.isInteger(points)||points<1))throw new Error('Escolha uma quantidade inteira positiva de Dados de Poder.');
 const active=toggle&&masteryEffect(actor,toggle);if(active){
  if(toggle==='galactic-damage-ready'&&active.flags['oprpg-native'].mastery.points!==points){const available=actor.system.resources.find(row=>row.id==='item:'+item.id)?.value??item.system.uses.value;if(points>available)throw new Error('Dados de Poder insuficientes.');await active.update({'flags.oprpg-native.mastery.points':points});return {prepared:true};}
  if(toggle==='royal-aura'){const selfLocks=actor.effects.filter(effect=>effect.flags?.['oprpg-native']?.mastery?.kind==='fruit-lock'&&effect.flags['oprpg-native'].mastery.aura===active.uuid);if(selfLocks.length)await actor.deleteEmbeddedDocuments('ActiveEffect',selfLocks.map(effect=>effect.id));}
  await active.delete();return {ended:true};
 }
 if(['galactic-ready','galactic-damage-ready'].includes(toggle)){
  const reserve=actor.system.resources.find(row=>row.id==='item:'+item.id),available=reserve?.value??item.system.uses.value;
  if(available<(toggle==='galactic-damage-ready'?points:1))throw new Error('Dados de Poder insuficientes.');
  const other=masteryEffect(actor,toggle==='galactic-ready'?'galactic-damage-ready':'galactic-ready');if(other)await other.delete();
  await actor.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,toggle,{points:toggle==='galactic-damage-ready'?points:1})]);return {prepared:true};
 }
 if(meta.action==='passive'){const {postItemDescription}=await import('./item-description.mjs');return postItemDescription(item);}
 if(meta.action==='premeditated'&&!['defense','attack','negate','stop-attack','stop-standing'].includes(choice))throw new Error('Escolha um benefício de Batalha Premeditada.');
 if(meta.action==='premeditated'&&!hasPremeditatedHakiActive(actor))throw new Error('Ative Perceber Presença ou Antevisão no painel de Haki para usar Batalha Premeditada.');
 if(meta.action==='galactic'&&choice!=='impulse')throw new Error('Escolha cone ou impulso.');
 if(meta.action==='negate'){assertMasteryActivity(item,{activation:'reaction',powerCost:0});if(hakiEffect(actor,'no-reaction'))throw new Error('Sua reação está impedida até o início do seu próximo turno.');}
 let sovereigntyTalent=null;
 if(meta.action==='voice'&&voice==='sovereignty'){sovereigntyTalent=hakiTalent(actor,'soberania-do-rei');if(!sovereigntyTalent)throw new Error('Aprenda o talento Soberania do Rei para liberá-lo com Voz Soberana.');}
 const context=combatContext(game.combat,actor),plannedAction=meta.action==='aura'?'bonus':meta.action==='negate'?'reaction':meta.action==='galactic'&&choice==='impulse'?'bonus':null;
 const combatUpdates=plannedAction&&context?{'system.combat.state':activationPlan(actor.system.combat?.state??{},{context,category:'feature',activation:plannedAction,countsAsTechnique:false}).state}:{};
 const state=masteryState(actor),round=game.combat?.started?game.combat.id+':'+game.combat.round:null;
 if(meta.action==='premeditated'&&round&&state.premeditatedRound===round)throw new Error('Batalha Premeditada já foi usada nesta rodada.');
 const resources=structuredClone(actor.toObject().system.resources),recovery=await spendItemUse(item,resources);let effect=null,note='';
 const actorUpdates={'system.resources':resources,'flags.oprpg-native.masteries':state,...combatUpdates};
 if(meta.action==='aura')effect=masteryEffectData(item,'royal-aura',{seconds:masteryParameter(actor,id,'duration',60),radius:masteryParameter(actor,id,'radius',18),outcome:item.getFlag('oprpg-native','auraOutcome')??'frightened',seen:[]});
 if(meta.action==='negate'||meta.action==='premeditated'&&choice==='negate')effect=masteryEffectData(item,'negate-damage');
 if(meta.action==='negate')note='Reação preparada: o próximo dano recebido será reduzido a 0.';
 const selectedTarget=meta.action==='premeditated'&&choice.startsWith('stop-')?(options.targetUUID?await fromUuid(options.targetUUID):[...(game.user?.targets??[])].length===1?[...(game.user.targets)][0]?.actor:null):null;
 if(meta.action==='premeditated'){
  if(round)state.premeditatedRound=round;
  if(choice==='defense')effect=masteryEffectData(item,'premeditated-defense',{boundary:timedBoundary(game.combat,actor,{point:'start'}),...(!game.combat?.started?{seconds:6}:{}),rules:[{kind:'defense',key:'',amount:masteryParameter(actor,id,'defense',5),scale:'fixed'}]});
  if(choice==='attack'){effect=masteryEffectData(item,'premeditated-attack');note='O próximo ataque comum pela arma será adicional, sem consumir ação ou reação.';}
  if(choice==='stop-attack')note=selectedTarget?`Ataque de ${selectedTarget.name} (a até 1,5 m) impedido.`:'Ataque da criatura a até 1,5 m impedido.';
  if(choice==='stop-standing')note=selectedTarget?`${selectedTarget.name} (a até 1,5 m) não se levanta e perde metade do deslocamento.`:'A criatura a até 1,5 m não se levanta e perde metade do deslocamento.';
 }
 if(meta.action==='galactic')note='Impulso de até '+masteryParameter(actor,id,'movement',18)+' m. Posicione o token; pode levar objeto ou estrutura Enorme ou menor.';
 if(meta.action==='voice'){
  if(voice==='sovereignty'){
   const sovRank=hakiRank(actor,'soberania-do-rei');
   effect=hakiEffectData(sovereigntyTalent,'soberania-do-rei',{seconds:hakiParameter(actor,'soberania-do-rei','duration',60),radius:hakiParameter(actor,'soberania-do-rei','range'+sovRank,[15,30,60][sovRank-1])});
   actorUpdates['system.haki.active']=[...new Set([...(actor.system.haki.active??[]),'soberania-do-rei'])];
   note='Soberania do Rei liberada enquanto inconsciente. Resolva os alvos pelo Haki.';
  }else note='Mensagem telepática a até '+masteryParameter(actor,id,'range',100)+' m. As criaturas identificam sua localização.';
 }
 if(meta.action==='prophecy')note='O Narrador descreve a previsão conforme Visão Mística. Os valores de Vidente são administrados separadamente.';
 const created=effect?await actor.createEmbeddedDocuments('ActiveEffect',[effect]):[];
 try{await actor.update(actorUpdates);}catch(error){if(created.length)await actor.deleteEmbeddedDocuments('ActiveEffect',created.map(effect=>effect.id));throw error;}
 if(meta.action==='aura'&&created[0]&&hasAkumaNoMi(actor)){
  const seconds=masteryParameter(actor,id,'duration',60);
  await actor.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,'fruit-lock',{seconds,aura:created[0].uuid})]);
  const {suppressFruitInside}=await import('./mastery-runtime.mjs');
  await suppressFruitInside(actor);
 }
 if(choice==='stop-standing'&&selectedTarget?.isOwner){
  await selectedTarget.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,'premeditated-half-move',{boundary:timedBoundary(game.combat,selectedTarget,{point:'end',next:false}),...(!game.combat?.started?{seconds:6}:{})})]);
 }
 await showRecoveryRoll(actor,recovery);
 if(note){try{await postNauticalNotice(actor,{title:item.name,text:note,category:'feature'});}catch(error){ui.notifications.warn('Uso registrado; o cartão não pôde ser enviado.');}}
 return {applied:true};
});}
