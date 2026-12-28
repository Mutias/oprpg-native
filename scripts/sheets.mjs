import {areaEvasionActive} from './area-rules.mjs';
import {issueSheetRollToken,issueSheetDialogSession,sendAuthorizedRollMessage} from './chat-auth.mjs';
import {openHakiControls} from './haki-panel.mjs';
import {masteryDialog} from './mastery-ui.mjs';
import {individualitiesDialog} from './individuality-ui.mjs';
import {RECOVERY_OPTIONS,rechargeItemUses} from './use-recovery.mjs';
import {featureUseStatus,setFeatureCurrentUses} from './feature-uses.mjs';
import {rokushikiDialog} from './rokushiki-ui.mjs';
import {cyborgDialog} from './cyborg-ui.mjs';
import {guerrilheiroDialog} from './guerrilheiro-ui.mjs';
import {atiradorDialog} from './atirador-ui.mjs';
import {aventureiroDialog} from './aventureiro-ui.mjs';
import {brutamontesDialog} from './brutamontes-ui.mjs';
import {espadachimDialog} from './espadachim-ui.mjs';
import {lutadorDialog} from './lutador-ui.mjs';
import {ninjaDialog} from './ninja-ui.mjs';
import {okamaDialog} from './okama-ui.mjs';
import {samuraiDialog} from './samurai-ui.mjs';
import {blacklegDialog,blacklegShootDialog} from './blackleg-ui.mjs';
import {swordsmanDialog} from './swordsman-ui.mjs';
import {karateDialog} from './karate-ui.mjs';
import {canEditTableContent} from './content-policy.mjs';
import {contentArtwork} from './content-art.mjs';
import {hasFruit,techniqueSections,bindTechniqueList,techniqueRollPreview} from './presentation/technique-list.mjs';
import {useHakiTalent,learnedHakiSummary,renewHakiShield} from './haki-use.mjs';
import {configureFruit,choosePath,chooseProfession} from './subsystem-ui.mjs';
import {fruitLocked,isNightChild} from './fruit-rules.mjs';
import {bindItemLists} from './presentation/item-lists.mjs';
import {longRestDialog,shortRestDialog} from './classic-dialogs.mjs';
import {sheetSummary,itemSummary} from './sheet-summary.mjs';
import {boundedValue,mergeResourceEdits} from './resource-limits.mjs';
import {consumeEquipment} from "./inventory.mjs";
import {activityUseDialog,DIRECT_ACTIVITY_TYPES} from './activity-use-ui.mjs';
import {equippedCount} from './equipment-state.mjs';
import {RULE_KINDS,activeItemRules} from "./item-rules.mjs";
import {configureAdvancement,configureTrainingException,configureRequirements,configureStyleProficiencies,configureItemRule} from "./item-config-ui.mjs";
import {recordTrainingDay} from "./progression-services.mjs";
import {headerImage,primaryStyle,displayStyleName} from "./advancement.mjs";
import {promptRollMode,resolveRollShortcut} from './dialog-ui.mjs';
import {ATTRIBUTES, CATEGORIES, ACTIVATIONS, SHEET_TABS, creationChecklist, speciesSnapshot} from "./rules.mjs";
import {SKILLS,DAMAGE_TYPES,skillAttribute} from "./engine.mjs";
import {damageActor,healActor,grantTemporary,spendHitDie,startLongRest,finishLongRest,finishShortRest,activityFor,actorCommand} from "./services.mjs";
import {effectEditor,removeEffect} from './effect-editor.mjs';
import {damageEditor} from './damage-editor.mjs';
import {damagePreview} from './presentation/damage-preview.mjs';
import {awardAmbition,learnHakiTalent,hakiTalentConfig} from "./haki.mjs";
import {actorNumbers} from "./actor-numbers.mjs";
import {WEAPON_EXPERTISES,WEAPON_EXPERTISE_OPTIONS,resolveWeaponExpertise} from './expertise.mjs';
import {
 WEAPON_PROPERTY_LIST,WEAPON_RANGE_UNITS,WEAPON_TYPE_OPTIONS,WEAPON_PROFICIENCY_OPTIONS,WEAPON_DIE_OPTIONS,
 weaponProperties,weaponPropertyFlags,serializeWeaponProperties,effectiveWeaponRanges,formatWeaponRangeLabel,
 resolveWeaponAttribute,resolveWeaponTypeValue,resolveWeaponProficiencyValue,parseWeaponDamageQuickView,buildWeaponQuickDamageFormula
} from './weapon-mechanics.mjs';
import {weaponProficient} from './inventory.mjs';
import {validateDamageFormula} from './damage-formula.mjs';
const {HandlebarsApplicationMixin} = foundry.applications.api;
const {ActorSheetV2, ItemSheetV2} = foundry.applications.sheets;
const guarded = handler => async function (...args) {
  try { return await handler.apply(this, args); } catch (error) { console.error("OP RPG", error); ui.notifications.error(error.message); }
};
const selectOptions = (map, selected) => Object.entries(map).map(([value, label]) => ({value, label, selected: value === selected}));
const escape=value=>foundry.utils.escapeHTML(String(value));
const readOnlyActorActions=new Set(['selectTab','shipCombatPhase','editItem','viewOrigin','openFeatureUses','openPowers','openFruit','toggleSidebar','hakiFocus','hakiNode','hakiZoom','hakiInspect','hakiFit','openHakiControls']);
const readOnlyItemActions=new Set(['selectItemTab','selectActivityTab','selectActivitySection','selectVariant','openActivityEditor','openActivityDrawer','closeActivityDrawer','selectDrawerSection','jumpBlueprint']);
async function actorEffect(actor,target){
 const effect=target.dataset.effectUuid?await fromUuid(target.dataset.effectUuid):actor.effects.get(target.dataset.effectId);
 if(!actor.isOwner||!effect?.isOwner||(effect.parent!==actor&&effect.parent?.actor!==actor))throw new Error('Sem permissão sobre este efeito.');
 return effect;
}
const dialog=()=>Object.fromEntries(['prompt','confirm'].map(method=>[method,options=>foundry.applications.api.DialogV2[method]({...options,classes:[...(options.classes??[]),'oprpg-native','op-dialog']})]));
function editToggle(sheet,context,owner) {
 for(const button of sheet.element.querySelectorAll('button')){
   const label=button.getAttribute('aria-label')||button.textContent.trim();
   if(label&&!button.title)button.title=label;
   for(const icon of button.querySelectorAll('i'))icon.setAttribute('aria-hidden','true');
 }
 const header=sheet.element.querySelector('.window-header');if(!header||!owner)return;
 let toggle=header.querySelector('[data-action="toggleEditMode"]');
 if(!toggle){toggle=document.createElement('button');toggle.type='button';toggle.className='header-control op-edit-mode';toggle.dataset.action='toggleEditMode';toggle.setAttribute('aria-label','Alternar edição da ficha');toggle.innerHTML='<span class="op-edit-thumb"><i class="fa-solid fa-wrench" aria-hidden="true"></i></span>';toggle.setAttribute('role','switch');header.prepend(toggle);}
 toggle.title=context.editable?'Concluir edição':'Editar ficha';toggle.setAttribute('aria-label',toggle.title);toggle.setAttribute('aria-checked',String(context.editable));
}
async function amountDialog(title,extra="") {
  return dialog().prompt({window:{title},content:`<label>Quantidade <input name="amount" type="number" min="0" step="1" value="0" required></label>${extra}`,ok:{callback:(_event,_button,app)=>({amount:Number(app.element.querySelector("form").elements.amount.value),form:app.element.querySelector("form")})}});
}
export async function evaluateAmountFormula(raw,actor){
  const expr=String(raw??'').trim();
  if(!expr)throw new Error('Informe um valor ou fórmula de dados.');
  if(/^\d+$/.test(expr))return {amount:Number(expr),roll:null,formula:expr};
  const data=actor?.getRollData?.()??{};
  validateDamageFormula(expr,data);
  const roll=await new Roll(expr,data).evaluate();
  return {amount:Math.max(0,Math.floor(roll.total)),roll,formula:expr};
}
async function postAmountRoll(actor,roll,formula,isTemporary){
  if(!roll)return;
  const title=isTemporary?'Cura · PVT':'Cura · PV';
  await sendAuthorizedRollMessage(roll,{speaker:ChatMessage.getSpeaker({actor}),flavor:title,flags:{'oprpg-native':{rollCard:{category:'healing',title,actorName:actor.name,actorImg:actor.img,sources:[{value:formula,source:isTemporary?'PV Temporários':'Recuperar PV'}]}}}},{rollMode:game.settings.get('core','rollMode')});
}
async function healingDialog(title,{defaultTarget='vitality',lockTarget=false}={}){
  return dialog().prompt({
    window:{title},
    content:`<label>Valor ou fórmula de dados <input name="formula" type="text" placeholder="Ex.: 15 ou 2d8 + 4 ou 1d10 + @con" required></label>${lockTarget?'':`<label>Destino<select name="target"><option value="vitality"${defaultTarget==='vitality'?' selected':''}>PV (Pontos de Vida)</option><option value="temporary"${defaultTarget==='temporary'?' selected':''}>PVT (PV Temporários)</option></select></label>`}<label data-op-temp-choice${defaultTarget==='temporary'?'':' hidden'}>PVT existentes<select name="choice"><option value="replace">Substituir os atuais</option><option value="keep">Manter os atuais</option></select></label>`,
    render:(_event,app)=>{
      const root=app.element;
      const targetSelect=root.querySelector('[name="target"]');
      const choiceRow=root.querySelector('[data-op-temp-choice]');
      if(targetSelect&&choiceRow){
        targetSelect.addEventListener('change',()=>{choiceRow.hidden=targetSelect.value!=='temporary';});
      }
    },
    ok:{callback:(_event,_button,app)=>{const f=app.element.querySelector("form").elements;return {formula:f.formula.value,target:lockTarget?defaultTarget:f.target.value,choice:f.choice?.value??'replace'};}}
  });
}

