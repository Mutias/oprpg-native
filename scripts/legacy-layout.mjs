import {OPRPGActorSheet} from './sheets.mjs';
const HAKI_TREE_ACTION_NAMES=['hakiAdditional','openHakiControls','hakiFocus','hakiNode','hakiClose','hakiBuy','hakiRemove','hakiManage','hakiZoom','hakiInspect','hakiFit'];
const HAKI_TREE_LAZY_ACTIONS=Object.fromEntries(HAKI_TREE_ACTION_NAMES.map(name=>[name,async function(...args){const {HAKI_TREE_ACTIONS}=await import('./haki-tree.mjs');return HAKI_TREE_ACTIONS[name].apply(this,args);}]));
import {expandedConfigurationActions} from './expanded-config-ui.mjs';
import {legacyConfigurationActions} from './legacy-config-ui.mjs';
import {combatContext} from './combat-rules.mjs';
import {movementCounter} from './mechanics.mjs';
import {primaryStyle,displayStyleName} from './advancement.mjs';
import {referenceSheetContext,bindReferenceLists} from './presentation/reference-sheet.mjs';
import {trainingListContext,bindTrainingList,startCatalogTraining,removeCatalogTraining,setTrainingSubtab,addAdditionalTrainingFromSheet,removeAdditionalTrainingFromSheet,openAdditionalTrainingDialog} from './presentation/training-list.mjs';
import {bindMasteryTab} from './mastery-ui.mjs';
import {individualitySheetContext,INDIVIDUALITY_SHEET_ACTIONS} from './presentation/individuality-sheet.mjs';
import {fruitSheetContext,setFruitChoice,createFruitContent,FRUIT_SHEET_ACTIONS,bindFruitList} from './presentation/fruit-sheet.mjs';
export class OriginalLayoutActorSheet extends OPRPGActorSheet {
  static DEFAULT_OPTIONS = {classes:['oprpg-native','op-document-sheet','oprpg-legacy','sheet','actor','character'],position:{width:1320,height:900},actions:{...legacyConfigurationActions,...expandedConfigurationActions}};
  static PARTS = {body:{template:'systems/oprpg-native/templates/legacy/character.hbs',templates:['systems/oprpg-native/templates/groups.hbs','systems/oprpg-native/templates/legacy/haki-tree.hbs','systems/oprpg-native/templates/legacy/techniques.hbs','systems/oprpg-native/templates/legacy/header.hbs','systems/oprpg-native/templates/legacy/sidebar.hbs','systems/oprpg-native/templates/legacy/abilities.hbs','systems/oprpg-native/templates/legacy/attribute-rack.hbs','systems/oprpg-native/templates/legacy/attribute.hbs','systems/oprpg-native/templates/legacy/details.hbs',...['top','sidebar','stats','cards','summary','features','equipment','class-controls'].map(name=>`systems/oprpg-native/templates/legacy/reference-${name}.hbs`)],scrollable:['.tab-body','.sidebar','.op-refsheet-sidebar']}};
  async _prepareContext(options) {return prepareCharacterContext(this,options);}
  async _onRender(context,options) {
    await super._onRender(context,options);
    if(this._resetTabScroll||!this._tabScrollInitialized){const body=this.element.querySelector('.tab-body');if(body)body.scrollTop=0;this._resetTabScroll=false;this._tabScrollInitialized=true;}
    for(const field of this.element.querySelectorAll('.legacy-character input:not([data-op-list-control]),.legacy-character select:not([data-op-list-control]),.legacy-character textarea'))field.disabled=!context.editable||field.dataset.derived==='true';
    for(const field of this.element.querySelectorAll('[name="system.vitality.value"],[name="system.power.value"],[name="system.haki.shield"]'))field.disabled=!context.canUse;
    for(const field of this.element.querySelectorAll('[name^="system.resources."][name$=".value"],[name^="system.resources."][name$=".id"]'))field.disabled=!context.canUse;
    for(const button of this.element.querySelectorAll('[data-action="rollInitiative"],[data-action="rollAttribute"],[data-action="rollSkill"],[data-action="useItem"]'))button.disabled=!context.canUse;
  }
}

