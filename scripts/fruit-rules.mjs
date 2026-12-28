import {classEffectRollData} from './class-effects.mjs';
import {validateDamageFormula} from './damage-formula.mjs';
import {timerExpired} from './lifecycle.mjs';
export const FRUIT_LEVELS=[1,3,6,9,12,16,20];
export const fruitMetadata=item=>item?.flags?.['oprpg-native']?.fruit;
export const fruitState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','fruitState')??{});
export const isNightChild=subject=>((subject?.system??subject)?.identity?.species?.rareVariation)==='filho-da-noite';
export const fruitLocked=subject=>Boolean((subject?.system??subject)?.fruit?.locked);
export function consumedFruits(subject){
 const f=(subject?.system??subject)?.fruit??{};
 if(Array.isArray(f.consumed)&&f.consumed.length)return f.consumed.filter(c=>c&&c.category&&c.category!=='none');
 if(f.category&&f.category!=='none')return [{id:'primary',name:f.name||'',img:f.img||'',category:f.category,subtype:f.subtype||'common',mode:f.mode||'',rarity:f.rarity||'',awakened:Boolean(f.awakened),awakeningType:f.awakeningType||'',supremeAttribute:f.supremeAttribute||'',variableEffect:f.variableEffect||'',notes:f.notes||''}];
 return [];
}
export const hasFruitCategory=(subject,category)=>consumedFruits(subject).some(fr=>fr.category===category);
export const hasZoanFruit=subject=>hasFruitCategory(subject,'zoan');
export function findFruitOrigin(subject,fruitId){
 const fruits=consumedFruits(subject);
 if(!fruits.length)return null;
 if(fruitId){const match=fruits.find(fr=>fr.id===fruitId);if(match)return match;}
 return fruits[0];
}
export const canAddOrChangeFruit=subject=>!fruitLocked(subject)||isNightChild(subject);
export function fruitSuppressed(actor){return actor?.statuses?.has('weakened')||[...(actor?.effects??[])].some(e=>!e.disabled&&e.flags?.['oprpg-native']?.mastery?.kind==='fruit-lock');}
export function fruitItemEnabled(item){
 const m=fruitMetadata(item),a=item?.actor,s=a?.system?.fruit;
 if(!m||!a)return true;
 const fruits=consumedFruits(a.system);
 if(!fruits.length||fruitSuppressed(a))return false;
 if(m.originFruitId){if(!fruits.some(fr=>fr.id===m.originFruitId))return false;}
 else if(m.category&&!fruits.some(fr=>fr.category===m.category))return false;
 if(m.kind==='profile'&&!fruits.some(fr=>['logia','paramecia'].includes(fr.category)&&fr.mode===m.id))return false;
 if(m.kind==='trait'&&!(a._source?.system?.fruit?.traits??s.traits??[]).includes(m.id))return false;
 if(m.kind==='manifestation'&&!fruitAllowances(a.system,{active:fruitAwake(a)}).mpSlots.some(slot=>slot.id===m.slot))return false;
 if(m.kind==='point'&&!hasZoanFruit(a.system))return false;
 if(m.subtype&&m.kind==='awakening'){const anyAwakened=Boolean(s.awakened)||fruits.some(fr=>fr.awakened);if(!anyAwakened||!fruits.some(fr=>fr.category==='zoan'&&fr.subtype===m.subtype))return false;}
 if(m.kind==='aspect'&&m.id!==s.aspect)return false;
 return true;
}
export function fruitItem(actor,id,kind=null){return [...(actor?.items??[])].find(item=>fruitMetadata(item)?.id===id&&(!kind||fruitMetadata(item).kind===kind)&&fruitItemEnabled(item)&&[...(item.effects??[])].some(e=>!e.disabled&&!e.isSuppressed&&e.transfer!==false));}
export function fruitEffect(actor,kind){return [...(actor?.effects??[])].find(e=>!e.disabled&&!e.isSuppressed&&e.flags?.['oprpg-native']?.fruit?.kind===kind);}
export const fruitAwake=actor=>{
 const s=actor?.system?.fruit;
 const anyAwakened=Boolean(s?.awakened||consumedFruits(actor?.system).some(fr=>fr.awakened));
 return Boolean(anyAwakened&&!fruitSuppressed(actor)&&[...(actor?.effects??[])].some(e=>!e.disabled&&e.flags?.['oprpg-native']?.fruit?.kind==='awake')&&fruitItem(actor,'awakening','awakening'));
};
export function fruitAwakeningBenefit(actor,benefit){
 if(!fruitAwake(actor))return false;
 const f=actor.system.fruit;
 if(f.awakeningType==='enhancer')return ['body','sustainable'].includes(benefit);
 if(f.awakeningType==='transmuter')return ['broad','area'].includes(benefit);
 return f.variableEffect===benefit;
}
export const fruitBodyBoost=actor=>fruitAwakeningBenefit(actor,'body');
export const fruitPhysicalModifier=(actor,attribute,modifier)=>fruitAwake(actor)&&hasZoanFruit(actor.system)&&['strength','dexterity','constitution'].includes(attribute)?Math.floor((fruitParameter(actor,'awakening','attribute',30)-10)/2):modifier;
export function fruitUnarmed(actor,current){
 const hasAwakenedBeast=fruitAwake(actor)&&consumedFruits(actor.system).some(fr=>fr.category==='zoan'&&fr.subtype!=='mythical');
 const proposed=hasAwakenedBeast?'3d6':fruitPointActive(actor,'arm')?fruitParameter(actor,'arm','unarmed','1d6'):fruitPointActive(actor,'kung-fu')?'1d8':null;
 if(!proposed)return current;const average=f=>{const m=String(f).match(/^(\d+)d(\d+)$/);return m?Number(m[1])*(Number(m[2])+1)/2:Number(f)||0;};return average(proposed)>average(current)?proposed:current;
}
export function fruitAllowances(system,{active=false}={}){
 const f=system.fruit??{},level=system.progression?.level??1;
 if(isNightChild(system)){
  const fruits=consumedFruits(system);
  const hasLogia=fruits.some(fr=>fr.category==='logia');
  const hasParamecia=fruits.some(fr=>fr.category==='paramecia');
  const hasZoan=fruits.some(fr=>fr.category==='zoan');
  const hasMythic=fruits.some(fr=>fr.category==='zoan'&&fr.subtype==='mythical');
  const hasAncestral=fruits.some(fr=>fr.category==='zoan'&&['ancestral','mythical'].includes(fr.subtype));
  const hasTechniqueFruit=hasLogia||hasParamecia||hasMythic;
  const hasAwakened=Boolean(f.awakened)||fruits.some(fr=>fr.awakened);
  const configured=fruits.some(fr=>fr.category==='zoan'||['simple','advanced'].includes(fr.mode));
  const awake=Boolean(active&&hasAwakened&&level>=16);
  const grades=configured?FRUIT_LEVELS.flatMap((minimum,i)=>minimum<=level&&(i<5||awake)?[{grade:i+1,level:minimum,point:hasZoan,technique:hasTechniqueFruit||!hasZoan,awakened:i>4}]:[]):[];
  const mpSlots=configured?[{id:'base-0',createdOnly:false},{id:'base-1',createdOnly:false}]:[];
  if(configured&&f.aspect==='extra-mp')mpSlots.push({id:'aspect',createdOnly:true});
  if(configured&&hasAwakened&&level>=16)mpSlots.push({id:'awakened',createdOnly:true});
  const aux=configured?(fruits.some(fr=>fr.mode==='advanced')?[1,6]:[6,12]):[];
  if(awake)aux.push(16,20);
  return {
   configured,
   nightChild:true,
   zoan:hasZoan,
   mythic:hasMythic,
   beast:hasZoan&&!hasMythic&&!hasTechniqueFruit,
   active:awake,
   grades,
   mpSlots,
   auxiliary:aux.filter(n=>n<=level),
   common:hasZoan?1:0,
   specific:hasZoan?1:0,
   ancestral:hasAncestral?1:0,
   extraTrait:hasMythic&&hasAwakened&&level>=16?1:0,
   elementalAuxiliary:hasLogia&&f.aspect==='elemental'
  };
 }
 const zoan=f.category==='zoan',mythic=zoan&&f.subtype==='mythical',beast=zoan&&!mythic,awake=active&&f.awakened&&level>=16,configured=zoan||['simple','advanced'].includes(f.mode);
 const grades=configured?FRUIT_LEVELS.flatMap((minimum,i)=>minimum<=level&&(beast?i<5:mythic||f.mode==='advanced'?i<5||awake:i<3||awake&&i>4)?[{grade:i+1,level:minimum,point:zoan,technique:!beast,awakened:i>4}]:[]):[];
 const aux=beast?[]:mythic?[6,12]:f.mode==='simple'?[6]:f.mode==='advanced'?[1,6,12]:[];if(awake&&!zoan)aux.push(16,20);
 const base=configured?(beast?0:mythic||f.mode==='simple'?1:2):0,mpSlots=Array.from({length:base},(_,i)=>({id:'base-'+i,createdOnly:false}));
 if(f.aspect==='extra-mp')mpSlots.push({id:'aspect',createdOnly:true});if(f.awakened&&level>=16&&(mythic||!zoan&&f.mode==='advanced'))mpSlots.push({id:'awakened',createdOnly:true});
 return {configured,nightChild:false,zoan,mythic,beast,active:awake,grades,mpSlots,auxiliary:aux.filter(n=>n<=level),common:zoan?mythic?2:3:0,specific:zoan?mythic?2:f.predator?3:5:0,ancestral:zoan&&(mythic||f.subtype==='ancestral')?1:0,extraTrait:mythic&&f.awakened&&level>=16?1:0,elementalAuxiliary:f.category==='logia'&&f.aspect==='elemental'};
}
export function fruitParameter(actor,id,key,fallback=0,extra={}){
 const item=fruitItem(actor,id,id==='elemental'?'manifestation':null);if(!item)return typeof fallback==='string'?'0':0;
 const param=[...item.effects].filter(e=>!e.disabled&&!e.isSuppressed&&e.transfer!==false).flatMap(e=>e.flags?.['oprpg-native']?.classAutomation?.parameters??[]).find(p=>p.key===key);if(!param)return fallback;
 const data=classEffectRollData(actor,'fruit',extra);validateDamageFormula(param.formula,data,{deterministic:!param.dice});return param.dice?Roll.replaceFormulaData(param.formula,data):new Roll(param.formula,data).evaluateSync().total;
}
export function fruitPointActive(actor,id){return Boolean(fruitItem(actor,id,'point')&&(['heavy','light','immortal'].includes(id)||actor.system.fruit.form==='hybrid'&&actor.system.fruit.point===id));}
export function fruitSpecialAllowed(id,f,slot){if(slot.createdOnly)return false;if(['arauto','extremo'].includes(id))return f.category==='logia';if(['implacavel','destruidor'].includes(id))return ['A','S'].includes(f.rarity);if(id==='elemental')return f.category==='logia'||slot.id==='awakened';return true;}
export const fruitVirtualBudget=activation=>({passive:3,other:5,bonus:8,reaction:8,powerful:9})[activation]??0;
export function fruitRules(system){
 const a=system.parent;if(!a||fruitSuppressed(a))return [];const rules=[],add=(kind,key,amount,source)=>rules.push({kind,key,amount,value:amount,source});
 if(fruitPointActive(a,'claw'))add('movement','climbing',system.movement?.distance??9,'Claw Point');
 if(fruitPointActive(a,'light'))add('saveAdvantage','dexterity',1,'Light Point');
 const guard=fruitEffect(a,'guard');if(guard)add('defense','',guard.flags['oprpg-native'].fruit.defense,'Guard Point');
 const brain=fruitEffect(a,'brain');if(brain&&(!brain.flags['oprpg-native'].fruit.boundary||!timerExpired(brain.flags['oprpg-native'].fruit.boundary,globalThis.game?.combat)))add('attackBonus','',0,'Brain Point');
 const battleHunger=fruitEffect(a,'battle-hunger');if(battleHunger)add('attackBonus','melee',fruitParameter(a,'battle','attack',2),'Battle Hunger');
 return rules;
}
export function fruitDiscount(item,activity,system){
 const a=system.parent;if(activity.costFamily!=='fruit'||fruitSuppressed(a))return 0;
 let reduction=0;const grade=item.system.grade??1;
 const origin=findFruitOrigin(system,fruitMetadata(item)?.originFruitId);
 const simpleMatch=origin?(['logia','paramecia'].includes(origin.category)&&origin.mode==='simple'):consumedFruits(system).some(fr=>['logia','paramecia'].includes(fr.category)&&fr.mode==='simple');
 if(simpleMatch&&fruitItem(a,'simple','profile')&&!item.system.tags?.includes('non-offensive'))reduction+=fruitParameter(a,'simple','discount',Math.max(1,Math.floor(grade/2)),{grau:grade});
 if(fruitItem(a,'arauto','manifestation')&&item.type==='technique'&&/cone|esfera|cilindro|emana[cç]/i.test(activity.range))reduction+=grade*fruitParameter(a,'arauto','discount',1);
 if(fruitAwakeningBenefit(a,'sustainable')&&item.type==='technique'&&grade<6)reduction+=Math.floor(grade/2);
 return reduction;
}
