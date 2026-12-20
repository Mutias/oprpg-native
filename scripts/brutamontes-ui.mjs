import {navigationDialog,nativePrompt} from './dialog-ui.mjs';
import {
  BRUTAMONTES_RESOURCES,
  CHAOTIC_MODES,
  DUEL_OPTIONS,
  brutamontesLevel,
  brutamontesState,
  brutamontesDemonMax,
  brutamontesActiveMode
} from './brutamontes-rules.mjs';
import {
  addBrutamontesDemonStack,
  useBrutamontesBloodthirst,
  useBrutamontesBloodthirstPP,
  activateBrutamontesTrigrams,
  rollBrutamontesTrigramsTurn,
  triggerBrutamontesSedutorHeal,
  enhanceBrutamontesTrigrams,
  endBrutamontesTrigrams,
  useBrutamontesSweepingSwing,
  useBrutamontesCreatureBody,
  useBrutamontesUnstoppable,
  useBrutamontesRoar,
  startBrutamontesDuel,
  spendBrutamontesDuelPoints,
  endBrutamontesDuel,
  rollBrutamontesInvincibilityCrit
} from './brutamontes-services.mjs';

export function brutamontesSheetContext(actor){
  const level=brutamontesLevel(actor?.system);
  if(!level)return null;
  const state=brutamontesState(actor);
  const stacks=Math.min(brutamontesDemonMax(level),Math.max(0,Math.trunc(Number(state.demonStacks)||0)));
  const active=brutamontesActiveMode(actor);
  const res=id=>(actor.system.resources??[]).find(r=>r.id===id);
  const extras=[];
  if(active)extras.push(`8 Trigramas: ${active.mode?.name}${active.enhanced?' (6 Caminhos)':''}`);
  const duel=res(BRUTAMONTES_RESOURCES.duelPoints);
  if(level>=15&&(duel?.value??0)>0)extras.push(`PD ${duel.value}/${duel.max}`);
  return {
    level,
    demonLabel:`Demônio Incarnado: +${stacks} / +${brutamontesDemonMax(level)}`,
    extras:extras.join(' · ')
  };
}

