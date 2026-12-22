export const KARATE='carateca-homem-peixe';
import {classParameter} from './class-effects.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
export const PC_ID='carateca-pc';
// User ruling: feature saves use the style's primary attribute; Uzushio boosts are exclusive.
export const KARATE_DECISIONS=Object.freeze({featureSaveAttribute:'strength',uzushioCanCombine:false});
export function karateFeatureDC(actor){if(!KARATE_DECISIONS.featureSaveAttribute)throw new Error('Aguardando a mesa definir o atributo da CD de Jujutsu e Ataque Atordoante.');return 8+actor.system.proficiency.bonus+actor.system.attributes[KARATE_DECISIONS.featureSaveAttribute].modifier;}
export const TRAITS=Object.freeze({
  shield:{name:'Escudo Marítimo',feature:'filho-do-mar',level:6},
  waves:{name:'Manipulação das Ondas',feature:'filho-do-mar',level:6},
  blessing:{name:'Bênção do Mar',feature:'filho-do-mar',level:6},
  ultramarine:{name:'Ultramarine',feature:'mizugokoro',level:14},
  atmosphere:{name:'Escudo Atmosférico',feature:'mizugokoro',level:14},
  kindness:{name:'Gentileza do Mar',feature:'gentileza-do-mar',level:15}
});
export const karateLevel=system=>(system?.progression?.styles??[]).filter(style=>style.identifier===KARATE).reduce((sum,style)=>sum+style.levels,0);
export const karateItem=item=>item?.system?.tags?.includes('style:'+KARATE);
export const reviewedKarate=item=>karateItem(item)&&item.flags?.['oprpg-native']?.karateReviewed===1;
export function karateFeature(actor,identifier,level=1){return Boolean(actor)&&karateLevel(actor.system)>=level&&[...(actor.items??[])].some(item=>item.type==='feature'&&reviewedKarate(item)&&item.system.identifier===identifier);}
export function karateEffect(actor,kind){return [...(actor?.effects??[])].find(effect=>!effect.disabled&&!effect.isSuppressed&&effect.flags?.['oprpg-native']?.karate?.kind===kind&&(effect.flags['oprpg-native'].karate.until??Infinity)>(globalThis.game?.time?.worldTime??0));}
export function karateTrait(actor,key){
  const trait=TRAITS[key];if(!trait||!actor||!karateFeature(actor,trait.feature,trait.level))return false;
  return Boolean(actor.system.environment?.submerged||karateEffect(actor,'kaikyo')||karateEffect(actor,key));
}
export function pcMaximum(actor){return karateFeature(actor,'manipulacao-da-agua',5)?5+karateLevel(actor.system):0;}
export function pcPlan(actor,{spend=0,gain=0,resources=actor.system.resources}={}){
  if(!Number.isInteger(spend)||spend<0||!Number.isInteger(gain)||gain<0)throw new Error('Quantidade de PC inválida.');
  const max=pcMaximum(actor),next=structuredClone(resources??[]);let resource=next.find(value=>value.id===PC_ID);
  if(!max&&(spend||gain))throw new Error('Manipulação da Água exige nível 5 de Carateca.');
  if(!resource){resource={id:PC_ID,name:'Pontos de Carateca',value:0,max,recovery:'none',source:KARATE};next.push(resource);}
  resource.max=max;resource.value=Math.min(resource.value,max);
  if(resource.value<spend)throw new Error(`PC insuficientes: precisa de ${spend}, possui ${resource.value}. O ponto do Jujutsu só chega após executar.`);
  resource.value=Math.min(max,resource.value-spend+gain);
  return next;
}
export function encounterKaratePlan(actor,combat){
  const state=structuredClone(actor.getFlag('oprpg-native','karate')??{}),max=pcMaximum(actor);
  if(!max&&!state.combatId&&!(actor.system.resources??[]).some(resource=>resource.id===PC_ID))return {state,resources:actor.system.resources,changed:false};
  const participating=combat?.started&&combat.turns.some(turn=>turn.actor?.uuid===actor.uuid);
  const resources=pcPlan(actor),resource=resources.find(value=>value.id===PC_ID);
  if(participating&&max){
    if(state.combatId!==combat.id){state.combatId=combat.id;resource.value=state.startedId===combat.id?resource.value:6;state.startedId=combat.id;delete state.samehada;delete state.samehadaHit;delete state.blessing;delete state.seikenTurn;}
  }else if(state.combatId){resource.value=0;delete state.combatId;delete state.samehada;delete state.blessing;}
  return {state,resources,changed:JSON.stringify(resources)!==JSON.stringify(actor.system.resources??[])||JSON.stringify(state)!==JSON.stringify(actor.getFlag('oprpg-native','karate')??{})};
}
export function karateGrabs(source){
  const actors=new Map([...(globalThis.game?.actors??[]),...(globalThis.game?.combat?.turns??[]).map(turn=>turn.actor).filter(Boolean)].map(actor=>[actor.uuid,actor]));
  return [...actors.values()].filter(actor=>[...(actor.effects??[])].some(effect=>!effect.disabled&&!effect.isSuppressed&&effect.flags?.['oprpg-native']?.karate?.kind==='hinowara'&&effect.flags['oprpg-native'].karate.sourceUUID===source?.uuid));
}
export function karateFollowupAttack(previous,epoch){
 if(!previous?.unarmed||!previous.attack||previous.epoch!==epoch)return null;
 const target=[...(globalThis.game?.user?.targets??[])].map(token=>token.actor).find(target=>target&&target.uuid===previous.targetActorUUID);
 if(previous.attack.hit===false)return null;
 if(previous.attack.hit===true)return previous;
 if(target&&previous.attack.natural!==1&&previous.attack.total>=target.system.defense.rating)return previous;
 return null;
}
export function seikenDice(level,alternate=false){return `${level>=9?9:level>=6?6:level>=3?2:1}d${alternate?10:6}`;}
export function karateActivity(item,activity,resolution,variantId){
  if(item?.actor&&karateLevel(item.actor.system)>0&&item.type==='weapon'&&resolution?.kind==='attack'&&weaponProperties(item).unarmed){
    resolution={...resolution};
    if(karateEffect(item.actor,'giganteum'))resolution.structureMultiplier=Math.max(resolution.structureMultiplier??1,2);
    if(karateFeature(item.actor,'umidaiko',10))Object.assign(resolution,{ignoreResistanceImmunity:true,ignoreReductions:true,bypassTemporaryHP:true});
    if(!reviewedKarate(item))return {activity,resolution};
  }
  if(!reviewedKarate(item)||!item.actor)return {activity,resolution};
  activity={...activity};resolution={...resolution};const actor=item.actor;
  if(item.type==='feature'){
    resolution.kind='utility';activity.range='Pessoal';
    if(item.system.identifier==='seiken'){Object.assign(activity,{attribute:'strength',proficient:true,activation:'action',damageFormula:seikenDice(karateLevel(actor.system)),range:'Cone de 6 m'});Object.assign(resolution,{kind:'attack',addAttributeToAttack:true,addAttributeToDamage:true});}
    if(item.system.identifier==='jujutsu-homem-peixe')activity.range='Toque';
    if(item.system.identifier==='umidaiko')activity.range='Até 1,5 m';
  }
  if(['technique','auxiliary'].includes(item.type)){
    activity.attribute=actor.getFlag('oprpg-native','karateAttribute')==='dexterity'?'dexterity':'strength';
    activity.karateGrade=variantId==='yabusame'?3:item.system.grade;
    if(item.type==='technique'&&activity.range!=='Toque'&&karateTrait(actor,'ultramarine'))activity.damageFormula=activity.damageFormula.replace(/^(\d+)d(\d+)/,(_all,count,faces)=>`${Number(count)+classParameter(actor,KARATE,'mizugokoro','ultramarine',2)}d${faces}`);
    if(item.type==='technique'&&karateEffect(actor,'giganteum'))resolution.saveDisadvantage=true;
    if(item.type==='technique'&&activity.range==='Toque'&&karateFeature(actor,'umidaiko',10))Object.assign(resolution,{ignoreResistanceImmunity:true,ignoreReductions:true,bypassTemporaryHP:true});
    const dc=resolution.saveDC??karateFeatureDC(actor);if(resolution.kind==='save')resolution.saveDC=dc;
    const id=item.system.identifier;
    if(id==='uchimizu'&&variantId!=='yabusame'){
      Object.assign(resolution,{secondarySaveAttribute:'constitution',secondaryStatus:'bleeding',saveDC:dc,techniqueTarget:true});
      if(resolution.kind==='attack'&&(!activity.area?.shape||activity.area.shape==='auto'))activity.area={...activity.area,shape:'none'};
    }
    if(id==='mawashigeri')Object.assign(resolution,{secondarySaveAttribute:'strength',saveDC:dc,push:6,pushMaximumTargetSize:'large',karateCollision:'2d8',techniqueTarget:true});
    if(id==='samegawara-seiken'&&variantId==='onda'){
      activity.activation='other';
      if(!activity.area?.shape||activity.area.shape==='auto')activity.area={...activity.area,shape:'none'};
      Object.assign(resolution,{countsAsTechnique:false,ignoreBudget:true,saveDC:dc,techniqueTarget:true});
    }
    if(id==='yarinami'){
      resolution.structureMultiplier=2;
      if(!activity.area?.shape||activity.area.shape==='auto')activity.area={...activity.area,shape:'none'};
    }
    if(id==='shizurase'){
      Object.assign(resolution,{shizurase:true,techniqueTarget:true});
      if(!activity.area?.shape||activity.area.shape==='auto')activity.area={...activity.area,shape:'none'};
    }
    if(id==='dai-uzu')Object.assign(resolution,{kind:'save',saveAttribute:'strength',saveDC:dc,whirlpool:true,techniqueTarget:true});
    if(id==='soshark')Object.assign(resolution,{maximumTargetSize:'large',secondarySaveAttribute:'strength',secondaryStatus:'grappled',saveDC:dc,damageOnSecondaryFailure:true,repeatSave:true,techniqueTarget:true});
    if(id==='gyojin-karate-ogi-buraikan')Object.assign(resolution,{secondarySaveAttribute:'constitution',secondaryStatus:'lethargic',saveDC:dc,repeatSave:true,statusSeconds:60,techniqueTarget:true});
    if(id==='gyojin-karate-ogi-onigawara-seiken'&&variantId==='execucao')Object.assign(resolution,{executeBelow:100,techniqueTarget:true});
  }
  return {activity,resolution};
}
export function karateDiscount(item,system,activity){return reviewedKarate(item)&&item.type==='technique'&&karateTrait(system.parent,'kindness')?(activity?.karateGrade??item.system.grade)*classParameter(system.parent,KARATE,'gentileza-do-mar','reduction',1):0;}
export function jujutsuPlan(actor,{move,d10=0,push=0,save='normal',reaction=false}={}){
  if(!karateFeature(actor,'jujutsu-homem-peixe',3))throw new Error('Jujutsu exige nível 3 de Carateca.');
  if(!['hikishio','uzushio','nageru','hinowara'].includes(move))throw new Error('Movimento desconhecido.');
  if(![d10,push].every(value=>Number.isInteger(value)&&value>=0&&value<=3)||!['normal','disadvantage','fail'].includes(save))throw new Error('Melhoria de Jujutsu inválida.');
  if(d10&&!['hikishio','uzushio'].includes(move)||push&&move!=='uzushio'||save!=='normal'&&!['hikishio','uzushio'].includes(move)||reaction&&!['hikishio','uzushio'].includes(move))throw new Error('Essa melhoria não se aplica ao movimento.');
  if(d10&&push&&KARATE_DECISIONS.uzushioCanCombine!==true)throw new Error('Escolha apenas uma melhoria de dano para Uzushio: d10 ou d6 com empurrão.');
  const spend=d10+push+(save==='fail'?3:save==='disadvantage'?1:0);
  const resources=pcMaximum(actor)?pcPlan(actor,{spend,gain:1}):spend?pcPlan(actor,{spend}):structuredClone(actor.system.resources);
  const formula=move==='hikishio'?'1d10':move==='uzushio'?'1d6':'';
  return {resources,spend,gain:pcMaximum(actor)?1:0,formula:formula?`${formula}${d10?` + ${d10}d10`:''}${push?` + ${push}d6`:''}`:'',push:move==='uzushio'?3+3*push:0,saveDisadvantage:save==='disadvantage',automaticFailure:save==='fail'};
}

export function removeKarateDice(formula,count){
  return formula.replace(/\b(\d+)d(\d+)\b/g,(term,amount,faces)=>{const removed=Math.min(Number(amount),count);count-=removed;return Number(amount)===removed?'0':`${Number(amount)-removed}d${faces}`;});
}
