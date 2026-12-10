import {actorCommand,healInside} from './services.mjs';
import {timedBoundary} from './lifecycle.mjs';
import {combatContext} from './combat-rules.mjs';
import {
  AVENTUREIRO_RESOURCES,
  aventureiroLevel,
  aventureiroState,
  aventureiroDiceMax,
  aventureiroDieFaces,
  aventureiroEffect,
  isAventureiroWhip,
  isAventureiroFirearm
} from './aventureiro-rules.mjs';

export function aventureiroReserve(resources,id,name,max,recovery='long',spend=1){
  const qty=Math.max(1,Math.trunc(Number(spend)||1));
  let row=resources.find(entry=>entry.id===id);
  if(!row){
    row={id,name,value:max,max,recovery,source:'aventureiro'};
    resources.push(row);
  }
  row.max=max;
  row.recovery=recovery;
  row.value=Math.min(row.max,row.value);
  if(row.value<qty)throw new Error(`${name}: usos ou dados insuficientes (${row.value}/${row.max}).`);
  row.value-=qty;
  return row;
}

export function aventureiroRecoverDice(resources,level,amount=1){
  const max=aventureiroDiceMax(level);
  if(!max)return null;
  let row=resources.find(entry=>entry.id===AVENTUREIRO_RESOURCES.dice);
  if(!row){
    row={id:AVENTUREIRO_RESOURCES.dice,name:'Dados de Aventura',value:max,max,recovery:'shortOrLong',source:'aventureiro'};
    resources.push(row);
  }
  row.max=max;
  row.recovery='shortOrLong';
  row.value=Math.min(max,row.value+Math.max(0,Math.trunc(Number(amount)||0)));
  return row;
}

export function aventureiroEffectData(actor,kind,{name=kind,seconds=60,boundary=null,...data}={}){
  return {
    name,
    img:'systems/oprpg-native/ui/native-art/aventureiro.webp',
    system:{changes:[]},
    duration:{value:seconds,units:'seconds'},
    start:globalThis.foundry?.documents?.ActiveEffect?.getEffectStart?.()??0,
    flags:{'oprpg-native':{aventureiro:{kind,until:(globalThis.game?.time?.worldTime??0)+seconds,...(boundary?{boundary}:{}),...data}}}
  };
}