function resolveItemClickRollMode(event){
  const shortcut=resolveRollShortcut(event);
  return {
    advantage:Boolean(shortcut?.advantage??(event?.shiftKey&&!event?.altKey)),
    disadvantage:Boolean(shortcut?.disadvantage??(event?.altKey&&!event?.shiftKey))
  };
}

export function bindInlineFeatureUses(sheet){
  const root=sheet?.element;
  if(!root?.querySelectorAll)return;
  for(const stepper of root.querySelectorAll('[data-op-uses-stepper]')){
    if(stepper.dataset?.opUsesBound==='1')continue;
    if(stepper.dataset)stepper.dataset.opUsesBound='1';
    const itemId=stepper.dataset?.itemId;
    const input=stepper.querySelector('[data-op-uses-input]');
    const stopOnly=event=>{event.stopPropagation();};
    for(const type of ['mousedown','pointerdown','dblclick','contextmenu']){
      stepper.addEventListener(type,stopOnly);
    }
    stepper.addEventListener('dragstart',event=>{event.preventDefault();event.stopPropagation();});
    stepper.addEventListener('click',event=>{
      event.stopPropagation();
      if(stepper.closest?.('summary')||event.target?.closest?.('[data-op-uses-step]'))event.preventDefault();
    });
    for(const type of ['keydown','keyup']){
      stepper.addEventListener(type,event=>{
        event.stopPropagation();
        if(type==='keydown'&&event.key==='Enter'&&event.target===input){
          event.preventDefault();
          input.blur?.();
        }
      });
    }
    const applyValue=async next=>{
      const actor=sheet.actor;
      const item=actor?.items?.get?.(itemId);
      if(!item)return;
      try{
        const res=await setFeatureCurrentUses(item,next,actor);
        if(input)input.value=String(res.value);
        stepper.classList?.toggle?.('is-depleted',Boolean(res.depleted));
        await sheet.render?.({force:true});
      }catch(error){
        ui.notifications?.error?.(error.message);
      }
    };
    for(const btn of stepper.querySelectorAll('[data-op-uses-step]')){
      btn.disabled=!sheet.actor?.isOwner;
      btn.addEventListener('click',async event=>{
        event.preventDefault();
        event.stopPropagation();
        if(!sheet.actor?.isOwner)return;
        const step=Number(btn.dataset?.opUsesStep??0);
        const cur=Number(input?.value??0);
        if(Number.isFinite(step)&&Number.isFinite(cur))await applyValue(cur+step);
      });
    }
    if(input){
      input.disabled=!sheet.actor?.isOwner;
      input.addEventListener('change',async event=>{
        event.stopPropagation();
        if(!sheet.actor?.isOwner)return;
        if(typeof input.reportValidity==='function'&&!input.reportValidity())return;
        await applyValue(Number(input.value));
      });
    }
  }
}

