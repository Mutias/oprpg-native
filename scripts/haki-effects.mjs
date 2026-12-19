import {weaponProperties} from './weapon-mechanics.mjs';
import {masteryParameter,masteryTrait} from './mastery-rules.mjs';
import {hakiRank,hakiParameter,hakiEnabled,hakiState,hakiEffect,PHYSICAL} from './haki-rules.mjs';
export function activeHakiRank(actor,id){return actor?.system.haki?.active?.includes(id)&&hakiEnabled(actor,id)&&(id!=='corpo-armadurado'||hakiEffect(actor,id))?hakiRank(actor,id):0;}
export function hasInternalDestruction(actor){return Boolean(actor?.system?.haki&&hakiRank(actor,'destruicao-interna')>0&&hakiEnabled(actor,'destruicao-interna'));}
export function armamentFlameDamageOptions(actor){
 return [
  {value:'bludgeoning',label:'Contundente'},
  {value:'slashing',label:'Cortante'},
  {value:'piercing',label:'Perfurante'},
  {value:'fire',label:'Fogo'},
  ...(hasInternalDestruction(actor)?[{value:'true',label:'Verdadeiro'}]:[])
 ];
}
export function armamentFlameDamageType(actor){
 const allowed=armamentFlameDamageOptions(actor).map(option=>option.value);
 const chosen=hakiState(actor)?.flameDamageType;
 return allowed.includes(chosen)?chosen:'fire';
}
export function applyInternalDestructionToComponents(actor,components=[]){
 if(!hasInternalDestruction(actor))return components;
 return components.map(component=>component&&PHYSICAL.includes(component.type)?{...component,hakiOriginalType:component.hakiOriginalType??component.type,type:'true'}:component);
}
export function hakiOffensiveFormula(actor,rank=hakiRank(actor,'endurecimento-ofensivo')){
 const body=activeHakiRank(actor,'corpo-armadurado');
 if(rank>=3&&masteryTrait(actor,'forca-lendaria'))return masteryParameter(actor,'forca-lendaria',body?'armored':'offensive','1d10');
 return hakiParameter(actor,'endurecimento-ofensivo',(body>=3?'armored':'damage')+rank,(body>=3?['1d4','1d6','1d8']:['1','1d4','1d6'])[rank-1]);
}
export function hakiDamageComponents(item,activity,resolution){
 const actor=item.actor,rank=activeHakiRank(actor,'endurecimento-ofensivo'),type=resolution.hakiOriginalType??resolution.damageType,components=[];
 const flameActive=activeHakiRank(actor,'chama-do-armamento'),flameType=armamentFlameDamageType(actor);
 if(item.type==='weapon'&&rank&&PHYSICAL.includes(type)){
  const formula=hakiOffensiveFormula(actor,rank);
  components.push({formula:String(formula),type:flameActive?flameType:resolution.damageType,label:'Endurecimento Ofensivo',haki:true});
 }
 if(item.type==='technique'&&PHYSICAL.includes(type)&&flameActive>=3){const faces=new Roll(activity.damageFormula,actor.getRollData()).dice[0]?.faces,grade=item.system.grade??activity.grade??1;if(faces)components.push({formula:`${hakiParameter(actor,'chama-do-armamento','dice',grade,{grau:grade})}d${faces}`,type:flameType,label:'Chama do Armamento',haki:true,capAtMainMaximum:true});}
 const state=hakiState(actor);
 if(item.type==='technique'&&resolution.kind!=='healing'&&state.crushingDice){const faces=new Roll(activity.damageFormula,actor.getRollData()).dice[0]?.faces;if(faces)components.push({formula:state.crushingDice+'d'+faces,type:resolution.damageType,label:'Presença Esmagadora',haki:true,hakiCrushing:true});}
 if(item.type==='technique'&&state.extraordinaryReady){const faces=new Roll(activity.damageFormula,actor.getRollData()).dice[0]?.faces;if(faces)components.push({formula:state.extraordinaryReady+'d'+faces,type:resolution.damageType,label:'Previsão Sobrenatural',haki:true,hakiExtraordinary:true,capAtMainMaximum:true});}
 return applyInternalDestructionToComponents(actor,components);
}
export function hakiInfusedForms(actor){
 const rank=hakiRank(actor,'ataque-infuso');if(!rank)return [];
 const defaults=['melee','unarmed','ranged'].slice(0,rank);
 const saved=hakiState(actor)?.infusedForms;
 if(!Array.isArray(saved)||!saved.length)return defaults;
 return saved.filter(v=>['unarmed','melee','ranged'].includes(v)).slice(0,rank);
}
export function hakiInfusedApplies(actor,item,activity={},resolution={}){
 if(!hakiEnabled(actor,'ataque-infuso'))return false;
 const type=resolution.hakiOriginalType??resolution.damageType;
 if(item.type==='technique')return PHYSICAL.includes(type);
 if(item.type!=='weapon')return false;
 const forms=hakiInfusedForms(actor);
 if(!forms.length)return false;
 const props=item.system?.weapon?.properties??[],tags=item.system?.tags??[];
 const isUnarmed=['desarmado','ataque-desarmado'].includes(item.system?.identifier)||tags.includes('weaponCategory:unarmed')||tags.includes('weaponCategory:corporal')||Boolean(activity.blacklegKick);
 if(isUnarmed)return forms.includes('unarmed');
 const isRanged=tags.includes('weaponCategory:armas-de-fogo')||weaponProperties(item).ranged||props.some(p=>/muni|alcance\s+\d+|disparo/i.test(p));
 return forms.includes(isRanged?'ranged':'melee');
}
export function hakiActivity(item,activity,resolution){
 const actor=item.actor;if(!actor?.system.haki)return {activity,resolution};
 resolution={...resolution};const type=resolution.hakiOriginalType??resolution.damageType;
 if(resolution.kind!=='healing'&&hasInternalDestruction(actor)&&PHYSICAL.includes(type)){resolution.hakiOriginalType=type;resolution.damageType='true';}
 if(!['weapon','technique'].includes(item.type))return {activity,resolution};
 if(hakiInfusedApplies(actor,item,activity,resolution)){resolution.hakiAttack=true;resolution.ignoreNonHakiResistance=true;}
 if(item.type==='technique'&&activeHakiRank(actor,'chama-do-armamento')>=2&&PHYSICAL.includes(type))resolution.hakiMinimumHalf=true;
 if(item.type==='weapon'&&hakiState(actor).commonCredit){activity={...activity,activation:'other'};resolution.ignoreBudget=true;}
 if(item.type==='weapon'&&hakiState(actor).royalReady)Object.assign(resolution,{hakiRoyal:true,maximizeDamage:true,autoHit:true});
 return {activity,resolution};
}
export function hakiMaximizesCommonDamage(actor,natural,critical=false){const rank=activeHakiRank(actor,'emissao-ofensiva');return Boolean(rank&&!critical&&natural<20&&natural>=hakiParameter(actor,'emissao-ofensiva','natural',20-2*rank));}
export function additionalMeleeReach(actor){const fruit=actor.system.fruit;return (activeHakiRank(actor,'emissao-ofensiva')?hakiParameter(actor,'emissao-ofensiva','reach',1.5):0)+(fruit?.category==='zoan'&&fruit.form==='animal'&&fruit.traits?.includes('animal-grande')?1.5:0);}
