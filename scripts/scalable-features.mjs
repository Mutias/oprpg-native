import {classParameter} from './class-effects.mjs';
import {SWORDSMAN,swordsmanLevel,swordsmanState,swordsmanPosture,stolenSwordTechnique} from './swordsman-rules.mjs';
import {GUERRILHEIRO,PO_ID,guerrilheiroLevel,poMaximum} from './guerrilheiro-rules.mjs';
import {PC_ID,pcMaximum} from './karate-rules.mjs';
import {basicAbility,basicParameter} from './basic-rules.mjs';

const clampInt=(value,min,max)=>{
 const n=Number(value);
 if(!Number.isFinite(n))throw new Error('Informe um número inteiro válido.');
 return Math.max(min,Math.min(max,Math.trunc(n)));
};

export function swordsmanStolenCount(actor){
 const max=swordsmanLevel(actor?.system)>=10?(actor.system.proficiency?.bonus??2)+4:0;
 if(!max)return 0;
 const manual=swordsmanState(actor).stolenCount;
 const itemsCount=[...(actor.items??[])].filter(stolenSwordTechnique).length;
 return Math.max(0,Math.min(max,Number.isInteger(manual)?manual:itemsCount));
}

export function guerrilheiroOrderCount(actor){
 const max=poMaximum(actor?.system);
 if(!max)return 0;
 const row=actor?.system?.resources?.find?.(resource=>resource.id===PO_ID);
 return Math.max(0,Math.min(max,Math.trunc(Number(row?.value??0)||0)));
}

export function basicSuperiorityCount(actor){
 const defeats=actor?.getFlag?.('oprpg-native','basicExecuteDefeats')??{};
 const encounter=globalThis.game?.combat?.started?globalThis.game.combat.id:null;
 const encounterCount=encounter?Object.values(defeats).filter(id=>id===encounter).length:0;
 const manual=Number(actor?.getFlag?.('oprpg-native','basicExecuteCount')??0)||0;
 const inc=Math.max(1,basicParameter(actor,'superioridade-absoluta','increment',5));
 const max=Math.max(0,Math.floor(basicParameter(actor,'superioridade-absoluta','maximum',15)/inc));
 return Math.max(0,Math.min(max,Math.max(encounterCount,Math.trunc(manual))));
}

