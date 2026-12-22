import {equippedWeapons} from './equipment-state.mjs';
import {classParameter} from './class-effects.mjs';
import {weaponProperties,martialDamage} from './weapon-mechanics.mjs';
import {basicAbility} from './basic-rules.mjs';

export const ATIRADOR='atirador';
export const ATIRADOR_PATHS=Object.freeze({duelista:'Caminho do Duelista',sniper:'Caminho do Sniper'});
export const ATIRADOR_RESOURCES=Object.freeze({
  adrenaline:'atirador:adrenalina',
  lockTarget:'atirador:alvo-travado',
  bulletCount:'atirador:contagem-balas',
  perfectExec:'atirador:execucao-perfeita'
});

const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const benefits=system=>(system?.progression?.receipts??[]).flatMap(receipt=>receipt.benefits??[]);

export const atiradorLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===ATIRADOR)?.levels??0;
export const atiradorState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','atirador')??{});

export function atiradorChosenPath(system,actor=system?.parent){
  const flagPath=actor?atiradorState(actor).path:'';
  if(flagPath==='duelista'||flagPath==='sniper')return flagPath;
  for(const b of benefits(system)){
    const key=norm(b.key);
    if(key.includes('caminho do duelista'))return 'duelista';
    if(key.includes('caminho do sniper'))return 'sniper';
  }
  return '';
}

export function atiradorPaths(system,actor=system?.parent){
  const level=atiradorLevel(system);
  if(!level)return [];
  if(level>=11)return ['duelista','sniper'];
  const chosen=atiradorChosenPath(system,actor);
  return chosen?[chosen]:[];
}

export const hasAtiradorPath=(actor,pathKey)=>atiradorPaths(actor?.system,actor).includes(pathKey);

export function isAtiradorMasterwork(actor,item){
  return Boolean(atiradorLevel(actor?.system)>=11&&item?.type==='weapon'&&atiradorState(actor).masterworkWeaponId===item.id);
}

export function atiradorFavoriteWeapon(actor,item){
  if(!actor||item?.type!=='weapon')return false;
  if(isAtiradorMasterwork(actor,item))return true;
  const id=norm(item.system?.identifier||item.name);
  const paths=atiradorPaths(actor.system,actor);
  const customFav=norm(actor.system?.defense?.favorite);
  if(customFav&&id.includes(customFav))return true;
  if(paths.includes('duelista')&&['pistola','revolver','pistol','garrucha','deringer'].some(k=>id.includes(k)))return true;
  if(paths.includes('sniper')&&id.includes('mosquete'))return true;
  return false;
}

export function isAtiradorRangedAttack(item,activity,resolution){
  if(!item||!resolution)return false;
  if(item.type==='weapon')return Boolean(weaponProperties(item).ranged);
  if(['technique','auxiliary'].includes(item.type)&&resolution.kind==='attack'){
    return !/^(?:toque|pessoal|corpo a corpo)$/i.test(String(activity?.range??'').trim());
  }
  return false;
}

export function atiradorEffectActive(actor,effect){
  const data=effect?.flags?.['oprpg-native']?.atirador;
  if(!data||effect.disabled||effect.isSuppressed)return false;
  if(data.boundary){
    const combat=globalThis.game?.combat,b=data.boundary;
    if(!combat?.started||combat.id!==b.combat)return false;
    const index=combat.turns.findIndex(turn=>turn.actor?.uuid===b.actorUUID);
    return index>=0&&(combat.round<b.round||combat.round===b.round&&(b.point==='start'?combat.turn<index:combat.turn<=index));
  }
  return data.until===undefined||data.until>(globalThis.game?.time?.worldTime??0);
}

export const atiradorEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.atirador?.kind===kind&&atiradorEffectActive(actor,effect));

export function atiradorHasGunFuDefense(actor){
  if(!hasAtiradorPath(actor,'duelista'))return false;
  return equippedWeapons(actor).some(entry=>atiradorFavoriteWeapon(actor,entry.item));
}

export function atiradorHasHunterTechniqueBonus(actor){
  if(!hasAtiradorPath(actor,'sniper'))return false;
  return equippedWeapons(actor).some(entry=>atiradorFavoriteWeapon(actor,entry.item));
}

export function atiradorReliableTalent(actor,proficient){
  return Boolean(atiradorLevel(actor?.system)>=5&&proficient);
}

