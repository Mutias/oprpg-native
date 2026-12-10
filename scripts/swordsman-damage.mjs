import {actorCommand} from './services.mjs';
import {swordsmanLevel,swordsmanState,swordsmanWielded} from './swordsman-rules.mjs';
import {combatContext} from './combat-rules.mjs';
import {refreshActivityDamage} from './activity-chat.mjs';
export async function swordDamageFloor(roll){
 const maximum=await new Roll(roll.formula).evaluate({maximize:true}),floor=Math.ceil(maximum.dice.reduce((sum,die)=>sum+die.total,0)/2),actual=roll.dice.reduce((sum,die)=>sum+die.total,0);
 if(actual>=floor)return roll;
 const add=await new Roll(`0 + ${floor-actual}`).evaluate();return Roll.fromTerms([...roll.terms,...add.terms.slice(1)]);
}
export async function rememberSwordDamage(item,roll,operation){
 if(item.type!=='weapon'||swordsmanLevel(item.actor?.system)<2||!swordsmanWielded(item.actor).some(entry=>entry.item.id===item.id)||!/^\s*\d+d\d+(?=\s|[+-]|$)/i.test(item.system.activity.damageFormula))return;
 const actor=item.actor;
 await actorCommand(actor,async()=>{const state=swordsmanState(actor);state.damageRoll={id:foundry.utils.randomID(),requestId:operation?.requestId??null,itemUUID:item.uuid,json:JSON.stringify(roll.toJSON()),ownTerm:0};await actor.update({'flags.oprpg-native.swordsman':state});});
}
export function adjustSwordDamage(actor,{kind,index}={}){
 return actorCommand(actor,async()=>{
  const state=swordsmanState(actor),saved=state.damageRoll,context=combatContext(game.combat,actor),previous=actor.getFlag('oprpg-native','lastActivity');
  if(!saved||previous?.requestId!==saved.requestId)throw new Error('Role o dano do ataque que será ajustado.');
  if([...game.actors].some(target=>(target.getFlag('oprpg-native','resolvedActivities')??[]).includes(saved.requestId)))throw new Error('O dano deste ataque já foi aplicado a um alvo.');
  const roll=Roll.fromJSON(saved.json),die=roll.dice[saved.ownTerm],result=die?.results[index];
  if(!result||result.active===false||result.discarded||!Number.isInteger(index))throw new Error('Escolha um dado próprio da arma efetivamente rolado.');
  const old=result.result;
  if(kind==='reroll'){
   if(swordsmanLevel(actor.system)<2||![1,2].includes(old)||(state.rerolledRequests??[]).includes(saved.requestId))throw new Error('Controle do Fio permite repetir um dado 1 ou 2 uma vez por ataque.');
   const replacement=await new Roll(`1d${die.faces}`).evaluate();result.result=replacement.total;state.rerolledRequests=[...(state.rerolledRequests??[]),saved.requestId].slice(-64);
  }else if(kind==='maximize'){
   if(swordsmanLevel(actor.system)<10)throw new Error('Corte Deliberado exige Espadachim 10.');
   result.result=die.faces;state.deliberateTurn=context?.ownEpoch??null;
  }else throw new Error('Ajuste de dano desconhecido.');
  const adjusted=Roll.fromTerms(roll.terms);saved.json=JSON.stringify(adjusted.toJSON());await actor.update({'flags.oprpg-native.swordsman':state});
  if(!await refreshActivityDamage(actor,saved.requestId,adjusted))try{await adjusted.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`${kind==='reroll'?'Controle do Fio':'Corte Deliberado'} · ${old} → ${result.result}; substitui a rolagem de dano anterior. Adicionais separados permanecem iguais.`});}catch{}
  return adjusted;
 });
}
