import {TECHNIQUE_AUDIT_CORRECTIONS,TECHNIQUE_BOOK_DATA} from './technique-book-data.mjs';
const fields=new Set(['kind','attackBonus','addAttributeToAttack','saveAttribute','saveDC','damageType','onSave','addAttributeToDamage','criticalThreshold','ignoreBudget','countsAsTechnique','legendaryCost']);
const extraResolution=resolution=>Object.fromEntries(Object.entries(resolution??{}).filter(([key])=>!fields.has(key)));
const variantLevels={
 'gun-powder-party':6,'kongo-kabura':6,yakkodori:6,'shi-shishi-sonson':12,
 '360-pound-hou':16,'raikiri-rendan':6,'galaxy-wink':6,'bombardier-arabesque':12,fuujin:6
};

export function bookVariantMinimum(item,variantId){
 if(!variantId||!item.actor||item.actor.type==='npc')return 0;
 const book=item.flags?.['oprpg-native']?.bookTechnique;
 const required=book?.variantLevels?.[variantId];
 if(!required)return 0;
 return (item.actor.system.progression?.level??0)>=required?0:required;
}
export function configureBookTechnique(item){
 const rule=TECHNIQUE_BOOK_DATA[item.id];if(!rule)return item;
 const extra=extraResolution(rule.resolution);
 const system={...item.system,description:rule.description,fullDescriptionHTML:rule.description,rulesReviewed:true,activity:{...item.system.activity,...rule.activity},resolution:{...item.system.resolution,...Object.fromEntries(Object.entries(rule.resolution).filter(([key])=>fields.has(key)))},...(rule.variants?{variants:rule.variants}:{})};
 if(item.id==='technique-trueno-bastardo-espadachim'){
  system.variants=[{id:'cone',name:'Corte voador · cone',activity:{...system.activity,damageFormula:'4d6',range:'Até 15 metros, Cone'},resolution:{kind:'save',damageType:'slashing',saveAttribute:'dexterity',onSave:'half',saveDisadvantage:true}}];
 }
 const variants={};
 const minimums={};
 for(const variant of system.variants??[]){
  const resolution=extraResolution(variant.resolution);
  if(Object.keys(resolution).length)variants[variant.id]=resolution;
  if(variantLevels[variant.id])minimums[variant.id]=variantLevels[variant.id];
 }
 return {...item,system,flags:{...item.flags,'oprpg-native':{...item.flags?.['oprpg-native'],bookTechnique:{version:3,resolution:extra,variants,variantLevels:minimums}}}};
}
export function bookTechniqueResolution(item,variantId){
 const book=item.flags?.['oprpg-native']?.bookTechnique;
 return (variantId?book?.variants?.[variantId]:book?.resolution)??{};
}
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
   if(!['technique','auxiliary'].includes(item.type))continue;
   const trueno=item.system.identifier==='trueno-bastardo'&&item.system.tags?.includes('style:espadachim');
   const currentBook=item.getFlag('oprpg-native','bookTechnique')?.version??0;
   if(currentBook>=3)continue;
   const source=catalog.find(entry=>TECHNIQUE_BOOK_DATA[entry.id]&&entry.type===item.type&&entry.system.identifier===item.system.identifier&&entry.system.tags?.some(tag=>tag.startsWith('style:')&&item.system.tags.includes(tag)));
   if(!source||item.system.origin!=='official'&&!item.getFlag('oprpg-native','grantReceipt'))continue;
   let variants;
   const correction=TECHNIQUE_AUDIT_CORRECTIONS[source.id];
   const missingCone=trueno&&!item.system.variants?.some(v=>v.id==='cone');
   if(missingCone||correction?.variants){
    variants=[...(item.toObject().system.variants??[])];
    const entries=new Map(variants.map((variant,index)=>[variant.id,index]));
    for(const official of source.system.variants??[]){
     const patch=correction?.variants?.[official.id],index=entries.get(official.id);
     if(index===undefined){
      if((missingCone&&official.id==='cone')||patch?.name){
       const added=structuredClone(official);
       added.activity.attribute=item.system.activity.attribute;
       variants.push(added);
      }
     }else if(patch){
      const current=variants[index];
      variants[index]={...current,
       activity:{...current.activity,...patch.activity},
       resolution:{...current.resolution,...patch.resolution}
      };
     }
    }
   }
   if(currentBook>=2){
    const update={_id:item.id,'flags.oprpg-native.bookTechnique':source.flags['oprpg-native'].bookTechnique};
    for(const [key,value] of Object.entries(correction?.activity??{}))update['system.activity.'+key]=value;
    for(const [key,value] of Object.entries(correction?.resolution??{}))if(fields.has(key))update['system.resolution.'+key]=value;
    if(variants)update['system.variants']=variants;
    changes.push(update);
    continue;
   }
   changes.push({_id:item.id,'system.description':source.system.description,'system.activity':{...item.toObject().system.activity,...TECHNIQUE_BOOK_DATA[source.id].activity},'system.resolution':{...item.toObject().system.resolution,...source.system.resolution},'system.rulesReviewed':true,'flags.oprpg-native.bookTechnique':source.flags['oprpg-native'].bookTechnique,...(variants?{'system.variants':variants}:TECHNIQUE_BOOK_DATA[source.id].variants?{'system.variants':source.system.variants}:{} )});
  }
  if(changes.length)await actor.updateEmbeddedDocuments('Item',changes);
 }
}
