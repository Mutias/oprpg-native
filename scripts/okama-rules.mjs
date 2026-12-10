import {classParameter} from './class-effects.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';

export const OKAMA='okama-kenpo';

export const OKAMA_RESOURCES=Object.freeze({
  surto:'okama:surto',
  stalker:'okama:stalker',
  makeup:'okama:makeup-armor',
  points:'okama:pontos-okama',
  encounterUses:'okama:usos-encontro'
});

export const GOLPES_SENSIVEIS=Object.freeze([
  {id:'caido',name:'Caído',reduction:1},
  {id:'sangramento',name:'Sangramento',reduction:1},
  {id:'surdo',name:'Surdo',reduction:1},
  {id:'cego',name:'Cego',reduction:2},
  {id:'estremecido',name:'Estremecido',reduction:2},
  {id:'incapacitado',name:'Incapacitado',reduction:2},
  {id:'letargico',name:'Letárgico',reduction:2},
  {id:'sufocado',name:'Sufocado',reduction:2}
]);

export const OKAMA_POINT_OPTIONS=Object.freeze([
  {id:'attack',name:'Aumentar ataque em +10'},
  {id:'defense',name:'Aumentar CR em +3 (até próximo turno)'},
  {id:'save',name:'Aumentar Salvaguarda em +5'},
  {id:'check',name:'Aumentar Teste de Atributo em +10'},
  {id:'damage',name:'Aumentar dano do ataque em +15'}
]);

const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

export const okamaLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===OKAMA)?.levels??0;
export const okamaState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','okama')??{});

export function okamaEffectActive(actor,effect){
  const data=effect?.flags?.['oprpg-native']?.okama;
  if(!data||effect.disabled||effect.isSuppressed)return false;
  return data.until===undefined||data.until>(globalThis.game?.time?.worldTime??0);
}

export const okamaEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.okama?.kind===kind&&okamaEffectActive(actor,effect));

export function okamaProtectionDice(level){
  return level>=15?'3d12':level>=10?'2d12':'1d12';
}

export function okamaItemRules(system){
  const level=okamaLevel(system),actor=system?.parent;
  if(!level||!actor)return [];
  const rules=[],add=(kind,key,value,source='Okama Kenpo')=>rules.push({kind,key,value,source});

  if(level>=2){
    add('movement','',level>=10?15:12,'Okama Dash · Okama Kenpo');
    if(level>=10)add('ignoreDifficultTerrain','',1,'Okama Dash · Okama Kenpo');
  }
  if(level>=7){
    add('attacks','',classParameter(actor,OKAMA,'ataque-extra','attacks',2),'Ataque Extra · Okama Kenpo');
  }
  if(okamaEffect(actor,'friends-defense')){
    add('defense','',3,'Friends for Life · Okama Kenpo');
  }
  const makeupRow=(system.resources??[]).find(r=>r.id===OKAMA_RESOURCES.makeup);
  if(level>=15&&(makeupRow?.value??0)>0){
    add('conditionImmunity','Atordoado',1,'Makeup Armor · Okama Kenpo');
    add('conditionImmunity','Envenenado',1,'Makeup Armor · Okama Kenpo');
    for(const type of ['bludgeoning','slashing','piercing']){
      add('resistance',type,1,'Makeup Armor · Okama Kenpo');
    }
  }
  return rules;
}

export function okamaActivity(item,activity,resolution){
  const actor=item?.actor,level=okamaLevel(actor?.system);
  if(!level||!actor||!resolution)return {activity,resolution,components:[]};

  const notes=[...(resolution.okamaNotes??[])];
  const isMeleeWeapon=item.type==='weapon'&&!weaponProperties(item).ranged;

  // Brutalidade Graciosa (nv. 2+): substitui Força por Presença se Presença for maior
  if(level>=2&&isMeleeWeapon&&activity.attribute==='strength'){
    const strMod=Number(actor.system?.attributes?.strength?.modifier)||0;
    const presMod=Number(actor.system?.attributes?.presence?.modifier)||0;
    if(presMod>strMod){
      activity={...activity,attribute:'presence'};
      notes.push('Brutalidade Graciosa (usa Presença no lugar de Força)');
    }
  }

  if(level>=14){
    const pres=Math.max(1,Number(actor.system?.attributes?.presence?.modifier)||1);
    notes.push(`Ballet Kenpo (+${pres} em Salvaguardas para você e aliados a até 9 m)`);
  }

  if(notes.length)resolution={...resolution,okamaNotes:notes};
  return {activity,resolution,components:[]};
}
