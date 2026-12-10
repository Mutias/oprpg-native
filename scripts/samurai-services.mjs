import {actorCommand,healInside} from './services.mjs';
import {
  SAMURAI_RYU,
  SAMURAI_OATHS,
  SAMURAI_PATHS,
  SAMURAI_RESOURCES,
  samuraiLevel,
  samuraiState,
  samuraiArmorMax,
  samuraiEffect
} from './samurai-rules.mjs';

const esc=v=>foundry.utils.escapeHTML(String(v??''));

async function postSamuraiCard(actor,title,text,roll=null){
  if(typeof globalThis.ChatMessage==='undefined')return null;
  const data={
    speaker:ChatMessage.getSpeaker({actor}),
    content:`<article class="oprpg-chat"><h3>${esc(title)}</h3><p>${esc(text)}</p></article>`,
    ...(roll?{rolls:[roll.toJSON()]}:{})
  };
  ChatMessage.applyMode?.(data);
  return ChatMessage.create(data);
}

function reserve(resources,id,name,max,recovery='long',spend=1){
  let row=resources.find(r=>r.id===id);
  if(!row){
    row={id,name,value:max,max,recovery,source:'samurai'};
    resources.push(row);
  }
  row.max=max;
  row.recovery=recovery;
  row.value=Math.min(max,row.value);
  if(row.value<spend)throw new Error(`${name}: usos insuficientes (${row.value}/${row.max}).`);
  row.value-=spend;
  return row;
}

async function setSamuraiEffect(actor,kind,name,active,duration=null){
  const existing=(actor.effects??[]).filter(e=>e.flags?.['oprpg-native']?.samurai?.kind===kind).map(e=>e.id);
  if(existing.length)await actor.deleteEmbeddedDocuments('ActiveEffect',existing);
  if(!active)return false;
  const now=globalThis.game?.time?.worldTime??0;
  await actor.createEmbeddedDocuments('ActiveEffect',[{
    name,
    img:'icons/svg/sword.svg',
    origin:actor.uuid,
    ...(duration?{duration:{seconds:duration}}:{}),
    flags:{'oprpg-native':{samurai:{kind,...(duration?{until:now+duration}:{})}}}
  }]);
  return true;
}

export async function setSamuraiRyu(actor,ryuId,active=true){
  if(!Object.hasOwn(SAMURAI_RYU,ryuId))throw new Error('Estilo Ryu inválido.');
  return actorCommand(actor,async()=>{
    const state=samuraiState(actor);
    state.ryu=ryuId;
    state.ryuActive=Boolean(active);
    await actor.update({'flags.oprpg-native.samurai':state});
    return {ryu:ryuId,ryuActive:state.ryuActive};
  });
}

export async function setSamuraiOath(actor,oathId){
  const level=samuraiLevel(actor?.system);
  if(level<2)throw new Error('Juramento exige Samurai nível 2+.');
  if(!Object.hasOwn(SAMURAI_OATHS,oathId))throw new Error('Juramento inválido.');
  return actorCommand(actor,async()=>{
    const state=samuraiState(actor);
    state.oath=oathId;
    await actor.update({'flags.oprpg-native.samurai':state});
    return {oath:oathId};
  });
}

export async function setSamuraiPath(actor,pathId){
  const level=samuraiLevel(actor?.system);
  if(level<3)throw new Error('Caminho do Samurai exige nível 3+.');
  if(!Object.hasOwn(SAMURAI_PATHS,pathId))throw new Error('Caminho inválido.');
  return actorCommand(actor,async()=>{
    const state=samuraiState(actor);
    state.path=pathId;
    await actor.update({'flags.oprpg-native.samurai':state});
    return {path:pathId};
  });
}

