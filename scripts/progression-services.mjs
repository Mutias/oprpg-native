import {SPECIES_RARE_TEXT} from './species-book-text.mjs';
import {ZOAN_TRAITS,PREDATOR_TRAIT} from './zoan-traits.mjs';
import {awakeningBaseTarget,additionalAmbition,synchronizeAwakeningAmbition,synchronizeRoyalAmbition} from './haki.mjs';
import {applySpecialTraining,syncKujaTraining} from './training-specials.mjs';
import {professionPlan} from './profession.mjs';
import {professionGrantedData,professionInitialSupplies} from './profession-services.mjs';
import {actorCommand} from './services.mjs';
import {levelPlan,validateChoices,trainingQuote,checkRequirements,identifier,advancementMode,advancementModes,dependentChoices} from './advancement.mjs';
import {attributeModifier} from './rules.mjs';
import {CATALOG} from './catalog.mjs';
import {contentLibrary} from './content-library.mjs';
import {approvedTableContent} from './content-policy.mjs';
import {speciesSteps,speciesSelection,speciesBaseStats,RACIAL_BENEFITS,SPECIES_RARES,HUMAN_FLAWS,hasCulturalTraining,racialRule} from './species-rules.mjs';
export {CATALOG};
const clone=value=>JSON.parse(JSON.stringify(value));
export function catalogDocument(id) {
 const entry=CATALOG.find(item=>item.id===id);if(!entry)throw new Error('Conteúdo não encontrado.');
 return {...clone(entry),uuid:`catalog:${entry.id}`};
}
export async function resolveContent(uuid) {
 if(uuid.startsWith('catalog:'))return catalogDocument(uuid.slice(8));
 const doc=await fromUuid(uuid);
 if(!doc||doc.documentName!=='Item'||!doc.testUserPermission(game.user,'OBSERVER'))throw new Error('Conteúdo indisponível ou sem permissão.');
 if(['species','style'].includes(doc.type)){if(approvedTableContent(doc))return doc;const official=CATALOG.find(entry=>entry.type===doc.type&&entry.system.identifier===doc.system.identifier);if(!official)throw new Error('O Narrador precisa aprovar este conteúdo da mesa.');return catalogDocument(official.id);}
 return doc;
}
function receipts(actor){return clone(actor.system.progression.receipts??[]);}
function assertCharacter(actor){if(actor.type!=='character')throw new Error('Progressão de estilo disponível para personagens.');}
async function grantDocuments(actor,benefits,receipt) {
 const data=[];
 for(const benefit of benefits) {
  if(benefit.kind==='item') {
   const item=await resolveContent(benefit.key);const source=item.toObject?item.toObject():clone(item);
   delete source._id;delete source.id;delete source.uuid;delete source.folder;delete source.ownership;delete source._stats;
   if(source.type==='training'&&receipt.startsWith('level-')&&(benefits.some(b=>b.key==='catalog:feature-doutrinamento-guerrilheiro-81')||actor.system.progression.styles.some(style=>style.identifier==='guerrilheiro'))){source.system.training={...source.system.training,state:'learned',paidCost:0,requiredDays:0,completedDays:0,lastTrainingDay:-1};}
   source.flags={...source.flags,'oprpg-native':{...source.flags?.['oprpg-native'],grantReceipt:receipt,...(approvedTableContent(item)?{tableSource:item.uuid}:{})}};data.push(source);
   if(source.type==='profession')data.push(...professionGrantedData(source,receipt));
  }else if(benefit.kind==='trait'){
   if(benefit.key==='AVA trocado por HB')continue;
   if(benefit.key.startsWith('Ciborgue · arma assimilada: ')){
    const identifier=benefit.key.slice('Ciborgue · arma assimilada: '.length),element=benefits.find(b=>b.key.startsWith('Ciborgue · elemento: '))?.key.slice('Ciborgue · elemento: '.length),original=CATALOG.find(i=>i.type==='weapon'&&i.system.identifier===identifier);if(!original||!['lightning','energy','fire','cold','thunder'].includes(element))throw new Error('Arma ou elemento assimilado inválido.');
    const weapon=clone(original);delete weapon.id;weapon.name='Arma Assimilada · '+weapon.name;weapon.system.equipment={...weapon.system.equipment,quantity:1,equipped:true};weapon.system.activity={...weapon.system.activity,ammunitionCost:0,ammunitionItem:'',proficient:true};weapon.flags={...weapon.flags,'oprpg-native':{...weapon.flags?.['oprpg-native'],grantReceipt:receipt,cyborgAssimilated:{element}}};data.push(weapon);continue;
   }
   if(benefit.key.startsWith('Ciborgue · traço animal: ')){const id=benefit.key.slice('Ciborgue · traço animal: '.length),trait=ZOAN_TRAITS.find(t=>t.id===id);if(!trait)throw new Error('Traço animal indisponível.');data.push({name:'Melhoria Animal · '+trait.name,type:'feature',img:'icons/skills/trades/electronics-tech-circuit-blue.webp',system:{identifier:'cyborg-animal-'+id,source:trait.source,activity:{activation:'passive'},description:'Ignore os requisitos de forma animal ou híbrida; as outras condições permanecem. Aplicação contextual pela mesa.\n\n'+trait.description},flags:{'oprpg-native':{grantReceipt:receipt}}});continue;}
   if(benefit.key.startsWith('Ciborgue · ')||benefit.key.startsWith('Rokushiki · '))continue;
   if(benefit.key.startsWith('Guerrilheiro · equipamento: ')){
    if(benefit.key.endsWith('cortantes'))continue;
    const pistol=benefit.key.endsWith('pistolas'),weapon=clone(CATALOG.find(item=>item.id===(pistol?'weapon-pistola':'weapon-mosquete'))),ammo=clone(CATALOG.find(item=>item.id==='equipment-municao-esferica'));
    delete weapon.id;delete ammo.id;ammo._id=foundry.utils.randomID();weapon.system.equipment={...weapon.system.equipment,quantity:pistol?2:1,equipped:false};ammo.system.equipment={...ammo.system.equipment,quantity:80,equipped:false};weapon.system.activity={...weapon.system.activity,ammunitionItem:ammo._id,ammunitionCost:1};
    for(const item of [weapon,ammo])item.flags={...item.flags,'oprpg-native':{...item.flags?.['oprpg-native'],grantReceipt:receipt}};data.push(weapon,ammo);continue;
   }
   if(benefit.key.startsWith('Espadachim · equipamento inicial: ')){const id=benefit.key.endsWith('sabres')?'weapon-sabre':'weapon-katana',source=CATALOG.find(item=>item.id===id);if(!source)throw new Error('Equipamento inicial indisponível.');const weapon=clone(source);delete weapon.id;weapon.system.equipment={...weapon.system.equipment,quantity:2,equipped:false};weapon.flags={...weapon.flags,'oprpg-native':{...weapon.flags?.['oprpg-native'],grantReceipt:receipt}};data.push(weapon);continue;}
   if(benefit.key.startsWith('Ancestralidade: ')){const id=benefit.key.slice('Ancestralidade: '.length),trait=id==='predador'?PREDATOR_TRAIT:ZOAN_TRAITS.find(entry=>entry.id===id);if(!trait)throw new Error('Traço ancestral indisponível.');data.push({name:`Ancestralidade · ${trait.name}`,type:'feature',system:{identifier:`ancestry-${id}`,source:trait.source,activity:{activation:'passive'},description:`Origem de espécie aprovada pelo Narrador. Ignore requisitos de forma original, híbrida ou animal, preservando as demais limitações. Aplicação contextual/manual.\n\n${trait.description??'Consulte a fonte.'}`},flags:{'oprpg-native':{grantReceipt:receipt}}});continue;}
   const racial=benefit.key.startsWith('racial-benefit:')?RACIAL_BENEFITS[benefit.key.slice('racial-benefit:'.length)]:benefit.key.startsWith('rare-variation:')?SPECIES_RARES[benefit.key.slice('rare-variation:'.length)]:null,flaw=HUMAN_FLAWS[benefit.key];
   if(racial||flaw){const rare=benefit.key.startsWith('rare-variation:');data.push({name:racial?.name??benefit.key,type:'feature',system:{identifier:benefit.key,description:rare?`${racial.text}<details><summary>Regra integral · p.32</summary><p>${foundry.utils.escapeHTML(SPECIES_RARE_TEXT).replaceAll('\n','<br>')}</p></details>`:racial?.text??flaw,source:rare?'Jogador 2.1 p.32':'Jogador 2.1 pp.15–30',activity:{activation:'passive'},rules:benefit.key==='Orgulho'?[racialRule('attributeBonus','presence',-1)]:[]},flags:{'oprpg-native':{grantReceipt:receipt}}});continue;}
   const basic=contentLibrary().find(item=>item.system.tags?.includes('basic-ability')&&identifier(item.name)===identifier(benefit.key));
   data.push(basic?{name:basic.name,type:basic.type,img:basic.img,system:clone(basic.toObject?.().system??basic.system),flags:{'oprpg-native':{grantReceipt:receipt}}}:{name:benefit.key,type:'feature',system:{activity:{activation:'passive'},description:'Escolha registrada na progressão. Configure os benefícios conforme a fonte.',source:'Escolha de progressão'},flags:{'oprpg-native':{grantReceipt:receipt}}});
  }
 }
 if(!data.length)return [];
 const created=await actor.createEmbeddedDocuments('Item',data,{keepId:true});
 if(created.length!==data.length){if(created.length)await actor.deleteEmbeddedDocuments('Item',created.map(item=>item.id));throw new Error('Um dos itens concedidos falhou na validação; a aquisição foi cancelada.');}
 return created;
}
function defenseAutoUpdates(granted){return granted.some(item=>['corpo-de-guerreiro','defesa-ofensiva'].includes(item.system?.identifier))?{'system.defense.calculation':'auto','flags.oprpg-native.basicDefenseAuto':true}:{};}
async function commitReceipt(actor,receipt,benefits,updates,extraItems=[]) {
 const granted=await grantDocuments(actor,benefits,receipt.id);
 try{if(extraItems.length)granted.push(...await actor.createEmbeddedDocuments('Item',extraItems.map(item=>({...item,flags:{...item.flags,'oprpg-native':{...item.flags?.['oprpg-native'],grantReceipt:receipt.id}}}))));}
 catch(error){if(granted.length)await actor.deleteEmbeddedDocuments('Item',granted.map(item=>item.id));throw error;}
 receipt.items=granted.map(item=>item.id);
 try {await actor.update({...updates,...defenseAutoUpdates(granted),'system.progression.receipts':[...receipts(actor),receipt]});}
 catch(error){if(granted.length)await actor.deleteEmbeddedDocuments('Item',granted.map(item=>item.id));throw error;}
 return receipt;
}
export function acquireProfession(actor,source,skills=[],options={}){
 return actorCommand(actor,async()=>{
  const plan=professionPlan(actor,source,skills,options);
  const benefits=[{kind:'item',key:source.uuid,amount:1},...plan.benefits];
  const receipt={id:foundry.utils.randomID(),kind:'profession',source:source.uuid,name:source.name,level:actor.system.progression.level,styleLevel:0,styleKey:'',hpRoll:0,baseHP:0,movement:0,benefits,items:[]};
  return commitReceipt(actor,receipt,benefits,{},plan.initial?professionInitialSupplies(source):[]);
 });
}
export function advanceStyle(actor,style,choices,options={}) {
 return actorCommand(actor,async()=>{
  assertCharacter(actor);
  if(style.type!=='style')throw new Error('Selecione um estilo.');
  const plan=levelPlan(actor.system,style,choices,{...options,multiStyle:game.settings.get('oprpg-native','multiStyle')});
  if(options.expectedLevel!==undefined&&options.expectedLevel!==plan.next)throw new Error('O nível mudou enquanto a evolução estava aberta. Reabra a progressão para conferir os ganhos atuais.');
  if(!plan.existing)plan.benefits.push({kind:'item',key:style.uuid,amount:1});
  const id=`level-${plan.next}`;
  if(receipts(actor).some(receipt=>receipt.id===id))throw new Error('Esse nível já foi aplicado.');
  if(!actor.system.progression.styles.length&&actor.system.progression.level>1)throw new Error('Este personagem já possui níveis manuais. Registre primeiro a distribuição existente; não reaplique benefícios iniciais.');
  const receipt={id,kind:'level',source:style.uuid||'',name:style.name,level:plan.next,styleLevel:plan.styleLevel,styleKey:plan.key,hpRoll:plan.hpRoll,baseHP:0,movement:0,benefits:plan.benefits,pending:plan.pending,items:[]};
  const kit=plan.first&&['espadachim-careca','black-leg','guerrilheiro','ciborgue','rokushiki'].includes(plan.key)?await new Roll(plan.key==='ciborgue'?'10d10':['black-leg','rokushiki'].includes(plan.key)?'15d10':'5d10').evaluate():null;
  const wealth=kit?kit.total*1000+(plan.key==='black-leg'?90000:plan.key==='rokushiki'&&plan.benefits.some(b=>b.key==='Rokushiki · equipamento: 40.000 Bellys')?40000:0):0;
  const cyborgFuel=plan.key==='ciborgue'&&plan.styleLevel===1&&!actor.getFlag('oprpg-native','cyborg')?.fuel?{'flags.oprpg-native.cyborg':{...(actor.getFlag('oprpg-native','cyborg')??{}),fuel:{seconds:0,last:game.time.worldTime,remainder:0,starvation:0,exhaustionGranted:0}}}:{};
  const committed=await commitReceipt(actor,receipt,plan.benefits,{...cyborgFuel,...(options.hpMethod?{'flags.oprpg-native.advancementHPMethod':options.hpMethod}:{}),'system.progression.styles':plan.styles,'system.progression.level':plan.next,'system.training.points':actor.system.training.points+plan.pt,...(kit?{'system.currency':actor.system.currency+wealth,['flags.oprpg-native.'+(plan.key==='rokushiki'?'rokushiki':plan.key==='ciborgue'?'cyborg':plan.key==='guerrilheiro'?'guerrilheiro':plan.key==='black-leg'?'blackleg':'swordsman')+'StartingWealth']:{total:wealth,roll:kit.toJSON()}}:{})});
  if(kit)try{await kit.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`${style.name} · equipamento inicial: ${wealth} Bellys adicionados.`});}catch{}return committed;
 }).then(async receipt=>{if(actor.system.identity.species.name)await synchronizeCulturalPoints(actor);await actorCommand(actor,()=>syncKujaTraining(actor));await synchronizeRoyalAmbition(actor);await synchronizeAwakeningAmbition(actor,receipt.level-1);return receipt;});
}
export function resolvePendingAdvancement(actor,receiptId,stepId,choices,{mode='attributes',attributeModes={}}={}){
 return actorCommand(actor,async()=>{
  assertCharacter(actor);
  const history=receipts(actor),receipt=history.find(row=>row.id===receiptId),step=receipt?.pending?.find(row=>row.id===stepId);
  if(!step)throw new Error('Esses pontos já foram distribuídos ou não estão mais pendentes.');
  if(mode==='pending')return;
  const selected=advancementMode(actor.system,step,mode),dependent=dependentChoices([selected],choices),extra=advancementModes(actor.system,dependent,attributeModes);
  for(const id of Object.keys(attributeModes))if(!dependent.some(step=>step.id===id&&['attribute','skill','skillMultiplier'].includes(step.kind)))throw new Error('Escolha pendente inválida.');
  const benefits=validateChoices([selected,...extra.steps],choices,actor.system);
  if(mode==='hb')benefits.push({kind:'trait',key:'AVA trocado por HB',amount:1});
  const granted=await grantDocuments(actor,benefits,receipt.id);
  receipt.benefits.push(...benefits);receipt.items.push(...granted.map(item=>item.id));receipt.pending=[...receipt.pending.filter(row=>row.id!==stepId),...extra.pending];
  try{await actor.update({...defenseAutoUpdates(granted),'system.progression.receipts':history});}
  catch(error){if(granted.length)await actor.deleteEmbeddedDocuments('Item',granted.map(item=>item.id));throw error;}
  return receipt;
 });
}
export function applyOrigin(actor,item,choices,options={}) {
 return actorCommand(actor,async()=>{
  assertCharacter(actor);
  if(!['species','background'].includes(item.type))throw new Error('Escolha uma espécie ou antecedente.');
  if(receipts(actor).some(receipt=>receipt.kind===item.type))throw new Error('Esta origem já está aplicada. Remova-a pela janela de progressão antes de substituí-la.');
  const selection=item.type==='species'?speciesSelection(item,options,game.user.isGM):null;
  const base=selection?speciesBaseStats(item,options):null;
  const modes=advancementModes(actor.system,item.type==='species'?speciesSteps(item,options):item.system.advancements??[],options.attributeModes??{});
  for(const id of Object.keys(options.attributeModes??{}))if(![...(modes.steps??[]),...(modes.pending??[])].some(step=>step.id===id))throw new Error('Escolha pendente inválida.');
  const benefits=validateChoices(modes.steps,choices,actor.system);
  if(selection)for(const key of selection.benefits)benefits.push({kind:'trait',key:`racial-benefit:${key}`,amount:1});
  if(selection?.rareVariation)benefits.push({kind:'trait',key:`rare-variation:${selection.rareVariation}`,amount:1});
  if(selection?.celestialObservation)benefits.push({kind:'trait',key:'Haki da Observação Inato',amount:1});
  if(selection)for(const key of selection.ancestralTraits)benefits.push({kind:'trait',key:`Ancestralidade: ${key}`,amount:1});
  if(item.type==='species')for(const [key,amount]of Object.entries(item.system.attributeBonuses??{}))if(amount)benefits.push({kind:'attribute',key,amount});
  if(item.type==='species')for(const [key,amount] of Object.entries(item.system.skillBonuses??{})){const adjusted=amount-(RACIAL_BENEFITS[selection?.replacedBenefit]?.skillBonuses?.[key]??0);if(adjusted)benefits.push({kind:'skillBonus',key,amount:adjusted});}
  benefits.push({kind:'item',key:item.uuid,amount:1});
  const key=item.system.identifier||identifier(item.name);
  const receipt={id:`${item.type}-${key}`,kind:item.type,source:item.uuid||'',name:item.name,level:actor.system.progression.level,styleLevel:0,styleKey:'',hpRoll:0,pending:modes.pending,baseHP:item.system.baseHP??0,movement:base?.movement??item.system.movement??0,benefits,items:[]};
  const updates=item.type==='species'?{'system.identity.species':{uuid:item.uuid||'',name:item.name,identifier:key,ancestries:item.system.ancestries??[],origin:item.system.origin,version:item.system.contentVersion,traits:item.system.traits||'',swimming:base.swimming??0,...selection,mixed:Boolean(item.getFlag?.('oprpg-native','mixedSpecies'))}}:{'system.personal.background':item.name};
  return commitReceipt(actor,receipt,benefits,updates);
 }).then(async receipt=>{if(actor.system.identity.species.name)await synchronizeCulturalPoints(actor);await actorCommand(actor,()=>syncKujaTraining(actor));return receipt;});
}
export function removeOrigin(actor,id) {
 return actorCommand(actor,async()=>{
  const existing=receipts(actor).find(receipt=>receipt.id===id);if(!existing||!['species','background','profession'].includes(existing.kind))throw new Error('Origem ou profissão inválida.');
  if(existing.kind!=='profession'&&actor.items.some(item=>item.type==='training'&&item.system.training?.state!=='unlearned'))throw new Error('Confira os treinamentos dependentes antes de trocar a origem.');
  const update={'system.progression.receipts':receipts(actor).filter(receipt=>receipt.id!==id)};
  if(existing.kind==='species')update['system.identity.species']={uuid:'',name:'',identifier:'',ancestries:[],origin:'homebrew',version:'',traits:'',size:'',culture:'',ancestralTraits:[],benefits:[],celestialObservation:false,alternativeHuman:false,mixed:false,rareVariation:'',replacedBenefit:'',swimming:0};else if(existing.kind==='background')update['system.personal.background']='';
  if(existing.kind==='profession')update['system.resources']=actor.system.resources.filter(resource=>!(existing.items??[]).some(itemId=>resource.id.startsWith(`profession:${itemId}:`)||resource.id==='profession-feature:'+itemId||resource.id==='item:'+itemId));
  const before={'system.progression.receipts':receipts(actor),'system.resources':clone(actor.system.resources),'system.identity.species':clone(actor.system.identity.species),'system.personal.background':actor.system.personal.background};
  await actor.update(update);
  const owned=(existing.items??[]).filter(id=>actor.items.get(id)?.getFlag('oprpg-native','grantReceipt')===existing.id);
  try {if(owned.length)await actor.deleteEmbeddedDocuments('Item',owned);}
  catch(error){await actor.update(before);throw error;}
 });
}
export function synchronizeCulturalPoints(actor) {
 return actorCommand(actor,async()=>{
  assertCharacter(actor);if(!actor.system.identity.species.name)throw new Error('Escolha a espécie primeiro.');
  if(!hasCulturalTraining(actor.system.identity.species))return 0;
  const raw=actor.toObject().system;
  const racial=raw.progression.receipts.flatMap(receipt=>receipt.benefits).filter(b=>b.kind==='attribute'&&b.key==='wisdom'&&!b.integrated).reduce((sum,b)=>sum+b.amount,0);
  const mod=Math.max(0,attributeModifier(raw.attributes.wisdom.base+racial));
  const delta=Math.max(0,mod-raw.training.wisdomHighWater);
  await actor.update({'system.training.points':raw.training.points+delta,'system.training.wisdomHighWater':Math.max(mod,raw.training.wisdomHighWater)});
  return delta;
 });
}
export function learnTraining(actor,item,choices={},options={}) {
 return actorCommand(actor,async()=>{
  assertCharacter(actor);if(!item.system.identifier)throw new Error('Defina um identificador único no treinamento.');if(item.type!=='training')throw new Error('Selecione um treinamento.');
  const quote=trainingQuote(actor.system,item,[...actor.items],options);
  const benefits=validateChoices(item.system.advancements??[],choices,actor.system);
  const id=foundry.utils.randomID();const source=item.toObject?item.toObject():clone(item);
  delete source._id;delete source.id;delete source.uuid;delete source.folder;delete source.ownership;delete source._stats;
  const immediate=options.immediate===true||quote.days===0;
  source.system.training={...source.system.training,state:immediate?'learned':'inProgress',paidCost:quote.cost,requiredDays:quote.days,completedDays:immediate?quote.days:0,lastTrainingDay:-1};
  source.flags={'oprpg-native':{trainingBenefits:benefits,grantReceipt:id,trainingPayment:{cost:quote.cost,common:quote.commonSpend??quote.cost,additional:quote.additionalSpend??0},...(quote.genialidade?{genialidade:quote.genialidade}:{})}};
  const [created]=await actor.createEmbeddedDocuments('Item',[source]);
  const receipt={id,kind:'training',source:item.uuid||'',name:item.name,level:actor.system.progression.level,styleLevel:0,styleKey:'',hpRoll:0,baseHP:0,movement:0,benefits:immediate?benefits:[],items:[created.id]};
  const nextPoints=actor.system.training.points-(quote.commonSpend??quote.cost);
  const nextAdditionalSpent=(actor.system.training.additionalSpent??0)+(quote.additionalSpend??0);
  try{await actor.update({'system.training.points':nextPoints,'system.training.additionalSpent':nextAdditionalSpent,'system.progression.receipts':[...receipts(actor),receipt]});}
  catch(error){await created.delete();throw error;}
  await applySpecialTraining(actor,created);
  return {item:created,quote};
 });
}
export function recordTrainingDay(actor,item) {
 return actorCommand(actor,async()=>{
  if(item.actor!==actor||item.system.training?.state!=='inProgress')throw new Error('Treino não está em andamento.');
  const day=Math.floor(game.time.worldTime/86400);if(item.system.training.lastTrainingDay===day)throw new Error('Este dia de treinamento já foi registrado.');
  const completed=item.system.training.completedDays+1;const done=completed>=item.system.training.requiredDays;
  const old=item.toObject().system.training;
  await item.update({'system.training.completedDays':completed,'system.training.lastTrainingDay':day,'system.training.state':done?'learned':'inProgress'});
  if(done)try {await actor.update({'system.progression.receipts':receipts(actor).map(receipt=>receipt.id===item.getFlag('oprpg-native','grantReceipt')?{...receipt,benefits:item.getFlag('oprpg-native','trainingBenefits')??[]}:receipt)});}catch(error){await item.update({'system.training':old});throw error;}
  if(done)await applySpecialTraining(actor,item);
  return done;
 });
}
export function registerExistingStyles(actor,distribution) {
 return actorCommand(actor,async()=>{
  assertCharacter(actor);
  if(actor.system.progression.styles.length||actor.system.progression.receipts.some(r=>r.kind==='level'||r.kind==='legacy'))throw new Error('Este personagem já tem progressão registrada.');
  const styles=[];
  for(const entry of distribution) {
   const style=await resolveContent(entry.uuid);if(style.type!=='style'||!Number.isInteger(entry.levels)||entry.levels<1)throw new Error('Distribuição de níveis inválida.');
   const key=style.system.identifier||identifier(style.name);if(styles.some(s=>s.key===key))throw new Error('Estilo repetido.');
   styles.push({key,identifier:key,name:style.name,uuid:style.uuid,levels:entry.levels,hitDie:style.system.hitDie,headerImage:style.system.headerImage||'',equipmentProficiencies:style.system.equipmentProficiencies??[]});
  }
  const total=styles.reduce((sum,s)=>sum+s.levels,0);if(total!==actor.system.progression.level)throw new Error('A soma precisa ser igual ao nível atual do personagem.');
  const receipt={id:'legacy-levels',kind:'legacy',source:'',name:'Níveis já existentes — recursos preservados',level:total,styleLevel:0,styleKey:'',hpRoll:0,baseHP:actor.system.vitality.max-total*Math.max(1,attributeModifier(actor.system.attributes.constitution.base))-actor.system.progression.receipts.filter(r=>r.kind==='species').reduce((sum,r)=>sum+r.baseHP,0),movement:0,benefits:[],items:[]};
  await actor.update({'system.progression.styles':styles,'system.progression.receipts':[...receipts(actor),receipt]});return receipt;
 });
}

