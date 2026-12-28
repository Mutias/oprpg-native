import {DAMAGE_TYPES} from './engine.mjs';
import {CONDITIONS} from './conditions.mjs';
import {activeItemRules} from './item-rules.mjs';
import {karateTrait} from './karate-rules.mjs';
import {blacklegEffect} from './blackleg-rules.mjs';
import {hakiEffect,hakiShieldTypes} from './haki-rules.mjs';
import {masteryEffect,masteryParameter,masteryTrait} from './mastery-rules.mjs';
import {cyborgEffect} from './cyborg-rules.mjs';
import {fruitMitigation} from './fruit-effects.mjs';
import {expandedMasteryMitigation,masteryStatuses} from './mastery-expanded-rules.mjs';
import {individualityImmunities} from './individuality-rules.mjs';
import {hasLearnedTraining} from './training-catalog-rules.mjs';
import {underwaterContext} from './mechanics.mjs';

const ptBR=new Intl.Collator('pt-BR',{sensitivity:'base',numeric:true});

export const CONDITION_IMMUNITY_MAP=Object.freeze({...CONDITIONS,surprised:'Surpreso'});

export const WEAPON_CATEGORIES=Object.freeze([
  'Armas Cortantes',
  'Armas Marciais',
  'Armas de Fogo',
  'Armas Especiais',
  'Armas de Navio',
  'Dials',
  'Clima-Tact',
  'Lançador de Arpão'
]);

export const WEAPON_CATALOG_GROUPS=Object.freeze([
  {label:'Cortantes',items:Object.freeze(['Adaga/Kunai','Daito Katana','Espada Montante','Katana','Kogatana','Machado','Machado Grande','Nodachi','Rapieira','Sabre','Shikomizue'])},
  {label:'Marciais',items:Object.freeze(['Bastão','Kanabo/Tacape','Luva de Ferro','Nunchaku','Par de Tonfas'])},
  {label:'De Fogo',items:Object.freeze(['Canhão/Bazuca','Escopeta','Metralhadora','Mosquete','Pistola'])},
  {label:'Especiais',items:Object.freeze(['Arco/Estilingue','Chicote','Dinamite','Escudo de Ferro','Foice','Lança','Mangual','Martelo de Guerra','Naginata/Alabarda','Shuriken','Tridente','Zarabatana'])}
]);

export const PROFESSION_TOOL_PROFICIENCIES=Object.freeze([
  'Ferramentas de Adestrador',
  'Ferramentas de Arqueólogo',
  'Ferramentas de Botânico',
  'Ferramentas de Caçador de Recompensas',
  'Ferramentas de Carpinteiro',
  'Ferramentas de Cientista',
  'Ferramentas de Contrabandista',
  'Ferramentas de Cozinheiro',
  'Ferramentas de Engenheiro',
  'Ferramentas de Espião',
  'Ferramentas de Farmacêutico',
  'Ferramentas de Ferreiro',
  'Ferramentas de Informante',
  'Ferramentas de Inventor',
  'Ferramentas de Jornalista',
  'Ferramentas de Médico',
  'Ferramentas de Músico',
  'Ferramentas de Navegador',
  'Ferramentas de Psiquiatra',
  'Ferramentas de Timoneiro'
]);

export const COMMON_TOOL_PROFICIENCIES=Object.freeze([
  'Kit Médico',
  'Kit de Primeiros Socorros',
  'Kit de Arrombamento',
  'Kit de Construção',
  'Kit de Falsificação',
  'Kit de Disfarce',
  'Kit de Venenos',
  'Kit de Herbalismo',
  'Instrumento Musical',
  'Instrumentos de Navegação'
]);

export const SENSE_METER_PRESETS=Object.freeze([1.5,3,6,9,12,15,18,24,30,36,60]);

