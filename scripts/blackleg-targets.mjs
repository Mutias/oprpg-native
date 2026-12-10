import {blacklegEffect,blacklegEffectActive,blacklegLevel,blacklegState,blacklegAdvanceSequence,blacklegKick,blacklegPact,blacklegShootPending,blacklegBlocked} from './blackleg-rules.mjs';
import {blacklegEffectData} from './blackleg-services.mjs';
import {savingThrowInside} from './target-resolution.mjs';
import {actorCommand} from './services.mjs';
import {timedBoundary} from './lifecycle.mjs';
import {combatContext} from './combat-rules.mjs';

export async function applyBlacklegTarget(item,operation,target,{hit,success,secondaryPassed,amount,beforeHP}){
 const source=operation.resolution,level=blacklegLevel(item.actor.system);
 if(hit&&(source.blacklegParage||source.blacklegPact&&!success)){const stealth=blacklegEffect(item.actor,'stealth');if(stealth)await item.actor.deleteEmbeddedDocuments('ActiveEffect',[stealth.id]);}
 if(source.blacklegPact&&!success&&blacklegPact(item.actor)){
  const old=target.effects.filter(effect=>['pact-charm','pact-memory'].includes(effect.flags?.['oprpg-native']?.blackleg?.kind)&&effect.flags['oprpg-native'].blackleg.sourceUUID===item.actor.uuid);
  await target.createEmbeddedDocuments('ActiveEffect',[{...blacklegEffectData(target,'pact-charm',{name:'Pacto Sagrado · '+item.actor.name,seconds:3600,sourceUUID:item.actor.uuid}),statuses:['charmed']},blacklegEffectData(target,'pact-memory',{name:'Pacto Sagrado · memória de 24 horas',seconds:86400,sourceUUID:item.actor.uuid})]);
  if(old.length)await target.deleteEmbeddedDocuments('ActiveEffect',old.map(effect=>effect.id));
 }
 if(source.kind==='attack'||source.kind==='save'&&operation.activity.damageFormula){const harmed=target.effects.filter(effect=>effect.flags?.['oprpg-native']?.blackleg?.kind==='pact-charm'&&effect.flags['oprpg-native'].blackleg.sourceUUID===item.actor.uuid);if(harmed.length)await target.deleteEmbeddedDocuments('ActiveEffect',harmed.map(effect=>effect.id));}
 if(!hit||source.blacklegSpectre)return;
 if(source.blacklegBurnSave){const save=await savingThrowInside(target,'constitution',source.saveDC);if(!save.success)await target.toggleStatusEffect('burned',{active:true});}
 const festival=source.blacklegFestival;
 if(festival){
  const save=await savingThrowInside(target,'constitution',source.saveDC,{disadvantage:festival.disadvantage});
  if(!save.success){const effect=blacklegEffectData(target,'festival',{name:'Kick Festival · '+festival.label,seconds:6,boundary:timedBoundary(game.combat,target)});effect.statuses=[festival.status];await target.createEmbeddedDocuments('ActiveEffect',[effect]);}
 }
 if(level>=6&&(blacklegKick(item)||item.type==='technique'&&item.flags?.['oprpg-native']?.blacklegReviewed&&source.kind==='attack'&&/toque/i.test(operation.activity.range))){
  const starts=timedBoundary(game.combat,target,{point:'start'}),boundary=starts?{...starts,round:starts.round+1}:null;
  const exists=target.effects.some(effect=>{const data=effect.flags?.['oprpg-native']?.blackleg;return data?.kind==='shoot-pending'&&data.sourceUUID===item.actor.uuid&&data.starts?.combat===starts?.combat&&data.starts?.round===starts?.round&&blacklegEffectActive(target,effect);});
  if(!exists)await target.createEmbeddedDocuments('ActiveEffect',[blacklegEffectData(target,'shoot-pending',{name:'Shoot · escolher impedimento no início do turno',seconds:12,starts,boundary,sourceUUID:item.actor.uuid})]);
 }
 if(source.blacklegParage){
  const old=target.effects.filter(effect=>effect.flags?.['oprpg-native']?.blackleg?.kind==='parage'&&effect.flags['oprpg-native'].blackleg.sourceUUID===item.actor.uuid);
  await target.createEmbeddedDocuments('ActiveEffect',[{name:'Parage Shoot · aparência alterada; defeito escolhido pelo Narrador',img:item.img,system:{changes:[]},flags:{'oprpg-native':{blackleg:{kind:'parage',sourceUUID:item.actor.uuid,requestId:operation.requestId}}}}]);
  if(old.length)await target.deleteEmbeddedDocuments('ActiveEffect',old.map(effect=>effect.id));
  ui.notifications.info(target.name+': Parage Shoot altera as feições. O Narrador escolhe o defeito e registra a aparência na biografia. Encerre o efeito pelo painel quando aplicável.');
 }
 if(item.flags?.['oprpg-native']?.blacklegReviewed&&item.system.identifier==='beef-burst'&&beforeHP<=150)ui.notifications.info(target.name+': Beef Burst arremessa o alvo para fora da vista. O Narrador reposiciona no mapa.');
}
export async function recordBlacklegResults(item,operation,results){
 if(!blacklegLevel(item.actor.system)||!operation.attack||operation.blacklegSpectreSecondary)return;
 return actorCommand(item.actor,async()=>{
 const state=blacklegState(item.actor),context=combatContext(game.combat,item.actor),fresh=results.filter(result=>!result.duplicate&&!result.prevented);
  if(!fresh.length)return;
  const sequence=state.sequence,event=sequence?.events?.find(event=>event.requestId===operation.requestId);
  if(event&&blacklegEffect(item.actor,'diable')?.id===sequence.effectId){
   const actual=fresh.find(result=>!operation.targetActorUUID||result.actor===operation.targetActorUUID)??fresh[0];
   event.resolved=Boolean(actual?.hit&&operation.blacklegFirst?.natural!==1&&(operation.blacklegFirst?.natural===20||operation.blacklegFirst?.total>=actual.targetCR));blacklegAdvanceSequence(item.actor,state);
  }
 if(blacklegKick(item)&&!operation.resolution.blacklegSpectre&&operation.epoch===(context?.globalEpoch??`time:${game.time.worldTime}`)){
   if(state.hits?.epoch!==operation.epoch)state.hits={epoch:operation.epoch,targets:{}};
   for(const result of fresh.filter(result=>result.hit)){const key=result.actor.replaceAll('.','%2E');state.hits.targets[key]=(state.hits.targets[key]??0)+1;}
  }
  await item.actor.update({'flags.oprpg-native.blackleg':state});
 });
}
export function blacklegShootOptions(actor){
 return [['movement','Deslocamento'],['action','Ação'],['bonus','Ação bônus'],['reaction','Reação']].filter(([id])=>!blacklegBlocked(actor,id)&&(id!=='movement'||actor.system.effectiveMovement>0));
}
export function chooseBlacklegShoot(actor,choice){
 return actorCommand(actor,async()=>{
  const effect=blacklegShootPending(actor),options=blacklegShootOptions(actor);
  if(!effect||options.length&&!options.some(([id])=>id===choice))throw new Error('Escolha uma opção disponível do efeito Shoot recebido.');
  if(options.length)await actor.createEmbeddedDocuments('ActiveEffect',[blacklegEffectData(actor,'shoot-block',{name:'Shoot · '+options.find(([id])=>id===choice)[1],seconds:6,boundary:timedBoundary(game.combat,actor,{point:'start'}),block:choice})]);
  await actor.deleteEmbeddedDocuments('ActiveEffect',[effect.id]);return choice;
 });
}
export function configureBlacklegFestival(actor,{value,disadvantage=false,parage=false}={}){
 return actorCommand(actor,async()=>{
  const operation=structuredClone(actor.getFlag('oprpg-native','lastActivity'));
  if(!operation?.resolution?.blacklegFestival||[...game.actors].some(target=>target.getFlag('oprpg-native','resolvedActivities')?.includes(operation.requestId)))throw new Error('Ajuste o último chute antes de aplicá-lo ao alvo.');
  const natural=operation.attack.natural,budget=operation.resolution.blacklegFestivalBudget??0,points=Math.abs(value-natural)+(disadvantage?1:0),statuses={16:['lethargic','Letárgico'],17:['prone','Caído'],18:['restrained','Impedido'],19:['blinded','Cego'],20:['stunned','Atordoado']};
  if(!statuses[value]||points>budget||parage&&natural!==20)throw new Error('Use apenas os acertos anteriores disponíveis; Parage Shoot exige crítico natural.');
  operation.resolution.blacklegParage=parage;operation.resolution.blacklegFestival=parage?null:{status:statuses[value][0],label:statuses[value][1],disadvantage};
  await actor.update({'flags.oprpg-native.lastActivity':operation});
  for(const message of game.messages??[])if(message.isOwner&&message.flags?.['oprpg-native']?.operation?.requestId===operation.requestId)await message.update({'flags.oprpg-native.operation':foundry.data.operators.ForcedReplacement.create(operation)});
  return operation;
 });
}
export async function observeBlacklegActivity(actor,changes){
 const operation=changes.flags?.['oprpg-native']?.lastActivity??changes['flags.oprpg-native.lastActivity'];
 const stealth=blacklegEffect(actor,'stealth');if(stealth&&operation&&!operation.prepared&&['attack','save'].includes(operation.resolution?.kind)&&(operation.activity?.damageFormula||operation.resolution?.status))await actor.deleteEmbeddedDocuments('ActiveEffect',[stealth.id]);
 const changed=changes.flags?.['oprpg-native']?.blackleg??changes['flags.oprpg-native.blackleg'];if(!changed||!blacklegState(actor).pactBroken)return;
 for(const target of game.actors){const effects=target.effects.filter(effect=>['pact-charm','pact-memory'].includes(effect.flags?.['oprpg-native']?.blackleg?.kind)&&effect.flags['oprpg-native'].blackleg.sourceUUID===actor.uuid);if(effects.length&&target.isOwner)await target.deleteEmbeddedDocuments('ActiveEffect',effects.map(effect=>effect.id));}
}