export async function brutamontesDialog(actor){
  const level=brutamontesLevel(actor?.system);
  if(!level)throw new Error('Brutamontes não encontrado nesta ficha.');
  const state=brutamontesState(actor);
  const demonMax=brutamontesDemonMax(level);
  const demonStacks=Math.min(demonMax,Math.max(0,Math.trunc(Number(state.demonStacks)||0)));
  const active=brutamontesActiveMode(actor);
  const res=(id,fallbackMax)=>{const r=(actor.system.resources??[]).find(entry=>entry.id===id);return `${r?.value??fallbackMax}/${r?.max??fallbackMax}`;};

  const entries=[
    {id:'demon-kill',name:`Demônio Incarnado (+1 · atual +${demonStacks}/+${demonMax})`},
    {id:'demon-duel',name:'Demônio Incarnado (1×1 · 2 PP)'},
    {id:'demon-reset',name:'Zerar Demônio Incarnado (novo encontro)'}
  ];

  if(level>=2){
    entries.push(
      {id:'blood-kill',name:`Sede de Sangue · Abate 1d12 PV (${res(BRUTAMONTES_RESOURCES.bloodthirstHP,5*level)} PV)`},
      {id:'blood-assist',name:'Sede de Sangue · Assistência 1d6 PV'},
      {id:'blood-duel',name:'Sede de Sangue · 1×1 (1 PP · 1d12 PV)'}
    );
  }

  if(level>=3){
    if(active?.modeId==='oni'){
      entries.push({id:'trigrams-sedutor',name:'Oni no Youna · Modo Sedutor · recuperar 20 PV'});
    }else if(active){
      entries.push({id:'trigrams-turn',name:`8 Trigramas · Rolar novo turno (atual: ${active.mode?.name})`});
      entries.push({id:'trigrams-choose',name:'8 Trigramas · Escolher modo (Lúcido)'});
      if(active.modeId==='sedutor'){
        entries.push({id:'trigrams-sedutor',name:`Modo Sedutor · Recuperar ${level>=10?'2d10':'1d10'} PV`});
      }
      if(level>=14&&!active.enhanced&&active.modeId!=='depressivo'){
        entries.push({id:'trigrams-enhance',name:`6 Caminhos da Destruição · Aprimorar (${res(BRUTAMONTES_RESOURCES.sixPaths,3)})`});
      }
      entries.push({id:'trigrams-end',name:'Encerrar 8 Trigramas'});
    }else{
      const uses=Number(actor.system.proficiency?.bonus)||2;
      entries.push({id:'trigrams-start',name:`Ativar 8 Trigramas (1d8 · ${res(BRUTAMONTES_RESOURCES.trigrams,uses)})`});
      if(level>=14){
        entries.push({id:'trigrams-crit',name:'6 Caminhos · Ativar via Crítico (0 usos + escolher modo)'});
      }
    }
  }

  if(level>=5){
    entries.push({id:'sweeping-swing',name:'Balanço Sanguinário (3d8–6d8 raio 3 m)'});
  }
  if(level>=6){
    entries.push({id:'creature-body',name:`Corpo de Criatura · Reduzir dano a 0 (${res(BRUTAMONTES_RESOURCES.creatureBody,3)})`});
  }
  if(level>=10){
    const uses=Number(actor.system.proficiency?.bonus)||2;
    entries.push(
      {id:'unstoppable-fury',name:`Besta Imparável · 2× desl. + 30 PVT (${res(BRUTAMONTES_RESOURCES.unstoppable,uses)})`},
      {id:'unstoppable-reroll',name:'Besta Imparável · Refazer Salvaguarda'},
      {id:'roar',name:`Rugido Furioso · −5 dano físico (${res(BRUTAMONTES_RESOURCES.roar,3)})`}
    );
  }
  if(level>=11){
    entries.push(
      {id:'blood-pp-kill',name:`Sede Revigorante · Abate 1d6 PP (${res(BRUTAMONTES_RESOURCES.bloodthirstPP,50)} PP)`},
      {id:'blood-pp-duel',name:'Sede Revigorante · 1×1 (+1 PP)'}
    );
  }
  if(level>=15){
    const duelRow=(actor.system.resources??[]).find(r=>r.id===BRUTAMONTES_RESOURCES.duelPoints);
    if((duelRow?.value??0)>0){
      for(const opt of DUEL_OPTIONS){
        entries.push({id:`duel:${opt.id}`,name:`Aposta Certa · ${opt.name} (${opt.cost} PD)`});
      }
      entries.push({id:'duel-end',name:`Encerrar Duelo (PD atual: ${duelRow.value}/${duelRow.max})`});
    }else{
      entries.push({id:'duel-start',name:`Aposta Certa · Iniciar 1×1 (+${level} PD)`});
    }
  }
  if(level>=19){
    entries.push({id:'invincibility-crit',name:'Invencibilidade · Rolar 1d12 do Crítico (12 = 0 PV)'});
  }

  const pick=await navigationDialog(`Brutamontes · Nível ${level}`,entries);
  if(!pick)return null;

  if(pick==='demon-kill')return addBrutamontesDemonStack(actor,{mode:'kill'});
  if(pick==='demon-duel')return addBrutamontesDemonStack(actor,{mode:'duel'});
  if(pick==='demon-reset')return addBrutamontesDemonStack(actor,{mode:'reset'});
  if(pick==='blood-kill')return useBrutamontesBloodthirst(actor,{kind:'kill'});
  if(pick==='blood-assist')return useBrutamontesBloodthirst(actor,{kind:'assist'});
  if(pick==='blood-duel')return useBrutamontesBloodthirst(actor,{kind:'duel'});
  if(pick==='trigrams-start')return activateBrutamontesTrigrams(actor);
  if(pick==='trigrams-turn')return rollBrutamontesTrigramsTurn(actor);
  if(pick==='trigrams-choose'||pick==='trigrams-crit'){
    const modeId=await navigationDialog('Escolher Movimento Caótico',CHAOTIC_MODES.filter(m=>m.id!=='depressivo'&&m.id!=='lucido').map(m=>({id:m.id,name:`${m.name} — ${level>=10?m.lv10Summary:m.summary}`})));
    if(!modeId)return null;
    if(pick==='trigrams-crit')return activateBrutamontesTrigrams(actor,{freeCrit:true,chosenMode:modeId,enhanced:true});
    return rollBrutamontesTrigramsTurn(actor,{chosenMode:modeId});
  }
  if(pick==='trigrams-sedutor')return triggerBrutamontesSedutorHeal(actor);
  if(pick==='trigrams-enhance')return enhanceBrutamontesTrigrams(actor);
  if(pick==='trigrams-end')return endBrutamontesTrigrams(actor);
  if(pick==='sweeping-swing'){
    const count=await nativePrompt({
      classes:['oprpg-native','op-dialog'],
      window:{title:'Balanço Sanguinário'},
      content:'<label>Quantidade de criaturas na área (raio 3 m)<input name="count" type="number" min="1" max="10" value="2" required></label><p>Causa 3d8 + 1d8 por criatura além da primeira (máx. 6d8).</p>',
      ok:{label:'Rolar dano',callback:(_e,_b,app)=>Number(app.element.querySelector('[name="count"]').value)}
    });
    if(count)return useBrutamontesSweepingSwing(actor,count);
    return null;
  }
  if(pick==='creature-body')return useBrutamontesCreatureBody(actor);
  if(pick==='unstoppable-fury')return useBrutamontesUnstoppable(actor,{mode:'fury'});
  if(pick==='unstoppable-reroll')return useBrutamontesUnstoppable(actor,{mode:'reroll'});
  if(pick==='roar')return useBrutamontesRoar(actor);
  if(pick==='blood-pp-kill')return useBrutamontesBloodthirstPP(actor,{kind:'kill'});
  if(pick==='blood-pp-duel')return useBrutamontesBloodthirstPP(actor,{kind:'duel'});
  if(pick==='duel-start')return startBrutamontesDuel(actor);
  if(pick==='duel-end')return endBrutamontesDuel(actor);
  if(pick.startsWith('duel:'))return spendBrutamontesDuelPoints(actor,pick.slice(5));
  if(pick==='invincibility-crit')return rollBrutamontesInvincibilityCrit(actor);
  return null;
}
