import {atiradorEffectActive} from './atirador-rules.mjs';
import {rokushikiEffect} from './rokushiki-rules.mjs';
import {blacklegBlocked} from './blackleg-rules.mjs';

export function techniqueEffects(actor){
 return [...(actor?.effects??[])].filter(effect=>{
  const flags=effect.flags?.['oprpg-native'];
  return flags?.techniqueRule&&!effect.disabled&&!effect.isSuppressed&&
   (!flags.atirador||atiradorEffectActive(actor,effect))&&
   (flags.techniqueRule.until??Infinity)>(globalThis.game?.time?.worldTime??0);
 });
}
export const techniqueRules=actor=>techniqueEffects(actor).map(effect=>effect.flags['oprpg-native'].techniqueRule);

export function comfortCredit(actor,context,action){
 if(!context?.isOwnTurn||!['attack','dash','hide','useObject'].includes(action))return false;
 const state=actor.system.combat.state;
 if(action==='attack'&&(state.ownEpoch!==context.ownEpoch||!state.actionUsed||state.attacksRemaining>0))return false;
 return actor.getFlag?.('oprpg-native','comfortEpoch')!==context.ownEpoch&&techniqueRules(actor).some(r=>r.extraAction);
}

export function checkTechniqueAction(actor,context,activation,category){
 const action=activation==='action',bonus=activation==='bonus',power=activation==='powerful',move=activation==='move';
 if((action||power)&&blacklegBlocked(actor,'action')||bonus&&blacklegBlocked(actor,'bonus')||activation==='reaction'&&blacklegBlocked(actor,'reaction')||move&&blacklegBlocked(actor,'movement')){
  throw new Error('Shoot impede esta opção até o início do próximo turno.');
 }
 const state=actor.system.combat?.state??{};
 const current=context&&state.ownEpoch===context.ownEpoch;
 const rules=[...techniqueRules(actor)];
 if(rokushikiEffect(actor,'oren'))rules.push({noReaction:true,actionChoice:true});
 for(const rule of rules){
  if(activation==='reaction'&&(rule.noReaction||rule.blockReaction))throw new Error('Uma técnica impede reações.');
  if((rule.noAction||rule.blockAction)&&(action||power)||bonus&&(rule.noBonus||rule.blockBonus)||move&&(rule.noMove||rule.noMovement))throw new Error('Uma técnica impede esta ação ou movimento.');
  if(!current)continue;
  if(rule.oneAttack&&category==='weapon'&&state.actionUsed)throw new Error('Uma técnica limita você a um ataque comum.');
  if(rule.exclusiveAction&&(action&&state.bonusUsed||bonus&&state.actionUsed)||
     rule.exclusiveActions&&(action&&state.powerfulUsed||power&&state.actionUsed))
   throw new Error('Uma técnica impede combinar essas ações no turno.');
  if(rule.actionChoice||rule.exclusiveMove){
   const choices=[state.actionUsed||action,!!state.movementSpent||move,
    rule.actionChoice?state.bonusUsed||bonus:state.powerfulUsed||power];
   if(choices.filter(Boolean).length>1)throw new Error('Escolha apenas uma das opções permitidas pela técnica neste turno.');
  }
 }
}
export async function applySaveEffects(actor,attribute,options){
 for(const effect of techniqueEffects(actor)){
  const rule=effect.flags['oprpg-native'].techniqueRule;
  if(attribute==='dexterity'&&rule.dexSaveAdvantage)options.advantage=true;
  if(rule.nextSaveDisadvantage)options.disadvantage=true;
  const consume=rule.saveAdvantage?.includes(attribute);
  if(consume)options.advantage=true;
  if(consume||rule.nextSaveDisadvantage)await effect.delete();
 }
 return options;
}
