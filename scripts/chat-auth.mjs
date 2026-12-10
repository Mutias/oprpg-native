const OP_FLAG='oprpg-native';
const TOKEN_TTL_MS=10*60*1000;
const SESSION_TTL_MS=30*60*1000;
const NONCE_TTL_MS=60*1000;
const FORGED_CARD_RE=/op-nautical-card|op-activity-chat|op-damage-only-chat/i;
const PRIVATE_SEAL_SECRET='oprpg::v14::sheet-auth::7d4a91f3c2e08b56';

const issuedSheetTokens=new Map();
const issuedSheetSessions=new Map();
const pendingCreateNonces=new Map();
const pendingUpdateNonces=new Map();
const authenticatedMessageIds=new Set();
let authenticatedMessageRefs=new WeakSet();
let hooksRegistered=false;

function pruneExpired(map,now=Date.now()){
  for(const [key,exp]of map.entries()){
    if(!Number.isFinite(exp)||exp<now)map.delete(key);
  }
}

function randomNonce(){
  const rid=globalThis.foundry?.utils?.randomID?.(24);
  if(rid)return String(rid);
  return Math.random().toString(36).slice(2)+Date.now().toString(36)+Math.random().toString(36).slice(2);
}

function mixHash(input){
  let h1=0x811c9dc5;
  let h2=0x9e3779b9;
  const text=String(input??'');
  for(let i=0;i<text.length;i++){
    const ch=text.charCodeAt(i);
    h1=Math.imul(h1^ch,0x01000193)>>>0;
    h2=Math.imul(h2^(ch+(i&0xff)),0x85ebca6b)>>>0;
  }
  return h1.toString(36).padStart(7,'0')+h2.toString(36).padStart(7,'0');
}

function sealTagV1(nonce){
  return mixHash(`${PRIVATE_SEAL_SECRET}:${String(nonce??'')}`);
}

function sealTagV2(nonce,authorId=''){
  return mixHash(`${PRIVATE_SEAL_SECRET}:v2:${String(nonce??'')}:${String(authorId??'')}`);
}

function makeSeal(nonce,authorId=''){
  const u=String(authorId??'');
  return {v:2,n:nonce,u,t:sealTagV2(nonce,u)};
}

function hasValidSeal(message){
  const seal=message?.flags?.[OP_FLAG]?._authSeal;
  if(!seal||typeof seal!=='object'||typeof seal.n!=='string'||seal.n.length<12)return false;
  if(seal.v===2){
    const u=String(seal.u??'');
    if(seal.t!==sealTagV2(seal.n,u))return false;
    const msgAuthorId=String(message?.author?.id??(typeof message?.author==='string'?message.author:''));
    if(u&&msgAuthorId&&u!==msgAuthorId)return false;
    return true;
  }
  return seal.t===sealTagV1(seal.n);
}

export function cleanUserColor(raw){
  const text=String(raw?.css??raw??'').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(text)?text:'';
}

export function buildChatRollMeta({actor=null,speaker=null,opFlags=null,user=globalThis.game?.user,existing=null}={}){
  const resolvedActor=actor??(speaker?.actor?globalThis.game?.actors?.get?.(speaker.actor):null)??null;
  const userName=String(user?.name??existing?.userName??'').trim();
  const userId=String(user?.id??existing?.userId??'').trim();
  const userColor=cleanUserColor(user?.color??existing?.userColor);
  return {
    actorId:String(resolvedActor?.id||existing?.actorId||speaker?.actor||''),
    actorUUID:String(resolvedActor?.uuid||opFlags?.actorUUID||existing?.actorUUID||''),
    actorName:String(resolvedActor?.name||opFlags?.rollCard?.actorName||opFlags?.card?.actorName||existing?.actorName||speaker?.alias||''),
    actorImg:String(resolvedActor?.img||opFlags?.rollCard?.actorImg||opFlags?.card?.actorImg||existing?.actorImg||''),
    userId,
    userName,
    userColor
  };
}

