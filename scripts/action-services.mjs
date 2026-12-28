import {checkTechniqueAction,comfortCredit} from './technique-effects.mjs';
import {rangedMovement,beforeUse,endWatch} from './ranged-techniques.mjs';
import {blacklegLevel,blacklegState,blacklegCredit} from './blackleg-rules.mjs';
import {swordsmanAura,swordsmanPosture,swordsmanLevel,swordsmanState} from './swordsman-rules.mjs';
import {blessingBudget} from './karate-services.mjs';
import {karateGrabs} from './karate-rules.mjs';
import {actorCommand} from './services.mjs';
import {bleedingBeforeMovement} from './runtime-events.mjs';
import {combatContext,activationPlan} from './combat-rules.mjs';
import {activeItemRules} from './item-rules.mjs';
import {conditionSet,conditionModifiers} from './conditions.mjs';
import {movementSpeeds,movementPlan,movementCounterPlan,underwaterBudget} from './mechanics.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
import {masteryStatuses} from './mastery-expanded-rules.mjs';
import {masteryEffect,masteryParameter,assertMasteryActivity} from './mastery-rules.mjs';

export const COMMON_ACTIONS=Object.freeze({help:'Ajudar',dash:'Disparada',hide:'Esconder',dodge:'Esquivar',study:'Estudar',influence:'Influenciar',ready:'Preparar',search:'Procurar',useObject:'Usar um objeto',improvise:'Ação improvisada',release:'Executar ação preparada'});
export const COMMON_ACTION_SPECS=Object.freeze({
  help:{
    summary:'Concede vantagem no próximo Teste de Atributo de um aliado (antes do seu próximo turno) ou na 1ª jogada de ataque comum contra um alvo a até 1,5 m.',
    details:'<p><strong>Ajudar:</strong> Você presta ajuda a uma criatura para completar uma atividade (vantagem no próximo Teste de Atributo dela antes do seu próximo turno) ou auxilia um aliado contra um inimigo a até 1,5 m (vantagem na 1ª jogada de ataque comum do aliado contra o alvo antes do seu próximo turno).</p>'
  },
  dash:{
    summary:'Adiciona +1× seu deslocamento máximo no turno atual (somado automaticamente ao contador de movimento).',
    details:'<p><strong>Disparada:</strong> Você ganha deslocamento adicional equivalente ao seu valor de deslocamento atual após modificadores (ex.: 9 m passam a 18 m no turno).</p>'
  },
  hide:{
    summary:'Realiza Teste de Atributo de Destreza (Furtividade) para ocultar sua posição.',
    details:'<p><strong>Esconder:</strong> Faça um teste de <em>Destreza (Furtividade)</em> seguindo as regras do Capítulo 9. Em caso de sucesso, você recebe os benefícios de Atacante/Alvo Oculto.</p>'
  },
  dodge:{
    summary:'Até seu próximo turno: ataques (comuns ou Técnicas) contra você têm desvantagem (se vir o atacante) e você tem vantagem em Salvaguardas de Destreza.',
    details:'<p><strong>Esquivar:</strong> Foca-se totalmente em evitar ataques até o início do seu próximo turno. Perdido se você ficar Incapacitado ou se seu deslocamento cair para 0.</p>'
  },
  study:{
    summary:'Realiza Teste de Atributo de Sabedoria (História, Investigação ou Natureza) para analisar pista, livro ou memória.',
    details:'<p><strong>Estudar:</strong> <em>História</em> (eventos, guerras, memória), <em>Investigação</em> (armadilhas, códigos, enigmas, parafernálias) ou <em>Natureza</em> (fauna, flora e clima).</p>'
  },
  influence:{
    summary:'Tenta impelir uma criatura usando Atuação, Enganação, Intimidação, Persuasão ou Provocação (CD 15 ou Sabedoria do alvo, o que for maior).',
    details:'<p><strong>Influenciar:</strong> Criatura <em>Voluntária</em> atende sem teste; <em>Relutante</em> recusa sem teste; <em>Hesitante</em> exige teste (Amigável = vantagem; Indiferente = normal; Hostil = desvantagem em Presença).</p>'
  },
  ready:{
    summary:'Define um gatilho perceptível para disparar uma ação comum ou movimento usando sua Reação até o início do próximo turno.',
    details:'<p><strong>Preparar:</strong> Defina o gatilho e a ação (ou deslocamento) em resposta. Só é possível realizar 1 Reação por rodada. <em>Nota para Técnicas:</em> preparar uma Técnica também consome Ação Poderosa, PP e exige Concentração (não use este botão sozinho para Técnicas).</p>'
  },
  release:{
    summary:'Consome sua Reação para executar a ação comum preparada quando o gatilho ocorrer.',
    details:'<p><strong>Executar Ação Preparada:</strong> Ao ocorrer o gatilho definido, você pode optar por usar sua Reação imediatamente ou ignorar o gatilho.</p>'
  },
  search:{
    summary:'Foca atenção para localizar algo não óbvio com Vontade (Percepção), Vontade (Intuição) ou Sabedoria (Sobrevivência).',
    details:'<p><strong>Procurar:</strong> <em>Percepção</em> (criatura ou objeto escondido), <em>Intuição</em> (estado emocional) ou <em>Sobrevivência</em> (pegadas ou comida).</p>'
  },
  useObject:{
    summary:'Interage com um objeto que exija ação ou com mais de um objeto no mesmo turno.',
    details:'<p><strong>Usar um Objeto:</strong> Interagir com o primeiro objeto simples é parte do movimento/ataque; objetos complexos ou múltiplos objetos exigem esta ação.</p>'
  },
  improvise:{
    summary:'Executa uma manobra fora das ações padrão, avaliada pelo Narrador quanto à possibilidade e ao teste necessário.',
    details:'<p><strong>Ação Improvisada:</strong> Quebrar portas, intimidar, sentir fraquezas ou tentar manobras criativas conforme a arbitragem do Narrador.</p>'
  }
});
function allowed(actor,movement=false){
  const conditions=conditionModifiers(conditionSet(masteryStatuses(actor),{...actor.system.vitality,dead:actor.system.vitalityState?.dead}),{});
  if(actor.type==='ship')throw new Error('Use as ações de embarcação para este documento.');
  return conditions;
}
export async function performCommonAction(actor,{action,useBonus=false,useBlessing=false,useDiableCredit=false,trigger=''}){
  if(actor.isOwner&&Object.hasOwn(COMMON_ACTIONS,action)&&action!=='release'&&!useBonus)
    await beforeUse({actor,id:'common',system:{activity:{activation:'action'}}});
  return actorCommand(actor,async()=>{
    const conditions=allowed(actor);if(!Object.hasOwn(COMMON_ACTIONS,action))throw new Error('Ação desconhecida.');
    const context=combatContext(game.combat,actor);
    let activation=action==='release'?'reaction':'action';
    if(useBonus)activation='bonus';
    if(activation==='reaction')assertMasteryActivity({actor,system:{resolution:{}}},{activation:'reaction',powerCost:0});
    checkTechniqueAction(actor,context,activation,'common');
    const blessing=useBlessing?blessingBudget(actor,{activation},{type:'common'},context):null;
    const credit=useDiableCredit?blacklegCredit(actor):null;
    const braveryCredit=activation==='action'&&!useBlessing&&!useDiableCredit&&masteryEffect(actor,'bravery-action')?.flags?.['oprpg-native']?.mastery?.action==='action'?masteryEffect(actor,'bravery-action'):null;
    const comfort=!braveryCredit&&activation==='action'&&!useBlessing&&!useDiableCredit&&comfortCredit(actor,context,action);
    const plan=activationPlan(actor.system.combat.state,{context,category:'common',activation:useBlessing||useDiableCredit||braveryCredit?'other':activation});
    if(comfort)plan.state.actionUsed=actor.system.combat.state.ownEpoch===context.ownEpoch&&actor.system.combat.state.actionUsed;
    plan.state=underwaterBudget(actor.system,plan.state,{context,kind:activation});
    if(action==='dash')plan.state.dashes=(plan.state.dashes??0)+1;
    if(action==='dodge')plan.state.dodging=true;
    if(action==='ready')plan.state.readyTrigger=trigger.trim();
    if(action==='release')plan.state.readyTrigger='';
    const leg=credit?blacklegState(actor):null;
    if(credit)leg.diableCredit={...credit,used:true};
    const sword=swordsmanLevel(actor.system)?{...swordsmanState(actor),worldPreparation:null}:null;
    await actor.update({'system.combat.state':plan.state,...(comfort?{'flags.oprpg-native.comfortEpoch':context.ownEpoch}:{}),...(leg?{'flags.oprpg-native.blackleg':leg}:{}),...(sword?{'flags.oprpg-native.swordsman':sword}:{}),...(blessing?{'flags.oprpg-native.karate':blessing}:{})});
    if(braveryCredit)await braveryCredit.delete();
    await endWatch(actor);
    const activationLabel=comfort?'Ação adicional de Conforto':activation==='bonus'?'Ação Bônus':activation==='reaction'?'Reação':'Ação Comum';
    const spec=COMMON_ACTION_SPECS[action]??{summary:'Ação registrada.',details:''};
    try{
      await postNauticalNotice(actor,{
        title:COMMON_ACTIONS[action],
        subtitle:`${activationLabel}: ${COMMON_ACTIONS[action]}`,
        category:'feature',
        lines:[spec.summary],
        trigger:action==='ready'?trigger.trim():'',
        detailsHTML:spec.details
      });
    }catch(error){ui.notifications.warn('Ação registrada, mas o cartão não foi enviado.');}
    return plan;
  });
}

