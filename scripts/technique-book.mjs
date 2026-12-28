import {TECHNIQUE_AUDIT_CORRECTIONS,TECHNIQUE_BOOK_DATA} from './technique-book-data.mjs';
import {ranged,martial,special} from './technique-catalog.mjs';
const fields=new Set(['kind','attackBonus','addAttributeToAttack','saveAttribute','saveDC','damageType','onSave','addAttributeToDamage','criticalThreshold','ignoreBudget','countsAsTechnique','legendaryCost']);
const extraResolution=resolution=>Object.fromEntries(Object.entries(resolution??{}).filter(([key])=>!fields.has(key)));
const variantLevels={
 'gun-powder-party':6,'kongo-kabura':6,yakkodori:6,'shi-shishi-sonson':12,
 '360-pound-hou':16,'raikiri-rendan':6,'galaxy-wink':6,'bombardier-arabesque':12,fuujin:6
};
const variantGrades={
 'kongo-kabura':3,'raikiri-rendan':3,'galaxy-wink':3,'bombardier-arabesque':5,fuujin:3
};
const AUDITED_STYLES=new Set(['style:aventureiro','style:brutamontes','style:lutador','style:ninja','style:okama-kenpo','style:samurai']);
function cleanResolution(res,bookRes){
 if(!res)return;
 if(res.kind==='utility'){
  delete res.saveAttribute;delete res.onSave;delete res.addAttributeToAttack;delete res.damageType;
 }else if(res.kind==='save'){
  delete res.addAttributeToAttack;
 }else if(res.kind==='attack'){
  delete res.onSave;
  if(!bookRes?.secondarySaveAttribute)delete res.saveAttribute;
 }
}