export function atiradorItemRules(system){
  const level=atiradorLevel(system),actor=system?.parent;
  if(!level||!actor)return [];
  const rules=[],add=(kind,key,value,source='Atirador')=>rules.push({kind,key,value,source});
  const paths=atiradorPaths(system,actor);
  if(paths.includes('duelista')){
    add('vitality','',classParameter(actor,ATIRADOR,'caminho-do-atirador','trainedBodyHP',level),'Corpo Treinado · Atirador');
  }
  if(paths.includes('sniper')){
    add('skillProficiency','perception',1,'Visão Além do Alcance · Atirador');
    add('skillMultiplier','perception',2,'Visão Além do Alcance · Atirador');
    if(level>=3)add('movement','climbing',9,'Posicionamento Perfeito · Atirador');
    add('movement','',15,'Corrida Contínua · Atirador');
    add('ignoreDifficultTerrain','',1,'Corrida Contínua · Atirador');
  }
  if(level>=6&&!actor.statuses?.has?.('blinded')&&!actor.statuses?.has?.('deaf')&&!actor.statuses?.has?.('deafened')&&!actor.statuses?.has?.('incapacitated')){
    add('saveAdvantage','dexterity',1,'Sentido de Perigo · Atirador');
  }
  if(level>=19)add('attacks','',classParameter(actor,ATIRADOR,'deus-atirador','attacks',4),'Engatilhado · Deus Atirador');
  else if(level>=7)add('attacks','',classParameter(actor,ATIRADOR,'ataque-extra','attacks',2),'Ataque Extra · Atirador');
  if(atiradorEffect(actor,'adrenalina'))add('defense','',classParameter(actor,ATIRADOR,'franco-atirador','defense',3),'Carga de Adrenalina · Atirador');
  if(atiradorEffect(actor,'manobra-evasiva'))add('defense','',3,'Manobra Evasiva · Atirador');
  return rules;
}

const doubleNumericRange=range=>String(range??'').replace(/\d+(?:[.,]\d+)?/g,v=>String(Number(v.replace(',','.'))*2).replace('.',','));