export function trainingRemovalQuote(item){
 const actor=item?.actor;if(!actor?.isOwner||actor.items.get(item.id)!==item||item.type!=='training'||!['learned','inProgress'].includes(item.system.training?.state))throw new Error('Selecione um treinamento aprendido ou em andamento da própria ficha.');
 const receipt=receipts(actor).find(r=>r.id===item.getFlag('oprpg-native','grantReceipt')&&r.kind==='training'),id=item.system.identifier,others=actor.items.filter(i=>i.id!==item.id&&i.type==='training'&&['learned','inProgress'].includes(i.system.training?.state));
 const duplicate=others.some(i=>i.system.identifier===id&&i.system.training.state==='learned');
 const projected={...actor.system,attributes:Object.fromEntries(Object.entries(actor.system.attributes).map(([key,value])=>[key,{...value,base:value.base-(receipt?.benefits??[]).filter(b=>b.kind==='attribute'&&b.key===key).reduce((sum,b)=>sum+b.amount,0)}]))};
 const blocked=others.filter(other=>{
  const required=[...(other.system.rules??[]).map(r=>r.condition?.training).filter(Boolean),...String(other.system.prerequisite??'').split(/[,;\n]/).map(identifier),...(other.system.identifier==='resistencia-a-kairoseki-superior'?['resistencia-a-kairoseki']:[])];
  return !duplicate&&required.includes(id)||checkRequirements(actor.system,other.system.training.requirements)&&!checkRequirements(projected,other.system.training.requirements);
 });
 if(blocked.length)throw new Error('Este treino sustenta requisitos de: '+blocked.map(i=>i.name).join(', ')+'. Remova os dependentes primeiro.');
 const changes={};
 if(item.system.training.state==='learned'&&!others.some(i=>['iniciada-em-haki','iniciada-em-haki-apenas-para-a-variante-da-especie-kuja'].includes(i.system.identifier)&&i.system.training.state==='learned')&&['iniciada-em-haki','iniciada-em-haki-apenas-para-a-variante-da-especie-kuja'].includes(id)&&(actor.system.training.kujaGranted??0)>0){
  const sources=actor.getFlag('oprpg-native','ambitionSources')??{},row=sources.kuja;if(!row||row.legacy>0)throw new Error('Os PA antigos de Iniciada em Haki precisam de revisão antes da remoção.');
  if((actor.system.haki.additionalGranted??0)-(actor.system.haki.additionalSpent??0)<row.granted)throw new Error('Recupere os PA investidos em Haki antes de remover Iniciada em Haki.');
  Object.assign(changes,{'system.haki.additionalGranted':actor.system.haki.additionalGranted-row.granted,'system.training.kujaStartedLevel':-1,'system.training.kujaGranted':0,'flags.oprpg-native.ambitionSources.-=kuja':null});
 }
 if(!duplicate&&id==='resistencia-dos-gigantes'&&actor.system.training.forcedHitDie===12){
  const before=item.getFlag('oprpg-native','trainingReversal');if(!before)throw new Error('Os PV antigos de Resistência dos Gigantes precisam de revisão antes da remoção.');
  const hp=receipts(actor).filter(r=>['level','legacy'].includes(r.kind));if(hp.length!==before.hp.length||hp.some(r=>!before.hp.some(old=>old.id===r.id))||actor.system.progression.styles.some(style=>!before.styles.some(old=>old.key===style.key)))throw new Error('Houve progressão após o recálculo de PV. Revise os PV antes de remover este treino.');
  const spent=actor.system.training.spentHitDice,total=Object.values(before.spentHitDice).reduce((sum,n)=>sum+n,0);if(Object.entries(spent).some(([faces,n])=>n!==(faces==='12'?total:0)))throw new Error('A reserva de Dados de Vida mudou. Revise-a antes de remover este treino.');
  Object.assign(changes,{'system.training.forcedHitDie':before.forcedHitDie,'system.training.spentHitDice':before.spentHitDice,'system.progression.styles':actor.toObject().system.progression.styles.map(style=>({...style,hitDie:before.styles.find(old=>old.key===style.key).hitDie}))});
  changes['system.progression.receipts']=receipts(actor).map(r=>{const old=before.hp.find(old=>old.id===r.id);return old?{...r,hpRoll:old.hpRoll,baseHP:old.baseHP}:r;});
 }
 return {receipt,changes,refund:item.system.training.paidCost??0};
}
export function removeTraining(item){return actorCommand(item.actor,async()=>{
 const actor=item.actor,{receipt,changes,refund}=trainingRemovalQuote(item),history=changes['system.progression.receipts']??receipts(actor),beforeSystem=actor.toObject().system,beforeSources=structuredClone(actor.getFlag('oprpg-native','ambitionSources')??{});
 const payment=item.getFlag?.('oprpg-native','trainingPayment');
 const currentExtraSpent=actor.system.training?.additionalSpent??0;
 const extraRefund=payment?Math.min(currentExtraSpent,Number(payment.additional)||0):0;
 const commonRefund=payment?(Number(payment.common)||0)+(Math.max(0,Number(payment.additional)||0)-extraRefund):refund;
 changes['system.training.points']=actor.system.training.points+commonRefund;
 if(extraRefund>0)changes['system.training.additionalSpent']=currentExtraSpent-extraRefund;
 if(receipt)changes['system.progression.receipts']=history.filter(r=>r.id!==receipt.id);
 const children=receipt?actor.items.filter(i=>i.id!==item.id&&i.getFlag('oprpg-native','grantReceipt')===receipt.id):[],ids=[item.id,...children.map(i=>i.id)],documents=[item,...children].map(i=>i.toObject());
 changes['system.resources']=actor.system.resources.filter(r=>!ids.some(id=>r.id==='item:'+id||r.source===`Actor.${actor.id}.Item.${id}`));
 await actor.update(changes);
 try{if(receipt)await actor.deleteEmbeddedDocuments('Item',ids);else await item.update({'system.training.state':'unlearned','system.training.paidCost':0});}
 catch(error){const missing=documents.filter(i=>!actor.items.get(i._id));if(receipt&&missing.length)await actor.createEmbeddedDocuments('Item',missing,{keepId:true});await actor.update({'system.training':beforeSystem.training,'system.progression':beforeSystem.progression,'system.haki':beforeSystem.haki,'system.resources':beforeSystem.resources,'flags.oprpg-native.ambitionSources':beforeSources});throw error;}
 return {refunded:refund};
 });}

