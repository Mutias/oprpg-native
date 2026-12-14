import {actorCommand,healInside} from './services.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
import {
  NINJA_RESOURCES,
  NINJUTSU_ARTS,
  NINDO_PATHS,
  ninjaLevel,
  ninjaState,
  ninjaPNMax,
  ninjaEffect
} from './ninja-rules.mjs';

const esc=v=>foundry.utils.escapeHTML(String(v??''));

async function postNinjaCard(actor,title,text,roll=null){
  return postNauticalNotice(actor,{title,text,roll,category:'feature'});
}

function pnRow(resources,max){
  let row=resources.find(r=>r.id===NINJA_RESOURCES.pn);
  if(!row){
    row={id:NINJA_RESOURCES.pn,name:'Pontos de Ninjutsu (PN)',value:max,max,recovery:'shortOrLong',source:'ninja'};
    resources.push(row);
  }
  row.value=Math.min(max,Math.max(0,row.value+max-row.max));
  row.max=max;
  row.recovery='shortOrLong';
  return row;
}

function reserve(resources,id,name,max,recovery='long',spend=1){
  let row=resources.find(r=>r.id===id);
  if(!row){
    row={id,name,value:max,max,recovery,source:'ninja'};
    resources.push(row);
  }
  row.max=max;
  row.recovery=recovery;
  row.value=Math.min(max,row.value);
  if(row.value<spend)throw new Error(`${name}: usos insuficientes (${row.value}/${row.max}).`);
  row.value-=spend;
  return row;
}

export async function toggleNinjaShadowState(actor,{payOwari=false}={}){
  const level=ninjaLevel(actor?.system);
  if(level<1)throw new Error('Estado Sombrio exige Ninja nível 1+.');
  return actorCommand(actor,async()=>{
    const state=ninjaState(actor);
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    if(payOwari){
      if(level<14)throw new Error('Entrar no Estado Sombrio sob luz plena exige Owari (nv. 14+).');
      const row=pnRow(resources,ninjaPNMax(actor));
      if(row.value<5)throw new Error('Owari exige 5 PN.');
      row.value-=5;
      state.shadowState=true;
      state.owariUntil=(globalThis.game?.time?.worldTime??0)+60;
    }else{
      state.shadowState=!state.shadowState;
      state.owariUntil=null;
    }
    await actor.update({'flags.oprpg-native.ninja':state,'system.resources':resources});
    return {shadowState:state.shadowState};
  });
}

export async function useNinjaNinjutsu(actor,artId){
  const level=ninjaLevel(actor?.system);
  if(level<2)throw new Error('Ninjutsu exige Ninja nível 2+.');
  const art=NINJUTSU_ARTS.find(a=>a.id===artId);
  if(!art)throw new Error('Arte de Ninjutsu inválida.');
  return actorCommand(actor,async()=>{
    const state=ninjaState(actor);
    const both=level>=8&&!state.extraPN;
    if(!both&&state.ninjutsuSet&&state.ninjutsuSet!==art.set)throw new Error('Esta arte pertence ao outro conjunto de Ninjutsu.');
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=pnRow(resources,ninjaPNMax(actor));
    if(row.value<art.cost)throw new Error(`${art.name} exige ${art.cost} PN (${row.value}/${row.max}).`);
    row.value-=art.cost;

    if(['raiton','furtividade','movimentacao'].includes(art.id)){
      const old=ninjaEffect(actor,art.id);
      if(old)await old.delete();
      await actor.createEmbeddedDocuments('ActiveEffect',[{
        name:`Ninjutsu · ${art.name}`,
        img:'systems/oprpg-native/ui/official/classes/ninja.webp',
        system:{changes:[]},
        duration:{value:60,units:'seconds'},
        start:globalThis.foundry?.documents?.ActiveEffect?.getEffectStart?.()??0,
        flags:{'oprpg-native':{ninja:{kind:art.id,until:(globalThis.game?.time?.worldTime??0)+60}}}
      }]);
    }
    await actor.update({'system.resources':resources,...(!both&&!state.ninjutsuSet?{'flags.oprpg-native.ninja.ninjutsuSet':art.set}:{})});
    await postNinjaCard(actor,`Ninjutsu · ${art.name}`,`${art.summary} (−${art.cost} PN · restante: ${row.value}/${row.max} PN).`);
    return {remainingPN:row.value};
  });
}

export async function recoverNinjaPN(actor,amount=1){
  const level=ninjaLevel(actor?.system);
  if(level<8)throw new Error('Recuperação de PN (Ninjutsu) exige Ninja nível 8+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=pnRow(resources,ninjaPNMax(actor));
    row.value=Math.min(row.max,row.value+Math.max(1,Math.trunc(Number(amount)||1)));
    await actor.update({'system.resources':resources});
    return {pn:row.value,max:row.max};
  });
}

export async function toggleNinjaExtraPN(actor){
  const level=ninjaLevel(actor?.system);
  if(level<8)throw new Error('Bônus de +10 PN exige Ninja nível 8+.');
  return actorCommand(actor,async()=>{
    const state=ninjaState(actor);
    state.extraPN=!state.extraPN;
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const max=(level>=14?level*2:level)+(state.extraPN?10:0);
    pnRow(resources,max);
    await actor.update({'flags.oprpg-native.ninja':state,'system.resources':resources});
    return {extraPN:state.extraPN,max};
  });
}

