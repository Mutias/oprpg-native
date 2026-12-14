import {conditionSet} from './conditions.mjs';
import {actorCommand,healInside} from './services.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
import {
  LUTADOR_RESOURCES,
  LUTADOR_POSITIONS,
  lutadorLevel,
  lutadorState,
  lutadorActivePositions,
  lutadorPositionCap,
  lutadorBrutalDiceMax,
  lutadorUnarmedDie
} from './lutador-rules.mjs';

const esc=v=>foundry.utils.escapeHTML(String(v??''));

async function postLutadorCard(actor,title,text,roll=null){
  return postNauticalNotice(actor,{title,text,roll,category:'feature'});
}

function reserve(resources,id,name,max,recovery='long',spend=1){
  let row=resources.find(r=>r.id===id);
  if(!row){
    row={id,name,value:max,max,recovery,source:'lutador'};
    resources.push(row);
  }
  row.max=max;
  row.recovery=recovery;
  row.value=Math.min(max,row.value);
  if(row.value<spend)throw new Error(`${name}: usos insuficientes (${row.value}/${row.max}).`);
  row.value-=spend;
  return row;
}

export async function useLutadorWildMove(actor,moveId){
  const level=lutadorLevel(actor?.system);
  if(level<1)throw new Error('Combatente Selvagem exige Lutador nível 1+.');
  return actorCommand(actor,async()=>{
    let roll=null,text='';
    if(moveId==='voadora'){
      roll=await new Roll('1d6').evaluate();
      text=`Voadora: +${roll.total} de dano extra (ou empurra até 6 m em falha de Salv. Força, +2d8 em colisão).`;
    }else if(moveId==='golpe-baixo'){
      roll=await new Roll('1d6').evaluate();
      text=`Golpe Baixo: +${roll.total} de dano extra e −3 m no deslocamento do alvo (ou impõe Caído).`;
    }else if(moveId==='subjugador'){
      text='Subjugador: impõe a condição Agarrado em criatura Grande ou menor em vez de causar dano.';
    }else{
      throw new Error('Movimento de Combatente Selvagem inválido.');
    }
    await postLutadorCard(actor,'Combatente Selvagem',text,roll);
    return {moveId,rolled:roll?.total??0};
  });
}

export async function useLutadorFeat(actor,featId){
  const level=lutadorLevel(actor?.system);
  if(level<2)throw new Error('Bom de Briga exige Lutador nível 2+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const usesMax=Number(actor.system.proficiency?.bonus)||2;
    const row=reserve(resources,LUTADOR_RESOURCES.feats,'Bom de Briga · Feitos',usesMax,'shortOrLong',1);
    const labels={
      'ignore-crit':'Ignorar Acerto Crítico contra você (recebe dano normal)',
      'ignore-mitigation':'Ignorar Resistências/Invulnerabilidades no golpe',
      'reroll-miss':'Ignorar falha e rerolar ataque corpo a corpo'
    };
    const msg=labels[featId]??labels['reroll-miss'];
    await actor.update({'system.resources':resources});
    await postLutadorCard(actor,'Bom de Briga',`${msg} (${row.value}/${row.max} usos restantes).`);
    return {remaining:row.value};
  });
}

export async function toggleLutadorPosition(actor,posId){
  const level=lutadorLevel(actor?.system);
  if(level<3)throw new Error('Posições de Luta exigem Lutador nível 3+.');
  if(!LUTADOR_POSITIONS.some(p=>p.id===posId))throw new Error('Posição de luta inválida.');
  return actorCommand(actor,async()=>{
    const state=lutadorState(actor);
    const list=[...(state.positions??[])];
    const idx=list.indexOf(posId);
    if(idx>=0){
      list.splice(idx,1);
    }else{
      const cap=lutadorPositionCap(level);
      while(list.length>=cap)list.shift();
      list.push(posId);
    }
    state.positions=list;
    await actor.update({'flags.oprpg-native.lutador':state});
    return {positions:list};
  });
}

export async function triggerLutadorBattleFocus(actor){
  const level=lutadorLevel(actor?.system);
  if(!lutadorActivePositions(actor).includes('foco-batalha'))throw new Error('Ative a posição Foco de Batalha.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=reserve(resources,LUTADOR_RESOURCES.battleFocusPP,'Foco de Batalha (PP)',level,'long',0);
    const gained=Math.min(4,row.value,actor.system.power.max-actor.system.power.value);
    if(gained<=0)throw new Error('Sem PP para recuperar ou limite de Foco de Batalha atingido.');
    row.value-=gained;
    const nextPP=actor.system.power.value+gained;
    await actor.update({'system.power.value':nextPP,'system.resources':resources});
    await postLutadorCard(actor,'Foco de Batalha',`Recuperou ${gained} PP (limite restante até descanso longo: ${row.value}/${row.max} PP).`);
    return {gained,remaining:row.value};
  });
}

