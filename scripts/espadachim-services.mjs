import {actorCommand,healInside} from './services.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
import {
  ESPADACHIM_POSTURES,
  ESPADACHIM_MANEUVERS,
  ESPADACHIM_AURAS,
  ESPADACHIM_RESOURCES,
  espadachimLevel,
  espadachimBladeCount,
  espadachimState,
  espadachimEffect
} from './espadachim-rules.mjs';

const esc=v=>foundry.utils.escapeHTML(String(v??''));

async function postEspadachimCard(actor,title,text,roll=null){
  return postNauticalNotice(actor,{title,text,roll,category:'feature'});
}

function reserve(resources,id,name,max,recovery='long',spend=1){
  let row=resources.find(r=>r.id===id);
  if(!row){
    row={id,name,value:max,max,recovery,source:'espadachim'};
    resources.push(row);
  }
  row.max=max;
  row.recovery=recovery;
  row.value=Math.min(max,row.value);
  if(row.value<spend)throw new Error(`${name}: usos insuficientes (${row.value}/${row.max}).`);
  row.value-=spend;
  return row;
}

export async function toggleEspadachimPosture(actor,postureId){
  const level=espadachimLevel(actor?.system);
  if(!level)throw new Error('Adquira o estilo Espadachim primeiro.');
  if(!Object.hasOwn(ESPADACHIM_POSTURES,postureId))throw new Error('Postura de Espadachim inválida.');
  return actorCommand(actor,async()=>{
    const state=espadachimState(actor);
    const list=new Set(state.postures??[]);
    if(list.has(postureId))list.delete(postureId);
    else{
      if(list.size>=[1,3,6,9].filter(n=>n<=level).length)throw new Error('Limite de posturas atingido para este nível.');
      list.add(postureId);
    }
    state.postures=[...list];
    state.activePosture=list.has(postureId)?postureId:'';
    await actor.update({'flags.oprpg-native.espadachim':state});
    return {postures:state.postures};
  });
}

export async function setEspadachimGrip(actor,grip){
  if(espadachimLevel(actor?.system)<3)throw new Error('Empunhadura exige Espadachim nível 3+.');
  if(!['forte','gentil'].includes(grip))throw new Error('Empunhadura inválida.');
  return actorCommand(actor,async()=>{
    const state=espadachimState(actor);
    state.grip=grip;
    await actor.update({'flags.oprpg-native.espadachim':state});
    return {grip};
  });
}

export async function toggleEspadachimAura(actor,auraId){
  const level=espadachimLevel(actor?.system);
  if(level<6)throw new Error('Aura Bestial exige Espadachim nível 6+.');
  if(!ESPADACHIM_AURAS.some(a=>a.id===auraId))throw new Error('Aura inválida.');
  return actorCommand(actor,async()=>{
    const state=espadachimState(actor);
    const list=new Set(state.auras??[]);
    if(list.has(auraId))list.delete(auraId);
    else{
      if(list.size>=[6,8,10,12,14].filter(n=>n<=level).length)throw new Error('Limite de auras atingido para este nível.');
      list.add(auraId);
      if(auraId==='touro')state.bullLevel=actor.system.progression.level??level;
    }
    state.auras=[...list];
    await actor.update({'flags.oprpg-native.espadachim':state});
    return {auras:state.auras};
  });
}

export async function toggleEspadachimPerfected(actor,postureId){
  const level=espadachimLevel(actor?.system);
  if(level<11)throw new Error('Postura Aperfeiçoada exige Espadachim nível 11+.');
  if(!Object.hasOwn(ESPADACHIM_POSTURES,postureId))throw new Error('Postura inválida.');
  return actorCommand(actor,async()=>{
    const state=espadachimState(actor);
    const list=new Set(state.perfected??[]);
    if(list.has(postureId))list.delete(postureId);
    else{
      const cap=level>=15?2:1;
      if(list.size>=cap)list.delete([...list][0]);
      list.add(postureId);
    }
    state.perfected=[...list];
    await actor.update({'flags.oprpg-native.espadachim':state});
    return {perfected:state.perfected};
  });
}

export async function useEspadachimManeuver(actor,maneuverId){
  const m=ESPADACHIM_MANEUVERS.find(entry=>entry.id===maneuverId);
  if(!m)throw new Error('Manobra inválida.');
  if(!espadachimLevel(actor?.system)||!espadachimBladeCount(actor))throw new Error('A manobra exige Espadachim e uma arma cortante empunhada.');
  return actorCommand(actor,async()=>{
    let roll=null;
    if(maneuverId==='concentrado')roll=await new Roll('1d10').evaluate();
    await postEspadachimCard(actor,`Manobra · ${m.name}`,roll?`${m.summary} (Rolagem: ${roll.total} Cortante)`:m.summary,roll);
    return {maneuver:m.id,total:roll?.total??null};
  });
}

