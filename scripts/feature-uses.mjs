import {classParameter} from './class-effects.mjs';
import {nativePrompt} from './dialog-ui.mjs';
import {combatContext,activationPlan} from './combat-rules.mjs';
import {timedBoundary,lifecycleOf} from './lifecycle.mjs';
import {postItemDescription} from './item-description.mjs';
import {consumeSheetRollToken,sendAuthorizedRollMessage} from './chat-auth.mjs';

export const BASIC_LIMITED_USES={
 'retomar-o-folego':{max:actor=>classParameter(actor,'basic-defense','retomar-o-folego','uses',3),recovery:'long',resourceId:()=>'basic:retomar-o-folego'},
 sortudo:{max:actor=>classParameter(actor,'basic-defense','sortudo','uses',3),recovery:'long',resourceId:()=>'basic:sortudo'},
 'mente-e-corpo':{max:actor=>classParameter(actor,'basic-defense','mente-e-corpo','uses',3),recovery:'long',resourceId:()=>'basic:mente-e-corpo'},
 'recuo-estrategico':{max:actor=>classParameter(actor,'basic-defense','recuo-estrategico','uses',3),recovery:'long',resourceId:()=>'basic:recuo-estrategico'},
 'preparacao-para-a-batalha':{max:actor=>classParameter(actor,'basic-defense','preparacao-para-a-batalha','uses',1),recovery:'long',resourceId:()=>'basic:preparacao-para-a-batalha'},
 'superando-limites':{max:actor=>classParameter(actor,'basic-defense','superando-limites','uses',1),recovery:'long',resourceId:()=>'basic:superando-limites'},
 'gerenciamento-de-energia':{max:actor=>classParameter(actor,'basic-defense','gerenciamento-de-energia','uses',(actor?.system?.progression?.level??1)>=10?2:1),recovery:'long',resourceId:()=>'basic:gerenciamento-de-energia'},
 'perito-em-tecnicas':{max:actor=>classParameter(actor,'basic-defense','perito-em-tecnicas','refundUses',actor?.system?.proficiency?.bonus??2),recovery:'long',resourceId:()=>'basic:perito-em-tecnicas'},
 'concentracao-inabalavel':{max:actor=>classParameter(actor,'basic-defense','concentracao-inabalavel','uses',1),recovery:'long',resourceId:()=>'basic:concentracao-inabalavel'}
};

const styleLevel=(actor,id)=>(actor?.system?.progression?.styles??[]).find(s=>s.identifier===id||s.key===id)?.levels??0;
const prof=actor=>Math.max(1,Number(actor?.system?.proficiency?.bonus??2)||2);
const dexMod=actor=>Math.max(1,Number(actor?.system?.attributes?.dexterity?.modifier??3)||3);
const isReviewedOrSpecial=item=>Boolean(item?.system?.tags?.some(t=>t==='basic-ability'||t==='style:espadachim-careca'||t.startsWith('mastery'))||item?.flags?.['oprpg-native']?.swordsmanReviewed||item?.flags?.['oprpg-native']?.blacklegReviewed||item?.flags?.['oprpg-native']?.karateReviewed||item?.flags?.['oprpg-native']?.guerrilheiroReviewed||item?.flags?.['oprpg-native']?.cyborgReviewed||item?.flags?.['oprpg-native']?.rokushikiReviewed||item?.flags?.['oprpg-native']?.masteryReviewed||item?.flags?.['oprpg-native']?.individualityReviewed||item?.flags?.['oprpg-native']?.mastery||item?.flags?.['oprpg-native']?.individuality||item?.flags?.['oprpg-native']?.profession);

const bg=(luckCheck=true,recovery='long')=>({style:null,max:()=>1,recovery,activation:'other',luckCheck});
const styleSpec=(style,max,recovery='long',activation='other',extra={})=>({style,max,recovery,activation,...extra});