export async function useLutadorBrutalDice(actor,{mode='heal',count=1}={}){
  const level=lutadorLevel(actor?.system);
  if(level<6)throw new Error('Dados Brutais exigem Lutador nível 6+.');
  const qty=Math.min(3,Math.max(1,Math.trunc(Number(count)||1)));
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const max=lutadorBrutalDiceMax(actor);
    const row=reserve(resources,LUTADOR_RESOURCES.brutalDice,'Dados Brutais',max,'shortOrLong',qty);
    const die=lutadorUnarmedDie(actor).replace(/^1/,String(qty));
    const roll=await new Roll(die).evaluate();
    if(mode==='heal')await healInside(actor,roll.total);
    await actor.update({'system.resources':resources});
    const modeLabel=mode==='heal'?`curou ${roll.total} PV`:mode==='attack'?`somou +${roll.total} ao ataque`:`somou +${roll.total} ao dano`;
    await postLutadorCard(actor,'Dados Brutais',`${qty} dado(s) (${die}): ${modeLabel}. Restante: ${row.value}/${row.max}.`,roll);
    return {rolled:roll.total,remaining:row.value};
  });
}

export async function useLutadorResilience(actor){
  const level=lutadorLevel(actor?.system);
  if(level<10)throw new Error('Resistência Sobrenatural exige Lutador nível 10+.');
  return actorCommand(actor,async()=>{
    if(conditionSet(actor.statuses,actor.system.vitality).has('unconscious'))throw new Error('Resistência Sobrenatural exige estar consciente.');
    const con=Number(actor.system.attributes?.constitution?.modifier)||0;
    const roll=await new Roll(`2d10 + ${con}`).evaluate();
    const temp=Math.max(0,roll.total);
    if(temp>(actor.system.vitality.temporary??0)){
      await actor.update({'system.vitality.temporary':temp});
    }
    await postLutadorCard(actor,'Resistência Sobrenatural',`Rolou ${temp} PV temporários (mantido o maior entre atual e novo).`,roll);
    return {temporary:temp};
  });
}

export async function useLutadorEnergy(actor){
  const level=lutadorLevel(actor?.system);
  if(level<14)throw new Error('Espírito de Luta exige Lutador nível 14+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    if(actor.system.power.value>=10)throw new Error('Energia Inesgotável exige menos de 10 PP.');
    const row=reserve(resources,LUTADOR_RESOURCES.unquenchableEnergy,'Energia Inesgotável',3,'long',1);
    row.amountFormula='1';
    const roll=await new Roll('1d20').evaluate();
    const con=Number(actor.system.attributes?.constitution?.modifier)||0;
    const prof=actor.system.attributes?.constitution?.saveProficient?Number(actor.system.proficiency?.bonus)||2:0;
    const total=roll.total+(actor.system.attributes?.constitution?.saveTotal??(con+prof));
    const success=total>=12;
    const nextPP=success?Math.max(actor.system.power.value,Math.min(actor.system.power.max,20)):actor.system.power.value;
    await actor.update({'system.power.value':nextPP,'system.resources':resources});
    await postLutadorCard(actor,'Espírito de Luta · Energia Inesgotável',`Salvaguarda de CON CD 12: ${total} — ${success?'sucesso! PP restaurados até 20.':'falhou.'} (${row.value}/${row.max} usos).`,roll);
    return {success,total,power:nextPP};
  });
}

export async function useLutadorWill(actor){
  const level=lutadorLevel(actor?.system);
  if(level<14)throw new Error('Espírito de Luta exige Lutador nível 14+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    if(actor.system.vitality.value!==0||actor.system.vitalityState?.dead)throw new Error('Vontade Inesgotável exige 0 PV sem morrer.');
    const row=reserve(resources,LUTADOR_RESOURCES.unquenchableWill,'Vontade Inesgotável',1,'shortOrLong',1);
    const amount=Math.floor((actor.system.vitality.max??0)/2);
    await healInside(actor,amount);
    await actor.update({'system.resources':resources});
    await postLutadorCard(actor,'Vontade Inesgotável',`Recuperou metade dos PV máximos (${amount} PV) ao cair a 0 PV sem morrer.`);
    return {healed:amount,remaining:row.value};
  });
}
