import {martialDamage} from './weapon-mechanics.mjs';
import {classParameter} from './class-effects.mjs';
export const BLACKLEG='black-leg';
export const blacklegLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===BLACKLEG)?.levels??0;
export const reviewedBlackleg=item=>item?.flags?.['oprpg-native']?.blacklegReviewed===1;
export const blacklegItem=item=>reviewedBlackleg(item)&&item.system.tags?.includes('style:'+BLACKLEG);
export const blacklegKick=item=>blacklegItem(item)&&item.system.identifier==='chute-black-leg';
export const blacklegMartial=system=>(system?.progression?.receipts??[]).flatMap(receipt=>receipt.benefits??[]).some(benefit=>benefit.key==='catalog:feature-pernas-marciais-black-leg');
export const blacklegExpertise=system=>{
 const name=(system?.progression?.receipts??[]).flatMap(receipt=>receipt.benefits??[]).findLast(benefit=>benefit.key.startsWith('Black Leg · expertise: '))?.key.slice('Black Leg · expertise: '.length);
 return name?.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
};
export const blacklegState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','blackleg')??{});
export function blacklegParageDice(actor){const value=actor.type==='npc'?Number(actor.system.challenge):actor.system.progression.level;return Number.isInteger(value)&&value>=0?value:null;}
export const blacklegPrimary=system=>(system?.progression?.receipts??[]).some(receipt=>
 receipt.styleKey===BLACKLEG&&receipt.benefits?.some(benefit=>benefit.key==='Black Leg · atributo primário: Destreza')
)?'dexterity':'strength';
export const blacklegBoundaryActive=(actor,boundary)=>Boolean(boundary&&blacklegEffectActive(actor,{flags:{'oprpg-native':{blackleg:{boundary}}}}));
export const blacklegPact=actor=>!blacklegState(actor).pactBroken&&(actor?.system?.progression?.receipts??[]).flatMap(receipt=>receipt.benefits??[]).some(benefit=>benefit.key==='catalog:feature-pacto-sagrado-black-leg');
export const blacklegPactBonus=(actor,target,skill)=>['performance','persuasion'].includes(skill)&&blacklegPact(actor)&&[...(target?.effects??[])].some(effect=>effect.flags?.['oprpg-native']?.blackleg?.kind==='pact-charm'&&effect.flags['oprpg-native'].blackleg.sourceUUID===actor.uuid&&blacklegEffectActive(target,effect))?10:0;
export function blacklegKicker(level,size){
 const entries={small:{level:1,power:0,exhaustion:0,seconds:0},medium:{level:6,power:1,exhaustion:0,seconds:0},large:{level:11,power:2,exhaustion:1,seconds:30},huge:{level:11,power:2,exhaustion:1,seconds:30},immense:{level:16,power:3,exhaustion:2,seconds:60}};
 const plan=entries[size];if(!plan||level<plan.level)throw new Error('O tamanho escolhido não está disponível para Kicker neste nível.');return plan;
}
export function blacklegAdvanceSequence(actor,state){
 const sequence=state.sequence;if(!sequence||typeof sequence!=='object')return;
 while(sequence.events?.length&&sequence.events[0].resolved!==null){
  const event=sequence.events.shift();sequence.hits=event.resolved?(sequence.hits??0)+1:0;
  if(sequence.hits>=2&&state.diableCreditTurn!==event.ownEpoch&&blacklegBoundaryActive(actor,event.boundary)){
   state.diableCreditTurn=event.ownEpoch;state.diableCredit={boundary:event.boundary,used:false};
  }
 }
}
export function blacklegExtraKicks(state,context){
 return context?.isOwnTurn&&state.wayEpoch===context.ownEpoch?state.extraKicks??0:0;
}
export function blacklegParryCounter(state,context){
 const counter=state.parryCounter;
 const epoch=context?.globalEpoch??`time:${globalThis.game?.time?.worldTime??0}`;
 return counter?.sourceUUID&&!counter.used&&counter.epoch===epoch?counter:null;
}
export const blacklegCredit=actor=>{const credit=blacklegState(actor).diableCredit;return credit&&!credit.used&&blacklegBoundaryActive(actor,credit.boundary)?credit:null;};
export const blacklegHits=(actor,context,targetUUID)=>{const hits=blacklegState(actor).hits;return hits?.epoch===(context?.globalEpoch??`time:${globalThis.game?.time?.worldTime??0}`)?hits.targets?.[targetUUID?.replaceAll('.','%2E')]??0:0;};
export const blacklegShootPending=actor=>blacklegEffect(actor,'shoot-pending');
export const blacklegBlocked=(actor,activation)=>Boolean([...(actor?.effects??[])].some(effect=>effect.flags?.['oprpg-native']?.blackleg?.kind==='shoot-block'&&effect.flags['oprpg-native'].blackleg.block===activation&&blacklegEffectActive(actor,effect)));
export function blacklegPactPenalty(actor,targetUUID,context){
 if(!context)return 0;
 return context.round>=1&&context.round<=10&&[...(actor?.effects??[])].some(effect=>{const data=effect.flags?.['oprpg-native']?.blackleg;return data?.kind==='pact-memory'&&data.sourceUUID===targetUUID&&blacklegEffectActive(actor,effect);})?-5:0;
}
export function blacklegEffectActive(actor,effect){
 const data=effect.flags?.['oprpg-native']?.blackleg,combat=globalThis.game?.combat;
 if(!data||effect.disabled||effect.isSuppressed||!data.boundary&&data.until!==undefined&&data.until<=(globalThis.game?.time?.worldTime??0))return false;
 if(!data.boundary&&combat?.started&&data.combat===combat.id&&(combat.round>data.endRound||combat.round===data.endRound&&combat.turn>=data.endTurn))return false;
 if(data.boundary){const boundary=data.boundary;if(!combat?.started||boundary.combat!==combat.id)return false;const index=combat.turns.findIndex(turn=>turn.actor?.uuid===boundary.actorUUID);if(index<0||combat.round>boundary.round||combat.round===boundary.round&&(boundary.point==='start'?combat.turn>=index:combat.turn>index))return false;}
 return true;
}
export const blacklegEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.blackleg?.kind===kind&&blacklegEffectActive(actor,effect));
export const blacklegFireDie=(level,ifrit=false)=>ifrit?12:level>=11?8:level>=7?6:4;
export function blacklegMovement(level){return level>=12?18:level>=8?15:level>=3?12:0;}
export function blacklegMoved(actor,context){const movement=blacklegState(actor).movement;return movement?.epoch===(context?.globalEpoch??`time:${globalThis.game?.time?.worldTime??0}`)?movement.distance:0;}
export function blacklegActivity(item,activity,resolution){
 const actor=item.actor,level=blacklegLevel(actor?.system),own=blacklegItem(item);if(!level)return {activity,resolution,components:[]};
 if(own){
  activity={...activity,attribute:blacklegPrimary(actor.system)};resolution={...resolution};
  const profile=item.flags['oprpg-native'].blacklegProfiles?.[activity.blacklegVariant??'primary'];
  if(profile){activity={...activity,...profile.activity};resolution={...resolution,...profile.resolution};}
  if(['kick-shot','concasse','extra-hachis','beef-burst','anti-manner-kick-course'].includes(item.system.identifier))resolution.techniqueTarget=true;
  resolution.saveDC??=8+(actor.system.proficiency?.bonus??0)+(actor.system.attributes?.[activity.attribute]?.modifier??0);
 }
 if(blacklegKick(item)){
  activity.damageFormula=actor.system.combat.unarmedDamage;
  activity.blacklegBaseDamage=activity.damageFormula;
  if(blacklegMartial(actor.system))activity.damageFormula=martialDamage(activity.damageFormula,{allow2d6:actor.system.combat.martial2d6});
 }
 const diable=blacklegEffect(actor,'diable'),ifrit=diable?.flags['oprpg-native'].blackleg.ifrit,components=[];
 if(diable&&blacklegKick(item)){
  components.push({formula:classParameter(actor,BLACKLEG,'diable-jambe','kick',`1d${blacklegFireDie(level,ifrit)}`,{diable:blacklegFireDie(level,ifrit)}),type:'fire',label:ifrit?'Ifrit Jambe':'Diable Jambe',blackleg:true,ignoreResistance:Boolean(ifrit),ignoreImmunity:level>=19,blacklegHell:level>=19});
  if(ifrit)components.push({formula:String(classParameter(actor,BLACKLEG,'ifrit-jambe','damage',5)),type:'fire',label:'Ifrit Jambe · dano fixo',excludeFromCritical:true,blackleg:true,ignoreResistance:true,ignoreImmunity:level>=19,blacklegHell:level>=19});
 }
 if(diable&&item.type==='technique'&&activity.damageFormula){
  const faces=activity.damageFormula.match(/^\s*\d+d(\d+)(?=\s|[+-]|$)/i)?.[1]??activity.damageFormula.match(/\d+d(\d+)/i)?.[1];
  if(!faces)throw new Error('Diable Jambe exige que o dado próprio esteja no início da fórmula da técnica, por exemplo 6d10.');
  const grade=activity.blacklegGrade??activity.swordsmanGrade??activity.karateGrade??activity.rokushikiGrade??activity.guerrilheiroGrade??activity.cyborgGrade??item.system.grade;
  const count=level>=19&&own?classParameter(actor,BLACKLEG,'hell-memories','technique',grade,{grau:grade}):classParameter(actor,BLACKLEG,'diable-jambe','technique',Math.max(1,Math.floor(grade/2)),{grau:grade,meioGrau:Math.max(1,Math.floor(grade/2))});
  components.push({formula:`${count}d${faces}`,type:'fire',label:level>=19&&own?'Hell Memories':'Diable Jambe',blackleg:true,ignoreResistance:Boolean(ifrit),ignoreImmunity:level>=19,blacklegHell:level>=19});
 }
 if(ifrit&&own)resolution.ignoreResistanceTypes=[...new Set([...(resolution.ignoreResistanceTypes??[]),'fire'])];
 if(level>=19&&own){resolution.ignoreImmunityTypes=[...new Set([...(resolution.ignoreImmunityTypes??[]),'fire'])];resolution.blacklegHell=true;}
 return {activity,resolution,components};
}