const SPECS={
 'roubar-tecnicas':{
  matches:(item,actor)=>item?.type==='feature'&&item.system?.identifier==='roubar-tecnicas'&&swordsmanLevel(actor?.system)>=10,
  label:'Técnicas roubadas',
  min:()=>0,
  max:actor=>swordsmanLevel(actor?.system)>=10?(actor.system.proficiency?.bonus??2)+4:0,
  getValue:actor=>swordsmanStolenCount(actor),
  async setValue(actor,value){
   const state=swordsmanState(actor);
   state.stolenCount=value;
   const nextPower=Math.min(actor.system?.power?.value??0,Math.max(0,4*(actor.system?.progression?.level??1)+value*classParameter(actor,SWORDSMAN,'roubar-tecnicas','power',2)));
   await actor.update({'flags.oprpg-native.swordsman':state,'system.power.value':Math.max(0,nextPower)});
  },
  summary:(actor,value)=>`+${value*classParameter(actor,SWORDSMAN,'roubar-tecnicas','power',2)} PP máx`
 },
 'ordens-taticas':{
  matches:(item,actor)=>item?.type==='feature'&&['ordens-taticas','mestre-das-armas'].includes(item.system?.identifier)&&poMaximum(actor?.system)>0,
  label:'Pontos de Ordem (PO)',
  min:()=>0,
  max:actor=>poMaximum(actor?.system),
  getValue:actor=>guerrilheiroOrderCount(actor),
  async setValue(actor,value){
   const max=poMaximum(actor?.system),resources=structuredClone(actor.toObject?.().system?.resources??actor.system?.resources??[]);
   let row=resources.find(entry=>entry.id===PO_ID);
   if(!row){row={id:PO_ID,name:'Pontos de Ordem',value,max,recovery:'none',source:'Guerrilheiro'};resources.push(row);}
   else{row.value=value;row.max=max;row.recovery='none';}
   await actor.update({'system.resources':resources});
  },
  summary:(actor,value)=>{
   const atk=value*classParameter(actor,GUERRILHEIRO,'mestre-das-armas','orderAttack',1);
   const dmg=value*classParameter(actor,GUERRILHEIRO,'mestre-das-armas','orderDamage',1);
   const dice=value*classParameter(actor,GUERRILHEIRO,'mestre-das-armas','orderDice',1);
   return `+${atk} acerto · +${dmg} dano comum · +${dice}d técnicas`;
  }
 },
 santoryu:{
  matches:item=>item?.type==='feature'&&item.system?.identifier==='santoryu',
  label:'Inimigos próximos',
  min:()=>0,
  max:()=>2,
  getValue:actor=>Math.max(0,Math.min(2,Math.trunc(Number(swordsmanState(actor).nearbyHostiles??0)||0))),
  async setValue(actor,value){
   await actor.update({'flags.oprpg-native.swordsman.nearbyHostiles':value});
  },
  summary:(actor,value)=>swordsmanPosture(actor,'santoryu')?`+${classParameter(actor,SWORDSMAN,'santoryu','defense',1+value)} CR`:'Postura inativa'
 },
 'superioridade-absoluta':{
  matches:(item,actor)=>item?.type==='feature'&&item.system?.tags?.includes('basic-ability')&&item.system?.identifier==='superioridade-absoluta'&&Boolean(basicAbility(actor,'superioridade-absoluta')),
  label:'Inimigos derrotados no encontro',
  min:()=>0,
  max:actor=>{const inc=Math.max(1,basicParameter(actor,'superioridade-absoluta','increment',5));return Math.max(0,Math.floor(basicParameter(actor,'superioridade-absoluta','maximum',15)/inc));},
  getValue:actor=>basicSuperiorityCount(actor),
  async setValue(actor,value){
   await actor.update({'flags.oprpg-native.basicExecuteCount':value});
  },
  summary:(actor,value)=>{
   const inc=Math.max(1,basicParameter(actor,'superioridade-absoluta','increment',5));
   return `Execução até ${(actor.system?.progression?.level??1)+value*inc} PV`;
  }
 },
 'jujutsu-homem-peixe':{
  matches:(item,actor)=>item?.type==='feature'&&['jujutsu-homem-peixe','manipulacao-da-agua'].includes(item.system?.identifier)&&pcMaximum(actor)>0,
  label:'Pontos de Controle (PC)',
  min:()=>0,
  max:actor=>pcMaximum(actor),
  getValue:actor=>Math.max(0,Math.min(pcMaximum(actor),Math.trunc(Number(actor?.system?.resources?.find?.(r=>r.id===PC_ID)?.value??0)||0))),
  async setValue(actor,value){
   const max=pcMaximum(actor),resources=structuredClone(actor.toObject?.().system?.resources??actor.system?.resources??[]);
   let row=resources.find(entry=>entry.id===PC_ID);
   if(!row){row={id:PC_ID,name:'Pontos de Controle',value,max,recovery:'none',source:'Carateca Homem-Peixe'};resources.push(row);}
   else{row.value=value;row.max=max;row.recovery='none';}
   await actor.update({'system.resources':resources});
  },
  summary:(_actor,value)=>`${value} PC disponíveis`
 }
};

export function scalableFeatureForItem(item,actor=item?.actor){
 if(!item||!actor)return null;
 for(const [key,spec]of Object.entries(SPECS)){
  if(!spec.matches(item,actor))continue;
  const max=Math.max(0,Math.trunc(Number(spec.max(actor))||0));
  if(max<=0)continue;
  const min=spec.min(actor);
  const value=Math.max(min,Math.min(max,Math.trunc(Number(spec.getValue(actor))||0)));
  return {key,label:spec.label,value,min,max,summary:spec.summary(actor,value)};
 }
 return null;
}

export async function setScalableFeatureValue(actor,key,rawValue){
 if(!actor?.isOwner)throw new Error('Abra um ator sob seu controle.');
 const spec=SPECS[key];
 if(!spec)throw new Error('Característica escalável desconhecida.');
 const min=spec.min(actor),max=Math.max(0,Math.trunc(Number(spec.max(actor))||0));
 const value=clampInt(rawValue,min,max);
 await spec.setValue(actor,value);
 return {key,value,min,max,clamped:value!==Math.trunc(Number(rawValue)),summary:spec.summary(actor,value)};
}
