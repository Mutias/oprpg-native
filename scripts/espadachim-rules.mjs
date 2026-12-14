import {swordTechnique,swordsmanRange} from './swordsman-rules.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
import {equippedWeapons} from './equipment-state.mjs';

export const ESPADACHIM='espadachim';
export const ESPADACHIM_POSTURES=Object.freeze({
  ittoryu:{label:'Ittoryu (1 espada)',blades:1},
  nitoryu:{label:'Nitoryu (2 espadas)',blades:2},
  santoryu:{label:'Santoryu (3 espadas)',blades:3},
  yontoryu:{label:'Yontoryu (4 espadas)',blades:4},
  rokutoryu:{label:'Rokutoryu (6 espadas)',blades:6},
  hattoryu:{label:'Hattoryu (8 espadas)',blades:8},
  kyutoryu:{label:'Kyutoryu (9 espadas)',blades:9}
});
export const ESPADACHIM_MANEUVERS=Object.freeze([
  {id:'enganador',name:'Movimento Enganador',summary:'Reação (ou 3×/encontro): ataques comuns contra você têm desvantagem (desl. vira 3 m no próximo turno)'},
  {id:'provocativo',name:'Golpe Provocativo',summary:'Ação bônus ao acertar: alvo tem desvantagem contra outros alvos'},
  {id:'contra-atacar',name:'Contra-Atacar',summary:'Reação ao ser atacado: faz 1 ataque comum corpo a corpo com arma cortante'},
  {id:'concentrado',name:'Golpe Concentrado',summary:'Ação bônus ao acertar: adiciona +1d10 de dano Cortante extra'},
  {id:'nunca-recuar',name:'Nunca Recuar',summary:'Reação ao ser alvo: sofre 1d4 extra e impede reação/bônus do atacante'}
]);
export const ESPADACHIM_AURAS=Object.freeze([
  {id:'caranguejo',name:'Caranguejo · Corte Absoluto',summary:'Ataques e técnicas cortantes ignoram Invulnerabilidade a Cortante'},
  {id:'cavalo',name:'Cavalo · Investida Indomável',summary:'Proficiência+dobro em Atletismo, desl. 15 m e ignora terreno difícil/exaustão'},
  {id:'corvo',name:'Corvo · Ataque Extra',summary:'Ataca 2 vezes ao usar a ação Atacar'},
  {id:'dragao',name:'Dragão · Liberação Fatigante',summary:'Maximiza dano de técnica até 4º grau (recebe 2 níveis de Exaustão)'},
  {id:'gaviao',name:'Gavião · Olhos de Gavião',summary:'+3 nas jogadas de ataque de técnicas que exigem arma cortante'},
  {id:'gorila',name:'Gorila · Brilho Sangrento',summary:'Dano mínimo de técnicas cortantes igual à metade do máximo dos dados'},
  {id:'leao',name:'Leão · Aura do Rei',summary:'Converte dano de técnica em Psíquico (metade em múltiplos alvos)'},
  {id:'rinoceronte',name:'Rinoceronte · Fôlego Imparável',summary:'Ignora penalidades de exaustão até nível 5 por 5 min (1×/descanso longo)'},
  {id:'lobo',name:'Lobo · Astúcia Instintiva',summary:'Técnica sem efeito pode custar grau − 1 PP, mínimo 1 PP'},
  {id:'ogro',name:'Ogro · Arauto do Submundo',summary:'Proficiência dobrada em Intimidação e ação bônus de 2 PP para encerrar condição ou efeito negativo'},
  {id:'tigre',name:'Tigre · Caçada Selvagem',summary:'Reação para perseguir e atacar uma criatura em fuga'},
  {id:'touro',name:'Touro · Corpo Parrudo',summary:'+10 PV máximos e mais 5 por nível posterior de personagem, até +40'}
]);
export const ESPADACHIM_RESOURCES=Object.freeze({
  stolenDice:'espadachim:roubar-dados',
  stolenBonus:'espadachim:roubar-bonus',
  demonMinute:'espadachim:aura-demoniaca',
  rhino:'espadachim:rinoceronte',
  feintFree:'espadachim:movimento-enganador'
});

const BLADE_KEYS=['espada','katana','sabre','lamina','cutelo','montante','odachi','nodachi','wakizashi','kokuto','foice','machado','alabarda','glaive','adaga'];
const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

export const espadachimLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===ESPADACHIM)?.levels??0;
export const espadachimState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','espadachim')??{});

