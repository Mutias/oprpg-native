import {classParameter} from './class-effects.mjs';
import {martialDamage,weaponProperties} from './weapon-mechanics.mjs';
import {combatContext} from './combat-rules.mjs';
export const basicParameter=(actor,id,key,fallback)=>classParameter(actor,'basic-defense',id,key,fallback);
export const basicEffect=(actor,id)=>[...(actor?.effects??[])].find(e=>!e.disabled&&!e.isSuppressed&&e.flags?.['oprpg-native']?.basic?.kind===id&&(e.flags['oprpg-native'].basic.until??Infinity)>(globalThis.game?.time?.worldTime??0));
export function basicAbility(actor,id){
 const item=[...(actor?.items??[])].find(item=>item.type==='feature'&&item.system?.identifier===id&&item.system?.tags?.includes('basic-ability'));
 return item&&(!item.getFlag?.('oprpg-native','classEffectsVersion')||[...(item.effects??[])].some(effect=>!effect.disabled&&!effect.isSuppressed&&effect.transfer!==false&&effect.flags?.['oprpg-native']?.classAutomation?.identifier===id))?item:null;
}
export function warriorUnarmedDamage(actor){
 if(!basicAbility(actor,'corpo-de-guerreiro'))return null;
 const level=actor.system.progression.level,faces=classParameter(actor,'basic-defense','corpo-de-guerreiro','unarmedDie',level>=16?10:level>=11?8:level>=6?6:4);
 return faces>0?'1d'+faces:null;
}
export function basicCommonDamage(actor,formula,{ranged=false,identifier='',unarmed=false,martial=false}={}){
 const choices=basicAbility(actor,'quebrador-de-regras')?.getFlag?.('oprpg-native','basicChoices')??{};
 const selectedUnarmed=['unarmed','ataque-desarmado','desarmado','chute-black-leg','cyborg-corporal','guerrilheiro-corporal','rokushiki-corporal'].includes(choices.weapon);
 const magnificent=choices.choices?.includes('strength')&&(
  selectedUnarmed?unarmed||martial:!unarmed&&choices.weapon===identifier
 );
 let result=formula;
 const step=value=>{const match=value.match(/^(1d(?:4|6|8|10|12)|1)(?=\s|$|[+-])(.*)$/);return match?martialDamage(match[1],{allow2d6:actor.system.combat.martial2d6})+match[2]:value;};
 if(ranged&&basicAbility(actor,'mira-treinada')&&basicParameter(actor,'mira-treinada','enabled',1)>0)result=step(result);
 if(!ranged&&magnificent)result=step(result);
 return result;
}
export function basicDifficulty(actor){return basicAbility(actor,'dificuldade-inefavel')?basicParameter(actor,'dificuldade-inefavel','difficulty',Math.floor(actor.system.proficiency.bonus/2)+(actor.system.progression.level>=9?3:actor.system.progression.level>=6?2:0)):0;}
export function basicRetreatEligible(system,item,activity){
 const actor=system.parent,credit=actor?.getFlag?.('oprpg-native','basicRetreat'),grade=activity.rokushikiGrade??activity.cyborgGrade??activity.guerrilheiroGrade??activity.blacklegGrade??activity.karateGrade??activity.swordsmanGrade??item.system.grade;
 if(!credit||credit.used||item.type!=='technique'||grade>3||!basicAbility(actor,'recuo-estrategico'))return false;
 const context=combatContext(globalThis.game?.combat,actor);return context?context.ownEpoch!==credit.ownEpoch:(globalThis.game?.time?.worldTime??0)<=credit.until;
}
export function basicHitDie(system,base){
 const item=basicAbility(system.parent,'quebrador-de-regras'),choices=item?.getFlag?.('oprpg-native','basicChoices');
 return choices?.choices?.includes('vitality')?Math.min(12,base+2):base;
}
export function basicCriticalAllowed(attacker,target){return !(target&&basicAbility(target,'prodigio-do-combate')&&attacker.system.defense.rating>target.system.defense.rating);}
export function basicMeleeRound(actor){if(!basicAbility(actor,'mira-treinada'))return null;const context=combatContext(globalThis.game?.combat,actor);return context?context.encounter+':'+context.round:null;}
export function applyBasicDifficulty(item,operation){
 const resolution=operation.resolution,bonus=basicDifficulty(item.actor);if(!bonus||resolution.basicDifficultyApplied===bonus)return operation;
 if(resolution.saveDC==null){if(resolution.kind!=='save'&&!resolution.secondarySaveAttribute)return operation;resolution.saveDC=item.actor.type==='npc'?item.actor.system.saveDifficulty:8+item.actor.system.proficiency.bonus+item.actor.system.attributes[operation.activity.attribute].modifier;}
 resolution.saveDC+=bonus;resolution.basicDifficultyApplied=bonus;return operation;
}
export function basicActivity(item,activity,resolution){
 const actor=item.actor,level=actor.system.progression.level,components=[];
 if(['technique','auxiliary'].includes(item.type)&&basicAbility(actor,'perito-em-tecnicas')){
  const trimmedFormula=(activity.damageFormula??'').trim();
  if(level>=10&&/^(\d+)d(\d+)(\s*[+-].*)?$/.test(trimmedFormula)){
   const original=(item.system.activity?.damageFormula??'').trim().match(/^\d+d(\d+)/),current=trimmedFormula.match(/^(\d+)d(\d+)(\s*[+-].*)?$/);
   if(current&&(!original||Number(current[2])<=Number(original[1]))){const stepped=martialDamage('1d'+current[2]);activity={...activity,damageFormula:stepped.replace(/^1d/,current[1]+'d')+(current[3]??'')};}
  }
  if(level>=5&&/instant/i.test(activity.duration??'')){
   const modifier=actor.system.attributes[activity.attribute]?.modifier??0;
   const count=new Set([...(globalThis.game?.user?.targets??[])].map(t=>t.actor?.uuid).filter(Boolean)).size;
   resolution={...resolution,basicPeritoModifier:modifier,basicDamageModifier:count>1?Math.floor(modifier/2):modifier};
  }
 }
 const prep=basicEffect(actor,'preparacao-para-a-batalha');
 if(prep){resolution={...resolution,basicMinimumHalf:true};if(['technique','auxiliary'].includes(item.type)&&/^\d+d\d+/.test(activity.damageFormula??'')){const faces=activity.damageFormula.match(/^\d+d(\d+)/)[1];components.push({formula:basicParameter(actor,'preparacao-para-a-batalha','dice',3)+'d'+faces,type:resolution.damageType,label:'Preparação para a Batalha',capAtMainMaximum:true});}}
 if(item.type==='weapon'&&basicAbility(actor,'prodigio-do-combate')){const mode=basicAbility(actor,'prodigio-do-combate').getFlag?.('oprpg-native','basicChoices')?.critical;const ranged=weaponProperties(item).ranged;if(mode===(ranged?'ranged':'melee'))resolution={...resolution,criticalThreshold:Math.min(resolution.criticalThreshold??20,basicParameter(actor,'prodigio-do-combate','critical',19))};}
 const result={activity,resolution,components};applyBasicDifficulty(item,result);return result;
}
export function basicAidChanges(actor,changes){
 const aid=actor.getFlag('oprpg-native','basicAidTemporary');if(!aid)return;
 const get=path=>Object.hasOwn(changes,path)?changes[path]:path.split('.').reduce((v,k)=>v?.[k],changes);
 if(get('flags.oprpg-native.basicAidTemporary')===null)return;
 const temp=get('system.vitality.temporary'),source=get('flags.oprpg-native.temporarySource');
 if(temp===0||temp>actor.system.vitality.temporary||source!==undefined&&source!=='basic:primeiros-socorros'){
  foundry.utils.setProperty(changes,'flags.oprpg-native.basicAidPending',aid);
  foundry.utils.setProperty(changes,'flags.oprpg-native.basicAidTemporary',null);
 }
}
export async function basicDamageFloor(roll,extras=[]){
 let maximum=(await roll.clone().evaluate({maximize:true})).total;
 for(const part of extras.filter(p=>!p.capAtMainMaximum))maximum+=(await new Roll(part.formula).evaluate({maximize:true})).total;
 const total=roll.total+extras.reduce((sum,p)=>sum+p.total,0),difference=Math.ceil(maximum/2)-total;
 if(difference<=0)return roll;
 const add=await new Roll('0 + '+difference).evaluate();return Roll.fromTerms([...roll.terms,...add.terms.slice(1)]);
}
