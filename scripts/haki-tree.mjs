import {ambitionSources,ambitionSourceRows} from './ambition-sources.mjs';
import {openHakiControls} from './haki-panel.mjs';
import {masteryGrantsPA,masteryOfTrait,masteryRestrictedAvailable,masteryState,masteryTrait,masteryTraitLabel} from './mastery-rules.mjs';
import {swordsmanAura,swordsmanState} from './swordsman-rules.mjs';
import {bookDescription} from './book-descriptions.mjs';
import {hakiAuraLayout} from './haki-layout.mjs';
import {HAKI_CATALOG,officialHakiTalent} from './haki-catalog.mjs';
import {hakiStage} from './engine.mjs';
import {learnHakiTalent,awardAmbition,awardAdditionalAmbition,additionalAmbition,hakiRemovalQuote,unlearnHakiTalent,hakiPurchaseQuote,hakiTalentConfig,affinityAmbitionAvailable,awakeningGrant,synchronizeAwakeningAmbition} from './haki.mjs';
import {nativePrompt,searchText} from './dialog-ui.mjs';
import {contentArtwork} from './content-art.mjs';
const focusNames={armament:'Haki do Armamento',observation:'Haki da Observação',king:'Haki do Rei'};
const layoutKeys={armament:'armamento',observation:'observacao',king:'rei'};
const focusShortNames={armament:'Armamento',observation:'Observação',king:'Rei'};
function exclusivePoolsForFocus(actor,focus){
 const haki=actor.system.haki,pools=[];
 const affinity=affinityAmbitionAvailable(actor,focus);
 if(affinity>0)pools.push({id:'affinity',name:'Aptidão de Haki',kind:'Aptidão',available:affinity});
 if(focus==='observation'&&haki.awakened&&actor.system.identity?.species?.celestialObservation){
  const available=Math.max(0,15-(haki.celestialObservationSpent??0));
  if(available>0)pools.push({id:'celestial',name:'Herança Cultural · Celestial',kind:'Raça',available});
 }
 for(const [id,pool] of Object.entries(masteryState(actor).ambition??{})){
  const trait=masteryTrait(actor,id);
  if(pool.focus!==focus||!masteryGrantsPA(trait))continue;
  const available=Math.max(0,(pool.granted??0)-(pool.spent??0));
  if(available>0){
   pools.push({id:`mastery-${id}`,name:masteryTraitLabel(id,trait.name),masteryName:masteryOfTrait(id)?.name??'',kind:'Maestria',available});
  }
 }
 if(focus==='king'&&haki.awakened&&haki.kingAllowed&&swordsmanAura(actor,'leao')){
  const available=Math.max(0,20-(swordsmanState(actor).lionSpent??0));
  if(available>0)pools.push({id:'lion',name:'Aura do Rei · Leão',kind:'Habilidade',available});
 }
 return {pools,total:pools.reduce((sum,row)=>sum+row.available,0)};
}
function freeMasteryPoolsForActor(actor){
 const corpo=masteryTrait(actor,'corpo-espirituoso');
 if(!masteryGrantsPA(corpo))return [];
 const granted=Math.max(ambitionSources(actor)['corpo-espirituoso']?.granted??0,masteryState(actor).progress?.['corpo-espirituoso']?.credited??0);
 const available=Math.min(granted,additionalAmbition(actor.system.haki));
 if(available<=0)return [];
 return [{id:'mastery-corpo-espirituoso',name:masteryTraitLabel('corpo-espirituoso',corpo.name),masteryName:'Imaculado',kind:'Maestria · Livre',granted,available}];
}
function stageProgressCopy(spent){
 if(spent===0)return 'Distribua 1 PA para alcançar Inexperiente';
 if(spent<=20)return `Faltam ${21-spent} PA para Treinado`;
 if(spent<=70)return `Faltam ${71-spent} PA para Perito`;
 return 'Estágio máximo alcançado';
}
export function resolveHakiNodeDescription(item,definition){
 const book=bookDescription(definition)?.description??definition.system?.description??'';
 const custom=String(item?.system?.description??'').trim();
 const plain=custom.replace(/<[^>]+>/g,'').trim();
 const officialGenerated=/Consultar os efeitos|op-rule-summary|op-rule-full|HAKI DA OBSERVAÇÃO|HAKI DO REI|CAPÍTULO \d+/i.test(custom);
 return custom&&plain&&!officialGenerated?custom:(book||custom);
}
export function hakiTreeContext(actor,focus='armament',selectedId=null,treeId='haki-'+actor.id){
 if(!Object.hasOwn(focusNames,focus))throw new Error('Tipo de Haki desconhecido.');
 const haki=actor.system.haki,layout=hakiAuraLayout(layoutKeys[focus]),owned=[...actor.items];
 const definitions=HAKI_CATALOG.filter(entry=>entry.system.hakiTalent.focus===focus);
 const officialCount=definitions.length;
 const columns=Math.max(1,Math.floor(layout.width/160));
 const learned=new Set(haki.learned);
 const byIdentifier=new Map();
 for(const talent of owned){
  if(talent.type!=='hakiTalent')continue;
  const id=talent.system.identifier;
  const previous=byIdentifier.get(id);
  if(!previous||(!learned.has(previous.uuid)&&learned.has(talent.uuid)))byIdentifier.set(id,talent);
  if(!officialHakiTalent(id)&&talent.system.hakiTalent.focus===focus)definitions.push(talent);
 }
 const nodes=definitions.map((definition,index)=>{
  const id=definition.system.identifier;
  const item=id?byIdentifier.get(id):definition;
  const config=hakiTalentConfig(item??definition);
  const rank=item&&learned.has(item.uuid)?Math.max(1,config.rank):0;
  const pos=layout.pos[definition.system.identifier]??{x:80+((index-officialCount)%columns)*160,y:layout.height+60+Math.floor((index-officialCount)/columns)*110};
  const candidate=item??{...definition,uuid:`catalog:${definition.id}`};
  let quote=null,reason='';try{quote=hakiPurchaseQuote(actor,candidate);}catch(error){reason=error.message;}
  let removal=null,removeReason='';if(item&&rank>0&&actor.isOwner)try{removal=hakiRemovalQuote(item);}catch(error){removeReason=error.message;}
  const state=rank>=config.maxRank?'complete':quote?'available':'blocked';
  const required=currentStage(config.minimumStage,rank);
  const prerequisites=(config.requirements??[]).map(key=>{
   const official=officialHakiTalent(key);
   if(official)reason=reason.replaceAll(key,official.name);
   return {id:key,name:official?.name??owned.find(d=>d.system.identifier===key)?.name??key};
  });
  return {canRemove:Boolean(removal),removeReason,refund:removal?.cost,description:resolveHakiNodeDescription(item,definition),img:contentArtwork(item??definition),state,stateLabel:state==='complete'?'Completo':rank>0?'Aprendido':quote?'Disponível':'Bloqueado',accessible:rank>0||Boolean(quote),complete:state==='complete',selected:(definition.system.identifier||definition.uuid)===selectedId,canBuy:Boolean(quote),reason,requiredStage:quote?.requiredStage??required,nextRemaining:quote?.remaining,restrictedSpend:quote?.restrictedSpend??0,nextForm:rank>=config.maxRank?'Completo':['Base','Dominada','Avançada'][rank],prerequisiteNames:prerequisites.map(row=>row.name),prerequisites,search:searchText(item?.name??definition.name),id:definition.system.identifier||definition.uuid,name:item?.name??definition.name,x:pos.x-62,y:pos.y-43,cost:config.cost,rank,maxRank:config.maxRank,learned:rank>0,requirements:config.requirements,source:item?.system.source??definition.system.source,stars:Array.from({length:config.maxRank},(_,n)=>({filled:n<rank}))};
  });
  const links=nodes.flatMap(node=>(node.requirements??[]).flatMap(id=>{const parent=nodes.find(n=>n.id===id);if(!parent)return [];return [{path:`M ${parent.x+62} ${parent.y+86} C ${parent.x+62} ${(parent.y+86+node.y)/2}, ${node.x+62} ${(parent.y+86+node.y)/2}, ${node.x+62} ${node.y}`,learned:parent.learned&&node.learned,related:parent.selected||node.selected}];}));
  const spent=haki.armament+haki.observation+haki.king,affinityFocus=actor.getFlag?.('oprpg-native','hakiState')?.awakeningAffinityFocus??haki.affinity;
  const activeExclusive=exclusivePoolsForFocus(actor,focus);
  const freeMasteryPools=freeMasteryPoolsForActor(actor);
  const freeMasteryTotal=freeMasteryPools.reduce((sum,row)=>sum+row.available,0);
  const stage=hakiStage(spent);
  const additional=additionalAmbition(haki);
  const remaining=haki.unspent+additional;
  const effectiveRemaining=remaining+activeExclusive.total;
  return {treeId,restrictedAffinity:affinityAmbitionAvailable(actor,focus),awakeningAffinityLabel:focusNames[affinityFocus]??'Armamento',restrictedMastery:masteryRestrictedAvailable(actor,focus),restrictedKing:focus==='king'&&haki.awakened&&haki.kingAllowed&&swordsmanAura(actor,'leao')?Math.max(0,20-(swordsmanState(actor).lionSpent??0)):0,canManage:game.user.isGM&&actor.isOwner,page:{armament:235,observation:237,king:241}[focus],focusLabel:focusNames[focus],focusShortLabel:focusShortNames[focus],exclusivePools:activeExclusive.pools,exclusiveTotal:activeExclusive.total,freeMasteryPools,freeMasteryTotal,restrictedObservation:focus==='observation'?(haki.celestialObservationAvailable??0):0,selectedNode:nodes.find(n=>n.id===selectedId),actor,focus,focuses:Object.entries(focusNames).map(([id,label])=>({id,label,active:id===focus,spent:haki[id],exclusiveAvailable:id===focus?activeExclusive.total:exclusivePoolsForFocus(actor,id).total})),stage,stageProgressLabel:stageProgressCopy(spent),spent,remaining,effectiveRemaining,additionalRemaining:additional,additionalGranted:haki.additionalGranted??0,total:spent+effectiveRemaining,stages:[{label:'Inexperiente',range:'1–20 PA',min:1},{label:'Treinado',range:'21–70 PA',min:21},{label:'Perito',range:'71+ PA',min:71}].map(entry=>({...entry,active:entry.label===stage,reached:spent>=entry.min})),awakened:haki.awakened,kingLocked:focus==='king'&&!haki.kingAllowed,canBuy:actor.isOwner,nodes,links,width:layout.width,height:Math.max(layout.height,...nodes.map(n=>n.y+90)),branches:layout.branches};
}
function currentStage(minimum,rank){const stages=['Latente','Inexperiente','Treinado','Perito'];return rank===0?minimum:stages[Math.max(stages.indexOf(minimum),rank===1?2:3)];}

