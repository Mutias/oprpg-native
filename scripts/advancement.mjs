import {basicHitDie} from './basic-rules.mjs';
import {additionalTrainingPoints,availableTrainingPoints} from './training-sources.mjs';
import {rokushikiChoices} from './rokushiki-rules.mjs';
import {ZOAN_TRAITS} from './zoan-traits.mjs';
import {SWORDSMAN,swordsmanChoices} from './swordsman-rules.mjs';
import {blacklegMartial} from './blackleg-rules.mjs';
import {effectNames} from './guerrilheiro-rules.mjs';
import {ATTRIBUTES,attributeModifier} from './rules.mjs';
import {SKILLS} from './engine.mjs';
import {contentLibrary,contentReference} from './content-library.mjs';
import {classBannerArt} from './content-art.mjs';
const copy=value=>JSON.parse(JSON.stringify(value));
const integer=(value,min,max,label)=>{if(!Number.isInteger(value)||value<min||value>max)throw new Error(`${label} inválido.`);return value;};
export const identifier=name=>String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const TECHNIQUE_LEVELS=Object.freeze({1:1,3:2,6:3,9:4,12:5,16:6,20:7});
export function automaticChoices(step){
 const options=[...new Set(step.options??[])];
 if(options.length===1&&(step.count===1||step.allowRepeat))return Array(step.count).fill(options[0]);
 if(!step.allowRepeat&&options.length===step.count)return options;
 return null;
}
export const isAttributeIncrease=step=>step.kind==='attribute'&&/^(?:blackleg-)?ava-\d+$/.test(step.id);
export const usedBasicReplacements=system=>(system.progression?.receipts??[]).flatMap(receipt=>receipt.benefits??[]).filter(benefit=>benefit.kind==='trait'&&benefit.key==='AVA trocado por HB').length;
export function filterAvailableSkillOptions(system,step,alreadySelected=[]){
 if(!step||!['skill','skillMultiplier'].includes(step.kind))return {options:[...(step?.options??[])],fallbackUsed:false};
 const proficientSkills=new Set(Object.entries(system?.skills??{}).filter(([,s])=>s?.proficient).map(([k])=>k));
 const picked=new Set((alreadySelected??[]).filter(Boolean));
 if(step.kind==='skillMultiplier'){
  const base=(step.options?.length?step.options:Object.keys(SKILLS)).filter(id=>proficientSkills.has(id));
  return {options:step.allowRepeat?base:base.filter(id=>!picked.has(id)),fallbackUsed:false};
 }
 const pool=step.options?.length?step.options:Object.keys(SKILLS);
 const filtered=pool.filter(id=>!proficientSkills.has(id)&&(step.allowRepeat||!picked.has(id)));
 const needed=Math.max(1,Number(step.count??1));
 if(filtered.length>=needed)return {options:filtered,fallbackUsed:false};
 const rest=Object.keys(SKILLS).filter(id=>!proficientSkills.has(id)&&!filtered.includes(id)&&(step.allowRepeat||!picked.has(id)));
 return {options:[...filtered,...rest],fallbackUsed:rest.length>0};
}
export function advancementMode(system,step,mode='attributes'){
 if(!['attribute','skill','skillMultiplier'].includes(step.kind)||!['attributes','pending','hb'].includes(mode))throw new Error('Escolha de aumento de atributo inválida.');
 if(mode==='pending')return null;
 if(mode==='attributes'){
  const cloned=copy(step);
  if(['skill','skillMultiplier'].includes(cloned.kind)){
   cloned.options=filterAvailableSkillOptions(system,cloned).options;
  }
  return cloned;
 }
 if(!isAttributeIncrease(step))throw new Error('Somente um AVA pode ser trocado por HB.');
 if(usedBasicReplacements(system)>=2)throw new Error('As duas trocas de AVA por HB já foram utilizadas (p.38).');
 const library=contentLibrary(),owned=(system.progression?.receipts??[]).flatMap(receipt=>receipt.benefits??[]);
 const options=library.filter(item=>item.system.tags?.includes('basic-ability')&&!(system.parent?.items??[]).some(old=>old.system.identifier===item.system.identifier)&&!owned.some(benefit=>benefit.kind==='item'&&contentReference(benefit.key,library)?.system.identifier===item.system.identifier||benefit.kind==='trait'&&identifier(benefit.key)===item.system.identifier)).map(item=>item.uuid);
 return {...copy(step),label:'Habilidade Básica no lugar do AVA',kind:'item',count:1,options,allowRepeat:false};
}
export function advancementModes(system,steps,modes={}){
 const effective=[],pending=[],swapped=[];
 for(const step of steps){
  if(!['attribute','skill','skillMultiplier'].includes(step.kind)){effective.push(step);continue;}
  const mode=modes[step.id]??'attributes',chosen=advancementMode(system,step,mode);
  if(!chosen)pending.push(copy(step));else effective.push(chosen);
  if(mode==='hb')swapped.push(step.id);
 }
 if(usedBasicReplacements(system)+swapped.length>2)throw new Error('Só é possível trocar AVA por HB duas vezes.');
 return {steps:effective,pending,swapped};
}
export const MULTISTYLE_REQUIREMENTS=Object.freeze({atirador:[{attributes:['dexterity'],minimum:15}],aventureiro:[{attributes:['dexterity','presence'],minimum:16}],brutamontes:[{attributes:['strength'],minimum:15}],'carateca-homem-peixe':[{attributes:['strength'],minimum:15}],ciborgue:[{attributes:['constitution','wisdom'],minimum:16}],espadachim:[{attributes:['strength','dexterity'],minimum:15},{attributes:['presence'],minimum:15}],guerrilheiro:[{attributes:['strength','dexterity'],minimum:15},{attributes:['wisdom'],minimum:15}],lutador:[{attributes:['strength'],minimum:16}],ninja:[{attributes:['dexterity'],minimum:16}],'okama-kenpo':[{attributes:['strength','dexterity'],minimum:15},{attributes:['presence'],minimum:15}],rokushiki:[{attributes:['strength','dexterity'],minimum:15},{attributes:['constitution'],minimum:15}],samurai:[{attributes:['strength','dexterity'],minimum:15}]});
export function checkRequirements(system,requirements=[]) {
 return requirements.every(group=>group.attributes.some(id=>Number(system.attributes?.[id]?.base)>=group.minimum));
}
export const displayStyleName=name=>name==='Espadachim Revisado · Careca'?'Espadachim Revisado':name;
export function primaryStyle(system) {
 const styles=system.progression?.styles??[];
 return styles.find(style=>style.key===system.progression.primaryStyle)||[...styles].sort((a,b)=>b.levels-a.levels)[0]||null;
}
export function headerImage(system) {
 if(system.appearance?.wallpaper)return system.appearance.wallpaper;
 const style=primaryStyle(system);
 const key=style?.identifier||identifier(system.identity?.combatStyle||'default');
 const banner=classBannerArt(key);
 if(banner)return banner;
 if(style?.headerImage)return style.headerImage;
 const file=key.startsWith('carateca')?'carateca':key.startsWith('okama')?'okama':key;
 return `/systems/oprpg-native/theme/classes/${file||'default'}.webp`;
}
export function validateChoices(steps,choices,system) {
 const library=contentLibrary();
 const benefits=[];const projected=Object.fromEntries(Object.keys(ATTRIBUTES).map(id=>[id,system.attributes?.[id]?.base??10]));
 const projectedSkills=new Set(Object.entries(system.skills??{}).filter(([,skill])=>skill.proficient).map(([key])=>key));
 for(const step of steps) {
  const selected=choices[step.id]??automaticChoices(step)??[];
  integer(step.count,1,20,'Quantidade de escolhas');
  if(selected.length!==step.count)throw new Error(`Escolha ${step.count} opção(ões) em ${step.label}.`);
  if(!step.allowRepeat&&new Set(selected).size!==selected.length)throw new Error(`Opções repetidas em ${step.label}.`);
  for(const key of selected) {
   if(!step.options.includes(key))throw new Error(`Opção inválida em ${step.label}.`);
   if(step.kind==='attribute') {
    if(!Object.hasOwn(ATTRIBUTES,key))throw new Error('Atributo desconhecido.');
    if(step.maxPerOption&&selected.filter(entry=>entry===key).length>step.maxPerOption)throw new Error(`${ATTRIBUTES[key]} aceita no máximo ${step.maxPerOption} escolha(s) em ${step.label}.`);
    const amount=integer(step.amount,1,10,'Aumento');projected[key]+=amount;
    const master=step.id==='mestre-atributos'||step.id.endsWith('-master-attributes');
    const raised=master&&[...(system.progression?.receipts??[]).flatMap(receipt=>receipt.benefits??[]),...benefits].some(benefit=>benefit.kind==='trait'&&(benefit.key==='Limite 30: '+ATTRIBUTES[key]||step.id==='rokushiki-master-attributes'&&benefit.key==='Rokushiki · limite 30: '+ATTRIBUTES[key]));
    const eidetic=key==='wisdom'&&(system.identity?.species?.identifier==='valar'||system.identity?.species?.benefits?.includes('memoria-eidetica')||benefits.some(benefit=>benefit.kind==='trait'&&benefit.key==='racial-benefit:memoria-eidetica'));
    const cap=Math.max(step.cap||20,eidetic?22:0,key==='will'&&system.haki?.kingGift?26:0,raised?30:0);
    if(projected[key]>cap)throw new Error(`${ATTRIBUTES[key]} ultrapassa o limite ${cap}.`);
    benefits.push({kind:'attribute',key,amount});
   }else if(step.kind==='skill') {
    if(!Object.hasOwn(SKILLS,key))throw new Error('Perícia desconhecida.');
    if(projectedSkills.has(key))throw new Error(`${SKILLS[key].label} já possui proficiência. Escolha outra opção.`);
    benefits.push({kind:'skill',key,amount:1});
    projectedSkills.add(key);
   }else if(step.kind==='skillMultiplier'){
    if(!Object.hasOwn(SKILLS,key)||!projectedSkills.has(key))throw new Error('Escolha uma perícia em que já tenha proficiência.');
    if(![1.5,2].includes(step.amount))throw new Error('Multiplicador de proficiência inválido.');
    benefits.push({kind:'skillMultiplier',key,amount:step.amount});
   }else if(step.kind==='item')benefits.push({kind:'item',key,amount:1});
   else if(step.kind==='save'){if(!Object.hasOwn(ATTRIBUTES,key))throw new Error('Atributo desconhecido.');benefits.push({kind:'save',key,amount:1});}
   else if(step.kind==='trait')benefits.push({kind:'trait',key,amount:1});
   else throw new Error('Tipo de escolha desconhecido.');
  }
 }
 const paths=[...(system.progression?.receipts??[]).flatMap(r=>r.benefits??[]),...benefits].filter(b=>b.kind==='trait'&&b.key.startsWith('Caminho do ')).map(b=>'path:'+identifier(b.key));
 for(const benefit of benefits.filter(b=>b.kind==='item')) {
  const item=contentReference(benefit.key,library);
  const path=item?.system.tags?.find(tag=>tag.startsWith('path:'));
  if(path&&paths.length&&!paths.includes(path)&&!benefits.some(b=>b.key==='catalog:feature-rei-atirador-atirador-44')&&!system.progression?.styles?.some(s=>s.identifier==='atirador'&&s.levels>=11))throw new Error('A técnica não pertence ao caminho escolhido.');
 }
 const basicName=b=>{const item=b.kind==='trait'?library.find(item=>item.system.tags?.includes('basic-ability')&&identifier(item.name)===identifier(b.key)):b.kind==='item'?contentReference(b.key,library):null;return item?.system.tags?.includes('basic-ability')?(item.system.identifier||identifier(item.name)):null;};
 const oldBasic=(system.progression?.receipts??[]).flatMap(r=>r.benefits??[]).map(basicName).filter(Boolean);
 const newBasic=benefits.map(basicName).filter(Boolean);
 if(new Set([...oldBasic,...newBasic]).size<oldBasic.length+newBasic.length)throw new Error('Uma Habilidade Básica não pode ser escolhida novamente, incluindo a Inata (Jogador 2.1, p.38).');
 return benefits;
}
export function dependentChoices(steps,choices) {
 const library=contentLibrary();
 const rokushikiKit=(choices['rokushiki-kit']??[]).includes('Rokushiki · equipamento: arma marcial')?[{id:'rokushiki-weapon',label:'Arma marcial inicial',kind:'item',count:1,amount:1,cap:20,allowRepeat:false,options:library.filter(item=>item.type==='weapon'&&item.system.tags?.includes('weaponCategory:armas-marciais')).map(item=>item.uuid)}]:[];
 const equipment=(choices['guerrilheiro-kit']??[]).includes('Guerrilheiro · equipamento: 2 armas cortantes')?[{id:'guerrilheiro-blades',label:'Duas armas cortantes iniciais',kind:'item',count:2,amount:1,cap:20,allowRepeat:true,options:library.filter(item=>item.type==='weapon'&&item.system.tags?.includes('weaponCategory:armas-cortantes')).map(item=>item.uuid)}]:[];
 return [...rokushikiKit,...equipment,...steps.filter(step=>step.kind==='item').flatMap(step=>(choices[step.id]??automaticChoices(step)??[]).flatMap(key=>{
  const item=contentReference(key,library);
  const category=item?.flags?.['oprpg-native']?.cyborgAnimalCategory;
  if(category)return [{id:`${step.id}:${key}:animal`,label:'Melhoria Animal · traços',kind:'trait',count:category==='common'?3:category==='specific'?2:1,allowRepeat:false,options:ZOAN_TRAITS.filter(t=>t.category===category).map(t=>'Ciborgue · traço animal: '+t.id)}];
  return (item?.system.advancements??[]).map(child=>({...child,id:`${step.id}:${key}:${child.id}`}));
 }))];
}
export function levelSteps(system,style,{multiStyle=false,attributeModes={}}={}) {
 const library=contentLibrary();
 const styles=system.progression?.styles??[];const key=style.system.identifier||identifier(style.name);
 const existing=styles.find(entry=>entry.identifier===key);const first=styles.length===0;
 const current=first?0:styles.reduce((sum,entry)=>sum+entry.levels,0);
 const next=current+1;integer(next,1,20,'Nível de personagem');
 const styleLevel=(existing?.levels??0)+1;
 if(!first&&!existing) {
  if(!multiStyle)throw new Error('O Narrador precisa habilitar a regra opcional Multiestilo.');
  const requirements=style.system.multistyleRequirements?.length?style.system.multistyleRequirements:MULTISTYLE_REQUIREMENTS[key];
  if(!requirements)throw new Error('Configure os requisitos de Multiestilo deste estilo personalizado.');
  if(!checkRequirements(system,requirements))throw new Error('Os atributos não atendem aos pré-requisitos de Multiestilo (Jogador 2.1, p.113).');
 }
 const steps=(style.system.advancements??[]).filter(step=>(step.scope==='character'?next:styleLevel)===step.level&&(!step.initialOnly||first)).map(copy);
 if(key===SWORDSMAN&&styleLevel===1&&first){
  steps.push({id:'swordsman-favorite',label:'Arma favorita',kind:'trait',count:1,amount:1,allowRepeat:false,options:[...new Set(library.filter(item=>item.type==='weapon'&&item.system.tags?.includes('weaponCategory:armas-cortantes')).map(item=>'Espadachim · arma favorita: '+item.name))]});
  steps.push({id:'swordsman-starting-kit',label:'Equipamento inicial (receberá também 5d10 × 1.000 Bellys)',kind:'trait',count:1,amount:1,allowRepeat:false,options:['Espadachim · equipamento inicial: 2 sabres','Espadachim · equipamento inicial: 2 katanas']});
 }
 if(key==='black-leg'&&styleLevel>1&&blacklegMartial(system)){
  const martial=library.find(item=>item.system.identifier==='pernas-marciais'&&item.system.tags?.includes('style:black-leg'));
  if(!martial?.system.advancements?.length)throw new Error('Escolhas de expertise Black Leg indisponíveis.');
  steps.push({...copy(martial.system.advancements[0]),id:'blackleg-expertise-new-level',label:'Expertise marcial para este nível'});
 }
 if(next<=3) {
  const owned=(system.progression?.receipts??[]).flatMap(r=>r.benefits??[]);
  const available=library.filter(item=>item.system.tags?.includes('basic-ability')&&!owned.some(b=>b.kind==='item'&&contentReference(b.key,library)?.system.identifier===item.system.identifier||b.kind==='trait'&&identifier(b.key)===item.system.identifier));
  steps.push({id:`basic-ability-${next}`,label:'Habilidade Básica deste nível',kind:'item',count:1,options:available.map(item=>item.uuid),allowRepeat:false,amount:1,cap:20});
 }
 if(styleLevel===1&&style.system.skillProficiencies?.length){
  const count=first?(style.system.skillCount||2):1;
  steps.unshift({id:'style-skills',label:'Perícias do estilo',kind:'skill',count,options:filterAvailableSkillOptions(system,{kind:'skill',count,options:style.system.skillProficiencies}).options,allowRepeat:false,amount:1,cap:20});
 }
 const knownStyles=new Set([...styles.map(style=>style.identifier),key]);
 const ownedBenefits=(system.progression?.receipts??[]).flatMap(r=>r.benefits??[]);
 const paths=ownedBenefits.filter(b=>b.kind==='trait'&&b.key.startsWith('Caminho do ')).map(b=>'path:'+identifier(b.key));
 const shooterLevel=key==='atirador'?styleLevel:styles.find(s=>s.identifier==='atirador')?.levels??0;
 const standard=item=>['technique','auxiliary'].includes(item?.type)&&!item.flags?.['oprpg-native']?.rokushikiCore&&Object.hasOwn(TECHNIQUE_LEVELS,item.system.levelRequirement);
 if(knownStyles.size>1){
  // Multiestilo (p. 113): só as técnicas da tabela passam a seguir o nível total.
  for(let i=steps.length-1;i>=0;i--){
   const step=steps[i];
   if(step.kind==='item'&&step.options?.length&&step.options.every(ref=>standard(contentReference(ref,library))))steps.splice(i,1);
  }
 }
 if(key==='atirador'&&styleLevel===11){
  const missing=library.filter(i=>standard(i)&&i.uuid.startsWith('catalog:')&&i.system.tags?.includes('style:atirador')&&i.system.levelRequirement<next&&!ownedBenefits.some(b=>b.key===i.uuid)&&![...(system.parent?.items??[])].some(item=>item.type===i.type&&item.system.identifier===i.system.identifier));
  if(missing.length)steps.push({id:'rei-atirador-tecnicas',label:'Rei Atirador · técnicas dos dois caminhos',kind:'item',count:missing.length,options:missing.map(i=>i.uuid),amount:1,allowRepeat:false});
 }
 if(knownStyles.size>1||!['carateca-homem-peixe',SWORDSMAN,'black-leg','guerrilheiro','ciborgue','rokushiki'].includes(key))for(const type of ['technique','auxiliary']){
  if(type==='technique'&&!TECHNIQUE_LEVELS[next]||type==='auxiliary'&&![1,6,12].includes(next))continue;
  const eligible=library.filter(item=>item.type===type&&item.system.tags?.some(tag=>tag.startsWith('style:')&&knownStyles.has(tag.slice(6)))&&
   !item.flags?.['oprpg-native']?.rokushikiCore&&(type==='technique'?item.system.grade===TECHNIQUE_LEVELS[next]:item.system.levelRequirement===next)&&
   (!item.uuid.startsWith('catalog:')||standard(item))&&(shooterLevel>=11||!paths.length||!item.system.tags.some(tag=>tag.startsWith('path:'))||item.system.tags.some(tag=>paths.includes(tag))));
  const count=key==='atirador'&&shooterLevel>=11&&knownStyles.size===1?2:1;
  if(eligible.length)steps.push({id:`${type}-${next}`,label:type==='technique'?`Técnica de combate — ${TECHNIQUE_LEVELS[next]}º grau`:'Técnica auxiliar',kind:'item',count,options:eligible.map(item=>item.uuid),allowRepeat:false,amount:1,cap:20});
 }
 if(styleLevel===18&&['atirador','aventureiro','brutamontes','espadachim','lutador','ninja','okama-kenpo','samurai','guerrilheiro'].includes(key)){
  steps.push({id:'mestre-limites',label:'Dois atributos com limite 30',kind:'trait',count:2,amount:1,options:Object.values(ATTRIBUTES).map(label=>'Limite 30: '+label)},
   {id:'mestre-atributos',label:style.name+' · distribuir seis pontos',kind:'attribute',count:6,amount:1,options:Object.keys(ATTRIBUTES),cap:24,allowRepeat:true});
 }
 if(key==='guerrilheiro'){
  const owned=new Set((system.progression?.receipts??[]).flatMap(r=>r.benefits??[]).map(b=>b.key));
  for(const step of steps.filter(step=>/^guerrilheiro-(apt|special)-/.test(step.id)))step.options=step.options.filter(key=>!owned.has(key));
  const choice=(id,label,kind,count,options,extra={})=>steps.push({id,label,kind,count,options,amount:1,cap:20,allowRepeat:false,...extra});
  const weaponTypes=library.filter(item=>item.type==='weapon'&&!item.system.identifier?.includes('corporal')&&!item.system.tags?.some(tag=>tag.startsWith('style:')));
  if(styleLevel===1&&first){choice('guerrilheiro-favorite','Arma favorita','trait',1,[...weaponTypes.map(item=>'Guerrilheiro · arma favorita: '+item.name),'Guerrilheiro · arma favorita: Corporal']);choice('guerrilheiro-kit','Equipamento inicial (+5d10 × 1.000 Bellys)','trait',1,['Guerrilheiro · equipamento: 2 pistolas','Guerrilheiro · equipamento: 1 mosquete','Guerrilheiro · equipamento: 2 armas cortantes']);}
  if(styleLevel===11){choice('guerrilheiro-supreme-type','Tipo de arma da Aptidão Suprema','trait',1,weaponTypes.map(item=>'Guerrilheiro · arma suprema: '+item.system.identifier));choice('guerrilheiro-supreme-effects','Três efeitos da Aptidão Suprema','trait',3,Object.keys(effectNames).map(key=>'Guerrilheiro · efeito supremo: '+key));}
  if([5,9,12].includes(styleLevel)){
   const eligible=library.filter(item=>item.type==='training'&&item.system.training&&(repeatableTraining(item)||!owned.has(item.uuid)&&![...(system.parent?.items??[])].some(known=>known.type==='training'&&known.system.identifier===item.system.identifier&&['learned','inProgress'].includes(known.system.training?.state)))&&(/p\.(?:177|178|179|180|183|184|185|186)\b/.test(item.system.source??'')||/pp\.183/.test(item.system.source??''))&&checkRequirements(system,item.system.training.requirements));
   choice('guerrilheiro-training','Aprendizado Impetuoso · sem PT ou tempo','item',1,eligible.map(item=>item.uuid));
  }
 }
 if(key==='ciborgue'){
  const owned=(system.parent?.items??[]),benefits=(system.progression?.receipts??[]).flatMap(r=>r.benefits??[]);
  for(const step of steps.filter(s=>s.id.startsWith('cyborg-mod-')||s.id.startsWith('cyborg-tech-')))step.options=step.options.filter(ref=>{const item=contentReference(ref,library),flag=item?.flags?.['oprpg-native'];return !owned.some(old=>flag?.cyborgModification?old.flags?.['oprpg-native']?.cyborgModification===flag.cyborgModification:old.flags?.['oprpg-native']?.cyborgTechnology===flag?.cyborgTechnology)&&!benefits.some(b=>b.key===ref);});
  const choice=(id,label,kind,count,options,extra={})=>steps.push({id,label,kind,count,options,amount:1,cap:20,allowRepeat:false,...extra});
  if(styleLevel===1&&first)choice('cyborg-favorite','Arma favorita','trait',1,['Canhão / Bazuca','Escopeta','Metralhadora'].map(name=>'Ciborgue · arma favorita: '+name));
  if(styleLevel===6){choice('cyborg-assimilated','Arma Assimilada · modelo','trait',1,library.filter(i=>i.type==='weapon'&&!i.system.tags?.some(t=>t.startsWith('style:'))).map(i=>'Ciborgue · arma assimilada: '+i.system.identifier));choice('cyborg-element','Arma Assimilada · elemento','trait',1,['lightning','energy','fire','cold','thunder'].map(k=>'Ciborgue · elemento: '+k));}
  if(styleLevel===18){choice('cyborg-master-limits','Dois atributos com limite 30','trait',2,Object.values(ATTRIBUTES).map(label=>'Limite 30: '+label));choice('cyborg-master-attributes','Mestre Ciborgue · seis pontos','attribute',6,Object.keys(ATTRIBUTES),{allowRepeat:true,cap:24});}
 }
 if(key==='rokushiki')rokushikiChoices(system,styleLevel,first,library,steps);
 const originalSteps=swordsmanChoices(steps,system,key,styleLevel);
 return {first,next,styleLevel,key,existing,originalSteps,...advancementModes(system,originalSteps,attributeModes),techniqueGrade:TECHNIQUE_LEVELS[next]??null,auxiliaryChoice:[1,6,12].includes(next)};
}
export function levelPlan(system,style,choices,{multiStyle=false,hpRoll,hpMethod='record',attributeModes={}}={}) {
 const info=levelSteps(system,style,{multiStyle,attributeModes});
 const baseDie=system.training?.forcedHitDie??style.system.hitDie,die=integer(basicHitDie(system,baseDie),6,12,'Dado de Vida');
 if(![6,8,10,12].includes(die))throw new Error('Dado de Vida inválido.');
 if(!['record','roll','average'].includes(hpMethod))throw new Error('Método de PV desconhecido.');
 const roll=info.first?die:hpMethod==='average'?Math.floor(die/2)+1:integer(hpRoll,1,die,'Resultado do Dado de Vida');
 const dependent=dependentChoices(info.steps,choices),extra=advancementModes(system,dependent,attributeModes);
 for(const id of Object.keys(attributeModes))if(![...info.originalSteps,...dependent].some(step=>step.id===id&&['attribute','skill','skillMultiplier'].includes(step.kind)))throw new Error('Esse aumento de atributo não pertence ao nível atual.');
 const benefits=validateChoices([...info.steps,...extra.steps],choices,system);
 if(baseDie===12&&basicHitDie(system,10)===12)benefits.push({kind:'trait',key:'Quebrador de Regras · PV adicional',amount:1});
 info.pending.push(...extra.pending);info.swapped.push(...extra.swapped);
 if(usedBasicReplacements(system)+info.swapped.length>2)throw new Error('Só é possível trocar AVA por HB duas vezes.');
 for(const id of info.swapped)benefits.push({kind:'trait',key:'AVA trocado por HB',amount:1});
 if(info.first)for(const key of style.system.saveProficiencies??[]) {
  if(!Object.hasOwn(ATTRIBUTES,key))throw new Error('Salvaguarda desconhecida.');benefits.push({kind:'save',key,amount:1});
 }
 const styles=copy(system.progression?.styles??[]);
 if(info.existing)styles.find(entry=>entry.key===info.existing.key).levels++;
 else styles.push({key:info.key,identifier:info.key,name:style.name,uuid:style.uuid||'',levels:1,hitDie:die,headerImage:style.system.headerImage||'',equipmentProficiencies:style.system.equipmentProficiencies??[]});
 return {...info,styles,benefits,die,hpRoll:roll,pt:info.next<=10&&info.next%2===0?3:0};
}
export const repeatableTraining=item=>Boolean(item.system.training?.repeatable||item.system.origin==='official'&&item.system.identifier==='genialidade-inusitada');
export const GENIALIDADE_TABLE={1:{cost:1,days:5},2:{cost:1,days:5},3:{cost:2,days:10},4:{cost:2,days:10},5:{cost:2,days:10},6:{cost:3,days:15},7:{cost:3,days:15}};
export function genialidadePlan(options={}){
 const kind=options?.genialidadeKind==='point'?'point':'technique';
 const maxGrade=kind==='point'?5:7;
 const rawGrade=options?.genialidadeGrade;
 const grade=rawGrade===undefined||rawGrade===null||rawGrade===''?1:Number(rawGrade);
 if(!Number.isInteger(grade)||grade<1||grade>maxGrade)throw new Error(kind==='point'?'Escolha um Point entre o 1º e o 5º nível.':'Escolha uma Técnica entre o 1º e o 7º Grau.');
 const family=kind==='point'?'fruit':(options?.genialidadeFamily==='fruit'?'fruit':'combat');
 const fruitOrigin=family==='fruit'&&(options?.genialidadeFruitId||options?.genialidadeFruitName||options?.genialidadeFruitCategory)
  ?{originFruitId:String(options.genialidadeFruitId||''),originFruitName:String(options.genialidadeFruitName||''),category:String(options.genialidadeFruitCategory||'')}
  :{};
 return {kind,grade,family,...GENIALIDADE_TABLE[grade],...fruitOrigin};
}
export function trainingQuote(system,training,learned=[],{creation=false,tutor=false,partner=false,genialidadeKind,genialidadeGrade,genialidadeFamily,genialidadeFruitId,genialidadeFruitName,genialidadeFruitCategory}={}) {
 const data=training.system.training; if(!data)throw new Error('Treinamento sem configuração de aprendizado.');
 if(!repeatableTraining(training)&&learned.some(item=>item.system.identifier===training.system.identifier&&['learned','inProgress'].includes(item.system.training?.state)))throw new Error('Treinamento já aprendido ou em andamento.');
 const lineage=system.identity?.species?.identifier||identifier(system.identity?.species?.name||'');
 const ancestors=system.identity?.species?.ancestries??[];
 if(data.species?.length&&!data.species.includes(lineage)&&!data.species.some(id=>ancestors.includes(id)))throw new Error('Este treinamento exige a espécie indicada ou um mestiço dela.');
 const genialidade=training.system.identifier==='genialidade-inusitada'?genialidadePlan({genialidadeKind,genialidadeGrade,genialidadeFamily,genialidadeFruitId,genialidadeFruitName,genialidadeFruitCategory}):null;
 let cost=genialidade?genialidade.cost:data.cost,days=genialidade?genialidade.days:data.days,ignoreRequirements=false,tutorRequired=data.tutorRequired;const sources=[];
 for(const item of learned.filter(item=>item.system.training?.state==='learned'))for(const rule of item.system.training.modifiers??[]) {
  if(rule.target!==training.system.identifier)continue;
  if(rule.cost!==null&&rule.cost!==undefined)cost=Math.min(cost,rule.cost);
  if(rule.days!==null&&rule.days!==undefined)days=Math.min(days,rule.days);
  ignoreRequirements||=rule.ignoreRequirements;tutorRequired=tutorRequired&&!rule.ignoreTutor;sources.push(item.name);
 }
 const family=id=>['anoes','celestiais','gigantes','humanos','lunarianos','minks','povo-do-mar'].find(root=>id===root||id.startsWith(root+'-'))??id;
 const lists=[...new Set(ancestors.map(family))];
 if(data.species?.length&&(system.identity?.species?.mixed||lineage.startsWith('mestico-'))&&lists.length>1&&learned.some(item=>['learned','inProgress'].includes(item.system.training?.state)&&item.system.training?.species?.some(id=>data.species.some(target=>family(target)===family(id)))))throw new Error('O mestiço já escolheu um treinamento desta espécie (Jogador 2.1, p.27).');
 if(!ignoreRequirements&&!checkRequirements(system,data.requirements))throw new Error('Atributos insuficientes para o treinamento.');
 if(!ignoreRequirements&&data.manualRequirement&&!creation)throw new Error(`Requisito exige conferência do Narrador: ${data.manualRequirement}`);
 if(!creation&&tutorRequired&&!tutor)throw new Error('Este treinamento exige um tutor.');
 if(partner&&(tutorRequired||tutor||creation))throw new Error('Parceiro de Treino requer treino sem tutor obrigatório; escolha apenas uma forma de auxílio e não use na dispensa da criação.');
 if(creation){days=0;tutorRequired=false;}else if(tutor&&!tutorRequired||partner)days=Math.ceil(days/2);
 if(partner)sources.push('Parceiro de Treino · Sem Profissão');
 integer(cost,0,100,'Custo em PT');integer(days,0,10000,'Dias de treino');
 const commonAvailable=Math.max(0,Number(system.training?.points??0));
 const available=availableTrainingPoints(system.training);
 if(available<cost)throw new Error('Pontos de Treinamento insuficientes.');
 const commonSpend=Math.min(commonAvailable,cost);
 const additionalSpend=Math.max(0,cost-commonSpend);
 return {cost,commonSpend,additionalSpend,days,ignoreRequirements,tutorRequired,sources,...(genialidade?{genialidade}:{})};
}
// Derived values are rebuilt from source + receipts on every preparation; never compound bonuses.
export function advancementBenefits(system) {
 const benefits=(system.progression?.receipts??[]).flatMap(receipt=>receipt.benefits??[]);
 return {attributeBonuses:Object.fromEntries(Object.keys(ATTRIBUTES).map(id=>[id,benefits.filter(b=>b.kind==='attribute'&&b.key===id&&!b.integrated).reduce((sum,b)=>sum+b.amount,0)])),skills:new Set(benefits.filter(b=>b.kind==='skill').map(b=>b.key)),saves:new Set(benefits.filter(b=>b.kind==='save').map(b=>b.key))};
}
export function hitDicePools(system) {
 const styles=system.progression?.styles??[];const spent=system.training?.spentHitDice??{};
 return [...new Set(styles.map(s=>s.hitDie))].map(faces=>{const max=styles.filter(s=>s.hitDie===faces).reduce((sum,s)=>sum+s.levels,0);return {faces,max,available:Math.max(0,max-(spent[faces]??0))};});
}
export function progressionHP(system) {
 const receipts=system.progression?.receipts??[];const levels=receipts.filter(receipt=>receipt.kind==='level');
 const legacy=receipts.find(receipt=>receipt.kind==='legacy');
 if(!levels.length&&!legacy)return null;
 const racial=receipts.filter(receipt=>receipt.kind==='species').reduce((sum,r)=>sum+r.baseHP,0);
 return Math.max(0,racial+(legacy?.baseHP??0)+levels.reduce((sum,r)=>sum+r.hpRoll+(r.benefits??[]).filter(b=>b.key==='Quebrador de Regras · PV adicional').reduce((n,b)=>n+b.amount,0),0)+(levels.length+(legacy?.level??0))*Math.max(1,attributeModifier(system.attributes.constitution.base)));
}