export async function toggleNinjaNindo(actor,nindoId,element='fire'){
  const level=ninjaLevel(actor?.system);
  if(level<5)throw new Error('Nindo exige Ninja nível 5+.');
  if(!NINDO_PATHS.some(n=>n.id===nindoId))throw new Error('Caminho de Nindo inválido.');
  return actorCommand(actor,async()=>{
    const state=ninjaState(actor);
    const list=[...(state.nindos??[])];
    const idx=list.indexOf(nindoId);
    if(idx>=0){
      list.splice(idx,1);
    }else{
      const cap=level>=14?2:1;
      while(list.length>=cap)list.shift();
      list.push(nindoId);
    }
    if(!list.includes('honrado'))state.honradoLevel=null;
    else if(nindoId==='honrado')state.honradoLevel=level;
    state.nindos=list;
    if(nindoId==='desastre'&&['fire','cold','lightning'].includes(element))state.element=element;
    await actor.update({'flags.oprpg-native.ninja':state});
    return {nindos:list};
  });
}

export async function rollNinjaAssassinate(actor,{shurikenElemental=false}={}){
  const level=ninjaLevel(actor?.system);
  if(level<3)throw new Error('Assassinar exige Ninja nível 3+.');
  return actorCommand(actor,async()=>{
    const roll=await new Roll(`${level}d4`).evaluate();
    let elRoll=null;
    const state=ninjaState(actor);
    if(shurikenElemental&&level>=5&&(state.nindos??[]).includes('desastre')){
      elRoll=await new Roll('3d4').evaluate();
    }
    await postNinjaCard(actor,'Assassinar',`Dano adicional de Assassinar: ${roll.total}${elRoll?` + ${elRoll.total} Elemental (${state.element||'fire'})`:''}.`,roll);
    return {total:roll.total,elemental:elRoll?.total??0};
  });
}

export async function rollNinjaElementalGust(actor){
  const level=ninjaLevel(actor?.system);
  if(level<5||!(ninjaState(actor).nindos??[]).includes('desastre'))throw new Error('Lufada Elemental exige Nindo Desastre da Natureza (nv. 5+).');
  return actorCommand(actor,async()=>{
    const roll=await new Roll(`2d6 + ${level}`).evaluate();
    const el=ninjaState(actor).element||'fire';
    await postNinjaCard(actor,'Nindo · Lufada Elemental',`Cone de até 12 m (Salv. Destreza metade): ${roll.total} de dano (${el}).`,roll);
    return {total:roll.total};
  });
}

export async function useNinjaHerbs(actor){
  const level=ninjaLevel(actor?.system);
  if(level<7)throw new Error('Ervas Medicinais exigem Ninja nível 7+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=reserve(resources,NINJA_RESOURCES.herbs,'Ervas Medicinais',1,'shortOrLong',1);
    const roll=await new Roll(`3d12 + ${level}`).evaluate();
    await healInside(actor,roll.total);
    await actor.update({'system.resources':resources});
    await postNinjaCard(actor,'Ervas Medicinais',`Recuperou ${roll.total} PV (${row.value}/${row.max} usos).`,roll);
    return {healed:roll.total,remaining:row.value};
  });
}

export async function useNinjaLuckStrike(actor,choice='crit'){
  const level=ninjaLevel(actor?.system);
  if(level<15)throw new Error('Golpe de Sorte exige Ninja nível 15+.');
  return actorCommand(actor,async()=>{
    const max=Math.max(1,Number(actor.system.attributes?.dexterity?.modifier)||1);
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=reserve(resources,NINJA_RESOURCES.luck,'Golpe de Sorte',max,'long',1);
    const labels={
      crit:'Ataque comum convertido em Acerto Crítico garantido',
      evade:'Evita completamente uma jogada de ataque inimiga',
      nat20:'Teste de Atributo ou Salvaguarda tratado como 20 natural'
    };
    await actor.update({'system.resources':resources});
    await postNinjaCard(actor,'Golpe de Sorte',`${labels[choice]??labels.crit} (${row.value}/${row.max} usos).`);
    return {remaining:row.value};
  });
}

export async function useNinjaNullification(actor){
  const level=ninjaLevel(actor?.system);
  if(level<19)throw new Error('Anulação Perfeita exige Ninja nível 19+.');
  return actorCommand(actor,async()=>{
    const resources=(actor.system.resources??[]).map(r=>({...r}));
    const row=pnRow(resources,ninjaPNMax(actor));
    if(row.value<4)throw new Error('Anulação Perfeita exige 4 PN.');
    row.value-=4;
    await actor.update({'system.resources':resources});
    await postNinjaCard(actor,'Dádiva · Anulação Perfeita',`Gasto de 4 PN: técnica inimiga a até 9 m anulada por completo (${row.value}/${row.max} PN).`);
    return {remainingPN:row.value};
  });
}