export async function manageHaki(actor){
   if(!game.user.isGM||!actor.isOwner)throw new Error('Somente o Narrador pode autorizar o despertar e conceder PA.');
   const haki=actor.system.haki;
   const result=await nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Despertar e Pontos de Ambição'},position:{width:460},content:`<fieldset class="op-choice"><legend>Autorizações do Narrador</legend><label class="op-checkbox"><input name="awakened" type="checkbox" ${haki.awakened?'checked':''}> Haki desperto</label><label class="op-checkbox"><input name="king" type="checkbox" ${haki.kingAllowed?'checked':''}> Autorizar Haki do Rei</label><label>Conceder PA comuns<input name="amount" type="number" min="0" step="1" value="0"></label><p class="op-hint">Após o despertar, o saldo de PA não distribuídos está limitado a 20. PA já distribuídos e talentos aprendidos são preservados.</p></fieldset>`,validate:r=>{if(!Number.isInteger(r.amount)||r.amount<0)throw new Error('Informe PA inteiros e não negativos.');},ok:{label:'Aplicar',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return {awakened:f.awakened.checked,king:f.king.checked,amount:Number(f.amount.value)};}}});
   if(!result)return;
   if(!haki.awakened&&result.awakened){
    const level=actor.system.progression?.level??1,{baseDelta,affinityGranted}=awakeningGrant(actor),basePA=Math.min(baseDelta,Math.max(0,20-haki.unspent)),affinityLabel=focusNames[actor.getFlag?.('oprpg-native','hakiState')?.awakeningAffinityFocus??haki.affinity]??'Armamento';
    const confirmed=await foundry.applications.api.DialogV2.confirm({classes:['oprpg-native','op-dialog'],position:{width:480},window:{title:'Confirmar aptidão e despertar de Haki'},content:`<p>Antes de efetivar o despertar, confirme: <strong>a aptidão de Haki (${affinityLabel}) está correta?</strong></p><p>Ao confirmar o despertar no <strong>nível ${level}</strong> (${level<8?'Despertar Prematuro':'Despertar pelo Nível'}), o personagem receberá <strong>+${basePA} PA</strong> comuns e <strong>+${affinityGranted} PA</strong> exclusivos para <strong>${affinityLabel}</strong>.</p><p class="op-hint">Se a aptidão estiver incorreta, cancele e altere na aba Criação antes de despertar.</p>`,yes:{label:'Confirmar despertar'},no:{label:'Cancelar'}});
    if(!confirmed)return;
   }
   const {actorCommand}=await import('./services.mjs');
   await actorCommand(actor,()=>actor.update({'system.haki.awakened':result.awakened,'system.haki.kingAllowed':result.king,'system.haki.unspent':result.awakened?Math.min(20,actor.system.haki.unspent):actor.system.haki.unspent}));
   if(result.awakened)await synchronizeAwakeningAmbition(actor);
   if(result.amount){const award=await awardAmbition(actor,result.amount);ui.notifications.info(`${award.awarded} PA concedidos; ${award.lost} excedentes ao limite.`);}
}
export async function additionalHakiDialog(actor){
 if(!actor?.isOwner)throw new Error('Abra uma ficha sob seu controle.');
 const haki=actor.system.haki,canAward=game.user.isGM,rows=ambitionSourceRows(actor),esc=v=>foundry.utils.escapeHTML(String(v??''));
 const result=await nativePrompt({classes:['oprpg-native','op-dialog','op-pa-sources'],window:{title:'PA adicional'},position:{width:620},content:`<section class="op-pa-origin-list" aria-label="PA adicionais por origem">${rows.map(row=>`<article><header><strong>${esc(row.name)}</strong><b>${row.granted} PA</b></header><p>${esc(row.restriction)}${row.spent!==undefined?` · ${row.spent} distribuídos · ${row.inactive?0:Math.max(0,row.granted-row.spent)} disponíveis`:''}${row.inactive?' · benefício desativado':''}</p>${row.note?`<p>${esc(row.note)}</p>`:''}${row.historical?`<p class="op-hint">${row.legacy} PA registrados antes desta versão; preservados no saldo anterior, sem crédito duplicado.</p>`:''}</article>`).join('')||'<p>Nenhum PA adicional registrado.</p>'}</section><dl class="op-rule-facts"><div><dt>Adicionais livres disponíveis</dt><dd>${additionalAmbition(haki)} PA</dd></div><div><dt>Distribuídos da reserva livre</dt><dd>${haki.additionalSpent??0} PA</dd></div><div><dt>PA comuns disponíveis</dt><dd>${haki.unspent} PA</dd></div></dl><p class="op-hint">PA adicionais não contam para o limite de 20 PA ociosos. As fontes exclusivas mantêm a restrição indicada acima. Ganhos automáticos acompanham a progressão sem se repetir.</p>${canAward?'<fieldset><legend>Registrar ganho manual</legend><label>Origem<input name="origin" maxlength="120" placeholder="Ex.: recompensa do mestre"></label><label>PA ganhos<input name="amount" type="number" min="1" step="1" required></label><label>Observação<textarea name="note" rows="2" maxlength="1000" placeholder="Ex.: conclusão do arco de Skypiea"></textarea></label></fieldset>':''}`,ok:{label:canAward?'Adicionar PA':'Fechar',callback:(_e,_b,app)=>{if(!canAward)return null;const f=app.element.querySelector('form').elements;return {amount:Number(f.amount.value),origin:f.origin.value,note:f.note.value};}},validate:value=>{if(canAward&&(!Number.isSafeInteger(value.amount)||value.amount<1))throw new Error('Informe uma quantidade inteira positiva.');}});
 if(result)await awardAdditionalAmbition(actor,result.amount,result);
}
export async function inspectHakiNode(actor,id){
   const definition=officialHakiTalent(id)??[...actor.items].find(i=>i.type==='hakiTalent'&&(i.system.identifier===id||i.uuid===id));if(!definition)return;
   const matches=i=>i.type==='hakiTalent'&&(i.system.identifier===id||i.uuid===id);
   let item=[...actor.items].find(i=>matches(i)&&actor.system.haki.learned.includes(i.uuid))??[...actor.items].find(matches);
   const c=hakiTalentConfig(item??definition),esc=value=>foundry.utils.escapeHTML(String(value??''));
   const rank=item&&actor.system.haki.learned.includes(item.uuid)?Math.max(1,c.rank):0;
   const quote=hakiPurchaseQuote(actor,item??{...definition,uuid:`catalog:${definition.id}`});
   const requirements=c.requirements.map(key=>officialHakiTalent(key)?.name??key);
   const buy=await nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:definition.name},position:{width:480},content:`<fieldset class="op-choice"><legend>${esc(definition.name)}</legend><p>Formas aprendidas: ${rank}/${c.maxRank} · Próxima forma: ${c.cost} PA</p><p>Próxima forma exige ${esc(quote.requiredStage)}. Saldo após aquisição: ${quote.remaining} PA.</p><p>Pré-requisitos: ${esc(requirements.join(', ')||'Nenhum')}.</p><p class="op-hint">${esc(definition.system.source)}</p><p>Os efeitos e escolhas situacionais seguem a regra do talento. A aquisição confere despertar, autorização do Rei, estágio, formas e saldo de PA.</p></fieldset>`,ok:{label:rank>=c.maxRank?'Fechar':actor.isOwner?'Aprender próxima forma':'Fechar',callback:()=>actor.isOwner&&rank<c.maxRank}});
   if(!buy)return;
   let created=false;
   if(!item){const data=structuredClone(definition);delete data.id;[item]=await actor.createEmbeddedDocuments('Item',[data]);created=true;}
   try{await learnHakiTalent(item);}catch(error){if(created)await actor.deleteEmbeddedDocuments('Item',[item.id]);throw error;}
}
function fitHakiTree(sheet){
 const root=sheet.element.querySelector('[data-haki-tree]');if(!root)return;
 const view=root.querySelector('.op-haki-viewport'),canvas=root.querySelector('.op-haki-canvas');
 if(view.clientWidth<1||view.clientHeight<1)return;
 sheet.hakiZoom=Math.min(1.5,Math.max(.1,Math.min((view.clientWidth-20)/parseFloat(canvas.style.width),(view.clientHeight-20)/parseFloat(canvas.style.height))));
 if(!sheet.hakiOverview)sheet.hakiZoom=Math.max(.9,sheet.hakiZoom);
 applyHakiZoom(sheet);view.scrollTo(0,0);
}
function applyHakiZoom(sheet){
 const root=sheet.element.querySelector('[data-haki-tree]');if(!root)return;
 root.querySelector('.op-haki-canvas').style.zoom=sheet.hakiZoom??1;
 root.querySelector('[data-haki-zoom-label]').textContent=Math.round((sheet.hakiZoom??1)*100)+'%';
}
const guarded=handler=>async function(...args){try{return await handler.apply(this,args);}catch(error){ui.notifications.error(error.message);}};
export const HAKI_TREE_ACTIONS={hakiAdditional:guarded(async function(){await additionalHakiDialog(this.actor);return this.render({force:true});}),openHakiControls:function(){return openHakiControls(this.actor);},
 hakiFocus:guarded(function(_event,target){
  if(!Object.hasOwn(focusNames,target.dataset.focus))throw new Error('Tipo de Haki desconhecido.');
  this.hakiFocus=target.dataset.focus;this.hakiAutoFit=true;this.hakiOverview=false;this.hakiSelected=null;this.hakiQuery='';return this.render({force:true});
 }),
 hakiNode:guarded(function(_event,target){this.hakiSelected=target.dataset.node;return this.render({force:true});}),
 hakiClose:guarded(async function(){const id=this.hakiSelected;this.hakiSelected=null;await this.render({force:true});this.element.querySelectorAll('.op-haki-node').forEach(node=>{if(node.dataset.node===id)node.focus({preventScroll:true});});}),
 hakiBuy:guarded(async function(){
  if(this._hakiBuying)return;this._hakiBuying=true;
  try{await inspectHakiNode(this.actor,this.hakiSelected);return await this.render({force:true});}finally{this._hakiBuying=false;}
 }),
 hakiRemove:guarded(async function(){if(this._hakiRemoving)return;this._hakiRemoving=true;try{const item=this.actor.items.find(i=>i.type==='hakiTalent'&&(i.system.identifier===this.hakiSelected||i.uuid===this.hakiSelected));if(!item)throw new Error('Talento removido.');await unlearnHakiTalent(item);return await this.render({force:true});}finally{this._hakiRemoving=false;}}),
 hakiManage:guarded(async function(){await manageHaki(this.actor);return this.render({force:true});}),
 hakiZoom:guarded(function(_event,target){this.hakiAutoFit=false;this.hakiZoom=Math.min(1.5,Math.max(.1,(this.hakiZoom??1)+Number(target.dataset.step)));applyHakiZoom(this);}),
 hakiInspect:guarded(function(){const panel=this.element.querySelector('.op-haki-inspector');panel?.scrollIntoView({block:'nearest'});panel?.focus({preventScroll:true});}),
 hakiFit:guarded(function(){this.hakiAutoFit=true;this.hakiOverview=true;fitHakiTree(this);})
};
export function bindHakiTree(sheet){
 sheet._hakiResizeObserver?.disconnect();
 const root=sheet.element.querySelector('[data-haki-tree]');if(!root)return;
 if(sheet.hakiAutoFit!==false)fitHakiTree(sheet);else applyHakiZoom(sheet);
 sheet._hakiResizeObserver=new ResizeObserver(()=>{if(sheet.hakiAutoFit!==false&&root.isConnected)fitHakiTree(sheet);});
 sheet._hakiResizeObserver.observe(root.querySelector('.op-haki-viewport'));
 const search=root.querySelector('[data-haki-search]');search.disabled=false;search.value=sheet.hakiQuery??'';
 const filter=()=>{
  sheet.hakiQuery=search.value;
  const words=searchText(sheet.hakiQuery).split(/\s+/).filter(Boolean);
  let visible=0;
  for(const node of root.querySelectorAll('.op-haki-node')){
   const matches=words.every(word=>node.dataset.search.includes(word));
   node.classList.toggle('muted',!matches);node.dataset.filtered=String(!matches);
   if(matches)visible++;
  }
  root.querySelector('[data-haki-search-status]').textContent=`${visible} ${visible===1?'talento':'talentos'}`;
  root.querySelector('[data-haki-empty]').hidden=visible>0;
 };
 search.addEventListener('input',filter);filter();
 root.addEventListener('keydown',event=>{if(event.key==='Escape'&&sheet.hakiSelected){event.preventDefault();event.stopPropagation();void HAKI_TREE_ACTIONS.hakiClose.call(sheet);}});
   for(const node of root.querySelectorAll('.op-haki-node'))node.addEventListener('keydown',event=>{const vectors={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},v=vectors[event.key];if(!v)return;event.preventDefault();const x=parseFloat(node.style.left),y=parseFloat(node.style.top);const candidates=[...root.querySelectorAll('.op-haki-node')].filter(n=>n!==node&&n.dataset.filtered!=='true').map(n=>({n,dx:parseFloat(n.style.left)-x,dy:parseFloat(n.style.top)-y})).filter(n=>n.dx*v[0]+n.dy*v[1]>0).sort((a,b)=>(Math.hypot(a.dx,a.dy)+Math.abs(a.dx*v[1]-a.dy*v[0])*2)-(Math.hypot(b.dx,b.dy)+Math.abs(b.dx*v[1]-b.dy*v[0])*2));candidates[0]?.n.focus();});
  const viewport=root.querySelector('.op-haki-viewport');let drag=null;viewport.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary||drag||e.target.closest('button'))return;drag={pointerId:e.pointerId,x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};viewport.setPointerCapture(e.pointerId);});viewport.addEventListener('pointermove',e=>{if(drag?.pointerId===e.pointerId){viewport.scrollLeft=drag.left-e.clientX+drag.x;viewport.scrollTop=drag.top-e.clientY+drag.y;}});for(const type of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(type,event=>{if(drag?.pointerId===event.pointerId)drag=null;});
}
const screens=new Map();
let Tree;
export function openHakiTree(actor,focus){
 if(focus!==undefined&&!Object.hasOwn(focusNames,focus))throw new Error('Tipo de Haki desconhecido.');
 if(!Tree){const {ApplicationV2,HandlebarsApplicationMixin}=foundry.applications.api;
 Tree=class extends HandlebarsApplicationMixin(ApplicationV2){
  constructor(actor){super();this.actor=actor;this.hakiFocus='armament';this.hooks=[];
   if(globalThis.Hooks){const refresh=doc=>{if(doc.uuid===this.actor.uuid||doc.parent?.uuid===this.actor.uuid){if(this.rendered)this.render({force:true});}};for(const name of ['updateActor','updateItem','createItem','deleteItem'])this.hooks.push([name,Hooks.on(name,refresh)]);this.hooks.push(['deleteActor',Hooks.on('deleteActor',doc=>{if(doc.uuid===this.actor.uuid)this.close();})]);}
  }
  static DEFAULT_OPTIONS={classes:['oprpg-native','op-haki-tree'],window:{title:'Árvore de Haki · Pontos de Ambição'},position:{width:1200,height:850},actions:HAKI_TREE_ACTIONS};
  static PARTS={body:{template:'systems/oprpg-native/templates/legacy/haki-tree.hbs',scrollable:['.op-haki-viewport','.op-haki-inspector']}};
  async _prepareContext(){return hakiTreeContext(this.actor,this.hakiFocus,this.hakiSelected,this.id);}
  _onRender(){bindHakiTree(this);}
  async close(options){this._hakiResizeObserver?.disconnect();for(const [name,id] of this.hooks)Hooks.off(name,id);this.hooks=[];screens.delete(this.actor.uuid);return super.close(options);}
 };}
 let screen=screens.get(actor.uuid);if(!screen){screen=new Tree(actor);screens.set(actor.uuid,screen);}if(focus){screen.hakiFocus=focus;screen.hakiSelected=null;}return screen.render({force:true});
}
