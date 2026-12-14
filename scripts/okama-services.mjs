import {conditionSet} from './conditions.mjs';
import {actorCommand,healInside} from './services.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
import {
  OKAMA_RESOURCES,
  GOLPES_SENSIVEIS,
  OKAMA_POINT_OPTIONS,
  okamaLevel,
  okamaProtectionDice
} from './okama-rules.mjs';

const esc=v=>foundry.utils.escapeHTML(String(v??''));

async function postOkamaCard(actor,title,text,roll=null){
  return postNauticalNotice(actor,{title,text,roll,category:'feature'});
}

function reserve(resources,id,name,max,recovery='long',spend=1){
  let row=resources.find(r=>r.id===id);
  if(!row){
    row={id,name,value:max,max,recovery,source:'okama-kenpo'};
    resources.push(row);
  }
  row.max=max;
  row.recovery=recovery;
  row.value=Math.min(max,row.value);
  if(row.value<spend)throw new Error(`${name}: usos insuficientes (${row.value}/${row.max}).`);
  row.value-=spend;
  return row;
}

export async function useOkamaProtectFriend(actor,{humanoid=true,blockedAll=false}={}){
  const level=okamaLevel(actor?.system);
  if(level<1)throw new Error('Protegendo um Amigo exige Okama Kenpo nível 1+.');
  return actorCommand(actor,async()=>{
    const dice=okamaProtectionDice(level);
    const roll=await new Roll(`${dice} + ${level}`).evaluate();
    const gained=humanoid?Math.max(0,Math.min(actor.system.power.max-actor.system.power.value,blockedAll?4:2)):0;
    const nextPP=Math.min(actor.system.power.max,actor.system.power.value+gained);
    if(gained>0)await actor.update({'system.power.value':nextPP});
    await postOkamaCard(actor,'Protegendo um Amigo',`Redução de dano de ${roll.total} (${dice} + ${level})${gained?` · ganhou ${gained} PP`:''}${blockedAll?' · contra-ataque desarmado liberado!':''}.`,roll);
    return {reduction:roll.total,gainedPP:gained};
  });
}

export async function useOkamaResilience(actor){
  const level=okamaLevel(actor?.system);
  if(level<2)throw new Error('Resistência Okama exige nível 2+.');
  return actorCommand(actor,async()=>{
    if(conditionSet(actor.statuses,actor.system.vitality).has('unconscious'))throw new Error('Resistência Okama exige estar consciente.');
    const die=level>=10?'1d12':'1d6';
    const roll=await new Roll(die).evaluate();
    await healInside(actor,roll.total);
    await postOkamaCard(actor,'Resistência Okama',`Ao sofrer dano Contundente de humanoide, recuperou ${roll.total} PV (${die}).`,roll);
    return {healed:roll.total};
  });
}

export async function useOkamaGambaray(actor,{mode='heal'}={}){
  const level=okamaLevel(actor?.system);
  if(level<3)throw new Error('Gambaray exige Okama Kenpo nível 3+.');
  return actorCommand(actor,async()=>{
    let roll=null,text='';
    if(mode==='exhaustion'){
      text='Gambaray (ação bônus): aliado a até 9 m ignora penalidades de Exaustão até o fim do encontro.';
    }else{
      roll=await new Roll('3d12').evaluate();
      text=`Gambaray (ação bônus): aliado a até 9 m recuperou ${roll.total} PV (3d12).`;
    }
    await postOkamaCard(actor,'Okama Way · Gambaray',text,roll);
    return {healed:roll?.total??0};
  });
}

export async function useOkamaFriendshipPower(actor,alliesCount=1){
  const level=okamaLevel(actor?.system);
  if(level<3)throw new Error('Poder da Amizade exige nível 3+.');
  const allies=Math.max(0,Math.trunc(Number(alliesCount)||0));
  return actorCommand(actor,async()=>{
    const temp=Math.min(60,allies*10);
    await actor.update({'system.vitality.temporary':Math.max(actor.system.vitality.temporary??0,temp)});
    await postOkamaCard(actor,'Okama Way · Poder da Amizade',`Início de encontro com ${allies} aliado(s): recebeu ${temp} PV temporários (máx. 60).`);
    return {temporary:temp};
  });
}

export async function useOkamaSurto(actor){
  const level=okamaLevel(actor?.system);
  if(level<5)throw new Error('Surto Okama exige Okama Kenpo nível 5+.');
  return actorCommand(actor,async()=>{
    const max=level>=15?3:level>=10?2:1;
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=reserve(resources,OKAMA_RESOURCES.surto,'Surto Okama',max,'long',1);
    await actor.update({'system.resources':resources});
    await postOkamaCard(actor,'Surto Okama',`Ação adicional ou Ação Poderosa adicional (técnica até 3º grau / auxiliar) — ${row.value}/${row.max} usos restantes.`);
    return {remaining:row.value};
  });
}

export async function useOkamaStalker(actor){
  const level=okamaLevel(actor?.system);
  if(level<6)throw new Error('Stalker exige Okama Kenpo nível 6+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=reserve(resources,OKAMA_RESOURCES.stalker,'Stalker',3,'long',1);
    await actor.update({'system.resources':resources});
    await postOkamaCard(actor,'Stalker',`Postura defensiva (1 min): ataca quem se mover 1,5 m+ ao alcance (${row.value}/${row.max} usos).`);
    return {remaining:row.value};
  });
}

