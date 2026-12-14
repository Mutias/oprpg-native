import {navigationDialog,nativePrompt} from './dialog-ui.mjs';
import {
  SAMURAI_RYU,
  SAMURAI_OATHS,
  SAMURAI_PATHS,
  SAMURAI_RESOURCES,
  samuraiLevel,
  samuraiState,
  samuraiWeaponDie,
  samuraiArmorMax,
  samuraiEffect
} from './samurai-rules.mjs';
import {
  setSamuraiRyu,
  setSamuraiOath,
  setSamuraiPath,
  toggleSamuraiConcentration,
  setSamuraiArmorMode,
  adjustSamuraiArmorHP,
  useSamuraiHolisticMedicine,
  useSamuraiIgnorePain,
  toggleSamuraiProudGuard,
  toggleSamuraiReckless,
  setSamuraiNearbyHostiles,
  toggleSamuraiPunishment,
  useSamuraiChallengeHonor,
  activateSamuraiSunacchi
} from './samurai-services.mjs';

export function samuraiSheetContext(actor){
  const level=samuraiLevel(actor?.system);
  if(!level)return null;
  const state=samuraiState(actor);
  const ryu=SAMURAI_RYU[state.ryu]?.name??'Sem Ryu';
  const extras=[];
  if(state.path&&SAMURAI_PATHS[state.path])extras.push(SAMURAI_PATHS[state.path].name);
  if(state.oath&&SAMURAI_OATHS[state.oath])extras.push(SAMURAI_OATHS[state.oath].name.replace('Juramento ',''));
  if(samuraiEffect(actor,'concentration'))extras.push('Concentração Total');
  if(samuraiEffect(actor,'sunacchi'))extras.push('Sunacchi ativo');
  if(level>=6&&state.armorMode==='reserve')extras.push(`Armadura ${state.armorHP??samuraiArmorMax(level)}/${samuraiArmorMax(level)} PV`);
  return {
    level,
    ryuLabel:`Armamento d${samuraiWeaponDie(level)} · ${ryu}${state.ryuActive?' (ativo)':''}`,
    extras:extras.join(' · ')
  };
}

