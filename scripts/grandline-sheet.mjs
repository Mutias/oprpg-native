import {OPRPGActorSheet} from './sheets.mjs';
import {prepareCharacterContext,REFERENCE_SHEET_ACTIONS} from './legacy-layout.mjs';
import {bindReferenceLists} from './presentation/reference-sheet.mjs';
import {bindTrainingList} from './presentation/training-list.mjs';
import {bindMasteryTab} from './mastery-ui.mjs';
import {bindFruitList} from './presentation/fruit-sheet.mjs';

const GL_TEMPLATE_BASE='systems/oprpg-native/templates/grandline';
const GL_PRIMARY_TABS=new Set(['details','features','techniques','powers','inventory']);

function glSkillProf(skill){
  if(!skill?.proficient)return skill?.halfProficient?{profIcon:'prof_1.png',profLabel:'Meia proficiência (Versatilidade Humana)'}:{profIcon:'prof_0.png',profLabel:'Sem proficiência'};
  const mult=Number(skill.effectiveMultiplier??skill.multiplier??1);
  if(mult<=0.5)return {profIcon:'prof_1.png',profLabel:'Meia proficiência'};
  if(mult>=1.5)return {profIcon:'prof_3.png',profLabel:'Especialização'};
  return {profIcon:'prof_2.png',profLabel:'Proficiente'};
}

export class GrandLineActorSheet extends OPRPGActorSheet {
  async close(options){
    this._referenceListObserver?.disconnect();
    this._hakiResizeObserver?.disconnect();
    this._professionController?.abort();
    this._referenceController?.abort();
    this._itemListController?.abort();
    this._techniqueController?.abort();
    this._trainingController?.abort();
    this._fruitAbort?.abort();
    this.element?.querySelector('[data-mastery-view]')?._masteryAbort?.abort();
    this._glController?.abort();
    return super.close(options);
  }

  static DEFAULT_OPTIONS={
    classes:['op-grandline','sheet','actor','character'],
    position:{width:1160,height:740},
    actions:{...REFERENCE_SHEET_ACTIONS}
  };

  static PARTS={
    body:{
      template:`${GL_TEMPLATE_BASE}/character.hbs`,
      templates:[
        `${GL_TEMPLATE_BASE}/top.hbs`,
        `${GL_TEMPLATE_BASE}/sidebar.hbs`,
        `${GL_TEMPLATE_BASE}/stats.hbs`,
        `${GL_TEMPLATE_BASE}/imperial-attributes.hbs`,
        `${GL_TEMPLATE_BASE}/summary.hbs`,
        `${GL_TEMPLATE_BASE}/features.hbs`,
        `${GL_TEMPLATE_BASE}/cards.hbs`,
        `${GL_TEMPLATE_BASE}/equipment.hbs`,
        `${GL_TEMPLATE_BASE}/techniques.hbs`,
        `${GL_TEMPLATE_BASE}/groups.hbs`,
        `${GL_TEMPLATE_BASE}/biography.hbs`,
        `${GL_TEMPLATE_BASE}/class-controls.hbs`,
        'systems/oprpg-native/templates/groups.hbs',
        'systems/oprpg-native/templates/legacy/haki-tree.hbs',
        'systems/oprpg-native/templates/legacy/fruit.hbs',
        'systems/oprpg-native/templates/legacy/masteries.hbs',
        'systems/oprpg-native/templates/legacy/individualities.hbs',
        'systems/oprpg-native/templates/legacy/training.hbs',
        'systems/oprpg-native/templates/legacy/professions.hbs'
      ],
      scrollable:[
        '.op-gl-tabs',
        '.op-gl-sidebar',
        '.op-gl-skills-scroll',
        '.op-haki-viewport',
        '.op-haki-inspector',
        '.op-professions-available',
        '.op-professions-learned',
        '.op-professions-features',
        '.op-professions-rule',
        '.op-fruit-rule',
        '.op-mastery-nav',
        '.op-mastery-detail'
      ]
    }
  };

  async _prepareContext(options){
    const context=await prepareCharacterContext(this,options);
    const glMainTabs=(context.referenceMainTabs??[]).map(tab=>({
      ...tab,
      priority:GL_PRIMARY_TABS.has(tab.id)?'primary':'secondary'
    }));
    const glOverflowTabs=glMainTabs.filter(tab=>tab.priority==='secondary');
    const skillGroups=(context.skillGroups??[]).map(group=>({
      ...group,
      skills:(group.skills??[]).map(skill=>({...skill,...glSkillProf(skill)}))
    }));
    return {
      ...context,
      skillGroups,
      glShowRibbon:!context.active?.details,
      glHasBounty:Boolean(context.referenceBounty),
      glMainTabs,
      glOverflowTabs
    };
  }

