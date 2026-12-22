import {areaPlan} from './area-rules.mjs';
import {equippedWeapons} from './equipment-state.mjs';
import {classParameter} from './class-effects.mjs';
import {attributeModifier} from './rules.mjs';
export const GUERRILHEIRO='guerrilheiro', PO_ID='guerrilheiro:ordem';
export const guerrilheiroLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===GUERRILHEIRO)?.levels??0;
const benefits=system=>(system?.progression?.receipts??[]).flatMap(receipt=>receipt.benefits??[]);
export const guerrilheiroChoice=(system,prefix)=>benefits(system).find(benefit=>benefit.key.startsWith('Guerrilheiro · '+prefix+': '))?.key.split(': ').at(-1);
export const guerrilheiroPrimary=system=>guerrilheiroChoice(system,'primário')??'strength';
export function guerrilheiroState(actor){
 const state=structuredClone(actor?.getFlag?.('oprpg-native','guerrilheiro')??{}),combat=globalThis.game?.combat;
 if(state.reckless&&combat?.started&&state.recklessTurn===`${combat.id}:${combat.round}:${combat.turn}`)state.reckless=false;
 return state;
}
export const poMaximum=system=>guerrilheiroLevel(system)<6?0:(guerrilheiroLevel(system)>=15?2:1)*(system?.proficiency?.bonus??2);
export const aptitudeNames={acoitador:'Açoitador',ardiloso:'Ardiloso',arqueiro:'Arqueiro',atirador:'Atirador',barbaro:'Bárbaro',espadachim:'Espadachim',lanceiro:'Lanceiro'};
export const aptitudeEffects={acoitador:['moral','chicoteada'],ardiloso:['defensiva','certeiro'],arqueiro:['preciso','perfurante'],atirador:['tatico','seguro'],barbaro:['bruto','lunatico'],espadachim:['estavel','inevitavel'],lanceiro:['longa','transposicao']};
export const effectNames={moral:'Golpe Moral',chicoteada:'Chicoteada',defensiva:'Postura Defensiva',certeiro:'Olhar Certeiro',preciso:'Ataque Preciso',perfurante:'Visão Perfurante',tatico:'Golpe Tático',seguro:'Passo Seguro',bruto:'Ataque Bruto',lunatico:'Lunático',estavel:'Ataque Estável',inevitavel:'Golpe Inevitável',longa:'Arma Longa',transposicao:'Transposição'};
export const specialNames={cirurgica:'Cirúrgica',extravagante:'Extravagante',escondida:'Escondida',insistente:'Insistente',otimizada:'Otimizada',veloz:'Veloz'};
const weapons={acoitador:['chicote'],ardiloso:['adaga-kunai','kogatana'],arqueiro:['arco-estilingue'],atirador:['pistola','mosquete'],barbaro:['espada-montante','kanabo-tacape','machado-grande','naginata-alabarda','martelo-de-guerra'],espadachim:['daito-katana','katana','rapieira','sabre'],lanceiro:['bastao','foice','lanca','tridente']};
export const learnedAptitudes=actor=>Object.keys(aptitudeNames).filter(key=>actor.items.some(item=>item.system.identifier==='guerrilheiro-apt-'+key));
export function guerrilheiroEffectActive(actor,effect){
 const data=effect.flags?.['oprpg-native']?.guerrilheiro;if(!data||effect.disabled||effect.isSuppressed)return false;
 if(data.boundary){const combat=globalThis.game?.combat,b=data.boundary;if(!combat?.started||combat.id!==b.combat)return false;const index=combat.turns.findIndex(turn=>turn.actor?.uuid===b.actorUUID);return index>=0&&(combat.round<b.round||combat.round===b.round&&(b.point==='start'?combat.turn<index:combat.turn<=index));}
 return data.until===undefined||data.until>(globalThis.game?.time?.worldTime??0);
}
export const guerrilheiroEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.guerrilheiro?.kind===kind&&guerrilheiroEffectActive(actor,effect));
export function activeAptitude(actor,item=null){
 const level=guerrilheiroLevel(actor?.system);if(!level)return [];
 const state=guerrilheiroState(actor),held=equippedWeapons(actor).filter(entry=>entry.item.system.identifier!=='guerrilheiro-corporal');
 if(item?.system.identifier==='guerrilheiro-corporal'||!item&&!held.length)return held.length?[]:(state.unarmed??[]).slice(0,level>=11?3:level>=5?2:1);
 if(state.aptitude==='suprema'&&level>=11){const type=guerrilheiroChoice(actor.system,'arma suprema');return (item?held.some(entry=>entry.item.id===item.id&&entry.item.system.identifier===type):held.some(entry=>entry.item.system.identifier===type))?benefits(actor.system).filter(b=>b.key.startsWith('Guerrilheiro · efeito supremo: ')).map(b=>b.key.split(': ').at(-1)):[];}
 if(!learnedAptitudes(actor).includes(state.aptitude))return [];
 const matching=held.filter(entry=>weapons[state.aptitude]?.includes(entry.item.system.identifier));
 if(item&&!matching.some(entry=>entry.item.id===item.id)||!matching.length)return [];
 return aptitudeEffects[state.aptitude];
}
export function guerrilheiroItemRules(system){
 const level=guerrilheiroLevel(system),actor=system.parent;if(!level||!actor)return [];
 const effects=activeAptitude(actor),state=guerrilheiroState(actor),rules=[],add=(kind,key,value,source='Guerrilheiro')=>rules.push({kind,key,value,source});
 const held=equippedWeapons(actor).filter(entry=>entry.item.system.identifier!=='guerrilheiro-corporal');
 const defensiveCount=held.filter(entry=>state.aptitude==='suprema'?entry.item.system.identifier===guerrilheiroChoice(system,'arma suprema'):weapons.ardiloso.includes(entry.item.system.identifier)).reduce((sum,entry)=>sum+entry.count,0);
 const value=(id,key,base)=>classParameter(actor,GUERRILHEIRO,id,key,base);
 const defenseCandidates=[
  effects.includes('defensiva')&&(!held.length||defensiveCount>=2)?{label:'Posição Defensiva · Ardiloso',value:value('guerrilheiro-apt-ardiloso','defense',2)}:{label:'Guerrilheiro',value:0},
  effects.includes('longa')?{label:'Guarda Longa · Lanceiro',value:value('guerrilheiro-apt-lanceiro','defense',1)}:{label:'Guerrilheiro',value:0},
  effects.includes('seguro')&&state.safeStep?{label:'Passo Seguro · Atirador',value:value('guerrilheiro-apt-atirador','defense',1)}:{label:'Guerrilheiro',value:0}
 ];
 const bestDefense=defenseCandidates.reduce((best,entry)=>entry.value>best.value?entry:best,{label:'Guerrilheiro',value:0});
 add('defense','',bestDefense.value,bestDefense.label);
 if(level>=7)add('attacks','',value('doutrinamento','attacks',2),'Doutrinamento · Guerrilheiro');
 const linked=guerrilheiroChoice(system,'vínculo');
 if(level>=2&&linked){const mod=key=>system._opAttributesPrepared===false?attributeModifier(system.attributes[key].base):system.attributes[key].modifier;for(const key of ['wisdom',linked]){const other=key==='wisdom'?linked:'wisdom',delta=Math.max(0,mod(other)-mod(key));add('attributeBonus',key,delta,'Vínculo · Guerrilheiro');add('saveBonus',key,delta,'Vínculo · Guerrilheiro');}}
 if(guerrilheiroEffect(actor,'super')){add('ignoreDifficultTerrain','',1,'Super Soldado · Guerrilheiro');for(const key of Object.keys(system.attributes)){add('attributeBonus',key,value('super-soldado','attribute',5),'Super Soldado · Guerrilheiro');add('saveBonus',key,value('super-soldado','attribute',5),'Super Soldado · Guerrilheiro');}}
 if(guerrilheiroEffect(actor,'seiretsu'))for(const [key,skill]of Object.entries(system.skills))if(skill.proficient)add('skillAdvantage',key,1,'Seiretsu · Guerrilheiro');
 return rules;
}
export function guerrilheiroActivity(item,activity,resolution){
 const actor=item.actor,level=guerrilheiroLevel(actor?.system),components=[];if(!level)return {activity,resolution,components};
 const own=item.flags?.['oprpg-native']?.guerrilheiroReviewed,variant=activity.blacklegVariant??'primary',profile=item.flags?.['oprpg-native']?.guerrilheiroProfiles?.[variant];
 if(own){
  const attribute=guerrilheiroPrimary(actor.system);
  activity={...activity,...profile?.activity,attribute};
  resolution={...resolution,...profile?.resolution};
  resolution.saveDC??=8+actor.system.proficiency.bonus+actor.system.attributes[attribute].modifier;
  const id=item.system.identifier;
  if(id==='great-impact'){
   resolution.techniqueTarget=true;
   resolution.secondarySaveAttribute??='strength';
   resolution.push??=6;
   resolution.pushMaximumTargetSize??='large';
   resolution.guerrilheiroCollision??='2d8';
  }
  if(id==='blue-hole'){
   resolution.techniqueTarget=true;
   resolution.guerrilheiroCrater=true;
   resolution.maximumTargetSize??='large';
  }
  if(id==='galaxy-impact'){
   if(variant==='focado'){
    resolution.techniqueTarget=true;
    resolution.status??='shaken';
    resolution.statusNextTurn??=true;
    resolution.structureMultiplier=1;
   }else{
    resolution.structureMultiplier??=2;
   }
  }
  if(['galaxy-divide','guerrilheiro-rankyaku'].includes(id))resolution.structureMultiplier??=2;
  if(id==='guerrilheiro-shigan'){
   resolution.techniqueTarget=true;
   resolution.secondarySaveAttribute??='constitution';
   resolution.secondaryStatus??='bleeding';
  }
  if(id==='infinitum-explosion'&&variant==='onda'){
   activity.activation='other';
   resolution.countsAsTechnique=false;
   resolution.ignoreBudget=true;
   resolution.guerrilheiroFollowup=true;
  }
  // Genkotsu Meteor, Ryusei Ken e Killer Bowling lançam contra uma criatura.
  if(['genkotsu-meteor','killer-bowling'].includes(id)&&resolution.kind==='attack'&&(!activity.area?.shape||activity.area.shape==='auto')){
   activity.area={...activity.area,shape:'none'};
  }
 }
 const points=Math.min(poMaximum(actor.system),Math.max(0,actor.system.resources?.find(resource=>resource.id===PO_ID)?.value??0));
 if(item.type==='weapon'){
  const effects=activeAptitude(actor,item),state=guerrilheiroState(actor),ranged=item.system.weapon?.normalRange>0;
  const value=(id,key,base)=>classParameter(actor,GUERRILHEIRO,id,key,base);
  const attackCandidates=[
   effects.includes('preciso')&&ranged?{label:'Ataque Preciso · Arqueiro',value:value('guerrilheiro-apt-arqueiro','attack',3)}:{label:'',value:0},
   effects.includes('seguro')&&state.safeStep&&ranged?{label:'Passo Seguro · Atirador',value:value('guerrilheiro-apt-atirador','attack',2)}:{label:'',value:0},
   effects.includes('bruto')&&!ranged?{label:'Ataque Bruto · Bárbaro',value:value('guerrilheiro-apt-barbaro','attack',1)}:{label:'',value:0},
   effects.includes('estavel')&&!ranged?{label:'Ataque Estável · Espadachim',value:value('guerrilheiro-apt-espadachim','attack',2)}:{label:'',value:0}
  ];
  const damageCandidates=[
   effects.includes('preciso')&&ranged?{label:'Ataque Preciso · Arqueiro',value:value('guerrilheiro-apt-arqueiro','damage',1)}:{label:'',value:0},
   effects.includes('bruto')&&!ranged?{label:'Ataque Bruto · Bárbaro',value:value('guerrilheiro-apt-barbaro','damage',3)}:{label:'',value:0},
   effects.includes('estavel')&&!ranged?{label:'Ataque Estável · Espadachim',value:value('guerrilheiro-apt-espadachim','damage',2)}:{label:'',value:0}
  ];
  const bestAttack=attackCandidates.reduce((best,entry)=>entry.value>best.value?entry:best,{label:'',value:0});
  const bestDamage=damageCandidates.reduce((best,entry)=>entry.value>best.value?entry:best,{label:'',value:0});
  const attack=bestAttack.value,damage=bestDamage.value;
  const orderAttack=points*value('mestre-das-armas','orderAttack',1),orderDamage=points*value('mestre-das-armas','orderDamage',1);
  const guerrilheiroAttackSources=[...(attack?[{label:bestAttack.label,value:attack}]:[]),...(orderAttack?[{label:'Pontos de Ordem · Mestre das Armas',value:orderAttack}]:[])];
  const guerrilheiroDamageSources=[...(damage?[{label:bestDamage.label,value:damage}]:[]),...(orderDamage?[{label:'Pontos de Ordem · Mestre das Armas',value:orderDamage}]:[])];
  resolution={...resolution,guerrilheiroAttackBonus:attack+orderAttack,guerrilheiroAttackSources,guerrilheiroDamageSources,criticalThreshold:Math.min(resolution.criticalThreshold??20,level>=12?18:level>=7?19:20),guerrilheiroTripleCritical:effects.includes('certeiro'),ignoreResistance:effects.includes('moral')||resolution.ignoreResistance,guerrilheiroEffects:effects,...(effects.includes('inevitavel')?{guerrilheiroMissDamage:Math.max(0,actor.system.attributes.wisdom.modifier)}:{})};
  if(damage+orderDamage){
   const labelParts=[...(damage?[`${bestDamage.label} (+${damage})`]:[]),...(orderDamage?[`Pontos de Ordem (+${orderDamage})`]:[])];
   components.push({formula:String(damage+orderDamage),type:resolution.damageType,label:labelParts.join(' + ')||'Aptidão / Pontos de Ordem',excludeFromCritical:true});
  }
  if(effects.includes('lunatico')&&state.reckless&&resolution.kind==='attack'){resolution.guerrilheiroReckless=true;const recklessAttack=value('guerrilheiro-apt-barbaro','recklessAttack',-5);resolution.guerrilheiroAttackBonus+=recklessAttack;resolution.guerrilheiroAttackSources=[...resolution.guerrilheiroAttackSources,{label:'Lunático · Bárbaro',value:recklessAttack}];components.push({formula:String(value('guerrilheiro-apt-barbaro','recklessDamage',10)),type:resolution.damageType,label:'Lunático · Bárbaro',excludeFromCritical:true});}
  if(item.system.identifier==='guerrilheiro-corporal')activity={...activity,damageFormula:actor.system.combat.unarmedDamage};
 }
 if(item.type==='technique'){
  if(activeAptitude(actor).includes('inevitavel'))resolution={...resolution,guerrilheiroMissDamage:Math.max(0,actor.system.attributes.wisdom.modifier)};
  if(points){const faces=activity.damageFormula?.match(/\d+d(\d+)/i)?.[1];if(faces)components.push({formula:`${points*classParameter(actor,GUERRILHEIRO,'mestre-das-armas','orderDice',1)}d${faces}`,type:resolution.damageType,label:'Pontos de Ordem'});}
 }
 return {activity,resolution,components};
}

export const guerrilheiroArea=activity=>Boolean(areaPlan(activity));
export function guerrilheiroHiddenRange(activity){
 if(/toque|pessoal/i.test(activity.range??''))return activity;
 const range=(activity.range??'').replace(/\d+(?:[.,]\d+)?/,value=>String(Number(value.replace(',','.'))*2));
 const area=activity.area;
 return {...activity,range,...(area?.distance>0?{area:{...area,distance:area.distance*2}}:{})};
}