export const FEATURE_LIMITED_USES={
 // Antecedentes (Jogador 2.1)
 'ecos-do-passado':bg(true,'long'),
 'rock-star':bg(true,'long'),
 contatos:bg(true,'long'),
 'marcas-da-derrota':bg(true,'long'),
 esperanca:bg(true,'long'),
 carteirada:bg(true,'long'),
 influencia:bg(true,'long'),
 malandragem:bg(true,'day'),
 discurso:bg(true,'long'),
 'mao-do-destino':bg(false,'long'),
 'costas-quentes':bg(true,'long'),
 // Estilos não revisados
 'franco-atirador':styleSpec('atirador',()=>3,'long','bonus',{amountFormula:'1',effectKind:'adrenalina'}),
 'emissario-da-morte':styleSpec('atirador',()=>1,'shortOrLong','other'),
 'contagem-de-balas':styleSpec('atirador',()=>10,'day','other'),
 'rei-atirador':styleSpec('atirador',()=>3,'long','other'),
 'estilo-arriscado':styleSpec('aventureiro',()=>5,'shortOrLong','reaction'),
 'caminho-da-aventura':styleSpec('aventureiro',actor=>{const l=styleLevel(actor,'aventureiro');return l?(l>=10?l:Math.max(1,Math.floor(l/2))):2;},'shortOrLong','other'),
 'reacao-imediata':styleSpec('aventureiro',()=>3,'long','reaction'),
 '8-trigramas':styleSpec('brutamontes',actor=>prof(actor),'shortOrLong','bonus',{effectKind:'8-trigramas'}),
 'corpo-de-criatura':styleSpec('brutamontes',()=>3,'shortOrLong','reaction'),
 '3-caminhos-da-besta':styleSpec('brutamontes',actor=>prof(actor),'shortOrLong','other'),
 '6-caminhos-da-destruicao':styleSpec('brutamontes',()=>3,'shortOrLong','other'),
 'postura-de-espadachim':styleSpec('espadachim',()=>3,'shortOrLong','other'),
 'aura-bestial':styleSpec('espadachim',()=>3,'long','other'),
 'analise-de-batalha':styleSpec('espadachim',()=>3,'long','other'),
 'aura-demoniaca':styleSpec('espadachim',()=>1,'long','bonus',{effectKind:'aura-demoniaca'}),
 'bom-de-briga':styleSpec('lutador',actor=>prof(actor),'shortOrLong','other'),
 sedento:styleSpec('lutador',actor=>{const l=styleLevel(actor,'lutador');return l>=15?3:l>=10?2:1;},'long','other'),
 'espirito-de-luta':styleSpec('lutador',()=>3,'long','other',{amountFormula:'1'}),
 ninjutsu:styleSpec('ninja',actor=>{const l=styleLevel(actor,'ninja');const owari=actor?.items?.some?.(i=>i.system?.identifier==='owari');return l?(l>=20||owari?l*2:l):2;},'shortOrLong','other'),
 'arte-ninja':styleSpec('ninja',()=>1,'shortOrLong','action',{effectKind:'arte-ninja'}),
 'golpe-de-sorte':styleSpec('ninja',actor=>dexMod(actor),'long','other'),
 'okama-way':styleSpec('okama-kenpo',()=>1,'long','bonus',{effectKind:'okama-way'}),
 'surto-okama':styleSpec('okama-kenpo',actor=>{const l=styleLevel(actor,'okama-kenpo');return l>=15?3:l>=10?2:1;},'long','other'),
 stalker:styleSpec('okama-kenpo',()=>3,'long','bonus',{effectKind:'stalker'}),
 'friends-for-life':styleSpec('okama-kenpo',()=>10,'shortOrLong','other'),
 juramento:styleSpec('samurai',actor=>prof(actor),'long','bonus'),
 bushido:styleSpec('samurai',()=>1,'shortOrLong','other'),
 'concentracao-total':styleSpec('samurai',actor=>styleLevel(actor,'samurai')>=12?3:1,'long','other',{effectKind:'concentracao-total'}),
 'combate-elegante':styleSpec('samurai',()=>3,'shortOrLong','reaction'),
 'desafiar-a-honra':styleSpec('samurai',actor=>prof(actor),'long','other'),
 'mestre-samurai':styleSpec('samurai',()=>1,'long','other')
};

export function limitedFeatureSpec(item){
 if(!item||item.type!=='feature'||isReviewedOrSpecial(item))return null;
 const id=item.system?.identifier;
 const spec=id&&Object.hasOwn(FEATURE_LIMITED_USES,id)?FEATURE_LIMITED_USES[id]:null;
 if(!spec)return null;
 const tags=item.system?.tags??[];
 if(spec.style===null&&tags.some(t=>t.startsWith('style:')||t.startsWith('mastery')))return null;
 if(spec.style&&!tags.includes('style:'+spec.style))return null;
 return spec;
}

export const isManagedLimitedFeature=item=>Boolean(limitedFeatureSpec(item));

export function defaultUsesForBasic(id,actor=null){
 const spec=BASIC_LIMITED_USES[id];
 if(!spec)return null;
 const max=Math.max(1,Math.trunc(Number(spec.max(actor))||1));
 return {value:max,max,recovery:spec.recovery};
}

