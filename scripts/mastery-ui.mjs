import {DAMAGE_TYPES} from './engine.mjs';
import {masteryStyleAttributes} from './mastery-expanded-rules.mjs';
import {EXPANDED_MASTERY_DEFINITIONS} from './mastery-expanded-catalog.mjs';
import {CONDITIONS} from './conditions.mjs';
import {MASTERIES,MASTERY_CATALOG} from './mastery-catalog.mjs';
import {masteryMetadata,masteryTrait,masteryPurchaseOptions,masteryParameter,masteryHakiSources,masteryEffect,masteryGrantsPA,masteryState,hasPremeditatedHakiActive} from './mastery-rules.mjs';
import {chooseMasteryTrait,removeMasteryTrait,operateMastery,synchronizeMasteryInside} from './mastery-services.mjs';
import {nativePrompt} from './dialog-ui.mjs';
import {effectEditor} from './effect-editor.mjs';
import {actorCommand} from './services.mjs';
import {issueSheetDialogSession,tokenFromSheetSession} from './chat-auth.mjs';
import {itemDescription} from './item-description.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
const masteryList=[...MASTERIES].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR',{sensitivity:'base'}));
const labels={dexterity:'Destreza',wisdom:'Sabedoria',presence:'Presença',will:'Vontade',strength:'Força',constitution:'Constituição',king:'Rei',armament:'Armamento',observation:'Observação'};
const speciesLabels={lunarianos:'Lunariano',minks:'Mink'};
const trainingLabels={ceifador:'Ceifador','leao-da-lua':'Leão da Lua'};
const equipmentLabels={kabuto:'Kabuto'};
const viewStates=new Map();

function getViewState(actor,trait){
 const key=actor?.uuid||actor?.id||'default';
 const defaultSelected=MASTERIES.find(m=>m.traits.includes(trait))?.id
  ??actor?.items?.find?.(item=>masteryMetadata(item)?.kind==='mastery')?.system.identifier
  ??MASTERIES[0].id;
 const stored=viewStates.get(key);
 const selected=stored?.selected&&MASTERIES.some(m=>m.id===stored.selected)?stored.selected:defaultSelected;
 const state=stored??{selected,current:trait??MASTERIES.find(m=>m.id===selected).traits[0],tab:'description',query:'',rulesOpen:Boolean(trait)};
 if(trait){
  const owner=MASTERIES.find(m=>m.traits.includes(trait));
  if(owner)state.selected=owner.id;
  state.current=trait;
  state.rulesOpen=true;
 }
 viewStates.set(key,state);
 return state;
}