export function resolveMessageRollMeta(message,actorFallback=null){
  const opFlags=message?.flags?.[OP_FLAG]??{};
  const stored=opFlags.meta??{};
  const cardMeta=opFlags.rollCard??opFlags.card??{};
  const rawAuthor=message?.author;
  const authorId=String(rawAuthor?.id??(typeof rawAuthor==='string'?rawAuthor:''));
  const authorObj=(rawAuthor&&typeof rawAuthor==='object')?rawAuthor:(authorId?globalThis.game?.users?.get?.(authorId):null);
  const storedActorId=String(stored.actorId||cardMeta.actorId||message?.speaker?.actor||'');
  const actorObj=actorFallback??message?.speakerActor??(storedActorId?globalThis.game?.actors?.get?.(storedActorId):null)??null;
  return {
    actorId:String(stored.actorId||cardMeta.actorId||actorObj?.id||message?.speaker?.actor||''),
    actorUUID:String(stored.actorUUID||opFlags.actorUUID||actorObj?.uuid||''),
    actorName:String(stored.actorName||cardMeta.actorName||actorObj?.name||message?.speaker?.alias||''),
    actorImg:String(stored.actorImg||cardMeta.actorImg||actorObj?.img||''),
    userId:String(stored.userId||cardMeta.rollerId||authorId||''),
    userName:String(stored.userName||cardMeta.rollerName||authorObj?.name||'').trim(),
    userColor:cleanUserColor(stored.userColor||cardMeta.rollerColor||authorObj?.color)
  };
}

export function resetChatAuthRuntimeState(){
  issuedSheetTokens.clear();
  issuedSheetSessions.clear();
  pendingCreateNonces.clear();
  pendingUpdateNonces.clear();
  authenticatedMessageIds.clear();
  authenticatedMessageRefs=new WeakSet();
}

function esc(value){
  if(globalThis.foundry?.utils?.escapeHTML)return globalThis.foundry.utils.escapeHTML(String(value??''));
  return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}

