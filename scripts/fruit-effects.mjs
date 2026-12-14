import {fruitAwake,fruitItem,fruitParameter,fruitEffect,fruitState,fruitMetadata,fruitPointActive,fruitSuppressed,fruitAwakeningBenefit} from './fruit-rules.mjs';
import {timedBoundary} from './lifecycle.mjs';
import {fruitRuntimeEffect} from './fruit-services.mjs';
export function fruitActivity(item,activity,resolution){
 const actor=item.actor;if(!actor||fruitSuppressed(actor))return {activity,resolution,components:[]};const f=actor.system.fruit,fruit=activity.costFamily==='fruit',components=[];
 if(fruit&&item.type==='technique'&&fruitAwake(actor)&&f.category!=='zoan'&&f.mode==='advanced'){
  const steps={4:6,6:8,8:10,10:12,12:12},base=[...(item.system.activity.damageFormula??'').matchAll(/d(\d+)/g)].map(m=>Number(m[1]));let i=0;
  activity={...activity,damageFormula:activity.damageFormula.replace(/d(\d+)/g,(_match,faces)=>'d'+Math.max(Number(faces),steps[base[i++]]??Number(faces)))};
 }
 const point=fruitMetadata(item);
 if(point?.kind==='area-activity')resolution={...resolution,fruitArea:true,fruitTargetUUIDs:[...(globalThis.game?.user?.targets??[])].map(t=>t.actor?.uuid).filter(Boolean),...(point.id==='varied'?{status:point.condition}:{})};
 if(point?.pointActivity){
  if(['claw','horn','tail','wing','corpse','hungry','trunk','tusk','prehistoric'].includes(point.id)){
   const key=point.variant==='area'?'areaDamage':point.variant==='fall-apart'?'partDamage':point.variant==='brains-bite'?'bite':'damage';
   activity={...activity,damageFormula:fruitParameter(actor,point.id,key,activity.damageFormula)};
  }
  if(point.id==='tail'&&point.variant==='sweep'){activity={...activity,damageFormula:actor.system.combat.unarmedDamage};resolution={...resolution,excludeCritical:true,fruitBaseOnly:true,addAttributeToDamage:false};}
  if(point.id==='scale'&&point.variant==='projectile')activity={...activity,attribute:'dexterity',damageFormula:fruitParameter(actor,'scale','projectile','1d12')};
  if(['claw','horn','tail','trunk'].includes(point.id))resolution={...resolution,secondarySaveAttribute:point.id==='claw'?'constitution':'strength',saveDC:8+actor.system.proficiency.bonus+actor.system.attributes[activity.attribute].modifier,...(point.id==='claw'?{secondaryStatus:'bleeding'}:point.id==='horn'?{secondaryStatus:'prone'}:{cyborgCollision:'3d8',pushMaximumTargetSize:'large'})};
  if(point.id==='prehistoric'){
   const enc=globalThis.game?.combat?.started?globalThis.game.combat.id:null;
   const firstInEncounter=enc?fruitState(actor).prehistoricEncounter!==enc:true;
   if(resolution.kind==='attack')resolution={...resolution,fruitAdvantage:true,...(firstInEncounter?{criticalThreshold:Math.min(resolution.criticalThreshold??20,fruitParameter(actor,'prehistoric','critical',15))}:{})};
   else if(resolution.kind==='save')resolution={...resolution,saveDisadvantage:true,...(firstInEncounter?{maximizeDamage:true}:{})};
  }
 }
 const brain=fruitEffect(actor,'brain'),brainMeta=brain?.flags['oprpg-native'].fruit;if(brain&&(brainMeta.techniqueOnly?item.type==='technique':item.type==='weapon'))resolution={...resolution,criticalThreshold:Math.min(resolution.criticalThreshold??20,fruitParameter(actor,'brain','critical',18)),fruitAdvantage:brainMeta.techniqueOnly,fruitBrainTarget:brainMeta.targetUUID};
 const strategic=fruitEffect(actor,'next-advantage');if(strategic&&item.type==='weapon')resolution={...resolution,fruitAdvantageTarget:strategic.flags['oprpg-native'].fruit.targetUUID};
 if(fruit){
  const refined=fruitEffect(actor,'refined');if(refined){const meta=refined.flags['oprpg-native'].fruit;resolution={...resolution,fruitAdvantage:meta.mode==='advantage',saveDisadvantage:resolution.saveDisadvantage||meta.mode==='disadvantage',...(meta.mode==='targets'?{fruitTargetUUIDs:meta.targets}:{})};}
  if(fruitAwakeningBenefit(actor,'broad'))resolution={...resolution,fruitBroad:true,saveDisadvantage:resolution.saveDisadvantage||resolution.kind==='save'};
  const extra=fruitEffect(actor,'extra-dice'),elemental=fruitEffect(actor,'elemental'),mode=elemental?.flags['oprpg-native'].fruit.mode;
  if(mode==='condition'&&activity.damageFormula?.trim())resolution={...resolution,fruitElemental:structuredClone(elemental.flags['oprpg-native'].fruit)};
  const count=(extra?.flags['oprpg-native'].fruit.dice??0)+(mode==='dice'?fruitParameter(actor,'elemental','dice',1):0),faces=activity.damageFormula.match(/d(\d+)/)?.[1];
  if(count&&faces)components.push({formula:count+'d'+faces,type:resolution.damageType,label:extra?'Orbes · reforço':'Potencialização Elemental',fruit:true});
  if(mode&&mode!=='dice'&&mode!=='condition'){
   const addition=fruitParameter(actor,'elemental',mode,mode==='sphere'?3:mode==='line'?12:mode==='width'?1.5:6);
   const area={...activity.area};if(mode==='width')area.width=(area.width??0)+addition;else if(area.distance>0)area.distance+=addition;
   activity={...activity,area,range:activity.range.replace(/\d+(?:[.,]\d+)?/,v=>String(Number(v.replace(',','.'))+addition))};
  }
  if(fruitItem(actor,'destruidor','manifestation')){
   resolution={...resolution,structureMultiplier:Math.max(resolution.structureMultiplier??1,fruitParameter(actor,'destruidor','structures',4))};
   if(!/^\s*(toque|pessoal)\s*$/i.test(activity.range)){const factor=fruitParameter(actor,'destruidor','range',2);activity={...activity,range:activity.range.replace(/\d+(?:[.,]\d+)?/g,v=>String(Number(v.replace(',','.'))*factor)),area:{...activity.area,distance:(activity.area?.distance??0)*factor,width:(activity.area?.width??0)*factor}};}
  }
  if(fruitItem(actor,'implacavel','manifestation'))resolution={...resolution,fruitImplacable:true,structureMultiplier:Math.max(resolution.structureMultiplier??1,fruitParameter(actor,'implacavel','structures',2))};
  const extreme=fruitItem(actor,'extremo','manifestation'),type=extreme?.getFlag('oprpg-native','fruitConfig')?.damageType;
  if(type)resolution={...resolution,fruitExtremeType:type,fruitMinimumHalf:type===resolution.damageType};
 }
 const boost=fruitEffect(actor,'extra-damage');if(boost&&['attack','save'].includes(resolution.kind))components.push({formula:boost.flags['oprpg-native'].fruit.formula,type:boost.flags['oprpg-native'].fruit.type,label:'Potencializador Ofensivo',fruit:true});
 return {activity,resolution,components};
}
export function fruitDamageComponents(operation,components){const r=operation.resolution;return components.map(c=>({...c,...(r.fruitImplacable?{ignoreResistance:true,immunityHalf:true}:{}),...(r.fruitExtremeType===c.type?{ignoreResistance:true,ignoreImmunity:true,ignoreShieldResistance:true,bypassTemporaryHP:true,fruitExtreme:true}:{} )}));}
export function fruitMitigation(actor,options,mitigation){
 const partial=fruitItem(actor,'invulnerabilidade','manifestation'),config=partial?.getFlag('oprpg-native','fruitConfig');
 if(config&&!options.hakiAttack&&!options.kairoseki&&!options.naturalEnemy){const key=config.protection==='immunity'?'immunities':'resistances';mitigation[key]=[...new Set([...(mitigation[key]??[]),...(config.types??[])])];}
 if(['hybrid','animal'].includes(actor.system.fruit.form))for(const id of ['corpo-resistente','pele-resistente']){const trait=fruitItem(actor,id,'trait'),count=actor.system.fruit.traits.filter(v=>v===id).length;mitigation.resistances=[...new Set([...(mitigation.resistances??[]),...(trait?.getFlag('oprpg-native','fruitConfig')?.types??[]).slice(0,count)])];}
 const armor=fruitEffect(actor,'dragon-armor');if(armor)mitigation.resistances=[...new Set([...(mitigation.resistances??[]),...['bludgeoning','slashing','piercing','acid','lightning','fire','cold','poison','energy']])];
 if(fruitPointActive(actor,'poison')){mitigation.immunities=[...new Set([...(mitigation.immunities??[]),'poison'])];}
 return mitigation;
}
export function fruitIntangible(actor,options){return Boolean(fruitItem(actor,'elemental','aspect')&&(actor.system.progression.level>=6||fruitEffect(actor,'intangible'))&&!options.hakiAttack&&!options.kairoseki&&!options.naturalEnemy&&(options.attack||options.fruitTechnique));}
export async function fruitAfterActivity(item,operation){
 const actor=item.actor,fruit=operation.activity.costFamily==='fruit';
 const brain=fruitEffect(actor,'brain');
 const consume=['extra-damage',...(brain?.flags['oprpg-native'].fruit.techniqueOnly&&item.type==='technique'?['brain']:[]),...(item.type==='weapon'?['next-advantage']:[]),...(fruit?['refined','elemental','extra-dice']:[]),...(fruit&&['technique','auxiliary'].includes(item.type)&&/instant/i.test(operation.activity.duration)?['free-technique']:[]),...(fruit&&item.type==='technique'&&item.system.grade===1?['prepared-technique']:[])];
 const old=actor.effects.filter(e=>consume.includes(e.flags?.['oprpg-native']?.fruit?.kind));if(old.length)await actor.deleteEmbeddedDocuments('ActiveEffect',old.map(e=>e.id));
 const m=fruitMetadata(item);if(!m?.pointActivity)return;
 const point=actor.items.get(m.sourcePoint);if(!point)return;
 if(m.id==='guard'){const advanced=m.variant==='defense',defense=fruitParameter(actor,'guard',advanced?'improvedDefense':'defense',advanced?3:1),formula=fruitParameter(actor,'guard',advanced?'improvedReduction':'reduction',advanced?'8d8':'4d8');await actor.createEmbeddedDocuments('ActiveEffect',[fruitRuntimeEffect(point,'guard',{seconds:game.combat?.started?null:6,boundary:timedBoundary(game.combat,actor,{point:'start'}),defense,formula})]);}
 if(m.id==='brain'){const targets=[...(game.user.targets??[])];await actor.createEmbeddedDocuments('ActiveEffect',[fruitRuntimeEffect(point,'brain',{seconds:60,targetUUID:operation.targetActorUUID??(targets.length===1?targets[0].actor?.uuid:null),techniqueOnly:m.variant==='scope-technique'})]);}
 if(m.id==='jump')await actor.createEmbeddedDocuments('ActiveEffect',[fruitRuntimeEffect(point,'strong-leg',{seconds:game.combat?.started?null:6,boundary:timedBoundary(game.combat,actor,{point:'start'})})]);
 if(m.id==='scale'&&m.variant!=='projectile')await actor.createEmbeddedDocuments('ActiveEffect',[fruitRuntimeEffect(point,'dragon-armor',{seconds:60})]);
 if(m.id==='battle'){
  const roll=await new Roll(fruitParameter(actor,'battle','tempHP','2d10')).evaluate();
  await actor.update({'system.vitality.temporary':Math.max(actor.system.vitality.temporary??0,roll.total),'flags.oprpg-native.temporarySource':'fruit:battle-hunger'});
  try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:'Battle Hunger · Pontos de Vida temporários'});}catch{}
  const oldHunger=fruitEffect(actor,'battle-hunger');if(oldHunger)await oldHunger.delete();
  await actor.createEmbeddedDocuments('ActiveEffect',[fruitRuntimeEffect(point,'battle-hunger',{seconds:60})]);
 }
 if(m.id==='prehistoric'&&globalThis.game?.combat?.started){
  const st=fruitState(actor);st.prehistoricEncounter=globalThis.game.combat.id;await actor.update({'flags.oprpg-native.fruitState':st});
 }
}
export async function applyFruitTarget(item,operation,target,{hit=true,success=false}={}){
 const m=fruitMetadata(item);if(!hit||target.effects.some(e=>e.flags?.['oprpg-native']?.fruit?.requestId===operation.requestId))return;
 const dc=8+item.actor.system.proficiency.bonus+item.actor.system.attributes[operation.activity.attribute].modifier;
 if(m?.pointActivity&&m.id==='poison')await target.createEmbeddedDocuments('ActiveEffect',[fruitRuntimeEffect(item,'poison-sting',{seconds:60,statuses:['poisoned'],requestId:operation.requestId,sourceUUID:item.actor.uuid,saveDC:dc})]);
 const elemental=operation.resolution.fruitElemental;if(elemental?.targets?.includes(target.uuid)&&!(operation.resolution.kind==='save'&&success)){const {savingThrowInside}=await import('./target-resolution.mjs'),save=await savingThrowInside(target,'constitution',operation.resolution.saveDC??dc);if(!save.success)await target.createEmbeddedDocuments('ActiveEffect',[fruitRuntimeEffect(item,'elemental-condition',{statuses:[elemental.condition],sourceUUID:item.actor.uuid,requestId:operation.requestId})]);}
}

export const fruitImmunities=actor=>fruitPointActive(actor,'poison')?['poisoned']:[];
