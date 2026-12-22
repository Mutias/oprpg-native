import {espadachimLevel} from './espadachim-rules.mjs';
import {basicEffect} from './basic-rules.mjs';
import {guerrilheiroEffect} from './guerrilheiro-rules.mjs';
import {classParameter} from './class-effects.mjs';
import {individualityEffect} from './individuality-rules.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
import {equippedWeapons} from './equipment-state.mjs';
export const SWORDSMAN='espadachim-careca';
export const POSTURES={ittoryu:1,nitoryu:2,santoryu:3,yontoryu:4,rokutoryu:6,hattoryu:8,kyutoryu:9};
export const swordsmanLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===SWORDSMAN)?.levels??0;
const benefits=system=>(system?.progression?.receipts??[]).filter(receipt=>receipt.styleKey===SWORDSMAN).flatMap(receipt=>receipt.benefits??[]);
export const swordsmanPrimary=system=>benefits(system).some(value=>value.key==='Espadachim · atributo primário: Destreza')?'dexterity':'strength';
export const revisedSwordsman=item=>item?.flags?.['oprpg-native']?.swordsmanReviewed===1;
export const swordsmanState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','swordsman')??{});
export const swordsmanRestEpoch=actor=>swordsmanState(actor).meditationRecoveryAt??actor.system.rest.lastLongRest;
export const swordsmanAura=(actor,id)=>swordsmanLearned(actor,'aura-'+id);
export function swordsmanBoundaryReached(boundary){
 const combat=globalThis.game?.combat;if(!boundary||!combat?.started||combat.id!==boundary.combat)return true;
 const index=combat.turns.findIndex(turn=>turn.actor?.uuid===boundary.actorUUID);return index<0||combat.round>boundary.round||combat.round===boundary.round&&(boundary.point==='start'?combat.turn>=index:combat.turn>index);
}
export function swordsmanFeintSlow(actor){const slow=swordsmanState(actor).feintSlow;return Boolean(slow&&globalThis.game?.combat?.started&&swordsmanBoundaryReached(slow.start)&&!swordsmanBoundaryReached(slow.end));}
export function swordsmanEffectActive(actor,effect){
    const data=effect.flags?.['oprpg-native']?.swordsman;
    if(!data||effect.disabled||effect.isSuppressed||data.until!==undefined&&data.until<=(globalThis.game?.time?.worldTime??0))return false;
    const boundary=data.boundary,combat=globalThis.game?.combat;
    if(boundary){if(!combat?.started||combat.id!==boundary.combat)return false;const index=combat.turns.findIndex(turn=>turn.actor?.uuid===boundary.actorUUID);if(index>=0&&(combat.round>boundary.round||combat.round===boundary.round&&(boundary.point==='start'?combat.turn>=index:combat.turn>index)))return false;}
    if(data.kind==='demon'&&(actor.system.vitality?.value<=0||[...(actor.statuses??[])].some(status=>['incapacitated','unconscious','stunned','paralyzed','petrified'].includes(status))))return false;
    return true;
}
export const swordsmanEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.swordsman?.kind===kind&&swordsmanEffectActive(actor,effect));
export const swordsmanExhaustion=system=>individualityEffect(system.parent,'zone')||guerrilheiroEffect(system.parent,'super')?0:system.exhaustion<=5&&(swordsmanEffect(system.parent,'rhino')||basicEffect(system.parent,'mente-e-corpo'))?0:system.exhaustion??0;
export const swordTechnique=(item,activity=item.system.activity)=>['technique','auxiliary'].includes(item.type)&&/arma[s]?\s+cortante/i.test(activity?.requirements??'');
export function swordsmanKokuto(actor){const id=swordsmanState(actor).kokuto;return swordsmanLevel(actor?.system)>=19?swordsmanWielded(actor).find(entry=>entry.item.id===id)?.item:null;}
export function swordsmanBullHP(actor){
  if(!swordsmanAura(actor,'touro'))return 0;
  const item=actor.items.find(item=>revisedSwordsman(item)&&item.system.identifier==='aura-touro'),receipt=(actor.system.progression.receipts??[]).find(entry=>entry.id===item.getFlag?.('oprpg-native','grantReceipt'));
  const start=receipt?.level??item.getFlag?.('oprpg-native','swordsmanAcquiredAt')??actor.system.progression.level;
  const value=Math.min(40,10+5*Math.max(0,actor.system.progression.level-start));
  return classParameter(actor,SWORDSMAN,'aura-touro','vitality',value,{touro:value});
}
export const stolenSwordTechnique=item=>Boolean(item?.getFlag?.('oprpg-native','swordsmanStolen'));
export function swordsmanStolenPP(actor){
 if(swordsmanLevel(actor?.system)<10)return 0;
 const max=(actor.system.proficiency?.bonus??2)+4,manual=swordsmanState(actor).stolenCount,itemsCount=[...(actor.items??[])].filter(stolenSwordTechnique).length;
 const count=Math.min(max,Math.max(0,Number.isInteger(manual)?manual:itemsCount));
 return count*classParameter(actor,SWORDSMAN,'roubar-tecnicas','power',2);
}
export const cuttingWeapon=item=>item?.type==='weapon'&&item.system.tags?.includes('weaponCategory:armas-cortantes');
export function swordsmanLearned(actor,identifier){return Boolean([...(actor?.items??[])].some(item=>{if(!revisedSwordsman(item)||item.system.identifier!==identifier)return false;const gifted=item.getFlag?.('oprpg-native','masteryGift')==='aptidao-sensorial';if(gifted){const grant=actor.items.find(i=>i.system.identifier==='aptidao-sensorial');return [...grant?.effects??[]].some(e=>!e.disabled&&!e.isSuppressed&&e.transfer!==false&&e.flags?.['oprpg-native']?.classAutomation);}return swordsmanLevel(actor?.system)>=(item.system.levelRequirement??1);}));}
export function swordsmanWielded(actor){
  return equippedWeapons(actor).filter(entry=>cuttingWeapon(entry.item));
}
export function swordsmanPosture(actor,id){
  if(!swordsmanLearned(actor,id))return false;
  const count=swordsmanWielded(actor).reduce((sum,entry)=>sum+entry.count,0);
  if(!count)return false;
  const fixed=benefits(actor.system).some(value=>value.key===`Espadachim · postura aperfeiçoada: ${id}`);
  return fixed||count===POSTURES[id]||Boolean(swordsmanEffect(actor,'demon')&&swordsmanState(actor).demonicPosture===id);
}
export function swordsmanDefense(actor){
  if(!swordsmanPosture(actor,'santoryu'))return 0;
  const hostiles=actor.getFlag?.('oprpg-native','swordsman')?.nearbyHostiles??0;
  return classParameter(actor,SWORDSMAN,'santoryu','defense',1+Math.min(2,Math.max(0,hostiles)));
}
export function swordsmanGrip(actor,item,kind){
  if(swordsmanLevel(actor?.system)<3||!cuttingWeapon(item)||!swordsmanWielded(actor).some(entry=>entry.item.id===item.id))return false;
  if(swordsmanLevel(actor.system)>=6)return true;
  const chosen=benefits(actor.system).some(value=>value.key===`Espadachim · Lâmina ${kind==='gentle'?'Gentil':'Forte'}`);
  return chosen&&(kind==='gentle'?weaponProperties(item).finesse:!weaponProperties(item).finesse);
}
export function swordsmanActivity(item,activity,resolution,{apogeeRange='double'}={}){
  const actor=item.actor,level=swordsmanLevel(actor?.system);
  const apogee=hasApogee(item,activity,actor?.system);
  if(!level&&!apogee&&![...(actor?.items??[])].some(i=>i.getFlag?.('oprpg-native','masteryGift')==='aptidao-sensorial'))return {activity,resolution};
  activity={...activity};resolution={...resolution};
  if(revisedSwordsman(item)&&['technique','auxiliary'].includes(item.type)){
    activity.attribute=swordsmanPrimary(actor.system);
    resolution.saveDC??=8+(actor.system.proficiency?.bonus??0)+(actor.system.attributes?.[activity.attribute]?.modifier??0);
    if(item.system.identifier==='ittoryu-baki'&&resolution.kind==='attack'&&(!activity.area?.shape||activity.area.shape==='auto')){
      activity.area={...activity.area,shape:'none'};
    }
  }
  if(swordTechnique(item,activity)){
    const wielded=swordsmanWielded(actor),selected=wielded.find(entry=>entry.item.id===activity.swordsmanWeaponId)?.item??(wielded.length===1?wielded[0].item:null);
    const gentle=selected?swordsmanGrip(actor,selected,'gentle'):wielded.length>0&&wielded.every(entry=>swordsmanGrip(actor,entry.item,'gentle'));
    const strong=selected?swordsmanGrip(actor,selected,'strong'):wielded.length>0&&wielded.every(entry=>swordsmanGrip(actor,entry.item,'strong'));
    if(resolution.swordsmanShield==='kiri'){const kokuto=Boolean(swordsmanKokuto(actor));resolution.swordsmanProtectionRange=swordsmanRange('Cone de 12 metros atrás do usuário',{strong,kokuto});resolution.swordsmanReflectionRange=resolution.swordsmanDeflect?'Somente atacante original, visível a até 9 m':swordsmanRange('Cone de 6 metros à frente',{strong,kokuto});}
    if(gentle)resolution.ignoreResistanceTypes=['slashing','piercing'];
    if(strong)activity.range=swordsmanRange(activity.range,{strong:true});
    if(swordsmanAura(actor,'caranguejo'))resolution.ignoreImmunityTypes=['slashing'];
    if(swordsmanAura(actor,'gaviao')&&item.type==='technique'&&resolution.kind==='attack'){const hawk=classParameter(actor,SWORDSMAN,'aura-gaviao','attack',3);resolution.swordsmanAttackBonus=(resolution.swordsmanAttackBonus??0)+hawk;resolution.swordsmanAttackSources=[...(resolution.swordsmanAttackSources??[]),...(hawk?[{label:'Aura do Gavião',value:hawk}]:[])];}
    if(swordsmanAura(actor,'gorila')&&item.type==='technique')resolution.swordsmanMinimumHalf=true;
    if(swordsmanKokuto(actor)){activity.range=swordsmanRange(activity.range,{kokuto:true});if(resolution.kind==='save'&&resolution.onSave==='half')resolution.saveDisadvantage=true;}
    if(['attack','save'].includes(resolution.kind)&&swordsmanEffect(actor,'demon')&&['slashing','piercing'].includes(resolution.damageType)){resolution.swordsmanAdvantage=true;resolution.swordsmanDemonSave=!resolution.saveDisadvantage;resolution.saveDisadvantage=true;}
    const boosted=stolenSwordTechnique(item)||(swordsmanState(actor).preparedTechniques??[]).includes(item.id);
    if(level>=10&&boosted&&activity.damageFormula){activity.damageFormula=swordsmanAddDice(activity.damageFormula,1);resolution.swordsmanBoostedSource=stolenSwordTechnique(item)?'Técnica Roubada (+1 dado)':'Técnica Preparada (+1 dado)';}
    activity.swordsmanBoosted=Boolean(level>=10&&boosted);
  }
  if(resolution.kind==='attack'&&cuttingWeapon(item)&&swordsmanWielded(actor).some(entry=>entry.item.id===item.id)){
    if(swordsmanPosture(actor,'ittoryu')){const atk=classParameter(actor,SWORDSMAN,'ittoryu','attack',2),dmg=classParameter(actor,SWORDSMAN,'ittoryu','damage',3);resolution.swordsmanAttackBonus=atk;resolution.swordsmanAttackSources=[...(resolution.swordsmanAttackSources??[]),...(atk?[{label:'Ittoryu · Foco Único',value:atk}]:[])];resolution.swordsmanIttoryuDamage=dmg;resolution.swordsmanFlatDamage=dmg;}
    if(level>=3)resolution.criticalThreshold=Math.min(resolution.criticalThreshold??20,level>=18?17:level>=15?18:19);
    if(swordsmanGrip(actor,item,'strong')){const strong=classParameter(actor,SWORDSMAN,'empunhadura','strong',Math.min(5,Math.floor(level/2)));resolution.swordsmanStrongDamage=strong;resolution.swordsmanFlatDamage=(resolution.swordsmanFlatDamage??0)+strong;}
    if(swordsmanGrip(actor,item,'gentle')){
      const stable=swordsmanStableDamage(item,activity.damageFormula);
      if(stable.type){resolution.swordsmanOriginalFormula=activity.damageFormula;resolution.swordsmanOriginalType=resolution.damageType;activity.damageFormula=stable.formula;resolution.damageType=stable.type;resolution.swordsmanGentleUpgrade=stable.formula;}
      resolution.ignoreResistanceTypes=['slashing','piercing'];
    }
    if(swordsmanPosture(actor,'kyutoryu')){resolution.bypassTemporaryHP=true;resolution.ignoreResistanceImmunity=true;resolution.ignoreReductions=true;}
    if(swordsmanAura(actor,'caranguejo'))resolution.ignoreImmunityTypes=['slashing'];
  }
  if(apogee&&['double','short'].includes(apogeeRange))activity.range=swordsmanRange(activity.range,{apogee:apogeeRange});
  return {activity,resolution};
}
export function swordsmanStableDamage(item,formula,{throwing=false}={}){
  const match=formula.trim().match(/^(1d[468]|1)(?=\s|[+-]|$)(.*)$/i),die=classParameter(item.actor,SWORDSMAN,'empunhadura','gentleDie',10),upgrade=die>0&&!throwing&&!weaponProperties(item).ranged&&swordsmanGrip(item.actor,item,'gentle')&&match;
  return {formula:upgrade?'1d'+Math.max(2,die)+match[2]:formula,type:upgrade?'slashing':null};
}
export function swordsmanCriticalFormula(item,formula){
  const level=swordsmanLevel(item.actor?.system),faces=formula.match(/^\s*\d+d(\d+)(?=\s|[+-]|$)/i)?.[1];
  return level>=3&&cuttingWeapon(item)&&swordsmanWielded(item.actor).some(entry=>entry.item.id===item.id)&&faces?`${level>=18?3:level>=15?2:1}d${faces}`:null;
}
const hasApogee=(item,activity,system)=>item.type==='technique'&&(swordsmanLevel(system)>=15||espadachimLevel(system)>=15)&&swordTechnique(item,activity);
export function swordsmanApogee(item,activity,system,base){
  const applies=hasApogee(item,activity,system);
  const grade=activity.swordsmanGrade??item.system.grade;
  return {base:applies&&grade===1?0:applies&&grade>=2&&grade<=5?Math.floor(base/2):base,zero:applies&&grade===1};
}
export function swordsmanDiscount(item,activity,system){
  if(!swordTechnique(item,activity))return 0;
  const grade=activity.swordsmanGrade??item.system.grade;
  return (activity.swordsmanBoosted?1:0)+(item.type==='technique'&&grade>=6&&swordsmanKokuto(system.parent)?grade:0);
}
export function swordsmanAddDice(formula,count){
  if(!count)return formula;
  const text=String(formula??'');
  const terms=[...text.matchAll(/(^|[^\w@])(\d+)d(\d+)(?![\w@])/gi)];
  if(!terms.length)throw new Error('Informe ao menos um dado (ex.: 4d10 + @for) antes de aplicar dados adicionais.');
  const target=terms.reduce((best,cur)=>Number(cur[2])>Number(best[2])?cur:best,terms[0]);
  const start=target.index+target[1].length;
  const before=text.slice(0,start);
  const after=text.slice(start+target[2].length+1+target[3].length);
  return `${before}${Number(target[2])+count}d${target[3]}${after}`;
}
export function swordsmanRange(range='',{strong=false,kokuto=false,apogee='normal'}={}){
  if(!/linha|cone|esfera|cilindro/i.test(range)&&apogee==='normal')return range;
  if(/toque/i.test(range))return range;
  const match=range.match(/\d+(?:[.,]\d+)?/);if(!match)return range;
  let value=Number(match[0].replace(',','.'));if(strong)value+=6;
  if(kokuto){const minimum=/linha/i.test(range)?15:/cone/i.test(range)?9:6,bonus=/linha/i.test(range)?9:/cone/i.test(range)?6:3;value=value>=minimum?value+bonus:minimum;}
  if(apogee==='double')value*=2;if(apogee==='short')value=Math.min(value,3);
  return range.replace(match[0],String(value));
}
export function swordsmanChoices(steps,system,key,level){
  if(key!==SWORDSMAN)return steps;
  const owned=new Set(benefits(system).map(value=>value.key));
  const result=steps.map(step=>({...step,options:step.options.filter(option=>!(step.id.startsWith('swordsman-posture-')||step.id.startsWith('swordsman-maneuver-')||step.id.startsWith('swordsman-aura-'))||!owned.has(option))}));
  if([11,15].includes(level))result.push({id:`swordsman-fixed-${level}`,label:'Traço de postura sempre ativo com ao menos uma arma cortante',kind:'trait',count:1,amount:1,allowRepeat:false,options:Object.keys(POSTURES).filter(id=>owned.has(`catalog:feature-${id}-${SWORDSMAN}`)&&!owned.has(`Espadachim · postura aperfeiçoada: ${id}`)).map(id=>`Espadachim · postura aperfeiçoada: ${id}`)});
  return result;
}