export async function toggleSamuraiConcentration(actor){
  const level=samuraiLevel(actor?.system);
  if(level<5)throw new Error('Concentração Total exige Samurai nível 5+.');
  return actorCommand(actor,async()=>{
    if(samuraiEffect(actor,'concentration')){
      await setSamuraiEffect(actor,'concentration','Concentração Total',false);
      return {active:false};
    }
    const max=level>=12?3:1;
    const resources=structuredClone(actor.system.resources??[]);
    reserve(resources,SAMURAI_RESOURCES.totalConcentration,'Concentração Total · Samurai',max,'long',1);
    await actor.update({'system.resources':resources});
    await setSamuraiEffect(actor,'concentration',level>=14?'Concentração Total · Fúria Indomável':'Concentração Total',true,60);
    if(level>=14){
      const temp=Math.max(Number(actor.system.vitality?.temporary)||0,80);
      await actor.update({'system.vitality.temporary':temp});
    }
    await postSamuraiCard(actor,'Concentração Total',level>=14?'Mínimo 10 no d20 por 1 minuto + Fúria Indomável (resistência geral exceto Verdadeiro e 80 PVT).':'Mínimo 10 no d20 por 1 minuto.');
    return {active:true};
  });
}

export async function setSamuraiArmorMode(actor,mode){
  const level=samuraiLevel(actor?.system);
  if(level<6)throw new Error('Armadura Samurai exige nível 6+.');
  if(!['reserve','alt'].includes(mode))throw new Error('Modo de Armadura Samurai inválido.');
  return actorCommand(actor,async()=>{
    const state=samuraiState(actor);
    state.armorMode=mode;
    if(mode==='reserve'){
      const max=samuraiArmorMax(level);
      state.armorHP=state.armorHP===undefined?max:Math.min(max,Math.max(0,Number(state.armorHP)||0));
    }
    await actor.update({'flags.oprpg-native.samurai':state});
    return {armorMode:mode,armorHP:state.armorHP??0};
  });
}

export async function adjustSamuraiArmorHP(actor,delta){
  const level=samuraiLevel(actor?.system);
  if(level<6)throw new Error('Armadura Samurai exige nível 6+.');
  return actorCommand(actor,async()=>{
    const state=samuraiState(actor);
    const max=samuraiArmorMax(level);
    const current=state.armorHP===undefined?max:Number(state.armorHP)||0;
    const next=Math.min(max,Math.max(0,current+Math.trunc(Number(delta)||0)));
    state.armorMode='reserve';
    state.armorHP=next;
    await actor.update({'flags.oprpg-native.samurai':state});
    return {armorHP:next,armorMax:max};
  });
}

export async function useSamuraiHolisticMedicine(actor){
  const level=samuraiLevel(actor?.system);
  if(level<2||samuraiState(actor).oath!=='protecao')throw new Error('Medicina Holística exige Juramento da Proteção (nível 2+).');
  return actorCommand(actor,async()=>{
    const resources=structuredClone(actor.system.resources??[]);
    reserve(resources,SAMURAI_RESOURCES.oathHolistic,'Medicina Holística · Proteção',1,'long',1);
    const roll=await new Roll(`${level}d6`).evaluate();
    const heal=Math.max(1,Number(roll.total)||level);
    const nextPower=Math.min(actor.system.power.max,actor.system.power.value+level);
    await actor.update({'system.resources':resources,'system.power.value':nextPower});
    await healInside(actor,heal);
    await postSamuraiCard(actor,'Medicina Holística · Proteção',`Recuperou ${heal} PV (${level}d6) e ${level} PP.`,roll);
    return {heal,pp:level,roll};
  });
}

export async function useSamuraiIgnorePain(actor){
  const level=samuraiLevel(actor?.system);
  if(level<10)throw new Error('Ignorar a Dor exige Samurai nível 10+.');
  return actorCommand(actor,async()=>{
    const resources=structuredClone(actor.system.resources??[]);
    const row=reserve(resources,SAMURAI_RESOURCES.ignorePain,'Ignorar a Dor · Samurai',3,'short',1);
    await actor.update({'system.resources':resources});
    await postSamuraiCard(actor,'Combate Elegante · Ignorar a Dor',`Ataque inimigo ou condição neutralizada (${row.value}/${row.max} restantes).`);
    return {remaining:row.value};
  });
}

