import {actorCommand,healInside} from './services.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
import {timedBoundary} from './lifecycle.mjs';
import {combatContext} from './combat-rules.mjs';
import {
  BRUTAMONTES_RESOURCES,
  CHAOTIC_MODES,
  DUEL_OPTIONS,
  brutamontesLevel,
  brutamontesState,
  brutamontesDemonMax,
  brutamontesEffect,
  brutamontesActiveMode,
  chaoticModeById
} from './brutamontes-rules.mjs';

const esc=v=>foundry.utils.escapeHTML(String(v??''));

async function postBrutamontesCard(actor,title,text,roll=null){
  return postNauticalNotice(actor,{title,text,roll,category:'feature'});
}

export function brutamontesReserve(resources,id,name,max,recovery='long',spend=1){
  const qty=Math.max(1,Math.trunc(Number(spend)||1));
  let row=resources.find(entry=>entry.id===id);
  if(!row){
    row={id,name,value:max,max,recovery,source:'brutamontes'};
    resources.push(row);
  }
  row.max=max;
  row.recovery=recovery;
  row.value=Math.min(row.max,row.value);
  if(row.value<qty)throw new Error(`${name}: usos ou reserva insuficientes (${row.value}/${row.max}).`);
  row.value-=qty;
  return row;
}

export function brutamontesEffectData(actor,kind,{name=kind,seconds=60,boundary=null,...data}={}){
  return {
    name,
    img:'systems/oprpg-native/ui/official/classes/brutamontes.webp',
    system:{changes:[]},
    duration:{value:seconds,units:'seconds'},
    start:globalThis.foundry?.documents?.ActiveEffect?.getEffectStart?.()??0,
    flags:{'oprpg-native':{brutamontes:{kind,until:(globalThis.game?.time?.worldTime??0)+seconds,...(boundary?{boundary}:{}),...data}}}
  };
}

export async function addBrutamontesDemonStack(actor,{mode='kill'}={}){
  const level=brutamontesLevel(actor?.system);
  if(level<1)throw new Error('Demônio Incarnado exige Brutamontes nível 1+.');
  return actorCommand(actor,async()=>{
    const state=brutamontesState(actor);
    const max=brutamontesDemonMax(level);
    let next=Math.max(0,Math.trunc(Number(state.demonStacks)||0));
    let ppUpdate={};
    if(mode==='reset'){
      next=0;
    }else if(mode==='duel'){
      if(actor.system.power.value<2)throw new Error('Demônio Incarnado (1×1) exige 2 PP.');
      const duelStacks=Math.max(1,Math.ceil(max/2));
      next=Math.min(max,Math.max(next,duelStacks));
      ppUpdate={'system.power.value':actor.system.power.value-2};
    }else{
      next=Math.min(max,next+1);
    }
    state.demonStacks=next;
    await actor.update({'flags.oprpg-native.brutamontes':state,...ppUpdate});
    await postBrutamontesCard(actor,'Demônio Incarnado',mode==='reset'?'Bônus de dano zerado para novo encontro.':`Bônus de dano com arma favorita atualizado para +${next} (máx. +${max}).`);
    return {stacks:next,max};
  });
}

export async function useBrutamontesBloodthirst(actor,{kind='kill'}={}){
  const level=brutamontesLevel(actor?.system);
  if(level<2)throw new Error('Sede de Sangue exige Brutamontes nível 2+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const poolMax=5*level;
    let row=resources.find(r=>r.id===BRUTAMONTES_RESOURCES.bloodthirstHP);
    if(!row){
      row={id:BRUTAMONTES_RESOURCES.bloodthirstHP,name:'Sede de Sangue (PV)',value:poolMax,max:poolMax,recovery:'long',source:'brutamontes'};
      resources.push(row);
    }
    row.max=poolMax;
    row.recovery='long';
    row.value=Math.min(row.max,row.value);
    if(row.value<1)throw new Error(`Sede de Sangue atingiu o limite de ${poolMax} PV até o descanso longo.`);

    let ppCost=0;
    if(kind==='duel'){
      if(actor.system.power.value<1)throw new Error('Sede de Sangue (1×1) exige 1 PP.');
      ppCost=1;
    }

    const formula=kind==='assist'?'1d6':'1d12';
    const active=brutamontesActiveMode(actor);
    const maximize=['sedutor','oni'].includes(active?.modeId)&&active.enhanced;
    let roll=null,raw=0;
    if(maximize){
      raw=kind==='assist'?6:12;
    }else{
      roll=await new Roll(formula).evaluate();
      raw=Math.max(0,Number(roll.total)||0);
    }
    const spentPool=Math.min(row.value,raw);
    row.value-=spentPool;
    const missingHP=Math.max(0,(actor.system.vitality.max??0)-(actor.system.vitality.value??0));
    const healed=Math.min(spentPool,missingHP);

    if(healed>0)await healInside(actor,healed);
    await actor.update({'system.resources':resources,...(ppCost?{'system.power.value':actor.system.power.value-ppCost}:{})});
    await postBrutamontesCard(actor,'Sede de Sangue',`Recuperou ${healed} PV${maximize?' (maximizado por 6 Caminhos · Sedutor)':` (${formula} = ${raw})`}. Reserva restante: ${row.value}/${row.max} PV.`,roll);
    return {healed,rolled:raw,remaining:row.value};
  });
}

