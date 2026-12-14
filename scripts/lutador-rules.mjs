import {classParameter} from './class-effects.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';

export const LUTADOR='lutador';

export const LUTADOR_RESOURCES=Object.freeze({
  feats:'lutador:feitos',
  battleFocusPP:'lutador:foco-batalha-pp',
  brutalDice:'lutador:dados-brutais',
  unquenchableEnergy:'lutador:energia-inesgotavel',
  unquenchableWill:'lutador:vontade-inesgotavel'
});

export const LUTADOR_POSITIONS=Object.freeze([
  {id:'castigo-ferro',name:'Castigo de Ferro',summary:'Reação ao aliado a até 1,5 m ser atacado: ataca causando 5 + nível Contundente e interrompe'},
  {id:'descuidado',name:'Descuidado',summary:'Vantagem em ataques comuns corpo a corpo (ataques comuns contra você também têm vantagem)'},
  {id:'imparavel',name:'Imparável',summary:'Imune a redução de deslocamento e a Amedrontado, Atordoado, Letárgico e Sonolento'},
  {id:'foco-batalha',name:'Foco de Batalha',summary:'Ao sofrer 10+ de dano (1×/rodada), recupera 4 PP (máx. nível/descanso longo)'},
  {id:'fanatico',name:'Fanático',summary:'Aplica Combatente Selvagem sem ação bônus (padrão + alternativa juntos)'},
  {id:'musculo-aco',name:'Músculo de Aço',summary:'Resistência a Contundente, Cortante e Perfurante enquanto ativa'}
]);

const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

export const lutadorLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===LUTADOR)?.levels??0;
export const lutadorState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','lutador')??{});

export function isLutadorUnarmed(item){
  if(!item||item.type!=='weapon')return false;
  const text=norm(`${item.system?.identifier??''} ${item.name??''}`);
  const props=(item.system?.weapon?.properties??[]).map(norm);
  return text.includes('desarmad')||text.includes('soco')||text.includes('punho')||props.some(p=>p.includes('desarmad'));
}

export const lutadorPositionCap=level=>level>=10?3:level>=6?2:level>=3?1:0;

export function lutadorActivePositions(actor){
  const level=lutadorLevel(actor?.system);
  if(level<3)return [];
  const cap=lutadorPositionCap(level);
  return (lutadorState(actor).positions??[]).filter(id=>LUTADOR_POSITIONS.some(p=>p.id===id)).slice(0,cap);
}

export function lutadorBrutalDiceMax(actor){
  const level=lutadorLevel(actor?.system);
  if(level<6)return 0;
  const strMod=Number(actor?.system?.attributes?.strength?.modifier)||0;
  return Math.max(0,Math.floor(level/2)+strMod);
}

export function lutadorUnarmedDie(actor){
  const base=String(actor?.system?.combat?.unarmedDamage??'1d6');
  const m=base.match(/d(\d+)/i);
  const faces=m?Math.min(12,Math.max(4,Number(m[1]))):6;
  return `1d${faces}`;
}

export function lutadorItemRules(system){
  const level=lutadorLevel(system),actor=system?.parent;
  if(!level||!actor)return [];
  const rules=[],add=(kind,key,value,source='Lutador')=>rules.push({kind,key,value,source});

  if(level>=7){
    add('attacks','',classParameter(actor,LUTADOR,'ataque-extra','attacks',2),'Ataque Extra · Lutador');
  }
  const positions=lutadorActivePositions(actor);
  if(positions.includes('imparavel')){
    for(const cond of ['frightened','stunned','lethargic','sleepy']){
      add('conditionImmunity',cond,1,'Posição Imparável · Lutador');
    }
  }
  if(positions.includes('musculo-aco')){
    for(const type of ['bludgeoning','slashing','piercing']){
      add('resistance',type,1,'Posição Músculo de Aço · Lutador');
    }
  }
  return rules;
}

export function lutadorActivity(item,activity,resolution){
  const actor=item?.actor,level=lutadorLevel(actor?.system);
  if(!level||!actor||!resolution)return {activity,resolution,components:[]};

  const components=[];
  const notes=[...(resolution.lutadorNotes??[])];
  const isMeleeWeapon=item.type==='weapon'&&!weaponProperties(item).ranged;
  const isUnarmed=isLutadorUnarmed(item);
  const positions=lutadorActivePositions(actor);

  if(level>=2&&isMeleeWeapon&&isUnarmed){
    notes.push('Mãos Letais / Truque Sujo (1 e 20 críticos)');
    const targets=[...(globalThis.game?.user?.targets??[])];
    if(targets.length===1&&targets[0].actor?.statuses?.has('prone')){
      resolution={...resolution,criticalThreshold:Math.min(resolution.criticalThreshold??20,17)};
      notes.push('Tiro de Meta (crítico 17–20 vs Caído)');
    }
  }

  if(positions.includes('descuidado')&&isMeleeWeapon){
    resolution={...resolution,styleAdvantage:true};
    notes.push('Posição Descuidado (vantagem em ataques corpo a corpo)');
  }
  if(positions.includes('fanatico')&&isMeleeWeapon&&isUnarmed){
    notes.push('Posição Fanático (Combatente Selvagem livre no golpe)');
  }

  if(level>=15&&isMeleeWeapon&&isUnarmed){
    components.push({formula:'1d6',type:'bludgeoning',label:'Corpo Forjado · Lutador'});
    notes.push('Corpo Forjado (+1d6 Contundente)');
  }

  if(level>=19&&(item.type==='weapon'||item.type==='technique')){
    notes.push('Movimentos Lendários · One-Punch (ND 10 ou menor cai a 0 PV)');
  }

  if(notes.length)resolution={...resolution,lutadorNotes:notes};
  return {activity,resolution,components};
}