export async function useOkamaDestroyerHit(actor,{ppSpend=1,conditionId=null}={}){
  const level=okamaLevel(actor?.system);
  if(level<10)throw new Error('Acerto Destruidor exige nível 10+.');
  const pp=Math.min(5,Math.max(1,Math.trunc(Number(ppSpend)||1)));
  if(actor.system.power.value<pp)throw new Error(`Acerto Destruidor: PP insuficientes (${pp} PP).`);
  const cond=conditionId?GOLPES_SENSIVEIS.find(c=>c.id===conditionId):null;
  if(conditionId&&!cond)throw new Error('Golpe Sensível inválido.');
  if(cond&&pp<cond.reduction)throw new Error(cond.name+' exige ao menos '+cond.reduction+' PP.');
  const diceCount=pp-(cond?.reduction??0);
  return actorCommand(actor,async()=>{
    const roll=diceCount>0?await new Roll(`${diceCount}d8`).evaluate():null;
    await actor.update({'system.power.value':actor.system.power.value-pp});
    await postOkamaCard(actor,'Acerto Destruidor',`Gasto de ${pp} PP: ${diceCount>0?`+${roll.total} (${diceCount}d8)`:'0d8'} de dano${cond?` + condição ${cond.name} (Salv. CON)`:''}.`,roll);
    return {diceCount,rolled:roll?.total??0,condition:cond?.name??null};
  });
}

export async function createOrRepairMakeupArmor(actor){
  const level=okamaLevel(actor?.system);
  if(level<15)throw new Error('Makeup Armor exige Okama Kenpo nível 15+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    let row=resources.find(r=>r.id===OKAMA_RESOURCES.makeup);
    if(!row){
      row={id:OKAMA_RESOURCES.makeup,name:'Makeup Armor (PV)',value:80,max:80,recovery:'none',source:'okama-kenpo'};
      resources.push(row);
    }else{
      row.max=80;
      row.value=80;
    }
    await actor.update({'system.resources':resources});
    await postOkamaCard(actor,'Makeup Armor','Maquiagem restaurada para 80/80 PV (imunidade a Atordoado/Envenenado e resistência física).');
    return {makeup:80};
  });
}

export async function gainOkamaPoint(actor,amount=1){
  const level=okamaLevel(actor?.system);
  if(level<19)throw new Error('Friends For Life exige Okama Kenpo nível 19+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    let row=resources.find(r=>r.id===OKAMA_RESOURCES.points);
    if(!row){
      row={id:OKAMA_RESOURCES.points,name:'Pontos de Okama (Friends For Life)',value:0,max:10,recovery:'none',source:'okama-kenpo'};
      resources.push(row);
    }
    row.value=Math.min(10,row.value+Math.max(1,Math.trunc(Number(amount)||1)));
    await actor.update({'system.resources':resources});
    return {points:row.value};
  });
}

export async function spendOkamaPoint(actor,optionId,{payHP=false}={}){
  const level=okamaLevel(actor?.system);
  if(level<19)throw new Error('Friends For Life exige Okama Kenpo nível 19+.');
  const opt=OKAMA_POINT_OPTIONS.find(o=>o.id===optionId);
  if(!opt)throw new Error('Opção de Friends For Life inválida.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    if(conditionSet(actor.statuses,actor.system.vitality).has('incapacitated'))throw new Error('Friends For Life indisponível enquanto incapacitado.');
    if(!payHP&&!resources.some(r=>r.id===OKAMA_RESOURCES.points&&r.value>0))throw new Error('Sem Pontos de Okama.');
    reserve(resources,OKAMA_RESOURCES.encounterUses,'Friends For Life · Limite do Encontro',10,'none',1);
    const updates={'system.resources':resources};
    if(payHP){
      if(actor.system.vitality.value<=10)throw new Error('PV insuficientes para pagar 10 PV.');
      updates['system.vitality.value']=actor.system.vitality.value-10;
    }else{
      reserve(resources,OKAMA_RESOURCES.points,'Pontos de Okama',10,'none',1);
    }
    if(optionId==='defense'){
      const old=actor.effects?.find?.(e=>e.flags?.['oprpg-native']?.okama?.kind==='friends-defense');
      if(old)await old.delete();
      await actor.createEmbeddedDocuments('ActiveEffect',[{
        name:'Friends For Life · +3 CR',
        img:'systems/oprpg-native/ui/official/classes/okama.webp',
        system:{changes:[]},
        duration:{value:6,units:'seconds'},
        start:globalThis.foundry?.documents?.ActiveEffect?.getEffectStart?.()??0,
        flags:{'oprpg-native':{okama:{kind:'friends-defense',until:(globalThis.game?.time?.worldTime??0)+6}}}
      }]);
    }
    await actor.update(updates);
    await postOkamaCard(actor,`Friends For Life · ${opt.name}`,payHP?'Gasto de 10 PV em vez de Ponto de Okama.':'1 Ponto de Okama gasto.');
    return {spent:optionId};
  });
}
