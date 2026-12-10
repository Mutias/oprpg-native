import {classParameter} from './class-effects.mjs';

export const SAMURAI='samurai';

export const SAMURAI_RYU=Object.freeze({
  zansetsu:{id:'zansetsu',name:'Zansetsu',damageType:'true',summary:'Converte o dano em Verdadeiro'},
  okamihyo:{id:'okamihyo',name:'Okamihyo',damageType:'cold',summary:'Converte o dano em Frio'},
  takakaze:{id:'takakaze',name:'Takakaze',damageType:'slashing',summary:'Converte o dano em Cortante'},
  kappasui:{id:'kappasui',name:'Kappasui',damageType:'piercing',summary:'Converte o dano em Perfurante e concede PVT'},
  kitsunebi:{id:'kitsunebi',name:'Kitsunebi',damageType:'fire',summary:'Converte o dano em Fogo e permite redirecionar'}
});

export const SAMURAI_OATHS=Object.freeze({
  protecao:{id:'protecao',name:'Juramento da Proteção',feature:'Medicina Holística (nível×d6 PV + nível PP)'},
  vinganca:{id:'vinganca',name:'Juramento da Vingança',feature:'Ódio Motivacional (ataque bônus)'},
  dever:{id:'dever',name:'Juramento do Dever',feature:'Ataque Determinado (mínimo metade + 3 dados extras)'}
});

export const SAMURAI_PATHS=Object.freeze({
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

const SAMURAI_WEAPON_KEYS=['katana','wakizashi','nodachi','odachi','tachi','naginata','yari','espada','sabre','lamina','arco','shuriken','tanto'];
const ALL_RESIST_TYPES=['slashing','piercing','bludgeoning','fire','cold','lightning','acid','poison','psychic','necrotic','radiant','thunder','force'];
const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

export const samuraiLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===SAMURAI)?.levels??0;
export const samuraiState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','samurai')??{});
export const samuraiWeaponDie=level=>level>=10?10:level>=5?8:6;
export const samuraiArmorMax=level=>level>=6?level*5:0;

export function isSamuraiWeapon(item){
  if(!item||item.type!=='weapon')return false;
  const dt=item.system?.resolution?.damageType;
  if(dt==='slashing'||dt==='piercing')return true;
  const text=norm(`${item.system?.identifier??''} ${item.name??''}`);
  return SAMURAI_WEAPON_KEYS.some(key=>text.includes(key));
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
    const die=samuraiWeaponDie(level);
    const m=String(activity.damageFormula??'').trim().match(/^(\d+)d(\d+)(.*)$/i);
    if(m&&Number(m[2])<die){
      activity={...activity,damageFormula:`${m[1]}d${die}${m[3]??''}`};
      notes.push(`Armamento Samurai (dado d${die}, crítico 19–20)`);
    }else{
      notes.push('Armamento Samurai (crítico 19–20)');
    }
  }

  if(state.ryu&&state.ryuActive&&SAMURAI_RYU[state.ryu]&&(isWeapon||item.type==='technique')){
    const ryu=SAMURAI_RYU[state.ryu];
    resolution={...resolution,damageType:ryu.damageType};
    notes.push(`Estilo ${ryu.name} (${ryu.summary})`);
  }

  if(concentration||sunacchi){
    resolution={...resolution,samuraiMinD20:10};
    notes.push('Concentração Total (mínimo 10 no d20)');
  }

  if(state.path==='ronin'){
    if(reckless&&item.type==='weapon'){
      notes.push('Descuidado · Ronin (vantagem no ataque corpo a corpo; inimigos têm vantagem)');
    }
    if(level>=9){
      const hostiles=Math.max(0,Math.trunc(Number(state.nearbyHostiles)||0));
      const bonus=Math.min(10,hostiles*2);
      if(bonus>0){
        components.push({formula:String(bonus),type:resolution.damageType||'slashing',label:'Desvantagem Favorável · Ronin'});
        notes.push(`Desvantagem Favorável (+${bonus} dano por ${hostiles} inimigo(s))`);
      }
    }
  }

  if(state.path==='shogun'){
    if(punishment&&item.type==='weapon'){
      resolution={...resolution,samuraiAttackBonus:(resolution.samuraiAttackBonus??0)-5};
      components.push({formula:'10',type:resolution.damageType||'slashing',label:'Punição · Shogun'});
      notes.push('Punição · Shogun (-5 acerto, +10 dano)');
    }
    if(level>=7&&(concentration||sunacchi)&&item.type==='technique'){
      const grade=Math.max(0,Math.trunc(Number(item.system?.grade)||1));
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
