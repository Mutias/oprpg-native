import {CONDITIONS} from './conditions.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
import {classParameter} from './class-effects.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';

export const BRUTAMONTES='brutamontes';

export const BRUTAMONTES_RESOURCES=Object.freeze({
  trigrams:'brutamontes:8-trigramas',
  bloodthirstHP:'brutamontes:sede-pv',
  bloodthirstPP:'brutamontes:sede-pp',
  creatureBody:'brutamontes:corpo-criatura',
  unstoppable:'brutamontes:besta-imparavel',
  roar:'brutamontes:rugido-furioso',
  sixPaths:'brutamontes:6-caminhos',
  duelPoints:'brutamontes:pontos-duelo'
});

export const CHAOTIC_MODES=Object.freeze([
  {roll:1,id:'sedutor',name:'Modo Sedutor',summary:'Ao sofrer dano hostil, recupera 1d10 PV',lv10Summary:'Ao sofrer dano hostil, recupera 2d10 PV',path6Summary:'Dados de recuperação de PV/PP maximizados'},
  {roll:2,id:'chorao',name:'Modo Chorão',summary:'Deslocamento 15 m e não provoca reações',lv10Summary:'Deslocamento 18 m e imune a todas as reações de oportunidade',path6Summary:'Críticos corpo a corpo com arma favorita causam Atordoado'},
  {roll:3,id:'depressivo',name:'Modo Depressivo',summary:'Sem bônus neste turno',lv10Summary:'Sem bônus neste turno',path6Summary:'Sem aprimoramento em 6 Caminhos'},
  {roll:4,id:'brigao',name:'Modo Brigão',summary:'+1 ataque corpo a corpo com arma favorita (1/rodada)',lv10Summary:'+2 ataques corpo a corpo com arma favorita (1/rodada)',path6Summary:'+1d8 de dano em ataques e Técnicas com arma favorita'},
  {roll:5,id:'sanguinario',name:'Modo Sanguinário',summary:'Crítico 19–20 e +1 dado no crítico',lv10Summary:'Crítico 18–20 e +3 dados no crítico',path6Summary:'Críticos com arma favorita somam +nível de Brutamontes no dano'},
  {roll:6,id:'risonho',name:'Modo Risonho',summary:'Vantagem em ataques comuns corpo a corpo',lv10Summary:'Vantagem + 1×/encontro transforma falha em acerto',path6Summary:'+5 para acertar em todas as jogadas de ataque comuns'},
  {roll:7,id:'ladrao',name:'Modo Ladrão',summary:'Reproduz Técnica vista (1/2 PP, mín. 1)',lv10Summary:'Reproduz Técnica vista por 0 PP',path6Summary:'Técnica copiada entra em definitivo; −1 PP vs. ela'},
  {roll:8,id:'lucido',name:'Modo Lúcido',summary:'Escolha qualquer um dos outros movimentos',lv10Summary:'Escolha qualquer um dos outros movimentos',path6Summary:'Aplica o aprimoramento do movimento escolhido'}
]);

export const DUEL_OPTIONS=Object.freeze([
  {id:'escudo',cost:3,name:'Escudo Arrogante',summary:'Reduz à metade (para cima) o dano sofrido de uma Técnica de Combate'},
  {id:'inabalavel',cost:3,name:'Inabalável',summary:'Sucesso automático em uma Salvaguarda exigida'},
  {id:'jogo-sujo',cost:4,name:'Jogo Sujo',summary:'Aliado a até 9 m do inimigo age imediatamente fora da iniciativa'},
  {id:'olhar',cost:2,name:'Olhar do Terror',summary:'Faz uma jogada de ataque comum do inimigo falhar'},
  {id:'peso',cost:2,name:'Peso da Batalha',summary:'Reduz o deslocamento da criatura inimiga em 6 m durante o duelo'}
]);

const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

export const brutamontesLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===BRUTAMONTES)?.levels??0;
export const brutamontesState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','brutamontes')??{});

export function chaoticModeById(id){
  return CHAOTIC_MODES.find(mode=>mode.id===id||mode.roll===Number(id))??null;
}

