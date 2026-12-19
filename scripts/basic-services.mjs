import {SKILLS} from './engine.mjs';
import {BASIC_ACTIVE,activeBonus,configureBasicCatalog} from './basic-catalog.mjs';
import {defaultUsesForBasic,featureUseStatus,confirmConsumeUseDialog} from './feature-uses.mjs';
import {basicAbility,basicParameter,basicEffect} from './basic-rules.mjs';
import {classEffectData,synchronizeClassEffects} from './class-effects.mjs';
import {actorCommand,healInside,damageInside} from './services.mjs';
import {activationPlan,combatContext} from './combat-rules.mjs';
import {lifecycleOf,timedBoundary} from './lifecycle.mjs';
import {postItemDescription} from './item-description.mjs';
import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';

export function unarmedAttackItemData(actor=null){
 const damageFormula=actor?.system?.combat?.unarmedDamage&&actor.system.combat.unarmedDamage!=='1'?actor.system.combat.unarmedDamage:'1d4';
 return {
  name:'Ataque Desarmado',
  type:'weapon',
  img:'icons/skills/melee/unarmed-punch-fist-yellow-red.webp',
  system:{
   identifier:'ataque-desarmado',
   origin:'official',
   rulesReviewed:true,
   description:'<p>Ataque comum corpo a corpo desarmado. Escala automaticamente com o dano desarmado da ficha (como Corpo de Guerreiro, Points de Akuma no Mi e Quebrador de Regras).</p>',
   tags:['weaponCategory:unarmed'],
   equipment:{quantity:1,weight:0,price:0,equipped:true,consumable:false},
   weapon:{combatRange:'melee',properties:[],expertiseId:'none',expertise:''},
   activity:{activation:'action',attribute:'strength',proficiencyMode:'style',proficient:true,damageFormula,range:'Corpo a corpo · 1,5 m',duration:'Instantâneo'},
   resolution:{kind:'attack',addAttributeToAttack:true,addAttributeToDamage:true,damageType:'bludgeoning'}
  }
 };
}
export function hasUnarmedDamageBoost(actor){
 if(!actor||actor.type!=='character')return false;
 if(basicAbility(actor,'corpo-de-guerreiro'))return true;
 if([...(actor.items??[])].some(i=>i.type==='training'&&i.system?.identifier==='guerreiro-treinado'&&i.system?.training?.state==='learned'))return true;
 if([...(actor.items??[])].some(i=>i.flags?.['oprpg-native']?.fruit?.kind==='point'&&['arm','kung-fu','tail'].includes(i.flags['oprpg-native'].fruit.id)))return true;
 const fruit=actor.system?.fruit;
 if(fruit?.awakened&&fruit.category==='zoan'&&fruit.subtype!=='mythical')return true;
 return Boolean(actor.system?.combat?.unarmedDamage&&actor.system.combat.unarmedDamage!=='1');
}
export async function ensureUnarmedAttackItem(actor){
 if(!actor||actor.type!=='character'||!actor.isOwner)return null;
 const existing=[...(actor.items??[])].find(i=>i.type==='weapon'&&(i.system?.identifier==='ataque-desarmado'||String(i.name??'').trim().toLowerCase()==='ataque desarmado'));
 if(existing)return existing;
 const [created]=await actor.createEmbeddedDocuments('Item',[unarmedAttackItemData(actor)]);
 return created??null;
}
const activeRuleBreakerPrompts=new Set();
export function ruleBreakerTargetCount(actor){
 const item=basicAbility(actor,'quebrador-de-regras');
 if(!item)return 0;
 const level=actor?.system?.progression?.level??1;
 return Math.max(1,Math.trunc(Number(basicParameter(actor,'quebrador-de-regras','choices',level>=6?2:1))||(level>=6?2:1)));
}
export function pendingRuleBreakerCount(actor){
 const item=basicAbility(actor,'quebrador-de-regras');
 if(!item)return 0;
 const choices=item.getFlag?.('oprpg-native','basicChoices')?.choices??[];
 return Math.max(0,ruleBreakerTargetCount(actor)-choices.length);
}
export async function promptPendingRuleBreaker(actor,{promptFn=null}={}){
 if(!actor?.isOwner||activeRuleBreakerPrompts.has(actor.uuid))return null;
 const item=basicAbility(actor,'quebrador-de-regras');
 if(!item||pendingRuleBreakerCount(actor)<=0)return null;
 if(!promptFn&&typeof globalThis.foundry?.applications?.api?.DialogV2?.prompt!=='function')return null;
 activeRuleBreakerPrompts.add(actor.uuid);
 try{
  const notes=[];
  while(pendingRuleBreakerCount(actor)>0){
   const before=pendingRuleBreakerCount(actor);
   const note=await configureBasicChoices(item,{promptFn});
   if(!note)break;
   notes.push(note);
   await postItemDescription(item,{note});
   if(pendingRuleBreakerCount(actor)>=before)break;
  }
  return notes.length?notes.join(' '):null;
 }finally{
  activeRuleBreakerPrompts.delete(actor.uuid);
 }
}
export function basicReserve(actor,id,resources=structuredClone(actor.system.resources??[]),maximum=null){
 const fallback=defaultUsesForBasic(id,actor)?.max??1;
 const max=maximum??basicParameter(actor,id,'uses',fallback);if(!Number.isInteger(max)||max<0)throw new Error('Máximo de usos inválido.');let row=resources.find(r=>r.id==='basic:'+id);
 if(!row){row={id:'basic:'+id,name:basicAbility(actor,id)?.name??id,value:max,max,recovery:'long',source:'Habilidade Básica'};resources.push(row);}
 row.value=Math.min(max,row.value+Math.max(0,max-row.max));row.max=max;return {row,resources};
}
export function spendBasic(actor,id,resources,maximum=null){const result=basicReserve(actor,id,resources,maximum);if(result.row.value<1)throw new Error('Sem usos de '+result.row.name+'.');result.row.value--;return result;}
export async function basicEncounterInside(actor,combat){
 if(!combat?.started||actor.getFlag('oprpg-native','basicEncounter')===combat.id)return;
 const updates={'flags.oprpg-native.basicEncounter':combat.id,'flags.oprpg-native.basicExecuteDefeats':{},'flags.oprpg-native.basicExecuteCount':0};
 if(actor.system.power.value===0&&basicAbility(actor,'superando-limites')){const reserve=basicReserve(actor,'superando-limites');if(reserve.row.value>0){reserve.row.value--;updates['system.resources']=reserve.resources;updates['system.power.value']=Math.min(actor.system.power.max,basicParameter(actor,'superando-limites','recovery',actor.system.progression.level+Math.floor(actor.system.proficiency.bonus/2)));}}
 await actor.update(updates);
}
export async function basicAfterDamageInside(attacker,target,operation,result,hit){
 if(!hit||!result||result.prevented||result.duplicate)return;
 if(operation.attack?.critical&&basicAbility(attacker,'prodigio-do-combate')&&target.system.defense.rating>attacker.system.defense.rating){
  const [effect]=await target.createEmbeddedDocuments('ActiveEffect',[{name:'Prodígio do Combate · sem reações',img:basicAbility(attacker,'prodigio-do-combate').img,system:{changes:[]},flags:{'oprpg-native':{basic:{kind:'no-reaction',...(!game.combat?.started?{until:game.time.worldTime+6}:{})}}}}]);
  const life=lifecycleOf(target);life.timers=[...(life.timers??[]),{...(timedBoundary(game.combat,target,{point:'end'})??{time:game.time.worldTime+6}),effectId:effect.id}];await target.update({'flags.oprpg-native.lifecycle':life});
 }
 if(!basicAbility(attacker,'superioridade-absoluta')||result.total<=0)return;
 const defeats=attacker.getFlag('oprpg-native','basicExecuteDefeats')??{},encounter=game.combat?.started?game.combat.id:null,encounterCount=encounter?Object.values(defeats).filter(id=>id===encounter).length:0;
 const manualCount=Math.max(0,Number(attacker.getFlag('oprpg-native','basicExecuteCount')??0)||0),count=Math.max(encounterCount,manualCount);
 const bonus=Math.min(basicParameter(attacker,'superioridade-absoluta','maximum',15),count*basicParameter(attacker,'superioridade-absoluta','increment',5)),hp=target.system.vitality.value;
 if(hp<=0||hp>attacker.system.progression.level+bonus)return;
 const dead=target.system.vitalityState?.deathPolicy==='npc';await target.update({'system.vitality.value':0,'system.vitalityState.dead':dead});
 if(encounter&&bonus<basicParameter(attacker,'superioridade-absoluta','maximum',15)){const key=(operation.requestId+'_'+target.uuid).replace(/[^a-z0-9_-]/gi,'_');await attacker.update({['flags.oprpg-native.basicExecuteDefeats.'+key]:encounter});}
 result.basicFinish=true;result.basicFinishDamage=hp;result.total+=hp;result.realDamage=(result.realDamage??0)+hp;if(result.vitality){result.vitality.value=0;result.vitality.dead=dead;}
}
async function choicesPrompt(title,content,read){return nativePrompt({classes:['oprpg-native','op-dialog'],window:{title},position:{width:520},content,ok:{label:'Aplicar',callback:(_e,_b,app)=>read(app.element.querySelector('form').elements)}});}
export async function configureBasicChoices(item,{promptFn=null}={}){
 const actor=item.actor,id=item.system.identifier,level=actor.system.progression.level,previous=structuredClone(item.getFlag('oprpg-native','basicChoices')??{});
 if(id==='prodigio-do-combate'){
  const result=promptFn?await promptFn({item,actor}):await choicesPrompt(item.name,'<label>Crítico Marcial<select name="critical"><option value="melee">Corpo a corpo</option><option value="ranged">À distância</option></select></label>',f=>({critical:f.critical.value}));if(!result)return null;
  await item.update({'flags.oprpg-native.basicChoices':result});return 'Crítico Marcial: '+(result.critical==='melee'?'corpo a corpo':'à distância')+'.';
 }
 if(id==='aprimoramento-de-atributo'||id==='quebrador-de-regras'){
  const isAttribute=id==='aprimoramento-de-atributo',limit=isAttribute?1:ruleBreakerTargetCount(actor),previousChoices=previous.choices??[],count=previousChoices.length;
  if(count>=limit)return 'As escolhas desta HB já foram aplicadas.';
  const alreadyReceiptApplied=actor.system.progression.receipts.some(r=>r.id==='basic:'+item.id+':'+count||(isAttribute&&r.id.startsWith('basic:'+item.id+':')));
  if(alreadyReceiptApplied){await item.update({'flags.oprpg-native.basicChoices':{...previous,choices:previousChoices.includes('attribute')?previousChoices:[...previousChoices,'attribute'],resolvedMilestones:[...new Set([...(previous.resolvedMilestones??[]),level>=6?6:1])]}});return 'Aumento de atributo já registrado; não foi aplicado novamente.';}
  const options=isAttribute?{attribute:'Distribuir +2 pontos'}:{vitality:'Vitalidade Exuberante',strength:'Força Magnífica',attribute:'Aprimoramento Inato'};
  const possible=Object.entries(options).filter(([key])=>!previousChoices.includes(key));
  if(!possible.length)return 'Todas as escolhas desta HB já foram aplicadas.';
  const attributeOptions=Object.entries(ATTRIBUTES).map(([key,label])=>`<option value="${key}">${label}</option>`).join('');
  const meleeWeapons=[...actor.items].filter(i=>i.type==='weapon'&&!weaponProperties(i).ranged&&!weaponProperties(i).unarmed);
  const weapons=meleeWeapons.map(i=>`<option value="${foundry.utils.escapeHTML(i.system.identifier)}">${foundry.utils.escapeHTML(i.name)}</option>`).join('');
  const result=promptFn
   ? await promptFn({item,actor,level,limit,possible,meleeWeapons,previousChoices,options})
   : await nativePrompt({
    classes:['oprpg-native','op-dialog','op-flow'],
    window:{title:item.name},
    position:{width:520},
    content:`${previousChoices.length?`<p class="op-hint">Já escolhido anteriormente: <strong>${previousChoices.map(k=>foundry.utils.escapeHTML(options[k]??k)).join(', ')}</strong>.</p>`:''}<label>Benefício<select name="choice">${possible.map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label><div data-rb-field="attribute"><p class="op-hint">Aumento permanente de atributo.${isAttribute?' Repita o atributo para aplicar +2.':''}</p><label>Atributo<select name="attribute">${attributeOptions}</select></label>${isAttribute?`<label>Segundo ponto<select name="second">${attributeOptions}</select></label>`:''}</div>${!isAttribute?`<div data-rb-field="strength"><label>Arma corpo a corpo de Força Magnífica<select name="weapon"><option value="unarmed">Desarmado / Corporal</option>${weapons}</select></label></div>`:''}<p class="op-hint" data-rb-field="vitality">Eleva o Dado de Vida do estilo em um passo (máximo d12), atualizando o 1º nível e evoluções futuras.</p>`,
    render:(_e,app)=>{
     const root=app.element,sel=root.querySelector('[name="choice"]');
     const sync=()=>{
      const val=sel?.value;
      for(const box of root.querySelectorAll('[data-rb-field]'))box.hidden=box.dataset.rbField!==val;
     };
     sel?.addEventListener('change',sync);sync();
    },
    ok:{label:'Aplicar',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return {choice:f.choice.value,attribute:f.attribute.value,second:f.second?.value,weapon:f.weapon?.value};}}
   });
  if(!result)return null;
  if(!possible.some(([key])=>key===result.choice))throw new Error('Escolha inválida ou já selecionada anteriormente.');
  if(result.choice==='attribute'&&!Object.hasOwn(ATTRIBUTES,result.attribute))throw new Error('Atributo inválido.');
  const changes={},history=structuredClone(actor.system.progression.receipts),key='basic:'+item.id+':'+count;
  if(result.choice==='attribute'){
   const points=isAttribute?[result.attribute,result.second]:[result.attribute];if(points.some(key=>!Object.hasOwn(ATTRIBUTES,key)))throw new Error('Atributo inválido.');
   const gains=Object.fromEntries([...new Set(points)].map(key=>[key,points.filter(value=>value===key).length]));
   if(Object.entries(gains).some(([key,n])=>(isAttribute||level===1)&&actor.system.attributes[key].base+n>20))throw new Error('Esse aumento não pode ultrapassar 20.');
   history.push({id:key,kind:'basic',name:item.name,source:item.uuid,level,benefits:Object.entries(gains).map(([key,amount])=>({kind:'attribute',key,amount}))});changes['system.progression.receipts']=history;
  }
  if(result.choice==='strength'&&result.weapon!=='unarmed'&&!meleeWeapons.some(i=>i.system.identifier===result.weapon))throw new Error('Escolha uma arma corpo a corpo do inventário ou Desarmado.');
  const oldStyles=structuredClone(actor.system.progression.styles),oldReceipts=structuredClone(actor.system.progression.receipts),oldHP=actor.system.vitality?.value;
  if(result.choice==='vitality'){
   const updatedStyles=oldStyles.map(style=>({...style,hitDie:Math.min(12,style.hitDie+2)}));
   changes['system.progression.styles']=updatedStyles;
   let deltaLv1=0;
   const nextReceipts=(changes['system.progression.receipts']??oldReceipts).map(r=>{
    if(r.kind==='level'&&r.level===1){
     const oldStyle=oldStyles.find(s=>s.key===r.styleKey);
     const baseDie=oldStyle?.hitDie??r.hpRoll??8;
     if(baseDie>=12){
      const hasBonus=(r.benefits??[]).some(b=>b.key==='Quebrador de Regras · PV adicional');
      if(!hasBonus){deltaLv1+=1;return {...r,benefits:[...(r.benefits??[]),{kind:'trait',key:'Quebrador de Regras · PV adicional',amount:1}]};}
      return r;
     }
     const targetDie=updatedStyles.find(s=>s.key===r.styleKey)?.hitDie??Math.min(12,(r.hpRoll||8)+2);
     const nextRoll=Math.min(12,Math.max(r.hpRoll,targetDie));
     deltaLv1+=Math.max(0,nextRoll-r.hpRoll);
     return {...r,hpRoll:nextRoll};
    }
    return r;
   });
   if(deltaLv1>0){
    changes['system.progression.receipts']=nextReceipts;
    if(actor.system.vitality?.value===actor.system.vitality?.max)changes['system.vitality.value']=actor.system.vitality.value+deltaLv1;
   }
  }
  if(Object.keys(changes).length)await actor.update(changes);
  try{
   const milestones=[...new Set([...(previous.resolvedMilestones??[]),count===0?1:6])];
   await item.update({'flags.oprpg-native.basicChoices':{...previous,choices:[...previousChoices,result.choice],resolvedMilestones:milestones,...(result.choice==='strength'?{weapon:result.weapon}:{}),...(result.choice==='vitality'?{acquiredAt:level}:{})}});
  }catch(error){
   if(result.choice==='vitality')await actor.update({'system.progression.styles':oldStyles,'system.progression.receipts':oldReceipts,...(oldHP!==undefined?{'system.vitality.value':oldHP}:{})});
   throw error;
  }
  return 'Escolha aplicada: '+options[result.choice]+'.';
 }
 return null;
}
export async function useBasicAbility(item,{action=null,consumeUse=true,promptConsume=false,promptFn=null}={}){
 const actor=item.actor,id=item.system.identifier;if(!actor?.isOwner||!basicAbility(actor,id))throw new Error('HB ausente, desativada ou sem permissão.');
 if(['aprimoramento-de-atributo','quebrador-de-regras','prodigio-do-combate'].includes(id)){const note=await configureBasicChoices(item,{promptFn});if(note)await postItemDescription(item,{note});return {configured:Boolean(note)};}
 if(id==='defesa-ofensiva'){
  const {setDefenseParry}=await import('./defense-ui.mjs');
  const {parryEffect}=await import('./defense.mjs');
  const activeParry=parryEffect(actor);
  if(activeParry&&action!=='parry'&&action!=='free'){
   await setDefenseParry(actor,{end:true});
   await postItemDescription(item,{note:'Aparar encerrado.'});
   return {used:true,ended:true};
  }
  let chosen=action;
  if(!chosen&&actor.system.progression.level>=7){
   const reserve=actor.system.resources?.find?.(row=>row.id==='basic-defense:aparar');
   chosen=await navigationDialog('Defesa Ofensiva · Aparar',[
    {id:'parry',name:`Aparar · Reação (+${actor.system.proficiency.bonus} na CR até o próximo turno)`},
    {id:'free',name:`Aparar Aprimorado · Sem reação (${reserve?.value??3}/${reserve?.max??3})`}
   ],'<p>Escolha o modo de ativação de Aparar (Defesa Ofensiva).</p>');
   if(!chosen)return null;
  }
  const free=chosen==='free';
  await setDefenseParry(actor,{free});
  await postItemDescription(item,{note:free?'Aparar Aprimorado ativado sem gastar reação (+Proficiência na CR até o início do próximo turno).':'Aparar ativado (+Proficiência na CR até o início do próximo turno).'});
  return {used:true,free};
 }
 if(id==='primeiros-socorros')return firstAid(item);
 if(!BASIC_ACTIVE.has(id)){await postItemDescription(item,{note:'Benefícios automáticos enquanto o efeito estiver ativo.'});return {automatic:true};}
 const useStatus=featureUseStatus(item,actor);
 if(promptConsume&&useStatus?.limited){
  const decision=await confirmConsumeUseDialog(item,useStatus,{promptFn});
  if(!decision)return null;
  consumeUse=decision==='consume';
 }
 if(id==='sortudo')return useLucky(item,{consumeUse});
 if(id==='superando-limites'&&!action)action=await navigationDialog(item.name,[{id:'recover',name:'Recuperar PP'},{id:'overload',name:'Preparar para ignorar exaustão de sobrecarga'}]);
 if(id==='superando-limites'&&!action)return null;
 if(id==='recuo-estrategico'&&!action&&actor.getFlag('oprpg-native','lastActivity')?.basicRetreat)action=await navigationDialog(item.name,[{id:'refund',name:'Restituir PP da última técnica · dano baixo ou sem efeito'},{id:'retreat',name:'Usar outro Recuo Estratégico'}]);
 if(id==='recuo-estrategico'&&action===null&&actor.getFlag('oprpg-native','lastActivity')?.basicRetreat)return null;
 return actorCommand(actor,async()=>{
  let resources=structuredClone(actor.system.resources??[]),note='',roll=null,deferredHealing=null,plannedEffect=null;
  const context=combatContext(game.combat,actor),refund=id==='recuo-estrategico'&&action==='refund',budget=activationPlan(actor.system.combat.state,{context,category:'feature',activation:activeBonus.has(id)&&!refund?'bonus':'other'}),updates={'system.combat.state':budget.state};
  if(id==='gerenciamento-de-energia'||id==='retomar-o-folego'){
   if(consumeUse)resources=spendBasic(actor,id,resources).resources;
   const level=actor.system.progression.level,energy=id==='gerenciamento-de-energia';
   const count=basicParameter(actor,id,'dice',energy?(level>=10?3:1):(level>=12?6:2)),faces=basicParameter(actor,id,'faces',energy?8:10),bonus=energy?actor.system.proficiency.bonus:actor.system.attributes.constitution.modifier;
   roll=await new Roll(`${count}d${faces} + ${bonus}`).evaluate();const amount=Math.max(0,roll.total);
   if(energy)updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+amount);else deferredHealing=amount;
   note=`${roll.formula} = ${roll.total}. ${energy?'PP':'PV'} recuperados, respeitando o máximo.`;
  }else if(['mente-e-corpo','preparacao-para-a-batalha'].includes(id)){
   if(basicEffect(actor,id))return {alreadyActive:true};if(consumeUse)resources=spendBasic(actor,id,resources).resources;
   const seconds=basicParameter(actor,id,'seconds',id==='mente-e-corpo'?600:60),until=game.time.worldTime+seconds;
   plannedEffect={_id:foundry.utils.randomID(),name:item.name,img:item.img,system:{changes:[]},flags:{'oprpg-native':{basic:{kind:id,until}}}};const effect={id:plannedEffect._id};
   const life=lifecycleOf(actor);life.timers=[...(life.timers??[]),{time:until,effectId:effect.id}];updates['flags.oprpg-native.lifecycle']=life;note='Ativado por '+seconds+' segundos.';
  }else if(id==='perito-em-tecnicas'||refund){
   const previous=actor.getFlag('oprpg-native','lastActivity');if(!previous||!['technique','auxiliary'].includes(actor.items.get(previous.itemUUID?.split('.').at(-1))?.type))throw new Error('Não há uma técnica anterior para restituir.');
   const paid=previous.powerPaid??previous.guerrilheiroPaid??0,history=actor.getFlag('oprpg-native','basicRefunds')??[];if(history.includes(previous.requestId)||paid<=0)throw new Error('A técnica não gastou PP ou já foi restituída.');
   if(refund&&!previous.basicRetreat)throw new Error('Esta técnica não recebeu Recuo Estratégico.');
   if(!refund&&consumeUse)resources=spendBasic(actor,id,resources,basicParameter(actor,id,'refundUses',actor.system.proficiency.bonus)).resources;
   updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+paid);updates['flags.oprpg-native.basicRefunds']=[...history,previous.requestId].slice(-128);note=paid+' PP restituídos: '+(refund?'Recuo Estratégico, dano baixo ou sem efeito.':'técnica sem efeito.');
  }else if(id==='superando-limites'){
   if(action==='overload'){updates['flags.oprpg-native.basicOverloadReady']=true;note='Próxima sobrecarga de até 3 níveis totais de exaustão preparada; o uso será gasto ao executar a técnica.';}
   else{if(consumeUse)resources=spendBasic(actor,id,resources).resources;const amount=basicParameter(actor,id,'recovery',actor.system.progression.level+Math.floor(actor.system.proficiency.bonus/2));updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+amount);note=amount+' PP recuperados.';}
  }else if(id==='recuo-estrategico'){
   if(consumeUse)resources=spendBasic(actor,id,resources).resources;budget.state.dashes=(budget.state.dashes??0)+1;updates['flags.oprpg-native.basicRetreat']={ownEpoch:context?.ownEpoch??null,until:game.time.worldTime+12,used:false};note='Recuo registrado. A próxima técnica elegível recebe metade do custo; mova o token conforme o alcance da habilidade.';
  }else if(id==='concentracao-inabalavel'){
   if(consumeUse)resources=spendBasic(actor,id,resources).resources;updates['flags.oprpg-native.basicConcentrationReady']=true;note='Sucesso automático no próximo teste de concentração registrado.';
  }else throw new Error('Esta HB é aplicada automaticamente ou exige configuração própria.');
  if(!consumeUse&&useStatus?.limited)note+=' (sem consumir uso)';
  updates['system.resources']=resources;
  const before={'system.resources':structuredClone(actor.system.resources),'system.combat.state':structuredClone(actor.system.combat.state),'flags.oprpg-native.lifecycle':lifecycleOf(actor)};
  await actor.update(updates);
  try{if(plannedEffect)await actor.createEmbeddedDocuments('ActiveEffect',[plannedEffect],{keepId:true});if(deferredHealing!==null)await healInside(actor,deferredHealing);}catch(error){await actor.update(before);throw error;}
  try{await postItemDescription(item,{note:note+(roll?' Dados: '+roll.dice.map(d=>d.results.filter(r=>r.active!==false&&!r.discarded).map(r=>r.result).join(', ')).join('; '):'')});}
  catch(error){return {used:true,roll,note,consumed:consumeUse,deliveryError:error.message};}
  return {used:true,roll,note,consumed:consumeUse};
 });
}
export async function basicAidRecoilInside(actor){
 const pending=actor.getFlag('oprpg-native','basicAidPending');if(!pending)return;
 await damageInside(actor,{components:[{type:'true',amount:pending.amount}],requestId:'basic-aid:'+pending.id});
 await actor.update({'flags.oprpg-native.basicAidPending':null});
}
export async function firstAid(item,{target=null,conditionsOnly=false,keepTemporary=false}={}){
 const actor=item.actor;
 if(!target){
  const marked=[...(game.user.targets??[])].map(t=>t.actor).filter(a=>a?.isOwner),candidates=marked.length?marked:game.actors.filter(a=>a.isOwner&&a.type!=='ship');
  const chosen=await choicesPrompt(item.name,`<label>Alvo<select name="target">${candidates.map(a=>`<option value="${foundry.utils.escapeHTML(a.uuid)}">${foundry.utils.escapeHTML(a.name)}</option>`).join('')}</select></label><label>Tratamento<select name="mode"><option value="treat">Cura e PV temporários · 1 kit</option><option value="conditions">Somente encerrar condições</option></select></label><label><input type="checkbox" name="keep"> Manter PV temporários existentes</label><p>O tratamento completo destina-se a quem perdeu mais da metade dos PV máximos. PV temporários não se acumulam.</p>`,f=>({uuid:f.target.value,conditionsOnly:f.mode.value==='conditions',keepTemporary:f.keep.checked}));
  if(!chosen)return null;target=await fromUuid(chosen.uuid);({conditionsOnly,keepTemporary}=chosen);
 }
 if(!actor?.isOwner||!target?.isOwner||target.type==='ship'||!basicAbility(actor,'primeiros-socorros'))throw new Error('Sem permissão para aplicar Primeiros Socorros neste alvo.');
 const apply=async()=>{
   if(!conditionsOnly&&target.getFlag('oprpg-native','basicAidTreated'))throw new Error('O alvo já recebeu este tratamento; precisa concluir um descanso longo.');
   const kit=actor.items.find(i=>i.system.identifier==='kit-de-primeiros-socorros'&&i.system.equipment.quantity>0);
   if(!conditionsOnly&&!kit)throw new Error('É necessário 1 Kit de Primeiros Socorros.');
   const budget=activationPlan(actor.system.combat.state,{context:combatContext(game.combat,actor),category:'feature',activation:'bonus'}),oldState=structuredClone(actor.system.combat.state),quantity=kit?.system.equipment.quantity;
   const roll=conditionsOnly?null:await new Roll(basicParameter(actor,'primeiros-socorros','temporary','4d10')).evaluate();
   const update={};if(!conditionsOnly){update['flags.oprpg-native.basicAidTreated']=true;if(!keepTemporary){update['system.vitality.temporary']=roll.total;update['flags.oprpg-native.temporarySource']='basic:primeiros-socorros';update['flags.oprpg-native.basicAidTemporary']={id:foundry.utils.randomID(),amount:roll.total};}}
   await actor.update({'system.combat.state':budget.state});
   try{if(!conditionsOnly)await kit.update({'system.equipment.quantity':quantity-1});await target.update(update);}catch(error){await actor.update({'system.combat.state':oldState});if(!conditionsOnly)await kit.update({'system.equipment.quantity':quantity});throw error;}
   try{
    if(!conditionsOnly)await healInside(target,basicParameter(actor,'primeiros-socorros','healing',10)*target.system.progression.level);
    for(const condition of ['poisoned','lethargic','burned','bleeding'])if(target.statuses.has(condition))await target.toggleStatusEffect(condition,{active:false});
    await postItemDescription(item,{note:target.name+' · '+(conditionsOnly?'condições encerradas.':`cura aplicada; ${keepTemporary?'PV temporários anteriores mantidos':roll.total+' PV temporários concedidos'}. 1 kit consumido.`)});
   }catch(error){return {used:true,committed:true,deliveryError:error.message};}
   return {used:true,temporary:keepTemporary?target.system.vitality.temporary:roll?.total,conditionsOnly};
 };
 const [first,second]=[actor,target].sort((a,b)=>a.uuid.localeCompare(b.uuid));
 return actorCommand(first,()=>first.uuid===second.uuid?apply():actorCommand(second,apply));
}
async function useLucky(item,{consumeUse=true}={}){
 const actor=item.actor,skills=Object.values(SKILLS).map(s=>s.label),messages=[...game.messages].filter(m=>m.isContentVisible&&m.rolls?.some(r=>r.dice.some(d=>d.faces===20))&&(m.flags?.['oprpg-native']?.card?.type==='weapon'||m.flags?.['oprpg-native']?.operation?.unarmed||/Salvaguarda/i.test(m.flavor??'')||skills.some(label=>(m.flavor??'').startsWith(label)))).slice(-20).reverse();
 if(!messages.length)throw new Error('Não há rolagem de d20 visível para repetir.');
 const id=await navigationDialog('Sortudo · escolher rolagem',messages.map(m=>({id:m.id,name:(m.speaker.alias||'Rolagem')+' · '+(m.flavor||m.flags?.['oprpg-native']?.card?.name||m.rolls[0].formula)})));if(!id)return null;
 const message=messages.find(m=>m.id===id);if(!message?.isContentVisible)throw new Error('Rolagem indisponível.');const original=message.rolls.find(r=>r.dice.some(d=>d.faces===20)),reroll=await original.reroll();
 const chosen=await navigationDialog('Sortudo · escolher resultado',[{id:'old',name:'Original: '+original.total},{id:'new',name:'Novo: '+reroll.total}]);if(!chosen)return null;
 return actorCommand(actor,async()=>{const resources=consumeUse?spendBasic(actor,'sortudo',structuredClone(actor.system.resources??[])).resources:structuredClone(actor.system.resources??[]);if(consumeUse)await actor.update({'system.resources':resources});await postItemDescription(item,{note:`Original ${original.total}; novo ${reroll.total} (${reroll.formula}). Resultado escolhido: ${chosen==='old'?original.total:reroll.total}. A mesa aplica a substituição à jogada original.${consumeUse?'':' (sem consumir uso)'}`});return {original,reroll,chosen,consumed:consumeUse};});
}
export async function synchronizeBasicAbilities(actors){
 for(const actor of actors){
  for(const item of actor.items.filter(i=>i.type==='feature'&&i.system.tags?.includes('basic-ability'))){
   const source=configureBasicCatalog(item.toObject()),updates={};
   if(item.system.activity.activation!==source.system.activity.activation)updates['system.activity.activation']=source.system.activity.activation;
   if(source.system.uses?.max>0&&!(item.system.uses?.max>0))updates['system.uses']=source.system.uses;
   if(source.system.resolution&&item.system.resolution?.kind!==source.system.resolution.kind)updates['system.resolution.kind']=source.system.resolution.kind;
   if(source.system.rules&&JSON.stringify(source.system.rules)!==JSON.stringify(item.toObject().system.rules))updates['system.rules']=source.system.rules;
   if(Object.keys(updates).length)await item.update(updates);
   await synchronizeClassEffects(item);
   for(const effect of item.effects){const current=effect.getFlag('oprpg-native','classAutomation'),expected=classEffectData({...source,actor})[0]?.flags['oprpg-native'].classAutomation;if(current&&expected){const missing=expected.parameters.filter(p=>!current.parameters.some(old=>old.key===p.key));if(missing.length)await effect.update({'flags.oprpg-native.classAutomation.parameters':[...current.parameters,...missing]});}}
  }
  if(!actor.getFlag('oprpg-native','basicDefenseAuto')&&(basicAbility(actor,'corpo-de-guerreiro')||basicAbility(actor,'defesa-ofensiva')))await actor.update({'system.defense.calculation':'auto','flags.oprpg-native.basicDefenseAuto':true});
  if(hasUnarmedDamageBoost(actor))await ensureUnarmedAttackItem(actor);
  if(actor.getFlag('oprpg-native','basicAidPending'))await actorCommand(actor,()=>basicAidRecoilInside(actor));
 }
}