export const RANGED_SENSES=Object.freeze([
  {id:'darkvision',label:'Visão no Escuro',defaultMeters:18},
  {id:'blindsight',label:'Percepção às Cegas',defaultMeters:9},
  {id:'tremorsense',label:'Sentido Sísmico',defaultMeters:9},
  {id:'truesight',label:'Visão Verdadeira',defaultMeters:12},
  {id:'echolocation',label:'Ecolocalização',defaultMeters:9},
  {id:'heatvision',label:'Visão de Calor',defaultMeters:6},
  {id:'nightvision',label:'Visão Noturna',defaultMeters:18}
]);

export const KEEN_SENSES=Object.freeze([
  {id:'keenHearing',label:'Audição Aguçada'},
  {id:'keenSmell',label:'Faro Aguçado'},
  {id:'keenSight',label:'Visão Aguçada'}
]);

export function formatMeters(value){
  const num=Number(value??0);
  if(!Number.isFinite(num)||num<=0)return '0 m';
  return `${new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(num)} m`;
}

const WEAPON_ALIASES=Object.freeze({
  'machado pequeno':'Machado',
  'canhao/bazuca':'Canhão/Bazuca',
  'arco':'Arco/Estilingue',
  'estilingue':'Arco/Estilingue'
});

const CONDITION_ALIASES=Object.freeze({
  surpreso:'surprised',
  surprised:'surprised'
});

export function normalizeProficiencyKey(text){
  return String(text??'')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'')
    .toLowerCase()
    .replace(/\s*\/\s*/g,'/')
    .replace(/\s+/g,' ')
    .trim();
}

export function normalizeConditionImmunityKey(key){
  const raw=String(key??'').trim();
  if(!raw)return '';
  const norm=normalizeProficiencyKey(raw);
  if(CONDITION_ALIASES[norm])return CONDITION_ALIASES[norm];
  if(Object.hasOwn(CONDITION_IMMUNITY_MAP,raw))return raw;
  const byLabel=Object.entries(CONDITION_IMMUNITY_MAP).find(([,label])=>normalizeProficiencyKey(label)===norm);
  return byLabel?byLabel[0]:raw;
}

export function splitCompoundProficiencies(entries){
  const out=[],seen=new Set();
  for(const entry of entries??[]){
    const parts=String(entry??'').split(/\s*,\s*|\s+e\s+/i);
    for(const raw of parts){
      const cleaned=raw.replace(/\s*\/\s*/g,'/').replace(/\s+/g,' ').trim();
      if(!cleaned)continue;
      const key=normalizeProficiencyKey(cleaned);
      if(!key||seen.has(key))continue;
      seen.add(key);
      out.push(cleaned);
    }
  }
  return out;
}

function addAuto(map,key,label,source){
  if(!key||!label)return;
  const existing=map.get(key);
  if(existing){
    if(source&&!existing.sources.includes(source))existing.sources.push(source);
    return;
  }
  map.set(key,{label,sources:source?[source]:[]});
}

function resolveCanonicalWeaponLabel(text){
  const cleaned=String(text??'').replace(/\s*\/\s*/g,'/').replace(/\s+/g,' ').trim();
  const key=normalizeProficiencyKey(cleaned);
  return WEAPON_ALIASES[key]??cleaned;
}

function safeCall(fn,fallback){
  try{return fn();}catch{return fallback;}
}

function buildCategory(autoMap,manualList,keyFn,labelFn){
  const cleanManual=[];
  const manualSet=new Set();
  for(const raw of manualList??[]){
    const value=String(raw??'').trim();
    if(!value)continue;
    const key=keyFn(value);
    if(!key||manualSet.has(key))continue;
    manualSet.add(key);
    cleanManual.push(value);
  }
  const displayMap=new Map();
  const tooltipEntries=[];
  for(const [key,entry] of autoMap){
    const label=labelFn(key,entry.label);
    displayMap.set(key,label);
    tooltipEntries.push({label,text:entry.sources.length?`${label} (${entry.sources.join(', ')})`:label});
  }
  for(const value of cleanManual){
    const key=keyFn(value);
    if(displayMap.has(key))continue;
    const label=labelFn(key,value);
    displayMap.set(key,label);
    tooltipEntries.push({label,text:`${label} (Manual)`});
  }
  const display=[...displayMap.values()].sort((a,b)=>ptBR.compare(a,b));
  tooltipEntries.sort((a,b)=>ptBR.compare(a.label,b.label));
  return {autoMap,manualList:cleanManual,manualSet,display,tooltipEntries};
}