function stripTagsToPlainText(html){
  return String(html??'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
}

function markAuthenticated(message){
  if(!message||typeof message!=='object')return message;
  authenticatedMessageRefs.add(message);
  if(message.id)authenticatedMessageIds.add(message.id);
  return message;
}

function attachSeal(data={},nonce='',options={}){
  const flags=data.flags&&typeof data.flags==='object'?{...data.flags}:{};
  const opFlags=flags[OP_FLAG]&&typeof flags[OP_FLAG]==='object'?{...flags[OP_FLAG]}:{};
  const rollerUser=options.user??globalThis.game?.user??null;
  const authorId=String(data.author?.id??(typeof data.author==='string'?data.author:'')??rollerUser?.id??'');
  const meta=options.preserveMeta&&opFlags.meta?.userId
    ?buildChatRollMeta({actor:options.actor,speaker:data.speaker,opFlags,user:{id:opFlags.meta.userId,name:opFlags.meta.userName,color:opFlags.meta.userColor},existing:opFlags.meta})
    :buildChatRollMeta({actor:options.actor,speaker:data.speaker,opFlags,user:rollerUser,existing:opFlags.meta});
  opFlags._authSeal=makeSeal(nonce,authorId);
  opFlags.meta=meta;
  if(opFlags.rollCard&&typeof opFlags.rollCard==='object'){
    opFlags.rollCard={
      ...opFlags.rollCard,
      actorId:opFlags.rollCard.actorId||meta.actorId,
      actorName:opFlags.rollCard.actorName||meta.actorName,
      actorImg:opFlags.rollCard.actorImg||meta.actorImg,
      rollerId:opFlags.rollCard.rollerId||meta.userId,
      rollerName:opFlags.rollCard.rollerName||meta.userName,
      rollerColor:opFlags.rollCard.rollerColor||meta.userColor
    };
  }
  if(opFlags.card&&typeof opFlags.card==='object'){
    opFlags.card={
      ...opFlags.card,
      actorId:opFlags.card.actorId||meta.actorId,
      actorName:opFlags.card.actorName||meta.actorName,
      actorImg:opFlags.card.actorImg||meta.actorImg,
      meta:opFlags.card.meta??meta
    };
  }
  flags[OP_FLAG]=opFlags;
  return {...data,flags};
}

function deleteNested(target,path){
  let cur=target;
  for(let i=0;i<path.length-1;i++){
    if(!cur||typeof cur!=='object')return;
    cur=cur[path[i]];
  }
  if(cur&&typeof cur==='object')delete cur[path[path.length-1]];
}

function sanitizeForgedCreate(doc,data){
  const hasRolls=Boolean(doc?.rolls?.length||data?.rolls?.length);
  const rawContent=data?.content??doc?.content??'';
  const hasForgedMarkup=FORGED_CARD_RE.test(String(rawContent));
  const opFlags=data?.flags?.[OP_FLAG]??doc?.flags?.[OP_FLAG];
  const hasForgedFlags=Boolean(opFlags&&(Object.hasOwn(opFlags,'rollCard')||Object.hasOwn(opFlags,'card')||Object.hasOwn(opFlags,'_authSeal')));
  if(!hasForgedMarkup&&!hasForgedFlags)return false;

  const update={};
  if(hasForgedFlags){
    update[`flags.${OP_FLAG}.-=rollCard`]=null;
    update[`flags.${OP_FLAG}.-=card`]=null;
    update[`flags.${OP_FLAG}.-=meta`]=null;
    update[`flags.${OP_FLAG}.-=_authSeal`]=null;
    deleteNested(data,['flags',OP_FLAG,'rollCard']);
    deleteNested(data,['flags',OP_FLAG,'card']);
    deleteNested(data,['flags',OP_FLAG,'meta']);
    deleteNested(data,['flags',OP_FLAG,'_authSeal']);
  }
  if(hasForgedMarkup){
    const cleanContent=hasRolls?'':(stripTagsToPlainText(rawContent)?`<p>${esc(stripTagsToPlainText(rawContent))}</p>`:'');
    update.content=cleanContent;
    if(data&&typeof data==='object')data.content=cleanContent;
  }
  if(typeof doc?.updateSource==='function'&&Object.keys(update).length){
    try{doc.updateSource(update);}catch{}
  }
  return true;
}

function sanitizeForgedUpdate(change){
  if(!change||typeof change!=='object')return;
  for(const key of ['rollCard','card','meta','_authSeal']){
    delete change[`flags.${OP_FLAG}.${key}`];
    deleteNested(change,['flags',OP_FLAG,key]);
  }
  if(typeof change.content==='string'&&FORGED_CARD_RE.test(change.content)){
    const text=stripTagsToPlainText(change.content);
    change.content=text?`<p>${esc(text)}</p>`:'';
  }
}

export function issueSheetRollToken(){
  pruneExpired(issuedSheetTokens);
  const token=Symbol('op-sheet-roll');
  issuedSheetTokens.set(token,Date.now()+TOKEN_TTL_MS);
  return token;
}

export function revokeSheetRollToken(token){
  if(typeof token==='symbol')issuedSheetTokens.delete(token);
}

export function consumeSheetRollToken(token){
  pruneExpired(issuedSheetTokens);
  if(typeof token!=='symbol')return false;
  const exp=issuedSheetTokens.get(token);
  issuedSheetTokens.delete(token);
  return Number.isFinite(exp)&&exp>=Date.now();
}

export function issueSheetDialogSession(){
  pruneExpired(issuedSheetSessions);
  const session=Symbol('op-sheet-session');
  issuedSheetSessions.set(session,Date.now()+SESSION_TTL_MS);
  return session;
}

export function revokeSheetDialogSession(session){
  if(typeof session==='symbol')issuedSheetSessions.delete(session);
}

export function hasValidSheetSession(session){
  pruneExpired(issuedSheetSessions);
  if(typeof session!=='symbol')return false;
  const exp=issuedSheetSessions.get(session);
  return Number.isFinite(exp)&&exp>=Date.now();
}

export function tokenFromSheetSession(session=null){
  return hasValidSheetSession(session)?issueSheetRollToken():null;
}

export function issueTokenForSessionOrToken(sheetSession=null,sheetToken=null){
  if(consumeSheetRollToken(sheetToken))return issueSheetRollToken();
  if(hasValidSheetSession(sheetSession))return issueSheetRollToken();
  return null;
}

export function transferSheetTokenToSession(sheetToken=null){
  if(!consumeSheetRollToken(sheetToken))return null;
  return issueSheetDialogSession();
}

export async function createAuthorizedChatMessage(data={},options={}){
  pruneExpired(pendingCreateNonces);
  const nonce=randomNonce();
  const payload=attachSeal(data,nonce,options);
  pendingCreateNonces.set(nonce,Date.now()+NONCE_TTL_MS);
  try{
    const created=await ChatMessage.create(payload,{...options,opInternalAuth:nonce});
    return markAuthenticated(created);
  }finally{
    pendingCreateNonces.delete(nonce);
  }
}

export async function sendAuthorizedRollMessage(roll,data={},options={}){
  if(!roll)throw new Error('Rolagem inválida.');
  if(!roll._evaluated&&typeof roll.evaluate==='function')await roll.evaluate();
  pruneExpired(pendingCreateNonces);
  const nonce=randomNonce();
  const payload=attachSeal(data,nonce,options);
  pendingCreateNonces.set(nonce,Date.now()+NONCE_TTL_MS);
  try{
    const usesCreateFalse=typeof ChatMessage?.create==='function'&&typeof globalThis.game?.messages!=='undefined'&&(typeof globalThis.foundry?.documents?.BaseChatMessage==='function'||typeof globalThis.foundry?.documents?.ChatMessage==='function');
    let created;
    if(usesCreateFalse){
      const msgData=await roll.toMessage(payload,{...options,create:false});
      const baseObj=typeof msgData?.toObject==='function'?msgData.toObject():(msgData??payload);
      const baseOp=baseObj.flags?.[OP_FLAG]??{};
      const payOp=payload.flags?.[OP_FLAG]??{};
      const mergedFlags={...(baseObj.flags??{}),...(payload.flags??{}),[OP_FLAG]:{...baseOp,...payOp}};
      const sealedData=attachSeal({...baseObj,flags:mergedFlags},nonce,{...options,preserveMeta:Boolean(payOp.meta?.userId)});
      created=await ChatMessage.create(sealedData,{...options,opInternalAuth:nonce});
    }else{
      created=await roll.toMessage(payload,{...options,opInternalAuth:nonce});
    }
    return markAuthenticated(created);
  }finally{
    pendingCreateNonces.delete(nonce);
  }
}

export async function updateAuthorizedChatMessage(message,data={},options={}){
  if(!message||!isAuthenticatedChatMessage(message))throw new Error('Mensagem de chat não autenticada para atualização.');
  pruneExpired(pendingUpdateNonces);
  const nonce=randomNonce();
  pendingUpdateNonces.set(nonce,Date.now()+NONCE_TTL_MS);
  let updateData=data;
  const nextOp=data?.flags?.[OP_FLAG];
  if(nextOp&&typeof nextOp==='object'){
    const existingOp=message.flags?.[OP_FLAG]??{};
    const mergedOp={
      ...nextOp,
      ...(!nextOp._authSeal&&existingOp._authSeal?{_authSeal:existingOp._authSeal}:{}),
      ...(!nextOp.meta&&existingOp.meta?{meta:existingOp.meta}:{})
    };
    updateData={...data,flags:{...data.flags,[OP_FLAG]:mergedOp}};
  }
  try{
    const updated=await message.update(updateData,{...options,opInternalAuth:nonce});
    return markAuthenticated(updated??message);
  }finally{
    pendingUpdateNonces.delete(nonce);
  }
}

export function isAuthenticatedChatMessage(message){
  if(!message||typeof message!=='object')return false;
  if(hasValidSeal(message))return true;
  if(authenticatedMessageRefs.has(message))return true;
  if(message.id&&authenticatedMessageIds.has(message.id))return true;
  return false;
}

export function hydrateAuthenticatedChatLog(){
  const messages=globalThis.game?.messages?.contents??globalThis.game?.messages??[];
  for(const message of messages){
    if(message?.id&&hasValidSeal(message)){
      authenticatedMessageIds.add(message.id);
      authenticatedMessageRefs.add(message);
    }
  }
}

export async function stripForgedChatDOM(message,contentBox,host){
  host?.classList?.remove?.('op-has-nautical-card');
  if(!contentBox)return false;
  const hasCustom=typeof contentBox.querySelector==='function'?Boolean(contentBox.querySelector('.op-nautical-card,.op-activity-chat,.op-damage-only-chat')):FORGED_CARD_RE.test(String(contentBox.innerHTML??''));
  if(!hasCustom)return false;
  if(message?.isRoll&&message?.rolls?.length){
    try{
      const rendered=await Promise.all(message.rolls.map(roll=>typeof roll?.render==='function'?roll.render():Promise.resolve(`<div class="dice-roll"><div class="dice-result"><h4 class="dice-total">${esc(roll?.total??'')}</h4></div></div>`)));
      contentBox.innerHTML=rendered.join('');
    }catch{
      contentBox.innerHTML=`<div class="dice-roll"><div class="dice-result"><h4 class="dice-total">${esc(message.rolls?.[0]?.total??'')}</h4></div></div>`;
    }
    return true;
  }
  const plain=stripTagsToPlainText(contentBox.textContent??contentBox.innerHTML??'');
  contentBox.innerHTML=plain?`<p>${esc(plain)}</p>`:'';
  return true;
}

export function registerChatAuthHooks(){
  if(hooksRegistered||!globalThis.Hooks?.on)return;
  hooksRegistered=true;

  const registerExisting=()=>hydrateAuthenticatedChatLog();
  if(globalThis.game?.ready)registerExisting();
  else if(globalThis.Hooks?.once)Hooks.once('ready',registerExisting);

  Hooks.on('preCreateChatMessage',(doc,data,options)=>{
    pruneExpired(pendingCreateNonces);
    const nonce=options?.opInternalAuth;
    const opFlags=data?.flags?.[OP_FLAG]??doc?.flags?.[OP_FLAG];
    const seal=opFlags?._authSeal;
    if(typeof nonce==='string'&&pendingCreateNonces.has(nonce)&&seal?.n===nonce&&hasValidSeal({flags:{[OP_FLAG]:{_authSeal:seal}},author:data?.author??doc?.author})){
      pendingCreateNonces.delete(nonce);
      if(options&&typeof options==='object')options._opVerifiedCreate=true;
      if(typeof doc?.updateSource==='function'&&opFlags){
        try{doc.updateSource({[`flags.${OP_FLAG}`]:opFlags});}catch{}
      }
      return;
    }
    sanitizeForgedCreate(doc,data);
  });

  Hooks.on('createChatMessage',(message,options)=>{
    if(options?._opVerifiedCreate||hasValidSeal(message)){
      markAuthenticated(message);
    }
  });

  Hooks.on('preUpdateChatMessage',(_doc,change,options)=>{
    pruneExpired(pendingUpdateNonces);
    const nonce=options?.opInternalAuth;
    if(typeof nonce==='string'&&pendingUpdateNonces.has(nonce)){
      pendingUpdateNonces.delete(nonce);
      return;
    }
    sanitizeForgedUpdate(change);
  });
}
