import {classParameter} from './class-effects.mjs';

export const SAMURAI='samurai';

export const SAMURAI_RYU=Object.freeze({
  zansetsu:{id:'zansetsu',name:'Zansetsu',damageType:'true',summary:'Dado extra de dano Verdadeiro'},
  okamihyo:{id:'okamihyo',name:'Okamihyo',damageType:'cold',summary:'Dado extra de dano Frio'},
  takakaze:{id:'takakaze',name:'Takakaze',damageType:'slashing',summary:'Dado extra de dano Cortante'},
  kappasui:{id:'kappasui',name:'Kappasui',damageType:'piercing',summary:'Dado extra de dano Perfurante e concede PVT'},
  kitsunebi:{id:'kitsunebi',name:'Kitsunebi',damageType:'fire',summary:'Dado extra de dano Fogo e permite redirecionar'}
});

export const SAMURAI_OATHS=Object.freeze({
  protecao:{id:'protecao',name:'Juramento da Proteção',feature:'Medicina Holística (nível×d6 PV + nível PP)'},
  vinganca:{id:'vinganca',name:'Juramento da Vingança',feature:'Ódio Motivacional (ataque bônus)'},
  dever:{id:'dever',name:'Juramento do Dever',feature:'Ataque Determinado (mínimo metade + 3 dados extras)'}
});

export const SAMURAI_PATHS=Object.freeze({
  vassalo:{id:'vassalo',name:'Vassalo',summary:'Promessa Nobre (+2 no acerto comum com armas de samurai) · Devoção Cumprida · Concentração Protetora · Marca da Vingança'},
  ronin:{id:'ronin',name:'Ronin',summary:'Reação 3m→0m, Descuidado, Concentração Veloz (+2 CR) e Desvantagem Favorável'},
  shogun:{id:'shogun',name:'Shogun',summary:'Consciência Expandida, Punição (-5 acerto/+10 dano), Poder Natural (-⌊grau/2⌋ PP) e Desfrutar (+2 PP)'}
});

export const SAMURAI_RESOURCES=Object.freeze({
  totalConcentration:'samurai:concentracao-total',
  ignorePain:'samurai:ignorar-dor',
  challengeHonor:'samurai:desafiar-honra',
  oathHolistic:'samurai:medicina-holistica',
  oathDetermined:'samurai:ataque-determinado',
  sunacchi:'samurai:sunacchi'
});

const SAMURAI_WEAPON_KEYS=['arco','arco-estilingue','daito-katana','foice','kanabo','kanabo-tacape','katana','lanca','nodachi','pistola','shikomizue'];
const ALL_RESIST_TYPES=['slashing','piercing','bludgeoning','fire','cold','lightning','acid','poison','psychic','energy','thunder'];
const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

export const samuraiLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===SAMURAI)?.levels??0;
export const samuraiState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','samurai')??{});
export const samuraiWeaponDie=level=>level>=10?10:level>=5?8:6;
export const samuraiArmorMax=level=>level>=6?level*5:0;

export function isSamuraiWeapon(item){
  if(!item||item.type!=='weapon')return false;
  const key=norm(item.system?.identifier||item.name).replace(/[^a-z0-9]+/g,'-');
  return SAMURAI_WEAPON_KEYS.includes(key);
}

export function samuraiEffectActive(actor,effect){
  const data=effect?.flags?.['oprpg-native']?.samurai;
  if(!data||effect.disabled||effect.isSuppressed)return false;
  return data.until===undefined||data.until>(globalThis.game?.time?.worldTime??0);
}

export const samuraiEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.samurai?.kind===kind&&samuraiEffectActive(actor,effect));
export const samuraiTotalConcentrationActive=actor=>Boolean(samuraiEffect(actor,'concentration')||samuraiEffect(actor,'sunacchi'));

export function samuraiVitalityBonus(system){
  const actor=system?.parent;
  const level=samuraiLevel(system);
  if(level<6||!actor)return 0;
  return samuraiState(actor).armorMode==='alt'?classParameter(actor,SAMURAI,'armadura-samurai','vitalityAlt',10):0;
}

export function samuraiItemRules(system){
  const level=samuraiLevel(system),actor=system?.parent;
  if(!level||!actor)return [];
  const rules=[],add=(kind,key,value,source='Samurai')=>rules.push({kind,key,value,source});
  const state=samuraiState(actor);
  const concentration=Boolean(samuraiEffect(actor,'concentration'));
  const sunacchi=Boolean(samuraiEffect(actor,'sunacchi'));
  const proudGuard=Boolean(samuraiEffect(actor,'proudGuard'));

  if(sunacchi&&level>=19){
    add('attacks','',4,'Sunacchi · Samurai');
  }else if(level>=7){
    add('attacks','',2,'Ataque Extra · Samurai');
  }

  if(state.path==='ronin'&&level>=7&&(concentration||sunacchi)){
    add('defense','',2,'Concentração Veloz · Ronin');
  }
  if(proudGuard&&level>=10){
    add('defense','',1,'Guarda Orgulhosa · Samurai');
  }
  if(level>=14&&(concentration||sunacchi)){
    for(const type of ALL_RESIST_TYPES)add('resistance',type,1,'Fúria Indomável · Samurai');
  }
  return rules;
}