export function correctCombatCounters(actor,{values,reason}={}){
  return actorCommand(actor,async()=>{
    if(!game.user.isGM||!reason?.trim())throw new Error('O Narrador informa o motivo da correção.');
    const context=combatContext(game.combat,actor);
    const fields=['actionUsed','powerfulUsed','bonusUsed','reactionUsed','dodging'];
    if(fields.some(key=>typeof values?.[key]!=='boolean')||['attacksRemaining','dashes'].some(key=>!Number.isInteger(values?.[key])||values[key]<0))throw new Error('Reservas inválidas.');
    const plan=movementCounterPlan(actor.system.combat.state,{context,speeds:movementSpeeds(actor.system,[...actor.items],actor.statuses),amount:0});
    const corrected={...plan.state,...Object.fromEntries([...fields,'attacksRemaining','dashes'].map(key=>[key,values[key]]))};
    await actor.update({'system.combat.state':corrected,'flags.oprpg-native.counterCorrection':{reason:reason.trim(),user:game.user.id,worldTime:game.time.worldTime,ownEpoch:context?.ownEpoch??null,before:plan.state,after:corrected}});
    return corrected;
  });
}

export function trackMovement(actor,options){
  return actorCommand(actor,async()=>{
    if(options.amount>0)checkTechniqueAction(actor,combatContext(game.combat,actor),'move');
    const labaredaCap=masteryEffect(actor,'corpo-forjado-labareda')?masteryParameter(actor,'corpo-forjado-labareda','movement',6):null;
    const plan=movementCounterPlan(actor.system.combat.state,{...options,context:combatContext(game.combat,actor),speeds:movementSpeeds(actor.system,[...actor.items],actor.statuses),cap:labaredaCap});
    await actor.update({'system.combat.state':plan.state});
    if(options.amount>0)await rangedMovement(actor);
    return plan;
  });
}