export function aventureiroPlan(item,activity,resolution,resources,options={}){
  const actor=item?.actor,level=aventureiroLevel(actor?.system);
  const components=[];
  let extraPP=0;
  let stateUpdates=null;
  if(!level||!actor||!resolution)return {activity,resolution,resources,components,extraPP,stateUpdates};

  const notes=[...(resolution.aventureiroNotes??[])];

  if(options.outOfCombatFree&&level>=2&&['technique','auxiliary'].includes(item.type)&&item.system?.tags?.includes?.('style:aventureiro')){
    resolution={...resolution,aventureiroFreePower:true};
    notes.push('Pronto para o Perigo (uso fora de combate: 0 PP)');
  }

  if(options.impatientShot){
    if(level<3||!isAventureiroFirearm(item))throw new Error('Tiro Sem Paciência exige Aventureiro nv. 3+ e arma de fogo.');
    if(activity.activation!=='powerful'&&!options.allowActivationOverride){
      activity={...activity,activation:'powerful'};
    }
    aventureiroReserve(resources,AVENTUREIRO_RESOURCES.impatientShot,'Tiro Sem Paciência',1,'long',1);
    const rounds=Math.min(30,2*level,Math.max(1,Math.trunc(Number(options.impatientRounds)||globalThis.game?.combat?.round||1)));
    const faces=String(activity.damageFormula??'').match(/\d+d(\d+)/i)?.[1]||'8';
    components.push({formula:`${rounds}d${faces}`,type:resolution.damageType,label:'Tiro Sem Paciência · Aventureiro'});
    notes.push(`Tiro Sem Paciência (+${rounds}d${faces})`);
  }

  if(options.whapah){
    if(level<6||!isAventureiroWhip(item))throw new Error('Wha-Pah exige Aventureiro nv. 6+ e chicote.');
    if(!['disarm','restrain','unpredictability'].includes(options.whapah))throw new Error('Efeito de Wha-Pah inválido.');
    extraPP+=2;
    resolution={...resolution,aventureiroWhapah:options.whapah};
    if(options.whapah==='disarm')notes.push('Wha-Pah: Desarmar (2 PP)');
    else if(options.whapah==='restrain')notes.push('Wha-Pah: Restringir alvo Grande ou menor (2 PP)');
    else if(options.whapah==='unpredictability'){
      resolution={...resolution,aventureiroForceCritical:true};
      notes.push('Wha-Pah: Imprevisibilidade (crítico forçado · 2 PP)');
    }
  }

  const dmgDice=Math.max(0,Math.trunc(Number(options.damageDice)||0));
  if(dmgDice>0){
    if(level<5||item.type!=='technique'||!/instant/i.test(activity.duration??'')){
      throw new Error('Dados de Aventura em dano exigem Aventureiro nv. 5+ e Técnica de Combate instantânea.');
    }
    const grade=Math.max(1,Number(item.system?.grade)||1);
    if(dmgDice>grade)throw new Error(`Máximo de Dados de Aventura nesta técnica: ${grade} (grau).`);
    const maxDice=aventureiroDiceMax(level);
    const faces=aventureiroDieFaces(level);
    aventureiroReserve(resources,AVENTUREIRO_RESOURCES.dice,'Dados de Aventura',maxDice,'shortOrLong',dmgDice);
    components.push({formula:`${dmgDice}d${faces}`,type:resolution.damageType,label:'Dados de Aventura'});
    notes.push(`Dados de Aventura (+${dmgDice}d${faces})`);
  }

  if(options.splitTarget){
    if(level<5||item.type!=='technique'||!/instant/i.test(activity.duration??'')){
      throw new Error('Dividir alvo exige Aventureiro nv. 5+ e Técnica de Combate instantânea.');
    }
    const maxDice=aventureiroDiceMax(level);
    aventureiroReserve(resources,AVENTUREIRO_RESOURCES.dice,'Dados de Aventura',maxDice,'shortOrLong',1);
    resolution={...resolution,aventureiroSplitTarget:true};
    notes.push('Dados de Aventura: metade do dano em outro alvo no alcance');
  }

  if(notes.length)resolution={...resolution,aventureiroNotes:notes};
  return {activity,resolution,resources,components,extraPP,stateUpdates};
}

