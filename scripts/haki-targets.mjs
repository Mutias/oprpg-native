import {actorCommand,damageActor,damageInside} from './services.mjs';
import {savingThrowInside} from './target-resolution.mjs';
import {hakiEffectData} from './haki-use.mjs';
import {hakiRank,hakiTalent,hakiEnabled,hakiParameter,hakiEffect} from './haki-rules.mjs';
import {timedBoundary} from './lifecycle.mjs';
import {individualityImmunities} from './individuality-rules.mjs';
import {fruitActivity,masteryTrait,masteryParameter} from './mastery-rules.mjs';
import {activeItemRules} from './item-rules.mjs';
export function royalSusceptible(source,target,{fear=false,deific=false}={}){
 if(hakiTalent(target,'rei')||target.system.haki?.kingAllowed||(target.system.npcHaki?.kingStage&&target.system.npcHaki.kingStage!=='none')||(target.system.legendaryActions?.max>0))return false;
 if(deific)return true;
 const immuneFear=individualityImmunities(target).includes('frightened')||/amedrontad|frightened/i.test(String(target.system.conditionImmunities??''))||(target.system.damageMitigation?.conditionImmunities??[]).includes('frightened')||activeItemRules(target.system,[...(target.items??[])]).some(r=>r.kind==='conditionImmunity'&&r.value>0&&(r.key==='frightened'||/amedrontad/i.test(r.key)));
 return !immuneFear&&target.system.attributes.will.base<source.system.attributes.will.base&&(fear||target.system.attributes.will.base<18);
}
export function sourceFruitEffect(effect){const uuid=effect.origin??effect.flags?.['oprpg-native']?.sourceItem;if(typeof uuid!=='string'||!uuid)return false;try{return Boolean(fruitActivity(fromUuidSync(uuid)));}catch{return false;}}
export async function applyHakiControl(item,control,{targetUUID,effectId,outcome='frightened',penalty='attack'}={}){
 const actor=item.actor,id=control.key,rank=control.rank;
 if(id==='perceber-desafio'){
  const targets=targetUUID?[await fromUuid(targetUUID)]:[...(game.user.targets??[])].map(t=>t.actor).filter(Boolean);
  for(const target of targets){
   if(game.user.isGM)await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor}),whisper:[game.user.id],content:`<p><strong>Perceber Desafio</strong> · ${foundry.utils.escapeHTML(target.name)}: ND ${foundry.utils.escapeHTML(target.system.challenge??'N/A')} · PV ${target.system.vitality?.value??0}/${target.system.vitality?.max??0}</p>`});
  }
  return;
 }
 if(id.startsWith('escudo-de-vontade')&&id!=='escudo-de-vontade:reducao')return actorCommand(actor,async()=>{const dc=hakiParameter(actor,'escudo-de-vontade',rank>=2?'advancedDC':'dc',rank>=2?17:21),save=await savingThrowInside(actor,'will',dc),effect=actor.effects.get(effectId);if(save.success&&effect&&sourceFruitEffect(effect))await effect.delete();else if(save.success)ui.notifications.info('Salvaguarda bem-sucedida. Selecione no painel um efeito de fruta identificado para removê-lo.');});
 if(!['autoridade-do-rei','soberania-do-rei','emissao-de-autoridade','antecipar-movimentos'].includes(id)||control.active)return;
 const targets=targetUUID?[await fromUuid(targetUUID)]:[...(game.user.targets??[])].map(token=>token.actor).filter(Boolean);
 for(const target of targets){if(!target?.isOwner){ui.notifications.info('O Narrador aplica o efeito nos alvos sem permissão de edição.');continue;}
  await actorCommand(target,async()=>{
   const boundary=timedBoundary(game.combat,target,{point:id==='antecipar-movimentos'?'start':'end'}),timer=boundary?{boundary}:{seconds:6};
   if(id==='antecipar-movimentos'){await target.createEmbeddedDocuments('ActiveEffect',[hakiEffectData(item,'movement-zero',{...timer})]);return;}
   const baseRoyalDc=8+actor.system.proficiency.bonus+actor.system.attributes.will.modifier;
   const deific=id==='soberania-do-rei'&&Boolean(masteryTrait(actor,'emissao-deifica'));
   let dc=id==='emissao-de-autoridade'?hakiParameter(actor,id,'dc',18):(hakiTalent(actor,'autoridade-do-rei')?hakiParameter(actor,'autoridade-do-rei','dc',baseRoyalDc):baseRoyalDc);
   if(deific)dc+=masteryParameter(actor,'emissao-deifica','sovereigntyDC',3);
   if(id!=='emissao-de-autoridade'&&!royalSusceptible(actor,target,{fear:outcome==='frightened',deific}))return;
   const save=await savingThrowInside(target,'will',dc);
   if(id==='emissao-de-autoridade'){
    const kind=save.success?'authority-disadvantage':'authority-limited';
    const rules=save.success?Object.keys(target.system.attributes).flatMap(key=>penalty==='attribute'?[{kind:'attributeDisadvantage',key,amount:1}]:penalty==='save'?[{kind:'saveDisadvantage',key,amount:1}]:[]):[];
    await target.createEmbeddedDocuments('ActiveEffect',[hakiEffectData(item,kind,{...timer,rules,penalty})]);
   }else if(!save.success)await target.createEmbeddedDocuments('ActiveEffect',[hakiEffectData(item,'royal-condition',{...(outcome==='unconscious'?{seconds:300}:(id==='soberania-do-rei'?{seconds:180}:timer)),statuses:[outcome],wakeOnDamage:outcome==='unconscious',sovereignFear:deific})]);
   else if(id==='soberania-do-rei'&&royalSusceptible(actor,target,{deific})){
    const aura=hakiEffect(actor,'soberania-do-rei');if(aura)await target.createEmbeddedDocuments('ActiveEffect',[hakiEffectData(item,'royal-pressure',{seconds:Math.max(0,aura.flags['oprpg-native'].haki.until-game.time.worldTime),auraUUID:aura.uuid,radius:aura.flags['oprpg-native'].haki.radius})]);
   }
  });
 }
}
export async function applyHakiAttackInside(item,operation,target,{hit,result}){
 const actor=item.actor;if(!hit||!['weapon','technique'].includes(item.type))return;
 const melee=operation.cyborg?.melee??operation.swordsman?.melee??Boolean(operation.unarmed||/toque|corpo a corpo/i.test(operation.activity.range??''));
 if(item.type==='weapon'&&melee&&result?.total>0&&!result.prevented&&hakiEnabled(target,'armadura-suprema')&&!hakiTalent(actor,'emissao-ofensiva')){
  const roll=await new Roll(hakiParameter(target,'armadura-suprema','damage','1d10')).evaluate();
  await (actor.uuid===target.uuid?damageInside:damageActor)(actor,{components:[{type:'bludgeoning',amount:roll.total}],requestId:operation.requestId+':supreme:'+target.uuid});
  await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:target}),flavor:'Armadura Suprema · retaliação Contundente'});
 }
 if(item.type==='weapon'&&hakiEnabled(actor,'previsao-especial'))await target.createEmbeddedDocuments('ActiveEffect',[hakiEffectData(hakiTalent(actor,'previsao-especial'),'no-reaction',{boundary:timedBoundary(game.combat,target,{point:'start'}),...(!game.combat?.started?{seconds:6}:{})})]);
 if((operation.resolution.hakiRoyal||operation.resolution.kind==='attack')&&hakiEnabled(actor,'armamento-do-rei')&&hakiRank(actor,'armamento-do-rei')>=2&&result?.realDamage>0)await target.createEmbeddedDocuments('ActiveEffect',[hakiEffectData(hakiTalent(actor,'armamento-do-rei'),'royal-wound',{encounter:game.combat?.started?game.combat.id:null,...(!game.combat?.started?{seconds:6}:{}),lost:result.realDamage})]);
 if(actor.system.haki.active.includes('imposicao-do-rei')&&royalSusceptible(actor,target)){
  const nd=Number(target.system.challenge);if(target.type==='npc'&&Number.isFinite(nd)&&nd<=2*hakiRank(actor,'imposicao-do-rei')){await target.update({'system.vitality.value':0,'system.vitalityState.dead':false});await target.createEmbeddedDocuments('ActiveEffect',[hakiEffectData(hakiTalent(actor,'imposicao-do-rei'),'royal-condition',{seconds:300,statuses:['unconscious'],wakeOnDamage:true})]);}
 }
}