export function defaultUsesForFeature(item,actor=item?.actor){
 const spec=limitedFeatureSpec(item);
 if(!spec)return null;
 const max=Math.max(1,Math.trunc(Number(spec.max(actor))||1));
 return {value:max,max,recovery:spec.recovery,...(spec.amountFormula?{amountFormula:spec.amountFormula}:{})};
}

export function configureFeatureUsesCatalog(item){
 const defaults=defaultUsesForFeature(item,null);
 if(!defaults)return item;
 const spec=limitedFeatureSpec(item);
 const uses=item.system?.uses?.max>0?item.system.uses:defaults;
 const activation=item.system?.activity?.activation==='passive'||!item.system?.activity?.activation?spec.activation:item.system.activity.activation;
 const hasDamage=Boolean(item.system?.activity?.damageFormula?.trim());
 const resolution=item.system?.resolution&&(!hasDamage&&item.system.resolution.kind==='attack')?{...item.system.resolution,kind:'utility'}:(item.system?.resolution??{kind:'utility'});
 return {...item,system:{...item.system,uses,resolution,activity:{...(item.system?.activity??{}),activation}}};
}

export function featureUseStatus(item,actor=item?.actor){
 if(!item||item.type==='hakiTalent')return null;
 if(item.type==='training'&&item.system?.training?.state!=='learned')return null;
 const id=item.system?.identifier;
 if(item.type==='feature'&&item.system?.tags?.includes('basic-ability')&&Object.hasOwn(BASIC_LIMITED_USES,id)){
  const spec=BASIC_LIMITED_USES[id];
  const derivedMax=Math.max(0,Math.trunc(Number(spec.max(actor))||0));
  const itemMax=Math.max(0,Math.trunc(Number(item.system?.uses?.max)||0));
  const max=actor?(derivedMax||itemMax):(itemMax||derivedMax);
  if(max<=0)return null;
  const resourceId=spec.resourceId();
  const row=actor?.system?.resources?.find?.(entry=>entry.id===resourceId);
  const value=row?Math.min(max,Math.max(0,row.value+Math.max(0,max-row.max))):(itemMax>0&&Number.isFinite(item.system?.uses?.value)?Math.min(max,Math.max(0,item.system.uses.value)):max);
  return {value,max,recovery:spec.recovery,resourceId,label:`${value}/${max} usos`,depleted:value<=0,limited:true};
 }
 const profMeta=item.flags?.['oprpg-native']?.profession;
 if(item.type==='feature'&&profMeta?.kind==='feature'&&(profMeta.uses>0||item.system?.uses?.max>0)){
  const max=Math.max(0,Math.trunc(Number(profMeta.uses||item.system?.uses?.max)||0));
  if(max<=0)return null;
  const resourceId='profession-feature:'+item.id;
  const row=actor?.system?.resources?.find?.(entry=>entry.id===resourceId);
  const value=row?Math.min(max,Math.max(0,max-Math.max(0,row.max-row.value))):Math.min(max,Math.max(0,Number(item.system?.uses?.value??max)));
  return {value,max,recovery:profMeta.recovery??item.system?.uses?.recovery??'long',resourceId,label:`${value}/${max} usos`,depleted:value<=0,limited:true};
 }
 const managed=limitedFeatureSpec(item);
 if(managed){
  const derivedMax=Math.max(0,Math.trunc(Number(managed.max(actor))||0));
  const itemMax=Math.max(0,Math.trunc(Number(item.system?.uses?.max)||0));
  const max=actor?(derivedMax||itemMax):(itemMax||derivedMax);
  if(max<=0)return null;
  const resourceId='item:'+item.id;
  const row=actor?.system?.resources?.find?.(entry=>entry.id===resourceId);
  const value=row?Math.min(max,Math.max(0,row.value+Math.max(0,max-row.max))):(itemMax>0&&Number.isFinite(item.system?.uses?.value)?Math.min(max,Math.max(0,item.system.uses.value)):max);
  return {value,max,recovery:managed.recovery,amountFormula:managed.amountFormula,resourceId,label:`${value}/${max} usos`,depleted:value<=0,limited:true};
 }
 const itemMax=Number(item.system?.uses?.max??0);
 if(itemMax>0){
  const max=Math.max(0,Math.trunc(itemMax));
  const resourceId='item:'+item.id;
  const row=actor?.system?.resources?.find?.(entry=>entry.id===resourceId);
  const value=row?Math.min(max,Math.max(0,row.value)):Math.min(max,Math.max(0,Number(item.system.uses.value??max)));
  return {value,max,recovery:item.system.uses.recovery??'none',resourceId,label:`${value}/${max} usos`,depleted:value<=0,limited:true};
 }
 return null;
}