export function performAventureiro(actor,action,{dice=1,requestId=globalThis.foundry?.utils?.randomID?.()}={}){
  return actorCommand(actor,async()=>{
    if(!actor?.isOwner)throw new Error('Sem permissão sobre esta ficha.');
    const level=aventureiroLevel(actor.system);
    if(!level)throw new Error('Adquira o estilo Aventureiro primeiro.');
    const operations=actor.getFlag?.('oprpg-native','operations')??[];
    if(requestId&&operations.includes(requestId))return {duplicate:true};

    const state=aventureiroState(actor);
    const resources=structuredClone(actor.system?.resources??[]);
    const deleteIds=[];
    let effect=null;
    const actorUpdates={};
    let roll=null;
    let deferredHeal=0;
    let note='';

    const maxDice=aventureiroDiceMax(level);
    const faces=aventureiroDieFaces(level);
    const qty=Math.max(1,Math.trunc(Number(dice)||1));
    const ctx=combatContext(globalThis.game?.combat,actor);

    if(action==='combat-start'){
      if(level<2)throw new Error('Pronto para o Perigo exige Aventureiro nv. 2.');
      if((actor.system.exhaustion??0)===0){
        const recovered=Math.floor((actor.system.power?.max??0)/2);
        actorUpdates['system.power.value']=Math.min(actor.system.power?.max??0,(actor.system.power?.value??0)+recovered);
        note=`Início de combate: +${recovered} PP recuperados`;
      }else{
        note='Início de combate com Exaustão (sem recuperação de PP)';
      }
      if(level>=10){
        aventureiroRecoverDice(resources,level,level);
        note+=' e Dados de Aventura completos';
      }
      state.excitingCritStacks=0;
      state.excitingEncounter=ctx?.encounter??null;
    }else if(action==='short-rest-exhaustion'){
      if(level<2)throw new Error('Pronto para o Perigo exige Aventureiro nv. 2.');
      if((actor.system.exhaustion??0)<1)throw new Error('Sem níveis de Exaustão para reduzir.');
      if((actor.system.power?.value??0)<6)throw new Error('PP insuficientes (exige 6 PP).');
      actorUpdates['system.power.value']=actor.system.power.value-6;
      actorUpdates['system.exhaustion']=actor.system.exhaustion-1;
      note='Descanso curto: gastou 6 PP para reduzir 1 nível de Exaustão.';
    }else if(action==='tame-courage'){
      if(level<3)throw new Error('Domador da Coragem exige Aventureiro nv. 3.');
      aventureiroReserve(resources,AVENTUREIRO_RESOURCES.tameCourage,'Domador da Coragem',5,'shortOrLong',1);
      const old=aventureiroEffect(actor,'domador-coragem');
      if(old)deleteIds.push(old.id);
      const penalty=actor.system.proficiency?.bonus??2;
      effect=aventureiroEffectData(actor,'domador-coragem',{name:`Domador da Coragem · −${penalty} ataques (9 m)`,seconds:6,boundary:timedBoundary(globalThis.game?.combat,actor,{point:'start'}),penalty});
      note=`Domador da Coragem: inimigos a até 9 m sofrem −${penalty} nos ataques.`;
    }else if(action==='spend-move'){
      if(level<5)throw new Error('Dados de Aventura exigem Aventureiro nv. 5.');
      aventureiroReserve(resources,AVENTUREIRO_RESOURCES.dice,'Dados de Aventura',maxDice,'shortOrLong',qty);
      const old=aventureiroEffect(actor,'move');
      if(old)deleteIds.push(old.id);
      const meters=qty*3;
      effect=aventureiroEffectData(actor,'move',{name:`Dados de Aventura · +${meters} m`,seconds:6,boundary:timedBoundary(globalThis.game?.combat,actor,{point:'end',next:false}),meters});
      note=`Deslocamento aumentado em +${meters} m até o final do turno.`;
    }else if(action==='spend-defense'){
      if(level<5)throw new Error('Dados de Aventura exigem Aventureiro nv. 5.');
      aventureiroReserve(resources,AVENTUREIRO_RESOURCES.dice,'Dados de Aventura',maxDice,'shortOrLong',qty);
      const old=aventureiroEffect(actor,'defense');
      if(old)deleteIds.push(old.id);
      effect=aventureiroEffectData(actor,'defense',{name:`Dados de Aventura · +${qty} CR`,seconds:6,boundary:timedBoundary(globalThis.game?.combat,actor,{point:'start'}),bonus:qty});
      note=`Classe de Resistência aumentada em +${qty} até o início do próximo turno.`;
    }else if(action==='spend-heal'){
      if(level<5)throw new Error('Dados de Aventura exigem Aventureiro nv. 5.');
      aventureiroReserve(resources,AVENTUREIRO_RESOURCES.dice,'Dados de Aventura',maxDice,'shortOrLong',qty);
      roll=await new Roll(`${qty}d${faces}`).evaluate();
      deferredHeal=Math.max(0,roll.total);
      note=`Recuperou ${deferredHeal} PV com ${qty}d${faces} Dados de Aventura.`;
    }else if(action==='spend-reroll'){
      if(level<5)throw new Error('Dados de Aventura exigem Aventureiro nv. 5.');
      aventureiroReserve(resources,AVENTUREIRO_RESOURCES.dice,'Dados de Aventura',maxDice,'shortOrLong',2);
      roll=await new Roll(`1d20 + ${level}`).evaluate();
      note=`Nova rolagem de atributo/salvaguarda com +${level} (${roll.total}).`;
    }else if(action==='recover-die'){
      if(level<5)throw new Error('Dados de Aventura exigem Aventureiro nv. 5.');
      const turnKey=ctx?ctx.ownEpoch:`time:${globalThis.game?.time?.worldTime??0}`;
      if(ctx&&state.recoverDieTurn===turnKey)throw new Error('Recuperação de Dado de Aventura por turno já usada neste turno.');
      aventureiroRecoverDice(resources,level,1);
      if(ctx)state.recoverDieTurn=turnKey;
      note='Recuperou 1 Dado de Aventura.';
    }else if(action==='second-wind'){
      if(level<10)throw new Error('Segunda Chance (nv. 10) exige Aventureiro nível 10.');
      if((actor.system.vitality?.value??0)>0||actor.system.vitalityState?.dead)throw new Error('Disponível ao cair a 0 PV sem estar morto.');
      aventureiroReserve(resources,AVENTUREIRO_RESOURCES.dice,'Dados de Aventura',maxDice,'shortOrLong',6);
      deferredHeal=Math.floor((actor.system.vitality?.max??0)/2);
      note=`Caminho da Aventura (nv. 10): recuperou ${deferredHeal} PV ao cair a 0 PV.`;
    }else if(action==='immediate-reaction'){
      if(level<10)throw new Error('Reação Imediata exige Aventureiro nível 10.');
      if(ctx&&state.immediateEncounter===ctx.encounter)throw new Error('Reação Imediata só pode ser usada 1× por encontro.');
      aventureiroReserve(resources,AVENTUREIRO_RESOURCES.immediateReaction,'Reação Imediata',3,'long',1);
      if(ctx)state.immediateEncounter=ctx.encounter;
      note='Reação Imediata ativada: turno especial sem causar dano antes de retomar o turno interrompido.';
    }else if(action==='frenzy-attack'){
      if(level<15)throw new Error('Aventura Frenética exige Aventureiro nível 15.');
      if(qty>2)throw new Error('Máximo de 2 Dados de Aventura por rodada em Aventura Frenética.');
      const roundKey=ctx?`${ctx.encounter}:${ctx.round}`:null;
      const spentThisRound=roundKey&&state.frenzyRound===roundKey?(state.frenzySpent??0):0;
      if(spentThisRound+qty>2)throw new Error('Limite de 2 Dados de Aventura por rodada em Aventura Frenética excedido.');
      aventureiroReserve(resources,AVENTUREIRO_RESOURCES.dice,'Dados de Aventura',maxDice,'shortOrLong',qty);
      if(roundKey){state.frenzyRound=roundKey;state.frenzySpent=spentThisRound+qty;}
      const combat=structuredClone(actor.system?.combat?.state??{});
      combat.attacksRemaining=Math.max(0,Number(combat.attacksRemaining??0))+qty;
      actorUpdates['system.combat.state']=combat;
      note=`Aventura Frenética: +${qty} ataque(s) com chicote/pistola até o fim do turno.`;
    }else if(action==='lightning-interrupt'){
      if(level<19)throw new Error('Interrupção Relâmpago exige Aventureiro nível 19.');
      aventureiroReserve(resources,AVENTUREIRO_RESOURCES.dice,'Dados de Aventura',maxDice,'shortOrLong',6);
      note='Interrupção Relâmpago: anulou todos os efeitos de uma técnica a até 9 m.';
    }else if(action==='aggressive-reaction'){
      if(level<6)throw new Error('Reação Agressiva exige Aventureiro nível 6.');
      roll=await new Roll('3d6').evaluate();
      note=`Reação Agressiva (chicote): ${roll.total} de dano fixo (sem modificadores/crítico).`;
    }else{
      throw new Error('Ação de Aventureiro desconhecida.');
    }

    if(deleteIds.length)await actor.deleteEmbeddedDocuments('ActiveEffect',deleteIds);
    const created=effect?await actor.createEmbeddedDocuments('ActiveEffect',[effect]):[];
    try{
      await actor.update({
        ...actorUpdates,
        'system.resources':resources,
        'flags.oprpg-native.aventureiro':state,
        ...(requestId?{'flags.oprpg-native.operations':[...operations,requestId].slice(-128)}:{})
      });
    }catch(error){
      if(created.length)await actor.deleteEmbeddedDocuments('ActiveEffect',created.map(e=>e.id));
      throw error;
    }
    if(deferredHeal>0)await healInside(actor,deferredHeal);
    return {action,state,resources,roll,note};
  });
}
