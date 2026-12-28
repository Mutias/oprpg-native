import {PROFESSION_CATALOG,PROFESSION_FEATURE_CATALOG} from '../profession-catalog.mjs';
import {PROFESSION_RANKS,professionMeta} from '../profession-features.mjs';
import {PROFESSION_BOOK} from '../profession-book-text.mjs';
import {professionQuote,professionParameter} from '../profession.mjs';
import {professionReserveView,setProfessionRank,synchronizeProfessionsInside,operateProfessionFeature,professionBenefit,useChefNutrition,professionState} from '../profession-services.mjs';
import {featureUseStatus,confirmConsumeUseDialog} from '../feature-uses.mjs';
import {actorCommand} from '../services.mjs';
import {chooseProfession} from '../subsystem-ui.mjs';
import {effectEditor} from '../effect-editor.mjs';
import {postItemDescription,enrichedItemDescription} from '../item-description.mjs';
import {nativePrompt,promptRollMode,resolveRollShortcut,ROLL_SHORTCUT_HINT} from '../dialog-ui.mjs';
import {ATTRIBUTES} from '../rules.mjs';
import {contentArtwork} from '../content-art.mjs';
import {normalizedText} from './item-lists.mjs';
import {issueSheetRollToken} from '../chat-auth.mjs';
import {BONDED_ANIMALS,ANIMAL_TRAININGS,SPY_GADGET_FUNCTIONS,MUSIC_SONGS,shipRoomProfessionBonus} from '../profession-automation.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
const stateOf=sheet=>sheet._professionView??={selected:null,feature:null,tab:'description',search:'',variant:0};
export async function professionListContext(sheet){
 const actor=sheet.actor,state=stateOf(sheet);
 if(actor.isOwner)await actorCommand(actor,()=>synchronizeProfessionsInside(actor));
 const owned=actor.items.filter(item=>item.type==='profession'),available=PROFESSION_CATALOG.filter(source=>!owned.some(item=>item.system.identifier===source.system.identifier));
 const entries=[...owned,...available],selected=entries.find(item=>(item.id??item.system.identifier)===state.selected)??entries[0];
 if(!selected)return null;
 state.selected=selected.id??selected.system.identifier;
 const learned=Boolean(selected.actor),identifier=selected.system.identifier;
 const features=learned?actor.items.filter(item=>professionMeta(item)?.kind==='feature'&&professionMeta(item).profession===identifier):PROFESSION_FEATURE_CATALOG.filter(item=>professionMeta(item).profession===identifier);
 const order=PROFESSION_BOOK[identifier]?.features.map(feature=>feature.id)??[];features.sort((a,b)=>order.indexOf(professionMeta(a).feature)-order.indexOf(professionMeta(b).feature));
 const current=features.find(item=>item.system.identifier===state.feature)??features[0];state.feature=current?.system.identifier;
 const settings=current?.getFlag?.('oprpg-native','professionSettings')??{},variant=settings.variant??0;
 const quote=current?professionQuote(current,{variant,cost:settings.cost,difficulty:settings.difficulty,restoration:['treat','caloric'].includes(professionMeta(current)?.action)}):professionQuote(selected);
 quote.costLabel=quote.cost.toLocaleString('pt-BR');
 const parameters=[...(current?.effects??[])].flatMap(effect=>effect.flags?.['oprpg-native']?.classAutomation?.parameters??[]).map(parameter=>{let value=parameter.formula;try{value=professionParameter(current,parameter.key,value,{dice:parameter.dice});}catch{}return {label:parameter.label,value,formula:parameter.formula};});
 const reserve=current?.actor?professionReserveView(current):null;
 const row=item=>({id:item.id??item.system.identifier,name:item.name,img:contentArtwork(item),selected:(item.id??item.system.identifier)===state.selected,search:normalizedText(item.name+' '+PROFESSION_BOOK[item.system.identifier]?.features.map(feature=>feature.name).join(' ')),rank:item.actor?PROFESSION_RANKS[item.system.profession.rank]:''});
 const pState=professionState(actor);
 const statusPills=[];
 if(pState.forgePoints!==undefined||owned.some(i=>i.system.identifier==='ferreiro'))statusPills.push({label:`PF: ${pState.forgePoints??0}`});
 if(pState.markedTargets?.length)statusPills.push({label:`Alvos Marcados: ${pState.markedTargets.length}/3`});
 if(pState.mentalPoints)statusPills.push({label:`Pontos Mentais: ${pState.mentalPoints}`});
 if(pState.popGreenCount)statusPills.push({label:`Pop Green: ${pState.popGreenCount}/10`});
 if(pState.companion?.name)statusPills.push({label:`Animal: ${pState.companion.name}`});
 if(pState.activeSong)statusPills.push({label:`Música: ${MUSIC_SONGS[pState.activeSong]?.name??pState.activeSong}`});
 return {chefMeal:Boolean(professionBenefit(actor,'chef-meal')),statusPills,learned:owned.map(row),available:available.map(row),search:state.search,name:selected.name,img:contentArtwork(selected),id:selected.id,owned:learned,without:identifier==='sem-profissao',intro:PROFESSION_BOOK[identifier]?.intro,description:learned?await enrichedItemDescription(selected):selected.system.description,ranks:Object.entries(PROFESSION_RANKS).map(([value,label])=>({value,label,selected:selected.system.profession?.rank===value})),discount:quote.discount,reduction:quote.reduction,features:features.map(item=>{const st=item.actor?featureUseStatus(item,actor):(item.system?.uses?.max>0?{value:item.system.uses.max,max:item.system.uses.max,depleted:false}:null);return {id:item.system.identifier,name:item.name,selected:item.system.identifier===state.feature,usesLabel:st?.max?`${st.value}/${st.max}`:'',usesDepleted:Boolean(st?.depleted)};}),current:current?{id:current.id,name:current.name,img:contentArtwork(current),description:await enrichedItemDescription(current),meta:professionMeta(current),parameters,reserve:reserve?.max?reserve:null,quote,hasCD:quote.baseCD>0,hasCost:quote.baseCost>0,hasDie:quote.die>0,canUse:professionMeta(current)?.action!=='reference',effectsTab:state.tab==='effects',presets:professionMeta(current)?.presets?.map((preset,index)=>({value:index,label:preset.name,selected:index===variant}))}:null,canUse:actor.isOwner};
}
async function configureFeature(item){
 const meta=professionMeta(item),settings=item.getFlag('oprpg-native','professionSettings')??{},equipment=item.actor.items.filter(row=>row.type==='equipment');
 const attrEntries=meta.attributeChoices?.length?meta.attributeChoices.map(id=>[id,ATTRIBUTES[id]??id]):Object.entries(ATTRIBUTES);
 const data=await nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:560},window:{title:'Configurar · '+item.name},content:`<p>Esta configuração fica salva neste item. CD, custo fixo e dados-base são editados na aba Efeitos.</p>${meta.materials?'<label class="op-checkbox"><input type="checkbox" name="newProject"> Abandonar tentativa anterior e iniciar novo projeto nesta aplicação</label>':''}<label>Atributo<select name="attribute">${attrEntries.map(([id,label])=>`<option value="${id}" ${id===(settings.attribute??meta.attribute??'wisdom')?'selected':''}>${label}</option>`).join('')}</select></label>${meta.variableCost?`<label>Custo base definido para esta aplicação (฿)<input type="number" name="cost" min="0" step="1" value="${settings.cost??meta.cost??0}"></label>`:''}${meta.dynamicCD?`<label>CD definida pelo Narrador<input name="difficulty" type="number" min="0" step="1" value="${settings.difficulty??0}"></label><p>CD variável não recebe a redução reservada às CDs predeterminadas.</p>`:''}${meta.kit||meta.presets?.some(preset=>preset.kit)?`<label>Material consumido<select name="kitId"><option value="">Reconhecer pelo nome ou identificador</option>${equipment.map(row=>`<option value="${row.id}" ${settings.kitId===row.id?'selected':''}>${esc(row.name)} · ${row.system.equipment.quantity}</option>`).join('')}</select></label>`:''}`,ok:{label:'Salvar configuração',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements,value={...settings,attribute:f.attribute.value};for(const key of ['cost','difficulty'])if(f[key]){value[key]=Number(f[key].value);if(!Number.isInteger(value[key])||value[key]<0)throw new Error('Informe valores inteiros não negativos.');}if(f.kitId)value.kitId=f.kitId.value;return {settings:value,newProject:Boolean(f.newProject?.checked)};}}});
 if(data){if(data.newProject)await actorCommand(item.actor,async()=>{const state=professionState(item.actor);if(state.projects)delete state.projects[item.id+':'+(settings.variant??0)];await item.actor.update({'flags.oprpg-native.professions':state});});await item.update({'flags.oprpg-native.professionSettings':data.settings});}
}
export async function professionUseDialog(item,{promptFn=null,shiftKey=false,altKey=false,ctrlKey=false,sheetToken=null}={}){
 const meta=professionMeta(item);if(!meta)return;
 if(meta.action==='reference')return postItemDescription(item);
 const shortcut=resolveRollShortcut({shiftKey,altKey,ctrlKey});
 let initialMode=shortcut?.mode??'normal';
 const settings=item.getFlag('oprpg-native','professionSettings')??{},variant=Number(settings.variant??0),config={...meta,...(meta.presets?.[variant]??{})};
 const quote=professionQuote(item,{variant,restoration:['treat','caloric'].includes(config.action)});
 if(config.action==='uses'&&!config.allyHelp){
  const useStatus=featureUseStatus(item,item.actor);
  let consumeUse=true;
  if(useStatus?.limited){
   const decision=await confirmConsumeUseDialog(item,useStatus,{promptFn});
   if(!decision)return null;
   consumeUse=decision==='consume';
  }
  if((quote.baseCD||meta.dynamicCD)&&!shortcut&&!promptFn){
   const picked=await promptRollMode({title:item.name,subtitle:'Escolha como realizar esta jogada.'});
   if(!picked)return null;
   initialMode=picked.mode;
  }
  return operateProfessionFeature(item,{consumeUse,rollMode:initialMode,sheetToken});
 }
 const multiTarget=['meal','caloric','inspection','personalityCare'].includes(config.action)||(config.action==='song'&&Boolean(config.multiTarget));
 const targetNeeded=['treat','meal','perfect','caloric','paramedic','condition','vivreCard','resinCoating','markTarget','genetic','cyborgize','inspection','personalityCare','mentalPoints'].includes(config.action)||(config.action==='song'&&(config.songId==='musica-do-heroi'||Boolean(config.multiTarget)))||Boolean(config.patientCD)||Boolean(config.allyHelp)||config.targetEffect==='demotivate';
 const ships=[...(game.actors??[])].filter(actor=>actor.type==='ship'&&(actor.isOwner||actor.testUserPermission(game.user,'OBSERVER')));
 const showShipSelector=Boolean(config.shipTarget||ships.some(s=>shipRoomProfessionBonus(s,meta.profession,settings.attribute??config.attribute??'wisdom').bonus>0));
 const targets=[...(game.actors??[])].filter(actor=>(actor.isOwner||actor.testUserPermission(game.user,'OBSERVER'))&&(actor.type!=='ship'||config.action==='resinCoating'));if(!targets.some(actor=>actor.uuid===item.actor.uuid))targets.unshift(item.actor);
 const selected=[...(game.user.targets??[])].map(token=>token.actor).find(actor=>actor?.isOwner),rank=item.actor.items.find(row=>row.type==='profession'&&row.system.identifier===meta.profession)?.system.profession.rank;
 const hasRoll=Boolean(quote.baseCD||meta.dynamicCD||config.action==='paramedic');
 const pState=professionState(item.actor);
 const weapons=item.actor.items.filter(row=>row.type==='weapon');
 const shipFields=showShipSelector&&ships.length?`<label>Embarcação<select name="shipUuid"><option value="">— Nenhuma —</option>${ships.map(s=>`<option value="${esc(s.uuid)}">${esc(s.name)}</option>`).join('')}</select></label><label class="op-checkbox"><input name="roomBonus" type="checkbox" checked> Aplicar bônus de cômodo ativo (+5 se aplicável)</label>`:'';
 const extraFields=[
  config.action==='shipRepair'?'<label>PV a reparar<input name="repairPoints" type="number" min="1" step="1" value="10"></label>':'',
  config.action==='companion'?`<label>Arquétipo<select name="archetype">${Object.values(BONDED_ANIMALS).map(a=>`<option value="${a.id}" ${pState.companion?.archetype===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label><label>Nome do Animal<input name="companionName" value="${esc(pState.companion?.name??'')}"></label><label>Atributo Principal<select name="primaryAttribute">${Object.entries(ATTRIBUTES).map(([id,l])=>`<option value="${id}" ${(pState.companion?.primaryAttribute??'wisdom')===id?'selected':''}>${l}</option>`).join('')}</select></label><label class="op-checkbox"><input name="createNpc" type="checkbox"> Criar ficha PdN do Animal Vinculado</label>`:'',
  config.action==='companionTrain'?`<label>Treinamento<select name="trainingId">${ANIMAL_TRAININGS.map(t=>`<option value="${t.id}">${esc(t.name)} — ${esc(t.summary)}</option>`).join('')}</select></label><label>Foco de velocidade (se aplicável)<select name="trainingMode"><option value="land">Terrestre / Nado (+3 m)</option><option value="fly">Voo (+1,5 m)</option></select></label>`:'',
  config.action==='spyGadget'?`<fieldset><legend>Funções do Dispositivo (até 3)</legend>${SPY_GADGET_FUNCTIONS.map(f=>`<label class="op-checkbox"><input type="checkbox" name="spyFunc_${f.id}" ${(pState.spyGadgetFunctions??[]).includes(f.id)?'checked':''}> ${esc(f.name)}</label>`).join('')}</fieldset>`:'',
  config.action==='forgeBlade'&&weapons.length?`<label>Aplicar na arma (opcional)<select name="weaponId"><option value="">— Nenhuma —</option>${weapons.map(w=>`<option value="${esc(w.id)}">${esc(w.name)}</option>`).join('')}</select></label>`:'',
  config.allowNewTech?'<label class="op-checkbox"><input name="newTech" type="checkbox"> Tecnologia totalmente nova (custo ×100)</label>':'',
  config.searchCrew?'<label>Semanas de busca<input name="weeks" type="number" min="0" step="1" value="1"></label>':'',
  config.bountyCalc?'<label>Recompensa do contrato (฿)<input name="bounty" type="number" min="0" step="1" value="0"></label>':'',
  config.action==='smuggle'?'<label>Preço base do item (฿)<input name="basePrice" type="number" min="0" step="1" value="0"></label>':'',
  config.action==='popGreen'?'<label>Sementes cultivadas<input name="popGreenDelta" type="number" min="1" step="1" value="1"></label><label class="op-checkbox"><input name="resetPopGreen" type="checkbox"> Reiniciar ciclo ao atingir 10</label>':'',
  ['analyzeLineage','vivreCard','markTarget'].includes(config.action)?'<label>Nome / Identificação<input name="label" placeholder="Ex.: alvo ou amostra"></label>':'',
  config.action==='markTarget'?'<label class="op-checkbox"><input name="removeMark" type="checkbox"> Remover marca deste alvo</label>':''
 ].join('');
 const choice=await nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:560},window:{title:item.name},content:`${targetNeeded?`<label>${config.allyHelp?'Aliado beneficiado':'Beneficiado'}<select name="target" ${multiTarget?'multiple size="5"':''}>${targets.map(actor=>`<option value="${actor.uuid}" ${actor.uuid===(selected??item.actor).uuid?'selected':''}>${esc(actor.name)}</option>`).join('')}</select></label>`:''}${shipFields}${['treat','caloric','maneuver'].includes(config.action)?`<label>Dados a gastar<input type="number" name="count" min="1" step="1" max="${professionReserveView(item).value}" value="1"></label>`:''}${config.action==='perfect'?'<label>Benefício<select name="choice"><option value="exhaustion">Recuperar 1 Exaustão</option><option value="constitution">Vantagem em salvaguardas de Constituição por 1 minuto</option><option value="healing">Recuperar PV</option></select></label>':''}${config.action==='condition'?'<label>Condição a encerrar<select name="choice"><option value="frightened">Amedrontado</option><option value="empowered">Empoderado</option><option value="charmed">Enfeitiçado</option><option value="enraged">Enfurecido</option></select></label>':''}${meta.challengeCD?'<label>ND do animal<input name="challenge" type="number" min="0" step="1" value="0" required></label>':''}${meta.patientCD?'<label>Dias sem tratamento<input name="untreatedDays" type="number" min="0" step="1" value="0"></label>':''}${['treat','caloric'].includes(config.action)?`<label class="op-checkbox"><input name="inCombat" type="checkbox" ${game.combat?.started?'checked':''}> Aplicar metade da recuperação (em combate)</label>`:''}${extraFields}${hasRoll?`<label>Modo da rolagem<select name="rollMode"><option value="normal" ${initialMode==='normal'?'selected':''}>Normal (1d20)</option><option value="advantage" ${initialMode==='advantage'?'selected':''}>Com Vantagem (2d20 · maior)</option><option value="disadvantage" ${initialMode==='disadvantage'?'selected':''}>Com Desvantagem (2d20 · menor)</option></select></label><p class="op-roll-shortcut-hint">${esc(ROLL_SHORTCUT_HINT)}</p><label>Bônus desta jogada<input type="number" name="bonus" value="0" step="1"></label>${rank!=='professional'?'<label class="op-checkbox"><input name="advantage" type="checkbox"> Gastar 1 uso de vantagem profissional</label>':''}${rank==='grandMaster'&&!config.noAutoSuccess?'<label class="op-checkbox"><input name="forceSuccess" type="checkbox"> Gastar 1 sucesso profissional somente se falhar</label>':''}`:''}<p class="op-hint">${quote.baseCD?'CD '+quote.difficulty+' · ':''}${quote.cost?quote.cost.toLocaleString('pt-BR')+' ฿ · ':''}${quote.die?'d'+quote.die+' · ':''}Materiais são consumidos do inventário, sem desconto no preço dos itens.</p>`,ok:{label:'Usar característica',callback:(_e,_b,app)=>{const form=app.element.querySelector('form'),f=form.elements;const gadgetFunctions=SPY_GADGET_FUNCTIONS.filter(fn=>form.querySelector(`[name="spyFunc_${fn.id}"]`)?.checked).map(fn=>fn.id).slice(0,3);return {target:targets.find(actor=>actor.uuid===f.target?.value),ship:ships.find(s=>s.uuid===f.shipUuid?.value)||null,roomBonus:Boolean(f.roomBonus?.checked),...(multiTarget&&f.target?{targets:[...f.target.selectedOptions].map(option=>targets.find(actor=>actor.uuid===option.value))}:{}),count:Number(f.count?.value??1),choice:f.choice?.value,bonus:Number(f.bonus?.value??0),rollMode:f.rollMode?.value??'normal',challenge:Number(f.challenge?.value??0),untreatedDays:Number(f.untreatedDays?.value??0),...(f.inCombat?{inCombat:f.inCombat.checked}:{}),advantage:f.advantage?.checked,forceSuccess:f.forceSuccess?.checked,repairPoints:Number(f.repairPoints?.value??10),archetype:f.archetype?.value,companionName:f.companionName?.value,primaryAttribute:f.primaryAttribute?.value,createNpc:Boolean(f.createNpc?.checked),trainingId:f.trainingId?.value,trainingMode:f.trainingMode?.value,gadgetFunctions,weaponId:f.weaponId?.value||'',newTech:Boolean(f.newTech?.checked),weeks:Number(f.weeks?.value??1),bounty:Number(f.bounty?.value??0),basePrice:Number(f.basePrice?.value??0),popGreenDelta:Number(f.popGreenDelta?.value??1),resetPopGreen:Boolean(f.resetPopGreen?.checked),label:f.label?.value||'',removeMark:Boolean(f.removeMark?.checked)};}}});
 if(choice)return operateProfessionFeature(item,{...choice,sheetToken});
}
export function bindProfessionList(sheet){
 sheet._professionController?.abort();sheet._professionController=new AbortController();
 const root=sheet.element.querySelector('[data-profession-catalog]');if(!root)return;
 const signal=sheet._professionController.signal,state=stateOf(sheet),selected=()=>sheet.actor.items.get(root.dataset.itemId),current=()=>sheet.actor.items.get(root.dataset.featureId);
 for(const control of root.querySelectorAll('[data-profession-grade],[data-profession-variant]'))control.disabled=!sheet.actor.isOwner||!selected();
 const refresh=()=>{let count=0;for(const row of root.querySelectorAll('[data-profession-row]')){row.hidden=!row.dataset.search.includes(normalizedText(state.search));if(!row.hidden)count++;}root.querySelector('[data-profession-empty]').hidden=count>0;};
 const search=root.querySelector('[data-profession-search]');search.disabled=false;search.addEventListener('input',()=>{state.search=search.value;refresh();},{signal});refresh();
 root.addEventListener('change',async event=>{const control=event.target;try{if(control.matches('[data-profession-grade]'))await setProfessionRank(selected(),control.value);else if(control.matches('[data-profession-variant]'))await current().update({'flags.oprpg-native.professionSettings':{...(current().getFlag('oprpg-native','professionSettings')??{}),variant:Number(control.value)}});else return;await sheet.render({force:true});}catch(error){ui.notifications.error(error.message);}},{signal});
 root.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button||button.disabled||button.dataset.action)return;
  if(button.dataset.professionSelect){state.selected=button.dataset.professionSelect;state.feature=null;state.tab='description';return sheet.render({force:true});}
  if(button.dataset.professionFeature){state.feature=button.dataset.professionFeature;state.tab='description';return sheet.render({force:true});}
  if(button.dataset.professionTab){state.tab=button.dataset.professionTab;return sheet.render({force:true});}
  if(sheet._professionBusy)return;sheet._professionBusy=true;button.disabled=true;
  try{
   if(button.hasAttribute('data-profession-learn'))await chooseProfession(sheet.actor,'catalog:'+root.dataset.itemId);
   if(button.hasAttribute('data-profession-chat'))await postItemDescription(current());
   if(button.hasAttribute('data-profession-open'))current()?.sheet.render({force:true});
   if(button.hasAttribute('data-profession-parent'))selected()?.sheet.render({force:true});
   if(button.hasAttribute('data-profession-use'))await professionUseDialog(current(),{shiftKey:event.shiftKey,altKey:event.altKey,ctrlKey:Boolean(event.ctrlKey||event.metaKey),sheetToken:issueSheetRollToken()});
   if(button.hasAttribute('data-profession-nutrition'))await useChefNutrition(sheet.actor);
   if(button.hasAttribute('data-profession-configure'))await configureFeature(current());
   if(button.hasAttribute('data-profession-effects'))for(const effect of current().effects)await effectEditor(current(),effect);
   if(button.hasAttribute('data-profession-grade-effects'))for(const effect of selected().effects)await effectEditor(selected(),effect);
   await sheet.render({force:true});
  }catch(error){ui.notifications.error(error.message);console.error('OP RPG · profissão',error);}
  finally{sheet._professionBusy=false;if(button.isConnected)button.disabled=false;}
 },{signal});
}