export function recordMovement(actor,options){
  return actorCommand(actor,async()=>{
    allowed(actor,true);const statuses=conditionSet(masteryStatuses(actor),{...actor.system.vitality,dead:actor.system.vitalityState?.dead});
    if(['paralyzed','unconscious','stunned'].some(status=>statuses.has(status)))throw new Error('A condição impede se mover.');
    if(options.stand&&!statuses.has('prone'))throw new Error('A criatura não está caída.');
    if(statuses.has('weakened')&&options.mode==='swimming')throw new Error('Enfraquecido impede nadar.');
    if(statuses.has('prone')&&!options.stand&&options.mode!=='distance')throw new Error('Enquanto estiver caído, rasteje ou levante antes de mudar o modo.');
    const rules=activeItemRules(actor.system,[...actor.items]);
    checkTechniqueAction(actor,combatContext(game.combat,actor),'move');
    const labaredaCap=masteryEffect(actor,'corpo-forjado-labareda')?masteryParameter(actor,'corpo-forjado-labareda','movement',6):null;
    const plan=movementPlan(actor.system.combat.state,{...options,context:combatContext(game.combat,actor),speeds:movementSpeeds(actor.system,[...actor.items],actor.statuses),prone:statuses.has('prone'),shaken:statuses.has('shaken'),ignoreDifficult:blacklegLevel(actor.system)>=2||swordsmanAura(actor,'cavalo')||swordsmanPosture(actor,'rokutoryu')||statuses.has('empowered')||rules.some(rule=>rule.kind==='ignoreDifficultTerrain'),cap:labaredaCap});
    if(!options.stand)plan.state=underwaterBudget(actor.system,plan.state,{context:combatContext(game.combat,actor),kind:'swim'});
    if(!options.stand&&options.distance>0){await bleedingBeforeMovement(actor);if(conditionSet(masteryStatuses(actor),{...actor.system.vitality,dead:actor.system.vitalityState?.dead}).has('unconscious'))throw new Error('O sangramento impediu o deslocamento.');}
    const grabs=karateGrabs(actor),leg=blacklegLevel(actor.system)?blacklegState(actor):null,context=combatContext(game.combat,actor);
    if(!options.stand&&options.distance>0)await rangedMovement(actor);
    if(leg&&!options.stand&&options.distance>0){const epoch=context?.globalEpoch??`time:${game.time.worldTime}`;if(leg.movement?.epoch!==epoch)leg.movement={epoch,distance:0};leg.movement.distance+=options.distance;}
    await actor.update({'system.combat.state':plan.state,...(leg?{'flags.oprpg-native.blackleg':leg}:{}),...(!options.stand&&options.distance>0&&grabs.length?{'flags.oprpg-native.karateMovement':{id:foundry.utils.randomID(),distance:options.distance,targets:grabs.map(target=>target.uuid)}}:{})});
    if(options.stand)await actor.toggleStatusEffect('prone',{active:false});
    return plan;
  });
}