export class OPRPGActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  get title(){return `${{character:'Personagem',npc:'NPC / Inimigo',ship:'Embarcação'}[this.actor.type]??'Ficha'}: ${this.actor.name}`;}
  static DEFAULT_OPTIONS = {
    classes: ["oprpg-native","op-document-sheet"], tag: "form", position: {width: 1080, height: 830}, window: {resizable: true},
    form: {submitOnChange: true, closeOnSubmit: false},
    actions: {
      toggleAreaEvasion:guarded(async function(){if(!this.actor.isOwner)throw new Error('Sem permissão.');await this.actor.setFlag('oprpg-native','areaEvasion',!areaEvasionActive(this.actor));}),
      openHakiControls:guarded(function(){return openHakiControls(this.actor);}),
      operateDial:guarded(async function(_event,target){const {openRulePanel}=await import('./rule-panel.mjs');return openRulePanel(this.actor,{selectedOperation:'dial',dialItemId:target?.dataset?.itemId||null,sheetSession:issueSheetDialogSession()});}),
      renewHakiShield:guarded(function(){return renewHakiShield(this.actor);}),
      removeProfession:guarded(async function(_event,target){const item=this.actor.items.get(target.dataset.itemId);if(!this.actor.isOwner||item?.type!=="profession")throw new Error("Selecione uma profissão controlável.");if(!await dialog().confirm({window:{title:"Remover profissão"},content:`<p>Remover ${escape(item.name)} e os benefícios concedidos por sua escolha?</p>`}))return;const receipt=item.getFlag("oprpg-native","grantReceipt");if(receipt){const {removeOrigin}=await import("./progression-services.mjs");await removeOrigin(this.actor,receipt);}else {const ids=this.actor.items.filter(row=>row.id===item.id||row.flags?.['oprpg-native']?.profession?.kind==='feature'&&row.flags['oprpg-native'].profession.profession===item.system.identifier).map(row=>row.id);await this.actor.deleteEmbeddedDocuments('Item',ids);await this.actor.update({'system.resources':this.actor.system.resources.filter(row=>!ids.some(id=>row.id==='profession-feature:'+id||row.id==='item:'+id||row.id.startsWith('profession:'+id+':')))});}}),
      openFruit:guarded(function(){if(!hasFruit(this.actor.system,[...this.actor.items]))return;this.activeTab='fruit';return this.render({force:true});}),
      importAtelierTechnique:guarded(async function(){
        const {importAtelierTechnique}=await import('./atelier-import-ui.mjs');
        return importAtelierTechnique(this.actor);
      }),
      configureTechniqueActivity:guarded(async function(_event,target){const item=this.actor.items.get(target.dataset.itemId);if(!this.actor.isOwner||!item?.system.activity)throw new Error('Atividade indisponível.');const {NativeActivityEditor}=await import('./legacy-item-layout.mjs');const id=`op-activity-${item.uuid.replaceAll('.','-')}-primary`;return (item.apps?.[id]??new NativeActivityEditor({document:item,id})).render({force:true});}),
      operateHaki:guarded(async function(_event,target){const item=this.actor.items.get(target.dataset.itemId);return openHakiControls(this.actor);}),
      choosePath:guarded(function(){return choosePath(this.actor);}),
      configureFruit:guarded(function(){return configureFruit(this.actor);}),
      addLibraryContent:guarded(async function(_event,target){
        if(!this.actor.isOwner)throw new Error('Sem permissão.');
        const type=target.dataset.type;
        if(!['weapon','equipment','feature','technique','auxiliary','hakiTalent','fruit','personalization'].includes(type))throw new Error('Use a progressão para adicionar esta origem.');
        const {contentPicker}=await import('./progression-ui.mjs');const {resolveContent}=await import('./progression-services.mjs');
        const reference=await contentPicker(type,'Adicionar '+CATEGORIES[type]);if(!reference)return;
        const source=await resolveContent(reference);const data=source.toObject?source.toObject():structuredClone(source);
        for(const key of ['_id','id','uuid','folder','ownership','_stats'])delete data[key];
        if(type==='fruit'&&this.actor.type!=='ship'){
          if(fruitLocked(this.actor.system)&&!isNightChild(this.actor.system))throw new Error('Este personagem já consumiu sua Akuma no Mi permanentemente e não pode adicionar ou trocar outra.');
          if(data.flags?.['oprpg-native']?.fruitPreset){
            const {applyFruitPreset}=await import('./fruit-services.mjs');
            const created=await applyFruitPreset(this.actor,data);
            return created[0]?.sheet?.render({force:true});
          }
        }
        const [created]=await this.actor.createEmbeddedDocuments('Item',[data]);return created.sheet.render({force:true});
      }),
      viewOrigin:guarded(async function(_event,target){
        const reference=sheetSummary(this.actor.system,[...this.actor.items])[target.dataset.kind==='background'?'backgroundReference':'speciesReference'];
        if(reference.uuid?.startsWith('catalog:')){
          const {resolveContent}=await import('./progression-services.mjs');const source=await resolveContent(reference.uuid);
          return dialog().prompt({window:{title:source.name},content:`<article class="op-card"><h3>${escape(source.name)}</h3><p>${escape(source.system.source??'')}</p><p>${escape(source.system.traits??'')}</p><div>${await foundry.applications.ux.TextEditor.implementation.enrichHTML(source.system.description??'',{secrets:false,relativeTo:this.actor})}</div></article>`,ok:{label:'Fechar',callback:()=>null}});
        }
        const item=reference.id?this.actor.items.get(reference.id):reference.uuid?await fromUuid(reference.uuid):null;
        if(!item||!item.testUserPermission(game.user,'OBSERVER'))throw new Error('A fonte desta origem não está disponível para consulta.');
        return item.sheet.render({force:true});
      }),
      openSwordsman:guarded(function(){return swordsmanDialog(this.actor,{sheetSession:issueSheetDialogSession()});}),
      openBlacklegShoot:guarded(function(){return blacklegShootDialog(this.actor);}),
      openRokushiki:guarded(function(){return rokushikiDialog(this.actor,{sheetSession:issueSheetDialogSession()});}),
      openCyborg:guarded(function(){return cyborgDialog(this.actor);}),
      openGuerrilheiro:guarded(function(){return guerrilheiroDialog(this.actor);}),
      openAtirador:guarded(function(){return atiradorDialog(this.actor);}),
      openAventureiro:guarded(function(){return aventureiroDialog(this.actor);}),
      openBrutamontes:guarded(function(){return brutamontesDialog(this.actor);}),
      openEspadachim:guarded(function(){return espadachimDialog(this.actor);}),
      openLutador:guarded(function(){return lutadorDialog(this.actor);}),
      openNinja:guarded(function(){return ninjaDialog(this.actor);}),
      openOkama:guarded(function(){return okamaDialog(this.actor);}),
      openSamurai:guarded(function(){return samuraiDialog(this.actor);}),
      openBlackleg:guarded(function(){return blacklegDialog(this.actor,{sheetSession:issueSheetDialogSession()});}),
      openKarate:guarded(function(){return karateDialog(this.actor,{sheetSession:issueSheetDialogSession()});}),
      chooseProfession:guarded(function(){return chooseProfession(this.actor);}),
      openMasteries:guarded(function(){return masteryDialog(this.actor,{sheetSession:issueSheetDialogSession()});}),
      openIndividualities:guarded(function(){return individualitiesDialog(this.actor);}),
      openProgression:guarded(async function(){return this.actor.type==="character"?(await import('./progression-ui.mjs')).progressionDialog(this.actor):OPRPGActorSheet.DEFAULT_OPTIONS.actions.configureResources.call(this);}),
      advanceLevel:guarded(async function(){return (await import('./progression-ui.mjs')).advanceDialog(this.actor);}),
      revertLevel:guarded(async function(){return (await import('./progression-ui.mjs')).revertLevelDialog(this.actor);}),
      learnTraining:guarded(async function(){return (await import('./progression-ui.mjs')).trainingDialog(this.actor);}),
      showItemDescription:guarded(async function(_event,target){return (await import('./item-description.mjs')).postItemDescription(this.actor.items.get(target.dataset.itemId));}),
      chooseBackground:guarded(async function(){return (await import('./progression-ui.mjs')).chooseOrigin(this.actor,"background");}),
      recordTrainingDay:guarded(async function(_event,target){const item=this.actor.items.get(target.dataset.itemId);const yes=await dialog().confirm({window:{title:"Registrar dia de treinamento"},content:"<p>Foram dedicadas pelo menos 6 horas a este treino, sem batalhas ou exercício da profissão? Confirme também a presença do tutor, quando necessário.</p>"});if(yes)await recordTrainingDay(this.actor,item);}),
      configureSituations:guarded(async function(){if(!this.actor.isOwner)throw new Error("Sem permissão.");const options=[...new Set(this.actor.items.flatMap(item=>(item.system.rules??[]).map(rule=>rule.condition?.context).filter(Boolean)))];const choice=await dialog().prompt({window:{title:"Condições atuais"},content:`<p>Marque apenas situações confirmadas pelo Narrador.</p>${options.map((name,index)=>`<label class="op-checkbox"><input name="context-${index}" type="checkbox" ${this.actor.system.situations.includes(name)?"checked":""}>${escape(name)}</label>`).join("")||"<p>Nenhuma situação configurada nos itens.</p>"}`,ok:{callback:(_e,_b,app)=>options.filter((_,index)=>app.element.querySelector("form").elements.namedItem(`context-${index}`).checked)}});if(choice)await this.actor.update({"system.situations":choice});}),
      consumeEquipment:guarded(function(_event,target){return consumeEquipment(this.actor,this.actor.items.get(target.dataset.itemId));}),
      toggleSidebar:guarded(function(){this.sidebarCollapsed=!this.sidebarCollapsed;return this.render({force:true});}),
      toggleEditMode:guarded(function(){if(!this.actor.isOwner)return;this.editMode=this.editMode===false;return this.render({force:true});}),
      setExhaustion:guarded(function(_event,target){if(!this.actor.isOwner)throw new Error("Sem permissão.");const level=Number(target.dataset.level);if(!Number.isInteger(level)||level<1||level>6)throw new Error("Nível de exaustão inválido.");return this.actor.update({"system.exhaustion":level===this.actor.system.exhaustion?level-1:level});}),
      toggleFavorite:guarded(function(_event,target){if(!this.actor.isOwner)throw new Error("Sem permissão.");const item=this.actor.items.get(target.dataset.itemId);if(!item)throw new Error("Conteúdo indisponível.");const favorites=this.actor.system.favorites??[];return this.actor.update({"system.favorites":favorites.includes(item.id)?favorites.filter(id=>id!==item.id):[...favorites,item.id]});}),
      chooseHeaderArt:guarded(function(){if(!this.actor.isOwner)throw new Error("Sem permissão.");return new foundry.applications.apps.FilePicker.implementation({type:"image",current:this.actor.system.appearance.wallpaper,callback:path=>this.actor.update({"system.appearance.wallpaper":path})}).render({force:true});}),
      openFeatureUses:guarded(function(){
        if(this.actor.type==='ship')return;
        const resources=this.actor.system.resources??[],known=learnedHakiSummary(this.actor).filter(talent=>talent.max&&!resources.some(resource=>resource.id===`haki:${talent.id}`));
        const rows=[...resources.map(resource=>({name:resource.name,value:resource.value,max:resource.max})),...known.map(talent=>({name:talent.name,value:talent.remaining,max:talent.max}))];
        return dialog().prompt({window:{title:'Usos de características'},content:`<div class="op-use-summary">${rows.map(resource=>`<div><strong>${escape(resource.name)}</strong><span>${resource.value} / ${resource.max}</span></div>`).join('')||'<p>Nenhuma reserva de usos registrada.</p>'}</div><p class="op-hint">Os usos são registrados ao utilizar a característica e recuperados conforme sua regra de descanso.</p>`,ok:{label:'Fechar',callback:()=>null}});
      }),
      openPowers:guarded(async function(_event,target){if(this.actor.type==="ship")return;const {openHakiTree}=await import('./haki-tree.mjs');return openHakiTree(this.actor,target?.dataset.focus);}),
      selectTab: guarded(function (event, target) {
        const tab = target.dataset.tab;
        if (!SHEET_TABS.some(item=>item.id===tab)) return;
        if ((tab === "crew" || tab === "rooms") && this.actor.type !== "ship") return;
        if (tab === "masteries" && this.actor.type !== "character") return;
        if (tab === "individualities" && this.actor.type !== "character") return;
        if (tab === "creation" && (!game.settings.get("oprpg-native", "creationAssistant") || this.actor.type !== "character")) return;
        this.activeTab = tab;
        this._resetTabScroll=true;
        return this.render({force: true});
      }),
      rollInitiative: guarded(async function(event){
        const mode=resolveRollShortcut(event)??await promptRollMode({title:'Iniciativa',subtitle:'Escolha como realizar esta jogada.'});
        if(!mode)return null;
        return this.actor.rollSheetInitiative({advantage:mode.advantage,disadvantage:mode.disadvantage,sheetToken:issueSheetRollToken()});
      }),
      rollAttribute: guarded(async function (event, target) {
        const attribute=target.dataset.attribute,save=target.dataset.save==="true";
        const label=ATTRIBUTES[attribute]??attribute;
        const choice=resolveRollShortcut(event)??await promptRollMode({title:`${save?"Salvaguarda":"Teste"} de ${label}`,subtitle:"Escolha como realizar esta jogada."});
        if(!choice)return null;
        return this.actor.rollAttribute(attribute,{save,advantage:choice.advantage,disadvantage:choice.disadvantage,sheetToken:issueSheetRollToken()});
      }),
      rollSkill:guarded(async function(event,target){
        const skill=target.dataset.skill;
        const label=SKILLS[skill]?.label??skill;
        const choice=resolveRollShortcut(event)??await promptRollMode({title:label,subtitle:'Escolha como realizar esta jogada de perícia.'});
        if(!choice)return null;
        return this.actor.rollSkill(skill,{advantage:choice.advantage,disadvantage:choice.disadvantage,sheetToken:issueSheetRollToken()});
      }),
      configureResources:guarded(async function(){
        if(!this.actor.isOwner)throw new Error("Sem permissão de edição.");
        const system=this.actor.system;
        const chosen=await dialog().prompt({window:{title:"Configurar PV e PP"},content:`<label>PV máximos<input name="hp" type="number" min="0" value="${system.vitality.max}" required></label><label>PP máximos (vazio: ${this.actor.type==="npc"?"sem máximo informado":"4 × nível"})<input name="pp" type="number" min="0" value="${system.power.maxOverride??""}"></label><label>PV negativos<input name="negative" type="number" min="0" value="${system.vitality.negative}" required></label>`,ok:{callback:(_e,_b,app)=>{const form=app.element.querySelector("form").elements;return {"system.vitality.max":Number(form.hp.value),"system.power.maxOverride":form.pp.value===""?null:Number(form.pp.value),"system.vitality.negative":Number(form.negative.value)};}}});
        if(chosen)await this.actor.update(chosen);
      }),
      useItem:guarded(async function(event,target){
        if(this._using)return;this._using=true;
        try{const item=this.actor.items.get(target?.dataset?.itemId);if(!item?.system.activity)throw new Error("Este conteúdo não possui atividade.");
          const variantId=target?.dataset?.variantId||null;
          const mode=resolveItemClickRollMode(event);
          if(DIRECT_ACTIVITY_TYPES.has(item.type)){
            const result=await activityUseDialog(item,{requestId:foundry.utils.randomID(),...(variantId!==null?{variantId}:{}),advantage:mode.advantage,disadvantage:mode.disadvantage,sheetToken:issueSheetRollToken()});
            if(result?.deliveryError)ui.notifications.warn("Recursos confirmados, mas o cartão falhou. Não repita o uso.");return result;
          }
          const result=await activityUseDialog(item,{requestId:foundry.utils.randomID(),variantId,advantage:mode.advantage,disadvantage:mode.disadvantage,sheetToken:issueSheetRollToken()});
          if(result?.deliveryError)ui.notifications.warn("Recursos confirmados, mas o cartão falhou. Não repita o uso.");return result;
        }finally{this._using=false;}
      }),
      configureSkill:guarded(async function(_event,target){
        if(!this.actor.isOwner)throw new Error("Sem permissão de edição.");
        const id=target.dataset.skill;if(!Object.hasOwn(SKILLS,id))throw new Error("Perícia desconhecida.");
        const skill=this.actor.system.skills[id];
        const options=selectOptions({0.5:"Metade",1:"Normal",1.5:"Uma vez e meia",2:"Dobro"},String(skill.multiplier)).map(option=>`<option value="${option.value}" ${option.selected?"selected":""}>${option.label}</option>`).join("");
        const chosen=await dialog().prompt({window:{title:`Configurar ${SKILLS[id].label}`},content:`<p>Atributo: ${ATTRIBUTES[SKILLS[id].attribute]}. Exaustão entra automaticamente na rolagem.</p><label>Aplicação da proficiência<select name="multiplier">${options}</select></label><label>Bônus da característica<input name="bonus" type="number" value="${skill.bonus}" step="1"></label><label>Bônus total informado pela fonte (vazio: calcular)<input name="override" type="number" value="${skill.override??""}" step="1"></label>`,ok:{callback:(_e,_b,app)=>{const form=app.element.querySelector("form").elements;return {multiplier:Number(form.multiplier.value),bonus:Number(form.bonus.value),override:form.override.value===""?null:Number(form.override.value)};}}});
        if(chosen)await this.actor.update(Object.fromEntries(Object.entries(chosen).map(([key,value])=>[`system.skills.${id}.${key}`,value])));
      }),
      editPortrait:guarded(function(){
        if(!this.actor.isOwner||!this.editMode)throw new Error('Ative a edição da ficha.');
        const token=this.actor.system.appearance.portraitMode==='token',document=token&&this.actor.token?this.actor.token:this.actor,path=token?(this.actor.token?'texture.src':'prototypeToken.texture.src'):'img';
        return new foundry.applications.apps.FilePicker.implementation({type:'image',current:foundry.utils.getProperty(document,path),callback:async value=>{if(!this.actor.isOwner)throw new Error('Sem permissão.');await document.update({[path]:value});}}).render({force:true});
      }),
      togglePortrait:guarded(function(_event,target){if(!this.actor.isOwner)throw new Error("Sem permissão.");const mode=target?.dataset?.mode;const next=mode==='actor'||mode==='token'?mode:(this.actor.system.appearance.portraitMode==="token"?"actor":"token");return this.actor.update({"system.appearance.portraitMode":next});}),
      damage:guarded(async function(){
        const types=Object.entries(DAMAGE_TYPES).map(([id,label])=>`<option value="${id}">${label}</option>`).join("");
        const choice=await amountDialog("Aplicar dano",`<label>Tipo<select name="type">${types}</select></label><label>Redução da fonte<input name="reduction" type="number" min="0" value="0"></label>`);
        if(!choice) return;
        const result=await damageActor(this.actor,{components:[{type:choice.form.elements.type.value,amount:choice.amount,reduction:Number(choice.form.elements.reduction.value)}]});
        ui.notifications.info(`${result.realDamage} de dano após defesas e temporários.`);
      }),
      heal:guarded(async function(){
        const choice=await healingDialog("Recuperar PV / PVT");
        if(!choice)return;
        const {amount,roll,formula}=await evaluateAmountFormula(choice.formula,this.actor);
        const isTemp=choice.target==='temporary';
        if(isTemp)await grantTemporary(this.actor,amount,choice.choice);
        else await healActor(this.actor,amount);
        await postAmountRoll(this.actor,roll,formula,isTemp);
      }),
      temporary:guarded(async function(){
        const choice=await healingDialog("PV temporários",{defaultTarget:'temporary',lockTarget:true});
        if(!choice)return;
        const {amount,roll,formula}=await evaluateAmountFormula(choice.formula,this.actor);
        await grantTemporary(this.actor,amount,choice.choice);
        await postAmountRoll(this.actor,roll,formula,true);
      }),
      hitDie:guarded(async function(){const pools=this.actor.system.hitDice.pools??[];if(pools.length<2)return spendHitDie(this.actor,pools[0]?.faces,{sheetToken:issueSheetRollToken()});const faces=await dialog().prompt({window:{title:"Escolher Dado de Vida"},content:`<label>Tipo<select name="faces">${pools.filter(p=>p.available>0).map(p=>`<option value="${p.faces}">d${p.faces} · ${p.available} disponíveis</option>`).join("")}</select></label>`,ok:{callback:(_e,_b,app)=>Number(app.element.querySelector("form").elements.faces.value)}});if(faces)return spendHitDie(this.actor,faces,{sheetToken:issueSheetRollToken()});}),
      startRest:guarded(function(){return longRestDialog(this.actor);}),
      startShortRest:guarded(function(){return shortRestDialog(this.actor,{sheetSession:issueSheetDialogSession()});}),
      finishShortRest:guarded(async function(){
        return shortRestDialog(this.actor,{sheetSession:issueSheetDialogSession()});
      }),
      finishRest:guarded(function(){return longRestDialog(this.actor);}),
      addResource:guarded(async function(){if(!this.actor.isOwner)throw new Error("Sem permissão.");await this.actor.update({"system.resources":[...this.actor.system.resources.map(r=>({...r})),{id:foundry.utils.randomID(),name:"Novo recurso",value:0,max:0,recovery:"none",source:""}]});}),
      removeResource:guarded(async function(_event,target){
        if(!this.actor.isOwner)throw new Error('Sem permissão.');
        const id=target.dataset.resourceId,resource=this.actor.system.resources.find(value=>value.id===id);if(!resource)throw new Error('Recurso não encontrado. Reabra a ficha.');
        if(!await dialog().confirm({window:{title:'Remover recurso'},content:`<p>Remover ${escape(resource.name)}? A característica de origem permanece e poderá recriar seu recurso.</p>`}))return;
        return actorCommand(this.actor,()=>this.actor.update({'system.resources':this.actor.toObject().system.resources.filter(value=>value.id!==id)}));
      }),
      awardAmbition:guarded(async function(){const choice=await amountDialog("Conceder Pontos de Ambição");if(choice){const result=await awardAmbition(this.actor,choice.amount);ui.notifications.info(`${result.awarded} PA concedidos; ${result.lost} excedentes ao limite.`);}}),
      deleteItem:guarded(async function(event,target){if(!this.actor.isOwner)throw new Error("Sem permissão.");const item=this.actor.items.get(target.dataset.itemId);if(item?.type==='hakiTalent'&&this.actor.system.haki.learned.includes(item.uuid)){const {unlearnHakiTalent}=await import('./haki.mjs');return unlearnHakiTalent(item);}if(item?.type==='training'){const {removeTraining}=await import('./progression-services.mjs');return removeTraining(item);}if(item?.getFlag("oprpg-native","grantReceipt"))throw new Error("Este item pertence a uma escolha de progressão. Confira sua origem na janela de Progressão antes de removê-lo.");if(item&&await dialog().confirm({window:{title:"Remover conteúdo"},content:`<p>Remover ${escape(item.name)} desta ficha?</p>`}))await item.delete();}),
      toggleEquipment:guarded(async function(event,target){
        const item=this.actor.items.get(target.dataset.itemId);if(!item?.isOwner)throw new Error("Sem permissão.");if(!["weapon","equipment"].includes(item.type))throw new Error("Este conteúdo não é equipamento.");
        if(item.type==='weapon'){
          const {swordsmanLevel,cuttingWeapon,swordsmanWielded}=await import('./swordsman-rules.mjs');
          if(swordsmanLevel(this.actor.system)&&cuttingWeapon(item)){
            const {setSwordsmanWielding}=await import('./swordsman-ui.mjs');
            const weapons=swordsmanWielded(this.actor).filter(entry=>entry.item.id!==item.id).map(entry=>({id:entry.item.id,count:entry.count}));
            if(!equippedCount(item))weapons.push({id:item.id,count:1});
            return setSwordsmanWielding(this.actor,{weapons,nearbyHostiles:this.actor.getFlag('oprpg-native','swordsman')?.nearbyHostiles??0});
          }
        }
        return item.update({'system.equipment.equipped':!equippedCount(item)});
      }),
      createEffect:guarded(function(){return effectEditor(this.actor);}),
      editEffect:guarded(async function(_event,target){const effect=await actorEffect(this.actor,target);return effectEditor(effect.parent,effect);}),
      toggleEffect:guarded(async function(_event,target){const effect=await actorEffect(this.actor,target);return effect.update({disabled:!effect.disabled});}),
      deleteEffect:guarded(async function(_event,target){return removeEffect(await actorEffect(this.actor,target));}),
      editDamage:guarded(function(_event,target){return damageEditor(this.actor.items.get(target.dataset.itemId),target.dataset.variantId||null);}),
      editItem: guarded(function (event, target) { return this.actor.items.get(target.dataset.itemId)?.sheet.render({force: true}); }),
      browseInventory:guarded(async function(){if(!this.actor.isOwner)throw new Error("Sem permissão.");const {contentPicker}=await import("./progression-ui.mjs");const {resolveContent}=await import("./progression-services.mjs");const type=await dialog().prompt({window:{title:"Adicionar ao inventário"},content:'<label>Tipo<select name="kind"><option value="weapon">Arma</option><option value="equipment">Equipamento / munição</option></select></label>',ok:{callback:(_e,_b,app)=>app.element.querySelector("form").elements.kind.value}});if(!type)return;const uuid=await contentPicker(type,"Escolher item");if(!uuid)return;const item=await resolveContent(uuid);const data=item.toObject?item.toObject():structuredClone(item);delete data._id;delete data.id;delete data.uuid;delete data.folder;delete data.ownership;await this.actor.createEmbeddedDocuments("Item",[data]);}),
      createItem: guarded(async function (event, target) {
        if (!this.actor.isOwner) throw new Error("Sem permissão de edição.");
        const type = target.dataset.type;
        if (!Object.hasOwn(CATEGORIES, type) || ["species","style"].includes(type)) throw new Error("Raças e estilos são escolhidos no catálogo oficial.");
        if (type === "fruit" && this.actor.type !== "ship" && fruitLocked(this.actor.system) && !isNightChild(this.actor.system)) throw new Error("Este personagem já consumiu sua Akuma no Mi permanentemente e não pode adicionar ou trocar outra.");
        if (type === "legendary" && (!game.user.isGM || this.actor.type !== "npc")) throw new Error("Ações lendárias são configuradas pelo mestre em NPCs nesta versão.");
        const [item] = await this.actor.createEmbeddedDocuments("Item", [{name: `Nova ${CATEGORIES[type]}`, type}]);
        return item.sheet.render({force: true});
      }),
      applySpecies:guarded(async function(){return (await import('./progression-ui.mjs')).chooseOrigin(this.actor,"species");}),

    }
  };
  static PARTS = {body: {template: "systems/oprpg-native/templates/actor-expanded.hbs",templates:["systems/oprpg-native/templates/groups.hbs"], scrollable: [""]}};
  async _onDropItem(event,item) {
    if(!this.actor.isOwner)return null;
    if(item.parent?.uuid===this.actor.uuid)return super._onDropItem(event,item);
    if(this.actor.type==='character'&&['style','species','background','training'].includes(item.type)){
      try{const mod=await import('./progression-ui.mjs');if(item.type==='style')await mod.advanceDialog(this.actor,item.uuid);else if(item.type==='training')await mod.trainingDialog(this.actor,item.uuid);else await mod.chooseOrigin(this.actor,item.type,item.uuid);}catch(error){ui.notifications.error(error.message);}
      return null;
    }
    if(item.type==='fruit'&&this.actor.type!=='ship'){
      const locked=fruitLocked(this.actor.system),night=isNightChild(this.actor.system);
      if(locked&&!night){
        ui.notifications.error('Este personagem já consumiu sua Akuma no Mi permanentemente e não pode trocar nem adicionar outra.');
        return null;
      }
      if(item.flags?.['oprpg-native']?.fruitPreset){
        try{
          if(locked&&night){
            const ok=await dialog().confirm({window:{title:'Consumir nova Akuma no Mi?'},content:`<p><strong>Filho da Noite:</strong> adicionar <strong>${escape(item.name)}</strong> como nova Akuma no Mi consumida permanentemente? Os espaços de poderes da p. 32 continuam compartilhados.</p>`});
            if(!ok)return null;
          }else if(this.actor.system.fruit?.category&&this.actor.system.fruit.category!=='none'){
            const ok=await dialog().confirm({window:{title:'Substituir Akuma no Mi?'},content:`<p>Este personagem já possui o perfil <strong>${escape(this.actor.system.fruit.name||this.actor.system.fruit.category)}</strong>. Aplicar <strong>${escape(item.name)}</strong> mesmo assim?</p>`});
            if(!ok)return null;
          }
          const {applyFruitPreset}=await import('./fruit-services.mjs');
          await applyFruitPreset(this.actor,item);
        }catch(error){ui.notifications.error(error.message);}
        return null;
      }
    }
    return super._onDropItem(event,item);
  }
  async _onRender(context,options) {
    await super._onRender(context,options);
    editToggle(this,context,this.actor.isOwner);
    for(const input of this.element.querySelectorAll('[name="system.vitality.value"],[name="system.power.value"]')){
      const resource=input.name.includes('vitality')?this.actor.system.vitality:this.actor.system.power;
      if(!Number.isFinite(resource?.max))continue;
      if(this.actor.type!=='ship')input.max=String(resource.max);
      else input.removeAttribute('max');
      input.addEventListener('change',()=>{if(input.value!==''&&Number.isFinite(Number(input.value))&&resource.max>0)input.value=String(boundedValue(Number(input.value),resource.max));},{capture:true});
    }
    for(const field of this.element.querySelectorAll('.op-body input:not([data-op-list-control]),.op-body select:not([data-op-list-control]),.op-body textarea:not([data-op-list-control]),.op-sidebar input:not([data-op-list-control]),.op-sidebar select:not([data-op-list-control]),.op-sidebar textarea:not([data-op-list-control])'))field.disabled=!context.editable;
    for(const field of this.element.querySelectorAll('[name="system.haki.shield"],[name^="system.resources."][name$=".value"],[name^="system.resources."][name$=".id"]'))field.disabled=!context.canUse;
    for(const field of this.element.querySelectorAll('[name^="system.resources."][name$=".value"]')){
      const index=Number(field.name.split('.')[2]),maximum=this.actor.system.resources[index]?.max;if(!Number.isFinite(maximum))continue;
      field.addEventListener('change',()=>{if(field.value!==''&&Number.isFinite(Number(field.value)))field.value=String(boundedValue(Number(field.value),maximum));},{capture:true});
    }
    if(!context.canUse)for(const button of this.element.querySelectorAll('.op-body button[data-action],.op-sidebar button[data-action],.op-refsheet-character button[data-action],.op-gl-character button[data-action]'))if(!readOnlyActorActions.has(button.dataset.action))button.disabled=true;
    bindItemLists(this);bindTechniqueList(this);bindInlineFeatureUses(this);
    for(const button of this.element.querySelectorAll('[data-action="rollInitiative"],[data-action="rollAttribute"],[data-action="rollSkill"],[data-action="useItem"]'))button.disabled=!context.canUse;
    for(const portrait of this.element.querySelectorAll('.op-portrait img[data-fallback], .op-npc-portrait img[data-fallback]')) {
      const fallback=()=>{if(portrait.dataset.fallbackUsed)return;portrait.dataset.fallbackUsed="true";portrait.src=portrait.dataset.fallback;};
      portrait.addEventListener("error",fallback,{once:true});
      if(portrait.complete&&!portrait.naturalWidth)fallback();
    }
  }
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.actor.system;
    const numbers=this.actor.type==="ship"?null:actorNumbers(system,this.actor.type);
    const fruitAvailable=hasFruit(system,[...this.actor.items]);
    if(this.activeTab==='fruit'&&!fruitAvailable&&this.actor.type!=='character')this.activeTab='details';
    const showAssistant = game.settings.get("oprpg-native", "creationAssistant") && this.actor.type === "character";
    if ((this.activeTab === "creation" && !showAssistant)||(this.actor.type==="ship"&&!['details','combat','crew','rooms','inventory','effects'].includes(this.activeTab))) this.activeTab = "details";
    const tab = this.activeTab ?? "details";
    const isNpcActor=this.actor.type==="npc";
    const needsGroups=!isNpcActor||tab==="effects";
    const groups=needsGroups?Object.entries(CATEGORIES).filter(([type])=>type!=="species"&&(type!=="legendary"||(game.user.isGM&&isNpcActor))).map(([type,label])=>({type,label,canCreate:!['species','style'].includes(type),allowHomebrewFilter:!['species','style'].includes(type),canAddLibrary:['weapon','equipment','feature','technique','auxiliary','hakiTalent','fruit','personalization'].includes(type),items:this.actor.items.filter(item=>item.type===type).map(item=>({id:item.id,img:contentArtwork(item),name:item.name,needsReview:item.system.rulesReviewed===false,favorite:(system.favorites??[]).includes(item.id),grade:item.type==="technique"?item.system.grade:null,homebrew:item.system.origin==="homebrew",consumable:item.system.equipment?.consumable,trainingProgress:item.type==="training"?(item.system.training?.state==="learned"?"Aprendido":item.system.training?.state==="inProgress"?`Em andamento · ${item.system.training.completedDays}/${item.system.training.requiredDays} dias`:"Não iniciado"):null,inTraining:item.system.training?.state==="inProgress",quantity:item.system.equipment?.quantity,weight:item.system.equipment?.weight,equipped:equippedCount(item)>0,isEquipment:["weapon","equipment"].includes(item.type),isDial:Boolean(item.system.dial?.model),canUse:Boolean(item.system.activity)&&item.system.activity.activation!=="passive",activation:ACTIVATIONS[item.system.activity?.activation],...itemSummary(item,system,[...this.actor.items]),hasDamage:Boolean(item.system.activity?.damageFormula),...damagePreview(item)}))})):[];
    const groupList=types=>groups.filter(group=>types.includes(group.type));
    const summary=sheetSummary(system,[...this.actor.items]);
    if(!isNpcActor)for(const profession of summary.professions)profession.description=await foundry.applications.ux.TextEditor.implementation.enrichHTML(profession.description,{secrets:this.actor.isOwner,relativeTo:this.actor});
    return {...context,...summary,areaEvasionActive:areaEvasionActive(this.actor),learnedHaki:learnedHakiSummary(this.actor), actor: this.actor, system, editable: this.actor.isOwner&&this.editMode!==false, canUse:this.actor.isOwner, isShip:this.actor.type==="ship", isNPC: this.actor.type === "npc", isGM: game.user.isGM,
      canChooseProfessions:true,
      portraitImage:system.appearance?.portraitMode==="token"?(this.actor.token?.texture?.src??this.actor.prototypeToken?.texture?.src??this.actor.img):this.actor.img,
      tokenPortrait:system.appearance?.portraitMode==="token",isCharacter:this.actor.type==="character",
      sidebarCollapsed:Boolean(this.sidebarCollapsed),
      exhaustionLeft:[1,2,3].map(level=>({level,filled:level<=system.exhaustion})),exhaustionRight:[4,5,6].map(level=>({level,filled:level<=system.exhaustion})),
      favorites:this.actor.items.filter(item=>(system.favorites??[]).includes(item.id)).map(item=>({id:item.id,name:item.name,img:item.img,canUse:Boolean(item.system.activity)&&item.system.activity.activation!=="passive"})),
      styleLevels:(system.progression?.styles??[]).map(style=>({...style,name:displayStyleName(style.name)})),hasAutomatedLevels:Boolean(system.progression?.styles?.length),primaryStyleName:displayStyleName(primaryStyle(system)?.name||system.identity?.combatStyle),headerArt:encodeURI(headerImage(system)).replaceAll("'","%27").replaceAll('"',"%22").replaceAll("(","%28").replaceAll(")","%29"),
      initiativeBonus:numbers?.initiative??0,
      signedInitiative:(numbers?.initiative??0)>=0?`+${numbers?.initiative??0}`:String(numbers?.initiative??0),
      initiativeExplanation:numbers?.initiativeBreakdown?[
        `Destreza: ${numbers.initiativeBreakdown.dexterity>=0?'+':''}${numbers.initiativeBreakdown.dexterity}`,
        ...(numbers.initiativeBreakdown.versatility?[`Versatilidade Humana: +${numbers.initiativeBreakdown.versatility}`]:[]),
        ...(numbers.initiativeBreakdown.bonus?[`Bônus em Destreza: ${numbers.initiativeBreakdown.bonus>=0?'+':''}${numbers.initiativeBreakdown.bonus}`]:[]),
        ...(numbers.initiativeBreakdown.exhaustionPenalty?[`Exaustão: −${numbers.initiativeBreakdown.exhaustionPenalty}`]:[]),
        `Total: ${numbers.initiative>=0?'+':''}${numbers.initiative} · Clique para rolar`
      ].join('\n'):'Rolar Iniciativa',
      hitDicePercent:Math.max(0,Math.min(100,100*(system.hitDice?.available??0)/(system.hitDice?.max||1))),healthPercent:Math.max(0,Math.min(100,100*system.vitality.value/(system.vitality.max||1))),powerPercent:system.power?Math.max(0,Math.min(100,100*system.power.value/(system.power.max||1))):0,
      showAssistant, detailsActive: tab === "details", contentActive: tab === "content", creationActive: tab === "creation",
      hasFruit:fruitAvailable,
      compactTechniqueSections:isNpcActor?[]:techniqueSections([...this.actor.items],item=>{
        const selected=activityFor(item);
        const extra=activeItemRules(system,[...this.actor.items]).filter(rule=>rule.kind==='attackBonus'&&(!rule.key||rule.key==='all'||rule.key===item.type||rule.key===item.system.identifier)).reduce((sum,rule)=>sum+rule.value,0);
        const rollTitle=selected.attackBreakdown?.summary?`Origens (${selected.resolution?.kind==='save'?'CD':'Acerto'}): ${selected.attackBreakdown.summary}${selected.attackBreakdown.notes?.length?` · ${selected.attackBreakdown.notes.join(' · ')}`:''}`:'Usar técnica; conferir custos e condições';
        return {...selected,...damagePreview(item),roll:techniqueRollPreview(system,this.actor.type,selected,extra),rollTitle,rollSources:selected.attackBreakdown?.summary??''};
      },system.favorites??[]),
      tabs:SHEET_TABS.filter(item=>(item.id!=='combat'||this.actor.type==='character'||this.actor.type==='ship')&&(item.id!=='masteries'||this.actor.type==='character')&&(item.id!=='individualities'||this.actor.type==='character')&&(item.id!=="fruit"||fruitAvailable||this.actor.type==="character")&&(item.id!=="creation"||showAssistant)&&(item.id!=="crew"&&item.id!=="rooms"||this.actor.type==="ship")&&(this.actor.type!=="ship"||["details","combat","crew","rooms","inventory","effects"].includes(item.id))).map(item=>({...item,active:item.id===tab})),
      active:Object.fromEntries(SHEET_TABS.map(item=>[item.id,item.id===tab])),
      attributes: numbers?['strength','dexterity','constitution','will','wisdom','presence'].map(id=>({id,...numbers.attributes[id],abbreviation:{strength:"FOR",dexterity:"DES",constitution:"CON",wisdom:"SAB",presence:"PRE",will:"VON"}[id]})):[],
      skills:system.skills?Object.entries(SKILLS).map(([id,config])=>({id,...config,...system.skills[id],attribute:skillAttribute(id,system.skills[id])})):[],
      skillGroups:system.skills?['strength','dexterity','constitution','will','wisdom','presence'].map(attribute=>({attribute,label:ATTRIBUTES[attribute],abbreviation:{strength:"FOR",dexterity:"DES",constitution:"CON",wisdom:"SAB",presence:"PRE",will:"VON"}[attribute],skills:Object.entries(SKILLS).filter(([id])=>skillAttribute(id,system.skills[id])===attribute).map(([id,config])=>({id,...config,...system.skills[id],attribute,calculation:summary.skillDetails[id],abbreviation:{strength:"FOR",dexterity:"DES",constitution:"CON",wisdom:"SAB",presence:"PRE",will:"VON"}[attribute]}))})).filter(group=>group.skills.length>0):[],
      checklist: (this.actor.type==="ship"||isNpcActor)?[]:creationChecklist(system),
      inventoryGroups:groupList(["weapon","equipment"]),featureGroups:groupList(["feature","style","species","background","personalization","legendary"]),techniqueGroups:groupList(["technique","auxiliary"]),trainingGroups:groupList(["training"]),professionGroups:groupList(["profession"]),powerGroups:groupList(["hakiTalent"]),fruitGroups:groupList(["fruit"]),
      effects:[...(this.actor.allApplicableEffects?.()??this.actor.effects??[])].map(effect=>({id:effect.id,uuid:effect.uuid,name:effect.name,img:effect.img,disabled:effect.disabled,active:effect.active,editable:effect.isOwner,status:effect.disabled?"Desativado":effect.isSuppressed?"Suprimido / expirado":"Ativo",origin:effect.parent!==this.actor?effect.parent.name:null,duration:effect.isTemporary?effect.duration?.label??"":"Sem duração fixa"})),
      species: isNpcActor?[]:game.items.filter(item => item.type === "species" && item.testUserPermission(game.user, "OBSERVER")).map(item => ({id: item.id, name: item.name, homebrew: item.system.origin === "homebrew"})),
      groups
    };
  }
  _processFormData(event,form,formData) {
    const data=super._processFormData(event,form,formData);
    if(this.actor.system.progression?.styles?.length&&data.system?.progression?.level!==undefined){delete data.system.progression.level;}
    if(data.system?.resources)data.system.resources=mergeResourceEdits(this.actor.toObject().system.resources,data.system.resources);
    return data;
  }
}