export async function setFeatureCurrentUses(item,nextValue,actor=item?.actor){
 const owner=actor?actor.isOwner:item?.isOwner;
 if(!owner)throw new Error('Sem permissão para alterar usos.');
 const status=featureUseStatus(item,actor);
 if(!status?.limited)throw new Error('Este item não possui usos limitados configurados.');
 const raw=Number(nextValue);
 if(!Number.isFinite(raw))return {value:status.value,max:status.max,depleted:status.depleted,label:status.label};
 const clamped=Math.min(status.max,Math.max(0,Math.trunc(raw)));
 if(actor){
  const {actorCommand}=await import('./services.mjs');
  await actorCommand(actor,async()=>{
   const resources=structuredClone(actor.system?.resources??[]);
   const row=resources.find(entry=>entry.id===status.resourceId);
   if(row){row.value=clamped;row.max=status.max;}
   else resources.push({id:status.resourceId,name:item.name,source:item.uuid,value:clamped,max:status.max,recovery:status.recovery??'none'});
   await actor.update({'system.resources':resources});
   if(Number(item.system?.uses?.max)>0&&item.system?.uses?.value!==clamped){
    await item.update({'system.uses.value':clamped});
   }
  });
 }else{
  await item.update({'system.uses.value':clamped});
 }
 return {value:clamped,max:status.max,depleted:clamped<=0,label:`${clamped}/${status.max} usos`};
}

export async function confirmConsumeUseDialog(item,status,{promptFn=null}={}){
 if(!status?.limited)return 'consume';
 if(promptFn)return promptFn(item,status);
 return nativePrompt({
  classes:['oprpg-native','op-dialog','op-flow'],
  window:{title:`${item.name} · Consumo de uso`},
  position:{width:420},
  content:`<fieldset class="op-choice"><legend>Deseja consumir 1 uso de ${foundry.utils.escapeHTML(item.name)}?</legend><p class="op-hint">Disponíveis no momento: <strong>${status.value} / ${status.max} usos</strong>.</p><label class="op-radio"><input type="radio" name="consumeChoice" value="consume" ${status.depleted?'disabled':'checked'}> <span>Sim, consumir 1 uso${status.depleted?' (sem usos restantes)':` (${status.value}/${status.max} → ${Math.max(0,status.value-1)}/${status.max})`}</span></label><label class="op-radio"><input type="radio" name="consumeChoice" value="free" ${status.depleted?'checked':''}> <span>Não, executar sem consumir uso</span></label></fieldset>`,
  ok:{label:'Continuar',callback:(_e,_b,app)=>app.element.querySelector('[name="consumeChoice"]:checked')?.value??null}
 });
}

