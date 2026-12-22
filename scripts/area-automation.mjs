import {techniqueRules} from './technique-effects.mjs';
import {expandedMasteryTargetInside} from './mastery-expanded-runtime.mjs';
import {AREA_SHAPES,areaPlan,nativeAreaShape,areaTokens,saveDamageFactor} from './area-rules.mjs';
import {resolveAgainstTargets,savingThrow} from './target-resolution.mjs';
import {damageActor} from './services.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {guerrilheiroEffect} from './guerrilheiro-rules.mjs';
import {swordsmanEffect} from './swordsman-rules.mjs';
import {blacklegEffect} from './blackleg-rules.mjs';
import {issueSheetRollToken} from './chat-auth.mjs';
const authority=message=>{const requester=game.users.get(message?.flags?.['oprpg-native']?.area?.action?.requester),driver=requester?.isGM&&requester.active?requester:game.users.activeGM;return game.user.isGM&&(!driver||driver.id===game.user.id);};
const queues=new Map();
const esc=value=>foundry.utils.escapeHTML(String(value??''));
function areaReceipt(message){const flags=message.flags?.['oprpg-native'],uuid=flags?.area?.originMessageUUID??message.uuid;return game.messages.find(row=>row.author?.isGM&&row.flags?.['oprpg-native']?.internalAreaReceipt?.messageUUID===uuid);}
export function areaSavedContext(message){const receipt=areaReceipt(message),record=receipt?.flags['oprpg-native'].internalAreaReceipt;return record?structuredClone({actorUUID:receipt.flags['oprpg-native'].actorUUID,operation:record.operation,damage:record.damage??[],saves:record.state.saves??[]}):null;}
export async function syncAreaReceiptDamage(message,damage){
 if(!game.user?.isGM)return false;
 const receipt=areaReceipt(message);
 if(!receipt)return false;
 await receipt.update({'flags.oprpg-native.internalAreaReceipt.damage':structuredClone(damage)});
 return true;
}
const affected= (target,sourceUUID)=>!target.getFlag('oprpg-native','cyborgProtoOwner')&&(!guerrilheiroEffect(target,'crater')||target.uuid===sourceUUID);
function choosesAreaTargets(item,activityId){
 if(item.system?.origin!=='official')return false;
 const tags=item.system.tags??[],id=item.system.identifier;
 return (id==='death-blossom'&&tags.includes('style:atirador'))||
  (id==='death-wink'&&activityId==='galaxy-wink'&&tags.includes('style:okama-kenpo'));
}
export function areaResultsHTML(area,operation){
 if(!area)return '';
 const source=operation?.resolution;
 return `<section class="op-chat-saves" aria-label="Salvaguardas da área"><h4>${esc(ATTRIBUTES[source?.saveAttribute]??'Salvaguardas')}${area.dc!==undefined?` · CD ${area.dc}`:''}</h4>${(area.saves??[]).map(save=>`<div class="op-chat-save-row"><span>${esc(save.name)}</span><b>${save.total??'—'}</b><strong class="${save.success?'is-hit':'is-miss'}">${save.success?'Sucesso':'Falha'}</strong></div>`).join('')}${area.processing?'<p>Resolvendo automaticamente…</p>':''}${area.error?`<p role="alert">${esc(area.error)}</p><button type="button" data-op-chat="area-retry">Tentar novamente</button>`:''}${area.applied?.length?`<p>${area.applied.map(result=>`${esc(result.name)}: ${result.duplicate?'já aplicado':result.total??0}${result.techniqueConditions?.length?` · ${result.techniqueConditions.map(esc).join(', ')}`:''}`).join(' · ')}</p>`:''}${area.saves&&!area.saves.length&&!area.processing&&!area.error?'<p>Nenhum token inteiramente dentro da área.</p>':''}</section>`;
}
async function configureArea(item,activity,activityId){
 let plan=areaPlan(activity);if(!plan||plan.ready)return plan;
 const choice=await foundry.applications.api.DialogV2.prompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Configurar área da atividade'},content:`<p>O alcance escrito não define todas as medidas. Salve uma vez para os próximos usos.</p><label>Forma<select name="shape">${Object.entries(AREA_SHAPES).filter(([key])=>!['auto','none'].includes(key)).map(([key,label])=>`<option value="${key}" ${key===plan.shape?'selected':''}>${label}</option>`).join('')}</select></label><label>Raio / comprimento (${esc(canvas.scene.grid.units)})<input name="distance" type="number" min="0.01" step="any" value="${plan.distance||''}" required></label><label>Largura da linha (${esc(canvas.scene.grid.units)})<input name="width" type="number" min="0" step="any" value="${plan.width}"></label>`,ok:{label:'Salvar e posicionar',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return {shape:f.shape.value,distance:Number(f.distance.value),width:Number(f.width.value)};}}});
 if(!choice)return null;
 plan=areaPlan({area:choice});if(!plan?.ready)throw new Error('Informe as medidas positivas; linhas também exigem largura.');
 const index=activityId==='primary'?-1:item.system.variants.findIndex(variant=>variant.id===activityId);
 if(activityId!=='primary'&&index<0)throw new Error('Atividade removida. Reabra o item.');
 await item.update({[index<0?'system.activity.area':`system.variants.${index}.activity.area`]:choice});
 return plan;
}
export async function prepareAreaPlacement(item,activity,activityId='primary',{save=false}={}){
 let plan=areaPlan(activity);
 if(!plan)return {required:false};
 if(typeof canvas==='undefined'||!canvas.ready)throw new Error('Abra uma cena com grid para posicionar a área.');
 if(save&&!game.users.activeGM&&!game.user.isGM)throw new Error('Um mestre precisa estar conectado para resolver os alvos automaticamente.');
 plan=await configureArea(item,activity,activityId);if(!plan)return {cancelled:true};
 const token=item.actor.getActiveTokens?.().find(token=>token.scene?.id===canvas.scene.id)?.document;
 const shape=nativeAreaShape(plan,canvas.dimensions.distancePixels,token);
 const region=await canvas.regions.placeRegion({name:item.name,shapes:[shape],color:game.user.color,restriction:{enabled:true},levels:[canvas.level.id],visibility:CONST.REGION_VISIBILITY.ALWAYS,highlightMode:'coverage',displayMeasurements:true},{create:false});
 if(!region)return {cancelled:true};
 region.updateShapeConstraints();
 const tokens=areaTokens(region,{surgicalControl:activity.surgicalControl}).filter(target=>(plan.shape!=='emanation'||target.id!==token?.id)&&affected(target.actor,item.actor.uuid)&&(!activity.fruitTargetUUIDs||activity.fruitTargetUUIDs.includes(target.actor.uuid)));
 for(const marked of [...game.user.targets])marked.setTarget(false);
 for(const target of tokens)target.object?.setTarget(true,{releaseOthers:false});
 const area={sceneUUID:canvas.scene.uuid,levelId:canvas.level.id,geometry:region.toObject().shapes,constraints:region.toObject()._shapeConstraints,shape:plan.shape,sourceTokenUUID:token?.uuid??null};
 return {required:true,area,targetUUIDs:tokens.map(t=>t.actor?.uuid).filter(Boolean)};
}
export async function positionActivityArea(message,item){
 const flags=message.flags['oprpg-native'];
 if(flags.card.resolution?.manualRegion)return {required:false};
 const prepared=await prepareAreaPlacement(item,{...flags.card.activity,fruitTargetUUIDs:flags.card.resolution?.fruitTargetUUIDs},flags.activityId,{save:true});
 if(!prepared.required)return prepared;
 if(choosesAreaTargets(item,flags.activityId)&&game.user.targets.size){
  const candidates=[...game.user.targets];
  const selected=await foundry.applications.api.DialogV2.prompt({
   window:{title:'Escolher alvos da técnica'},
   content:candidates.map(token=>`<label><input type="checkbox" name="${esc(token.document.uuid)}" checked> ${esc(token.name)}</label>`).join(''),
   ok:{label:'Confirmar alvos',callback:(_event,_button,app)=>new FormData(app.element.querySelector('form'))},
   rejectClose:false
  });
  if(!selected)return {cancelled:true};
  for(const token of candidates)if(!selected.has(token.document.uuid))token.setTarget(false);
 }
 await message.update({'flags.oprpg-native.area':prepared.area});
 return {required:true};
}
async function writeArea(message,state){
 await message.update({'flags.oprpg-native.area':state});
 const id=message.flags['oprpg-native'].card?.blindResultId,copy=game.messages.get(id);
 if(copy)await copy.update({'flags.oprpg-native.area':{...state,originMessageUUID:message.uuid}});
}
export async function requestAreaAction(message,kind='saves',multiplier=1){
 if(message.flags?.['oprpg-native']?.area?.originMessageUUID)message=await fromUuid(message.flags['oprpg-native'].area.originMessageUUID);
 if(!message?.isContentVisible)throw new Error('Cartão indisponível.');
 const actor=await fromUuid(message.flags?.['oprpg-native']?.actorUUID);
 if(!actor?.isOwner||!message.isOwner)throw new Error('O dono da atividade ou o mestre pode solicitar esta aplicação.');
 if(!game.users.activeGM&&!game.user.isGM)throw new Error('Um mestre precisa estar conectado.');
 if(!['saves','rollDamage','damage'].includes(kind)||![1,.5,.25].includes(multiplier))throw new Error('Operação de área inválida.');
 let psychicDamage=null;
 if(kind==='damage'&&message.flags?.['oprpg-native']?.operation?.resolution?.swordsmanPsychic==='partial'){
  const picked=await foundry.applications.api.DialogV2.prompt({
   classes:['oprpg-native','op-dialog','op-flow'],
   window:{title:'Aura do Leão · dano Psíquico'},
   content:'<label>Parcela de dano a converter para Psíquico<input required type="number" name="psychicDamage" min="0" step="1" value="0"></label>',
   ok:{label:'Aplicar',callback:(_e,_b,app)=>Number(app.element.querySelector('form').elements.psychicDamage.value)}
  });
  if(picked===null||picked===undefined||!Number.isInteger(picked)||picked<0)return [];
  psychicDamage=picked;
 }
 const action={id:foundry.utils.randomID(),kind,multiplier,requester:game.user.id,tokens:[...game.user.targets].map(token=>token.document.uuid),...(psychicDamage!==null?{psychicDamage}:{})};
 await message.update({'flags.oprpg-native.area.action':action});
 if(authority(message))await queueAreaAction(message,game.user.id);
 return [{name:'Área',pending:true}];
}
async function processAreaAction(message,userId){
 const flags=message.flags?.['oprpg-native'];let state=structuredClone(flags?.area),receipt=areaReceipt(message);const action=state?.action;let operation=structuredClone(receipt?.flags['oprpg-native'].internalAreaReceipt.operation);let used;
 if(!action||state.completedAction===action.id)return;
 const requester=game.users.get(userId??action.requester),actor=await fromUuid(receipt?.flags['oprpg-native'].actorUUID??flags.actorUUID),item=await fromUuid(operation?.itemUUID??flags.itemUUID);
 if(!requester||action.requester!==requester.id||!actor?.testUserPermission(requester,'OWNER')||!message.testUserPermission(requester,'OWNER')||item?.actor?.uuid!==actor.uuid)throw new Error('Solicitação de área sem uma atividade controlada válida.');
 if(!['saves','rollDamage','damage'].includes(action.kind)||![1,.5,.25].includes(action.multiplier))throw new Error('Operação de área inválida.');
 // Player-owned chat flags are requests; only a GM-authored receipt authorizes saves and damage.
 if(receipt)state={...structuredClone(receipt.flags['oprpg-native'].internalAreaReceipt.state),action};
 else {if(action.kind!=='saves')throw new Error('Esta área ainda não possui salvaguardas registradas pelo mestre.');const {sceneUUID,levelId,geometry,constraints,shape,sourceTokenUUID}=state;state={sceneUUID,levelId,geometry,constraints,shape,sourceTokenUUID,action};}
 const scene=await fromUuid(state.sceneUUID);
 if(scene?.documentName!=='Scene'||!scene.levels.has(state.levelId)||state.geometry?.length!==1||!['circle','cone','line','emanation'].includes(state.geometry[0].type))throw new Error('Área ou cena indisponível.');
 let region=state.regionUUID?await fromUuid(state.regionUUID):null;
 if(!region){const [created]=await scene.createEmbeddedDocuments('Region',[{name:item.name,shapes:state.geometry,_shapeConstraints:state.constraints,color:requester.color,restriction:{enabled:true},levels:[state.levelId],visibility:CONST.REGION_VISIBILITY.ALWAYS,highlightMode:'coverage',displayMeasurements:true,ownership:{[requester.id]:CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER},flags:{'oprpg-native':{areaMessage:message.uuid}}}]);region=created;state.regionUUID=region.uuid;}
 if(region.parent!==scene||region.getFlag('oprpg-native','areaMessage')!==message.uuid)throw new Error('Área vinculada a outra atividade.');
 // V14 cannot recompute these constraints when the GM is viewing another scene.
 if(!region.toObject()._shapeConstraints&&state.constraints)await region.update({_shapeConstraints:state.constraints},{_updateShapeConstraints:{[region.id]:true}});
 if(!receipt){
  const {activityFor,useActivity}=await import('./services.mjs'),options=flags.card?.options??{},variantId=flags.activityId==='primary'?null:flags.activityId;
  if(activityFor(item,variantId,options.swordsman).resolution.kind!=='save')throw new Error('Esta atividade não usa salvaguarda.');
  used=await useActivity(item,{...options,requestId:options.requestId,variantId,suppressChat:true});
  if(!used.operation)throw new Error('Este uso já foi cobrado. Consulte o cartão original.');
  operation=used.operation;
  receipt=await ChatMessage.create({content:'<p>Registro de resolução da área.</p>',whisper:game.users.filter(user=>user.isGM).map(user=>user.id),flags:{'oprpg-native':{actorUUID:actor.uuid,internalAreaReceipt:{messageUUID:message.uuid,requestId:operation.requestId,operation,state}}}});
 }
 await message.update({'flags.oprpg-native.-=operation':null});
 if(used){await message.update({'flags.oprpg-native.-=damage':null});const {deliverActivityCard}=await import('./activity-chat.mjs');await deliverActivityCard(item,{...used,message,sheetToken:issueSheetRollToken()});}
 await message.update({'flags.oprpg-native.operation':operation});
 const persist=async()=>{await receipt.update({'flags.oprpg-native.internalAreaReceipt.state':state});await writeArea(message,state);};
 state.processing=true;state.error=null;await persist();
 if(action.kind==='saves'&&!operation.prepared){
  state.saves??=[];state.saveRequester=action.requester;
  if(!state.targets){
   const chosen=choosesAreaTargets(item,operation.activityId)?new Set(Array.isArray(action.tokens)?action.tokens:[]):null;
   state.targets=areaTokens(region,{surgicalControl:operation.activity.surgicalControl})
    .filter(token=>(!chosen||chosen.has(token.uuid))&&(state.shape!=='emanation'||token.uuid!==state.sourceTokenUUID)&&affected(token.actor,actor.uuid)&&(!operation.resolution.fruitTargetUUIDs||operation.resolution.fruitTargetUUIDs.includes(token.actor.uuid)))
    .map(token=>token.uuid);
   await persist();
  }
  const candidates=(await Promise.all(state.targets.map(uuid=>fromUuid(uuid)))).filter(token=>token?.actor);
  operation.basicTargetCount=new Set(candidates.map(t=>t.actor.uuid)).size;
  await receipt.update({'flags.oprpg-native.internalAreaReceipt.operation':operation});await message.update({'flags.oprpg-native.operation.basicTargetCount':operation.basicTargetCount});
  state.dc=operation.resolution.saveDC??flags.card.saveDC??8+actor.system.proficiency.bonus+actor.system.attributes[operation.activity.attribute].modifier;
  for(const token of candidates){
   if(state.saves.some(save=>save.actorUUID===token.actor.uuid))continue;
   const result=await savingThrow(token.actor,operation.resolution.saveAttribute,state.dc,{createMessage:false,automaticFailure:operation.resolution.automaticFailure,disadvantage:operation.resolution.saveDisadvantage});
   state.saves.push({tokenUUID:token.uuid,actorUUID:token.actor.uuid,name:token.name,total:result.roll?.total??null,success:result.success,automaticFailure:Boolean(result.automaticFailure),attribute:operation.resolution.saveAttribute,dc:state.dc,roll:result.roll?.toJSON()??null});
   await persist();
  }
 }else if(action.kind==='rollDamage'&&!operation.prepared){
  let damage=receipt.flags['oprpg-native'].internalAreaReceipt.damage;
  if(!damage){const {rollDamage}=await import('./services.mjs');damage=(await rollDamage(item,{operation,variantId:operation.activityId==='primary'?null:operation.activityId,createMessage:false})).components;await receipt.update({'flags.oprpg-native.internalAreaReceipt.damage':damage});}
  const {recordActivityDamage}=await import('./activity-chat.mjs');await recordActivityDamage(message,damage);
 }else if(action.kind==='damage'&&!operation.prepared){
  if(!state.saves)throw new Error('Aguarde as salvaguardas automáticas.');
  if(!Array.isArray(action.tokens)||!action.tokens.length)throw new Error('Marque os alvos da área pela mira.');
  const selected=state.saves.filter(save=>action.tokens.includes(save.tokenUUID));
  if(selected.length!==new Set(action.tokens).size)throw new Error('Há alvos sem salvaguarda desta área. Use somente os alvos já testados.');
  const {activityDamageComponents,activityDamageOptions,recordActivityDamage}=await import('./activity-chat.mjs'),damage=receipt.flags['oprpg-native'].internalAreaReceipt.damage;
  if(!damage&&operation.activity.damageFormula?.trim())throw new Error('Role o dano no cartão antes de aplicar.');
  if(damage&&JSON.stringify(flags.damage)!==JSON.stringify(damage))await recordActivityDamage(message,damage);
  state.applied??=[];
  for(const save of selected){
   const token=await fromUuid(save.tokenUUID),target=token?.actor;if(!target||target.uuid!==save.actorUUID)throw new Error('Um alvo da área não está mais disponível.');
   if(state.applied.some(result=>result.actorUUID===target.uuid))continue;
   let result={total:0,prevented:true},techniqueConditions;
   if(affected(target,actor.uuid)){
    const source=operation.resolution;
    const shield=swordsmanEffect(target,'shield');
    const swordDefenseUUID=shield&&['manual',operation.requestId].includes(shield.flags?.['oprpg-native']?.swordsman?.against)?target.uuid:null;
    const psychicDamage=Number.isInteger(action.psychicDamage)?action.psychicDamage:null;
    const hasParry=Boolean(blacklegEffect(target,'parry')&&['strength','dexterity'].includes(source.saveAttribute)&&['manual',operation.requestId].includes(blacklegEffect(target,'parry').flags?.['oprpg-native']?.blackleg?.against));
    const hasConditions=source.techniqueTarget||Boolean(swordDefenseUUID)||hasParry||source.swordsmanPsychic==='partial'||source.whirlpool||techniqueRules(target).some(r=>r.key==='rolling-aesthe')||source.status||source.statusOnSuccess||source.secondarySaveAttribute||source.secondaryStatus||source.targetConditions?.length;
    const areaDamage=(defender,success,appliedFactor)=>{
     if(!damage?.length)return [];
     const factor=appliedFactor??saveDamageFactor(defender,source.saveAttribute,source.onSave,success,{ignoreEvasion:source.masteryNoEvasion||source.guerrilheiroIgnoreEvasion});
     return activityDamageComponents(operation,damage,action.multiplier).map(component=>({...component,amount:Math.floor(component.amount*factor)}));
    };
    if(hasConditions&&target.type!=='ship'){
     // Reuse the recorded primary save. The resolver handles secondary saves and timed effects.
     const extraDamage=(operation.extraDamageComponents??[]).map(()=>0);
     const [resolved]=await resolveAgainstTargets(item,operation,{targets:[target],damage:0,extraDamage,area:true,savedSaves:[save],areaDamage,swordDefenseUUID,psychicDamage});
     result=resolved.result??{duplicate:resolved.duplicate,total:0};techniqueConditions=resolved.techniqueConditions;
    }else{
     const components=areaDamage(target,save.success);
     if(components.some(component=>component.amount>0))result=await damageActor(target,activityDamageOptions(operation,item,components,{area:true}));
     if(!result.duplicate)await expandedMasteryTargetInside(item,target,operation,{hit:true,success:save.success,damage:result.total??0});
    }
   }
   state.applied.push({actorUUID:target.uuid,name:save.name,total:result.total??0,duplicate:Boolean(result.duplicate),...(techniqueConditions?.length?{techniqueConditions}:{})});
   await persist();
  }
 }
 state.processing=false;state.completedAction=action.id;state.action=null;await persist();
 if(used?.deliveryError)throw new Error('Uso registrado. '+used.deliveryError);
}
function queueAreaAction(message,userId){
 const before=queues.get(message.id)??Promise.resolve();
 const next=before.catch(()=>{}).then(()=>processAreaAction(message,userId)).catch(async error=>{console.error('OP RPG · área',error);const receipt=areaReceipt(message);const state=structuredClone(receipt?.flags['oprpg-native'].internalAreaReceipt.state??message.flags?.['oprpg-native']?.area);if(state){state.processing=false;state.error=error.message;state.action=null;if(receipt)await receipt.update({'flags.oprpg-native.internalAreaReceipt.state':state});await writeArea(message,state);}});
 queues.set(message.id,next);void next.finally(()=>{if(queues.get(message.id)===next)queues.delete(message.id);});return next;
}
export function registerAreaAutomation(){
 Hooks.on('renderChatMessageHTML',(message,html)=>{if(message.flags?.['oprpg-native']?.internalAreaReceipt){html.hidden=true;html.style.display='none';}});
 Hooks.on('deleteChatMessage',message=>{if(authority(message))for(const receipt of game.messages.filter(row=>row.flags?.['oprpg-native']?.internalAreaReceipt?.messageUUID===message.uuid))void receipt.delete();});
 Hooks.on('updateChatMessage',(message,changes,_options,userId)=>{const changed=changes.flags?.['oprpg-native']?.area,action=changed?.action??changes['flags.oprpg-native.area.action'];if(action?.id&&authority(message))void queueAreaAction(message,userId);const state=message.flags?.['oprpg-native']?.area;if(changed?.completedAction&&state.saveRequester===game.user.id&&!state.processing&&!state.applied?.length&&canvas.scene?.uuid===state.sceneUUID){for(const token of [...game.user.targets])token.setTarget(false);for(const save of state.saves??[])canvas.tokens.placeables.find(token=>token.document.uuid===save.tokenUUID)?.setTarget(true,{releaseOthers:false});}});
 const resume=()=>{if(!game.ready)return;for(const message of game.messages)if(message.flags?.['oprpg-native']?.area?.action&&authority(message))void queueAreaAction(message);};
 Hooks.once('ready',resume);Hooks.on('userConnected',resume);
}