export async function prepareCharacterContext(sheet,options){
    if(sheet.editMode===undefined)sheet.editMode=false;
    const context=await OPRPGActorSheet.prototype._prepareContext.call(sheet,options);
    const style=primaryStyle(sheet.actor.system);
    context.headerStyleLabel=style?`${displayStyleName(style.name)} ${style.levels}`:context.primaryStyleName?`${context.primaryStyleName} ${sheet.actor.system.progression.level}`:'';
    const raw=sheet.actor.toObject?.().system??sheet.actor.system.toObject?.()??sheet.actor.system;
    context.portraitFit=sheet.actor.getFlag?.('oprpg-native','portraitFit')??'contain';
    context.movementBaseInput=raw.movement?.distance??0;
    context.defenseBaseInput=raw.defense?.rating??10;
    let movementContext=null;
    try{movementContext=combatContext(game.combat,sheet.actor);}catch{}
    context.movementTurn=movementCounter(sheet.actor.system.combat.state,{context:movementContext,speeds:sheet.actor.system.movementModes});
    context.movementInCombat=Boolean(movementContext);
    context.sheetUid=String(sheet.id||sheet.actor?.id||'sheet').replace(/[^a-zA-Z0-9_-]/g,'');
    context.attributes=context.attributes.map(attribute=>({...attribute,baseInput:raw.attributes?.[attribute.id]?.base??attribute.base,manualProficient:Boolean(raw.attributes?.[attribute.id]?.saveProficient),grantedProficiency:attribute.saveProficient&&!raw.attributes?.[attribute.id]?.saveProficient,signedSaveTotal:attribute.saveTotal>=0?`+${attribute.saveTotal}`:String(attribute.saveTotal),isSaveProficient:Boolean(attribute.saveProficient||raw.attributes?.[attribute.id]?.saveProficient)}));
    context.skillGroups=context.skillGroups.map(group=>({...group,skills:group.skills.map(skill=>({...skill,manualProficient:Boolean(raw.skills?.[skill.id]?.proficient),grantedProficiency:skill.proficient&&!raw.skills?.[skill.id]?.proficient}))}));
    context.legacyTopAttributes=context.attributes.slice(0,3);context.legacyBottomAttributes=context.attributes.slice(3);
    if(sheet.actor.type==='character'){Object.assign(context,referenceSheetContext(context,sheet.actor));if(context.active.powers){const {hakiTreeContext}=await import('./haki-tree.mjs');context.referenceHaki=hakiTreeContext(sheet.actor,sheet.hakiFocus??'armament',sheet.hakiSelected,sheet.id);}if(context.active.training)context.trainingCatalog=await trainingListContext(sheet);if(context.active.individualities)context.individualitiesSheet=await individualitySheetContext(sheet.actor);if(context.active.fruit)context.fruitSheet=await fruitSheetContext(sheet.actor,[...context.referenceEquipment,...context.referenceTechniques,...context.referenceFeatureGroups.flatMap(group=>group.items),...context.referenceFruit],sheet);}
    if(context.active.professions){const {professionListContext}=await import('./presentation/profession-list.mjs');context.professionCatalog=await professionListContext(sheet);}
    return context;
  }

export const REFERENCE_SHEET_ACTIONS={...legacyConfigurationActions,...expandedConfigurationActions,...HAKI_TREE_LAZY_ACTIONS,...FRUIT_SHEET_ACTIONS,...INDIVIDUALITY_SHEET_ACTIONS,trainingSubtab:function(_event,target){return setTrainingSubtab(this,target.dataset.subtab);},addAdditionalTraining:async function(_event,target){try{return await addAdditionalTrainingFromSheet(this,target);}catch(error){ui.notifications.error(error.message);}},removeAdditionalTraining:async function(_event,target){try{return await removeAdditionalTrainingFromSheet(this,target);}catch(error){ui.notifications.error(error.message);}},trainingAdditional:async function(){try{return await openAdditionalTrainingDialog(this);}catch(error){ui.notifications.error(error.message);}},removeCatalogTraining:async function(_event,target){try{return await removeCatalogTraining(this,target);}catch(error){ui.notifications.error(error.message);}},startCatalogTraining:async function(_event,target){try{return await startCatalogTraining(this,target);}catch(error){ui.notifications.error(error.message);}},setFruitCategory:async function(_event,target){try{return await setFruitChoice(this.actor,{category:target.dataset.category});}catch(error){ui.notifications.error(error.message);}},setFruitForm:async function(_event,target){try{return await setFruitChoice(this.actor,{form:target.dataset.form});}catch(error){ui.notifications.error(error.message);}},createFruitContent:async function(_event,target){try{return await createFruitContent(this.actor,target.dataset);}catch(error){ui.notifications.error(error.message);}},openPowers:async function(event,target){this.activeTab='powers';const {HAKI_TREE_ACTIONS}=await import('./haki-tree.mjs');return HAKI_TREE_ACTIONS.hakiFocus.call(this,event,{dataset:{focus:target?.dataset.focus??this.hakiFocus??'armament'}});}};

