import {ROKUSHIKI,LIVING_WEAPON,SPECIALIZATIONS} from './rokushiki-catalog.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {classParameter} from './class-effects.mjs';
export {ROKUSHIKI,LIVING_WEAPON,SPECIALIZATIONS};
export const rokushikiLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===ROKUSHIKI)?.levels??0;
const benefits=system=>(system?.progression?.receipts??[]).filter(receipt=>receipt.styleKey===ROKUSHIKI).flatMap(receipt=>receipt.benefits??[]);
export const rokushikiPrimary=system=>benefits(system).find(b=>b.key.startsWith('Rokushiki · primário: '))?.key.split(': ').at(-1)??'strength';
export const rokushikiLearned=(actor,key)=>[...(actor?.items??[])].some(item=>item.flags?.['oprpg-native']?.rokushikiReviewed&&item.system.identifier===key);
export const rokushikiItem=item=>Boolean(item?.flags?.['oprpg-native']?.rokushikiReviewed&&item.system.tags?.includes('style:rokushiki'));
export function rokushikiSpecializations(system){
 const selected=new Set();
 for(const benefit of benefits(system)){
  if(benefit.key.startsWith('Rokushiki · especialização: '))selected.add(benefit.key.split(': ').at(-1));
  if(benefit.key.startsWith('Rokushiki · trocar: ')){const [old,next]=benefit.key.split(': ').at(-1).split(' > ');selected.delete(old);selected.add(next);}
 }
 return rokushikiLevel(system)>=15?Object.keys(SPECIALIZATIONS):[...selected];
}
export function rokushikiEffectActive(actor,effect){
 const data=effect.flags?.['oprpg-native']?.rokushiki;
 if(!data||effect.disabled||effect.isSuppressed)return false;
 if(!data.boundary){
  const combat=globalThis.game?.combat;
  if(combat?.started&&data.combat===combat.id&&(combat.round>data.endRound||combat.round===data.endRound&&combat.turn>=data.endTurn))return false;
  return data.until===undefined||data.until>(globalThis.game?.time?.worldTime??0);
 }
 const combat=globalThis.game?.combat,b=data.boundary;
 if(!combat?.started||combat.id!==b.combat)return false;
 const index=combat.turns.findIndex(turn=>turn.actor?.uuid===b.actorUUID);
 return index>=0&&(combat.round<b.round||combat.round===b.round&&(b.point==='start'?combat.turn<index:combat.turn<=index));
}
export const rokushikiEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.rokushiki?.kind===kind&&rokushikiEffectActive(actor,effect));
export const rokushikiFreeCore=(actor,item)=>Boolean(rokushikiLevel(actor?.system)>=6&&item?.flags?.['oprpg-native']?.rokushikiCore&&rokushikiLearned(actor,'habilidades-dominadas')&&actor.system.vitality.value>actor.system.vitality.max/2&&actor.system.power.value>actor.system.power.max/2&&actor.system.exhaustion===0);
export const rokushikiDC=actor=>8+actor.system.proficiency.bonus+actor.system.attributes[rokushikiPrimary(actor.system)].modifier;
export function rokushikiItemRules(system){
 const actor=system.parent,level=rokushikiLevel(system);if(!actor||!level)return [];
 const rules=[],add=(kind,key,value,source='Rokushiki')=>rules.push({kind,key,value,source});
 if(level>=2)add('ignoreDifficultTerrain','',1,'Passos Leves · Rokushiki');
 if(level>=5)add('skillAdvantage','stealth',1,'Sombra Silenciosa · Rokushiki');
 const learning=rokushikiEffect(actor,'learning');
 for(const key of learning?.flags['oprpg-native'].rokushiki.skills??[]){add('skillProficiency',key,1,'Aprendizado Rápido · Rokushiki');if(level>=5)add('skillMultiplier',key,2,'Aprendizado Rápido · Rokushiki');}
 return rules;
}
export function isTekkai(item){
 return item?.type==='auxiliary'&&(
  item.system.identifier==='tekkai'&&rokushikiItem(item)||
  item.system.identifier==='guerrilheiro-tekkai'&&item.flags?.['oprpg-native']?.guerrilheiroReviewed===1
 );
}
export function isKamie(item){
 return item?.type==='auxiliary'&&(
  item.system.identifier==='kamie'&&rokushikiItem(item)||
  item.system.identifier==='guerrilheiro-kamie'&&item.flags?.['oprpg-native']?.guerrilheiroReviewed===1
 );
}
export function rokushikiActivity(item,activity,resolution){
 if(isTekkai(item)||isKamie(item))activity={...activity,damageFormula:''};
 if(!rokushikiItem(item))return {activity,resolution};
 const actor=item.actor,level=rokushikiLevel(actor?.system),id=activity.rokushikiVariant??'primary';
 const profile=item.flags['oprpg-native'].rokushikiProfiles?.[id];
 activity={...activity,attribute:item.type==='weapon'?activity.attribute:rokushikiPrimary(actor?.system)};
 if(item.type==='technique')activity.rokushikiGrade=id==='madara'?5:item.system.grade;
 resolution={...resolution,...profile?.resolution};
 if(['shigan','shigan-oren','shugan'].includes(item.system.identifier)||(item.system.identifier==='soru'&&id==='ikyaku'))resolution.techniqueTarget=true;
 resolution.saveDC??=actor?rokushikiDC(actor):null;
 if(item.system.identifier==='tobu-shigan'&&resolution.kind==='attack'&&(!activity.area?.shape||activity.area.shape==='auto')){
  activity.area={...activity.area,shape:'none'};
 }
 if(item.system.identifier==='shigan'&&rokushikiSpecializations(actor?.system).includes('shigan')){
  activity.damageFormula='5d10';resolution.saveDisadvantage=true;
 }
 if(rokushikiLearned(actor,'execucao-impecavel'))activity.rokushikiReduction=classParameter(actor,ROKUSHIKI,'execucao-impecavel','reduction',2);
 activity.rokushikiFree=level>=19;
 return {activity,resolution};
}