export function bookVariantMinimum(item,variantId){
 if(!variantId||!item.actor||item.actor.type==='npc')return 0;
 const tags=item.system?.tags??[],id=item.system?.identifier;
 const styleChecks=[
  ['espadachim-careca',item.flags?.['oprpg-native']?.swordsmanProfiles?.[variantId]?.activity?.swordsmanMinimumLevel],
  ['black-leg',item.flags?.['oprpg-native']?.blacklegProfiles?.[variantId]?.activity?.blacklegMinimumLevel],
  ['rokushiki',item.flags?.['oprpg-native']?.rokushikiProfiles?.[variantId]?.activity?.rokushikiMinimumLevel],
  ['guerrilheiro',item.flags?.['oprpg-native']?.guerrilheiroProfiles?.[variantId]?.activity?.guerrilheiroMinimumLevel],
  ['ciborgue',item.flags?.['oprpg-native']?.cyborgProfiles?.[variantId]?.activity?.cyborgMinimumLevel],
  ['carateca-homem-peixe',item.flags?.['oprpg-native']?.karateReviewed&&id==='uchimizu'&&variantId==='yabusame'?6:0],
  ['atirador',tags.includes('style:atirador')&&id==='death-blossom'&&variantId==='gun-powder-party'?6:0],
  ['brutamontes',tags.includes('style:brutamontes')&&id==='nari-kabura'&&variantId==='kongo-kabura'?6:0],
  ['ninja',tags.includes('style:ninja')&&id==='ninpo-raisen-no-jutsu'&&variantId==='raikiri-rendan'?6:0],
  ['okama-kenpo',tags.includes('style:okama-kenpo')&&id==='death-wink'&&variantId==='galaxy-wink'?6:0],
  ['okama-kenpo',tags.includes('style:okama-kenpo')&&id==='bombardier'&&variantId==='bombardier-arabesque'?12:0],
  ['samurai',tags.includes('style:samurai')&&id==='kiri-zutsumi'&&variantId==='fuujin'?6:0]
 ];
 for(const [styleId,required] of styleChecks){
  if(required){
   const styleLevel=(item.actor.system.progression?.styles??[]).find(style=>style.identifier===styleId)?.levels??0;
   return styleLevel>=required?0:required;
  }
 }
 const book=item.flags?.['oprpg-native']?.bookTechnique;
 const required=book?.variantLevels?.[variantId];
 if(!required)return 0;
 return (item.actor.system.progression?.level??0)>=required?0:required;
}
export function configureBookTechnique(item){
 const rule=TECHNIQUE_BOOK_DATA[item.id];if(!rule)return item;
 const extra=extraResolution(rule.resolution);
 const system={...item.system,description:rule.description,fullDescriptionHTML:rule.description,rulesReviewed:true,activity:{...item.system.activity,...rule.activity},resolution:{...item.system.resolution,...Object.fromEntries(Object.entries(rule.resolution).filter(([key])=>fields.has(key)))},...(rule.variants?{variants:rule.variants.map(v=>({...v,activity:{...v.activity},resolution:{...v.resolution}}))}:{})};
 if(['auxiliary-guerrilheiro-tekkai','auxiliary-guerrilheiro-kamie'].includes(item.id))system.activity.damageFormula='';
 if(item.id==='technique-trueno-bastardo-espadachim'){
  system.variants=[{id:'cone',name:'Corte voador · cone',activity:{...system.activity,damageFormula:'4d6',range:'Até 15 metros, Cone'},resolution:{kind:'save',damageType:'slashing',saveAttribute:'dexterity',onSave:'half',saveDisadvantage:true}}];
 }
 const variants={};
 const minimums={};
 for(const variant of system.variants??[]){
  const resolution=extraResolution(variant.resolution);
  if(variantGrades[variant.id])resolution.variantGrade=variantGrades[variant.id];
  if(Object.keys(resolution).length)variants[variant.id]=resolution;
  if(variantLevels[variant.id])minimums[variant.id]=variantLevels[variant.id];
 }
 if(item.id==='technique-hana-shuriken-ninja')Object.assign(extra,{techniqueTarget:true,hanaShuriken:true});
 const configured=martial(special(ranged({...item,system,flags:{...item.flags,'oprpg-native':{...item.flags?.['oprpg-native'],bookTechnique:{version:3,resolution:extra,variants,variantLevels:minimums}}}})));
 const book=configured.flags['oprpg-native'].bookTechnique;
 if(['auxiliary-guerrilheiro-tekkai','auxiliary-guerrilheiro-kamie'].includes(item.id)||book.resolution.martial||book.resolution.techniqueTarget||book.resolution.manualRegion||['acerto-debilitante','quick-draw'].includes(system.identifier))book.version=4;
 if(configured.system.tags?.some(tag=>AUDITED_STYLES.has(tag))){
  cleanResolution(configured.system.resolution,book.resolution);
  configured.system.variants=(configured.system.variants??[]).map(variant=>{
   const cloned={...variant,activity:{...variant.activity},resolution:{...variant.resolution}};
   cleanResolution(cloned.resolution,book.variants?.[cloned.id]);
   return cloned;
  });
  book.version=5;
 }
 return configured;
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
   if(currentBook>=5)continue;
   const source=catalog.find(entry=>TECHNIQUE_BOOK_DATA[entry.id]&&entry.type===item.type&&entry.system.identifier===item.system.identifier&&entry.system.tags?.some(tag=>tag.startsWith('style:')&&item.system.tags.includes(tag)));
   if(!source||item.system.origin!=='official'&&!item.getFlag('oprpg-native','grantReceipt'))continue;
   let variants;
   const book=source.flags['oprpg-native'].bookTechnique;
   if(currentBook>=book.version)continue;
   const correction=currentBook<3?TECHNIQUE_AUDIT_CORRECTIONS[source.id]:null;
   const addedVariants=book.resolution.martial&&source.system.variants?.length;
   const missingCone=trueno&&!item.system.variants?.some(v=>v.id==='cone');
   if(missingCone||correction?.variants||addedVariants){
    variants=[...(item.toObject().system.variants??[])];
    const entries=new Map(variants.map((variant,index)=>[variant.id,index]));
    for(const official of source.system.variants??[]){
     const patch=correction?.variants?.[official.id],index=entries.get(official.id);
     if(index===undefined){
      if((missingCone&&official.id==='cone')||patch?.name||addedVariants&&!TECHNIQUE_BOOK_DATA[source.id].variants?.some(v=>v.id===official.id)){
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
    if(book.version>=4){
     const previous=TECHNIQUE_BOOK_DATA[source.id];
     if(previous.resolution.kind!==source.system.resolution.kind&&item.system.resolution.kind===previous.resolution.kind)update['system.resolution.kind']=source.system.resolution.kind;
     for(const key of ['damageFormula','ammunitionCost','area']){
      const value=source.system.activity[key],old=previous.activity[key];
      const current=item.system.activity[key];
      if(value!==undefined&&(book.version===5&&key==='area'||value!==old)&&(current===(old??'')||key==='area'&&(!current?.shape||['auto','line'].includes(current.shape))))update['system.activity.'+key]=value;
     }
    }
    if(book.version===5&&item.system.resolution.kind===source.system.resolution.kind){
     const currentRes=item.toObject().system.resolution;
     const nextRes={...source.system.resolution};
     for(const key of ['attackBonus','saveDC','criticalThreshold'])if(currentRes[key]!==undefined&&currentRes[key]!==null)nextRes[key]=currentRes[key];
     update['system.resolution']=nextRes;
     if(source.system.variants?.length&&item.system.variants?.length){
      const nextVariants=variants??[...(item.toObject().system.variants??[])];
      let touched=Boolean(variants);
      for(let i=0;i<nextVariants.length;i++){
       const official=source.system.variants.find(v=>v.id===nextVariants[i].id);
       if(!official||nextVariants[i].resolution?.kind!==official.resolution?.kind)continue;
       const vRes={...official.resolution};
       for(const key of ['attackBonus','saveDC','criticalThreshold'])if(nextVariants[i].resolution?.[key]!==undefined&&nextVariants[i].resolution?.[key]!==null)vRes[key]=nextVariants[i].resolution[key];
       nextVariants[i]={...nextVariants[i],activity:{...nextVariants[i].activity,attribute:nextVariants[i].activity?.attribute??item.system.activity.attribute},resolution:vRes};
       touched=true;
      }
      if(touched)variants=nextVariants;
     }
    }
    if(variants)update['system.variants']=variants;
    changes.push(update);
    continue;
   }
   const activity={...item.toObject().system.activity,...TECHNIQUE_BOOK_DATA[source.id].activity};
   if(book.version>=4)for(const key of ['area','ammunitionCost','damageFormula'])if(source.system.activity[key]!==undefined)activity[key]=source.system.activity[key];
   changes.push({_id:item.id,'system.description':source.system.description,'system.activity':activity,'system.resolution':{...item.toObject().system.resolution,...source.system.resolution},'system.rulesReviewed':true,'flags.oprpg-native.bookTechnique':book,...(variants?{'system.variants':variants}:TECHNIQUE_BOOK_DATA[source.id].variants?{'system.variants':source.system.variants}:{} )});
  }
  if(changes.length)await actor.updateEmbeddedDocuments('Item',changes);
 }
}