export function isBrutamontesFavoriteWeapon(actor,item){
  if(!item||item.type!=='weapon')return false;
  const fav=norm(actor?.system?.defense?.favorite??'');
  const itemText=norm(`${item.system?.identifier??''} ${item.name??''}`);
  if(fav)return itemText.includes(fav)||norm(item.name).includes(fav);
  return ['kanabo','tacape','clava'].some(key=>itemText.includes(key));
}

export function brutamontesDemonMax(level){
  return level>=1?Math.max(1,Math.floor(level/2)):0;
}

export function brutamontesVitalityBonus(system){
  return brutamontesLevel(system)>=6?classParameter(system?.parent,BRUTAMONTES,'corpo-de-criatura','vitality',60):0;
}

export function brutamontesEffectActive(actor,effect){
  const data=effect?.flags?.['oprpg-native']?.brutamontes;
  if(!data||effect.disabled||effect.isSuppressed)return false;
  if(data.boundary){
    const combat=globalThis.game?.combat,b=data.boundary;
    if(!combat?.started||combat.id!==b.combat)return false;
    const index=combat.turns.findIndex(turn=>turn.actor?.uuid===b.actorUUID);
    return index>=0&&(combat.round<b.round||combat.round===b.round&&(b.point==='start'?combat.turn<index:combat.turn<=index));
  }
  return data.until===undefined||data.until>(globalThis.game?.time?.worldTime??0);
}

export const brutamontesEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.brutamontes?.kind===kind&&brutamontesEffectActive(actor,effect));

export function brutamontesActiveMode(actor){
  const oni=brutamontesEffect(actor,'oni');
  if(oni)return {modeId:'oni',mode:{name:'Oni no Youna'},enhanced:true,effect:oni};
  const effect=brutamontesEffect(actor,'trigrams');
  if(!effect)return null;
  const data=effect.flags?.['oprpg-native']?.brutamontes??{};
  const mode=chaoticModeById(data.modeId)??chaoticModeById(data.roll);
  return {modeId:mode?.id??data.modeId??'depressivo',mode,enhanced:Boolean(data.enhanced),effect};
}

export function brutamontesItemRules(system){
  const level=brutamontesLevel(system),actor=system?.parent;
  if(!level||!actor)return [];
  const rules=[],add=(kind,key,value,source='Brutamontes')=>rules.push({kind,key,value,source});

  if(level>=19){
    for(const key of Object.keys(DAMAGE_TYPES))add('resistance',key,1,'Invencibilidade · Brutamontes');
    for(const key of Object.keys(CONDITIONS))if(!['weakened','unconscious'].includes(key))add('conditionImmunity',key,1,'Invencibilidade · Brutamontes');
    add('attacks','',classParameter(actor,BRUTAMONTES,'invencibilidade','attacks',3),'Invencibilidade · Brutamontes');
  }else if(level>=7){
    add('attacks','',classParameter(actor,BRUTAMONTES,'ataque-extra','attacks',2),'Ataque Extra · Brutamontes');
  }

  const active=brutamontesActiveMode(actor);
  if(active?.modeId==='chorao'||active?.modeId==='oni'){
    add('movement','',level>=10?18:15,'8 Trigramas · Modo Chorão');
  }

  if(brutamontesEffect(actor,'unstoppable')){
    add('movementMultiplier','',2,'Besta Imparável · Brutamontes');
  }

  return rules;
}

