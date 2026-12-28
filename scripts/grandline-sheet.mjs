import {OPRPGActorSheet} from './sheets.mjs';
import {prepareCharacterContext,REFERENCE_SHEET_ACTIONS} from './legacy-layout.mjs';
import {bindReferenceLists} from './presentation/reference-sheet.mjs';
import {bindTrainingList} from './presentation/training-list.mjs';
import {bindMasteryTab} from './mastery-ui.mjs';
import {bindFruitList} from './presentation/fruit-sheet.mjs';

const GL_TEMPLATE_BASE='systems/oprpg-native/templates/grandline';
const GL_PRIMARY_TABS=new Set(['details','features','techniques','powers','inventory']);

function glSkillProf(skill){
  if(!skill?.proficient)return skill?.halfProficient?{profIcon:'prof_1.webp',profLabel:'Meia proficiência (Versatilidade Humana)'}:{profIcon:'prof_0.webp',profLabel:'Sem proficiência'};
  const mult=Number(skill.effectiveMultiplier??skill.multiplier??1);
  if(mult<=0.5)return {profIcon:'prof_1.webp',profLabel:'Meia proficiência'};
  if(mult>=1.5)return {profIcon:'prof_3.webp',profLabel:'Especialização'};
  return {profIcon:'prof_2.webp',profLabel:'Proficiente'};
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
    state.glDisclosures=state.glDisclosures??{};
    for(const btn of priorElement.querySelectorAll('[data-gl-toggle]')){
      state.glDisclosures[btn.dataset.glToggle]=btn.getAttribute('aria-expanded')==='true';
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
    for(const btn of newElement.querySelectorAll('[data-gl-toggle]')){
      const open=state.glDisclosures?.[btn.dataset.glToggle];
      if(open===undefined)continue;
      btn.setAttribute('aria-expanded',String(open));
      const disc=btn.closest('[data-gl-disclosure]');
      disc?.classList.toggle('is-open',open);
      const panel=disc?.querySelector(':scope > [data-gl-panel]');
      if(panel)panel.hidden=!open;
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

    // Toggle WAI-ARIA card disclosures without nesting interactive controls inside <summary>.
    this.element.addEventListener('click',event=>{
      const toggle=event.target?.closest?.('[data-gl-toggle]');
      if(!toggle)return;
      const open=toggle.getAttribute('aria-expanded')!=='true';
      toggle.setAttribute('aria-expanded',String(open));
      const disc=toggle.closest('[data-gl-disclosure]');
      disc?.classList.toggle('is-open',open);
      const panel=disc?.querySelector(':scope > [data-gl-panel]');
      if(panel)panel.hidden=!open;
    },{signal});

    // Roving keyboard navigation (ArrowLeft/ArrowRight/Home/End) for WAI-ARIA tablists.
    this.element.addEventListener('keydown',event=>{
      if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;
      const current=event.target?.closest?.('[role="tab"]');
      const tablist=current?.closest?.('[role="tablist"]');
      if(!current||!tablist)return;
      const tabs=[...tablist.querySelectorAll('[role="tab"]:not(:disabled)')].filter(tab=>tab.offsetParent!==null);
      if(tabs.length<2)return;
      const idx=tabs.indexOf(current);
      if(idx<0)return;
      let nextIdx=idx;
      if(event.key==='ArrowRight')nextIdx=(idx+1)%tabs.length;
      else if(event.key==='ArrowLeft')nextIdx=(idx-1+tabs.length)%tabs.length;
      else if(event.key==='Home')nextIdx=0;
      else if(event.key==='End')nextIdx=tabs.length-1;
      event.preventDefault();
      event.stopPropagation();
      for(const tab of tabs)tab.setAttribute('tabindex',tab===tabs[nextIdx]?'0':'-1');
      tabs[nextIdx].focus();
    },{signal});

    const resetPopoverStyle=panel=>{
      if(!panel)return;
      panel.style.position='';
      panel.style.zIndex='';
      panel.style.left='';
      panel.style.top='';
      panel.style.right='';
      panel.style.bottom='';
    };
    const positionPopover=details=>{
      const panel=details.querySelector('.op-gl-combat-menu,.op-gl-add-popover');
      if(!panel)return;
      if(!details.open){resetPopoverStyle(panel);return;}
      const summary=details.querySelector('summary');
      if(!summary)return;
      const anchor=summary.getBoundingClientRect();
      panel.style.position='fixed';
      panel.style.zIndex='999';
      panel.style.right='auto';
      panel.style.bottom='auto';
      panel.style.left='8px';
      panel.style.top='8px';
      const rect=panel.getBoundingClientRect();
      const margin=8;
      const left=Math.max(margin,Math.min(anchor.right-rect.width,window.innerWidth-rect.width-margin));
      const fitsBelow=anchor.bottom+4+rect.height<=window.innerHeight-margin;
      const top=fitsBelow
        ?anchor.bottom+4
        :Math.max(margin,anchor.top-4-rect.height);
      panel.style.left=`${Math.round(left)}px`;
      panel.style.top=`${Math.round(top)}px`;
    };
    for(const details of this.element.querySelectorAll('details.op-gl-combat-tools,details.op-gl-add-menu')){
      details.addEventListener('toggle',()=>positionPopover(details),{signal});
    }

    const closeDropdowns=(except=null)=>{
      for(const menu of this.element.querySelectorAll('details.op-gl-more[open],details.op-gl-combat-tools[open],details.op-gl-add-menu[open]')){
        if(menu!==except){
          menu.open=false;
          resetPopoverStyle(menu.querySelector('.op-gl-combat-menu,.op-gl-add-popover'));
        }
      }
    };
    this.element.querySelector('.op-gl-tabs')?.addEventListener('scroll',()=>closeDropdowns(),{passive:true,signal});
    window.addEventListener('resize',()=>closeDropdowns(),{signal});
    this.element.addEventListener('click',event=>{
      const target=event.target;
      const hitMenuButton=target?.closest?.('details.op-gl-more button[data-action],details.op-gl-add-menu button[data-action],details.op-gl-combat-tools button[data-action]');
      if(hitMenuButton){closeDropdowns();return;}
      const current=target?.closest?.('details.op-gl-more,details.op-gl-combat-tools,details.op-gl-add-menu');
      closeDropdowns(current);
    },{signal});
    this.element.addEventListener('keydown',event=>{
      if(event.key==='Escape')closeDropdowns();
    },{signal});
  }
}