export function collectSensesData(actor){
  const system=actor?.system??{};
  const raw=actor?.toObject?.()?.system??system;
  const autoRanged=new Map();
  const autoKeen=new Map();
  const addRanged=(id,meters,source)=>{
    const m=Number(meters??0);
    if(!Number.isFinite(m)||m<=0)return;
    const existing=autoRanged.get(id);
    if(existing){
      if(m>existing.meters)existing.meters=m;
      if(source&&!existing.sources.includes(source))existing.sources.push(source);
      return;
    }
    autoRanged.set(id,{meters:m,sources:source?[source]:[]});
  };
  const addKeen=(id,label,source)=>{
    const existing=autoKeen.get(id);
    if(existing){
      if(source&&!existing.sources.includes(source))existing.sources.push(source);
      return;
    }
    autoKeen.set(id,{label,sources:source?[source]:[]});
  };

  const presence=safeCall(()=>hakiEffect(actor,'perceber-presenca'),null);
  if(presence)addRanged('blindsight',Number(presence.flags?.['oprpg-native']?.haki?.range||6),'Haki · Perceber Presença');

  const truePerception=safeCall(()=>masteryEffect(actor,'percepcao-verdadeira'),null);
  if(truePerception)addRanged('blindsight',Number(safeCall(()=>masteryParameter(actor,'percepcao-verdadeira','range',15),15)||15),'Maestria · Percepção Verdadeira');

  if(system.fruit?.category==='zoan'||(system.fruit?.consumed??[]).some(c=>c.category==='zoan')){
    const traits=new Set(system.fruit.traits??[]);
    const transformed=['hybrid','animal'].includes(system.fruit.form);
    if(traits.has('visao-noturna'))addRanged('nightvision',18,'Akuma no Mi · Zoan');
    if(transformed&&traits.has('percepcao-as-cegas'))addRanged('blindsight',6,'Akuma no Mi · Zoan');
    if(transformed&&traits.has('eco-localizacao'))addRanged('echolocation',9,'Akuma no Mi · Zoan');
    if(traits.has('audicao-agucada'))addKeen('keenHearing','Audição Aguçada','Akuma no Mi · Zoan');
    if(traits.has('faro-agucado'))addKeen('keenSmell','Faro Aguçado','Akuma no Mi · Zoan');
    if(traits.has('visao-agucada'))addKeen('keenSight','Visão Aguçada','Akuma no Mi · Zoan');
  }

  if(safeCall(()=>cyborgEffect(actor,'vision'),null)){
    addRanged('heatvision',6,'Ciborgue · Visão Adaptável');
    addRanged('nightvision',18,'Ciborgue · Visão Adaptável');
  }

  const manualConfig=raw.referenceTraits?.sensesConfig??{};
  const customText=String(raw.referenceTraits?.senses??'').trim();

  const display=[];
  const tooltipEntries=[];
  const seenKeys=new Set();

  for(const def of RANGED_SENSES){
    const auto=autoRanged.get(def.id);
    const manualM=Number(manualConfig[def.id]??0)||0;
    const autoM=auto?.meters??0;
    const effective=Math.max(autoM,manualM);
    if(effective<=0)continue;
    const text=`${def.label} ${formatMeters(effective)}`;
    const sources=[];
    if(auto?.sources?.length)sources.push(...auto.sources.map(s=>`${s}: ${formatMeters(autoM)}`));
    if(manualM>0)sources.push(`Manual: ${formatMeters(manualM)}`);
    display.push(text);
    tooltipEntries.push({label:text,text:sources.length?`${text} (${sources.join(', ')})`:text});
    seenKeys.add(normalizeProficiencyKey(def.label));
    seenKeys.add(normalizeProficiencyKey(text));
  }

  for(const def of KEEN_SENSES){
    const auto=autoKeen.get(def.id);
    const isManual=Boolean(manualConfig[def.id]);
    if(!auto&&!isManual)continue;
    const sources=[];
    if(auto?.sources?.length)sources.push(...auto.sources);
    if(isManual)sources.push('Manual');
    display.push(def.label);
    tooltipEntries.push({label:def.label,text:sources.length?`${def.label} (${sources.join(', ')})`:def.label});
    seenKeys.add(normalizeProficiencyKey(def.label));
  }

  if(customText){
    for(const part of customText.split(/\s*[;,]\s*/).map(s=>s.trim()).filter(Boolean)){
      const key=normalizeProficiencyKey(part);
      if(!key||seenKeys.has(key))continue;
      seenKeys.add(key);
      display.push(part);
      tooltipEntries.push({label:part,text:`${part} (Anotação)`});
    }
  }

  return {autoRanged,autoKeen,manualConfig,customText,display,tooltipEntries};
}