  _preSyncPartState(partId,newElement,priorElement,state){
    super._preSyncPartState(partId,newElement,priorElement,state);
    state.glDetails=state.glDetails??{};
    for(const details of priorElement.querySelectorAll('details[data-sync]')){
      state.glDetails[details.dataset.sync]=details.open;
    }
    for(const list of priorElement.querySelectorAll('[data-feature-scroll]')){
      state.scrollPositions.push([`[data-feature-scroll="${CSS.escape(list.dataset.featureScroll)}"]`,list.scrollTop,list.scrollLeft]);
    }
  }

  _syncPartState(partId,newElement,priorElement,state){
    for(const details of newElement.querySelectorAll('details[data-sync]')){
      const open=state.glDetails?.[details.dataset.sync]??state.details?.[details.dataset.sync];
      if(open!==undefined)details.open=open;
    }
    super._syncPartState(partId,newElement,priorElement,state);
    if(this._resetTabScroll){
      const body=newElement.querySelector('.op-gl-tabs');
      if(body)body.scrollTop=0;
      this._resetTabScroll=false;
    }
  }

  async _onRender(context,options){
    await super._onRender(context,options);
    for(const field of this.element.querySelectorAll('.op-gl-character input:not([data-op-list-control]),.op-gl-character select:not([data-op-list-control]),.op-gl-character textarea')){
      field.disabled=!context.editable||field.dataset.derived==='true';
    }
    for(const field of this.element.querySelectorAll('[name="system.vitality.value"],[name="system.power.value"],[name="system.haki.shield"]')){
      field.disabled=!context.canUse;
    }
    for(const field of this.element.querySelectorAll('[name^="system.resources."][name$=".value"],[name^="system.resources."][name$=".id"]')){
      field.disabled=!context.canUse;
    }
    for(const button of this.element.querySelectorAll('[data-action="selectTab"],[data-action="editItem"],[data-action="openPowers"]')){
      button.disabled=false;
    }

    bindReferenceLists(this);
    if(context.active?.powers&&this.element?.querySelector('[data-haki-tree]'))void import('./haki-tree.mjs').then(({bindHakiTree})=>bindHakiTree(this));
    if(context.active?.training)bindTrainingList(this);
    else this._trainingController?.abort();
    if(context.active?.professions&&this.element?.querySelector('[data-profession-catalog]'))void import('./presentation/profession-list.mjs').then(({bindProfessionList})=>bindProfessionList(this));
    if(context.active?.fruit)bindFruitList(this);
    else this._fruitAbort?.abort();
    if(context.active?.masteries)bindMasteryTab(this);

    this._glController?.abort();
    this._glController=new AbortController();
    const signal=this._glController.signal;

    // Prevent clicks/keys inside summary action controls from toggling parent disclosures.
    for(const box of this.element.querySelectorAll('[data-gl-stop-toggle]')){
      box.addEventListener('click',event=>event.stopPropagation(),{signal});
      box.addEventListener('keydown',event=>{
        if(['Enter',' '].includes(event.key))event.stopPropagation();
      },{signal});
    }

    const closeDropdowns=(except=null)=>{
      for(const menu of this.element.querySelectorAll('details.op-gl-more[open],details.op-gl-combat-tools[open],details.op-gl-item-menu[open],details.op-gl-add-menu[open]')){
        if(menu!==except)menu.open=false;
      }
    };
    this.element.addEventListener('click',event=>{
      const target=event.target;
      const hitMenuButton=target?.closest?.('details.op-gl-more button[data-action],details.op-gl-item-menu button[data-action],details.op-gl-add-menu button[data-action],details.op-gl-combat-tools button[data-action]');
      if(hitMenuButton){closeDropdowns();return;}
      const current=target?.closest?.('details.op-gl-more,details.op-gl-combat-tools,details.op-gl-item-menu,details.op-gl-add-menu');
      closeDropdowns(current);
    },{signal});
    this.element.addEventListener('keydown',event=>{
      if(event.key==='Escape')closeDropdowns();
    },{signal});
  }
}
