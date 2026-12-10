export function combatContext(combat,actor) {
  if(!combat?.started)return null;
  const matches=combat.turns.filter(turn=>turn.actor?.uuid===actor.uuid);
  if(matches.length!==1)return null;
  const controlled=actor.getFlag?.('oprpg-native','controlledMount');
  const rider=controlled?.combatId===combat.id?combat.turns.find(turn=>turn.actor?.uuid===controlled.riderUUID):null;
  const acting=rider??matches[0],index=combat.turns.indexOf(acting);
  const ownRound=combat.turn>=index?combat.round:combat.round-1;
  return {encounter:combat.id,round:combat.round,turn:combat.turn,actorUUID:actor.uuid,trackActions:game.settings.get('oprpg-native','actionTracking')===true,globalEpoch:`${combat.id}:${combat.round}:${combat.turn}`,ownEpoch:`${combat.id}:${matches[0].id}:${ownRound}`,ownRound,isOwnTurn:combat.combatant?.id===acting.id,legendaryWindow:combat.getFlag("oprpg-native","endTurnWindow")};
}
export function activationPlan(state,{context,category,activation,attacksPerAction=1,ignoreBudget=false,countsAsTechnique=true,legendaryCost=1,legendaryValue=0,legendaryMax=0,reactive=false,authorityLimited=false}) {
  if(activation==='reaction'&&state.basicNoReactions)throw new Error('As reações estão impedidas por Prodígio do Combate.');
  if(activation==='reaction'&&state.hakiNoReactions)throw new Error('As reações estão impedidas por Previsão Especial.');
  if(!context){
    if(activation==='legendary'&&legendaryValue<legendaryCost)throw new Error('Sem reserva lendária suficiente.');
    return {state:structuredClone(state),legendaryValue:activation==='legendary'?legendaryValue-legendaryCost:legendaryValue};
  }
  if((ignoreBudget&&activation!=="legendary")||["passive","other"].includes(activation))return {state:structuredClone(state),legendaryValue};
  const next=structuredClone(state);
  if(next.ownEpoch!==context.ownEpoch) {
    Object.assign(next,{ownEpoch:context.ownEpoch,actionUsed:false,powerfulUsed:false,bonusUsed:false,reactionUsed:false,attacksRemaining:0,specialAttacks:0,movementSpent:0,dashes:0,dodging:false,readyTrigger:''});
    if(context.ownRound>=1)legendaryValue=legendaryMax;
  }
  if(authorityLimited&&['action','powerful','bonus'].includes(activation)&&(next.actionUsed||next.powerfulUsed||next.bonusUsed)){
    throw new Error('Emissão de Autoridade permite apenas uma entre Ação, Ação Poderosa ou Ação Bônus neste turno.');
  }
  if(activation==="action") {
    if(category==="weapon") {
      if(!next.actionUsed){next.actionUsed=true;next.attacksRemaining=attacksPerAction-1;}
      else if(next.attacksRemaining>0)next.attacksRemaining--;
    }else next.actionUsed=true;
  }
  if(activation==="powerful")next.powerfulUsed=true;
  if(activation==="bonus")next.bonusUsed=true;
  if(reactive&&next.reactionEpoch!==context.globalEpoch)next.reactionUsed=false;
  if(activation==="reaction"){next.reactionEpoch=context.globalEpoch;next.reactionUsed=true;}
  if(activation==="legendary") {
    if(legendaryValue<legendaryCost)throw new Error("Sem reserva lendária suficiente.");
    legendaryValue-=legendaryCost;next.legendaryWindowEpoch=context.globalEpoch;
  }
  if(countsAsTechnique&&["technique","auxiliary"].includes(category)&&activation!=="bonus") {
    next.techniqueEpoch=context.globalEpoch;
  }
  return {state:next,legendaryValue};
}