export class ReferenceActorSheet extends OPRPGActorSheet {
  async close(options){this._referenceListObserver?.disconnect();this._hakiResizeObserver?.disconnect();this._professionController?.abort();return super.close(options);}
  static DEFAULT_OPTIONS={classes:['op-reference','sheet','actor','character'],position:{width:1500,height:980},actions:REFERENCE_SHEET_ACTIONS};
  static PARTS={body:{...OriginalLayoutActorSheet.PARTS.body,templates:[...OriginalLayoutActorSheet.PARTS.body.templates,'systems/oprpg-native/templates/grandline/imperial-attributes.hbs','systems/oprpg-native/templates/legacy/masteries.hbs','systems/oprpg-native/templates/legacy/individualities.hbs','systems/oprpg-native/templates/legacy/training.hbs','systems/oprpg-native/templates/legacy/fruit.hbs','systems/oprpg-native/templates/legacy/professions.hbs'],scrollable:['.op-refsheet-tabs','.op-refsheet-sidebar','.op-refsheet-skills','.op-refsheet-preview-list','.op-haki-viewport','.op-haki-inspector','.op-professions-available','.op-professions-learned','.op-professions-features','.op-professions-rule','.op-fruit-rule','.op-mastery-nav','.op-mastery-detail']}};
  async _prepareContext(options){return prepareCharacterContext(this,options);}
  _preSyncPartState(partId,newElement,priorElement,state){
    super._preSyncPartState(partId,newElement,priorElement,state);
    for(const list of priorElement.querySelectorAll('[data-feature-scroll]'))state.scrollPositions.push([`[data-feature-scroll="${CSS.escape(list.dataset.featureScroll)}"]`,list.scrollTop,list.scrollLeft]);
  }
  _syncPartState(partId,newElement,priorElement,state){
    // Open disclosures before core restores focus and scroll to avoid clamping the saved position.
    for(const details of newElement.querySelectorAll('details[data-sync]')){
      const open=state.details?.[details.dataset.sync];if(open!==undefined)details.open=open;
    }
    super._syncPartState(partId,newElement,priorElement,state);
    if(this._resetTabScroll){const body=newElement.querySelector('.op-refsheet-tabs');if(body)body.scrollTop=0;this._resetTabScroll=false;}
  }
  async _onRender(context,options){
    await super._onRender(context,options);
    for(const field of this.element.querySelectorAll('.op-refsheet-character input:not([data-op-list-control]),.op-refsheet-character select:not([data-op-list-control]),.op-refsheet-character textarea'))field.disabled=!context.editable||field.dataset.derived==='true';
    for(const field of this.element.querySelectorAll('[name="system.vitality.value"],[name="system.power.value"],[name="system.haki.shield"]'))field.disabled=!context.canUse;
    for(const field of this.element.querySelectorAll('[name^="system.resources."][name$=".value"],[name^="system.resources."][name$=".id"]'))field.disabled=!context.canUse;
    for(const button of this.element.querySelectorAll('[data-action="selectTab"],[data-action="editItem"],[data-action="openPowers"]'))button.disabled=false;
    bindReferenceLists(this);if(this.element?.querySelector('[data-haki-tree]'))void import('./haki-tree.mjs').then(({bindHakiTree})=>bindHakiTree(this));bindTrainingList(this);if(this.element?.querySelector('[data-profession-catalog]'))void import('./presentation/profession-list.mjs').then(({bindProfessionList})=>bindProfessionList(this));bindFruitList(this);bindMasteryTab(this);
  }
}