export function brutamontesActivity(item,activity,resolution){
  const actor=item?.actor,level=brutamontesLevel(actor?.system);
  if(!level||!actor||!resolution)return {activity,resolution,components:[]};

  const components=[];
  const notes=[...(resolution.brutamontesNotes??[])];
  const isFav=isBrutamontesFavoriteWeapon(actor,item);
  const isMeleeWeapon=item.type==='weapon'&&!weaponProperties(item).ranged;
  const isTech=item.type==='technique';
  const techReq=norm(`${activity.requirements??''} ${item.system?.activity?.requirements??''}`);
  const isMeleeRange=!activity.area?.shape||activity.area.shape==='none'||activity.area.shape==='auto'?!/cone|esfera|linha/i.test(activity.range??''):false;
  const isFavMeleeTech=isTech&&resolution.kind==='attack'&&isMeleeRange&&(item.system?.tags?.includes?.('style:brutamontes')||techReq.includes('arma favorita'));

  // Arma Brutal (nv. 5 -> 2d6) / Invencibilidade (nv. 19 -> 4d8)
  if(isFav&&level>=5){
    const match=String(activity.damageFormula??'').trim().match(/^\d+d\d+(.*)$/i);
    if(level>=19){
      activity={...activity,damageFormula:`4d8${match?.[1]??''}`};
      notes.push('Invencibilidade (arma favorita 4d8)');
    }else if(match){
      activity={...activity,damageFormula:`2d6${match[1]??''}`};
      notes.push('Arma Brutal (arma favorita 2d6)');
    }
  }

  // Demônio Incarnado (nv. 1+)
  if(isFav){
    const state=brutamontesState(actor);
    const stacks=Math.min(brutamontesDemonMax(level),Math.max(0,Math.trunc(Number(state.demonStacks)||0)));
    if(stacks>0){
      components.push({formula:String(stacks),type:resolution.damageType,label:'Demônio Incarnado · Brutamontes'});
      notes.push(`Demônio Incarnado (+${stacks} de dano)`);
    }
  }

  // 8 Trigramas + 6 Caminhos da Destruição
  const active=brutamontesActiveMode(actor);
  for(const modeId of active?.modeId==='oni'?['sanguinario','risonho','brigao','chorao','sedutor']:active?[active.modeId]:[]){
    if(modeId==='sanguinario'&&((isMeleeWeapon&&isFav)||isFavMeleeTech)){
      if(isMeleeWeapon&&isFav){
        const margin=level>=10?18:19;
        const extraDice=level>=10?3:1;
        resolution={...resolution,styleCriticalDice:(resolution.styleCriticalDice??0)+extraDice};
        if(margin<(resolution.criticalThreshold??20)){
          resolution={...resolution,criticalThreshold:margin,brutamontesCritMargin:margin};
        }
        notes.push(`Modo Sanguinário (crítico ${margin}–20, +${extraDice}d no crítico)`);
      }
      if(active.enhanced){
        resolution={...resolution,styleCriticalBonus:(resolution.styleCriticalBonus??0)+level};
        notes.push(`6 Caminhos · Sanguinário (+${level} no dano crítico)`);
      }
    }else if(modeId==='risonho'&&item.type==='weapon'){
      if(isMeleeWeapon)resolution={...resolution,styleAdvantage:true};
      if(isMeleeWeapon)notes.push(level>=10?'Modo Risonho (vantagem + 1× falha→acerto)':'Modo Risonho (vantagem corpo a corpo)');
      if(active.enhanced){
        resolution={...resolution,brutamontesAttackBonus:(resolution.brutamontesAttackBonus??0)+5};
        notes.push('6 Caminhos · Risonho (+5 para acertar)');
      }
    }else if(modeId==='brigao'){
      notes.push(level>=10?'Modo Brigão (+2 ataques corpo a corpo)':'Modo Brigão (+1 ataque corpo a corpo)');
      if(active.enhanced&&((isMeleeWeapon&&isFav)||isFavMeleeTech)){
        components.push({formula:'1d8',type:resolution.damageType,label:'6 Caminhos · Modo Brigão'});
        notes.push('6 Caminhos · Brigão (+1d8)');
      }
    }else if(modeId==='chorao'&&active.enhanced&&((isMeleeWeapon&&isFav)||isFavMeleeTech)){
      if(active.modeId==='oni')resolution={...resolution,oniStun:true};
      notes.push('6 Caminhos · Chorão (Atordoado no crítico)');
    }else if(modeId==='sedutor'&&active.enhanced){
      notes.push('6 Caminhos · Sedutor (dados de cura/PP maximizados)');
    }
  }

  if(level>=19&&(item.type==='weapon'||isTech)){
    notes.push('Invencibilidade (crítico: 1d12, se 12 reduz alvo a 0 PV)');
  }

  if(notes.length)resolution={...resolution,brutamontesNotes:notes};
  return {activity,resolution,components};
}
