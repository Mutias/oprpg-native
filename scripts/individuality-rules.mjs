import {INDIVIDUALITY_CATALOG} from './individuality-catalog.mjs';
import {classEffectRules} from './class-effects.mjs';
import {SKILLS} from './engine.mjs';

export const individualityDefinition=item=>INDIVIDUALITY_CATALOG.find(entry=>entry.system.identifier===item?.system?.identifier);
export const individualityMetadata=item=>item?.flags?.['oprpg-native']?.individuality??individualityDefinition(item)?.flags['oprpg-native'].individuality;
export const individualityState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','individualities')??{});
export function isIndividualityFree(itemOrFlags){
 const flags=itemOrFlags?.flags?.['oprpg-native']??itemOrFlags??{};
 return Boolean(flags.individualityFree||flags.gmGranted);
}
export function individualityGrantBadge(item){
 const flags=item?.flags?.['oprpg-native']??{};
 if(flags.gmGranted)return 'Concedido pelo Mestre';
 if(flags.individualityFree)return 'Gratuito';
 return '';
}
export function individualityEffect(actor,kind){return [...(actor?.effects??[])].find(effect=>!effect.disabled&&!effect.isSuppressed&&effect.flags?.['oprpg-native']?.individuality?.kind===kind&&(effect.flags['oprpg-native'].individuality.until??Infinity)>(globalThis.game?.time?.worldTime??0));}
export function ignoresIndividualityFlaws(actor){return [...(actor?.effects??[])].some(effect=>!effect.disabled&&effect.flags?.['oprpg-native']?.individuality?.kind==='hero'&&(effect.flags['oprpg-native'].individuality.until??Infinity)>(globalThis.game?.time?.worldTime??0));}
export function hasIndividuality(actor,id){
 const item=[...(actor?.items??[])].find(item=>item.type==='personalization'&&item.system.identifier===id&&individualityMetadata(item));
 return Boolean(item&&!(item.getFlag?.('oprpg-native','classEffectsVersion')&&![...(item.effects??[])].some(effect=>!effect.disabled&&effect.transfer!==false&&effect.flags?.["oprpg-native"]?.individuality===true))&&!(individualityMetadata(item).kind==='flaw'&&ignoresIndividualityFlaws(actor)));
}
export function individualitySelectionQuote(actor,ids,{mode='paired',cloneExemption='none',freeIds=null}={}){
 if(!['paired','spaces'].includes(mode)||!['none','soft','medium'].includes(cloneExemption))throw new Error('Regra ou dispensa de Clone inválida.');
 if(new Set(ids).size!==ids.length)throw new Error('Uma individualidade não pode ser escolhida duas vezes.');
 const chosen=ids.map(id=>{const item=INDIVIDUALITY_CATALOG.find(item=>item.system.identifier===id);if(!item)throw new Error('Individualidade desconhecida.');return item;});
 const freeSet=freeIds instanceof Set?new Set(freeIds):Array.isArray(freeIds)?new Set(freeIds):new Set([...(actor?.items??[])].filter(item=>item.type==='personalization'&&individualityMetadata(item)&&isIndividualityFree(item)).map(item=>item.system.identifier));
 const paidChosen=chosen.filter(item=>!freeSet.has(item.system.identifier));
 const freeChosen=chosen.filter(item=>freeSet.has(item.system.identifier));
 const clone=actor?.system?.identity?.species?.rareVariation==='clone',capacity=clone?8:5;
 if(!clone&&cloneExemption!=='none')throw new Error('A dispensa de defeitos exige a variação Clone.');
 const count=kind=>Object.fromEntries(['soft','medium','strong'].map(tier=>[tier,paidChosen.filter(item=>{const meta=individualityMetadata(item);return meta.kind===kind&&meta.tier===tier;}).length]));
 const singularities=count('singularity'),flaws=count('flaw'),used=paidChosen.filter(item=>individualityMetadata(item).kind==='singularity').reduce((sum,item)=>sum+individualityMetadata(item).slots,0);
 const required={...singularities};if(cloneExemption==='soft')required.soft=Math.max(0,required.soft-3);if(cloneExemption==='medium')required.medium=Math.max(0,required.medium-1);
 const flawSpaces=flaws.soft+3*flaws.medium+4*flaws.strong,discount=clone&&cloneExemption!=='none'?3:0;
 const missing=mode==='paired'?Object.fromEntries(Object.keys(required).map(tier=>[tier,Math.max(0,required[tier]-flaws[tier])])):{};
 const valid=used<=capacity&&(mode==='paired'?Object.values(missing).every(value=>value===0):flawSpaces===Math.max(0,used-discount));
 return {chosen,paidChosen,freeChosen,freeIds:freeChosen.map(item=>item.system.identifier),freeCount:freeChosen.length,capacity,used,singularities,flaws,missing,required,flawSpaces,requiredSpaces:Math.max(0,used-discount),valid};
}
export function individualityRollModifiers(actor,kind,key){
 const personality=Boolean(individualityEffect(actor,'personality'))&&!ignoresIndividualityFlaws(actor);
 const rules=[...(actor?.items??[])].filter(item=>individualityMetadata(item)&&hasIndividuality(actor,item.system.identifier)).flatMap(classEffectRules);
 const attribute=kind==='skill'?SKILLS[key]?.attribute:key;
 return {disadvantage:rules.some(rule=>rule.amount>0&&rule.key===(kind==='skill'?attribute:key)&&rule.kind===(kind==='save'?'saveDisadvantage':'attributeDisadvantage'))||kind==='skill'&&personality&&Boolean(actor.system.skills?.[key]?.proficient),automaticFailure:kind==='save'&&personality&&['wisdom','will'].includes(key)||kind==='skill'&&rules.some(rule=>rule.kind==='skillFailure'&&rule.key===key&&rule.amount>0)};
}
export function individualityDamage(item,activity,resolution){
 if(item.type!=='weapon'||!hasIndividuality(item.actor,'indomavel')||!item.actor.statuses?.has('grappled'))return [];
 const formula=Roll.replaceFormulaData(activity.damageFormula,item.actor.getRollData()),faces=formula.match(/\d*d(\d+)/i)?.[1];
 return faces?[{formula:'1d'+faces,type:resolution.damageType,label:'Indomável'}]:[];
}
export function individualityImmunities(actor){return [...(actor?.items??[])].filter(item=>item.type==='personalization'&&individualityMetadata(item)&&hasIndividuality(actor,item.system.identifier)).flatMap(classEffectRules).filter(rule=>rule.kind==='conditionImmunity'&&rule.amount>0).map(rule=>rule.key);}
export function individualityRestProfile(actor){
 const addiction=individualityState(actor).addiction??{},days=Number.isInteger(addiction.days)?addiction.days:0;
 return {shortExtra:hasIndividuality(actor,'paranoico')?120:0,longHours:hasIndividuality(actor,'recuperacao-espantosa')?4:8,longExtra:hasIndividuality(actor,'paranoico')?2:0,shortBlocked:hasIndividuality(actor,'vicio')&&days>=2,initiativeDisadvantage:hasIndividuality(actor,'vicio')&&days>=1,powerPenalty:hasIndividuality(actor,'vicio')?Math.max(0,days-2):0};
}
