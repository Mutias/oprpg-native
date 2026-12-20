import {hakiActivity} from '../haki-effects.mjs';
import {rokushikiDamageComponents} from '../rokushiki-services.mjs';
import {activityFor,damageRollPlan} from '../services.mjs';
import {defaultUseOptions} from '../activity-defaults.mjs';
import {weaponAttackSetup} from '../weapon-mechanics.mjs';
import {swordsmanStableDamage} from '../swordsman-rules.mjs';
import {blacklegKick,blacklegPrimary} from '../blackleg-rules.mjs';
import {DAMAGE_TYPES} from '../engine.mjs';
import {damageRollBreakdown} from '../buff-attribution.mjs';

export function combinedFormula(rolls){
 let bonus=0;const dice=[];
 for(const roll of rolls){
  if(!roll.terms.every(term=>term.faces!==undefined||term.constructor.name==='NumericTerm'||['+','-'].includes(term.operator)))return rolls.map(roll=>`(${roll.formula})`).join(' + ');
  let sign=1;
  for(const term of roll.terms){if(term.operator)sign=term.operator==='-'?-1:1;else if(term.faces!==undefined)dice.push({sign,formula:term.formula});else bonus+=sign*term.number;}
 }
 const formula=dice.map((die,index)=>`${die.sign<0?'- ':index?'+ ':''}${die.formula}`).join(' ');
 return formula+(bonus?`${formula?' ':''}${bonus<0?'- ':formula?'+ ':''}${Math.abs(bonus)}`:formula?'':'0');
}
export function damagePreview(item,variantId=null){
 if(!item.system.activity?.damageFormula?.trim()&&!variantId)return {damage:'—',damageTitle:'',damageSources:'',damageEntries:[],damageNotes:[]};
 try{
  const options=defaultUseOptions(item,{variantId}),selected=activityFor(item,variantId,options.swordsman);
  if(!selected.activity.damageFormula?.trim())return {damage:'—',damageTitle:'',damageSources:'',damageEntries:[],damageNotes:[]};
  selected.activity={...selected.activity,attribute:options.attributeOverride??selected.activity.attribute};
  if(item.type==='weapon'&&selected.resolution.kind!=='save'){
   const setup=weaponAttackSetup(item,item.actor,{...options,attributeOverride:blacklegKick(item)?blacklegPrimary(item.actor.system):options.attributeOverride,baseFormula:selected.resolution.swordsmanOriginalFormula??selected.activity.damageFormula});
   const stable=swordsmanStableDamage(item,setup.damageFormula,options);
   selected.activity={...selected.activity,attribute:setup.attribute,damageFormula:stable.formula};
   selected.resolution={...selected.resolution,damageType:stable.type??selected.resolution.swordsmanOriginalType??selected.resolution.damageType,...(stable.type?{swordsmanGentleUpgrade:stable.formula}:{})};
  }
  Object.assign(selected,hakiActivity(item,selected.activity,selected.resolution));
  const targets=[...(globalThis.game?.user?.targets??[])],targetUUID=targets.length===1?targets[0].actor?.uuid:null;
  selected.extraDamageComponents.push(...rokushikiDamageComponents(item,selected.resolution,{targetUUID}));
  const plans=[damageRollPlan(item,selected)];
  if(selected.resolution.hanaShuriken)plans.push({roll:new Roll('5d6'),extras:[]});
  if(selected.resolution.cyborgMissiles===3)for(let i=0;i<2;i++)plans.push(damageRollPlan(item,{...selected,extraDamageComponents:[{formula:'2d6',type:'fire'}]}));
  const groups=new Map();
  for(const plan of plans)for(const part of [{type:selected.resolution.damageType,roll:plan.roll},...plan.extras]){if(!groups.has(part.type))groups.set(part.type,[]);groups.get(part.type).push(part.roll);}
  const isHealing=selected.resolution.kind==='healing';
  const healingLabel=selected.resolution.healingType==='temporary'?'Cura (PVT)':'Cura (PV)';
  const damage=isHealing
   ?`${combinedFormula([plans[0].roll])} · ${healingLabel}`
   :[...groups].map(([type,rolls])=>`${combinedFormula(rolls)} · ${DAMAGE_TYPES[type]??type}`).join('\n');
  const breakdown=item.actor?.system?damageRollBreakdown(item.actor,item,{...selected,extraDamageComponents:plans[0].extras}):null;
  const originLines=breakdown?.entries?.length?[isHealing?'Origens da cura:':'Origens do dano:',...breakdown.entries.map(e=>`• ${e.label}: ${e.formula}${e.type?` (${e.type})`:''}`),...(breakdown.notes??[]).map(n=>`• ${n}`)]:[];
  const damageTitle=[damage,...originLines,isHealing?'Prévia da cura com atributos e efeitos atuais.':'Prévia sem crítico, com atributos e efeitos atuais. Melhorias situacionais e alvos são resolvidos no uso.'].join('\n');
  return {damage,damageTitle,damageSources:breakdown?.summary??'',damageEntries:breakdown?.entries??[],damageNotes:breakdown?.notes??[]};
 }catch(error){return {damage:'Configurar valor',damageTitle:error.message,damageSources:'',damageEntries:[],damageNotes:[]};}
}