export function samuraiActivity(item,activity,resolution){
  const actor=item?.actor,level=samuraiLevel(actor?.system);
  if(!level||!actor||!resolution)return {activity,resolution,components:[]};

  const components=[];
  const notes=[...(resolution.samuraiNotes??[])];
  const state=samuraiState(actor);
  const isWeapon=isSamuraiWeapon(item);
  const concentration=Boolean(samuraiEffect(actor,'concentration'));
  const sunacchi=Boolean(samuraiEffect(actor,'sunacchi'));
  const reckless=Boolean(samuraiEffect(actor,'reckless'));
  const punishment=Boolean(samuraiEffect(actor,'punishment'));

  if(isWeapon){
    if(19<(resolution.criticalThreshold??20)){
      resolution={...resolution,criticalThreshold:19,samuraiCritMargin:19};
    }
    notes.push('Armamento Samurai (crítico 19–20)');
    if(level>=3&&state.path==='vassalo'){
      resolution={...resolution,samuraiAttackBonus:(resolution.samuraiAttackBonus??0)+2};
      notes.push('Promessa Nobre (+2 no acerto)');
    }
    if(state.ryuActive&&Object.hasOwn(SAMURAI_RYU,state.ryu)){
      const ryu=SAMURAI_RYU[state.ryu];
      components.push({formula:`1d${samuraiWeaponDie(level)}`,type:ryu.damageType,label:`Armamento Samurai · ${ryu.name}-Ryu`});
      notes.push(`${ryu.name}-Ryu · ${level>=12?'duas vezes':'uma vez'} por turno`);
    }
  }

  if((concentration||sunacchi)&&item.type==='weapon'){
    resolution={...resolution,samuraiMinD20:10};
    notes.push('Concentração Total (mínimo 10 no d20)');
  }

  if(state.path==='ronin'){
    if(level>=5&&reckless&&item.type==='weapon'){
      const combat=globalThis.game?.combat;
      if(!combat?.started||combat.combatant?.actor?.uuid===actor.uuid)resolution={...resolution,styleAdvantage:true};
      notes.push('Descuidado · Ronin (vantagem no ataque comum, inimigos têm vantagem)');
    }
    if(level>=9&&item.type==='weapon'){
      const hostiles=Math.max(0,Math.trunc(Number(state.nearbyHostiles)||0));
      const bonus=Math.min(10,hostiles*2);
      if(bonus>0){
        components.push({formula:String(bonus),type:resolution.damageType||'slashing',label:'Desvantagem Favorável · Ronin'});
        notes.push(`Desvantagem Favorável (+${bonus} dano por ${hostiles} inimigo(s))`);
      }
    }
  }

  if(state.path==='shogun'){
    if(level>=5&&punishment&&item.type==='weapon'&&[item.system?.identifier,item.name].some(name=>name&&norm(name)===norm(actor.system.defense?.favorite))){
      activity={...activity,activation:'powerful'};
      resolution={...resolution,samuraiAttackBonus:(resolution.samuraiAttackBonus??0)-5};
      components.push({formula:'10',type:resolution.damageType||'slashing',label:'Punição · Shogun'});
      notes.push('Punição · Shogun (-5 acerto, +10 dano)');
    }
    if(level>=7&&(concentration||sunacchi)&&item.type==='technique'&&activity.activation==='powerful'){
      const grade=Math.max(0,Math.trunc(Number(resolution.variantGrade??item.system?.grade)||1));
      const reduction=Math.floor(grade/2);
      if(reduction>0&&Number(activity.powerCost)>0){
        activity={...activity,powerCost:Math.max(0,Number(activity.powerCost)-reduction)};
        notes.push(`Poder Natural · Shogun (-${reduction} PP)`);
      }
    }
  }

  if(level>=19&&sunacchi&&isWeapon){
    const ablKey=activity.attribute||'strength';
    const ablMod=Math.max(0,Math.trunc(Number(actor.system?.attributes?.[ablKey]?.modifier)||0));
    if(ablMod>0){
      components.push({formula:String(ablMod),type:resolution.damageType||'slashing',label:'Sunacchi (2× Atributo)'});
      notes.push(`Sunacchi (+${ablMod} dano de atributo dobrado, +2 ataques)`);
    }
  }

  if(notes.length)resolution={...resolution,samuraiNotes:notes};
  return {activity,resolution,components};
}