export function mountMasteryView(root,actor,{trait=null,idPrefix='op-mastery-'+actor.id,onChange=null,sheetSession=null}={}){
 if(!root||!actor?.system?.progression)return;
 root._masteryAbort?.abort();
 const controller=new AbortController();
 root._masteryAbort=controller;
 const signal=controller.signal;
 const state=getViewState(actor,trait);
 const baseURI=globalThis.document?.baseURI??'http://localhost/';

 const paint=()=>{
  const navTop=root.querySelector('.op-mastery-nav')?.scrollTop??0;
  const scroll=root.closest('.dialog-content')??root.closest('.op-refsheet-tabs')??root.closest('.window-content');
  const pageTop=scroll?.scrollTop??0;
  const m=MASTERIES.find(entry=>entry.id===state.selected)??MASTERIES[0];
  if(!m.traits.includes(state.current))state.current=m.traits[0];
  const current=state.current;
  const catalog=MASTERY_CATALOG.find(item=>item.system.identifier===current);
  const owned=actor.items.find(item=>masteryMetadata(item)?.kind==='trait'&&item.system.identifier===current);
  const document=owned??catalog;
  const hasMastery=actor.items.some(item=>masteryMetadata(item)?.kind==='mastery'&&item.system.identifier===m.id);
  const purchase=masteryPurchaseOptions(actor,m.id);
  const damageReady=masteryEffect(actor,'galactic-damage-ready');
  const hakiAvailable=masteryHakiSources(actor).length;
  const parameters=[...(owned?.effects??catalog?.effects??[])].flatMap(effect=>effect.flags?.['oprpg-native']?.classAutomation?.parameters??[]);
  const reserve=owned&&actor.system.resources.find(row=>['malandragem','forcar-bravura','rei-do-mundo'].includes(current)?row.id.startsWith('mastery:'+current+':'):row.id==='item:'+owned.id);
  const max=reserve?.max??owned?.system?.uses?.max??0;
  const remaining=reserve?.value??owned?.system?.uses?.value??0;
  const meta=masteryMetadata(document);
  const expanded=EXPANDED_MASTERY_DEFINITIONS[current];
  const isEnabled=Boolean(owned&&masteryTrait(actor,current));
  const messages=[...(globalThis.game?.messages??[])];

  root.className='op-mastery '+m.tone;
  root.style.setProperty('--mastery-art',`url("${new URL(m.image,baseURI).href}")`);
  const frame=m.imageFrame;
  root.style.setProperty('--mastery-frame-anchor',frame?.edge==='right'?'1':'0');
  root.style.setProperty('--mastery-frame-point',String(frame?.point??0));
  root.style.setProperty('--mastery-frame-range',String(frame?(frame.edge==='left'?1-frame.point:frame.point):1));
  root.style.setProperty('--mastery-frame-aspect',String(frame?.aspect??16/9));

  root.innerHTML=`<div class="op-mastery-top"><h2>Maestrias</h2><span>${purchase.used} / ${purchase.slots} por nível · ${hakiAvailable} compra(s) por Haki disponível(is)</span></div>
  <div class="op-mastery-layout">
   <aside class="op-mastery-browser">
    <label class="op-mastery-search">Buscar Maestria<input type="search" data-op-list-control data-mastery-search value="${esc(state.query)}" placeholder="Nome da Maestria…"></label>
    <nav class="op-mastery-nav" aria-label="Maestrias">${masteryList.map(entry=>`<button type="button" data-mastery="${entry.id}" aria-pressed="${entry.id===m.id}" style="--mastery-art:url('${esc(new URL(entry.image,baseURI).href)}')"><strong>${entry.name}</strong><span>${entry.attributes.map(key=>labels[key]).join(' ou ')} ${entry.minimum}</span></button>`).join('')}</nav>
   </aside>
   <section class="op-mastery-paper ${frame?'op-mastery-framed':''}">
    <header><h2>${m.name}</h2><p>${m.attributes.map(key=>labels[key]).join(' ou ')} ${m.minimum}${m.affinity?' · Aptidão em Haki do '+labels[m.affinity]:''}${m.species?' · '+esc(speciesLabels[m.species]??m.species):''}${m.training?' · Treino: '+esc(trainingLabels[m.training]??m.training):''}${m.equipment?' · '+esc(equipmentLabels[m.equipment]??m.equipment):''}</p><small>Livro do Jogador 2.1 · p.${m.page}</small></header>
    <div class="op-mastery-reader ${state.rulesOpen?'has-rules':''}">
     <div class="op-mastery-gallery-controls">
      <button type="button" data-toggle-rules aria-expanded="${state.rulesOpen}" aria-controls="${esc(idPrefix)}-mastery-rules">${state.rulesOpen?'Ocultar regras':'Mostrar regras'}</button>
      <nav class="op-mastery-traits" aria-label="Características da Maestria">${m.traits.map(id=>{const item=MASTERY_CATALOG.find(entry=>entry.system.identifier===id);return `<button type="button" data-trait="${id}" aria-pressed="${id===current}"><strong>${item.name}</strong><small>${actor.items.some(row=>masteryMetadata(row)?.kind==='trait'&&row.system.identifier===id)?'Adquirida':'Consultar'}</small></button>`;}).join('')}</nav>
     </div>
     <article id="${esc(idPrefix)}-mastery-rules" class="op-mastery-detail" ${state.rulesOpen?'':'hidden'}>
      <div class="op-mastery-detail-heading"><h3>${esc(document.name)}</h3><button type="button" data-expand-reading aria-label="Ampliar leitura"><i class="fa-solid fa-expand" aria-hidden="true"></i></button></div>
      <nav class="op-mastery-detail-tabs" aria-label="Conteúdo da característica"><button type="button" data-tab="description" aria-pressed="${state.tab==='description'}">Descrição</button><button type="button" data-tab="effects" aria-pressed="${state.tab==='effects'}">Efeitos</button></nav>
      ${state.tab==='description'
       ?`<div class="op-mastery-description">${itemDescription(document)}</div>`
       :`<dl class="op-mastery-effects">${parameters.map(parameter=>{if(owned&&!masteryGrantsPA(owned)&&parameter.key==='ambition')return `<div><dt>${esc(parameter.label)}</dt><dd><strong>0 (adquirida via Haki · sem PA bônus)</strong></dd></div>`;let value=parameter.formula;try{if(owned)value=masteryParameter(actor,current,parameter.key,parameter.dice?'0':0);}catch{value='Confira a fórmula';}return `<div><dt>${esc(parameter.label)}</dt><dd><strong>${esc(value)}</strong>${String(value)!==parameter.formula?`<small>${esc(parameter.formula)}</small>`:''}</dd></div>`;}).join('')}${[...(owned?.effects??catalog?.effects??[])].flatMap(effect=>effect.flags?.['oprpg-native']?.classAutomation?.rules??[]).map(rule=>`<div><dt>Proficiência · ${esc({haki:'Haki',luck:'Sorte',supernatural:'Sobrenatural'}[rule.key]??rule.key)}</dt><dd>${rule.amount>0?'Concedida':'Desativada'}</dd></div>`).join('')}</dl>${!owned?'<p class="op-mastery-note">Os efeitos serão criados no item ao adquirir esta característica.</p>':'<button type="button" data-edit-effects>Editar efeitos</button>'}`}
      ${current==='alcance-galatico'?'<p class="op-mastery-note">Escolha entre ampliar o alcance ou acrescentar dados de dano à técnica. O gasto só ocorre ao executar a técnica; o impulso consome 1 Dado de Poder.</p>':''}
      ${current==='alcance-galatico'&&damageReady?`<p class="op-mastery-note">Reforço preparado: +${damageReady.flags['oprpg-native'].mastery.points} dados do tamanho usado pela técnica.</p>`:''}
      ${current==='batalha-premeditada'&&owned&&!hasPremeditatedHakiActive(actor)?'<p class="op-mastery-note">Ative Perceber Presença ou Antevisão no painel de Haki para usar Batalha Premeditada.</p>':''}
      ${expanded&&masteryStyleAttributes(actor).length?`<label>Atributo de combate e CD<select data-op-list-control data-mastery-attribute>${masteryStyleAttributes(actor).map(id=>`<option value="${id}" ${document.system.activity.attribute===id?'selected':''}>${labels[id]}</option>`).join('')}</select></label>`:''}
      ${expanded?.manual?`<p class="op-mastery-note">${esc(expanded.manual)}</p>`:''}
      ${owned&&expanded?.action==='auras'?'<button type="button" data-choose-auras>Escolher auras</button>':''}
      ${owned&&current==='aptidao-sensorial'&&actor.items.some(i=>i.getFlag?.('oprpg-native','masteryGift')==='aptidao-sensorial')&&!(actor.system.progression?.styles??[]).some(s=>s.identifier==='espadachim-careca')?'<button type="button" data-use-auras>Usar auras escolhidas</button>':''}
      ${owned&&current==='voltagem-maxima'?'<div class="op-mastery-use"><button type="button" data-voltage-proc '+(!isEnabled||!actor.isOwner?'disabled':'')+'>Disparar 5d6 no alvo marcado (falha manual)</button></div>':''}
      ${m.contextRequirement&&!hasMastery?`<label class="op-checkbox"><input type="checkbox" data-op-list-control data-context-confirmed> ${esc(m.contextRequirement)}</label>`:''}
      ${owned&&(max||meta?.action==='galactic'||expanded&&expanded.action!=='passive'&&expanded.action!=='auras')?`<div class="op-mastery-use">${max?`<span><b>${remaining} / ${max}</b> ${({'alcance-galatico':'Dados de Poder',malandragem:'PM','forcar-bravura':'PB','rei-do-mundo':'Pontos de Soberano'})[current]??'usos'}</span>`:''}${current==='dominio-dos-cem-punhos'&&globalThis.game?.combat?.started?`<span><b>${Math.max(0,(masteryState(actor).hundredAttacks??0)-(masteryState(actor).hundredUsed??0))} / ${masteryState(actor).hundredAttacks??0}</b> ataques extras</span>`:''}${meta?.action==='premeditated'?'<select data-op-list-control data-choice aria-label="Benefício de Batalha Premeditada"><option value="defense">CR +5</option><option value="attack">Ataque comum adicional</option><option value="negate">Negar próximo dano</option><option value="stop-attack">Impedir ataque próximo</option><option value="stop-standing">Impedir levantar próximo</option></select>':''}${meta?.action==='galactic'?`<select data-op-list-control data-choice aria-label="Uso de Alcance Galático"><option value="cone">Preparar próxima técnica em cone</option><option value="damage" ${damageReady?'selected':''}>Reforçar dano da próxima técnica</option><option value="impulse">Impulso de 18 m</option></select>`:''}${meta?.action==='voice'?'<select data-op-list-control data-voice aria-label="Uso de Voz Soberana"><option value="message">Mensagem telepática</option><option value="sovereignty">Soberania enquanto inconsciente</option></select>':''}${meta?.action==='aura'||current==='aura-abissal'?`<select data-op-list-control data-outcome aria-label="Efeito da aura"><option value="frightened" ${owned.getFlag('oprpg-native','auraOutcome')!=='unconscious'?'selected':''}>Amedrontar</option><option value="unconscious" ${owned.getFlag('oprpg-native','auraOutcome')==='unconscious'?'selected':''}>Desmaiar</option></select>`:''}${expanded?.options?`<select data-op-list-control data-choice aria-label="Atividade da característica">${expanded.options.map(option=>`<option value="${option.id}">${esc(CONDITIONS[option.id]??option.name)}</option>`).join('')}</select>`:''}${['mira-elastica','finesse-suprema','malandragem','fogo-inato'].includes(current)?`<label>${({'mira-elastica':'Dados retirados','finesse-suprema':'Hostis poupados',malandragem:'Dados adicionais','fogo-inato':'Outras criaturas afetadas'})[current]}<input data-op-list-control data-expanded-points type="number" min="0" max="1000" value="${current==='malandragem'?1:0}"></label>`:''}${current==='devorador-de-montanhas'?`<label>Tipo do dano original<select data-op-list-control data-original-damage-type><option value="">Escolher para Força Ecoante</option>${Object.entries(DAMAGE_TYPES).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label>`:''}${['fogo-inato','devorador-de-montanhas'].includes(current)?'<label>Dano original<input data-op-list-control data-expanded-amount type="number" min="0" max="1000000" value="0"></label>':''}${current==='twist-the-knife'?`<label>Arma de origem<select data-op-list-control data-mastery-weapon><option value="">Escolher uma vez</option>${actor.items.filter(i=>i.type==='weapon').map(i=>`<option value="${i.id}" ${owned?.getFlag('oprpg-native','masteryWeapon')===i.id?'selected':''}>${esc(i.name)}</option>`).join('')}</select></label>`:''}${current==='devoto-de-davy-jones'?`<label>Rolagem no chat<select data-op-list-control data-roll-message><option value="">Escolher teste ou salvaguarda</option>${messages.filter(msg=>{if(!msg.rolls?.length||msg.flags?.['oprpg-native']?.operation||msg.flags?.['oprpg-native']?.standaloneDamage)return false;const cat=msg.flags?.['oprpg-native']?.rollCard?.category;if(cat&&!['attribute','save','skill','concentration'].includes(cat))return false;const fl=String(msg.flavor??'').replace(/<[^>]*>/g,'');return !/\b(iniciativa|dano|cura|dado de vida)\b/i.test(fl);}).slice(-30).reverse().map(msg=>`<option value="${msg.id}">${esc(msg.speaker?.alias??'Personagem')} · ${esc((msg.flavor??'').replace(/<[^>]*>/g,''))}</option>`).join('')}</select></label>`:''}${actor.system.vitality?.temporary>0&&expanded?'<label>PV temporários<select data-op-list-control data-temporary-choice><option value="replace">Substituir reserva atual</option><option value="keep">Manter reserva atual</option></select></label>':''}${meta?.action==='galactic'?`<label data-power-dice ${damageReady?'':'hidden'}>Dados de Poder<input data-op-list-control data-damage-points type="number" min="1" max="${remaining}" value="${masteryEffect(actor,'galactic-damage-ready')?.flags['oprpg-native'].mastery.points??1}"></label>`:''}<button type="button" data-use ${!isEnabled||!actor.isOwner?'disabled':''}>${meta?.action==='aura'?'Ativar / encerrar aura':meta?.action==='galactic'?'Aplicar':'Usar'}</button></div>`:''}
      ${current==='visao-mistica'&&owned?'<button type="button" data-vidente>Valores de Vidente</button>':''}
      ${!owned&&purchase.sources.length>1?`<label>Origem da compra<select data-op-list-control data-grant-source>${purchase.sources.map(source=>`<option value="${source.id??''}">${esc(source.name)}</option>`).join('')}</select></label>`:''}
      <footer>${owned?`<button type="button" data-open-item>Abrir item</button><button type="button" class="op-mastery-secondary" data-remove ${!actor.isOwner?'disabled':''}>Retirar escolha</button>`:`<button type="button" class="op-mastery-primary" data-acquire ${!actor.isOwner||!purchase.sources.length?'disabled':''}>Adquirir característica</button>`}<p>${owned?(masteryGrantsPA(owned)?(isEnabled?'Benefícios ativos.':'Efeito desativado: benefícios suspensos.'):(isEnabled?'Benefícios ativos (adquirida via Haki · sem PA bônus).':'Efeito desativado (adquirida via Haki · sem PA bônus).')):purchase.sources.length===1?'Origem da compra: '+esc(purchase.sources[0].name):purchase.sources.length?'Escolha qual vaga consumir.':esc(purchase.reason)}</p></footer>
     </article>
    </div>
   </section>
  </div>
  <p class="op-mastery-status" role="status"></p>`;

  const input=root.querySelector('[data-mastery-search]');
  if(state.query&&input)input.dispatchEvent(new Event('input',{bubbles:true}));
  const nav=root.querySelector('.op-mastery-nav');
  if(nav)nav.scrollTop=navTop;
  if(scroll)scroll.scrollTop=pageTop;
 };

 root.addEventListener('input',event=>{
  if(!event.target.matches('[data-mastery-search]'))return;
  event.stopPropagation();
  state.query=event.target.value;
  const search=state.query.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  for(const button of root.querySelectorAll('[data-mastery]'))button.hidden=!button.textContent.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(search);
 },{signal});

 root.addEventListener('change',event=>{
  event.stopPropagation();
  if(event.target.matches('[data-mastery-weapon]')){
   const item=actor.items.find(i=>i.system.identifier===state.current&&masteryMetadata(i)?.kind==='trait');
   if(item)void item.setFlag('oprpg-native','masteryWeapon',event.target.value);
  }
  if(event.target.matches('[data-mastery-attribute]')){
   const item=actor.items.find(i=>i.system.identifier===state.current&&masteryMetadata(i)?.kind==='trait');
   if(item)void item.update({'system.activity.attribute':event.target.value});
  }
  if(event.target.matches('[data-choice]')){
   const field=root.querySelector('[data-power-dice]');
   if(field)field.hidden=event.target.value!=='damage';
  }
 },{signal});

 root.addEventListener('click',async event=>{
  const button=event.target.closest('button');
  if(!button||button.disabled)return;
  const item=actor.items.find(entry=>masteryMetadata(entry)?.kind==='trait'&&entry.system.identifier===state.current);
  if(button.hasAttribute('data-toggle-rules')){
   state.rulesOpen=!state.rulesOpen;
   root.querySelector('.op-mastery-reader').classList.toggle('has-rules',state.rulesOpen);
   root.querySelector('.op-mastery-detail').hidden=!state.rulesOpen;
   button.textContent=state.rulesOpen?'Ocultar regras':'Mostrar regras';
   button.setAttribute('aria-expanded',String(state.rulesOpen));
   return;
  }
  if(button.dataset.mastery){
   state.selected=button.dataset.mastery;
   state.current=MASTERIES.find(m=>m.id===state.selected).traits[0];
   state.tab='description';
   state.rulesOpen=false;
   paint();
   root.querySelector(`[data-mastery="${button.dataset.mastery}"]`)?.focus({preventScroll:true});
   return;
  }
  if(button.dataset.trait){
   state.current=button.dataset.trait;
   state.tab='description';
   state.rulesOpen=true;
   paint();
   root.querySelector(`[data-trait="${button.dataset.trait}"]`)?.focus({preventScroll:true});
   return;
  }
  if(button.dataset.tab){
   state.tab=button.dataset.tab;
   paint();
   root.querySelector(`[data-tab="${state.tab}"]`)?.focus({preventScroll:true});
   return;
  }
  button.disabled=true;
  try{
   if(button.hasAttribute('data-expand-reading')){
    const description=actor.items.find(i=>i.system.identifier===state.current&&masteryMetadata(i)?.kind==='trait')??MASTERY_CATALOG.find(i=>i.system.identifier===state.current);
    await nativePrompt({classes:['oprpg-native','op-dialog','op-mastery-reading'],window:{title:description.name},position:{width:800,height:650},content:`<article class="op-mastery-full-text">${itemDescription(description)}</article>`,ok:{label:'Fechar',callback:()=>null}});
    return;
   }
   if(button.hasAttribute('data-acquire')){
    const source=root.querySelector('[data-grant-source]');
    await chooseMasteryTrait(actor,state.selected,state.current,{hakiTalent:source?source.value||null:undefined,contextConfirmed:Boolean(root.querySelector('[data-context-confirmed]')?.checked),primary:root.querySelector('[data-mastery-attribute]')?.value??null});
   }
   if(button.hasAttribute('data-remove'))await removeMasteryTrait(item);
   if(button.hasAttribute('data-open-item')){item.sheet.render({force:true});return;}
   if(button.hasAttribute('data-edit-effects')){for(const effect of item.effects)await effectEditor(item,effect);await actorCommand(actor,()=>synchronizeMasteryInside(actor));}
   if(button.hasAttribute('data-choose-auras')){const {masteryAurasDialog}=await import('./mastery-expanded-ui.mjs');await masteryAurasDialog(item);}
   if(button.hasAttribute('data-use-auras')){const {swordsmanDialog}=await import('./swordsman-ui.mjs');await swordsmanDialog(actor,{feature:'group:features',sheetSession});}
   if(button.hasAttribute('data-voltage-proc')){const marked=[...(globalThis.game?.user?.targets??[])].map(t=>t.actor).filter(Boolean);if(marked.length!==1)throw new Error('Marque pela mira exatamente uma criatura que falhou no teste.');const {expandedMasteryFailureInside}=await import('./mastery-expanded-runtime.mjs');await actorCommand(marked[0],()=>expandedMasteryFailureInside(marked[0],'manual:'+foundry.utils.randomID()));}
   if(button.hasAttribute('data-vidente')){const {videnteDialog}=await import('./mastery-vidente.mjs');await videnteDialog(actor);}
   if(button.hasAttribute('data-use')){
    if(root.querySelector('[data-outcome]'))await item.update({'flags.oprpg-native.auraOutcome':root.querySelector('[data-outcome]').value});
    if(masteryMetadata(item).action==='damage'){const {createActivityCard}=await import('./activity-chat.mjs');await createActivityCard(item,{sheetToken:tokenFromSheetSession(sheetSession)});}
    else await operateMastery(item,{choice:root.querySelector('[data-choice]')?.value??'defense',voice:root.querySelector('[data-voice]')?.value??'message',points:Number(root.querySelector('[data-expanded-points]')?.value??root.querySelector('[data-damage-points]')?.value??1),amount:Number(root.querySelector('[data-expanded-amount]')?.value??0),rollMessage:root.querySelector('[data-roll-message]')?.value,temporaryChoice:root.querySelector('[data-temporary-choice]')?.value,damageType:root.querySelector('[data-original-damage-type]')?.value});
   }
   paint();
   await onChange?.();
  }catch(error){
   const status=root.querySelector('[role=status]');
   if(status)status.textContent=error.message;
  }finally{
   if(button.isConnected)button.disabled=false;
  }
 },{signal});

 paint();
 return paint;
}

export function bindMasteryTab(sheet){
 if(!sheet?.actor||sheet.actor.type!=='character')return;
 const container=sheet.element?.querySelector?.('[data-mastery-tab-root]');
 if(!container||container.closest('[hidden]'))return;
 const view=container.querySelector('[data-mastery-view]');
 if(!view)return;
 return mountMasteryView(view,sheet.actor,{idPrefix:sheet.id,sheetSession:issueSheetDialogSession()});
}

export async function masteryDialog(actor,{trait=null,sheetSession=null}={}){
 if(!actor.system.progression)return;
 return nativePrompt({
  classes:['oprpg-native','op-dialog','op-mastery-window'],
  position:{width:1120,height:780},
  window:{title:'Maestrias · '+actor.name},
  content:'<div class="op-mastery" data-mastery-view></div>',
  render:(_event,app)=>{
   const root=app.element.querySelector('[data-mastery-view]');
   mountMasteryView(root,actor,{trait,idPrefix:app.id,sheetSession});
  },
  ok:{label:'Fechar',callback:()=>null}
 });
}
