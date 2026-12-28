import {basicAbility,basicParameter} from './basic-rules.mjs';
import {individualityEffect} from './individuality-rules.mjs';
import {karateEffect} from './karate-rules.mjs';
import {actorNumbers} from './actor-numbers.mjs';
import {conditionSet,conditionModifiers} from './conditions.mjs';
import {combatContext} from './combat-rules.mjs';
import {classParameter} from './class-effects.mjs';
import {masteryStatuses} from './mastery-expanded-rules.mjs';
import {masteryEffect} from './mastery-rules.mjs';
import {consumeSheetRollToken,issueSheetRollToken,createAuthorizedChatMessage,isAuthenticatedChatMessage} from './chat-auth.mjs';
export const lifecycleOf=actor=>structuredClone(actor.getFlag('oprpg-native','lifecycle')??{timers:[]});
export const copyData=value=>JSON.parse(JSON.stringify(value));
export function canConcentrate(actor){const statuses=new Set(masteryStatuses(actor));
 if(statuses.has('paralyzed')){
  const sources=[...(actor.effects??[])].filter(e=>!e.disabled&&!e.isSuppressed&&e.statuses?.has('paralyzed'));
  if(sources.length&&sources.every(e=>e.flags?.['oprpg-native']?.techniqueRule?.maintainKanashibari))statuses.delete('paralyzed');
 }
 const dai=karateEffect(actor,'dai-uzu');if(dai&&![...actor.effects].some(effect=>effect.id!==dai.id&&!effect.disabled&&effect.statuses?.has('incapacitated')))statuses.delete('incapacitated');return !individualityEffect(actor,'seducer')&&!actor.system.vitalityState?.dead&&!conditionModifiers(conditionSet(statuses,{...actor.system.vitality,dead:actor.system.vitalityState?.dead}),{}).concentrationBlocked;}
