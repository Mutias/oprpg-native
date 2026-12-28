import {classParameter} from './class-effects.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';

export const NINJA='ninja';

export const NINJA_RESOURCES=Object.freeze({
  pn:'ninja:pn',
  herbs:'ninja:ervas',
  luck:'ninja:golpe-de-sorte'
});

export const NINJUTSU_ARTS=Object.freeze([
  {id:'futon',set:'mistico',cost:2,name:'Futon (Místico)',summary:'Empurra criatura Grande ou menor até 9 m em falha de Salv. Força (+3d8 em colisão)'},
  {id:'katon',set:'mistico',cost:2,name:'Katon (Místico)',summary:'Ao ser atingido corpo a corpo, causa 2d6 de dano de Fogo ao atacante'},
  {id:'raiton',set:'mistico',cost:2,name:'Raiton (Místico)',summary:'+2d6 Elétrico no próximo ataque + Salv. CON ou alvo perde bônus/reações e 1/2 deslocamento'},
  {id:'escapar',set:'tradicional',cost:2,name:'Escapar / Infiltrar',summary:'Abre qualquer fechadura mecânica ou escapa de cordas, redes e algemas'},
  {id:'fuga',set:'tradicional',cost:4,name:'Fuga Impossível',summary:'Ao cair a 0 PV por criatura hostil, reaparece a até 200 m com 1 PV'},
  {id:'furtividade',set:'tradicional',cost:1,name:'Furtividade Suprema (1 min)',summary:'Vantagem em Furtividade e dobra o Bônus de Proficiência nessa perícia'},
  {id:'levantar',set:'tradicional',cost:1,name:'Levantar-se Rapidamente',summary:'Levantar custa 1,5 m; gasta 1 PN para sucesso automático contra Caído'},
  {id:'mira-parada',set:'tradicional',cost:1,name:'Mira Parada',summary:'Vantagem no próximo ataque (sem se mover neste turno; deslocamento vira 0)'},
  {id:'movimentacao',set:'tradicional',cost:1,name:'Movimentação Rápida (1 min)',summary:'Deslocamento 18 m e atravessa espaço de inimigos'}
]);

export const NINDO_PATHS=Object.freeze([
  {id:'assassino',name:'Nindo · Assassino',summary:'Estado Sombrio +3 atk/+5 dano comum; Dano Mortal ao final da rolagem; Armadilha Mortal (4 PN)'},
  {id:'desastre',name:'Nindo · Desastre da Natureza',summary:'Lufada Elemental (2d6+nível cone 12 m); Arremesso Elemental (+3d4 shuriken); Arauto Elemental'},
  {id:'honrado',name:'Nindo · Honrado',summary:'+10 PV máx iniciais e +1 PV máx por nível subsequente + Corpo de Guerreiro'}
]);

const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

export const ninjaLevel=system=>(system?.progression?.styles??[]).find(style=>style.identifier===NINJA)?.levels??0;
export function ninjaState(actor){
  const state=structuredClone(actor?.getFlag?.('oprpg-native','ninja')??{});
  if(state.owariUntil!=null&&state.owariUntil<=(globalThis.game?.time?.worldTime??0))state.shadowState=false;
  return state;
}

export function ninjaPNMax(actor){
  const level=ninjaLevel(actor?.system);
  if(level<2)return 0;
  const state=ninjaState(actor);
  const base=level>=14?level*2:level;
  return base+(level>=8&&state.extraPN?10:0);
}

export function ninjaVitalityBonus(system){
  const level=ninjaLevel(system),actor=system?.parent;
  if(level<5||!actor)return 0;
  const state=ninjaState(actor);
  if(!state.nindos?.includes('honrado'))return 0;
  return 10+Math.max(0,level-(state.honradoLevel??5));
}

export function ninjaEffectActive(actor,effect){
  const data=effect?.flags?.['oprpg-native']?.ninja;
  if(!data||effect.disabled||effect.isSuppressed)return false;
  return data.until===undefined||data.until>(globalThis.game?.time?.worldTime??0);
}

export const ninjaEffect=(actor,kind)=>[...(actor?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.ninja?.kind===kind&&ninjaEffectActive(actor,effect));

export function ninjaItemRules(system){
  const level=ninjaLevel(system),actor=system?.parent;
  if(!level||!actor)return [];
  const rules=[],add=(kind,key,value,source='Ninja')=>rules.push({kind,key,value,source});

  if(level>=7){
    add('attacks','',classParameter(actor,NINJA,'velocidade-ofensiva','attacks',2),'Velocidade Ofensiva · Ninja');
  }
  if(ninjaEffect(actor,'movimentacao')){
    add('movement','',18,'Ninjutsu · Movimentação Rápida');
  }
  if(ninjaEffect(actor,'furtividade')){
    add('skillAdvantage','stealth',1,'Ninjutsu · Furtividade Suprema');
    add('skillMultiplier','stealth',2,'Ninjutsu · Furtividade Suprema');
  }
  return rules;
}

export function ninjaActivity(item,activity,resolution){
  const actor=item?.actor,level=ninjaLevel(actor?.system);
  if(!level||!actor||!resolution)return {activity,resolution,components:[]};

  const components=[];
  const notes=[...(resolution.ninjaNotes??[])];
  const state=ninjaState(actor);
  const shadow=Boolean(state.shadowState||ninjaEffect(actor,'shadow'));
  const nindos=state.nindos??[];
  const isWeapon=item.type==='weapon';
  const isTech=item.type==='technique';

  if(shadow){
    if(isWeapon){
      components.push({formula:'1d6',type:'psychic',label:'Yami no Kijin · Estado Sombrio'});
      notes.push('Estado Sombrio (+1d6 Psíquico)');
      if(level>=5&&nindos.includes('assassino')){
        resolution={...resolution,ninjaAttackBonus:(resolution.ninjaAttackBonus??0)+3};
        components.push({formula:'5',type:resolution.damageType,label:'Nindo Assassino · Arauto Mortal'});
        notes.push('Nindo Assassino (+3 acerto e +5 dano em Estado Sombrio)');
      }
    }
    if(isTech&&level>=5&&nindos.includes('desastre')){
      const dice=Math.max(1,Math.floor((Number(resolution.variantGrade??item.system?.grade)||1)/2));
      const elType=state.element||'fire';
      components.push({formula:`${dice}d6`,type:elType,label:'Nindo Desastre · Arauto Elemental'});
      notes.push(`Arauto Elemental (+${dice}d6 ${elType})`);
    }
  }

  if(ninjaEffect(actor,'raiton')&&resolution.kind==='attack'&&(isWeapon||isTech)){
    components.push({formula:'2d6',type:'lightning',label:'Ninjutsu · Raiton'});
    notes.push('Raiton (+2d6 Elétrico)');
  }

  if(level>=19){
    notes.push('Dádiva dos Ninjas (Assassinar Aprimorado ND <= 10 e Anulação 4 PN)');
  }

  if(notes.length)resolution={...resolution,ninjaNotes:notes};
  return {activity,resolution,components};
}
