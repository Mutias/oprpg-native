import {fruitItemData,fruitEffectData,FRUIT_POINTS,FRUIT_MANIFESTATIONS,FRUIT_ASPECTS} from './fruit-catalog.mjs';
import {fruitAllowances,fruitMetadata,fruitItem,fruitParameter,fruitState,fruitAwake,fruitAwakeningBenefit,fruitEffect,fruitSpecialAllowed,fruitVirtualBudget,isNightChild,fruitLocked,consumedFruits,hasZoanFruit,findFruitOrigin} from './fruit-rules.mjs';
import {actorCommand,healInside} from './services.mjs';
import {ZOAN_TRAITS} from './zoan-traits.mjs';
import {timedBoundary} from './lifecycle.mjs';
import {combatContext,activationPlan} from './combat-rules.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
import {enrichedItemDescription} from './item-description.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
const assertActor=actor=>{if(!actor?.isOwner||actor.type==='ship')throw new Error('Selecione uma ficha sob seu controle.');};
const makeFruitId=()=>globalThis.foundry?.utils?.randomID?.()??Math.random().toString(36).slice(2,10);
const snapshotFromFruit=f=>({id:f.id||makeFruitId(),name:String(f.name??'').trim(),img:String(f.img??'').trim(),category:f.category||'none',subtype:f.subtype||'common',mode:f.mode||'',rarity:f.rarity||'',awakened:Boolean(f.awakened),awakeningType:f.awakeningType||'',supremeAttribute:f.supremeAttribute||'',variableEffect:f.variableEffect||'',notes:String(f.notes??'')});
const emptyFruitState=()=>({name:'',img:'',category:'none',heavyPoint:false,stage:'',notes:'',form:'normal',subtype:'common',traits:[],point:'',mode:'',rarity:'',predator:false,awakened:false,aspect:'',awakeningType:'',supremeAttribute:'',variableEffect:'',locked:false,consumed:[]});
const scope=(actor,originFruitId='')=>{
 const origin=originFruitId?findFruitOrigin(actor.system,originFruitId):findFruitOrigin(actor.system);
 const category=origin?.category??actor.system.fruit.category;
 const subtype=origin?.subtype??actor.system.fruit.subtype;
 const fruitName=origin?.name??actor.system.fruit.name??'';
 return {category,...(category==='zoan'?{subtype}:{}),...(origin?.id?{originFruitId:origin.id,originFruitName:fruitName}:{})};
};
export function fruitReserve(actor,key,max,recovery='long',resources=actor.system.resources.map(r=>({...r}))){let row=resources.find(r=>r.id==='fruit:'+key);if(!row){row={id:'fruit:'+key,name:key,value:max,max,recovery};resources.push(row);}else{row.value=Math.min(max,row.value+Math.max(0,max-row.max));row.max=max;}return {resources,row};}
export async function applyFruitPreset(actor,presetItem){
 assertActor(actor);
 const preset=presetItem?.flags?.['oprpg-native']?.fruitPreset;
 if(!preset)throw new Error('Selecione um preset válido de Akuma no Mi.');
 const night=isNightChild(actor.system),locked=fruitLocked(actor.system);
 if(locked&&!night)throw new Error('Este personagem já consumiu sua Akuma no Mi permanentemente e não pode trocar nem adicionar outra.');
 let originFruitId='';
 if(locked&&night){
  const added=await consumeAdditionalFruit(actor,{name:preset.name,img:presetItem.img||'',category:preset.category,mode:preset.mode||'',subtype:preset.subtype||'common',rarity:preset.rarity||'',notes:preset.notes||''});
  originFruitId=added?.id??'';
 }else{
  await configureFruitProfile(actor,{name:preset.name,img:presetItem.img||'',category:preset.category,mode:preset.mode||'',subtype:preset.subtype||'common',rarity:preset.rarity||'',notes:preset.notes||''});
 }
 if(preset.aspect&&!locked)try{await chooseFruitAspect(actor,preset.aspect,{originFruitId});}catch{}
 if(preset.category==='zoan'){
  const allowances=fruitAllowances({...actor.system,fruit:{...actor.system.fruit,predator:Boolean(preset.predator)}},{active:fruitAwake(actor)});
  let c=0,s=0,a=0;
  const eligible=[];
  for(const traitId of preset.traits??[]){
   const row=ZOAN_TRAITS.find(t=>t.id===traitId);if(!row)continue;
   if(row.category==='common'&&c<allowances.common){eligible.push(traitId);c++;}
   else if(row.category==='specific'&&s<allowances.specific){eligible.push(traitId);s++;}
   else if(row.category==='ancestral'&&a<allowances.ancestral){eligible.push(traitId);a++;}
  }
  await chooseFruitTraits(actor,eligible,Boolean(preset.predator));
 }
 const source=presetItem.toObject?presetItem.toObject():structuredClone(presetItem);
 for(const key of ['_id','id','uuid','folder','ownership','_stats'])delete source[key];
 const created=[];
 if(!actor.items.some(i=>i.type==='fruit'&&i.system?.identifier===source.system?.identifier)){
  const [fruitDoc]=await actor.createEmbeddedDocuments('Item',[source]);
  if(fruitDoc)created.push(fruitDoc);
 }
 const starter=preset.starterTechnique;
 if(starter){
  const starterId=`${source.system?.identifier}-inicial`;
  if(!actor.items.some(i=>i.system?.identifier===starterId)){
   const [techDoc]=await actor.createEmbeddedDocuments('Item',[{name:starter.name,type:'technique',img:source.img||'icons/svg/aura.svg',system:{identifier:starterId,origin:'official',rulesReviewed:true,grade:1,source:source.system?.source||'OP RPG — Akuma no Mi',description:`<p>${foundry.utils.escapeHTML(starter.description??'')}</p>`,tags:['fruit-technique'],activity:{costFamily:'fruit',activation:'powerful',attribute:'strength',proficient:true,powerCost:2,damageFormula:starter.damageFormula||'',range:starter.range||'9 metros',duration:'Instantâneo'},resolution:{kind:starter.kind||'attack',addAttributeToAttack:true,damageType:starter.damageType||'bludgeoning',saveAttribute:starter.saveAttribute||'dexterity',onSave:'half'}},...(originFruitId?{flags:{'oprpg-native':{fruit:{kind:'technique',grade:1,category:preset.category,originFruitId,originFruitName:preset.name}}}}:{})}]);
   if(techDoc)created.push(techDoc);
  }
 }
 return created;
}
function spend(actor,key,max,recovery='long'){const result=fruitReserve(actor,key,max,recovery);if(result.row.value<1)throw new Error('Não há usos disponíveis nesta reserva.');result.row.value--;return result.resources;}
export function fruitRuntimeEffect(item,kind,{seconds=null,boundary=null,changes=[],rules=[],statuses=[],...extra}={}){return {name:item.name,img:item.img,system:{changes},statuses,duration:seconds?{seconds,startTime:game.time.worldTime}:{},flags:{'oprpg-native':{classAutomation:{version:1,style:'fruit',identifier:kind,parameters:[],rules},fruit:{kind,itemUUID:item.uuid,...(seconds?{until:game.time.worldTime+seconds}:{}),...(boundary?{boundary}:{}),...extra}}}};}
export async function synchronizeFruitInside(actor){
 const f=actor.system.fruit,fruits=consumedFruits(actor.system);if(!fruits.length)return;const additions=[];
 const hasItem=(kind,id,category,subtype='')=>actor.items.some(i=>{const m=fruitMetadata(i);return m?.kind===kind&&m.id===id&&m.category===category&&(!m.subtype||m.subtype===subtype);});
 const need=(kind,id,options={})=>{const cat=options.category??f.category,sub=options.subtype??'';if(!hasItem(kind,id,cat,sub)&&!additions.some(a=>{const m=a.flags?.['oprpg-native']?.fruit;return m?.kind===kind&&m.id===id&&m.category===cat&&(!m.subtype||m.subtype===sub);}))additions.push(fruitItemData(kind,id,{...scope(actor,options.originFruitId),...options}));};
 if(f.aspect&&!['custom','extra-mp'].includes(f.aspect)){
  const aspectFruit=fruits.find(fr=>f.aspect==='elemental'?fr.category==='logia':f.aspect==='vigor'?fr.category==='zoan':(fr.category==='paramecia'||(fr.category==='zoan'&&fr.subtype==='mythical')))??fruits[0];
  need('aspect',f.aspect,{category:aspectFruit.category,subtype:aspectFruit.subtype,originFruitId:aspectFruit.id});
 }
 for(const fr of fruits){
  if(['logia','paramecia'].includes(fr.category)&&fr.mode)need('profile',fr.mode,{category:fr.category,originFruitId:fr.id});
  if(f.awakened||fr.awakened)need('awakening','awakening',{category:fr.category,subtype:fr.category==='zoan'?fr.subtype:'',originFruitId:fr.id});
 }
 if(hasZoanFruit(actor.system)){
  const zoan=fruits.find(fr=>fr.category==='zoan');
  for(const id of f.traits??[]){const t=ZOAN_TRAITS.find(t=>t.id===id);if(!t)continue;if(!actor.items.some(i=>fruitMetadata(i)?.kind==='trait'&&fruitMetadata(i).id===id)){
   const data=fruitItemData('trait',id,{category:'zoan',originFruitId:zoan?.id??''});data.name=t.name;data.system.description='<p>'+t.description+'</p>';data.system.source=t.source;data.effects=[fruitEffectData(id,t.name)];additions.push(data);
  }}
 }
 if(additions.length)await actor.createEmbeddedDocuments('Item',additions);
 if((f.awakened||fruits.some(fr=>fr.awakened))&&fruits.some(fr=>fr.category==='zoan'&&fr.subtype!=='mythical')){const {ensureUnarmedAttackItem}=await import('./basic-services.mjs');await ensureUnarmedAttackItem(actor);}
}
export async function configureFruitProfile(actor,values){
 assertActor(actor);
 if(!['none','logia','paramecia','zoan'].includes(values.category)||!['','simple','advanced'].includes(values.mode)||!['common','ancestral','mythical'].includes(values.subtype)||!['','S','A','B','C'].includes(values.rarity))throw new Error('Perfil de fruto inválido.');
 return actorCommand(actor,async()=>{
  const old=actor.system.fruit;
  const locked=fruitLocked(actor.system);
  if(locked){
   const immutableChanged=(old.name?.trim()&&values.name!==undefined&&values.name.trim()!==old.name.trim())
    ||(values.category!==undefined&&values.category!==old.category)
    ||((old.category==='zoan'||hasZoanFruit(actor.system))&&values.subtype!==undefined&&values.subtype!==old.subtype)
    ||(old.mode&&values.mode!==undefined&&values.mode!==old.mode)
    ||(old.rarity&&values.rarity!==undefined&&values.rarity!==old.rarity);
   if(immutableChanged)throw new Error('Esta Akuma no Mi já foi consumida permanentemente e não pode ser alterada ou trocada.');
  }
  if(['category','subtype','awakeningType','supremeAttribute','variableEffect'].some(k=>values[k]!==undefined&&values[k]!==old[k])||values.awakened===false){const awake=fruitEffect(actor,'awake');if(awake)await awake.delete();}
  const allowedKeys=locked?['img','notes','awakened','awakeningType','supremeAttribute','variableEffect',...(!old.mode?['mode']:[]),...(!old.rarity?['rarity']:[])]:['name','img','category','mode','subtype','rarity','awakened','awakeningType','supremeAttribute','variableEffect','notes'];
  const patch=Object.fromEntries(Object.entries(values).filter(([k])=>allowedKeys.includes(k)).map(([k,v])=>['system.fruit.'+k,v]));
  if(Array.isArray(old.consumed)&&old.consumed.length){
   const nextConsumed=old.consumed.map((entry,idx)=>idx===0?{
    ...entry,
    ...(values.img!==undefined?{img:values.img}:{}),
    ...(values.notes!==undefined?{notes:values.notes}:{}),
    ...(values.awakened!==undefined?{awakened:Boolean(values.awakened)}:{}),
    ...(values.awakeningType!==undefined?{awakeningType:values.awakeningType}:{}),
    ...(values.supremeAttribute!==undefined?{supremeAttribute:values.supremeAttribute}:{}),
    ...(values.variableEffect!==undefined?{variableEffect:values.variableEffect}:{}),
    ...(!entry.mode&&values.mode?{mode:values.mode}:{}),
    ...(!entry.rarity&&values.rarity?{rarity:values.rarity}:{})
   }:entry);
   patch['system.fruit.consumed']=nextConsumed;
  }
  await actor.update(patch);
  await synchronizeFruitInside(actor);
 });
}
export async function lockFruitProfile(actor){
 assertActor(actor);
 if(!isNightChild(actor.system)&&fruitLocked(actor.system))throw new Error('Esta Akuma no Mi já está travada permanentemente.');
 const f=actor.system.fruit;
 if(!f.category||f.category==='none')throw new Error('Escolha a categoria da Akuma no Mi antes de travar.');
 if(!f.name?.trim())throw new Error('Informe o nome da Akuma no Mi antes de travar.');
 if(['logia','paramecia'].includes(f.category)&&!['simple','advanced'].includes(f.mode))throw new Error('Defina o tipo de usuário (Simples ou Avançado) antes de travar.');
 return actorCommand(actor,async()=>{
  const existing=Array.isArray(f.consumed)?f.consumed.filter(c=>c&&c.category!=='none'):[];
  const consumed=existing.length?existing:[snapshotFromFruit(f)];
  await actor.update({'system.fruit.locked':true,'system.fruit.consumed':consumed});
  await synchronizeFruitInside(actor);
  return consumed[0];
 });
}
export async function consumeAdditionalFruit(actor,values){
 assertActor(actor);
 if(!isNightChild(actor.system))throw new Error('Apenas personagens com a variação rara Filho da Noite podem consumir mais de uma Akuma no Mi.');
 const name=String(values?.name??'').trim();
 if(!name)throw new Error('Informe o nome da nova Akuma no Mi.');
 if(!['logia','paramecia','zoan'].includes(values.category))throw new Error('Categoria de Akuma no Mi inválida.');
 if(['logia','paramecia'].includes(values.category)&&!['simple','advanced'].includes(values.mode))throw new Error('Defina o tipo de usuário (Simples ou Avançado) para Logia ou Paramecia.');
 const subtype=values.category==='zoan'?(values.subtype||'common'):'common';
 if(!['common','ancestral','mythical'].includes(subtype))throw new Error('Subtipo de Zoan inválido.');
 const rarity=values.rarity||'';
 if(!['','S','A','B','C'].includes(rarity))throw new Error('Raridade inválida.');
 return actorCommand(actor,async()=>{
  const old=actor.system.fruit;
  const list=consumedFruits(actor.system).map(entry=>({...entry,id:entry.id||makeFruitId()}));
  if(list.some(entry=>entry.name.trim().toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')))throw new Error('Esta Akuma no Mi já foi consumida neste personagem.');
  const entry=snapshotFromFruit({id:makeFruitId(),name,img:values.img||'',category:values.category,subtype,mode:values.category==='zoan'?'':values.mode,rarity,awakened:Boolean(values.awakened),awakeningType:values.awakeningType||'',supremeAttribute:values.supremeAttribute||'',variableEffect:values.variableEffect||'',notes:values.notes||''});
  const nextConsumed=[...list,entry];
  const patch={'system.fruit.consumed':nextConsumed,'system.fruit.locked':true};
  if(!old.category||old.category==='none'){
   Object.assign(patch,{
    'system.fruit.name':entry.name,
    'system.fruit.img':entry.img,
    'system.fruit.category':entry.category,
    'system.fruit.subtype':entry.subtype,
    'system.fruit.mode':entry.mode,
    'system.fruit.rarity':entry.rarity,
    'system.fruit.notes':entry.notes
   });
  }
  await actor.update(patch,{oprpgFruitGMUnlock:true});
  await synchronizeFruitInside(actor);
  return entry;
 });
}
export async function unlockFruitProfile(actor,{mode='unlock',fruitId=''}={}){
 assertActor(actor);
 if(!globalThis.game?.user?.isGM)throw new Error('Apenas o Narrador pode destravar ou redefinir uma Akuma no Mi.');
 return actorCommand(actor,async()=>{
  if(mode==='reset'){
   const awake=fruitEffect(actor,'awake');if(awake)await awake.delete();
   const base=emptyFruitState();
   await actor.update(Object.fromEntries(Object.entries(base).map(([k,v])=>['system.fruit.'+k,v])),{oprpgFruitGMUnlock:true});
   return {mode:'reset'};
  }
  if(mode==='remove-consumed'){
   const list=consumedFruits(actor.system);
   const remaining=list.filter(entry=>entry.id!==fruitId);
   if(remaining.length===list.length)throw new Error('Fruto não encontrado na lista consumida.');
   if(!remaining.length){
    const awake=fruitEffect(actor,'awake');if(awake)await awake.delete();
    const base=emptyFruitState();
    await actor.update(Object.fromEntries(Object.entries(base).map(([k,v])=>['system.fruit.'+k,v])),{oprpgFruitGMUnlock:true});
    return {mode:'reset'};
   }
   const primary=remaining[0];
   const awake=fruitEffect(actor,'awake');if(awake)await awake.delete();
   await actor.update({
    'system.fruit.consumed':remaining,
    'system.fruit.locked':true,
    'system.fruit.name':primary.name,
    'system.fruit.img':primary.img||actor.system.fruit.img||'',
    'system.fruit.category':primary.category,
    'system.fruit.subtype':primary.subtype||'common',
    'system.fruit.mode':primary.mode||'',
    'system.fruit.rarity':primary.rarity||'',
    'system.fruit.notes':primary.notes||'',
    'system.fruit.awakened':Boolean(primary.awakened||remaining.some(r=>r.awakened))
   },{oprpgFruitGMUnlock:true});
   return {mode:'remove-consumed',remaining};
  }
  await actor.update({'system.fruit.locked':false},{oprpgFruitGMUnlock:true});
  return {mode:'unlock'};
 });
}
export async function setFruitImage(actor,imgPath){assertActor(actor);const clean=String(imgPath??'').trim();return actorCommand(actor,()=>actor.update({'system.fruit.img':clean}));}
export async function chooseFruitAspect(actor,id,custom=null){
 assertActor(actor);const f=actor.system.fruit,fruits=consumedFruits(actor.system);
 if(!['custom','extra-mp',...Object.keys(FRUIT_ASPECTS)].includes(id))throw new Error('Aspecto desconhecido.');
 const requestedOrigin=custom?.originFruitId||'';
 const eligible=fruits.filter(fr=>id==='elemental'?fr.category==='logia':id==='vigor'?fr.category==='zoan':id==='alternative'?(fr.category==='paramecia'||(fr.category==='zoan'&&fr.subtype==='mythical')):true);
 if(['elemental','vigor','alternative'].includes(id)&&!eligible.length)throw new Error('Este Aspecto não pertence ao perfil do fruto.');
 const originFruit=requestedOrigin?eligible.find(fr=>fr.id===requestedOrigin):eligible[0];
 const targetScope=originFruit?{category:originFruit.category,...(originFruit.category==='zoan'?{subtype:originFruit.subtype}:{}),originFruitId:originFruit.id,originFruitName:originFruit.name}:scope(actor);
 return actorCommand(actor,async()=>{
  if(id==='custom'){
   if(!custom?.name?.trim()||!custom.description?.trim())throw new Error('Informe nome e regra do Aspecto.');
   const data=fruitItemData('aspect','custom',targetScope);
   data.name=custom.name.trim();data.system.description=custom.description;data.system.origin='homebrew';data.effects=[fruitEffectData('custom',data.name)];
   const previous=actor.items.find(i=>fruitMetadata(i)?.kind==='aspect'&&fruitMetadata(i).id==='custom');
   if(previous)await previous.update({name:data.name,'system.description':data.system.description,'flags.oprpg-native.fruit':data.flags['oprpg-native'].fruit});
   else await actor.createEmbeddedDocuments('Item',[data]);
  }
  await actor.update({'system.fruit.aspect':id});
  await synchronizeFruitInside(actor);
 });
}
export function validateFruitTraits(actor,ids,predator){
 if(ids.some(id=>!ZOAN_TRAITS.some(t=>t.id===id)||ids.filter(v=>v===id).length>(['especialidade-animal','corpo-resistente'].includes(id)?2:1)))throw new Error('Traço desconhecido ou quantidade de repetições inválida.');
 const f=actor.system.fruit,l=fruitAllowances({...actor.system,fruit:{...f,predator}},{active:fruitAwake(actor)}),count=cat=>ids.filter(id=>ZOAN_TRAITS.find(t=>t.id===id).category===cat).length,c=count('common'),s=count('specific'),a=count('ancestral');
 if(l.nightChild){
  if(c>l.common||s>l.specific+l.extraTrait||a>l.ancestral+l.extraTrait||(l.mythic&&Math.max(0,s-l.specific)+Math.max(0,a-l.ancestral)>l.extraTrait))throw new Error('A seleção excede os traços permitidos para Filho da Noite (p. 32: 1 comum, 1 específico e 1 possível ancestral).');
  return;
 }
 const swaps=f.subtype==='ancestral'?Math.max(0,a-1):0;
 if(c>l.common||s+swaps>l.specific+l.extraTrait||a>l.ancestral+(f.subtype==='ancestral'?3:l.extraTrait)||l.mythic&&Math.max(0,s-2)+Math.max(0,a-1)>l.extraTrait)throw new Error('A seleção excede os traços e trocas permitidos para esta Zoan.');
}
export async function chooseFruitTraits(actor,ids,predator,{extraTrait='',choices={}}={}){
 assertActor(actor);
 const zoanFruits=consumedFruits(actor.system).filter(fr=>fr.category==='zoan');
 const hasMythic=zoanFruits.some(fr=>fr.subtype==='mythical');
 const anyAwakened=Boolean(actor.system.fruit.awakened)||zoanFruits.some(fr=>fr.awakened);
 validateFruitTraits({system:{...actor.system,fruit:{...actor.system.fruit,awakened:false}},effects:[]},ids,predator);
 if(extraTrait){
  if(!anyAwakened||actor.system.progression.level<16||!hasMythic||!ZOAN_TRAITS.some(t=>t.id===extraTrait&&['specific','ancestral'].includes(t.category)))throw new Error('Escolha um traço específico ou ancestral permanente do despertar da Mítica.');
  ids=[...ids,extraTrait];
 }
 validateFruitTraits(actor,ids,predator);
 return actorCommand(actor,async()=>{
  await actor.update({'system.fruit.traits':ids,'system.fruit.predator':Boolean(predator),'flags.oprpg-native.fruitAwakenedTrait':extraTrait});
  await synchronizeFruitInside(actor);
  for(const [id,config]of Object.entries(choices)){const item=actor.items.find(i=>fruitMetadata(i)?.kind==='trait'&&fruitMetadata(i).id===id);if(!item)continue;await item.setFlag('oprpg-native','fruitConfig',config);const effect=[...item.effects][0];if(effect&&config.rules)await effect.update({'flags.oprpg-native.classAutomation.rules':config.rules});}
 });
}
export async function learnFruitPoint(actor,id,grade,custom=null,{originFruitId=''}={}){
 assertActor(actor);const l=fruitAllowances(actor.system,{active:fruitAwake(actor)}),slot=l.grades.find(g=>g.grade===grade);if(!slot?.point)throw new Error('Este perfil não concede um Point neste espaço.');
 if(id!=='custom'&&!FRUIT_POINTS.some(p=>p.id===id))throw new Error('Point desconhecido.');
 const zoanFruits=consumedFruits(actor.system).filter(fr=>fr.category==='zoan');
 const origin=originFruitId?zoanFruits.find(fr=>fr.id===originFruitId):zoanFruits[0];
 const night=isNightChild(actor.system);
 return actorCommand(actor,async()=>{
  const occupied=actor.items.filter(i=>{const m=fruitMetadata(i);return ['point','technique'].includes(m?.kind)&&m.grade===grade&&(night||m.category===actor.system.fruit.category);});
  if(occupied.length)throw new Error('Este espaço já possui uma técnica ou Point. Remova ou mova a escolha anterior antes de substituí-la.');
  const targetScope=origin?{category:'zoan',subtype:origin.subtype,fruitName:origin.name,originFruitId:origin.id,originFruitName:origin.name}:{fruitName:actor.system.fruit?.name??'',...scope(actor)};
  const data=fruitItemData('point',id,{grade,...targetScope});
  if(origin?.id)Object.assign(data.flags['oprpg-native'].fruit,{originFruitId:origin.id,originFruitName:origin.name});
  if(custom){if(!custom.name?.trim()||!custom.description?.trim())throw new Error('Informe o nome e os traços do Point.');const max=grade===1?0:grade*2;if(!Number.isInteger(custom.virtualPoints)||custom.virtualPoints<0||custom.virtualPoints>max)throw new Error('O custo dos traços realçados excede o espaço de Point.');data.name=custom.name.trim();data.system.description=custom.description;data.system.origin='homebrew';data.flags['oprpg-native'].fruit.virtualPoints=custom.virtualPoints;data.effects=[fruitEffectData(id,data.name)];}
  const [item]=await actor.createEmbeddedDocuments('Item',[data]);
  if(['arm','kung-fu','tail'].includes(id)){const {ensureUnarmedAttackItem}=await import('./basic-services.mjs');await ensureUnarmedAttackItem(actor);}
  return item;
 });
}
export async function learnFruitManifestation(actor,id,slot,custom=null,{originFruitId=''}={}){
 assertActor(actor);const allowance=fruitAllowances(actor.system,{active:fruitAwake(actor)}).mpSlots.find(s=>s.id===slot);if(!allowance)throw new Error('Este espaço de MP não está disponível.');
 const night=isNightChild(actor.system),fruits=consumedFruits(actor.system);
 const origin=originFruitId?fruits.find(fr=>fr.id===originFruitId):(!custom?fruits.find(fr=>fruitSpecialAllowed(id,fr,allowance)):fruits[0]);
 if(!custom&&(!FRUIT_MANIFESTATIONS.some(m=>m.id===id)||!fruitSpecialAllowed(id,origin??actor.system.fruit,allowance)))throw new Error('Esta MP Especial não é permitida neste espaço ou categoria.');
 return actorCommand(actor,async()=>{
  if(actor.items.some(i=>{const m=fruitMetadata(i);return m?.kind==='manifestation'&&m.slot===slot&&(night||m.category===actor.system.fruit.category);}))throw new Error('Este espaço de MP já está ocupado.');
  const targetScope=origin?{category:origin.category,...(origin.category==='zoan'?{subtype:origin.subtype}:{}),originFruitId:origin.id,originFruitName:origin.name}:scope(actor);
  const data=fruitItemData('manifestation',custom?'custom':id,{slot,createdOnly:allowance.createdOnly,...targetScope});
  if(origin?.id)Object.assign(data.flags['oprpg-native'].fruit,{originFruitId:origin.id,originFruitName:origin.name});
  if(custom){const budget=fruitVirtualBudget(custom.activation)+Math.max(0,custom.reduction??0);if(!custom.name?.trim()||!custom.description?.trim()||!Number.isInteger(custom.virtualPoints)||custom.virtualPoints<0||custom.virtualPoints>Math.min(12,budget))throw new Error('Confira a regra e o orçamento de Pontos Virtuais.');data.name=custom.name.trim();data.system.origin='homebrew';data.system.description=custom.description;data.system.activity.activation=custom.activation;Object.assign(data.flags['oprpg-native'].fruit,{virtualPoints:custom.virtualPoints,reduction:custom.reduction??0});data.effects=[fruitEffectData('custom',data.name)];}
  const [item]=await actor.createEmbeddedDocuments('Item',[data]);
  if(['arm','kung-fu','tail'].includes(id)){const {ensureUnarmedAttackItem}=await import('./basic-services.mjs');await ensureUnarmedAttackItem(actor);}
  return item;
 });
}
const pointActivities={
 arm:{name:'Heavy Gong',grade:1,level:1,pp:2,formula:'2d10',type:'bludgeoning'},
 battle:{name:'Battle Hunger',grade:4,level:9,pp:8,kind:'utility',duration:'Até 1 minuto'},
 brain:{name:'Scope',grade:4,level:9,pp:7,kind:'utility',duration:'Até 1 minuto'},
 claw:{name:'Savage Attack',grade:5,level:12,pp:10,formula:'9d10',type:'slashing'},
 corpse:{name:'Corpse Party',grade:1,level:1,pp:1,formula:'2d10',type:'bludgeoning'},
 guard:{name:'Heavy Guard',grade:2,level:3,pp:4,kind:'utility',activation:'reaction',duration:'Até o início do próximo turno'},
 horn:{name:'Big Horn',grade:4,level:9,pp:8,formula:'7d10',type:'piercing'},
 hungry:{name:'Bite of the Dead',grade:2,level:3,pp:4,formula:'2d10',type:'piercing'},
 jump:{name:'Strong Leg',grade:1,level:1,pp:2,kind:'utility',activation:'bonus',duration:'Até o início do próximo turno'},
 poison:{name:'Poison Sting',grade:3,level:6,pp:6,kind:'attack',duration:'Até 1 minuto'},
 prehistoric:{name:'Tempuraudon',grade:4,level:9,pp:8,formula:'8d10',type:'piercing',range:'Até 27 metros, Linha'},
 scale:{name:'Dragon Armor',grade:4,level:9,pp:8,kind:'utility',activation:'bonus',duration:'Até 1 minuto'},
 tail:{name:'Tail Whip',grade:3,level:6,pp:6,formula:'3d10',type:'bludgeoning'},
 trunk:{name:'Bigan',grade:3,level:6,pp:6,formula:'3d10',type:'bludgeoning'},
 tusk:{name:'Stampede',grade:4,level:9,pp:8,formula:'8d8',type:'piercing',kind:'save',range:'Linha de 9 m × 1,5 m',area:{shape:'line',distance:9,width:1.5}},
 wing:{name:'Razor Wind',grade:2,level:3,pp:4,formula:'4d6',type:'slashing',kind:'save',range:'Cone de 15 metros'}
};
export async function pointTechnique(actor,point,variant='primary'){
 const m=fruitMetadata(point);assertActor(actor);let spec=pointActivities[m?.id];
 if(variant==='defense')spec={name:'Heavy Defense',grade:5,level:12,pp:10,kind:'utility',activation:'reaction',duration:'Até o início do próximo turno'};
 if(variant==='scope-technique')spec={...pointActivities.brain,name:'Scope · técnica única',pp:3,kind:'utility'};
 if(variant==='sweep')spec={name:'Cauda Selvagem',grade:1,level:1,pp:0,formula:actor.system.combat.unarmedDamage,type:'bludgeoning',activation:'bonus',range:'Corpo a corpo · 1,5 metro',common:true,sweep:true};
 if(variant==='projectile')spec={name:'Dragon Lance',grade:1,level:1,pp:0,formula:'1d12',type:'piercing',activation:'bonus',range:'Linha de 15 metros',common:true};
 if(variant==='fall-apart')spec={name:'Fall Apart · Parte Separada',grade:1,level:1,pp:0,formula:'1d8+3',type:'bludgeoning',activation:'bonus',range:'Corpo a corpo · 1,5 metro',common:true,noAttrDamage:true};
 if(variant==='brains-bite')spec={name:'Brains... · Mordida',grade:1,level:1,pp:0,formula:'4d6',type:'piercing',activation:'action',range:'Toque',common:true};
 if(variant==='area')spec={name:'Tempuraudon · Área',grade:4,level:9,pp:8,formula:'8d8',type:'piercing',kind:'save',range:'Linha de 9 m × 1,5 m',area:{shape:'line',distance:9,width:1.5}};
 if(!spec)throw new Error('Este Point usa seus traços passivos ou suas atividades próprias.');
 if(actor.system.progression.level<spec.level)throw new Error('A técnica interna exige nível '+spec.level+'.');
 const origin=m?.originFruitId?findFruitOrigin(actor.system,m.originFruitId):consumedFruits(actor.system).find(fr=>fr.category==='zoan');
 const fruitLabel=m?.originFruitName?.trim()||origin?.name?.trim()||actor.system.fruit?.name?.trim()||'Akuma no Mi (Zoan)';
 const actLabel=({powerful:'Ação Poderosa',bonus:'Ação Bônus',reaction:'Reação',action:'Ação'})[spec.activation??'powerful']??'Ação Poderosa';
 const key=point.id+':'+variant;let item=actor.items.find(i=>fruitMetadata(i)?.pointActivity===key);
 if(!item){
  const description=String(point.system.description??'').replaceAll('Akuma no Mi (Zoan)',fruitLabel);
  const data={name:point.name+' · '+spec.name,type:spec.common?'weapon':'technique',img:point.img,system:{identifier:'fruit-point-'+m.id+'-'+variant,origin:'official',rulesReviewed:true,grade:spec.grade,description,source:point.system.source,tags:['fruit-technique',...(spec.common?['weaponCategory:unarmed']:[])],...(spec.common?{weapon:{properties:['sweep','fall-apart','brains-bite'].includes(variant)?[]:['À distância'],normalRange:['sweep','fall-apart','brains-bite'].includes(variant)?0:15,maximumRange:['sweep','fall-apart','brains-bite'].includes(variant)?0:15}}:{}),activity:{costFamily:'fruit',activation:spec.activation??'powerful',attribute:'strength',proficient:true,powerCost:spec.pp,damageFormula:spec.formula??'',range:spec.range??(spec.kind==='utility'?'Pessoal':'Toque'),duration:spec.duration??'Instantâneo',requirements:`${fruitLabel}, ${actLabel}`,...(spec.area?{area:spec.area}:{})},resolution:{kind:spec.kind??'attack',addAttributeToAttack:true,damageType:spec.type??'bludgeoning',saveAttribute:'dexterity',onSave:'half',addAttributeToDamage:Boolean(spec.common&&!spec.sweep&&!spec.noAttrDamage)}},flags:{'oprpg-native':{fruit:{kind:'point-activity',id:m.id,pointActivity:key,sourcePoint:point.id,variant,...(m?.originFruitId?{originFruitId:m.originFruitId,originFruitName:fruitLabel}:{})}}}};
  [item]=await actor.createEmbeddedDocuments('Item',[data]);
 }
 return item;
}
export async function fruitAreaTechnique(actor,awakening,kind,config){
 assertActor(actor);if(!['offensive','varied'].includes(kind)||!['strength','dexterity','constitution','wisdom','will','presence'].includes(config.saveAttribute)||kind==='offensive'&&!Object.hasOwn(DAMAGE_TYPES,config.damageType)||kind==='varied'&&!config.condition)throw new Error('Configure o atributo e o efeito conforme a escolha do Narrador.');
 let item=actor.items.find(i=>fruitMetadata(i)?.kind==='area-activity'&&fruitMetadata(i).id===kind&&fruitMetadata(i).category===actor.system.fruit.category);
 if(!item){const [created]=await actor.createEmbeddedDocuments('Item',[{name:kind==='offensive'?'Transformação Ofensiva':'Transformação Variada',type:'feature',img:awakening.img,system:{identifier:'fruit-area-'+kind,origin:'official',rulesReviewed:true,description:awakening.system.description,source:'Livro do Jogador 2.1 · p.216',activity:{activation:'other',attribute:config.attribute,powerCost:0,damageFormula:kind==='offensive'?fruitParameter(actor,'awakening','areaDamage','5d8'):'',range:'Esfera de 9 metros',area:{shape:'circle',distance:9}},resolution:{kind:'save',saveAttribute:config.saveAttribute,damageType:config.damageType??'bludgeoning',onSave:'none',countsAsTechnique:false}},flags:{'oprpg-native':{fruit:{kind:'area-activity',id:kind,category:actor.system.fruit.category,condition:config.condition}}}}]);item=created;}
 return item;
}
export async function setFruitForm(actor,form,point=null){assertActor(actor);if(!hasZoanFruit(actor.system)||!['normal','animal','hybrid'].includes(form))throw new Error('Forma Zoan inválida.');if(point&&!fruitItem(actor,point,'point'))throw new Error('Escolha um Point aprendido e ativo.');return actorCommand(actor,async()=>{if(form===actor.system.fruit.form&&(!point||point===actor.system.fruit.point))return;const state=fruitState(actor),context=combatContext(game.combat,actor),epoch=context?.globalEpoch??'time:'+Math.floor(game.time.worldTime/6),activation=state.formEpoch===epoch?'bonus':'other',plan=activationPlan(actor.system.combat.state,{context,category:'feature',activation});state.formEpoch=epoch;await actor.update({'system.fruit.form':form,...(point?{'system.fruit.point':point}:{}),'system.combat.state':plan.state,'flags.oprpg-native.fruitState':state});});}
export async function toggleFruitAwakening(actor){assertActor(actor);return actorCommand(actor,async()=>{
 const current=fruitEffect(actor,'awake');if(current){await current.delete();await actor.update({'system.vitality.value':Math.min(actor.system.vitality.value,actor.system.vitality.max),'system.power.value':Math.min(actor.system.power.value,actor.system.power.max)});return;}
 const f=actor.system.fruit,fruits=consumedFruits(actor.system),anyAwakened=Boolean(f.awakened)||fruits.some(fr=>fr.awakened),hasNonZoan=fruits.some(fr=>fr.category!=='zoan'),hasZoan=hasZoanFruit(actor.system);
 if(!anyAwakened||actor.system.progression.level<16)throw new Error('Registre o despertar adquirido; o estágio é disponível a partir do nível 16.');
 await synchronizeFruitInside(actor);const item=fruitItem(actor,'awakening');if(!item)throw new Error('Ative os efeitos da característica de despertar.');
 if(hasNonZoan&&!hasZoan&&!f.awakeningType)throw new Error('Configure o tipo de despertar do fruto.');
 if(hasNonZoan&&f.awakeningType==='holist'&&!['strength','dexterity','constitution','wisdom','will','presence'].includes(f.supremeAttribute))throw new Error('Escolha o atributo fixo de Controle Supremo.');
 const maintenance=fruitParameter(actor,'awakening','maintenance',1)+(fruitState(actor).monstrousSuccesses??0);if(actor.system.power.value<maintenance)throw new Error('PP insuficientes para a manutenção mínima do estágio.');
 const state=fruitState(actor);state.awakeStarted=game.time.worldTime;state.nextMaintenance=game.time.worldTime+12;state.paidActivationEpoch=game.combat?.started?game.combat.id+':'+game.combat.round+':'+game.combat.turn:null;
 await actor.update({'system.power.value':actor.system.power.value-maintenance,'flags.oprpg-native.fruitState':state,...(hasZoan?{'system.fruit.form':'hybrid'}:{})});
 const changes=f.awakeningType==='holist'?[{key:'system.attributes.'+f.supremeAttribute+'.base',type:'override',value:30,phase:'initial',priority:null}]:[];
 await actor.createEmbeddedDocuments('ActiveEffect',[fruitRuntimeEffect(item,'awake',{changes})]);
});}
export async function useFruitPower(actor,item,action){assertActor(actor);if(item?.actor!==actor)throw new Error('Habilidade fora da ficha.');return actorCommand(actor,async()=>{
 const m=fruitMetadata(item),id=m?.id,state=fruitState(actor),fruits=consumedFruits(actor.system),hasZoan=hasZoanFruit(actor.system),hasMythic=fruits.some(fr=>fr.category==='zoan'&&fr.subtype==='mythical'),hasNonZoanSimple=fruits.some(fr=>fr.category!=='zoan'&&fr.mode==='simple'),commonBoundary=()=>({boundary:timedBoundary(game.combat,actor,{point:'start'}),seconds:game.combat?.started?null:6});let resources=null,text='',roll=null;
 const addEffect=async(kind,extra={})=>{const old=fruitEffect(actor,kind);if(old)await old.delete();await actor.createEmbeddedDocuments('ActiveEffect',[fruitRuntimeEffect(item,kind,extra)]);};
 if(m.kind==='aspect'){
  if(id==='vigor'){resources=spend(actor,'Vigor Animalesco',1);if(action==='exhaustion'){await actor.update({'system.exhaustion':Math.max(0,actor.system.exhaustion-1)});text='Removeu um nível de exaustão.';}else{const amount=fruitParameter(actor,'vigor','healing',20+actor.system.progression.level);await healInside(actor,amount);text='Recuperou até '+amount+' PV.';}}
  if(id==='alternative'){resources=spend(actor,'Uso Alternativo',1);await addEffect('free-technique');text='Próxima técnica instantânea de Akuma no Mi sem PP.';}
  if(id==='elemental'){if(actor.system.progression.level<6){resources=spend(actor,'Intangibilidade',actor.system.progression.level,'shortOrLong');await addEffect('intangible',commonBoundary());text='Intangibilidade até o início do próximo turno.';}else text='Intangibilidade permanente; exceções: Haki, Kairoseki e inimigo natural.';}
 }
 if(m.kind==='profile'&&id==='simple'){resources=spend(actor,'Técnica Preparada',actor.system.proficiency.bonus,'shortOrLong');await addEffect('prepared-technique');text='Próxima técnica de 1º grau de Akuma no Mi sem PP.';}
 if(m.kind==='point'&&id==='kung-fu'){resources=spend(actor,'Estilo da Cobra',fruitParameter(actor,id,'uses',3));text='Ação adicional para um ataque desarmado, Disparada ou Esquivar.';}
 if(m.kind==='point'&&id==='battle'&&action==='warcry'){resources=spend(actor,'Warcry',fruitParameter(actor,id,'uses',5),'shortOrLong');text='Grito de guerra (ação bônus): aliados até 9 m ganham vantagem nos ataques comuns até o fim do próximo turno.';}
 if(m.kind==='point'&&id==='hungry'&&action==='brains'){await addEffect('brains',{seconds:60});text='Brains... ativo por 1 minuto: ataques comuns substituídos por mordida (4d6 + FOR Perfurante).';}
 if(m.kind==='point'&&id==='walking-dead'&&action==='night-stalker'){const selected=[...(game.user.targets??[])];if(selected.length===1)await addEffect('next-advantage',{targetUUID:selected[0].actor?.uuid});text='Night Stalker: teleporte até 1,5 m de criatura visível e vantagem no próximo ataque comum.';}
 if(m.kind==='point'&&id==='immortal'&&action==='eternity-survive'){await actor.update({'system.vitality.value':1,'system.vitalityState.dead':false});text='Eternity (reação): retornou a 1 PV ao final do turno do inimigo.';}
 if(m.kind==='point'&&id==='immortal'&&action==='eternity-revive'){await healInside(actor,Math.floor(actor.system.vitality.max/2));await actor.update({'system.exhaustion':Math.min(6,(actor.system.exhaustion??0)+1)});text='Eternity: após 30 min com 0 PV, retornou com metade dos PV máximos e +1 nível de exaustão.';}
 if(m.kind==='point'&&id==='trunk'&&action==='trunk-boost'){await addEffect('extra-dice',{dice:fruitParameter(actor,id,'dice',2)});text='Arma de Tromba: próxima técnica com a tromba recebe +2 dados de dano.';}
 if(m.kind==='manifestation'){
  if(id==='orbes'){
   const max=fruitParameter(actor,id,'maximum',Math.max(0,actor.system.attributes.dexterity.modifier));state.orbs??=0;
   if(action==='create'){if(state.orbs>=max)throw new Error('Limite de orbes atingido.');state.orbs++;text='Orbe criado.';}
   else if(action==='dismiss'){if(state.orbs<1)throw new Error('Nenhum orbe disponível.');state.orbs--;text='Orbe desfeito.';}
   else{if(state.orbs<1)throw new Error('Nenhum orbe disponível.');if(action!=='spatial')state.orbs--;if(action==='defensive'){roll=await new Roll(fruitParameter(actor,id,'reduction','2d8')).evaluate();await addEffect('reduction',{amount:roll.total,once:true});text='Redução do próximo dano: '+roll.total+'.';}if(action==='offensive'){await addEffect('extra-dice',{dice:fruitParameter(actor,id,'dice',1)});text='Próxima técnica de Akuma no Mi recebe +1 dado.';}if(action==='strategic'){const selected=[...(game.user.targets??[])];if(selected.length!==1)throw new Error('Marque uma criatura para a Forma Estratégica.');await addEffect('next-advantage',{targetUUID:selected[0].actor?.uuid});text='Vantagem no próximo ataque comum contra o alvo marcado.';}if(action==='spatial')text='Mova o orbe por até 9 m, mantendo-o a até 15 m. O posicionamento fica com a mesa.';}
  }
  if(id==='potencializador'){
   const context=combatContext(game.combat,actor),round=context?context.encounter+':'+context.round:null;if(round&&(state.offensiveRound===round||actor.getFlag('oprpg-native','racialBoostRound')===round))throw new Error('Potencializador Ofensivo já foi usado nesta rodada.');
   if(action==='free')resources=spend(actor,'Potencializador Ofensivo · alternativa',fruitParameter(actor,id,'uses',5));
   const type=item.getFlag('oprpg-native','fruitConfig')?.damageType;if(!Object.hasOwn(DAMAGE_TYPES,type))throw new Error('Configure o tipo de dano da manifestação uma vez.');
   await addEffect('extra-damage',{formula:fruitParameter(actor,id,'damage','1d10'),type});state.offensiveRound=round;if(round)await actor.setFlag('oprpg-native','racialBoostRound',round);text='Dano adicional preparado para o próximo ataque.';
  }
  if(id==='refinada'){const targets=action==='targets'?[...(game.user.targets??[])].map(t=>t.actor?.uuid).filter(Boolean):[];if(action==='targets'&&!targets.length)throw new Error('Marque as criaturas escolhidas antes de preparar a manifestação.');await addEffect('refined',{mode:action,targets});text='Habilidade Refinada preparada para a próxima técnica da fruta.';}
  if(id==='elemental'){const config=item.getFlag('oprpg-native','fruitConfig')??{},targets=action==='condition'?[...(game.user.targets??[])].map(t=>t.actor?.uuid).filter(Boolean):[];if(action==='condition'&&(!config.condition||!Number.isFinite(config.conditionCost)||config.conditionCost>2||!targets.length||targets.length>3))throw new Error('Configure uma condição de até 2 PP e marque de 1 a 3 criaturas pela mira.');await addEffect('elemental',{mode:action,...(action==='condition'?{condition:config.condition,targets}:{})});text='Potencialização Elemental preparada para a próxima técnica da fruta.';}
 }
 if(m.kind==='awakening'){
  if(!fruitAwake(actor))throw new Error('Ative o Estágio Desperto para receber este benefício.');
  if(['explosion','forced'].includes(action)){if(action==='explosion'&&hasMythic&&fruits.length===1)throw new Error('A Zoan Mítica não recebe Explosão de Poder na p.226.');if(action==='forced'&&!hasNonZoanSimple)throw new Error('Recuperação Forçada pertence ao usuário Simples.');const key=action==='forced'?'Recuperação Forçada':'Explosão de Poder';resources=spend(actor,key,1);await actor.update({'system.power.value':Math.min(actor.system.power.max,actor.system.power.value+fruitParameter(actor,id,'recovery',10))});text=key+' recuperou até 10 PP.';}
  if(action==='impetus'){resources=spend(actor,'Ímpeto Desperto',fruitParameter(actor,id,'impetus',3));text='Ataque comum adicional contra o alvo da técnica, como parte da mesma ação poderosa.';}
  if(action==='monstrous'){
   if(!hasZoan||actor.system.vitality.value!==0||actor.system.vitalityState.dead)throw new Error('Recuperação Monstruosa só se aplica à Zoan desperta, com 0 PV e sem morrer.');
   const dc=fruitParameter(actor,id,'regenerationDC',10)+(state.monstrousSuccesses??0);roll=await new Roll('1d20').evaluate();const success=roll.total>=dc;if(success){await healInside(actor,Math.floor(actor.system.vitality.max/2));state.monstrousSuccesses=(state.monstrousSuccesses??0)+1;}text=`Recuperação Monstruosa: ${roll.total} / mínimo ${dc} · ${success?'recuperou metade dos PV máximos; dificuldade e manutenção aumentadas em 1':'sem recuperação'}.`;
  }
  if(action==='area-spatial'||action==='area-defense'){
   if(!fruitAwakeningBenefit(actor,'area'))throw new Error('Área Afetada não está no efeito atual do despertar.');
   const targets=action==='area-defense'?[...new Map([...(game.user.targets??[])].filter(t=>t.actor).map(t=>[t.actor.uuid,t.actor])).values()]:[];if(action==='area-defense'&&(!targets.length||targets.some(t=>!t.isOwner)))throw new Error('Marque criaturas que você possa editar; o mestre pode aplicar nos demais alvos.');
   resources=spend(actor,'Área Afetada',fruitParameter(actor,'awakening','areaUses',actor.system.proficiency.bonus));
   for(const target of targets)await target.createEmbeddedDocuments('ActiveEffect',[fruitRuntimeEffect(item,'area-defense',{sourceUUID:actor.uuid,boundary:timedBoundary(game.combat,target,{point:'end',next:false}),seconds:game.combat?.started?null:6,changes:[{key:'system.defense.rating',type:'add',value:fruitParameter(actor,'awakening','areaDefense',3),phase:'initial',priority:null}]})]);
   text=action==='area-spatial'?'Execução Espacial: escolha o ponto de origem da próxima técnica dentro da Área Afetada de 9 m.':'Transformação Defensiva: +3 CR até o final do turno de cada criatura escolhida.';
  }
 }
 if(!text)text='Consulte a regra completa e aplique as escolhas contextuais na atividade ou nos efeitos.';
 await actor.update({'flags.oprpg-native.fruitState':state,...(resources?{'system.resources':resources}:{})});
 await postNauticalNotice(actor,{title:item.name,text,detailsHTML:await enrichedItemDescription(item,{secrets:false}),roll,category:'feature'});return {text};
});}
export async function useFruitPredator(actor,damage){assertActor(actor);if(!Number.isInteger(damage)||damage<1)throw new Error('Informe o dano causado como número inteiro positivo.');return actorCommand(actor,async()=>{
 if(!hasZoanFruit(actor.system)||!actor.system.fruit.predator||!['hybrid','animal'].includes(actor.system.fruit.form))throw new Error('Predador precisa estar selecionado na Zoan e em uma forma animal ou híbrida.');
 const state=fruitState(actor),epoch=game.combat?.started?game.combat.id+':'+game.combat.round+':'+game.combat.turn:'time:'+Math.floor(game.time.worldTime/6);if(state.predatorEpoch===epoch)throw new Error('Predador já foi usado neste turno.');
 const hp=Math.min(damage,Math.max(0,3*actor.system.progression.level-(state.predatorHP??0)),Math.max(0,actor.system.vitality.max-actor.system.vitality.value)),pp=Math.min(1,Math.max(0,Math.floor(actor.system.progression.level/2)-(state.predatorPP??0)),Math.max(0,actor.system.power.max-actor.system.power.value));
 await healInside(actor,hp);state.predatorHP=(state.predatorHP??0)+hp;state.predatorPP=(state.predatorPP??0)+pp;state.predatorEpoch=epoch;await actor.update({'system.power.value':actor.system.power.value+pp,'flags.oprpg-native.fruitState':state});return {hp,pp};
});}
