import {equippedWeapons} from './equipment-state.mjs';
import {classParameter} from './class-effects.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';

export const AVENTUREIRO='aventureiro';
export const AVENTUREIRO_RESOURCES=Object.freeze({
  dice:'aventureiro:dados-aventura',
  impatientShot:'aventureiro:tiro-sem-paciencia',
  tameCourage:'aventureiro:domador-coragem',
  immediateReaction:'aventureiro:reacao-imediata'
});

const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

export const aventureiroLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===AVENTUREIRO)?.levels??0;
export const aventureiroState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','aventureiro')??{});

export function isAventureiroWhip(item){
  if(!item||item.type!=='weapon')return false;
  const text=norm(`${item.system?.identifier??''} ${item.name??''}`);
  return text.includes('chicote');
}

export function isAventureiroPistol(item){
  if(!item||item.type!=='weapon')return false;
  const text=norm(`${item.system?.identifier??''} ${item.name??''}`);
  return text.includes('pistola');
}

export function isAventureiroFirearm(item){
  if(!item||item.type!=='weapon')return false;
  const cat=norm(item.system?.weapon?.category??'');
  const text=norm(`${item.system?.identifier??''} ${item.name??''}`);
  return cat.includes('arma-de-fogo')||text.includes('pistola')||text.includes('mosquete')||Boolean(weaponProperties(item).ranged&&(item.system?.activity?.ammunitionCost??0)>0);
}

export function aventureiroHasWhipEquipped(actor){
  return equippedWeapons(actor).some(entry=>isAventureiroWhip(entry.item));
}

export function aventureiroDiceMax(level){
  if(level<5)return 0;
  return level>=10?level:Math.floor(level/2);
}

export function aventureiroDieFaces(level){
  return level>=10?12:8;
}

export function aventureiroPowerBonus(system){
  const level=aventureiroLevel(system);
  if(level<2)return 0;
  return 4+(Number(system?.proficiency?.bonus)||2);
}

export function aventureiroEffectActive(actor,effect){
  const data=effect?.flags?.['oprpg-native']?.aventureiro;
  if(!data||effect.disabled||effect.isSuppressed)return false;
  if(data.boundary){
    const combat=globalThis.game?.combat,b=data.boundary;
    if(!combat?.started||combat.id!==b.combat)return false;
    const index=combat.turns.findIndex(turn=>turn.actor?.uuid===b.actorUUID);
    return index>=0&&(combat.round<b.round||combat.round===b.round&&(b.point==='start'?combat.turn<index:combat.turn<=index));
  }
  return data.until===undefined||data.until>(globalThis.game?.time?.worldTime??0);
}

export const aventureiroEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.aventureiro?.kind===kind&&aventureiroEffectActive(actor,effect));

export function aventureiroCritThreshold(actor,item){
  const level=aventureiroLevel(actor?.system);
  if(level<3||!isAventureiroWhip(item))return 20;
  const state=aventureiroState(actor);
  const stacks=Math.max(0,Number(state.excitingCritStacks)||0);
  if(!stacks)return 20;
  const combat=globalThis.game?.combat;
  const encounter=combat?.started?combat.id:null;
  if((state.excitingEncounter??null)!==encounter)return 20;
  return Math.max(15,20-stacks);
}

export function aventureiroItemRules(system){
  const level=aventureiroLevel(system),actor=system?.parent;
  if(!level||!actor)return [];
  const rules=[],add=(kind,key,value,source='Aventureiro')=>rules.push({kind,key,value,source});
  if(level>=2){
    add('movement','',15,'Pronto para a Exploração · Aventureiro');
    add('ignoreDifficultTerrain','',1,'Pronto para a Exploração · Aventureiro');
    if(system.skills?.investigation?.proficient||system.progression?.receipts?.some(r=>r.benefits?.some(b=>b.kind==='skill'&&b.key==='investigation'))){
      add('skillMultiplier','investigation',2,'Pronto para a Exploração · Aventureiro');
    }else{
      add('skillProficiency','investigation',1,'Pronto para a Exploração · Aventureiro');
    }
  }
  if(level>=19){
    add('attacks','',classParameter(actor,AVENTUREIRO,'explorador-destemido','attacks',3),'Arsenal do Desbravador · Aventureiro');
  }else if(level>=7){
    add('attacks','',classParameter(actor,AVENTUREIRO,'ataque-extra','attacks',2),'Ataque Extra · Aventureiro');
  }
  const moveEff=aventureiroEffect(actor,'move');
  if(moveEff){
    const meters=Number(moveEff.flags?.['oprpg-native']?.aventureiro?.meters)||0;
    if(meters)add('movementBonus','',meters,'Dados de Aventura · Deslocamento');
  }
  const defEff=aventureiroEffect(actor,'defense');
  if(defEff){
    const bonus=Number(defEff.flags?.['oprpg-native']?.aventureiro?.bonus)||0;
    if(bonus)add('defense','',bonus,'Dados de Aventura · CR');
  }
  return rules;
}

export function aventureiroActivity(item,activity,resolution){
  const actor=item?.actor,level=aventureiroLevel(actor?.system);
  if(!level||!actor||!resolution)return {activity,resolution,components:[]};
  const notes=[...(resolution.aventureiroNotes??[])];

  const technique=['technique','auxiliary'].includes(item.type);
  const requirements=technique?norm(activity.requirements):'';
  const whip=isAventureiroWhip(item),pistol=isAventureiroPistol(item);
  if(whip&&level<19)activity={...activity,damageFormula:String(activity.damageFormula??'').replace(/^\s*1d\d+/i,'1d10')};
  if(whip||requirements.includes('chicote')){
    resolution={...resolution,ignoreResistanceTypes:[...new Set([...(resolution.ignoreResistanceTypes??[]),'slashing'])]};
    if(resolution.damageType==='slashing')resolution.immunityHalf=true;
  }
  if(pistol)resolution={...resolution,aventureiroTripleCritical:true};
  if(pistol||requirements.includes('pistola'))resolution={...resolution,atiradorIgnoreCover:true};

  if(level>=3&&whip){
    const margin=aventureiroCritThreshold(actor,item);
    if(margin<(resolution.criticalThreshold??20)){
      resolution={...resolution,criticalThreshold:margin,aventureiroExcitingCrit:margin};
      notes.push(`Ataque Empolgante (crítico ${margin}–20)`);
    }
  }

  if(level>=19&&whip){
    const match=String(activity.damageFormula??'').trim().match(/^\d+d\d+(.*)$/i);
    activity={...activity,damageFormula:`4d8${match?.[1]??''}`};
    notes.push('Arsenal do Desbravador (chicote 4d8)');
  }

  if(level>=19&&/chicote|pistola/.test(requirements)&&/instant/i.test(activity.duration??'')){
    resolution={...resolution,maximizeDamage:true,aventureiroFatalDomain:true};
    notes.push('Domínio Fatal (dano maximizado nos dados)');
  }

  if(notes.length)resolution={...resolution,aventureiroNotes:notes};
  return {activity,resolution,components:[]};
}