export async function useBrutamontesBloodthirstPP(actor,{kind='kill'}={}){
  const level=brutamontesLevel(actor?.system);
  if(level<11)throw new Error('Sede de Sangue Revigorante exige Brutamontes nível 11+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    let row=resources.find(r=>r.id===BRUTAMONTES_RESOURCES.bloodthirstPP);
    if(!row){
      row={id:BRUTAMONTES_RESOURCES.bloodthirstPP,name:'Sede de Sangue (PP)',value:50,max:50,recovery:'long',source:'brutamontes'};
      resources.push(row);
    }
    row.max=50;
    row.recovery='long';
    row.value=Math.min(50,row.value);
    if(row.value<1)throw new Error('Sede de Sangue Revigorante atingiu o limite de 50 PP até o descanso longo.');

    const active=brutamontesActiveMode(actor);
    const maximize=kind==='kill'&&['sedutor','oni'].includes(active?.modeId)&&active.enhanced;
    let roll=null,raw=1;
    if(kind==='duel'){
      raw=1;
    }else if(maximize){
      raw=6;
    }else{
      roll=await new Roll('1d6').evaluate();
      raw=Math.max(0,Number(roll.total)||0);
    }
    const spentPool=Math.min(row.value,raw);
    row.value-=spentPool;
    const nextPP=Math.min(actor.system.power.max,actor.system.power.value+spentPool);
    const gained=nextPP-actor.system.power.value;

    await actor.update({'system.power.value':nextPP,'system.resources':resources});
    await postBrutamontesCard(actor,'Sede de Sangue Revigorante',`Recuperou ${gained} PP${maximize?' (maximizado)':''}. Limite restante: ${row.value}/50 PP.`,roll);
    return {gained,rolled:raw,remaining:row.value};
  });
}

export async function activateBrutamontesTrigrams(actor,{freeCrit=false,chosenMode=null,enhanced=false}={}){
  const level=brutamontesLevel(actor?.system);
  if(level<3)throw new Error('8 Trigramas exige Brutamontes nível 3+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    if(!freeCrit){
      const usesMax=Number(actor.system.proficiency?.bonus)||2;
      brutamontesReserve(resources,BRUTAMONTES_RESOURCES.trigrams,'8 Trigramas',usesMax,'shortOrLong',1);
    }
    if(freeCrit&&level<14)throw new Error('Ativação gratuita de 8 Trigramas no crítico exige nível 14+.');

    let roll=null,mode=chosenMode?chaoticModeById(chosenMode):null;
    if(!mode){
      roll=await new Roll('1d8').evaluate();
      mode=chaoticModeById(roll.total)??CHAOTIC_MODES[0];
    }
    const old=brutamontesEffect(actor,'trigrams');
    if(old&&freeCrit)throw new Error('8 Trigramas já está ativo. O crítico não altera o movimento atual.');
    if(old)await old.delete();
    const isEnhanced=Boolean(freeCrit);
    const effData=brutamontesEffectData(actor,'trigrams',{
      name:`8 Trigramas · ${mode.name}`,
      seconds:60,
      modeId:mode.id,
      roll:mode.roll,
      enhanced:isEnhanced,
      fixedMode:freeCrit&&Boolean(chosenMode)
    });
    await actor.createEmbeddedDocuments('ActiveEffect',[effData]);
    await actor.update({'system.resources':resources});
    const desc=level>=10?mode.lv10Summary:mode.summary;
    await postBrutamontesCard(actor,'8 Trigramas',`${mode.name} ativado (${desc})${isEnhanced?` · 6 Caminhos: ${mode.path6Summary}`:''}.`,roll);
    return {mode,enhanced:isEnhanced};
  });
}

