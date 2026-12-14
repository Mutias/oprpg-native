import {navigationDialog} from './dialog-ui.mjs';
import {
  NINJA_RESOURCES,
  NINJUTSU_ARTS,
  NINDO_PATHS,
  ninjaLevel,
  ninjaState,
  ninjaPNMax
} from './ninja-rules.mjs';
import {
  toggleNinjaShadowState,
  useNinjaNinjutsu,
  recoverNinjaPN,
  toggleNinjaExtraPN,
  toggleNinjaNindo,
  rollNinjaAssassinate,
  rollNinjaElementalGust,
  useNinjaHerbs,
  useNinjaLuckStrike,
  useNinjaNullification
} from './ninja-services.mjs';

export function ninjaSheetContext(actor){
  const level=ninjaLevel(actor?.system);
  if(!level)return null;
  const state=ninjaState(actor);
  const pnMax=ninjaPNMax(actor);
  const pnRow=(actor.system.resources??[]).find(r=>r.id===NINJA_RESOURCES.pn);
  const extras=[];
  if(state.shadowState)extras.push('Estado Sombrio ativo');
  if((state.nindos??[]).length)extras.push(`Nindo: ${state.nindos.join(' + ')}`);
  return {
    level,
    pnLabel:level>=2?`PN: ${pnRow?.value??pnMax} / ${pnMax}`:'Yami no Kijin ativo',
    extras:extras.join(' · ')
  };
}

export async function ninjaDialog(actor){
  const level=ninjaLevel(actor?.system);
  if(!level)throw new Error('Ninja não encontrado nesta ficha.');
  const state=ninjaState(actor);
  const pnMax=ninjaPNMax(actor);
  const pnRow=(actor.system.resources??[]).find(r=>r.id===NINJA_RESOURCES.pn);
  const pnText=`${pnRow?.value??pnMax}/${pnMax}`;

  const entries=[
    {id:'shadow',name:state.shadowState?'Desativar Estado Sombrio':'Entrar em Estado Sombrio (+1d6 Psíquico / −10 dano)'}
  ];
  if(level>=14&&!state.shadowState)entries.push({id:'shadow-owari',name:'Owari · Estado Sombrio sob luz plena (5 PN)'});
  if(level>=2)entries.push({id:'ninjutsu',name:`Usar Ninjutsu (PN: ${pnText})`});
  if(level>=3)entries.push({id:'assassinate',name:`Assassinar · Rolar ${level}d4 extra`});
  if(level>=5){
    entries.push({id:'nindo',name:`Escolher Nindo (ativos: ${(state.nindos??[]).length}/${level>=14?2:1})`});
    if((state.nindos??[]).includes('desastre'))entries.push({id:'gust',name:'Nindo Desastre · Lufada Elemental (2d6 + nível)'});
  }
  if(level>=7){
    const herbs=(actor.system.resources??[]).find(r=>r.id===NINJA_RESOURCES.herbs);
    entries.push({id:'herbs',name:`Ervas Medicinais · 3d12 + nível PV (${herbs?.value??1}/${herbs?.max??1})`});
  }
  if(level>=8){
    entries.push({id:'recover-pn',name:`Recuperar +1 PN (${pnText})`});
    entries.push({id:'extra-pn',name:state.extraPN?'Desmarcar +10 PN (Ninjutsu nv. 8)':'Marcar +10 PN (Ninjutsu nv. 8)'});
  }
  if(level>=15){
    const max=Math.max(1,Number(actor.system.attributes?.dexterity?.modifier)||1);
    const luck=(actor.system.resources??[]).find(r=>r.id===NINJA_RESOURCES.luck);
    entries.push({id:'luck',name:`Golpe de Sorte (${luck?.value??max}/${luck?.max??max})`});
  }
  if(level>=19)entries.push({id:'nullify',name:`Dádiva · Anulação Perfeita (4 PN · atual ${pnText})`});

  const pick=await navigationDialog(`Ninja · Nível ${level}`,entries);
  if(!pick)return null;

  if(pick==='shadow')return toggleNinjaShadowState(actor,{payOwari:false});
  if(pick==='shadow-owari')return toggleNinjaShadowState(actor,{payOwari:true});
  if(pick==='ninjutsu'){
    const both=level>=8&&!state.extraPN;
    const arts=NINJUTSU_ARTS.filter(art=>both||!state.ninjutsuSet||state.ninjutsuSet===art.set);
    const a=await navigationDialog(both||state.ninjutsuSet?'Usar Ninjutsu':'Primeiro uso define o conjunto de Ninjutsu',arts.map(art=>({id:art.id,name:`${art.set==='tradicional'?'Tradicional · ':''}${art.name} (${art.cost} PN) — ${art.summary}`})));
    if(a)return useNinjaNinjutsu(actor,a);
  }
  if(pick==='assassinate')return rollNinjaAssassinate(actor,{shurikenElemental:false});
  if(pick==='nindo'){
    const n=await navigationDialog('Caminho do Nindo',NINDO_PATHS.map(p=>({id:p.id,name:`${(state.nindos??[]).includes(p.id)?'✓ ':''}${p.name} — ${p.summary}`})));
    if(n)return toggleNinjaNindo(actor,n);
  }
  if(pick==='gust')return rollNinjaElementalGust(actor);
  if(pick==='herbs')return useNinjaHerbs(actor);
  if(pick==='recover-pn')return recoverNinjaPN(actor,1);
  if(pick==='extra-pn')return toggleNinjaExtraPN(actor);
  if(pick==='luck'){
    const c=await navigationDialog('Golpe de Sorte',[{id:'crit',name:'Acerto Crítico garantido'},{id:'evade',name:'Esquivar automaticamente de ataque'},{id:'nat20',name:'Resultado 20 em Teste/Salvaguarda'}]);
    if(c)return useNinjaLuckStrike(actor,c);
  }
  if(pick==='nullify')return useNinjaNullification(actor);
  return null;
}
