import {ZOAN_TRAITS} from '../zoan-traits.mjs';
import {fruitAllowances,fruitMetadata,fruitAwake,fruitItem,fruitState,fruitParameter,fruitItemEnabled,fruitLocked,isNightChild,consumedFruits} from '../fruit-rules.mjs';
import {setFruitForm,configureFruitProfile,useFruitPredator,setFruitImage} from '../fruit-services.mjs';
import {fruitConfiguration,fruitLockDialog,fruitConsumeAdditionalDialog,fruitGMUnlockDialog,fruitAspectPicker,fruitTraitsPicker,fruitPointPicker,fruitManifestationPicker,fruitPowerMenu} from '../fruit-ui.mjs';
import {enrichedItemDescription} from '../item-description.mjs';
import {issueSheetDialogSession} from '../chat-auth.mjs';

const catLabels={logia:'Logia',paramecia:'Paramecia',zoan:'Zoan',none:'Sem categoria'};
const subtypeLabels={common:'Comum',ancestral:'Ancestral',mythical:'Mítica'};
const modeLabels={simple:'Simples',advanced:'Avançado'};

export async function fruitSheetContext(actor,cards,sheet={}){
 const fruit=actor.system.fruit,items=[...actor.items];
 const locked=fruitLocked(actor.system),nightChild=isNightChild(actor.system),consumed=consumedFruits(actor.system);
 const belongs=item=>item.type==='fruit'||item.system.activity?.costFamily==='fruit';
 const ids=new Set(items.filter(belongs).map(item=>item.id)),owned=[...new Map(cards.filter(card=>ids.has(card.id)).map(card=>[card.id,card])).values()];
 const allowance=fruitAllowances(actor.system,{active:fruitAwake(actor)});
 const originLabelOf=item=>{const m=fruitMetadata(item);if(!m)return '';if(m.originFruitName)return m.originFruitName;if(m.originFruitId){const found=consumed.find(fr=>fr.id===m.originFruitId);if(found)return found.name||catLabels[found.category]||'';}return '';};
 const cardOf=item=>({...owned.find(c=>c.id===item.id)??{id:item.id,name:item.name,img:item.img},point:fruitMetadata(item)?.kind==='point',pointActive:fruitMetadata(item)?.id===fruit.point&&fruit.form==='hybrid',cost:item.system.activity?.powerCost??0,originFruitName:originLabelOf(item)});
 const points=items.filter(i=>fruitMetadata(i)?.kind==='point');
 const grades=allowance.grades.map(slot=>{
  const point=points.find(i=>{const m=fruitMetadata(i);return m.grade===slot.grade&&(nightChild||m.category===fruit.category);});
  const entries=point?[point]:items.filter(i=>{const m=fruitMetadata(i);return m?.kind==='technique'&&m.grade===slot.grade;});
  return {...slot,cards:entries,pointOnly:slot.point&&!slot.technique};
 });
 const manifestations=allowance.mpSlots.map(slot=>({...slot,item:items.find(i=>{const m=fruitMetadata(i);return m?.kind==='manifestation'&&m.slot===slot.id&&(nightChild||m.category===fruit.category);})}));
 const legacy=items.filter(i=>belongs(i)&&['technique','feature'].includes(i.type)&&!fruitMetadata(i));
 const selected=items.find(i=>i.id===sheet._fruitSelected&&belongs(i))??manifestations.find(s=>s.item)?.item??points[0]??items.find(i=>fruitMetadata(i)?.kind==='aspect'&&fruitMetadata(i).id===fruit.aspect)??legacy[0];if(selected)sheet._fruitSelected=selected.id;
 const markSelected=row=>({...row,isSelected:Boolean(selected&&row.id===selected.id)});
 const gradeSlots=grades.map(slot=>({...slot,cards:slot.cards.map(entry=>markSelected(cardOf(entry)))}));
 const manifestationSlots=manifestations.map(slot=>({...slot,card:slot.item?markSelected(cardOf(slot.item)):null}));
 const profile=[...new Map(items.filter(i=>fruitItemEnabled(i)&&(fruitMetadata(i)?.kind==='profile'&&((nightChild&&consumed.some(fr=>fr.category!=='zoan'&&fr.mode===fruitMetadata(i).id))||(!nightChild&&fruit.category!=='zoan'&&fruitMetadata(i).id===fruit.mode))||fruitMetadata(i)?.kind==='awakening'&&(fruit.awakened||consumed.some(fr=>fr.awakened))||fruitMetadata(i)?.kind==='aspect'&&fruitMetadata(i).id===fruit.aspect)).map(i=>[fruitMetadata(i).kind+':'+fruitMetadata(i).id,i])).values()];
 const defaultImg='icons/consumables/fruit/berry-leaf-purple-teal.webp';
 const itemImg=items.find(item=>item.type==='fruit'&&item.img&&!item.img.endsWith('.svg'))?.img||'';
 const categoryLabel=catLabels[fruit.category]??'Sem categoria';
 const consumedSummary=consumed.map(fr=>({
  id:fr.id,
  name:fr.name||catLabels[fr.category]||'Akuma no Mi',
  categoryLabel:catLabels[fr.category]||fr.category,
  detail:fr.category==='zoan'?subtypeLabels[fr.subtype]||fr.subtype:modeLabels[fr.mode]||'Definir perfil',
  rarity:fr.rarity||''
 }));
 return {
  name:fruit.name||'Sua Akuma no Mi',
  configured:consumed.length>0,
  locked,
  nightChild,
  categoryLocked:locked,
  showLockButton:!locked,
  canConsumeExtra:nightChild&&locked,
  canGMUnlock:Boolean(globalThis.game?.user?.isGM&&(locked||consumed.length>0)),
  consumedFruits:consumedSummary,
  categoryLabel,
  rarity:fruit.rarity||'',
  awakened:Boolean(fruit.awakened||consumed.some(fr=>fr.awakened)),
  notes:fruit.notes||'',
  hasCustomImage:Boolean(fruit.img),
  image:fruit.img||itemImg||defaultImg,
  categories:[['logia','Logia'],['paramecia','Paramecia'],['zoan','Zoan']].map(([id,label])=>({id,label,active:fruit.category===id})),
  zoan:allowance.zoan,
  predator:fruit.predator,
  subtype:subtypeLabels[fruit.subtype],
  mode:modeLabels[fruit.mode]??'Definir perfil',
  awake:allowance.active,
  forms:[['normal','Original'],['hybrid','Híbrida / Point'],['animal','Animal']].map(([id,label])=>({id,label,active:fruit.form===id})),
  traits:(fruit.traits??[]).map(id=>ZOAN_TRAITS.find(t=>t.id===id)).filter(Boolean),
  traitGroups:['common','specific','ancestral'].filter(c=>c!=='ancestral'||allowance.ancestral).map(category=>({label:{common:'Comuns',specific:'Específicos',ancestral:'Ancestrais'}[category],traits:(fruit.traits??[]).map(id=>ZOAN_TRAITS.find(t=>t.id===id)).filter(t=>t?.category===category)})),
  points:points.length,
  features:owned.filter(c=>['fruit','feature','personalization'].includes(c.type)),
  profile:profile.map(cardOf),
  manifestations:manifestationSlots,
  manifestCount:manifestationSlots.filter(s=>s.item).length,
  manifestMax:manifestationSlots.length,
  orbs:fruitItem(actor,'orbes','manifestation')?`${fruitState(actor).orbs??0}/${fruitParameter(actor,'orbes','maximum',0)} orbes`:null,
  auxiliary:owned.filter(c=>c.type==='auxiliary'&&!fruitMetadata(items.find(i=>i.id===c.id))?.pointActivity).map(c=>{const raw=items.find(i=>i.id===c.id);return markSelected({...c,cost:raw.system.activity.powerCost,originFruitName:originLabelOf(raw)});}),
  auxiliaryMax:allowance.auxiliary.length,
  elementalAuxiliary:allowance.elementalAuxiliary,
  grades:gradeSlots,
  legacy:legacy.map(item=>markSelected(cardOf(item))),
  selectedId:selected?.id??'',
  selected:selected?{id:selected.id,name:selected.name,source:selected.system.source,description:await enrichedItemDescription(selected),native:Boolean(fruitMetadata(selected)),originFruitName:originLabelOf(selected)}:null
 };
}
export async function setFruitChoice(actor,{category,form}){
 if(!actor.isOwner||actor.type==='ship')throw new Error('Selecione uma ficha sob seu controle.');
 if(category){
  if(fruitLocked(actor.system))throw new Error('Esta Akuma no Mi já foi consumida permanentemente e não pode ser alterada ou trocada.');
  if(!['logia','paramecia','zoan'].includes(category))throw new Error('Categoria de fruto inválida.');
  return configureFruitProfile(actor,{...actor.toObject().system.fruit,category});
 }
 return setFruitForm(actor,form);
}
export async function createFruitContent(actor,{type,grade,slot=''}){
 if(!actor.isOwner||actor.type==='ship'||!['feature','auxiliary','technique'].includes(type))throw new Error('Conteúdo de fruto indisponível.');
 if(type==='feature')return fruitManifestationPicker(actor,slot);
 if(type==='auxiliary'&&slot==='elemental'){const previous=actor.items.find(i=>fruitMetadata(i)?.innateAuxiliary&&(isNightChild(actor.system)||fruitMetadata(i).category===actor.system.fruit.category));if(previous)return previous.sheet.render({force:true});}
 const level=Number(grade??1);if(type==='technique'&&(!Number.isInteger(level)||level<1||level>7))throw new Error('Grau inválido.');
 const fruits=consumedFruits(actor.system),night=isNightChild(actor.system);
 const eligible=type==='technique'&&night?fruits.filter(fr=>fr.category!=='zoan'||fr.subtype==='mythical'):fruits;
 let origin=eligible[0]??fruits[0]??null;
 if(night&&eligible.length>1){
  const {navigationDialog}=await import('../dialog-ui.mjs');
  const pickedId=await navigationDialog('Akuma no Mi de origem',eligible.map(fr=>({id:fr.id,name:`${fr.name||catLabels[fr.category]} (${catLabels[fr.category]})`})));
  if(!pickedId)return null;
  origin=eligible.find(fr=>fr.id===pickedId)??origin;
 }
 const originCategory=origin?.category??actor.system.fruit.category;
 const originMeta=origin?.id?{originFruitId:origin.id,originFruitName:origin.name||catLabels[originCategory]||''}:{};
 const [item]=await actor.createEmbeddedDocuments('Item',[{name:type==='auxiliary'?slot==='elemental'?'Corpo Elemental · Power Up':'Nova técnica auxiliar':`Nova técnica de ${level}º grau`,type,system:{...(type==='technique'?{grade:level}:{}),...(slot==='elemental'?{description:'<p>Auxiliar adicional de Corpo Elemental: composta exclusivamente por características de Power Up. Pode ser modificada ao ganhar um nível de personagem. Livro do Jogador 2.1, p.211.</p>',tags:['power-up']}:{ }),activity:{costFamily:'fruit',activation:type==='auxiliary'?'bonus':'powerful',...(origin?.name?{requirements:origin.name}:{})}},flags:{'oprpg-native':{fruit:{kind:type==='technique'?'technique':'auxiliary',innateAuxiliary:slot==='elemental',grade:level,category:originCategory,...originMeta}}}}]);
 return item.sheet.render({force:true});
}
export async function addFruitSlot(actor,grade){const slot=fruitAllowances(actor.system,{active:fruitAwake(actor)}).grades.find(g=>g.grade===grade);if(!slot)throw new Error('Espaço indisponível pelo perfil e nível.');if(!slot.technique)return fruitPointPicker(actor,grade);if(!slot.point)return createFruitContent(actor,{type:'technique',grade});const {navigationDialog}=await import('../dialog-ui.mjs'),choice=await navigationDialog('Técnica ou Point',[{id:'technique',name:'Criar técnica deste grau'},{id:'point',name:'Escolher Point no lugar da técnica'}]);if(choice==='point')return fruitPointPicker(actor,grade);if(choice==='technique')return createFruitContent(actor,{type:'technique',grade});}
const guard=fn=>async function(_e,target){try{return await fn.call(this,target);}catch(error){ui.notifications.error(error.message);}};
export const FRUIT_SHEET_ACTIONS={
 editFruitImage:guard(function(){if(!this.actor?.isOwner||this.actor.type==='ship')throw new Error('Selecione uma ficha sob seu controle.');const current=this.actor.system.fruit.img||this.actor.items.find(item=>item.type==='fruit'&&item.img&&!item.img.endsWith('.svg'))?.img||'icons/consumables/fruit/berry-leaf-purple-teal.webp';return new foundry.applications.apps.FilePicker.implementation({type:'image',current,callback:async path=>setFruitImage(this.actor,path)}).render({force:true});}),
 useFruitPredator:guard(async function(){const {nativePrompt}=await import('../dialog-ui.mjs');const amount=await nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Predador · p.218'},content:'<label>Dano que você causou<input name="amount" type="number" min="1" required></label><p>Recupera até esse dano em PV e 1 PP. Limites por descanso longo: 3 × nível em PV e metade do nível em PP.</p>',ok:{label:'Recuperar',callback:(_e,_b,app)=>Number(app.element.querySelector('[name="amount"]').value)}});if(amount)return useFruitPredator(this.actor,amount);}),
 configureFruit:guard(function(){return fruitConfiguration(this.actor);}),
 lockFruit:guard(function(){return fruitLockDialog(this.actor);}),
 consumeExtraFruit:guard(function(){return fruitConsumeAdditionalDialog(this.actor);}),
 unlockFruit:guard(function(){return fruitGMUnlockDialog(this.actor);}),
 chooseFruitAspect:guard(function(){return fruitAspectPicker(this.actor);}),
 chooseFruitTraits:guard(function(){return fruitTraitsPicker(this.actor);}),
 addFruitSlot:guard(function(t){return addFruitSlot(this.actor,Number(t.dataset.grade));}),
 addFruitManifestation:guard(function(t){return fruitManifestationPicker(this.actor,t.dataset.slot);}),
 useFruitPower:guard(function(t){const item=this.actor.items.get(t.dataset.itemId);if(!item)throw new Error('Habilidade removida.');return fruitPowerMenu(this.actor,item,{sheetSession:issueSheetDialogSession()});}),
 inspectFruit:guard(function(t){this._fruitSelected=t.dataset.itemId;return this.render({force:true});}),
 readFruitTrait:guard(async function(t){const trait=ZOAN_TRAITS.find(x=>x.id===t.dataset.trait);if(!trait)return;const {nativePrompt}=await import('../dialog-ui.mjs');return nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:trait.name},content:'<p>'+trait.description+'</p>',ok:{label:'Fechar',callback:()=>null}});})
};
export function bindFruitList(sheet){const root=sheet.element.querySelector('.op-fruit-register');if(!root)return;sheet._fruitAbort?.abort();sheet._fruitAbort=new AbortController();const input=root.querySelector('[data-fruit-search]');if(input){input.value=sheet._fruitSearch??'';const apply=()=>{sheet._fruitSearch=input.value;for(const row of root.querySelectorAll('[data-fruit-name]'))row.hidden=!row.dataset.fruitName.toLocaleLowerCase('pt-BR').includes(input.value.toLocaleLowerCase('pt-BR'));};input.addEventListener('input',apply,{signal:sheet._fruitAbort.signal});apply();}}