export async function rollBrutamontesTrigramsTurn(actor,{chosenMode=null}={}){
  const level=brutamontesLevel(actor?.system);
  if(level<3)throw new Error('8 Trigramas exige Brutamontes nível 3+.');
  return actorCommand(actor,async()=>{
    const current=brutamontesEffect(actor,'trigrams');
    if(!current)throw new Error('Ative 8 Trigramas antes de rolar o modo do turno.');
    if(current.flags?.['oprpg-native']?.brutamontes?.fixedMode)throw new Error('O modo escolhido no crítico permanece até o fim de 8 Trigramas.');
    let roll=null,mode=chosenMode?chaoticModeById(chosenMode):null;
    if(!mode){
      roll=await new Roll('1d8').evaluate();
      mode=chaoticModeById(roll.total)??CHAOTIC_MODES[0];
    }
    const enhanced=Boolean(current.flags?.['oprpg-native']?.brutamontes?.enhanced);
    await current.update({
      name:`8 Trigramas · ${mode.name}`,
      'flags.oprpg-native.brutamontes.modeId':mode.id,
      'flags.oprpg-native.brutamontes.roll':mode.roll
    });
    const desc=level>=10?mode.lv10Summary:mode.summary;
    await postBrutamontesCard(actor,'8 Trigramas · Novo Turno',`${mode.name}: ${desc}${enhanced?` · 6 Caminhos: ${mode.path6Summary}`:''}.`,roll);
    return {mode};
  });
}

export async function triggerBrutamontesSedutorHeal(actor){
  const level=brutamontesLevel(actor?.system);
  const active=brutamontesActiveMode(actor);
  if(!['sedutor','oni'].includes(active?.modeId))throw new Error('Modo Sedutor precisa estar ativo em 8 Trigramas.');
  return actorCommand(actor,async()=>{
    const diceCount=level>=10?2:1;
    const formula=`${diceCount}d10`;
    let roll=null,raw=0;
    if(active.enhanced){
      raw=diceCount*10;
    }else{
      roll=await new Roll(formula).evaluate();
      raw=Math.max(0,Number(roll.total)||0);
    }
    const healed=Math.min(raw,Math.max(0,(actor.system.vitality.max??0)-(actor.system.vitality.value??0)));
    if(healed>0)await healInside(actor,healed);
    await postBrutamontesCard(actor,'8 Trigramas · Modo Sedutor',`Ao receber dano hostil, recuperou ${healed} PV${active.enhanced?' (maximizado por 6 Caminhos)':` (${formula} = ${raw})`}.`,roll);
    return {healed,rolled:raw};
  });
}

export async function enhanceBrutamontesTrigrams(actor){
  const level=brutamontesLevel(actor?.system);
  if(level<14)throw new Error('6 Caminhos da Destruição exige Brutamontes nível 14+.');
  return actorCommand(actor,async()=>{
    const active=brutamontesActiveMode(actor);
    if(!active)throw new Error('Ative 8 Trigramas para aplicar 6 Caminhos da Destruição.');
    if(active.enhanced)throw new Error('6 Caminhos já está ativo.');
    if(active.modeId==='depressivo')throw new Error('Modo Depressivo não possui aprimoramento em 6 Caminhos.');
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    brutamontesReserve(resources,BRUTAMONTES_RESOURCES.sixPaths,'6 Caminhos da Destruição',3,'shortOrLong',1);
    await active.effect.update({'flags.oprpg-native.brutamontes.enhanced':true});
    await actor.update({'system.resources':resources});
    await postBrutamontesCard(actor,'6 Caminhos da Destruição',`Aprimoramento aplicado a ${active.mode?.name}: ${active.mode?.path6Summary}.`);
    return {enhanced:true};
  });
}

export async function endBrutamontesTrigrams(actor){
  return actorCommand(actor,async()=>{
    const current=brutamontesEffect(actor,'trigrams');
    if(current)await current.delete();
    return {ended:true};
  });
}

export async function useBrutamontesSweepingSwing(actor,targetsCount=1){
  const level=brutamontesLevel(actor?.system);
  if(level<5)throw new Error('Balanço Sanguinário exige Brutamontes nível 5+.');
  return actorCommand(actor,async()=>{
    const extra=Math.max(0,Math.trunc(Number(targetsCount)||1)-1);
    const dice=Math.min(6,3+extra);
    const roll=await new Roll(`${dice}d8`).evaluate();
    await postBrutamontesCard(actor,'Balanço Sanguinário',`Giro em raio de 3 m (${targetsCount} criatura(s)): ${dice}d8 = ${roll.total} de dano (Salvaguarda de Destreza).`,roll);
    return {dice,total:roll.total};
  });
}

export async function useBrutamontesCreatureBody(actor){
  const level=brutamontesLevel(actor?.system);
  if(level<6)throw new Error('Corpo de Criatura exige Brutamontes nível 6+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=brutamontesReserve(resources,BRUTAMONTES_RESOURCES.creatureBody,'Corpo de Criatura',3,'shortOrLong',1);
    await actor.update({'system.resources':resources});
    await postBrutamontesCard(actor,'Corpo de Criatura',`Reação usada: dano sofrido reduzido a 0 (${row.value}/${row.max} usos restantes).`);
    return {remaining:row.value};
  });
}

