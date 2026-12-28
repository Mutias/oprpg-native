import {armamentFlameDamageOptions,armamentFlameDamageType,hakiInfusedForms} from './haki-effects.mjs';
import {applyHakiControl,sourceFruitEffect} from './haki-targets.mjs';
import {hakiControls,useHakiTalent,renewHakiShield} from './haki-use.mjs';
import {hakiState,hakiShieldMax,hakiTalent} from './haki-rules.mjs';
import {masteryTrait} from './mastery-rules.mjs';
import {videnteValues} from './mastery-vidente.mjs';
import {needsConfirmation} from './haki-controls-rules.mjs';
import {nativePrompt,searchText} from './dialog-ui.mjs';
import {contentArtwork} from './content-art.mjs';
export async function infusedFormsDialog(item){
 const actor=item.actor,rank=Math.max(1,item.system.hakiTalent?.rank??1),current=hakiInfusedForms(actor);
 const opts=[{value:'melee',label:'Ataques corpo a corpo com arma'},{value:'unarmed',label:'Ataques corpo a corpo desarmados'},{value:'ranged',label:'Ataques à distância'}];
 return nativePrompt({
  classes:['oprpg-native','op-dialog','op-flow'],
  window:{title:'Ataque Infuso · Formas de Ataque'},
  position:{width:440},
  content:`<fieldset class="op-choice"><legend>Escolha até ${rank} forma(s) para ataques comuns</legend><p class="op-hint">Técnicas físicas já ignoram Intangibilidade e proteções elegíveis automaticamente.</p>${opts.map(opt=>`<label class="op-checkbox"><input type="checkbox" name="infusedForm" value="${opt.value}" ${current.includes(opt.value)?'checked':''}> <span>${opt.label}</span></label>`).join('')}</fieldset>`,
  validate:vals=>{if(!vals.length||vals.length>rank)throw new Error(`Selecione entre 1 e ${rank} forma(s).`);},
  ok:{label:'Salvar formas',callback:(_e,_b,app)=>[...app.element.querySelectorAll('[name="infusedForm"]:checked')].map(el=>el.value)}
 });
}
export async function armamentFlameDialog(actor){
 const options=armamentFlameDamageOptions(actor),current=armamentFlameDamageType(actor);
 return nativePrompt({
  classes:['oprpg-native','op-dialog','op-flow'],
  window:{title:'Chama do Armamento · Tipo de Dano'},
  position:{width:420},
  content:`<fieldset class="op-choice"><legend>Qual tipo de dano será causado?</legend><p class="op-hint">Escolha o tipo de dano da Chama do Armamento ao ativar este talento.</p>${options.map(opt=>`<label class="op-radio"><input type="radio" name="damageType" value="${opt.value}" ${opt.value===current?'checked':''}> <span>${opt.label}</span></label>`).join('')}</fieldset>`,
  ok:{label:'Ativar',callback:(_e,_b,app)=>app.element.querySelector('[name="damageType"]:checked')?.value??'fire'}
 });
}
const screens=new Map(),names={armament:'Armamento',observation:'Observação',king:'Rei'};
const guarded=fn=>async function(...args){if(this.busy)return;this.busy=true;try{return await fn.apply(this,args);}catch(error){ui.notifications.error(error.message);console.error('OP RPG · Haki',error);}finally{this.busy=false;}};
let Panel;
export function openHakiControls(actor){
 if(actor.type==='ship')return;
 if(!Panel){const {ApplicationV2,HandlebarsApplicationMixin}=foundry.applications.api;
 Panel=class extends HandlebarsApplicationMixin(ApplicationV2){
  constructor(actor){super({id:'op-haki-controls-'+actor.id,window:{title:'Haki · '+actor.name}});this.actor=actor;this.focus='armament';this.hooks=[];const refresh=doc=>{if(doc.uuid===actor.uuid||doc.parent?.uuid===actor.uuid||doc.parent?.actor?.uuid===actor.uuid){if(this.rendered)this.render({force:true});}};for(const event of ['updateActor','createItem','updateItem','deleteItem','createActiveEffect','updateActiveEffect','deleteActiveEffect'])this.hooks.push([event,Hooks.on(event,refresh)]);this.hooks.push(['deleteActor',Hooks.on('deleteActor',doc=>{if(doc.uuid===actor.uuid)this.close();})]);}
  static DEFAULT_OPTIONS={classes:['oprpg-native','op-haki-controls'],window:{resizable:true},position:{width:380,height:660},actions:{
   focus:function(_event,target){this.focus=target.dataset.focus;this.pending=null;return this.render({force:true});},
   consult:guarded(function(_event,target){return this.actor.items.get(target.dataset.itemId).sheet.render({force:true});}),
   tree:guarded(async function(){const {openHakiTree}=await import('./haki-tree.mjs');return openHakiTree(this.actor,this.focus);}),
   renew:guarded(async function(){await renewHakiShield(this.actor);return this.render({force:true});}),
   cancel:function(){this.pending=null;return this.render({force:true});},
   operate:guarded(async function(_event,target){const item=this.actor.items.get(target.dataset.itemId),control=hakiControls(item).find(row=>row.key===target.dataset.key);if(control.key==='ver-o-futuro'||control.key==='vidente'||control.key==='clarividencia'||control.key==='clarividencia:isencao'||control.key==='previsao-sobrenatural'){await this.execute(item,control);return;}if(needsConfirmation(control,control.active)||['superacao-majestosa','antecipar-movimentos','presenca-esmagadora:dados'].includes(control.key)){this.pending=control.key;await this.render({force:true});this.element.querySelector('[data-haki-confirm]')?.scrollIntoView({block:'nearest'});return;}await this.execute(item,control);}),
   confirm:guarded(async function(_event,target){const item=this.actor.items.get(target.dataset.itemId),control=hakiControls(item).find(row=>row.key===target.dataset.key);if(this.pending!==control.key)return;await this.execute(item,control,true);}),
  }};
  static PARTS={body:{template:'systems/oprpg-native/templates/haki-controls.hbs',scrollable:['.op-haki-quick-list']}};
  async _prepareContext(){
   const items=[...this.actor.items].filter(item=>item.type==='hakiTalent'&&this.actor.system.haki.learned.includes(item.uuid));
   const focuses=Object.entries(names).filter(([id])=>items.some(item=>item.system.hakiTalent.focus===id));if(!focuses.some(([id])=>id===this.focus))this.focus=focuses[0]?.[0]??'armament';
   const state=hakiState(this.actor),rows=items.filter(item=>item.system.hakiTalent.focus===this.focus).flatMap(hakiControls).map(row=>({...row,img:contentArtwork(this.actor.items.get(row.id)),pending:row.key===this.pending,hasCost:Boolean(row.pp||row.uses||row.action),actionChoice:Boolean(row.actions?.length)||row.action==='Ação bônus ou reação',actions:(row.actions??[{value:'bonus',label:'Ação bônus'},{value:'reaction',label:'Reação'}]).map((choice,index)=>({...choice,selected:state.activations?.[row.key]?state.activations[row.key]===choice.value:index===0})),recover:row.key==='superacao-majestosa',target:row.key==='antecipar-movimentos',challenge:row.key==='presenca-esmagadora:dados',stored:row.key==='vidente',royalChoice:['autoridade-do-rei','soberania-do-rei'].includes(row.key),repelChoice:row.key==='emissao-defensiva'&&row.rank>=3,authority:row.key==='emissao-de-autoridade',fruitEffect:row.key.startsWith('escudo-de-vontade')&&!row.key.endsWith(':reducao'),disabled:!this.actor.isOwner||Boolean(row.uses&&row.remaining<1&&!row.active),form:['Base','Dominada','Avançada'][row.rank-1],dots:Array.from({length:Math.min(5,row.uses)},(_,index)=>({available:index<row.remaining})),search:searchText(row.label),status:row.kind==='toggle'?(row.active?'Ativo':'Inativo'):row.kind==='reference'?'Consultar':'Ativar'}));
   const mysticStored=masteryTrait(this.actor,'visao-mistica')&&hakiTalent(this.actor,'vidente')?videnteValues(this.actor).filter(value=>this.actor.system.resources.find(row=>row.id==='mastery:vidente:'+value)?.value!==0).join(', '):(state.vidente??[]).filter(row=>!row.used).map(row=>row.value).join(', ');
   return {fruitEffects:this.actor.effects.filter(sourceFruitEffect).map(effect=>({id:effect.id,name:effect.name})),focus:this.focus,focuses:focuses.map(([id,label])=>({id,label,active:id===this.focus})),rows,owner:this.actor.isOwner,pp:this.actor.system.power.value,shield:this.actor.system.haki.shield,shieldMax:hakiShieldMax(this.actor),reserves:this.actor.system.resources.filter(row=>['short','long','shortOrLong','day'].includes(row.recovery)&&row.value<row.max),targets:[...(game.user.targets??[])].filter(token=>token.actor).map(token=>({uuid:token.actor.uuid,name:token.name})),extraordinary:state.extraordinary??0,stored:mysticStored};
  }
  _onRender(){const input=this.element.querySelector('[data-haki-search]');input.value=this.search??'';const filter=()=>{this.search=input.value;for(const row of this.element.querySelectorAll('[data-haki-row]'))row.hidden=!searchText(row.dataset.search).includes(searchText(input.value));};input.addEventListener('input',filter);filter();}
  async execute(item,control,confirmed=false){
   if(control.key==='previsao-sobrenatural'){const {hakiExtraordinaryDialog}=await import('./haki-special.mjs');return hakiExtraordinaryDialog(this.actor);}
   if(control.key==='ver-o-futuro'){const {hakiSuccessDialog}=await import('./haki-special.mjs');return hakiSuccessDialog(item);}
   if(control.key==='vidente'){const {hakiVidenteDialog}=await import('./haki-special.mjs');return hakiVidenteDialog(this.actor);}
   if(control.key==='clarividencia'||control.key==='clarividencia:isencao'){const {hakiRefundDialog}=await import('./haki-special.mjs');return hakiRefundDialog(item,control.key.endsWith(':isencao'));}
   if(control.key==='ataque-infuso'){const forms=await infusedFormsDialog(item);if(!forms)return null;await useHakiTalent(item,{key:'ataque-infuso',confirmed:true,option:{infusedForms:forms}});return this.render({force:true});}
   const root=this.element.querySelector('[data-haki-confirm]'),field=name=>root?.querySelector('[name="'+name+'"]')?.value;
   let damageType;
   if(control.key==='chama-do-armamento'&&!control.active){damageType=await armamentFlameDialog(this.actor);if(!damageType)return null;}
   const targetOptions={targetUUID:field('target'),effectId:field('fruit-effect'),outcome:field('outcome'),penalty:field('penalty')};
   await useHakiTalent(item,{key:control.key,confirmed,activation:field('activation'),option:{resourceId:field('resource'),targetUUID:field('target'),challenge:field('challenge'),defensiveMode:field('defensiveMode'),...(damageType?{damageType}:{})}});
   await applyHakiControl(item,control,targetOptions);
   this.pending=null;return this.render({force:true});
  }
  async close(options){for(const [event,id]of this.hooks)Hooks.off(event,id);screens.delete(this.actor.uuid);return super.close(options);}
 };
 }
 let panel=screens.get(actor.uuid);if(!panel){panel=new Panel(actor);screens.set(actor.uuid,panel);}return panel.render({force:true});
}
