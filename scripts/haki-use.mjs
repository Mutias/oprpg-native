import {armamentFlameDamageOptions,armamentFlameDamageType,hakiOffensiveFormula,hakiInfusedForms} from './haki-effects.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
import {actorCommand} from './services.mjs';
import {assertMasteryActivity,masteryTrait,masteryParameter,masteryDiscount} from './mastery-rules.mjs';
import {activationPlan,combatContext} from './combat-rules.mjs';
import {timedBoundary,lifecycleOf} from './lifecycle.mjs';
import {controlsFor,needsConfirmation} from './haki-controls-rules.mjs';
import {hakiTalent,hakiRank,hakiState,hakiParameter,hakiShieldMax,hakiEnabled,synchronizeHakiEffects} from './haki-rules.mjs';
import {postItemDescription} from './item-description.mjs';

export const hakiResourceId=(item,key=item.system.identifier)=>'haki:'+item.id+(key===item.system.identifier?'':':'+key.split(':').slice(1).join(':'));
export function hakiControls(item){
 const actor=item.actor,rank=Math.min(item.system.hakiTalent.maxRank??3,Math.max(1,item.system.hakiTalent.rank??0));
 return controlsFor(item,rank,{armored:hakiRank(actor,'corpo-armadurado')>=3&&actor.system.haki.active.includes('corpo-armadurado'),supreme:hakiRank(actor,'armadura-suprema')>=3}).map(control=>{
  const reserve=actor.system.resources.find(row=>row.id===hakiResourceId(item,control.key)),max=control.uses?Math.max(0,hakiParameter(actor,item.system.identifier,'uses:'+control.key,control.uses)):0,rawCost=control.pp?Math.max(0,hakiParameter(actor,item.system.identifier,'cost:'+control.key,control.pp)):0,discount=rawCost>0?masteryDiscount(actor):0,cost=rawCost>0&&discount>0?Math.max(masteryParameter(actor,'energia-impetuosa','minimum',1),rawCost-discount):rawCost;
  if(!Number.isSafeInteger(max)||!Number.isSafeInteger(cost)||max>1000||cost>1000)throw new Error('Custos e usos de Haki precisam ser inteiros entre 0 e 1000. Edite o efeito do talento.');
  let detail=control.detail;const id=item.system.identifier;
  if(id==='endurecimento-defensivo')detail=hakiShieldMax(actor)+' PE · resistência do escudo';
  if(id==='previsao')detail='Passivo · +'+hakiParameter(actor,id,'attack',rank)+' no acerto comum e de técnicas';
  if(id==='corpo-armadurado')detail='+'+hakiParameter(actor,id,'save',2)+' em salvaguardas · '+hakiParameter(actor,id,'duration',60)+' segundos';
  if(id==='endurecimento-ofensivo')detail='+'+hakiOffensiveFormula(actor,rank)+' de dano comum';
  if(id==='chama-do-armamento'&&actor.system.haki.active.includes(id))detail+=` · Dano: ${DAMAGE_TYPES[armamentFlameDamageType(actor)]??'Fogo'}`;
  if(id==='ataque-infuso'){const labels={melee:'Arma corpo a corpo',unarmed:'Desarmado',ranged:'À distância'};detail='Formas: '+hakiInfusedForms(actor).map(f=>labels[f]??f).join(', ');}
  if(id==='soberania-do-rei'&&masteryTrait(actor,'emissao-deifica'))detail+=' · +'+masteryParameter(actor,'emissao-deifica','sovereigntyDC',3)+' CD (Emissão Deífica)';
  if(id==='emissao-de-autoridade'&&masteryTrait(actor,'emissao-deifica')){const km=masteryParameter(actor,'emissao-deifica','range');detail+=' · '+(km>0?'+'+km+' km':'120 m')+' · Vontade (Haki) CD 15 fora de visão';}
  if(control.key==='vidente'&&masteryTrait(actor,'visao-mistica')){const values=['first','second','third'].map((key,index)=>masteryParameter(actor,'visao-mistica',key,[1,12,20][index]));return {...control,detail:values.join(' · ')+' · substitui o d20',id:item.id,pp:cost,uses:values.length,remaining:values.filter(value=>actor.system.resources.find(row=>row.id==='mastery:vidente:'+value)?.value!==0).length,active:false,rank,focus:item.system.hakiTalent.focus};}
  const prophecy=control.key==='vidente'&&!masteryTrait(actor,'visao-mistica')?(hakiState(actor).vidente??[]).filter(row=>!row.used).length:null;
  return {...control,detail,id:item.id,pp:cost,uses:max,remaining:prophecy??(reserve?Math.max(0,max-(reserve.max-reserve.value)):max),active:actor.system.haki.active.includes(control.key),rank,focus:item.system.hakiTalent.focus};
 });
}
export function hakiUseProfile(identifier,rank=1){const control=controlsFor({id:identifier,name:identifier,maxRank:3},rank)[0];return {max:control.uses,cost:control.pp,recovery:control.recovery,toggle:control.kind==='toggle',reference:control.kind==='reference'};}
export const learnedHakiSummary=actor=>[...(actor.items??[])].filter(item=>item.type==='hakiTalent'&&actor.system.haki?.learned?.includes(item.uuid)).map(item=>{const [control]=hakiControls(item);return {id:item.id,name:item.name,rank:control.rank,source:item.system.source,active:control.active,toggle:control.kind==='toggle',reference:control.kind==='reference',cost:control.pp,max:control.uses,remaining:control.remaining};});
export async function synchronizeHakiReservesInside(actor){
 const resources=structuredClone(actor.toObject().system.resources),before=JSON.stringify(resources);
 for(const item of actor.items){if(item.type!=='hakiTalent'||!hakiEnabled(actor,item.system.identifier))continue;
  for(const control of hakiControls(item)){const row=resources.find(row=>row.id===hakiResourceId(item,control.key));if(!row||!control.uses)continue;row.value=Math.max(0,control.uses-(row.max-row.value));row.max=control.uses;row.recovery=control.recovery==='encounter'?'none':control.recovery??'none';}
 }
 if(JSON.stringify(resources)!==before)await actor.update({'system.resources':resources});
}
export async function renewHakiShield(actor){return actorCommand(actor,async()=>{
 if(!hakiTalent(actor,'endurecimento-defensivo'))throw new Error('Aprenda Endurecimento Defensivo primeiro.');
 if(game.combat?.started&&game.combat.turns.some(turn=>turn.actor?.uuid===actor.uuid))throw new Error('O escudo é renovado após dez minutos fora de combate.');
 if((actor.system.haki.shieldReadyAt??0)>game.time.worldTime)throw new Error('O escudo ainda aguarda os dez minutos fora de combate.');
 await actor.update({'system.haki.shield':hakiShieldMax(actor),'system.haki.shieldReadyAt':game.time.worldTime+hakiParameter(actor,'endurecimento-defensivo','renewal',600),'system.haki.active':[...new Set([...actor.system.haki.active,'endurecimento-defensivo'])]});
});}
export function hakiEffectData(item,kind,{seconds,boundary,rules=[],statuses=[],...extra}={}){
 return {name:item.name,img:item.img,origin:item.uuid,statuses,system:{changes:[]},...(seconds!==undefined?{duration:{value:seconds,units:'seconds'},start:foundry.documents?.ActiveEffect?.getEffectStart?.()??{}}:{}) ,flags:{'oprpg-native':{haki:{kind,itemUUID:item.uuid,sourceUUID:item.actor.uuid,...(seconds!==undefined?{until:game.time.worldTime+seconds}:{}),...(boundary?{boundary}:{}),...extra},...(rules.length?{classAutomation:{version:1,style:'haki',identifier:item.system.identifier,parameters:[],rules}}:{})}}};
}
export async function useHakiTalent(item,{key=item?.system.identifier,confirmed=false,activation,requestId=foundry.utils.randomID(),option={}}={}){
 const actor=item?.actor;if(!actor?.isOwner||item.type!=='hakiTalent')throw new Error('Selecione um talento de sua ficha.');
 await synchronizeHakiEffects(item);
 return actorCommand(actor,async()=>{
  if(!actor.system.haki.learned.includes(item.uuid))throw new Error('Aprenda este talento primeiro.');
  const control=hakiControls(item).find(control=>control.key===key);if(!control)throw new Error('Esta forma não está aprendida.');
  if(needsConfirmation(control,control.active)&&!confirmed)throw new Error('Confirme o consumo no painel de Haki antes de ativar.');
  if(control.kind!=='reference'&&!hakiEnabled(actor,item.system.identifier))throw new Error('O efeito do talento está desativado. Ative-o na aba Efeitos do item.');
  if(control.kind==='reference'){await postItemDescription(item);return {profile:{reference:true},rank:control.rank,control};}
  const state=hakiState(actor);if((state.operations??[]).includes(requestId))return {duplicate:true};
  const off=control.kind==='toggle'&&control.active,pp=off?0:control.pp,uses=off?0:control.uses;
  if(actor.system.power.value<pp)throw new Error('PP insuficientes.');
  const action=off?'other':activation??control.actions?.[0]?.value??({'Ação':'action','Ação bônus':'bonus','Reação':'reaction'}[control.action]??'other');
  if(!off&&control.action==='Ação bônus ou reação'&&!['bonus','reaction'].includes(action))throw new Error('Escolha ação bônus ou reação.');
  if(!off&&control.actions&&!control.actions.some(choice=>choice.value===action))throw new Error('Escolha uma das ações disponíveis.');
  if(control.actions||control.action==='Ação bônus ou reação')state.activations={...state.activations,[key]:action};
  assertMasteryActivity(item,{activation:action,powerCost:pp});
  const updates={},resources=structuredClone(actor.toObject().system.resources),context=combatContext(game.combat,actor);
  if(uses){const id=hakiResourceId(item,key);let reserve=resources.find(row=>row.id===id);if(!reserve){reserve={id,name:control.label,value:uses,max:uses,recovery:control.recovery==='encounter'?'none':control.recovery??'none',source:item.uuid};resources.push(reserve);}reserve.value=Math.max(0,uses-(reserve.max-reserve.value));reserve.max=uses;reserve.recovery=control.recovery==='encounter'?'none':control.recovery??'none';if(reserve.value<1)throw new Error('Sem usos disponíveis.');reserve.value--;}
  if(key==='armamento-do-rei'&&context&&state.royalEpoch===context.globalEpoch)throw new Error('Armamento do Rei já utilizado neste turno.');
  if(key==='antecipar-movimentos'&&context){if(!option.targetUUID)throw new Error('Selecione o alvo da interrupção.');const stamp=context.encounter+':'+context.round+':'+option.targetUUID;if((state.movementUses??[]).includes(stamp))throw new Error('Já usado neste alvo nesta rodada.');state.movementUses=[...(state.movementUses??[]),stamp].slice(-64);}
  if(key==='superacao-majestosa'){const reserve=resources.find(row=>row.id===option.resourceId&&row.source!==item.uuid&&['long','short','shortOrLong','day'].includes(row.recovery)&&row.value<row.max);if(!reserve)throw new Error('Escolha outra reserva de característica que ainda possa recuperar um uso.');reserve.value++;}
  if(key==='previsao-sobrenatural:pp'){if(!(state.extraordinary>0))throw new Error('Sem dados extraordinários.');state.extraordinary--;updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+(control.rank>=3?2:1));}
  if(key==='vontade-do-rei'){updates['system.vitality.value']=actor.system.vitality.max;updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+Math.floor(actor.system.power.max/2));state.royalRevivalAt=game.time.worldTime+hakiParameter(actor,key,'duration',120);}
  if(key==='impeto-antecipado'||key==='defesa-suprema'&&control.rank>=3)state.commonCredit={kind:key};
  if(key==='armamento-do-rei'){state.royalEpoch=context?.globalEpoch;state.royalReady=true;}
  if(key==='ataque-infuso'){
   const forms=[...new Set((option.infusedForms??[]).filter(v=>['unarmed','melee','ranged'].includes(v)))];
   if(!forms.length||forms.length>control.rank)throw new Error(`Escolha entre 1 e ${control.rank} forma(s) de ataque.`);
   state.infusedForms=forms;
  }
  if(key==='passo-antecipado'&&context){
   const roundStamp=context.encounter+':'+context.round;
   if(state.steppedRound===roundStamp)throw new Error('Passo Antecipado já foi utilizado nesta rodada.');
   state.steppedRound=roundStamp;
  }
  if(key==='antecipacao:recuperar'||key==='antevisao-profetica'||key==='previsao-profetica'){
   const nextState=structuredClone(actor.system.combat.state??{});
   if(key==='antecipacao:recuperar'||key==='antevisao-profetica')nextState.reactionUsed=false;
   if(key==='previsao-profetica')nextState.bonusUsed=false;
   updates['system.combat.state']=nextState;
  }
  if(key==='presenca-esmagadora:dados'){const nd=Number(option.challenge);if(!Number.isInteger(nd)||nd<0||nd>40)throw new Error('Informe o ND do alvo (0–40).');state.crushingDice=nd;}
  if(key.startsWith('antevisao:')){const active=actor.system.haki.active.filter(id=>!id.startsWith('antevisao:')&&id!=='antevisao');if(!off)active.push(key);updates['system.haki.active']=active;}
  else if(control.kind==='toggle')updates['system.haki.active']=off?actor.system.haki.active.filter(id=>id!==key):[...new Set([...actor.system.haki.active,key])];
  if(key==='chama-do-armamento'&&!off){const allowed=armamentFlameDamageOptions(actor).map(entry=>entry.value),chosen=option.damageType??'fire';if(!allowed.includes(chosen))throw new Error('Escolha um tipo de dano válido para Chama do Armamento.');state.flameDamageType=chosen;}
  if(key==='endurecimento-defensivo'&&!off&&actor.system.haki.shieldReadyAt===null){updates['system.haki.shield']=hakiShieldMax(actor);updates['system.haki.shieldReadyAt']=game.time.worldTime+hakiParameter(actor,'endurecimento-defensivo','renewal',600);}
  if(!off&&control.concentration){const life=lifecycleOf(actor);if(life.concentration)throw new Error('Encerre a concentração atual antes de iniciar esta.');life.concentration={id:requestId,itemUUID:item.uuid,name:item.name};updates['flags.oprpg-native.lifecycle']=life;}
  if(off&&control.concentration){const life=lifecycleOf(actor);if(life.concentration?.itemUUID===item.uuid)delete life.concentration;updates['flags.oprpg-native.lifecycle']=life;}
  const effectSpecs=[];let createdEffects=[];
  if(key.startsWith('antevisao:')&&!off){const reaction=key.endsWith(':reacao'),amount=hakiParameter(actor,'antevisao',reaction?'reactionDefense':'defense',control.rank+(reaction?1:0));effectSpecs.push(hakiEffectData(item,key,{...(!reaction?{}:context?{boundary:timedBoundary(game.combat,actor,{point:'start'})}:{seconds:6}),rules:[{kind:'defense',key:'',amount}],...(!reaction?{concentration:requestId}:{})}));}
  if(key==='corpo-armadurado'&&!off)effectSpecs.push(hakiEffectData(item,key,{seconds:hakiParameter(actor,key,'duration',60)}));
  if(key==='soberania-do-rei'&&!off)effectSpecs.push(hakiEffectData(item,key,{seconds:hakiParameter(actor,key,'duration',60),radius:hakiParameter(actor,key,'range'+control.rank,[15,30,60][control.rank-1])}));
  if(key==='perceber-presenca'&&!off)effectSpecs.push(hakiEffectData(item,key,{concentration:requestId,range:control.rank===1?6:hakiParameter(actor,key,'range',12)}));
  if(key==='defesa-suprema')effectSpecs.push(hakiEffectData(item,key,control.rank>=2&&context?{boundary:timedBoundary(game.combat,actor,{point:'start'})}:{seconds:6,once:control.rank===1}));
  if(key==='escudo-de-vontade:reducao')effectSpecs.push(hakiEffectData(item,'fruit-half',{seconds:6,once:true}));
  if(key==='emissao-defensiva'){const mode=control.rank>=3&&option.defensiveMode==='repel'?'repel':'barrier';effectSpecs.push(hakiEffectData(item,mode,{seconds:6,once:true}));}
  if(key==='passo-antecipado')effectSpecs.push(hakiEffectData(item,'passo-antecipado',context?{boundary:timedBoundary(game.combat,actor,{point:'end'})}:{seconds:6}));
  if(key==='antevisao-profetica'||key==='previsao-profetica')effectSpecs.push(hakiEffectData(item,key,context?{boundary:timedBoundary(game.combat,actor,{point:'end'})}:{seconds:6}));
  const replacedEffects=off||key.startsWith('antevisao:')?actor.effects.filter(effect=>effect.flags?.['oprpg-native']?.haki?.itemUUID===item.uuid).map(effect=>effect.toObject()):[];
  state.operations=[...(state.operations??[]),requestId].slice(-128);updates['flags.oprpg-native.hakiState']=state;updates['system.resources']=resources;
  if(pp)updates['system.power.value']=actor.system.power.value-pp;
  if(action!=='other'&&context){
   const planned=activationPlan(updates['system.combat.state']??actor.system.combat.state,{context,category:'feature',activation:action,countsAsTechnique:false}).state;
   if(key==='antevisao-profetica')planned.reactionUsed=false;
   if(key==='previsao-profetica')planned.bonusUsed=false;
   updates['system.combat.state']=planned;
  }
  try{
   if(replacedEffects.length)await actor.deleteEmbeddedDocuments('ActiveEffect',replacedEffects.map(effect=>effect._id));
   if(effectSpecs.length){createdEffects=await actor.createEmbeddedDocuments('ActiveEffect',effectSpecs);if(control.concentration)for(const effect of createdEffects)await effect.update({'flags.oprpg-native.concentrationSource':actor.uuid,'flags.oprpg-native.concentrationId':requestId});}
   await actor.update(updates);
  }catch(error){
   const createdIds=createdEffects.filter(effect=>actor.effects.some(current=>current.id===effect.id)).map(effect=>effect.id);
   if(createdIds.length)await actor.deleteEmbeddedDocuments('ActiveEffect',createdIds);
   const missing=replacedEffects.filter(effect=>!actor.effects.some(current=>current.id===effect._id));
   if(missing.length)await actor.createEmbeddedDocuments('ActiveEffect',missing,{keepId:true});
   throw error;
  }
  const flameNote=key==='chama-do-armamento'&&!off?' · Tipo: '+(DAMAGE_TYPES[state.flameDamageType]??state.flameDamageType):'';
  try{await postItemDescription(item,{note:control.label+' · '+(off?'Desativado':control.kind==='reference'?'Consulta':'Ativado'+flameNote+(control.action?' · '+control.action:'')+(pp?' · '+pp+' PP':'')+(uses?' · 1 uso':''))});}catch(error){ui.notifications.warn('Haki aplicado. Não foi possível enviar ao chat: '+error.message);}
  return {profile:{reference:control.kind==='reference'},rank:control.rank,active:!off,control};
 });
}