export async function toggleSamuraiProudGuard(actor){
  const level=samuraiLevel(actor?.system);
  if(level<10)throw new Error('Guarda Orgulhosa exige Samurai nível 10+.');
  return actorCommand(actor,async()=>{
    const next=!samuraiEffect(actor,'proudGuard');
    await setSamuraiEffect(actor,'proudGuard','Guarda Orgulhosa (+1 CR)',next);
    if(next){
      const roll=await new Roll('2d8').evaluate();
      await healInside(actor,Math.max(1,Number(roll.total)||2));
      await postSamuraiCard(actor,'Guarda Orgulhosa',`Recuperou ${roll.total} PV e recebeu +1 CR (máx. 25).`,roll);
    }
    return {active:next};
  });
}

export async function toggleSamuraiReckless(actor){
  const level=samuraiLevel(actor?.system);
  if(level<3||samuraiState(actor).path!=='ronin')throw new Error('Descuidado exige Caminho do Ronin (nível 3+).');
  return actorCommand(actor,async()=>{
    const next=!samuraiEffect(actor,'reckless');
    await setSamuraiEffect(actor,'reckless','Descuidado · Ronin',next);
    return {active:next};
  });
}

export async function setSamuraiNearbyHostiles(actor,count){
  const level=samuraiLevel(actor?.system);
  if(level<9)throw new Error('Desvantagem Favorável exige Samurai nível 9+.');
  return actorCommand(actor,async()=>{
    const state=samuraiState(actor);
    state.nearbyHostiles=Math.max(0,Math.trunc(Number(count)||0));
    await actor.update({'flags.oprpg-native.samurai':state});
    return {nearbyHostiles:state.nearbyHostiles};
  });
}

export async function toggleSamuraiPunishment(actor){
  const level=samuraiLevel(actor?.system);
  if(level<5||samuraiState(actor).path!=='shogun')throw new Error('Punição exige Caminho do Shogun (nível 5+).');
  return actorCommand(actor,async()=>{
    const next=!samuraiEffect(actor,'punishment');
    await setSamuraiEffect(actor,'punishment','Punição · Shogun (-5/+10)',next);
    return {active:next};
  });
}

export async function useSamuraiChallengeHonor(actor){
  const level=samuraiLevel(actor?.system);
  if(level<11)throw new Error('Desafiar a Honra exige Samurai nível 11+.');
  return actorCommand(actor,async()=>{
    const max=Math.max(1,Number(actor.system.proficiency?.bonus)||2);
    const resources=structuredClone(actor.system.resources??[]);
    const row=reserve(resources,SAMURAI_RESOURCES.challengeHonor,'Desafiar a Honra · Samurai',max,'long',1);
    await actor.update({'system.resources':resources});
    await postSamuraiCard(actor,'Desafiar a Honra',`Alvo desafiado para duelo honrado (${row.value}/${row.max} usos restantes).`);
    return {remaining:row.value};
  });
}

export async function activateSamuraiSunacchi(actor){
  const level=samuraiLevel(actor?.system);
  if(level<19)throw new Error('Sunacchi exige Samurai nível 19+.');
  return actorCommand(actor,async()=>{
    const resources=structuredClone(actor.system.resources??[]);
    reserve(resources,SAMURAI_RESOURCES.sunacchi,'Sunacchi · Samurai',1,'long',1);
    const willMod=Math.max(0,Math.trunc(Number(actor.system.attributes?.will?.modifier)||0));
    const roll=await new Roll(`3d6 + ${willMod}`).evaluate();
    const turns=Math.max(3,Number(roll.total)||3);
    await actor.update({'system.resources':resources});
    await setSamuraiEffect(actor,'sunacchi',`Sunacchi (${turns} turnos)`,true,turns*6);
    const temp=Math.max(Number(actor.system.vitality?.temporary)||0,80);
    await actor.update({'system.vitality.temporary':temp});
    await postSamuraiCard(actor,'Sunacchi — Liberar Tudo',`Ativo por ${turns} turnos: Concentração Total, Fúria Indomável (80 PVT), +2 ataques (4 totais) e 2× atributo no dano.`,roll);
    return {turns,roll};
  });
}