const STARTING_WEALTH_FLAGS={rokushiki:'rokushikiStartingWealth',ciborgue:'cyborgStartingWealth',guerrilheiro:'guerrilheiroStartingWealth','black-leg':'blacklegStartingWealth','espadachim-careca':'swordsmanStartingWealth'};

export function revertLevelQuote(actor){
 assertCharacter(actor);
 if(!actor.isOwner)throw new Error('Sem permissão para reverter níveis desta ficha.');
 const history=receipts(actor);
 const levelReceipts=history.filter(row=>row.kind==='level');
 if(!levelReceipts.length)throw new Error('Nenhum nível registrado pela progressão para reverter.');
 const receipt=levelReceipts.reduce((best,row)=>row.level>=best.level?row:best);
 const fromLevel=Number(receipt.level)||1,toLevel=Math.max(1,fromLevel-1);
 const stylesAfter=clone(actor.system.progression.styles??[]);
 const styleEntry=stylesAfter.find(entry=>entry.key===receipt.styleKey||entry.identifier===receipt.styleKey);
 if(styleEntry)styleEntry.levels=Math.max(0,(Number(styleEntry.levels)||0)-1);
 const filteredStyles=stylesAfter.filter(entry=>entry.levels>0);

 const ptLevel=fromLevel<=10&&fromLevel%2===0?3:0;
 let ptWisdom=0;
 if(hasCulturalTraining(actor.system.identity?.species)){
  const rawWis=Number(actor.toObject().system.attributes?.wisdom?.base??actor.system.attributes?.wisdom?.base??10);
  const wisBenefits=row=>row.filter(b=>b.kind==='attribute'&&b.key==='wisdom');
  const unintegratedAll=history.flatMap(r=>wisBenefits(r.benefits??[])).filter(b=>!b.integrated).reduce((sum,b)=>sum+Number(b.amount||0),0);
  const receiptWis=wisBenefits(receipt.benefits??[]);
  const integratedInReceipt=receiptWis.filter(b=>b.integrated).reduce((sum,b)=>sum+Number(b.amount||0),0);
  const unintegratedInReceipt=receiptWis.filter(b=>!b.integrated).reduce((sum,b)=>sum+Number(b.amount||0),0);
  if(integratedInReceipt+unintegratedInReceipt>0){
   const oldWisMod=Math.max(0,attributeModifier(rawWis+unintegratedAll));
   const newWisMod=Math.max(0,attributeModifier(rawWis+unintegratedAll-unintegratedInReceipt-integratedInReceipt));
   const highWater=Number(actor.system.training?.wisdomHighWater??0);
   if(newWisMod<highWater)ptWisdom=Math.max(0,Math.min(highWater,oldWisMod)-newWisMod);
  }
 }
 const ptReceived=ptLevel+ptWisdom;
 const ptAvailable=Math.max(0,Number(actor.system.training?.points??0));
 const ptDeficit=Math.max(0,ptReceived-ptAvailable);

 const haki=actor.system.haki??{};
 const hakiState=clone(actor.getFlag?.('oprpg-native','hakiState')??{});
 const grantedBefore=Number(hakiState.awakeningBaseGranted??0);
 const firstLevel=hakiState.awakeningLevel;
 const prevAwakeningTarget=fromLevel>1&&grantedBefore>0&&firstLevel!=null?(toLevel<firstLevel?0:awakeningBaseTarget(toLevel,firstLevel)):grantedBefore;
 const paCommonReceived=fromLevel>1&&grantedBefore>0&&firstLevel!=null?Math.max(0,grantedBefore-prevAwakeningTarget):0;

 const kingGranted=Number(haki.kingBonusGranted??0);
 const prevRoyalTarget=fromLevel>1?Math.max(0,2*(toLevel-9)):0;
 const paRoyalReceived=fromLevel>1&&kingGranted>0?Math.max(0,kingGranted-prevRoyalTarget):0;

 const kujaStart=actor.system.training?.kujaStartedLevel??-1;
 const kujaGranted=Number(actor.system.training?.kujaGranted??0);
 const prevKujaTarget=fromLevel>1&&kujaStart>=0&&kujaGranted>0?(toLevel<kujaStart?0:Math.min(10,kujaStart+2*(Math.floor(toLevel/2)-Math.floor(kujaStart/2)))):kujaGranted;
 const paKujaReceived=fromLevel>1&&kujaStart>=0&&kujaGranted>0?Math.max(0,kujaGranted-prevKujaTarget):0;

 const paAdditionalReceived=paRoyalReceived+paKujaReceived;
 const paReceived=paCommonReceived+paAdditionalReceived;
 const paCommonAvailable=Math.max(0,Number(haki.unspent??0));
 const paAdditionalAvailable=additionalAmbition(haki);
 const paCommonDeficit=Math.max(0,paCommonReceived-paCommonAvailable);
 const paAdditionalDeficit=Math.max(0,paAdditionalReceived-paAdditionalAvailable);
 const paDeficit=paCommonDeficit+paAdditionalDeficit;
 const paAvailable=Math.min(paCommonReceived,paCommonAvailable)+Math.min(paAdditionalReceived,paAdditionalAvailable);

 const itemIds=[...new Set([...(receipt.items??[]),...actor.items.filter(item=>item.getFlag?.('oprpg-native','grantReceipt')===receipt.id).map(item=>item.id)])].filter(id=>actor.items.get(id));
 const startingWealthFlag=fromLevel===1&&filteredStyles.length===0?STARTING_WEALTH_FLAGS[receipt.styleKey]??null:null;
 const wealthRecord=startingWealthFlag?actor.getFlag?.('oprpg-native',startingWealthFlag):null;
 const startingWealthAmount=Number(wealthRecord?.total??0)||0;

 return {
  receipt,
  fromLevel,
  toLevel,
  styleName:receipt.name,
  styleKey:receipt.styleKey,
  stylesAfter:filteredStyles,
  itemIds,
  pt:{received:ptReceived,level:ptLevel,wisdom:ptWisdom,available:ptAvailable,deficit:ptDeficit},
  pa:{
   received:paReceived,
   commonReceived:paCommonReceived,
   additionalReceived:paAdditionalReceived,
   royalReceived:paRoyalReceived,
   kujaReceived:paKujaReceived,
   commonAvailable:paCommonAvailable,
   additionalAvailable:paAdditionalAvailable,
   available:paAvailable,
   deficit:paDeficit,
   commonDeficit:paCommonDeficit,
   additionalDeficit:paAdditionalDeficit,
   prevAwakeningTarget,
   prevRoyalTarget,
   prevKujaTarget
  },
  startingWealthFlag,
  startingWealthAmount,
  canRevert:ptDeficit===0&&paDeficit===0
 };
}