export async function useBrutamontesUnstoppable(actor,{mode='fury'}={}){
  const level=brutamontesLevel(actor?.system);
  if(level<10)throw new Error('Besta Imparável exige Brutamontes nível 10+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const usesMax=Number(actor.system.proficiency?.bonus)||2;
    const row=brutamontesReserve(resources,BRUTAMONTES_RESOURCES.unstoppable,'Besta Imparável',usesMax,'shortOrLong',1);
    const updates={'system.resources':resources};
    if(mode==='fury'){
      updates['system.vitality.temporary']=Math.max(actor.system.vitality.temporary??0,30);
      const old=brutamontesEffect(actor,'unstoppable');
      if(old)await old.delete();
      const context=combatContext(globalThis.game?.combat,actor);
      const boundary=context?.started?timedBoundary(globalThis.game.combat,actor,{point:'start'}):null;
      await actor.createEmbeddedDocuments('ActiveEffect',[brutamontesEffectData(actor,'unstoppable',{name:'Besta Imparável',seconds:6,boundary})]);
      await actor.update(updates);
      await postBrutamontesCard(actor,'Besta Imparável','Deslocamento dobrado e 30 PV temporários recebidos até o início do próximo turno.');
    }else{
      await actor.update(updates);
      await postBrutamontesCard(actor,'Besta Imparável',`Salvaguarda repetida usando nova jogada (${row.value}/${row.max} usos restantes).`);
    }
    return {remaining:row.value};
  });
}

export async function useBrutamontesRoar(actor){
  const level=brutamontesLevel(actor?.system);
  if(level<10)throw new Error('Rugido Furioso exige Brutamontes nível 10+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=brutamontesReserve(resources,BRUTAMONTES_RESOURCES.roar,'Rugido Furioso',3,'long',1);
    const old=brutamontesEffect(actor,'roar');
    if(old)await old.delete();
    await actor.createEmbeddedDocuments('ActiveEffect',[brutamontesEffectData(actor,'roar',{name:'Rugido Furioso',seconds:60})]);
    await actor.update({'system.resources':resources});
    await postBrutamontesCard(actor,'Rugido Furioso',`Ação bônus (1 min): inimigos a até 9 m causam −5 de dano Contundente/Cortante/Perfurante (${row.value}/${row.max} usos).`);
    return {remaining:row.value};
  });
}

export async function startBrutamontesDuel(actor){
  const level=brutamontesLevel(actor?.system);
  if(level<15)throw new Error('Aposta Certa exige Brutamontes nível 15+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    let row=resources.find(r=>r.id===BRUTAMONTES_RESOURCES.duelPoints);
    if(!row){
      row={id:BRUTAMONTES_RESOURCES.duelPoints,name:'Pontos de Duelo (Aposta Certa)',value:level,max:level,recovery:'none',source:'brutamontes'};
      resources.push(row);
    }else{
      row.max=level;
      row.value=level;
    }
    await actor.update({'system.resources':resources});
    await postBrutamontesCard(actor,'Aposta Certa',`Combate 1×1 iniciado: recebeu ${level} Pontos de Duelo (PD).`);
    return {duelPoints:level};
  });
}

export async function spendBrutamontesDuelPoints(actor,optionId){
  const level=brutamontesLevel(actor?.system);
  if(level<15)throw new Error('Aposta Certa exige Brutamontes nível 15+.');
  const opt=DUEL_OPTIONS.find(entry=>entry.id===optionId);
  if(!opt)throw new Error('Opção de Aposta Certa inválida.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=brutamontesReserve(resources,BRUTAMONTES_RESOURCES.duelPoints,'Pontos de Duelo (Aposta Certa)',level,'none',opt.cost);
    await actor.update({'system.resources':resources});
    await postBrutamontesCard(actor,`Aposta Certa · ${opt.name}`,`${opt.summary} (−${opt.cost} PD · restante: ${row.value}/${row.max} PD).`);
    return {remaining:row.value};
  });
}

export async function endBrutamontesDuel(actor){
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=resources.find(r=>r.id===BRUTAMONTES_RESOURCES.duelPoints);
    if(row)row.value=0;
    await actor.update({'system.resources':resources});
    return {ended:true};
  });
}

export async function rollBrutamontesInvincibilityCrit(actor){
  const level=brutamontesLevel(actor?.system);
  if(level<19)throw new Error('Invencibilidade exige Brutamontes nível 19+.');
  return actorCommand(actor,async()=>{
    const roll=await new Roll('1d12').evaluate();
    const lethal=roll.total===12;
    await postBrutamontesCard(actor,'Invencibilidade · Golpe Fatal',`Acerto crítico: 1d12 = ${roll.total}${lethal?' — RESULTADO 12! A criatura tem seus Pontos de Vida reduzidos a 0!':' (não ativou o efeito de 0 PV).' }`,roll);
    return {rolled:roll.total,lethal};
  });
}