export function collectProficiencyAndResistanceData(actor){
  const system=actor?.system??{};
  const raw=actor?.toObject?.()?.system??system;
  const items=[...(actor?.items??[])];
  const rules=safeCall(()=>activeItemRules(system,items),[]);

  // 1. Armas
  const weaponAuto=new Map();
  for(const style of system.progression?.styles??[]){
    const source=style?.name?`Estilo: ${style.name}`:'Estilo';
    for(const part of splitCompoundProficiencies(style?.equipmentProficiencies??[])){
      const label=resolveCanonicalWeaponLabel(part);
      addAuto(weaponAuto,normalizeProficiencyKey(label),label,source);
    }
  }
  for(const rule of rules){
    if(rule.kind!=='weaponProficiency'||!rule.key)continue;
    const label=resolveCanonicalWeaponLabel(rule.key);
    addAuto(weaponAuto,normalizeProficiencyKey(label),label,rule.source||'Característica');
  }
  const weapons=buildCategory(
    weaponAuto,
    raw.referenceTraits?.weapons??[],
    val=>normalizeProficiencyKey(resolveCanonicalWeaponLabel(val)),
    (_key,label)=>label
  );

  // 2. Ferramentas
  const toolAuto=new Map();
  for(const item of items){
    if(item?.type!=='profession')continue;
    if(item.system?.identifier!=='sem-profissao'&&item.name){
      const toolLabel=`Ferramentas de ${item.name}`;
      addAuto(toolAuto,normalizeProficiencyKey(toolLabel),toolLabel,`Profissão: ${item.name}`);
    }
    for(const extra of item.system?.profession?.tools??[]){
      const label=String(extra??'').trim();
      if(label)addAuto(toolAuto,normalizeProficiencyKey(label),label,`Profissão: ${item.name}`);
    }
  }
  const tools=buildCategory(
    toolAuto,
    raw.referenceTraits?.tools??[],
    val=>normalizeProficiencyKey(val),
    (_key,label)=>label
  );

  // 3. Resistências
  const resistAuto=new Map();
  if(safeCall(()=>karateTrait(actor,'shield'),false)){
    for(const type of ['bludgeoning','slashing','piercing']){
      addAuto(resistAuto,type,DAMAGE_TYPES[type]??type,'Carateca Homem-Peixe');
    }
  }
  if(safeCall(()=>blacklegEffect(actor,'diable'),false)){
    addAuto(resistAuto,'fire',DAMAGE_TYPES.fire,'Diable Jambe');
  }
  if(safeCall(()=>underwaterContext(system).submerged,false)){
    addAuto(resistAuto,'fire',DAMAGE_TYPES.fire,'Submerso');
  }
  for(const rule of rules){
    if(rule.kind!=='resistance'||!rule.key)continue;
    addAuto(resistAuto,rule.key,DAMAGE_TYPES[rule.key]??rule.key,rule.source||'Característica');
  }
  const fruitMit=safeCall(()=>fruitMitigation(actor,{},{resistances:[],immunities:[]}),{resistances:[],immunities:[]});
  for(const type of fruitMit.resistances??[]){
    addAuto(resistAuto,type,DAMAGE_TYPES[type]??type,'Akuma no Mi');
  }
  const masteryMit=safeCall(()=>expandedMasteryMitigation(actor,{},{resistances:[],immunities:[]}),{resistances:[],immunities:[]});
  const masteryResLabel=type=>{
    if(safeCall(()=>masteryEffect(actor,'corpo-forjado-labareda'),null)&&type!=='true')return 'Deus do Fogo · Corpo Forjado: Labareda';
    if(safeCall(()=>masteryEffect(actor,'furia'),null)&&!['psychic','true'].includes(type))return 'Bárbaro · Fúria';
    if(safeCall(()=>masteryEffect(actor,'lanca-e-escudo'),null)&&!['psychic','true'].includes(type))return 'Ryusoken · Lança e Escudo';
    if(safeCall(()=>masteryTrait(actor,'danca-dos-8-impactos'),null)&&type==='bludgeoning')return 'Hasshoken · Dança dos 8 Impactos';
    return 'Maestria';
  };
  const masteryImmLabel=type=>{
    if(safeCall(()=>masteryEffect(actor,'corpo-forjado-labareda'),null)&&!['thunder','psychic','true'].includes(type))return 'Deus do Fogo · Corpo Forjado: Labareda';
    if(safeCall(()=>masteryTrait(actor,'danca-dos-8-impactos'),null)&&type==='thunder')return 'Hasshoken · Dança dos 8 Impactos';
    return 'Maestria';
  };
  for(const type of masteryMit.resistances??[]){
    addAuto(resistAuto,type,DAMAGE_TYPES[type]??type,masteryResLabel(type));
  }
  if((system.haki?.shield??0)>0){
    for(const type of safeCall(()=>hakiShieldTypes(actor),[])){
      addAuto(resistAuto,type,DAMAGE_TYPES[type]??type,'Haki · Endurecimento Defensivo');
    }
  }
  const resistances=buildCategory(
    resistAuto,
    raw.damageMitigation?.resistances??[],
    val=>val,
    (key,label)=>DAMAGE_TYPES[key]??label
  );

  // 4. Imunidades (dano + condições)
  const damageImmAuto=new Map();
  if(safeCall(()=>hasLearnedTraining(actor,'leao-da-lua'),false)){
    addAuto(damageImmAuto,'lightning',DAMAGE_TYPES.lightning,'Treinamento · Leão da Lua');
  }
  for(const type of fruitMit.immunities??[]){
    addAuto(damageImmAuto,type,DAMAGE_TYPES[type]??type,'Akuma no Mi');
  }
  for(const type of masteryMit.immunities??[]){
    addAuto(damageImmAuto,type,DAMAGE_TYPES[type]??type,masteryImmLabel(type));
  }
  if(safeCall(()=>masteryParameter(actor,'all-might','fallingImmunity',0),0)>0){
    addAuto(damageImmAuto,'falling','Dano de Queda','Armamento Máximo · All Might');
  }
  if(safeCall(()=>Boolean(masteryTrait(actor,'wire-fu'))&&system.vitality?.value>system.vitality?.max/2&&!['restrained','grappled','stunned','paralyzed','unconscious','petrified'].some(s=>actor.statuses?.has(s))&&masteryParameter(actor,'wire-fu','fallingImmunity',1)>0,false)){
    addAuto(damageImmAuto,'falling','Dano de Queda','Kung Fu · Wire Fu');
  }
  const damageImmunities=buildCategory(
    damageImmAuto,
    raw.damageMitigation?.immunities??[],
    val=>val,
    (key,label)=>DAMAGE_TYPES[key]??label
  );

  const condImmAuto=new Map();
  for(const status of safeCall(()=>individualityImmunities(actor),[])){
    const key=normalizeConditionImmunityKey(status);
    if(key)addAuto(condImmAuto,key,CONDITION_IMMUNITY_MAP[key]??key,'Singularidade');
  }
  if(safeCall(()=>Boolean(masteryTrait(actor,'danca-dos-8-impactos')),false)){
    addAuto(condImmAuto,'stunned',CONDITION_IMMUNITY_MAP.stunned,'Hasshoken · Dança dos 8 Impactos');
    addAuto(condImmAuto,'shaken',CONDITION_IMMUNITY_MAP.shaken,'Hasshoken · Dança dos 8 Impactos');
  }
  if(safeCall(()=>Boolean(masteryEffect(actor,'percepcao-verdadeira')),false)){
    addAuto(condImmAuto,'blinded',CONDITION_IMMUNITY_MAP.blinded,'Lâmina Cega · Percepção Verdadeira');
    addAuto(condImmAuto,'surprised',CONDITION_IMMUNITY_MAP.surprised,'Lâmina Cega · Percepção Verdadeira');
  }
  if(safeCall(()=>Boolean(masteryEffect(actor,'furia')),false)){
    const sample=Object.keys(CONDITIONS);
    const kept=safeCall(()=>masteryStatuses(actor,new Set(sample)),new Set(sample));
    for(const status of sample)if(!kept.has(status))addAuto(condImmAuto,status,CONDITION_IMMUNITY_MAP[status]??status,'Bárbaro · Fúria');
  }
  for(const rule of rules){
    if(rule.kind!=='conditionImmunity'||!(rule.value>0)||!rule.key)continue;
    const key=normalizeConditionImmunityKey(rule.key);
    if(key)addAuto(condImmAuto,key,CONDITION_IMMUNITY_MAP[key]??key,rule.source||'Característica');
  }
  const conditionImmunities=buildCategory(
    condImmAuto,
    (raw.damageMitigation?.conditionImmunities??[]).map(normalizeConditionImmunityKey).filter(Boolean),
    val=>normalizeConditionImmunityKey(val),
    (key,label)=>CONDITION_IMMUNITY_MAP[key]??label
  );

  const combinedImmMap=new Map();
  const combinedImmTooltips=[];
  for(const entry of [...damageImmunities.tooltipEntries,...conditionImmunities.tooltipEntries]){
    const k=normalizeProficiencyKey(entry.label);
    if(!combinedImmMap.has(k)){
      combinedImmMap.set(k,entry.label);
      combinedImmTooltips.push(entry);
    }
  }
  const combinedImmDisplay=[...combinedImmMap.values()].sort((a,b)=>ptBR.compare(a,b));
  combinedImmTooltips.sort((a,b)=>ptBR.compare(a.label,b.label));

  const senses=collectSensesData(actor);

  const summaryRows=[
    {
      id:'weapons',
      icon:'fa-khanda',
      label:'Armas',
      value:weapons.display.join(', '),
      empty:weapons.display.length===0,
      emptyLabel:'Nenhuma',
      title:weapons.tooltipEntries.map(e=>e.text).join(' · ')
    },
    {
      id:'resistances',
      icon:'fa-shield-halved',
      label:'Resistências',
      value:resistances.display.join(', '),
      empty:resistances.display.length===0,
      emptyLabel:'Nenhuma',
      title:resistances.tooltipEntries.map(e=>e.text).join(' · ')
    },
    {
      id:'immunities',
      icon:'fa-shield',
      label:'Imunidades',
      value:combinedImmDisplay.join(', '),
      empty:combinedImmDisplay.length===0,
      emptyLabel:'Nenhuma',
      title:combinedImmTooltips.map(e=>e.text).join(' · ')
    },
    {
      id:'tools',
      icon:'fa-screwdriver-wrench',
      label:'Ferramentas',
      value:tools.display.join(', '),
      empty:tools.display.length===0,
      emptyLabel:'Nenhuma',
      title:tools.tooltipEntries.map(e=>e.text).join(' · ')
    },
    {
      id:'senses',
      icon:'fa-eye',
      label:'Sentidos',
      value:senses.display.join(', '),
      empty:senses.display.length===0,
      emptyLabel:'Nenhum',
      title:senses.tooltipEntries.map(e=>e.text).join(' · ')
    }
  ];

  return {
    weapons,
    tools,
    resistances,
    damageImmunities,
    conditionImmunities,
    senses,
    immunitiesDisplay:combinedImmDisplay,
    summaryRows
  };
}