export class OPRPGItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  get title(){return `${CATEGORIES[this.item.type]??'Item'}: ${this.item.name}`;}
  static DEFAULT_OPTIONS = {
    classes: ["oprpg-native","op-document-sheet"], tag: "form", position: {width: 610, height: 730}, window: {resizable: true},
    form: {submitOnChange: true, closeOnSubmit: false},
    actions: {
      rollRecharge:guarded(function(){return rechargeItemUses(this.item,{sheetToken:issueSheetRollToken()});}),
      addItemRule:guarded(function(){return configureItemRule(this.item);}),
      editItemRule:guarded(function(_e,target){return configureItemRule(this.item,Number(target.dataset.index));}),
      removeItemRule:guarded(function(_e,target){if(!this.item.isOwner)throw new Error("Sem permissão.");return this.item.update({"system.rules":this.item.toObject().system.rules.filter((_,index)=>index!==Number(target.dataset.index))});}),
      configureRequirements:guarded(function(){return configureRequirements(this.item);}),
      configureStyleProficiencies:guarded(function(){return configureStyleProficiencies(this.item);}),
      addAdvancement:guarded(function(){return configureAdvancement(this.item);}),
      editAdvancement:guarded(function(_event,target){return configureAdvancement(this.item,Number(target.dataset.index));}),
      removeAdvancement:guarded(function(_event,target){if(!this.item.isOwner)throw new Error("Sem permissão.");const steps=this.item.toObject().system.advancements;return this.item.update({"system.advancements":steps.filter((_,index)=>index!==Number(target.dataset.index))});}),
      addTrainingException:guarded(function(){return configureTrainingException(this.item);}),
      editTrainingException:guarded(function(_event,target){return configureTrainingException(this.item,Number(target.dataset.index));}),
      removeTrainingException:guarded(function(_event,target){if(!this.item.isOwner)throw new Error("Sem permissão.");return this.item.update({"system.training.modifiers":this.item.toObject().system.training.modifiers.filter((_,index)=>index!==Number(target.dataset.index))});}),
      toggleEditMode:guarded(function(){if(!this.item.isOwner)return;this.editMode=this.editMode===false;return this.render({force:true});}),
      learnHakiTalent:guarded(function(){return learnHakiTalent(this.item);}),
      selectVariant:guarded(function(event,target){this.selectedVariant=target.dataset.variantId||null;return this.render({force:true});}),
      addVariant:guarded(async function(){
        if(!this.item.isOwner||!this.item.system.activity)throw new Error("Sem permissão ou atividade.");
        const source=this.item.toObject().system;const id=foundry.utils.randomID();
        await this.item.update({"system.variants":[...(source.variants??[]),{id,name:"Nova alternativa",activity:source.activity,resolution:source.resolution}]});
        this.selectedVariant=id;
        this.activityDrawerOpen=true;
        this.activeDrawerSection='tempo';
        return this.render({force:true});
      }),
      removeVariant:guarded(async function(_event,target){
        const targetId=target?.dataset?.variantId||this.selectedVariant;
        if(!this.item.isOwner||!targetId)return;
        if(await dialog().confirm({window:{title:"Remover alternativa"},content:"<p>Remover esta atividade alternativa?</p>"})){
          await this.item.update({"system.variants":this.item.toObject().system.variants.filter(variant=>variant.id!==targetId)});
          this.selectedVariant=null;
          this.activityDrawerOpen=false;
          return this.render({force:true});
        }
      }),
      useActivity:guarded(async function(event,target){if(this._using)return;this._using=true;try{const rawVariant=target?.dataset.variantId;const hasExplicitVariant=Boolean(rawVariant);const variantId=hasExplicitVariant?rawVariant:this.selectedVariant;const mode=resolveItemClickRollMode(event);if(DIRECT_ACTIVITY_TYPES.has(this.item.type)){const result=await activityUseDialog(this.item,{requestId:foundry.utils.randomID(),variantId:variantId||undefined,advantage:mode.advantage,disadvantage:mode.disadvantage,sheetToken:issueSheetRollToken()});if(result?.deliveryError)ui.notifications.warn("Recursos confirmados, mas o cartão falhou. Não repita o uso para tentar reenviar o cartão.");return result;}const resolvedVariant=variantId||null;const result=await activityUseDialog(this.item,{requestId:foundry.utils.randomID(),variantId:resolvedVariant,advantage:mode.advantage,disadvantage:mode.disadvantage,sheetToken:issueSheetRollToken()});if(result?.deliveryError)ui.notifications.warn("Recursos confirmados, mas o cartão falhou. Não repita o uso para tentar reenviar o cartão.");return result;}finally{this._using=false;}}),
      configureUse:guarded(function(_event,target){return activityUseDialog(this.item,{saveOnly:true,variantId:target?.dataset.variantId!==undefined?(target.dataset.variantId||null):this.selectedVariant});}),
      useWithOptions:guarded(function(){return activityUseDialog(this.item,{configure:true,variantId:this.selectedVariant,sheetToken:issueSheetRollToken()});}),
      editDamage:guarded(function(){return damageEditor(this.item,this.selectedVariant);}),
      viewImage:guarded(function(){
        const Popout=foundry.applications?.apps?.ImagePopout??globalThis.ImagePopout;
        if(!Popout)return;
        return new Popout({src:this.item.img||'icons/svg/item-bag.svg',uuid:this.item.uuid,window:{title:this.item.name}}).render({force:true});
      }),
    }

  };
  _getHeaderControls(){
    const controls=super._getHeaderControls?.()??[];
    if(this.item?.img&&!controls.some(c=>c.action==='viewImage')){
      controls.push({icon:'fa-solid fa-image',label:'Ver imagem',action:'viewImage'});
    }
    return controls;
  }
  static PARTS = {body: {template: "systems/oprpg-native/templates/item.hbs", scrollable: [""]}};
  async _onRender(context,options){
    await super._onRender(context,options);
    editToggle(this,context,this.item.isOwner&&(!['species','style'].includes(this.item.type)||canEditTableContent(this.item)));
    for(const field of this.element.querySelectorAll('.op-body input,.op-body select,.op-body textarea,.op-cmd-drawer-panel input,.op-cmd-drawer-panel select,.op-cmd-drawer-panel textarea'))field.disabled=!context.editable;
    if(!this.item.isOwner)for(const button of this.element.querySelectorAll('.op-body button[data-action],.op-cmd-drawer-panel button[data-action]'))if(!readOnlyItemActions.has(button.dataset.action))button.disabled=true;
    if(context.isOfficialHaki)for(const field of this.element.querySelectorAll('[name="system.hakiTalent.focus"],[name="system.hakiTalent.cost"],[name="system.hakiTalent.minimumStage"]'))field.disabled=true;
    if(this.item.type==='weapon'){
      const root=this.element;
      const syncWeaponUI=()=>{
        const expId=root.querySelector('[name="system.weapon.expertiseId"]')?.value??'';
        const customBox=root.querySelector('[data-weapon-expertise-custom]');
        if(customBox)customBox.hidden=expId!=='';
        const isVersatile=Boolean(root.querySelector('[name="weaponProp.versatile"]')?.checked);
        const versRow=root.querySelector('[data-weapon-versatile-row]');
        if(versRow)versRow.hidden=!isVersatile;
        const isFormula=Boolean(root.querySelector('[name="system.weapon.customFormula"]')?.checked);
        const quickBox=root.querySelector('[data-weapon-quick-damage]');
        const formulaBox=root.querySelector('[data-weapon-formula-row]');
        if(quickBox)quickBox.hidden=isFormula;
        if(formulaBox)formulaBox.hidden=!isFormula;
        const maxUses=Number(root.querySelector('[name="weaponUsesMax"]')?.value??0);
        const recRow=root.querySelector('[data-weapon-uses-recovery]');
        if(recRow)recRow.hidden=!(maxUses>0);
        const isAmmo=Boolean(root.querySelector('[name="weaponProp.ammunition"]')?.checked);
        const ammoRow=root.querySelector('[data-weapon-ammo-row]');
        if(ammoRow)ammoRow.hidden=!isAmmo;
      };
      root.addEventListener('change',syncWeaponUI);
      syncWeaponUI();
    }
  }
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const source=this.item.toObject().system;
    const variantIndex=source.variants?.findIndex(variant=>variant.id===this.selectedVariant)??-1;
    if(variantIndex<0)this.selectedVariant=null;
    const selected=source.activity?(variantIndex<0?{activity:source.activity,resolution:source.resolution}:source.variants[variantIndex]):null;
    const system={...source,activity:selected?.activity??source.activity,resolution:selected?.resolution??source.resolution};
    if(this.item.type==='weapon')system.equipment={...source.equipment,equipped:equippedCount(this.item)>0};
    if(this.item.type==='hakiTalent')system.hakiTalent=hakiTalentConfig(this.item);
    const damage=system.activity?.damageFormula?(this.item.actor?damagePreview(this.item,this.selectedVariant).damage:system.activity.damageFormula+' · '+(DAMAGE_TYPES[system.resolution?.damageType]??'')):'';
    const descriptionFacts=[{label:system.resolution?.kind==='healing'?(system.resolution.healingType==='temporary'?'Cura (PVT)':'Cura (PV)'):'Dano',value:damage},...(system.activity?.activation!=='passive'?[{label:'Ativação',value:ACTIVATIONS[system.activity?.activation]}]:[]),{label:'PP base',value:system.activity?.powerCost>0?String(system.activity.powerCost):''},{label:'Alcance',value:system.weapon?.properties?.includes(system.activity?.range)?'':system.activity?.range},{label:'Duração',value:system.activity?.duration},{label:'Propriedades',value:system.weapon?.properties?.join(' · ')}].filter(row=>row.value&&row.value!=='—');
    const canSetSecondarySave=['technique','auxiliary'].includes(this.item.type)&&system.resolution?.kind==='attack';
    const preset=this.item.flags?.['oprpg-native'];
    const defaultSave=preset?.swordsmanProfiles?.[this.selectedVariant??'primary']?.resolution?.secondarySaveAttribute??(!this.selectedVariant&&preset?.bookTechnique?.resolution?.secondarySaveAttribute);
    const secondary=system.resolution?.secondarySaveAttribute??'auto';
    const hasSecondarySave=canSetSecondarySave&&(secondary==='auto'?Boolean(defaultSave):secondary!=='none');
    const secondarySaveAttributes=canSetSecondarySave?selectOptions({auto:defaultSave?'Padrão · '+ATTRIBUTES[defaultSave]:'Padrão da técnica',none:'Nenhuma',...ATTRIBUTES},secondary):null;
    const selectedWeaponExpertise=this.item.type==='weapon'?resolveWeaponExpertise(this.item,this.item.actor):null;
    const currentExpertiseId=String(system.weapon?.expertiseId??'');
    const weaponExpertiseOptions=WEAPON_EXPERTISE_OPTIONS.map(option=>({
      ...option,
      label:option.value===''?'Personalizada / Automática':option.label,
      selected:option.value===currentExpertiseId
    }));
    let weaponDetails=null;
    if(this.item.type==='weapon'){
      const props=weaponProperties(this.item);
      const flags=weaponPropertyFlags(this.item);
      const currentType=resolveWeaponTypeValue(this.item);
      const typeOptions=WEAPON_TYPE_OPTIONS.map(opt=>({...opt,selected:opt.value===currentType}));
      const currentProf=resolveWeaponProficiencyValue(this.item);
      const actorProfState=this.item.actor?weaponProficient(this.item.actor,this.item):null;
      const proficiencyOptions=WEAPON_PROFICIENCY_OPTIONS.map(opt=>({...opt,selected:opt.value===currentProf}));
      const ranges=effectiveWeaponRanges(this.item);
      const rangeUnitOptions=Object.entries(WEAPON_RANGE_UNITS).map(([value,label])=>({value,label,selected:value===ranges.unit}));
      const dmgView=parseWeaponDamageQuickView(source.activity?.damageFormula??'',Boolean(source.weapon?.customFormula));
      const dieOptions=WEAPON_DIE_OPTIONS.map(opt=>({...opt,selected:opt.value===dmgView.faces}));
      const useStatus=this.item.actor?featureUseStatus(this.item,this.item.actor):featureUseStatus(this.item,null);
      const usesMax=useStatus?.max??Math.max(0,Math.trunc(Number(source.uses?.max??0)));
      const usesAvailable=useStatus?.value??Math.min(usesMax,Math.max(0,Math.trunc(Number(source.uses?.value??usesMax))));
      const usesSpent=usesMax>0?Math.max(0,usesMax-usesAvailable):0;
      const activeAttr=this.item.actor?resolveWeaponAttribute(this.item,this.item.actor):null;
      const activeMod=activeAttr&&this.item.actor?.system?.attributes?.[activeAttr]?.modifier;
      const finesseActiveHint=props.finesse&&activeAttr
        ?`Acuidade ativa: usando ${ATTRIBUTES[activeAttr]} (${activeMod>=0?'+':''}${activeMod})`
        :(props.finesse?'Acuidade ativa: usará automaticamente o maior entre Força e Destreza ao equipar na ficha.':'');
      weaponDetails={
        typeOptions,
        proficiencyOptions,
        actorProficientLabel:actorProfState===true?'Proficiente na ficha':actorProfState===false?'Não proficiente na ficha':'',
        isStyleProficiency:currentProf==='style',
        isCustomExpertise:currentExpertiseId==='',
        finesseActiveHint,
        properties:WEAPON_PROPERTY_LIST.map(entry=>({...entry,checked:Boolean(flags[entry.key])})),
        normalRange:ranges.normal,
        maximumRange:ranges.max,
        rangeUnitOptions,
        customFormula:dmgView.customFormula,
        damageCount:dmgView.count,
        dieOptions,
        damageBonus:dmgView.bonus,
        damageFormula:source.activity?.damageFormula??'',
        versatileVisible:props.hasVersatile,
        versatileDamage:source.weapon?.versatileDamage||(props.hasVersatile?(props.versatile||'1d8'):'1d8'),
        hasAmmunition:flags.ammunition,
        usesSpent,
        usesMax,
        usesHasLimit:usesMax>0
      };
    }
    return {...context, item: this.item,itemImage:contentArtwork(this.item), system, editable: this.item.isOwner&&this.editMode!==false, category: CATEGORIES[this.item.type],
      isWeapon: this.item.type === 'weapon', weaponExpertiseOptions, selectedWeaponExpertise, weaponDetails,
      descriptionFacts,secondarySaveAttributes,showSaveDC:system.resolution?.kind==='save'||hasSecondarySave,
      itemRules:(source.rules??[]).map((rule,index)=>({...rule,index,kindLabel:RULE_KINDS[rule.kind]??rule.kind,keyLabel:ATTRIBUTES[rule.key]??SKILLS[rule.key]?.label??DAMAGE_TYPES[rule.key]??rule.key})),isTraining:this.item.type==="training",hasAdvancement:["species","style","background","training","feature"].includes(this.item.type),advancementSteps:(source.advancements??[]).map((step,index)=>({...step,index,scopeLabel:step.scope==="character"?"personagem":"estilo"})),trainingExceptions:(source.training?.modifiers??[]).map((rule,index)=>({...rule,index,name:rule.target})),
      isSpecies: this.item.type === "species", isTechnique: this.item.type === "technique", hasActivity: Boolean(system.activity),
      isHakiTalent:this.item.type==="hakiTalent",isOfficialHaki:this.item.type==="hakiTalent"&&system.hakiTalent!==source.hakiTalent,hakiFocus:selectOptions({armament:"Armamento",observation:"Observação",king:"Rei"},system.hakiTalent?.focus),hakiStages:selectOptions({Latente:"Latente",Inexperiente:"Inexperiente",Treinado:"Treinado",Perito:"Perito"},system.hakiTalent?.minimumStage),
      styleProficiency:system.activity?.proficiencyMode==="style",ammunitionOptions:(this.item.actor?.items??[]).filter(item=>["equipment","weapon"].includes(item.type)).map(item=>({id:item.id,name:item.name,selected:item.id===system.activity?.ammunitionItem})),canRoll: Boolean(this.item.actor?.isOwner && system.activity && system.activity.activation!=="passive"),isProgression:this.item.type==="style",isWithoutProfession:this.item.system.identifier==="sem-profissao",isProfession:this.item.type==="profession",isEquipment:["weapon","equipment"].includes(this.item.type),
      professionRanks:selectOptions({professional:"Profissional",specialist:"Especialista",master:"Mestre",grandMaster:"Grão-Mestre"},system.profession?.rank),
      activityPath:variantIndex<0?"system.activity":`system.variants.${variantIndex}.activity`,resolutionPath:variantIndex<0?"system.resolution":`system.variants.${variantIndex}.resolution`,
      variants:(source.variants??[]).map(variant=>({id:variant.id,name:variant.name,selected:variant.id===this.selectedVariant})),hasSelectedVariant:variantIndex>=0,
      variantNamePath:`system.variants.${variantIndex}.name`,variantLabel:variantIndex>=0?source.variants[variantIndex].name:"",
      resolutionKinds:selectOptions({attack:hasSecondarySave?"Ataque + salvaguarda":"Ataque",save:"Impor salvaguarda",healing:"Cura",utility:"Utilitária / passiva"},system.resolution?.kind),
      saveAttributes:selectOptions(ATTRIBUTES,system.resolution?.saveAttribute),saveOutcomes:selectOptions({none:"Sem dano no sucesso",half:"Metade do dano no sucesso"},system.resolution?.onSave),
      rechargeThresholds:[4,5,6].map(value=>({value,label:value===6?'6':value+'+',selected:value===system.uses?.rechargeThreshold})),
      recoveries:selectOptions(RECOVERY_OPTIONS,system.uses?.recovery),isIntervalRecovery:system.uses?.recovery==='interval',isDiceRecharge:system.uses?.recovery==='recharge',intervalUnits:selectOptions({seconds:'Segundos',minutes:'Minutos',hours:'Horas',days:'Dias'},system.uses?.intervalUnit),
      origins: optionsList(system.origin),
      damageTypes:selectOptions(DAMAGE_TYPES,system.resolution?.damageType),
      attributes: selectOptions(ATTRIBUTES, system.activity?.attribute), activations: selectOptions(ACTIVATIONS, system.activity?.activation)};
  }
  _processFormData(event,form,formData){
    const data=super._processFormData(event,form,formData);
    if(this.item?.type==='weapon'&&data.system?.weapon?.expertiseId!==undefined){
      const prevId=String(this.item.system?.weapon?.expertiseId??'');
      const nextId=String(data.system.weapon.expertiseId??'');
      if(nextId!==prevId){
        if(nextId==='none')data.system.weapon.expertise='';
        else if(WEAPON_EXPERTISES[nextId])data.system.weapon.expertise=WEAPON_EXPERTISES[nextId].description;
      }
    }
    const isWeaponQuickSubmit=this.item?.type==='weapon'&&(data.weaponTypeSelect!==undefined||data.weaponProficiencySelect!==undefined||data.weaponProp!==undefined||data.weaponDamageFaces!==undefined||data.weaponUsesMax!==undefined);
    if(isWeaponQuickSubmit){
      const current=this.item.toObject?.().system??this.item.system??{};
      data.system??={};data.system.weapon??={};data.system.activity??={};data.system.resolution??={};data.system.uses??={};
      const prevFlags=weaponPropertyFlags(this.item);
      const flags={};
      for(const entry of WEAPON_PROPERTY_LIST){
        flags[entry.key]=data.weaponProp!==undefined?Boolean(data.weaponProp?.[entry.key]):Boolean(prevFlags[entry.key]);
      }
      if(data.weaponTypeSelect!==undefined){
        const typeSpec=[...WEAPON_TYPE_OPTIONS,{value:'corporal',category:'unarmed',ranged:false}].find(opt=>opt.value===data.weaponTypeSelect);
        const existingTags=(current.tags??[]).filter(t=>!t.startsWith('weaponCategory:'));
        data.system.tags=typeSpec?.category?[...existingTags,`weaponCategory:${typeSpec.category}`]:existingTags;
        if(typeSpec){
          const prevType=resolveWeaponTypeValue(this.item);
          data.system.weapon.combatRange=typeSpec.ranged?'ranged':'melee';
          if(typeSpec.value!==prevType&&typeSpec.ranged&&!flags.distance&&!flags.throwing)flags.distance=true;
          if(typeSpec.value!==prevType&&typeSpec.value==='armas-de-fogo'&&!flags.ammunition)flags.ammunition=true;
        }
      }
      if(data.weaponProficiencySelect!==undefined){
        if(data.weaponProficiencySelect==='style'){
          data.system.activity.proficiencyMode='style';
          data.system.activity.proficient=Boolean(this.item.actor?weaponProficient(this.item.actor,{...this.item,system:{...current,tags:data.system.tags??current.tags}}):false);
        }else{
          data.system.activity.proficiencyMode='manual';
          data.system.activity.proficient=data.weaponProficiencySelect==='proficient';
        }
      }
      let versatileDmg=String(data.system.weapon.versatileDamage??current.weapon?.versatileDamage??'').trim();
      if(flags.versatile&&!versatileDmg)versatileDmg='1d8';
      if(!flags.versatile)versatileDmg='';
      data.system.weapon.versatileDamage=versatileDmg;
      data.system.weapon.reload=Boolean(flags.reload);
      data.system.weapon.properties=serializeWeaponProperties(flags,versatileDmg);
      if(flags.ammunition&&!(Number(data.system.activity.ammunitionCost??current.activity?.ammunitionCost)>0)){
        data.system.activity.ammunitionCost=1;
      }else if(!flags.ammunition&&data.weaponProp!==undefined){
        data.system.activity.ammunitionCost=0;
      }
      const nRange=Math.max(0,Number(data.system.weapon.normalRange??current.weapon?.normalRange??0)||0);
      const mRange=Math.max(0,Number(data.system.weapon.maximumRange??current.weapon?.maximumRange??0)||0);
      const rUnit=Object.hasOwn(WEAPON_RANGE_UNITS,data.system.weapon.rangeUnit)?data.system.weapon.rangeUnit:(current.weapon?.rangeUnit||'m');
      data.system.weapon.normalRange=nRange;
      data.system.weapon.maximumRange=mRange;
      data.system.weapon.rangeUnit=rUnit;
      const useCustomFormula=data.system.weapon.customFormula!==undefined?Boolean(data.system.weapon.customFormula):Boolean(current.weapon?.customFormula);
      data.system.weapon.customFormula=useCustomFormula;
      if(!useCustomFormula&&data.weaponDamageFaces!==undefined){
        const built=buildWeaponQuickDamageFormula({count:data.weaponDamageCount??1,faces:data.weaponDamageFaces,bonus:data.weaponDamageBonus??''});
        try{
          const rollData=this.item.actor?.getRollData?.()??{for:0,des:0,con:0,sab:0,von:0,pre:0,nivel:1,prof:2,attributes:{strength:{modifier:0},dexterity:{modifier:0},constitution:{modifier:0},wisdom:{modifier:0},presence:{modifier:0},will:{modifier:0}}};
          validateDamageFormula(built,rollData);
          data.system.activity.damageFormula=built;
        }catch{}
      }
      if(!current.activity?.activation||current.activity.activation==='passive'){
        data.system.activity.activation='action';
      }
      data.system.resolution.addAttributeToAttack=true;
      data.system.resolution.addAttributeToDamage=true;
      const projected={
        ...this.item,
        system:{
          ...current,
          tags:data.system.tags??current.tags,
          weapon:{...current.weapon,...data.system.weapon}
        }
      };
      data.system.activity.range=formatWeaponRangeLabel(projected);
      if(data.weaponUsesMax!==undefined||data.weaponUsesSpent!==undefined){
        const maxUses=Math.max(0,Math.trunc(Number(data.weaponUsesMax??current.uses?.max??0)||0));
        const spent=Math.min(maxUses,Math.max(0,Math.trunc(Number(data.weaponUsesSpent??0)||0)));
        data.system.uses.max=maxUses;
        data.system.uses.value=Math.max(0,maxUses-spent);
      }
      delete data.weaponTypeSelect;
      delete data.weaponProficiencySelect;
      delete data.weaponProp;
      delete data.weaponDamageCount;
      delete data.weaponDamageFaces;
      delete data.weaponDamageBonus;
      delete data.weaponUsesMax;
      delete data.weaponUsesSpent;
    }
    if(data.system?.variants&&!Array.isArray(data.system.variants)){
      const variants=this.item.toObject().system.variants;
      for(const [index,delta]of Object.entries(data.system.variants)){
        if(!/^\d+$/.test(index)||!variants[Number(index)])throw new Error("Índice de alternativa inválido.");
        variants[Number(index)]=foundry.utils.mergeObject(variants[Number(index)],delta,{inplace:false});
      }
      data.system.variants=variants;
    }
    return data;
  }
}
function optionsList(selected) { return selectOptions({homebrew: "Homebrew / Personalizado", official: "Referência oficial"}, selected); }