export function isEspadachimBlade(item){
  if(!item||item.type!=='weapon')return false;
  if(item.system?.resolution?.damageType==='slashing')return true;
  const text=norm(`${item.system?.identifier??''} ${item.name??''}`);
  return BLADE_KEYS.some(key=>text.includes(key));
}

export function espadachimWieldedBlades(actor){
  return equippedWeapons(actor).filter(entry=>isEspadachimBlade(entry.item));
}

export function espadachimBladeCount(actor){
  return espadachimWieldedBlades(actor).reduce((sum,entry)=>sum+(Number(entry.count)||1),0);
}

export function espadachimAuraLearned(actor,auraId){
  const list=espadachimState(actor).auras??[];
  return list.includes(auraId);
}

export function espadachimEffectActive(actor,effect){
  const data=effect?.flags?.['oprpg-native']?.espadachim;
  if(!data||effect.disabled||effect.isSuppressed)return false;
  return data.until===undefined||data.until>(globalThis.game?.time?.worldTime??0);
}

export const espadachimEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.espadachim?.kind===kind&&espadachimEffectActive(actor,effect));

export function espadachimActivePostures(actor){
  const level=espadachimLevel(actor?.system);
  if(!level)return [];
  const state=espadachimState(actor);
  const blades=espadachimBladeCount(actor);
  if(!blades)return [];
  const demonActive=level>=14&&espadachimEffect(actor,'demon')?.flags['oprpg-native'].espadachim.useMinuteFree;
  const learned=new Set(state.postures??[]);
  const perfected=new Set(level>=11?(state.perfected??[]):[]);
  const active=[];
  for(const [id,meta]of Object.entries(ESPADACHIM_POSTURES)){
    const hasPosture=learned.has(id)||(!state.postures&&state.activePosture===id);
    if(perfected.has(id)||hasPosture&&(blades===meta.blades||demonActive&&blades<meta.blades))active.push(id);
  }
  return active;
}

export function espadachimVitalityBonus(system){
  const actor=system?.parent;
  const level=espadachimLevel(system);
  if(level<6||!actor)return 0;
  const state=espadachimState(actor);
  if(!state.auras?.includes('touro'))return 0;
  // Fichas anteriores não registravam a aquisição. Preserve o bônus já concedido.
  if(!state.bullLevel)return 30;
  return Math.min(40,10+5*Math.max(0,(system.progression.level??level)-state.bullLevel));
}

export function espadachimStolenPP(system){
  const actor=system?.parent;
  const level=espadachimLevel(system);
  if(level<10||!actor)return 0;
  const count=Math.max(0,Math.trunc(Number(espadachimState(actor).stolenCount)||0));
  return count*2;
}

export function espadachimItemRules(system){
  const level=espadachimLevel(system),actor=system?.parent;
  if(!level||!actor)return [];
  const rules=[],add=(kind,key,value,source='Espadachim')=>rules.push({kind,key,value,source});
  const postures=espadachimActivePostures(actor);

  if(postures.includes('rokutoryu')){
    add('ignoreDifficultTerrain','',1,'Postura Rokutoryu · Espadachim');
  }
  if(postures.includes('santoryu')){
    const hostiles=Math.min(3,Math.max(0,Math.trunc(Number(espadachimState(actor).nearbyHostiles)||0)));
    if(hostiles>0)add('defense','',hostiles,'Postura Santoryu · Espadachim');
  }
  if(level>=6&&espadachimAuraLearned(actor,'cavalo')){
    add('movement','',15,'Aura do Cavalo · Espadachim');
    add('ignoreDifficultTerrain','',1,'Aura do Cavalo · Espadachim');
    add('skillProficiency','athletics',1,'Aura do Cavalo · Espadachim');
    add('skillMultiplier','athletics',2,'Aura do Cavalo · Espadachim');
  }
  if(level>=6&&espadachimAuraLearned(actor,'ogro')){
    add('skillProficiency','intimidation',1,'Aura do Ogro · Espadachim');
    add('skillMultiplier','intimidation',2,'Aura do Ogro · Espadachim');
  }
  if(level>=6&&espadachimAuraLearned(actor,'corvo')){
    add('attacks','',2,'Aura do Corvo · Espadachim');
  }
  return rules;
}