export async function absorbEspadachimHonorDamage(actor,damageTaken){
  const level=espadachimLevel(actor?.system);
  if(level<5)throw new Error('Honra de um Espadachim exige nível 5+.');
  const dmg=Math.max(0,Math.trunc(Number(damageTaken)||0));
  return actorCommand(actor,async()=>{
    const gainedPP=Math.min(level,Math.floor(dmg/10)*3);
    const nextPower=Math.min(actor.system.power.max,actor.system.power.value+gainedPP);
    await actor.update({'system.power.value':nextPower});
    await postEspadachimCard(actor,'Honra de um Espadachim',`Sofreu ${dmg} de dano voluntariamente: recuperou ${gainedPP} PP e ganhou +1 reação não-ofensiva até o próximo turno.`);
    return {gainedPP,power:nextPower};
  });
}

export async function addEspadachimStolenTechnique(actor,delta=1){
  const level=espadachimLevel(actor?.system);
  if(level<10)throw new Error('Roubar Técnicas exige Espadachim nível 10+.');
  return actorCommand(actor,async()=>{
    const state=espadachimState(actor);
    state.stolenCount=Math.max(0,(Math.trunc(Number(state.stolenCount)||0))+delta);
    await actor.update({'flags.oprpg-native.espadachim':state});
    return {stolenCount:state.stolenCount};
  });
}

export async function useEspadachimStolenBonusDice(actor){
  const level=espadachimLevel(actor?.system);
  if(level<10)throw new Error('Roubar Técnicas exige Espadachim nível 10+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=reserve(resources,ESPADACHIM_RESOURCES.stolenDice,'Roubar Técnicas · Dados Extras',3,'long',1);
    const dice=Math.max(1,Math.floor((Number(actor.system.proficiency?.bonus)||2)/2));
    await actor.update({'system.resources':resources});
    await postEspadachimCard(actor,'Roubar Técnicas',`+${dice} dado(s) de dano em técnica própria (${row.value}/${row.max} usos restantes).`);
    return {dice,remaining:row.value};
  });
}

export async function toggleEspadachimDemonAura(actor,{useMinuteFree=false}={}){
  const level=espadachimLevel(actor?.system);
  if(level<14)throw new Error('Aura Demoníaca exige Espadachim nível 14+.');
  return actorCommand(actor,async()=>{
    const active=espadachimEffect(actor,'demon');
    if(active){
      await active.delete();
      return {active:false};
    }
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const updates={'system.resources':resources};
    if(useMinuteFree){
      reserve(resources,ESPADACHIM_RESOURCES.demonMinute,'Aura Demoníaca (1 min)',1,'long',1);
    }else{
      if(actor.system.power.value<2)throw new Error('Aura Demoníaca exige 2 PP.');
      updates['system.power.value']=actor.system.power.value-2;
    }
    const data={
      name:'Aura Demoníaca · Espadachim',
      img:'systems/oprpg-native/ui/official/classes/espadachim.webp',
      system:{changes:[]},
      duration:{value:useMinuteFree?60:6,units:'seconds'},
      start:globalThis.foundry?.documents?.ActiveEffect?.getEffectStart?.()??0,
      flags:{'oprpg-native':{espadachim:{kind:'demon',useMinuteFree,until:(globalThis.game?.time?.worldTime??0)+(useMinuteFree?60:6)}}}
    };
    await actor.createEmbeddedDocuments('ActiveEffect',[data]);
    await actor.update(updates);
    await postEspadachimCard(actor,'Aura Demoníaca',useMinuteFree?'Ilusão demoníaca mantida por 1 minuto (habilita posturas aprendidas que exigem mais armas e dano Verdadeiro).':'2 PP gastos: técnica cortante com vantagem, desvantagem na Salv. e dano Verdadeiro.');
    return {active:true};
  });
}

export async function setEspadachimNearbyHostiles(actor,count){
  return actorCommand(actor,async()=>{
    const state=espadachimState(actor);
    state.nearbyHostiles=Math.max(0,Math.trunc(Number(count)||0));
    await actor.update({'flags.oprpg-native.espadachim':state});
    return {nearbyHostiles:state.nearbyHostiles};
  });
}
