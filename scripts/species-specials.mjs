import {actorCommand} from './services.mjs';
import {activationPlan,combatContext} from './combat-rules.mjs';
import {lifecycleOf} from './lifecycle.mjs';
import {mixedSpeciesData} from './species-rules.mjs';
export async function composeMixedSpecies(options){
  if(!game.user.isGM||!options.traitsConfirmed)throw new Error('O Narrador escolhe duas origens e confirma os traços, tamanho e Dois Mundos.');
  return Item.create(mixedSpeciesData(options));
}
export async function setTransformation(actor,{mode,confirmed=false}){
  return actorCommand(actor,async()=>{
    const state=lifecycleOf(actor),context=combatContext(game.combat,actor);
    if(mode==='end'){
      if(!state.sulong||!confirmed)throw new Error('Confirme um turno sem olhar para a lua e uma ação para cobrir os olhos.');
      const plan=activationPlan(actor.system.combat.state,{context,category:'common',activation:'action'});delete state.sulong;await actor.update({'flags.oprpg-native.lifecycle':state,'system.combat.state':plan.state});return;
    }
    const ancestry=[actor.system.identity.species.identifier,...actor.system.identity.species.ancestries];
    if(state.sulong)throw new Error('A forma Sulong já está ativa.');
    if(mode!=='sulong'||!confirmed||!ancestry.some(key=>key.startsWith('minks')))throw new Error('Sulong exige origem Mink e lua cheia observada por seis segundos.');
    const plan=activationPlan(actor.system.combat.state,{context,category:'common',activation:'action'});
    state.sulong={startedAt:game.time.worldTime,combat:context?.encounter,round:context?.round,controlled:actor.items.some(item=>item.type==='training'&&item.system.identifier==='leao-da-lua'&&item.system.training.state==='learned')};
    await actor.update({'flags.oprpg-native.lifecycle':state,'system.combat.state':plan.state});
    if(!state.sulong.controlled)ui.notifications.warn('Sulong está sob controle dos instintos; o Narrador conduz as ações.');
  });
}