export async function useLimitedFeature(item,{consumeUse=true,promptConsume=false,promptFn=null,action=null,sheetToken=null}={}){
 const authorized=consumeSheetRollToken(sheetToken);
 const actor=item?.actor;
 if(!actor?.isOwner)throw new Error('Abra uma ficha sob seu controle.');
 const spec=limitedFeatureSpec(item);
 if(!spec)throw new Error('Esta característica não é gerenciada por usos limitados.');
 const useStatus=featureUseStatus(item,actor);
 if(promptConsume&&useStatus?.limited){
  const decision=await confirmConsumeUseDialog(item,useStatus,{promptFn});
  if(!decision)return null;
  consumeUse=decision==='consume';
 }
 const {actorCommand,healInside}=await import('./services.mjs');
 const {spendItemUse}=await import('./use-recovery.mjs');
 return actorCommand(actor,async()=>{
  const resources=structuredClone(actor.system.resources??[]);
  const context=combatContext(game.combat,actor);
  const activation=spec.activation==='passive'?'other':(spec.activation??'other');
  const budget=activationPlan(actor.system.combat?.state??{},{context,category:'feature',activation});
  const updates={...(context?{'system.combat.state':budget.state}:{})};
  if(consumeUse&&useStatus?.limited)await spendItemUse(item,resources);
  updates['system.resources']=resources;
  let roll=null,note='',deferredHealing=null,plannedEffect=null;
  const timedEffect=(name,seconds,rules=[],extra={})=>{
   const id=foundry.utils.randomID(),until=game.time.worldTime+seconds;
   const life=lifecycleOf(actor);life.timers=[...(life.timers??[]),{time:until,effectId:id}];
   updates['flags.oprpg-native.lifecycle']=life;
   return {_id:id,name,img:item.img,system:{changes:[]},flags:{'oprpg-native':{classAutomation:{version:1,style:spec.style??'background',identifier:item.system.identifier,parameters:[],rules},basic:{kind:item.system.identifier,until},...extra}}};
  };
  if(spec.luckCheck){
   const bonus=actor.system.skills?.luck?.total??0;
   roll=await new Roll(`1d20 + ${bonus}`).evaluate();
   note=`Teste de Vontade (Sorte): ${roll.total} (${roll.formula}).`;
  }else if(spec.effectKind==='adrenalina'){
   if(action==='locked'){plannedEffect=timedEffect(`${item.name} · Alvo Travado`,60,[]);note='Alvo Travado ativo por 1 minuto.';}
   else{plannedEffect=timedEffect(`${item.name} · Carga de Adrenalina`,60,[{kind:'defense',key:'',amount:3}]);note='Carga de Adrenalina ativa: +3 CR por 1 minuto.';}
  }else if(spec.effectKind==='8-trigramas'){
   roll=await new Roll('1d8').evaluate();
   plannedEffect=timedEffect(`${item.name} · Modo ${roll.total}`,60,[]);
   note=`8 Trigramas ativado por 1 minuto · resultado inicial: ${roll.total}.`;
  }else if(spec.effectKind==='arte-ninja'){
   const lv=Math.max(1,styleLevel(actor,'ninja')||(actor.system.progression?.level??1));
   roll=await new Roll(`3d12 + ${lv}`).evaluate();
   deferredHealing=Math.max(0,roll.total);
   note=`Ervas Medicinais: ${roll.total} PV recuperados (${roll.formula}).`;
  }else if(spec.effectKind==='okama-way'){
   roll=await new Roll('3d12').evaluate();
   deferredHealing=Math.max(0,roll.total);
   note=`Gambaray: ${roll.total} PV recuperados (${roll.formula}).`;
  }else if(['concentracao-total','aura-demoniaca','stalker'].includes(spec.effectKind)){
   plannedEffect=timedEffect(item.name,60,[]);
   note=`${item.name} ativado por 1 minuto.`;
  }else{
   note=`${item.name} executado conforme sua regra.`;
  }
  if(!consumeUse&&useStatus?.limited)note+=' (sem consumir uso)';
  const before={'system.resources':structuredClone(actor.system.resources),'system.combat.state':structuredClone(actor.system.combat?.state??{}),'flags.oprpg-native.lifecycle':lifecycleOf(actor)};
  await actor.update(updates);
  try{
   if(plannedEffect)await actor.createEmbeddedDocuments('ActiveEffect',[plannedEffect],{keepId:true});
   if(deferredHealing!==null)await healInside(actor,deferredHealing);
  }catch(error){await actor.update(before);throw error;}
  if(roll)try{
   if(authorized)await sendAuthorizedRollMessage(roll,{speaker:ChatMessage.getSpeaker({actor}),flavor:item.name,flags:{'oprpg-native':{itemUUID:item.uuid,rollCard:{category:'feature',title:item.name,itemUUID:item.uuid,actorName:actor.name,actorImg:actor.img,descriptionHTML:item.system?.description??''}}}},{rollMode:game.settings.get('core','rollMode')});
   else await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:item.name},{rollMode:game.settings.get('core','rollMode')});
  }catch{}
  try{await postItemDescription(item,{note});}catch(error){return {used:true,roll,note,consumed:consumeUse,deliveryError:error.message};}
  return {used:true,roll,note,consumed:consumeUse};
 });
}

export async function synchronizeLimitedFeatures(actors){
 for(const actor of actors){
  for(const item of actor.items){
   if(!isManagedLimitedFeature(item))continue;
   const configured=configureFeatureUsesCatalog(item.toObject()),updates={};
   if(configured.system.uses?.max>0&&!(item.system.uses?.max>0))updates['system.uses']=configured.system.uses;
   if(item.system.activity?.activation!==configured.system.activity?.activation)updates['system.activity.activation']=configured.system.activity.activation;
   if(configured.system.resolution&&item.system.resolution?.kind!==configured.system.resolution.kind)updates['system.resolution.kind']=configured.system.resolution.kind;
   if(Object.keys(updates).length)await item.update(updates);
  }
 }
}