export async function samuraiDialog(actor){
  const level=samuraiLevel(actor?.system);
  if(!level)throw new Error('Samurai não encontrado nesta ficha.');
  const state=samuraiState(actor);
  const res=actor.system.resources??[];
  const conc=Boolean(samuraiEffect(actor,'concentration'));
  const sun=Boolean(samuraiEffect(actor,'sunacchi'));

  const entries=[
    {id:'ryu',name:`Estilo Ryu (atual: ${SAMURAI_RYU[state.ryu]?.name??'definir'}${state.ryuActive?' · ativo':''})`},
    {id:'ryu-toggle',name:state.ryuActive?'Desativar dado extra de Ryu':'Ativar dado extra de Ryu'}
  ];
  if(level>=2&&!state.oath)entries.push({id:'oath',name:`Escolher Juramento definitivo`});
  if(level>=2&&state.oath==='protecao')entries.push({id:'holistic',name:'Medicina Holística · Curar nível × d6 PV'});
  if(level>=3)entries.push({id:'path',name:`Caminho do Samurai (atual: ${SAMURAI_PATHS[state.path]?.name??'escolher'})`});
  if(level>=5&&state.path==='ronin')entries.push({id:'reckless',name:samuraiEffect(actor,'reckless')?'Desativar Descuidado (Ronin)':'Ativar Descuidado (Ronin)'});
  if(level>=5){
    const r=res.find(e=>e.id===SAMURAI_RESOURCES.totalConcentration);
    entries.push({id:'concentration',name:conc?'Encerrar Concentração Total':`Concentração Total (${r?.value??(level>=12?3:1)}/${r?.max??(level>=12?3:1)})`});
  }
  if(level>=5&&state.path==='shogun')entries.push({id:'punishment',name:samuraiEffect(actor,'punishment')?'Desativar Punição (Shogun)':'Ativar Punição (-5/+10 · Shogun)'});
  if(level>=6){
    entries.push({id:'armor-mode',name:`Armadura Samurai (modo: ${state.armorMode==='alt'?'+10 PV máx':state.armorMode==='reserve'?'Reserva 5×nível':'sem armadura'})`});
    if(state.armorMode==='reserve')entries.push({id:'armor-hp',name:`Ajustar Reserva da Armadura (${state.armorHP??samuraiArmorMax(level)}/${samuraiArmorMax(level)} PV)`});
  }
  if(level>=9&&state.path==='ronin')entries.push({id:'hostiles',name:`Desvantagem Favorável · Inimigos (${state.nearbyHostiles??0})`});
  if(level>=10){
    const r=res.find(e=>e.id===SAMURAI_RESOURCES.ignorePain);
    entries.push({id:'ignore-pain',name:`Ignorar a Dor (${r?.value??3}/${r?.max??3})`});
    entries.push({id:'proud-guard',name:samuraiEffect(actor,'proudGuard')?'Desativar Guarda Orgulhosa':'Ativar Guarda Orgulhosa (2d8 PV + 1 CR)'});
  }
  if(level>=11){
    const r=res.find(e=>e.id===SAMURAI_RESOURCES.challengeHonor);
    const max=Math.max(1,Number(actor.system.proficiency?.bonus)||2);
    entries.push({id:'challenge',name:`Desafiar a Honra (${r?.value??max}/${r?.max??max})`});
  }
  if(level>=19&&!sun){
    const r=res.find(e=>e.id===SAMURAI_RESOURCES.sunacchi);
    entries.push({id:'sunacchi',name:`Sunacchi (${r?.value??1}/${r?.max??1})`});
  }

  const pick=await navigationDialog(`Samurai · Nível ${level}`,entries);
  if(!pick)return null;

  if(pick==='ryu'){
    const r=await navigationDialog('Escolher Estilo Ryu',Object.values(SAMURAI_RYU).map(entry=>({id:entry.id,name:`${entry.name} — ${entry.summary}`})));
    if(r)return setSamuraiRyu(actor,r,true);
  }
  if(pick==='ryu-toggle')return setSamuraiRyu(actor,state.ryu||'takakaze',!state.ryuActive);
  if(pick==='oath'){
    const o=await navigationDialog('Escolher Juramento',Object.values(SAMURAI_OATHS).map(entry=>({id:entry.id,name:`${entry.name} — ${entry.feature}`})));
    if(o)return setSamuraiOath(actor,o);
  }
  if(pick==='holistic')return useSamuraiHolisticMedicine(actor);
  if(pick==='path'){
    const p=await navigationDialog('Caminho do Samurai',Object.values(SAMURAI_PATHS).map(entry=>({id:entry.id,name:`${entry.name} — ${entry.summary}`})));
    if(p)return setSamuraiPath(actor,p);
  }
  if(pick==='reckless')return toggleSamuraiReckless(actor);
  if(pick==='concentration')return toggleSamuraiConcentration(actor);
  if(pick==='punishment')return toggleSamuraiPunishment(actor);
  if(pick==='armor-mode'){
    const m=await navigationDialog('Armadura Samurai',[{id:'reserve',name:`Reserva (${samuraiArmorMax(level)} PV)`},{id:'alt',name:'Alternativo (+10 PV máximos)'}]);
    if(m)return setSamuraiArmorMode(actor,m);
  }
  if(pick==='armor-hp'){
    const d=await nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Armadura Samurai'},content:'<label>Delta de PV (negativo para dano, positivo para reparo)<input name="d" type="number" value="-10" required></label>',ok:{label:'Aplicar',callback:(_e,_b,app)=>Number(app.element.querySelector('[name="d"]').value)}});
    if(d!==null&&!Number.isNaN(d))return adjustSamuraiArmorHP(actor,d);
  }
  if(pick==='hostiles'){
    const n=await nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Desvantagem Favorável'},content:`<label>Inimigos próximos<input name="n" type="number" min="0" max="10" value="${state.nearbyHostiles??0}"></label>`,ok:{label:'Salvar',callback:(_e,_b,app)=>Number(app.element.querySelector('[name="n"]').value)}});
    if(n!==null)return setSamuraiNearbyHostiles(actor,n);
  }
  if(pick==='ignore-pain')return useSamuraiIgnorePain(actor);
  if(pick==='proud-guard')return toggleSamuraiProudGuard(actor);
  if(pick==='challenge')return useSamuraiChallengeHonor(actor);
  if(pick==='sunacchi')return activateSamuraiSunacchi(actor);
  return null;
}