export function rokushikiChoices(system,level,first,library,steps){
 const add=(id,label,kind,count,options,extra={})=>steps.push({id,label,kind,count,options,amount:1,cap:20,allowRepeat:false,...extra});
 const owned=new Set(benefits(system).map(b=>b.key));
 const choices=Object.keys(LIVING_WEAPON).filter(key=>(key!=='habilidades-dominadas'||level>=6)&&!owned.has('catalog:feature-'+key+'-rokushiki')).map(key=>'catalog:feature-'+key+'-rokushiki');
 if(level>=3&&choices.length)add('rokushiki-living','Arma Viva · características diferentes','item',level===3?2:1,choices);
 if(level===10)add('rokushiki-specialize','Três especializações','trait',3,Object.keys(SPECIALIZATIONS).map(key=>'Rokushiki · especialização: '+key));
 if(level>10&&level<15){
  const selected=rokushikiSpecializations(system),options=['Rokushiki · manter especializações'];
  for(const old of selected)for(const next of Object.keys(SPECIALIZATIONS).filter(key=>!selected.includes(key)))options.push('Rokushiki · trocar: '+old+' > '+next);
  add('rokushiki-swap','Manter ou trocar uma especialização','trait',1,options);
 }
 if(first){
  add('rokushiki-favorite','Arma favorita','trait',1,['Adaga','Katana','Bastão','Corporal'].map(name=>'Rokushiki · arma favorita: '+name));
  add('rokushiki-kit','Equipamento inicial (+15d10 × 1.000 Bellys)','trait',1,['Rokushiki · equipamento: arma marcial','Rokushiki · equipamento: 40.000 Bellys']);
 }
 if(level===18){
  add('rokushiki-master-limits','Mestre Rokushiki · dois atributos com limite 30 nestes seis pontos','trait',2,Object.values(ATTRIBUTES).map(name=>'Rokushiki · limite 30: '+name));
  add('rokushiki-master-attributes','Mestre Rokushiki · distribuir seis pontos','attribute',6,Object.keys(ATTRIBUTES),{allowRepeat:true,cap:24});
 }
 return steps;
}