export function revertLastLevel(actor){
 return actorCommand(actor,async()=>{
  const quote=revertLevelQuote(actor);
  if(!quote.canRevert){
   const parts=[];
   if(quote.pa.deficit>0)parts.push(`${quote.pa.deficit} PA`);
   if(quote.pt.deficit>0)parts.push(`${quote.pt.deficit} PT`);
   throw new Error(`Pontos disponíveis insuficientes para reverter o ${quote.fromLevel}º nível. Precisa tirar ${parts.join(' e ')}.`);
  }
  const beforeSystem=actor.toObject().system;
  const beforeHakiState=clone(actor.getFlag?.('oprpg-native','hakiState')??{});
  const beforeAmbitionSources=clone(actor.getFlag?.('oprpg-native','ambitionSources')??{});
  const beforeWealth=quote.startingWealthFlag?clone(actor.getFlag?.('oprpg-native',quote.startingWealthFlag)??null):null;
  const documents=quote.itemIds.map(id=>actor.items.get(id)?.toObject()).filter(Boolean);

  const nextReceipts=receipts(actor).filter(row=>row.id!==quote.receipt.id);
  const changes={
   'system.progression.receipts':nextReceipts,
   'system.progression.styles':quote.stylesAfter,
   'system.progression.level':quote.toLevel,
   'system.resources':(actor.system.resources??[]).filter(row=>!quote.itemIds.some(id=>row.id==='item:'+id||row.source===`Actor.${actor.id}.Item.${id}`))
  };

  if(!quote.stylesAfter.length){
   changes['system.progression.primaryStyle']='';
   changes['system.identity.combatStyle']='';
  }else if(actor.system.progression.primaryStyle&&!quote.stylesAfter.some(s=>s.key===actor.system.progression.primaryStyle)){
   changes['system.progression.primaryStyle']=quote.stylesAfter[0].key;
   changes['system.identity.combatStyle']=quote.stylesAfter[0].name;
  }

  if(quote.pt.received>0)changes['system.training.points']=Math.max(0,(actor.system.training?.points??0)-quote.pt.received);
  if(quote.pt.wisdom>0)changes['system.training.wisdomHighWater']=Math.max(0,(actor.system.training?.wisdomHighWater??0)-quote.pt.wisdom);

  if(quote.pa.commonReceived>0){
   changes['system.haki.unspent']=Math.max(0,(actor.system.haki?.unspent??0)-quote.pa.commonReceived);
   const nextHakiState=clone(beforeHakiState);
   nextHakiState.awakeningBaseGranted=quote.pa.prevAwakeningTarget;
   if(nextHakiState.awakeningLevel!=null&&quote.toLevel<nextHakiState.awakeningLevel&&!actor.system.haki?.awakened){
    delete nextHakiState.awakeningLevel;
    changes['flags.oprpg-native.hakiState.-=awakeningLevel']=null;
   }
   changes['flags.oprpg-native.hakiState']=nextHakiState;
  }

  if(quote.pa.additionalReceived>0){
   changes['system.haki.additionalGranted']=Math.max(0,(actor.system.haki?.additionalGranted??0)-quote.pa.additionalReceived);
   const nextSources=clone(beforeAmbitionSources);
   if(quote.pa.royalReceived>0){
    changes['system.haki.kingBonusGranted']=quote.pa.prevRoyalTarget;
    if(nextSources.rei){
     if(quote.pa.prevRoyalTarget<=0){delete nextSources.rei;changes['flags.oprpg-native.ambitionSources.-=rei']=null;}
     else nextSources.rei={...nextSources.rei,granted:quote.pa.prevRoyalTarget};
    }
   }
   if(quote.pa.kujaReceived>0){
    changes['system.training.kujaGranted']=quote.pa.prevKujaTarget;
    if(nextSources.kuja){
     if(quote.pa.prevKujaTarget<=0){delete nextSources.kuja;changes['flags.oprpg-native.ambitionSources.-=kuja']=null;}
     else nextSources.kuja={...nextSources.kuja,granted:quote.pa.prevKujaTarget};
    }
   }
   changes['flags.oprpg-native.ambitionSources']=nextSources;
  }

  if(quote.startingWealthFlag){
   changes['system.currency']=Math.max(0,(actor.system.currency??0)-quote.startingWealthAmount);
   changes[`flags.oprpg-native.-=${quote.startingWealthFlag}`]=null;
  }

  await actor.update(changes);
  try{
   if(quote.itemIds.length)await actor.deleteEmbeddedDocuments('Item',quote.itemIds);
  }catch(error){
   const missing=documents.filter(doc=>!actor.items.get(doc._id));
   if(missing.length)await actor.createEmbeddedDocuments('Item',missing,{keepId:true});
   const rollback={
    'system.progression':beforeSystem.progression,
    'system.attributes':beforeSystem.attributes,
    'system.training':beforeSystem.training,
    'system.haki':beforeSystem.haki,
    'system.currency':beforeSystem.currency,
    'system.resources':beforeSystem.resources,
    'system.identity.combatStyle':beforeSystem.identity?.combatStyle??'',
    'flags.oprpg-native.hakiState':beforeHakiState,
    'flags.oprpg-native.ambitionSources':beforeAmbitionSources
   };
   if(quote.startingWealthFlag&&beforeWealth!==null)rollback[`flags.oprpg-native.${quote.startingWealthFlag}`]=beforeWealth;
   await actor.update(rollback);
   throw error;
  }
  return quote;
 });
}
