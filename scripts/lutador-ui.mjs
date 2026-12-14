import {navigationDialog,nativePrompt} from './dialog-ui.mjs';
import {
  LUTADOR_RESOURCES,
  LUTADOR_POSITIONS,
  lutadorLevel,
  lutadorActivePositions,
  lutadorPositionCap,
  lutadorBrutalDiceMax
} from './lutador-rules.mjs';
import {
  useLutadorWildMove,
  useLutadorFeat,
  toggleLutadorPosition,
  triggerLutadorBattleFocus,
  useLutadorBrutalDice,
  useLutadorResilience,
  useLutadorEnergy,
  useLutadorWill
} from './lutador-services.mjs';

export function lutadorSheetContext(actor){
  const level=lutadorLevel(actor?.system);
  if(!level)return null;
  const positions=lutadorActivePositions(actor).map(id=>LUTADOR_POSITIONS.find(p=>p.id===id)?.name??id);
  const diceMax=lutadorBrutalDiceMax(actor);
  const diceRow=(actor.system.resources??[]).find(r=>r.id===LUTADOR_RESOURCES.brutalDice);
  const extras=[];
  if(diceMax>0)extras.push(`Dados Brutais: ${diceRow?.value??diceMax}/${diceMax}`);
  return {
    level,
    positionsLabel:positions.length?`Posição: ${positions.join(' + ')}`:'Nenhuma posição ativa',
    extras:extras.join(' · ')
  };
}

export async function lutadorDialog(actor){
  const level=lutadorLevel(actor?.system);
  if(!level)throw new Error('Lutador não encontrado nesta ficha.');
  const positions=lutadorActivePositions(actor);
  const res=(id,fallback)=>{const r=(actor.system.resources??[]).find(e=>e.id===id);return `${r?.value??fallback}/${r?.max??fallback}`;};
  const prof=Number(actor.system.proficiency?.bonus)||2;

  const entries=[
    {id:'wild-voadora',name:'Combatente Selvagem · Voadora (+1d6 ou empurrar 6 m)'},
    {id:'wild-golpe',name:'Combatente Selvagem · Golpe Baixo (+1d6 e −3 m ou Caído)'},
    {id:'wild-sub',name:'Combatente Selvagem · Subjugador (Agarrar)'}
  ];
  if(level>=2)entries.push({id:'feat',name:`Bom de Briga · Usar Feito (${res(LUTADOR_RESOURCES.feats,prof)})`});
  if(level>=3){
    entries.push({id:'position',name:`Posições de Luta (ativas: ${positions.length}/${lutadorPositionCap(level)})`});
    if(positions.includes('foco-batalha'))entries.push({id:'battle-focus',name:'Foco de Batalha · Recuperar 4 PP'});
  }
  if(level>=6){
    const max=lutadorBrutalDiceMax(actor);
    entries.push({id:'brutal',name:`Dados Brutais · Gastar (${res(LUTADOR_RESOURCES.brutalDice,max)})`});
  }
  if(level>=10)entries.push({id:'resilience',name:'Resistência Sobrenatural · 2d10 + CON PV temporários'});
  if(level>=14){
    entries.push({id:'energy',name:`Energia Inesgotável · Salv. CON CD 12 → 20 PP (${res(LUTADOR_RESOURCES.unquenchableEnergy,3)})`});
    entries.push({id:'will',name:`Vontade Inesgotável · Metade PV máx (${res(LUTADOR_RESOURCES.unquenchableWill,1)})`});
  }

  const pick=await navigationDialog(`Lutador · Nível ${level}`,entries);
  if(!pick)return null;

  if(pick.startsWith('wild-'))return useLutadorWildMove(actor,pick==='wild-voadora'?'voadora':pick==='wild-golpe'?'golpe-baixo':'subjugador');
  if(pick==='feat'){
    const f=await navigationDialog('Feito de Bom de Briga',[{id:'reroll-miss',name:'Rerolar ataque corpo a corpo que falhou'},{id:'ignore-mitigation',name:'Ignorar Resistências/Invulnerabilidades do alvo'},{id:'ignore-crit',name:'Ignorar Acerto Crítico contra você'}]);
    if(f)return useLutadorFeat(actor,f);
  }
  if(pick==='position'){
    const p=await navigationDialog('Alternar Posição de Luta',LUTADOR_POSITIONS.map(entry=>({id:entry.id,name:`${positions.includes(entry.id)?'✓ ':''}${entry.name} — ${entry.summary}`})));
    if(p)return toggleLutadorPosition(actor,p);
  }
  if(pick==='battle-focus')return triggerLutadorBattleFocus(actor);
  if(pick==='brutal'){
    const resPrompt=await nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Dados Brutais (máx. 3 por turno)'},content:'<label>Quantidade de dados (1 a 3)<input name="count" type="number" min="1" max="3" value="1"></label><label>Aplicar em<select name="mode"><option value="heal">Curar PV</option><option value="attack">Somar na jogada de ataque</option><option value="damage">Somar no dano</option></select></label>',ok:{label:'Rolar',callback:(_e,_b,app)=>({count:Number(app.element.querySelector('[name="count"]').value),mode:app.element.querySelector('[name="mode"]').value})}});
    if(resPrompt)return useLutadorBrutalDice(actor,resPrompt);
  }
  if(pick==='resilience')return useLutadorResilience(actor);
  if(pick==='energy')return useLutadorEnergy(actor);
  if(pick==='will')return useLutadorWill(actor);
  return null;
}