export function espadachimActivity(item,activity,resolution){
  const actor=item?.actor,level=espadachimLevel(actor?.system);
  if(!level||!actor||!resolution)return {activity,resolution,components:[]};

  const components=[];
  const notes=[...(resolution.espadachimNotes??[])];
  const state=espadachimState(actor);
  const blades=espadachimBladeCount(actor);
  const isBlade=isEspadachimBlade(item);
  const isTechSlash=item.type==='technique'&&swordTechnique(item,activity);
  const postures=espadachimActivePostures(actor);

  if(isBlade&&blades>0&&postures.includes('ittoryu')){
    resolution={...resolution,espadachimAttackBonus:(resolution.espadachimAttackBonus??0)+2};
    components.push({formula:'3',type:'slashing',label:'Ittoryu · Foco Único'});
    notes.push('Ittoryu (+2 acerto e +3 dano Cortante em 1×1)');
  }

  if(level>=3&&isBlade&&blades>0){
    const margin=level>=18?17:level>=15?18:19;
    const extraDice=level>=18?3:level>=15?2:1;
    resolution={...resolution,styleCriticalDice:(resolution.styleCriticalDice??0)+extraDice};
    if(margin<(resolution.criticalThreshold??20)){
      resolution={...resolution,criticalThreshold:margin,espadachimCritMargin:margin};
    }
    notes.push(`Empunhadura (crítico ${margin}–20, +${extraDice}d no crítico)`);

    const finesse=weaponProperties(item).finesse;
    const hasForte=level>=6||state.grip==='forte';
    const hasGentil=level>=6||state.grip==='gentil';
    if(!finesse&&hasForte){
      const bonus=Math.min(5,Math.floor(level/2));
      if(bonus>0){
        components.push({formula:String(bonus),type:'slashing',label:'Empunhadura · Lâmina Forte'});
        notes.push(`Lâmina Forte (+${bonus} Cortante)`);
      }
    }
    if(finesse&&hasGentil){
      const m=String(activity.damageFormula??'').trim().match(/^(\d+)d(\d+)(.*)$/i);
      if(m&&Number(m[2])<10){
        activity={...activity,damageFormula:`${m[1]}d10${m[3]??''}`};
        notes.push('Lâmina Gentil (dado 1d10)');
      }
      const list=new Set(resolution.ignoreResistanceTypes??[]);
      list.add('slashing');
      resolution={...resolution,ignoreResistanceTypes:[...list]};
      notes.push('Lâmina Gentil (ignora resistência Cortante)');
    }
  }

  if(level>=3&&swordTechnique(item,activity)){
    const wielded=espadachimWieldedBlades(actor);
    if((level>=6||state.grip==='forte')&&wielded.some(entry=>!weaponProperties(entry.item).finesse)){
      const range=swordsmanRange(activity.range??'',{strong:true});
      if(range!==activity.range&&range){
        activity={...activity,range};
        notes.push('Lâmina Forte (+6 m em alcance de área)');
      }
    }
    if((level>=6||state.grip==='gentil')&&wielded.some(entry=>weaponProperties(entry.item).finesse)){
      resolution={...resolution,ignoreResistanceTypes:[...new Set([...(resolution.ignoreResistanceTypes??[]),'slashing'])]};
    }
  }

  if(level>=6&&(isBlade||isTechSlash)&&espadachimAuraLearned(actor,'caranguejo')){
    const list=new Set(resolution.ignoreImmunityTypes??[]);
    list.add('slashing');
    resolution={...resolution,ignoreImmunityTypes:[...list]};
    notes.push('Aura do Caranguejo (ignora imunidade Cortante)');
  }

  if(level>=6&&isTechSlash&&espadachimAuraLearned(actor,'gorila'))resolution={...resolution,swordsmanMinimumHalf:true};
  if(level>=6&&isTechSlash&&resolution.kind==='attack'&&espadachimAuraLearned(actor,'gaviao')){
    resolution={...resolution,espadachimAttackBonus:(resolution.espadachimAttackBonus??0)+3};
    notes.push('Aura do Gavião (+3 acerto em técnicas)');
  }

  if(level>=14&&isTechSlash&&resolution.damageType==='slashing'&&espadachimEffect(actor,'demon')){
    resolution={...resolution,damageType:'true',saveDisadvantage:true,styleAdvantage:resolution.kind==='attack'};
    notes.push('Aura Demoníaca (vantagem no acerto, desvantagem na Salv. e dano Verdadeiro)');
  }

  if(notes.length)resolution={...resolution,espadachimNotes:notes};
  return {activity,resolution,components};
}