export function atiradorActivity(item,activity,resolution){
  const actor=item?.actor,level=atiradorLevel(actor?.system);
  if(!level||!actor)return {activity,resolution,components:[]};
  const props=item.type==='weapon'?weaponProperties(item):{};
  const isRangedWeapon=item.type==='weapon'&&props.ranged;
  const isRangedTech=['technique','auxiliary'].includes(item.type)&&resolution?.kind==='attack'&&isAtiradorRangedAttack(item,activity,resolution);
  const paths=atiradorPaths(actor.system,actor);
  const state=atiradorState(actor);
  const attackSources=[...(resolution.atiradorAttackSources??[])];
  const notes=[...(resolution.atiradorNotes??[])];
  let bonus=Number(resolution.atiradorAttackBonus??0);
  const masterwork=isAtiradorMasterwork(actor,item);

  if(isRangedWeapon){
    if(paths.includes('sniper')||level>=3){
      resolution={...resolution,atiradorIgnoreRangeDisadvantage:true};
    }
    if(paths.includes('duelista')){
      resolution={...resolution,atiradorNoCloseDisadvantage:true};
    }
    if(level>=3){
      if(activity?.proficient){
        const doubleProf=actor.system?.proficiency?.bonus??0;
        if(doubleProf){
          bonus+=doubleProf;
          attackSources.push({label:'Atirador de Elite · Proficiência dobrada',value:doubleProf});
        }
      }
      resolution={...resolution,atiradorIgnoreCover:true};
      notes.push('Ignora meia e ¾ cobertura');
    }
    if(level>=5&&state.improvedAmmo){
      const match=String(activity.damageFormula??'').trim().match(/^(\d+)d(\d+)(.*)$/i);
      if(match&&Number(match[2])<10){
        activity={...activity,damageFormula:`${match[1]}d10${match[3]??''}`};
      }
      const prevRes=Array.isArray(resolution.ignoreResistanceTypes)?resolution.ignoreResistanceTypes:[];
      resolution={
        ...resolution,
        ignoreResistanceTypes:[...new Set([...prevRes,'bludgeoning','piercing'])],
        atiradorAmmoFloor:5
      };
      notes.push('Munição Melhorada (1d10, piso 5, ignora resist. Cont./Perf.)');
    }
    if(masterwork){
      bonus+=3;
      attackSources.push({label:'Rei Atirador · Precisão Aprimorada',value:3});
      resolution={
        ...resolution,
        criticalThreshold:Math.min(resolution.criticalThreshold??20,18),
        atiradorUnlimitedRange:true,
        atiradorMasterwork:true
      };
      notes.push('Alcance Absoluto · Crítico 18–20');
    }
    if(level>=15){
      resolution={...resolution,damageType:'true',atiradorPiercingLine:true};
      notes.push('Mira Absoluta (dano Verdadeiro em linha; demais alvos metade)');
    }
    if(level>=19&&(actor.system?.vitality?.value??0)>(actor.system?.vitality?.max??0)/2){
      resolution={...resolution,atiradorNeverMiss:true};
      notes.push('Homem sem Nome (acerto garantido acima de metade dos PV)');
    }
  }

  if(isRangedTech){
    if(paths.includes('duelista'))resolution={...resolution,atiradorNoCloseDisadvantage:true};
    if(level>=3){
      activity={...activity,range:doubleNumericRange(activity.range)};
      resolution={...resolution,atiradorIgnoreCover:true,atiradorIgnoreRangeDisadvantage:true};
      notes.push('Atirador de Elite (alcance dobrado, ignora cobertura)');
    }
  }

  if(item.type==='technique'&&item.system?.tags?.includes('style:atirador')){
    const equipped=equippedWeapons(actor).map(entry=>entry.item).filter(w=>weaponProperties(w).ranged);
    const favWeapon=equipped.find(w=>atiradorFavoriteWeapon(actor,w))??equipped[0]??null;
    if(/^arma,/i.test(activity.range??'')&&!(activity.area?.distance>0)&&(/cone|esfera/i.test(activity.range??''))){
      const normalRange=Number(favWeapon?.system?.weapon?.normalRange??0);
      if(normalRange>0){
        activity={...activity,area:{shape:/cone/i.test(activity.range)?'cone':'circle',distance:normalRange,width:0}};
      }
    }
    if(['death-blossom','covering','execucao','tiro-certeiro','shooting-stars'].includes(item.system.identifier)){
      const actorItems=[...(actor.items??[])];
      const byId=id=>id?actorItems.find(i=>i.id===id):null;
      let ammo=byId(activity.ammunitionItem)??byId(favWeapon?.system?.activity?.ammunitionItem);
      if(!ammo){
        const owned=actorItems.filter(i=>['equipment','weapon'].includes(i.type)&&['municao-esferica','municao-perfurante'].includes(i.system?.identifier));
        const funded=owned.filter(i=>(i.system?.equipment?.quantity??0)>=Math.max(1,activity.ammunitionCost??1));
        const pool=funded.length?funded:owned;
        if(new Set(pool.map(i=>i.system?.identifier)).size===1)ammo=pool[0];
      }
      const ammoType=ammo?.system?.ammunitionType??(ammo?.system?.identifier==='municao-perfurante'?'piercing':ammo?.system?.identifier==='municao-esferica'?'bludgeoning':null);
      if(ammoType==='bludgeoning'||ammoType==='piercing'){
        resolution={...resolution,damageType:ammoType};
      }
    }
  }

  if(['technique','auxiliary'].includes(item.type)&&atiradorHasHunterTechniqueBonus(actor)&&!basicAbility(actor,'perito-em-tecnicas')){
    const charLevel=actor.system?.progression?.level??level;
    const trimmed=String(activity.damageFormula??'').trim();
    if(charLevel>=10&&/^(\d+)d(\d+)(\s*[+-].*)?$/.test(trimmed)){
      const orig=String(item.system?.activity?.damageFormula??'').trim().match(/^\d+d(\d+)/);
      const cur=trimmed.match(/^(\d+)d(\d+)(\s*[+-].*)?$/);
      if(cur&&(!orig||Number(cur[2])<=Number(orig[1]))){
        const stepped=martialDamage('1d'+cur[2]);
        activity={...activity,damageFormula:stepped.replace(/^1d/,cur[1]+'d')+(cur[3]??'')};
      }
    }
    if(charLevel>=5&&/instant/i.test(activity.duration??'')&&resolution.basicPeritoModifier===undefined){
      const mod=actor.system?.attributes?.[activity.attribute]?.modifier??0;
      const targets=new Set([...(globalThis.game?.user?.targets??[])].map(t=>t.actor?.uuid).filter(Boolean)).size;
      resolution={...resolution,basicPeritoModifier:mod,basicDamageModifier:targets>1?Math.floor(mod/2):mod};
    }
  }

  if(bonus||attackSources.length||notes.length){
    resolution={...resolution,atiradorAttackBonus:bonus,atiradorAttackSources:attackSources,atiradorNotes:notes};
  }
  return {activity,resolution,components:[]};
}
