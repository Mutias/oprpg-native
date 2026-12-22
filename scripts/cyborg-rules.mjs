export const CYBORG='ciborgue';
import {classParameter} from './class-effects.mjs';
export const cyborgLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===CYBORG)?.levels??0;
export const cyborgState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','cyborg')??{});
export const cyborgPrimary=system=>(system?.progression?.receipts??[]).flatMap(r=>r.benefits??[]).some(b=>b.key==='Ciborgue · primário: wisdom')?'wisdom':'strength';
export const cyborgModification=(actor,key)=>[...(actor?.items??[])].some(item=>item.flags?.['oprpg-native']?.cyborgModification===key);
export const cyborgTechnology=(actor,key)=>[...(actor?.items??[])].some(item=>item.flags?.['oprpg-native']?.cyborgTechnology===key);
export const cyborgReviewed=item=>item?.flags?.['oprpg-native']?.cyborgReviewed===1;
export const cyborgAssimilated=item=>Boolean(item?.flags?.['oprpg-native']?.cyborgAssimilated);
export const cyborgCorporal=item=>item?.system?.identifier==='cyborg-corporal';
export function cyborgEffectActive(actor,effect){
 const data=effect.flags?.['oprpg-native']?.cyborg;if(!data||effect.disabled||effect.isSuppressed)return false;
 if(data.boundary){const b=data.boundary,combat=globalThis.game?.combat;if(!combat?.started||combat.id!==b.combat)return false;const index=combat.turns.findIndex(turn=>turn.actor?.uuid===b.actorUUID);return index>=0&&(combat.round<b.round||combat.round===b.round&&(b.point==='start'?combat.turn<index:combat.turn<=index));}
 return data.until===undefined||data.until>(globalThis.game?.time?.worldTime??0);
}
export const cyborgEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.cyborg?.kind===kind&&cyborgEffectActive(actor,effect));
export const cyborgGiga=actor=>cyborgTechnology(actor,'giga-arm')&&Boolean(cyborgEffect(actor,'giga'));
export function cyborgDefenseBase(system){const actor=system.parent,level=cyborgLevel(system);if(!level)return null;return cyborgModification(actor,'pele-de-aco')?(classParameter(actor,CYBORG,'cyborg-mod-pele-de-aco','defense',level>=13?21:level>=6?19:17)||null):null;}
export function cyborgItemRules(system){
 const actor=system.parent,level=cyborgLevel(system),rules=[];if(actor?.getFlag?.('oprpg-native','cyborgProtoOwner'))return [{kind:'skillAdvantage',key:'stealth',value:1,source:'Proto-Body'}];if(!actor||!level)return rules;
 const add=(kind,key,value,source='Ciborgue')=>rules.push({kind,key,value,source});
 const value=(id,key,base)=>classParameter(actor,CYBORG,id,key,base);
 if(cyborgGiga(actor)){add('defense','',value('cyborg-tech-giga-arm','defense',1),'Giga Arm · Ciborgue');add('saveProficiency','strength',1,'Giga Arm · Ciborgue');add('saveMultiplier','strength',value('cyborg-tech-giga-arm','multiplier',1.5),'Giga Arm · Ciborgue');add('attributeProficiency','strength',1,'Giga Arm · Ciborgue');add('attributeMultiplier','strength',value('cyborg-tech-giga-arm','multiplier',1.5),'Giga Arm · Ciborgue');if(level>=7)add('attacks','',value('cyborg-tech-giga-arm','attacks',2),'Giga Arm · Ciborgue');}
 if(cyborgEffect(actor,'shield'))add('defense','',value('escudo-metalico','defense',2),'Escudo Metálico · Ciborgue');
 const legs=cyborgEffect(actor,'legs');if(legs){add('movement','distance',value('cyborg-mod-pernas-adaptaveis','movement',12),'Pernas Adaptáveis · Ciborgue');if(legs.flags['oprpg-native'].cyborg.mode==='tank')add('ignoreDifficultTerrain','',1,'Pernas Adaptáveis · Ciborgue');}
 if(cyborgEffect(actor,'overclock'))add('movement','distance',value('overclock','movement',15),'Overclock · Ciborgue');
 if(level>=15&&cyborgState(actor).protocols?.includes('offensive'))add('attackBonus','',value('protocolo-de-combate-avancado','attack',3),'Protocolo Ofensivo · Ciborgue');
 return rules;
}
export function fuelPlan(fuel,now,powerSpent=0){
 if(!Number.isFinite(now)||!Number.isInteger(powerSpent)||powerSpent<0)throw new Error('Tempo ou gasto de PP inválido para o combustível.');
 if(!fuel)return {fuel:null,exhaustion:0};
 const next=structuredClone(fuel),elapsed=Math.max(0,now-next.last),burned=Math.min(next.seconds,elapsed),unfed=elapsed-burned;
 next.seconds-=burned;next.last=now;next.starvation=(next.starvation??0)+unfed;
 const total=(next.remainder??0)+powerSpent;next.seconds=Math.max(0,next.seconds-Math.floor(total/5)*86400);next.remainder=total%5;
 const exhaustion=Math.max(0,Math.floor(next.starvation/172800)-(next.exhaustionGranted??0));next.exhaustionGranted=(next.exhaustionGranted??0)+exhaustion;
 return {fuel:next,exhaustion};
}
export function cyborgActivity(item,activity,resolution){
 const actor=item.actor,level=cyborgLevel(actor?.system),proto=Boolean(actor?.getFlag?.('oprpg-native','cyborgProtoOwner')),components=[];
 if(!level&&!proto)return {activity,resolution,components};
 const profile=item.flags?.['oprpg-native']?.cyborgProfiles?.[activity.blacklegVariant??'primary'];
 if(cyborgReviewed(item)){
  const primary=proto?actor.getFlag('oprpg-native','cyborgProtoPrimary'):cyborgPrimary(actor.system);
  activity={...activity,...profile?.activity,...(item.type!=='weapon'?{attribute:primary}:{})};
  resolution={...resolution,...profile?.resolution};
  resolution.saveDC??=8+actor.system.proficiency.bonus+actor.system.attributes[primary].modifier;
  const variantId=activity.blacklegVariant??'primary';
  const id=item.system.identifier;
  if(id==='canhao-de-vento'){
   if(variantId==='primary'){
    resolution.techniqueTarget=true;
    resolution.secondarySaveAttribute??='strength';
    resolution.push??=12;
    resolution.pushMaximumTargetSize??='large';
    resolution.cyborgCollision??='4d8';
   }else if(variantId==='distancia'){
    resolution.techniqueTarget=true;
    resolution.secondarySaveAttribute??='strength';
    resolution.push??=12;
    resolution.pushMaximumTargetSize??='large';
   }
  }
  if(id==='soco-foguete'){
   if(variantId==='primary'){
    resolution.techniqueTarget=true;
    resolution.status??='grappled';
    resolution.cyborgGrab=true;
    delete resolution.saveAttribute;
   }else if(variantId==='puxar'){
    activity.area={...activity.area,shape:'none'};
    resolution.countsAsTechnique=false;
    resolution.techniqueTarget=true;
   }
  }
  if(id==='laser-beam'&&variantId==='explosao'){
   activity.activation='other';
   resolution.countsAsTechnique=false;
   resolution.ignoreBudget=true;
   resolution.cyborgFollowup=true;
   resolution.cyborgArea=true;
  }
  // Aqui, "Linha" descreve o alcance de alvos escolhidos no livro (pp. 70–71).
  const singleLine=['buster-gun','soco-foguete','rocket-launcher','metralhadora-portatil'].includes(id);
  if(singleLine&&resolution.kind==='attack'&&(!activity.area?.shape||activity.area.shape==='auto')){
   activity.area={...activity.area,shape:'none'};
  }
 }
 if(cyborgCorporal(item)){
  const armored=cyborgEffect(actor,'armor')||cyborgState(actor).virtual?.mode==='pilot';
  const die=cyborgModification(actor,'strong-hammer')?classParameter(actor,CYBORG,'cyborg-mod-strong-hammer',cyborgGiga(actor)?'gigaDie':'normalDie',cyborgGiga(actor)?12:10):0;
  const formula=armored?classParameter(actor,CYBORG,'hard-armor','damage','2d12'):die>0?'1d'+die:actor.system.combat.unarmedDamage;
  activity={...activity,damageFormula:formula==='0'?actor.system.combat.unarmedDamage:formula};
 }
 if(cyborgAssimilated(item)){
  activity={...activity,proficient:true,ammunitionCost:0,damageFormula:classParameter(actor,CYBORG,'arma-assimilada','physical','2d6')};resolution={...resolution,cyborgAssimilated:true,ignoreNonHakiResistance:true};
  components.push({formula:classParameter(actor,CYBORG,'arma-assimilada','elemental','1d6'),type:item.flags['oprpg-native'].cyborgAssimilated.element,label:'Arma Assimilada · dano elemental',ignoreNonHakiResistance:true});
 }
 if(level>=2&&['weapon','technique'].includes(item.type)&&resolution.kind==='attack'){
  const wisdom=actor.system.attributes.wisdom.modifier;
  const multiple=(globalThis.game?.user?.targets?.size??0)>1;
  const amount=item.type==='weapon'?wisdom:multiple?Math.min(10,Math.floor(wisdom/2)+Math.floor(level/2)):Math.min(20,wisdom+level);
  resolution={...resolution,cyborgMissDamage:Math.max(0,amount)};
 }
 if(item.type==='weapon'&&resolution.kind==='attack'&&cyborgEffect(actor,'overclock'))components.push({formula:classParameter(actor,CYBORG,'overclock','damage','1d6'),type:'lightning',label:'Overclock',cyborgOverclock:true});
 if(level>=15&&resolution.kind==='attack'&&cyborgState(actor).protocols?.includes('offensive')&&['weapon','technique'].includes(item.type))components.push({formula:String(classParameter(actor,CYBORG,'protocolo-de-combate-avancado','damage',5)),type:resolution.damageType,label:'Protocolo Ofensivo',excludeFromCritical:true});
 if(cyborgEffect(actor,'armor')||cyborgState(actor).virtual?.mode==='pilot'){
  if(item.system.identifier==='laser-beam'&&!resolution.cyborgFollowup)activity={...activity,powerCost:10};
  if(resolution.cyborgPropulsion)activity={...activity,powerCost:0};
 }
 if(proto&&item.type==='technique'){activity={...activity,powerCost:0};resolution={...resolution,cyborgProtoHalf:true,cyborgMissDamage:0};}
 return {activity,resolution,components};
}
