import {navigationDialog,nativePrompt} from './dialog-ui.mjs';
import {
  OKAMA_RESOURCES,
  GOLPES_SENSIVEIS,
  OKAMA_POINT_OPTIONS,
  okamaLevel
} from './okama-rules.mjs';
import {
  useOkamaProtectFriend,
  useOkamaResilience,
  useOkamaGambaray,
  useOkamaFriendshipPower,
  useOkamaSurto,
  useOkamaStalker,
  useOkamaDestroyerHit,
  createOrRepairMakeupArmor,
  gainOkamaPoint,
  spendOkamaPoint
} from './okama-services.mjs';

export function okamaSheetContext(actor){
  const level=okamaLevel(actor?.system);
  if(!level)return null;
  const res=id=>(actor.system.resources??[]).find(r=>r.id===id);
  const extras=[];
  if(level>=5){
    const s=res(OKAMA_RESOURCES.surto),max=level>=15?3:level>=10?2:1;
    extras.push(`Surto ${s?.value??max}/${max}`);
  }
  if(level>=15){
    const m=res(OKAMA_RESOURCES.makeup);
    if(m)extras.push(`Makeup ${m.value}/${m.max}`);
  }
  if(level>=19){
    const p=res(OKAMA_RESOURCES.points);
    extras.push(`Pontos Okama ${p?.value??0}/10`);
  }
  return {
    level,
    statusLabel:level>=10?'Okama Dash 15 m (ignora difícil)':'Okama Dash 12 m · Brutalidade Graciosa',
    extras:extras.join(' · ')
  };
}

export async function okamaDialog(actor){
  const level=okamaLevel(actor?.system);
  if(!level)throw new Error('Okama Kenpo não encontrado nesta ficha.');
  const res=(id,fallback)=>{const r=(actor.system.resources??[]).find(e=>e.id===id);return `${r?.value??fallback}/${r?.max??fallback}`;};

  const entries=[
    {id:'protect',name:'Protegendo um Amigo (reação + redução + 2/4 PP)'}
  ];
  if(level>=2)entries.push({id:'resilience',name:`Resistência Okama (rolar ${level>=10?'1d12':'1d6'} PV)`});
  if(level>=3){
    entries.push({id:'gambaray-heal',name:'Okama Way · Gambaray (curar 3d12 PV)'});
    entries.push({id:'gambaray-ex',name:'Okama Way · Gambaray (ignorar Exaustão)'});
    entries.push({id:'friendship',name:'Okama Way · Poder da Amizade (+10 PVT/aliado)'});
  }
  if(level>=5)entries.push({id:'surto',name:`Surto Okama · Ação/Poderosa extra (${res(OKAMA_RESOURCES.surto,level>=15?3:level>=10?2:1)})`});
  if(level>=6)entries.push({id:'stalker',name:`Stalker · Postura defensiva (${res(OKAMA_RESOURCES.stalker,3)})`});
  if(level>=10)entries.push({id:'destroyer',name:'Acerto Destruidor (1–5 PP → 1d8–5d8 / condição)'});
  if(level>=15)entries.push({id:'makeup',name:`Makeup Armor · Criar/Reparar (${res(OKAMA_RESOURCES.makeup,80)} PV)`});
  if(level>=19){
    entries.push({id:'okama-gain',name:`Friends For Life · +1 Ponto de Okama (${res(OKAMA_RESOURCES.points,0)})`});
    entries.push({id:'okama-spend',name:'Friends For Life · Gastar Ponto de Okama / 10 PV'});
  }

  const pick=await navigationDialog(`Okama Kenpo · Nível ${level}`,entries);
  if(!pick)return null;

  if(pick==='protect'){
    const mode=await navigationDialog('Protegendo um Amigo',[{id:'normal',name:'Ataque normal de humanoide (+2 PP)'},{id:'blocked',name:'Reduziu todo o dano de humanoide (+4 PP + contra-ataque)'},{id:'other',name:'Não humanoide (0 PP)'}]);
    if(mode)return useOkamaProtectFriend(actor,{humanoid:mode!=='other',blockedAll:mode==='blocked'});
  }
  if(pick==='resilience')return useOkamaResilience(actor);
  if(pick==='gambaray-heal')return useOkamaGambaray(actor,{mode:'heal'});
  if(pick==='gambaray-ex')return useOkamaGambaray(actor,{mode:'exhaustion'});
  if(pick==='friendship'){
    const n=await nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Poder da Amizade'},content:'<label>Aliados amigáveis na iniciativa<input name="n" type="number" min="1" max="6" value="3"></label>',ok:{label:'Aplicar PVT',callback:(_e,_b,app)=>Number(app.element.querySelector('[name="n"]').value)}});
    if(n)return useOkamaFriendshipPower(actor,n);
  }
  if(pick==='surto')return useOkamaSurto(actor);
  if(pick==='stalker')return useOkamaStalker(actor);
  if(pick==='destroyer'){
    const data=await nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Acerto Destruidor'},content:`<label>PP gastos (1 a 5)<input name="pp" type="number" min="1" max="5" value="2"></label><label>Condição (opcional)<select name="cond"><option value="">Nenhuma (dano total)</option>${GOLPES_SENSIVEIS.map(c=>`<option value="${c.id}">${c.name} (−${c.reduction}d8)</option>`).join('')}</select></label>`,ok:{label:'Aplicar',callback:(_e,_b,app)=>({ppSpend:Number(app.element.querySelector('[name="pp"]').value),conditionId:app.element.querySelector('[name="cond"]').value||null})}});
    if(data)return useOkamaDestroyerHit(actor,data);
  }
  if(pick==='makeup')return createOrRepairMakeupArmor(actor);
  if(pick==='okama-gain')return gainOkamaPoint(actor,1);
  if(pick==='okama-spend'){
    const opt=await navigationDialog('Gastar Friends For Life',OKAMA_POINT_OPTIONS.map(o=>({id:o.id,name:o.name})));
    if(opt)return spendOkamaPoint(actor,opt,{payHP:false});
  }
  return null;
}
