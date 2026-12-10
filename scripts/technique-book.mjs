import {TECHNIQUE_BOOK_DATA} from './technique-book-data.mjs';
const fields=new Set(['kind','attackBonus','addAttributeToAttack','saveAttribute','saveDC','damageType','onSave','addAttributeToDamage','criticalThreshold','ignoreBudget','countsAsTechnique','legendaryCost']);
export function configureBookTechnique(item){
 const rule=TECHNIQUE_BOOK_DATA[item.id];if(!rule)return item;
 const extra=Object.fromEntries(Object.entries(rule.resolution).filter(([key])=>!fields.has(key)));
 const system={...item.system,description:rule.description,fullDescriptionHTML:rule.description,rulesReviewed:true,activity:{...item.system.activity,...rule.activity},resolution:{...item.system.resolution,...Object.fromEntries(Object.entries(rule.resolution).filter(([key])=>fields.has(key)))},...(rule.variants?{variants:rule.variants}:{})};
 return {...item,system,flags:{...item.flags,'oprpg-native':{...item.flags?.['oprpg-native'],bookTechnique:{version:2,resolution:extra}}}};
}
export function bookTechniqueResolution(item,variantId){return variantId?{}:item.flags?.['oprpg-native']?.bookTechnique?.resolution??{};}
export async function synchronizeBookTechniques(actors,catalog){
 for(const actor of actors){
  const changes=[];
  for(const item of actor.items){
   if(['weapon','equipment'].includes(item.type)&&item.system.origin==='official'&&item.system.rulesReviewed===false){
    const source=catalog.find(entry=>entry.type===item.type&&entry.system.identifier===item.system.identifier&&entry.system.rulesReviewed);
    if(source){
     const current=item.toObject().system;
     changes.push({_id:item.id,'system.rulesReviewed':true,...(item.type==='equipment'?{'system.ammunitionDamage':current.ammunitionDamage||source.system.ammunitionDamage,'system.ammunitionType':current.ammunitionType||source.system.ammunitionType}:{'system.activity':{...source.system.activity,...current.activity,damageFormula:current.activity?.damageFormula||source.system.activity.damageFormula,ammunitionCost:current.activity?.ammunitionCost||source.system.activity.ammunitionCost,area:current.activity?.area?.distance?current.activity.area:source.system.activity.area},'system.resolution':{...current.resolution,...source.system.resolution},'system.weapon':{...current.weapon,...source.system.weapon},...(source.system.variants?.length&&!current.variants?.length?{'system.variants':source.system.variants}:{})})});
    }
    continue;
   }
   if(!['technique','auxiliary'].includes(item.type)||item.getFlag('oprpg-native','bookTechnique')?.version===2)continue;
   const source=catalog.find(entry=>TECHNIQUE_BOOK_DATA[entry.id]&&entry.type===item.type&&entry.system.identifier===item.system.identifier&&entry.system.tags?.some(tag=>tag.startsWith('style:')&&item.system.tags.includes(tag)));
   if(!source||item.system.origin!=='official'&&!item.getFlag('oprpg-native','grantReceipt'))continue;
   changes.push({_id:item.id,'system.description':source.system.description,'system.activity':{...item.toObject().system.activity,...TECHNIQUE_BOOK_DATA[source.id].activity},'system.resolution':{...item.toObject().system.resolution,...source.system.resolution},'system.rulesReviewed':true,'flags.oprpg-native.bookTechnique':source.flags['oprpg-native'].bookTechnique,...(TECHNIQUE_BOOK_DATA[source.id].variants?{'system.variants':source.system.variants}:{} )});
  }
  if(changes.length)await actor.updateEmbeddedDocuments('Item',changes);
 }
}