export function concentrationDamageDC(damage,actor=null){
 if(!Number.isFinite(damage)||damage<0)throw new Error('Dano inválido.');
 const dc=Math.max(10,Math.floor(damage/2)),trained=(actor?.system.progression?.level??0)>=10&&[...(actor?.items??[])].some(item=>item.type==='feature'&&item.system.identifier==='concentracao-inabalavel');
 const cap=trained?classParameter(actor,'basic-defense','concentracao-inabalavel','concentrationCap',25):0;
 return cap>0?Math.min(dc,cap):dc;
}
export const concentrationRecipients=actor=>game.users.filter(user=>user.isGM||actor.testUserPermission(user,'OWNER')).map(user=>user.id);
const concentrationKey=held=>held?.id??held?.itemUUID;
export async function checkConcentration(actor,damage,{force=false,requestId=null,sheetToken=null}={}){
 const authorized=force?consumeSheetRollToken(sheetToken):true;
 const state=lifecycleOf(actor);if(!state.concentration||damage===0)return {required:false};
 if(individualityEffect(actor,'zone'))return {required:false,success:true,zone:true};
 const pending=force?(state.concentrationChecks??[]).find(check=>requestId?check.id===requestId:check.damage===damage&&check.source===concentrationKey(state.concentration)):null;
 if(requestId&&(!pending||pending.source!==concentrationKey(state.concentration)))throw new Error('Este teste já foi resolvido ou a concentração mudou.');
 const dc=pending?.dc??concentrationDamageDC(damage,actor);
 if(!force){
  const request={id:foundry.utils.randomID(),source:concentrationKey(state.concentration),damage,dc};
  state.concentrationChecks=[...(state.concentrationChecks??[]).filter(check=>check.source===request.source),request];
  await actor.update({'flags.oprpg-native.lifecycle':state});
  const esc=value=>foundry.utils.escapeHTML(String(value));
  try{await createAuthorizedChatMessage({speaker:ChatMessage.getSpeaker({actor}),whisper:concentrationRecipients(actor),content:`<article class="op-info-chat"><header><i class="fa-solid fa-brain" aria-hidden="true"></i><h3>Concentração · ${esc(actor.name)}</h3></header><div class="op-info-description"><p>Dano recebido: <strong>${damage}</strong> · Constituição <strong>CD ${dc}</strong></p><button type="button" data-concentration-check>Rolar concentração</button></div></article>`,flags:{'oprpg-native':{concentrationCheck:{actorUUID:actor.uuid,id:request.id}}}});}catch(error){ui.notifications.warn(`Teste de concentração pendente: Constituição CD ${dc}. Use o painel de Concentração. ${error.message}`);}
  return {required:true,pending:true,dc,damage};
 }
 let success=false,roll=null;
 if(canConcentrate(actor)){
  const numbers=actorNumbers(actor.system,actor.type),modifiers=conditionModifiers(conditionSet(masteryStatuses(actor),actor.system.vitality),{kind:'save',attribute:'constitution'});
  if(masteryEffect(actor,'furia')&&!actor.statuses?.has('weakened')&&!actor.statuses?.has('unconscious'))success=true;
  else if(!modifiers.automaticFailure){
   let bonus=0;
   if(basicAbility(actor,'concentracao-inabalavel')){
    if(actor.getFlag?.('oprpg-native','basicConcentrationReady')){success=true;await actor.update({'flags.oprpg-native.basicConcentrationReady':false});}
    else{const {basicReserve}=await import('./basic-services.mjs'),reserve=basicReserve(actor,'concentracao-inabalavel',structuredClone(actor.system.resources),2);if(reserve.row.value===2)success=true;else if(reserve.row.value===1)bonus=basicParameter(actor,'concentracao-inabalavel','secondBonus',2);if(reserve.row.value>0){reserve.row.value--;await actor.update({'system.resources':reserve.resources});}}
   }
   if(!success){const advantage=Boolean(karateEffect(actor,'dai-uzu'))||Boolean(basicAbility(actor,'concentracao-inabalavel')&&actor.system.progression.level>=5);roll=await new Roll(`${advantage===Boolean(modifiers.disadvantage)?'1d20':modifiers.disadvantage?'2d20kl':'2d20kh'} + ${numbers.attributes.constitution.saveTotal+bonus}`).evaluate();success=roll.total>=dc;}
  }
 }
 if(pending)state.concentrationChecks=state.concentrationChecks.filter(check=>check.id!==pending.id);
 if(!success){delete state.concentration;delete state.extraConcentrations;delete state.concentrationChecks;}
 await actor.update({'flags.oprpg-native.lifecycle':state});
 try{
  const msgData={speaker:ChatMessage.getSpeaker({actor}),whisper:concentrationRecipients(actor),flavor:`Concentração · CD ${dc} · ${success?'mantida':'encerrada'}`,content:roll?await roll.render():success?'<p>Concentração mantida automaticamente por Concentração Inabalável.</p>':`<p>Concentração encerrada: a condição atual impede mantê-la.</p>`,...(roll?{rolls:[roll.toJSON()],...(authorized?{flags:{'oprpg-native':{rollCard:{category:'concentration',title:'Concentração',actorName:actor.name,actorImg:actor.img,sources:[{value:`CD ${dc}`,source:'Dificuldade do dano'}],sourceNotes:[success?'Concentração mantida':'Concentração encerrada']}}}}:{})}:{})};
  if(authorized&&roll)await createAuthorizedChatMessage(msgData);
  else await ChatMessage.create(msgData);
 }catch{ui.notifications.warn('Concentração resolvida; o resultado não foi enviado ao chat.');}
 return {required:true,success,dc,roll};
}
export async function rollConcentrationRequest(message,{sheetToken=null}={}){
 if(!message?.isContentVisible)throw new Error('Pedido de concentração indisponível.');
 const request=message.flags?.['oprpg-native']?.concentrationCheck,actor=request?.actorUUID?await fromUuid(request.actorUUID):null;
 if(!actor?.isOwner)throw new Error('Somente o dono da ficha ou o Narrador pode rolar este teste.');
 const {actorCommand}=await import('./services.mjs');
 return actorCommand(actor,async()=>{
  const pending=lifecycleOf(actor).concentrationChecks?.find(check=>check.id===request.id);
  if(!pending)throw new Error('Este teste já foi resolvido.');
  const token=isAuthenticatedChatMessage(message)?issueSheetRollToken():sheetToken;
  return checkConcentration(actor,pending.damage,{force:true,requestId:request.id,sheetToken:token});
 });
}
export function bindConcentrationCard(message,html){
 const button=html.querySelector('[data-concentration-check]'),request=message.flags?.['oprpg-native']?.concentrationCheck;if(!button||!request||!message.isContentVisible||!isAuthenticatedChatMessage(message))return;
 const actor=fromUuidSync(request.actorUUID),state=actor&&lifecycleOf(actor),pending=state?.concentrationChecks?.some(check=>check.id===request.id&&check.source===concentrationKey(state.concentration));
 button.disabled=!actor?.isOwner||!pending;if(!pending)button.textContent='Teste encerrado';
 button.addEventListener('click',async()=>{button.disabled=true;try{await rollConcentrationRequest(message,{sheetToken:issueSheetRollToken()});for(const copy of document.querySelectorAll(`[data-message-id="${message.id}"] [data-concentration-check]`)){copy.disabled=true;copy.textContent='Teste resolvido';}}catch(error){ui.notifications.warn(error.message);button.disabled=!actor?.isOwner||!lifecycleOf(actor).concentrationChecks?.some(check=>check.id===request.id);}});
}
export async function endConcentration(actor){if(!actor.isOwner)throw new Error('Sem permissão.');const state=lifecycleOf(actor);delete state.concentration;delete state.extraConcentrations;delete state.pendingConcentrations;delete state.concentrationChecks;return actor.update({'flags.oprpg-native.lifecycle':state});}
export function timedBoundary(combat,actor,{point='end',next=true}={}){
  if(!combat?.started)return null;
  const indexes=combat.turns.map((turn,index)=>turn.actor?.uuid===actor.uuid?index:-1).filter(index=>index>=0);
  if(indexes.length!==1)return null;
  const index=indexes[0],round=combat.round+((next&&index<=combat.turn)?1:0);
  return {combat:combat.id,actorUUID:actor.uuid,round,point};
}
export function timerExpired(timer,combat){
  if(timer.combat&&!combat?.started)return true;
  if(timer.combatEnd)return !combat||combat.id!==timer.combatEnd||!combat.started;
  if(timer.time!==undefined)return game.time.worldTime>=timer.time;
  if(!combat||combat.id!==timer.combat)return false;
  const index=combat.turns.findIndex(turn=>turn.actor?.uuid===timer.actorUUID);if(index<0)return false;
  return combat.round>timer.round||combat.round===timer.round&&(timer.point==='start'?combat.turn>=index:combat.turn>index);
}
export function turnMark(actor){return combatContext(game.combat,actor)?.globalEpoch??`time:${game.time.worldTime}`;}
