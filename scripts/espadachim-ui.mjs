import {navigationDialog,nativePrompt} from './dialog-ui.mjs';
import {
  ESPADACHIM_POSTURES,
  ESPADACHIM_MANEUVERS,
  ESPADACHIM_AURAS,
  ESPADACHIM_RESOURCES,
  espadachimLevel,
  espadachimState,
  espadachimActivePostures,
  espadachimEffect
} from './espadachim-rules.mjs';
import {
  toggleEspadachimPosture,
  setEspadachimGrip,
  toggleEspadachimAura,
  toggleEspadachimPerfected,
  useEspadachimManeuver,
  absorbEspadachimHonorDamage,
  addEspadachimStolenTechnique,
  useEspadachimStolenBonusDice,
  toggleEspadachimDemonAura,
  setEspadachimNearbyHostiles
} from './espadachim-services.mjs';

export function espadachimSheetContext(actor){
  const level=espadachimLevel(actor?.system);
  if(!level)return null;
  const state=espadachimState(actor);
  const active=espadachimActivePostures(actor).map(id=>ESPADACHIM_POSTURES[id]?.label??id);
  const extras=[];
  if(level>=3&&state.grip)extras.push(state.grip==='forte'?'Lâmina Forte':'Lâmina Gentil');
  if(espadachimEffect(actor,'demon'))extras.push('Aura Demoníaca ativa');
  if(level>=10&&(state.stolenCount??0)>0)extras.push(`${state.stolenCount} roubada(s)`);
  return {
    level,
    postureLabel:active.length?`Postura: ${active.join(', ')}`:'Nenhuma postura ativa',
    extras:extras.join(' · ')
  };
}

export async function espadachimDialog(actor){
  const level=espadachimLevel(actor?.system);
  if(!level)throw new Error('Espadachim não encontrado nesta ficha.');
  const state=espadachimState(actor);
  const demon=Boolean(espadachimEffect(actor,'demon'));

  const entries=[
    {id:'posture',name:`Posturas (aprendidas: ${(state.postures??[]).length})`},
    {id:'maneuver',name:'Executar Manobra (Enganador / Concentrado / Contra-Atacar...)'},
    {id:'hostiles',name:`Santoryu · Inimigos a até 3 m (${state.nearbyHostiles??0})`}
  ];
  if(level>=3&&level<6)entries.push({id:'grip',name:`Escolher Empunhadura (atual: ${state.grip??'definir'})`});
  if(level>=5)entries.push({id:'honor',name:'Honra de um Espadachim (receber golpe → +PP e reação)'});
  if(level>=6)entries.push({id:'aura',name:`Auras Bestiais (ativas: ${(state.auras??[]).length})`});
  if(level>=10){
    const r=(actor.system.resources??[]).find(e=>e.id===ESPADACHIM_RESOURCES.stolenDice);
    entries.push({id:'stolen-add',name:`Roubar Técnicas (+1 adquirida · atual: ${state.stolenCount??0}, +2 PP máx)`});
    entries.push({id:'stolen-dice',name:`Roubar Técnicas · +Dados em técnica (${r?.value??3}/${r?.max??3})`});
  }
  if(level>=11)entries.push({id:'perfected',name:`Postura Aperfeiçoada (ativas: ${(state.perfected??[]).length}/${level>=15?2:1})`});
  if(level>=14){
    entries.push({id:'demon-pp',name:demon?'Desativar Aura Demoníaca':'Ativar Aura Demoníaca (2 PP)'});
    if(!demon)entries.push({id:'demon-min',name:'Aura Demoníaca · 1 minuto (1×/descanso longo)'});
  }

  const pick=await navigationDialog(`Espadachim · Nível ${level}`,entries);
  if(!pick)return null;

  if(pick==='posture'){
    const p=await navigationDialog('Alternar Postura',Object.entries(ESPADACHIM_POSTURES).map(([id,meta])=>({id,name:`${(state.postures??[]).includes(id)?'✓ ':''}${meta.label}`})));
    if(p)return toggleEspadachimPosture(actor,p);
  }
  if(pick==='maneuver'){
    const m=await navigationDialog('Manobra de Espadachim',ESPADACHIM_MANEUVERS.map(entry=>({id:entry.id,name:`${entry.name} — ${entry.summary}`})));
    if(m)return useEspadachimManeuver(actor,m);
  }
  if(pick==='hostiles'){
    const n=await nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Santoryu · Inimigos próximos'},content:`<label>Inimigos a até 3 m<input name="n" type="number" min="0" max="10" value="${state.nearbyHostiles??0}"></label>`,ok:{label:'Salvar',callback:(_e,_b,app)=>Number(app.element.querySelector('[name="n"]').value)}});
    if(n!==null)return setEspadachimNearbyHostiles(actor,n);
  }
  if(pick==='grip'){
    const g=await navigationDialog('Empunhadura',[{id:'forte',name:'Lâmina Forte (sem Acuidade)'},{id:'gentil',name:'Lâmina Gentil (com Acuidade)'}]);
    if(g)return setEspadachimGrip(actor,g);
  }
  if(pick==='honor'){
    const dmg=await nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Honra de um Espadachim'},content:'<label>Dano sofrido voluntariamente<input name="dmg" type="number" min="1" value="10" required></label><p>Recupera 3 PP por cada 10 pontos de dano sofridos (máx. nível).</p>',ok:{label:'Aplicar',callback:(_e,_b,app)=>Number(app.element.querySelector('[name="dmg"]').value)}});
    if(dmg)return absorbEspadachimHonorDamage(actor,dmg);
  }
  if(pick==='aura'){
    const a=await navigationDialog('Alternar Aura Bestial',ESPADACHIM_AURAS.map(entry=>({id:entry.id,name:`${(state.auras??[]).includes(entry.id)?'✓ ':''}${entry.name}`})));
    if(a)return toggleEspadachimAura(actor,a);
  }
  if(pick==='stolen-add')return addEspadachimStolenTechnique(actor,1);
  if(pick==='stolen-dice')return useEspadachimStolenBonusDice(actor);
  if(pick==='perfected'){
    const p=await navigationDialog('Postura Aperfeiçoada',Object.entries(ESPADACHIM_POSTURES).map(([id,meta])=>({id,name:`${(state.perfected??[]).includes(id)?'✓ ':''}${meta.label}`})));
    if(p)return toggleEspadachimPerfected(actor,p);
  }
  if(pick==='demon-pp')return toggleEspadachimDemonAura(actor,{useMinuteFree:false});
  if(pick==='demon-min')return toggleEspadachimDemonAura(actor,{useMinuteFree:true});
  return null;
}
