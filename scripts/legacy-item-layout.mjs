import {AREA_SHAPES} from './area-rules.mjs';
import {hakiTalentConfig} from './haki.mjs';
import {synchronizeClassEffects} from './class-effects.mjs';
import {canEditTableContent} from './content-policy.mjs';
import {WEAPON_BOOK_RULES} from './weapon-book-rules.mjs';
import {professionDialog} from './subsystem-ui.mjs';
import {issueSheetDialogSession} from './chat-auth.mjs';
import {nativePrompt} from './dialog-ui.mjs';
import {DIALS} from './dials.mjs';
import {OPRPGItemSheet} from './sheets.mjs';
import {ATTRIBUTES,ACTIVATIONS} from './rules.mjs';
import {DAMAGE_TYPES,HEALING_TYPES,SKILLS} from './engine.mjs';
import {activityCost,professionBenefitPlan} from './mechanics.mjs';
import {effectEditor,removeEffect} from './effect-editor.mjs';
import {featureUseStatus} from './feature-uses.mjs';
import {scalableFeatureForItem,setScalableFeatureValue} from './scalable-features.mjs';

const options=(map,current)=>Object.entries(map).map(([value,label])=>({value,label,selected:value===current}));
const escape=value=>foundry.utils.escapeHTML(String(value??''));
const prompt=options=>nativePrompt({...options,classes:['oprpg-native','op-dialog','op-flow'],position:{width:680}});
const guarded=handler=>async function(...args){try{return await handler.apply(this,args);}catch(error){console.error('OP RPG',error);ui.notifications.error(error.message);}};

const DRAWER_SECTIONS=['tempo','consumo','resolucao'];
function activityCardMeta(name,id,variantId,activity,resolution,item,system,items){
  const kind=resolution?.kind??'utility';
  const isHeal=kind==='healing';
  const isTemp=isHeal&&resolution?.healingType==='temporary';
  const hasSecondary=kind==='attack'&&Boolean(resolution?.secondarySaveAttribute)&&resolution.secondarySaveAttribute!=='none';
  let badgeClass='is-utility',badgeLabel='Utilitária',badgeIcon='fa-solid fa-sparkles';
  if(isHeal){badgeClass=isTemp?'is-heal-pvt':'is-heal-pv';badgeLabel=isTemp?'Cura PVT':'Cura PV';badgeIcon=isTemp?'fa-solid fa-shield-heart':'fa-solid fa-heart-pulse';}
  else if(kind==='attack'){badgeClass='is-attack';badgeLabel=hasSecondary?'Atq + Salv':'Ataque';badgeIcon='fa-solid fa-swords';}
  else if(kind==='save'){badgeClass='is-save';badgeLabel='Salvaguarda';badgeIcon='fa-solid fa-shield-halved';}
  const formula=String(activity?.damageFormula??'').trim();
  const valueSummary=kind==='utility'
    ?(activity?.duration||'Efeito utilitário')
    :formula
      ?(isHeal?`${formula} · ${HEALING_TYPES[isTemp?'temporary':'vitality']}`:`${formula} · ${DAMAGE_TYPES[resolution?.damageType]??resolution?.damageType??'Dano'}`)
      :(isHeal?HEALING_TYPES[isTemp?'temporary':'vitality']:'Sem fórmula');
  const costQuote=activityCost(item,activity,system,items);
  return {
    id,variantId,isPrimary:variantId==='',name,
    activationLabel:ACTIVATIONS[activity?.activation]??'Uso',
    range:activity?.range||'—',
    cost:costQuote?.cost??activity?.powerCost??0,
    valueSummary,resolutionKind:kind,badgeClass,badgeLabel,badgeIcon
  };
}
function buildBlueprintChips(item,system,primaryCard,isEq){
  if(item.type==='technique'||item.type==='auxiliary'){
    return [
      {label:'Custo',value:`${primaryCard?.cost??0} PP`,tab:'activities',section:'consumo'},
      {label:'Ativação',value:primaryCard?.activationLabel??'—',tab:'activities',section:'tempo'},
      {label:'Alcance',value:primaryCard?.range??'—',tab:'activities',section:'tempo'},
      {label:'Valor',value:primaryCard?.valueSummary??'—',tab:'activities',section:'resolucao'},
      {label:item.type==='technique'?'Grau':'Tipo',value:item.type==='technique'?`${system.grade??1}º`:'Auxiliar',tab:'details',section:''}
    ];
  }
  if(item.type==='weapon'){
    const qty=system.equipment?.quantity??1;
    return [
      {label:'Dano',value:primaryCard?.valueSummary??'—',tab:'details',section:'resolucao'},
      {label:'Ativação',value:primaryCard?.activationLabel??'—',tab:'activities',section:'tempo'},
      {label:'Alcance',value:primaryCard?.range??'—',tab:'details',section:'tempo'},
      {label:'Qtd',value:`${qty}×`,tab:'details',section:''},
      {label:'Estado',value:system.equipment?.equipped?'Equipado':'Guardado',tab:'details',section:''}
    ];
  }
  if(isEq){
    const eqKind=system.dial?.model?`${system.dial.model.toUpperCase()} DIAL`:system.ammunitionDamage?'Munição':system.equipment?.consumable?'Consumível':'Item';
    return [
      {label:'Qtd',value:`${system.equipment?.quantity??1}×`,tab:'details',section:''},
      {label:'Peso',value:`${system.equipment?.weight??0} kg`,tab:'details',section:''},
      {label:'Preço',value:`${Number(system.equipment?.price??0).toLocaleString('pt-BR')} ฿`,tab:'details',section:''},
      {label:'Estado',value:system.equipment?.equipped?'Equipado':'Guardado',tab:'details',section:''},
      {label:'Tipo',value:eqKind,tab:'details',section:''}
    ];
  }
  if(primaryCard){
    return [
      {label:'Custo',value:`${primaryCard.cost} PP`,tab:'activities',section:'consumo'},
      {label:'Ativação',value:primaryCard.activationLabel,tab:'activities',section:'tempo'},
      {label:'Alcance',value:primaryCard.range,tab:'activities',section:'tempo'},
      {label:'Valor',value:primaryCard.valueSummary,tab:'activities',section:'resolucao'}
    ];
  }
  return [
    {label:'Origem',value:system.origin==='official'?'Oficial':'Homebrew',tab:'description',section:''},
    {label:'Nível',value:`${system.levelRequirement??1}+`,tab:'details',section:''},
    {label:'Versão',value:system.contentVersion||'1',tab:'description',section:''}
  ];
}

export class OriginalLayoutItemSheet extends OPRPGItemSheet {
  static DEFAULT_OPTIONS={classes:['oprpg-legacy','sheet','item'],position:{width:660,height:760},actions:{
    openActivityDrawer:guarded(function(_event,target){
      if(!this.item.system.activity)throw new Error('Este item não possui atividade.');
      const variantId=target.dataset.variantId||null;
      if(variantId&&!this.item.system.variants?.some(variant=>variant.id===variantId))throw new Error('Atividade indisponível.');
      this.selectedVariant=variantId;
      if(DRAWER_SECTIONS.includes(target.dataset.section))this.activeDrawerSection=target.dataset.section;
      this.activityDrawerOpen=true;
      return this.render({force:true});
    }),
    closeActivityDrawer:guarded(async function(){
      const finish=()=>{
        this.activityDrawerOpen=false;
        this.selectedVariant=null;
        return this.render({force:true});
      };
      const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const panel=this.element?.querySelector?.('.op-cmd-drawer-panel');
      const scrim=this.element?.querySelector?.('.op-cmd-drawer-scrim');
      if(reduced||!panel){this._wasDrawerOpen=false;return finish();}
      panel.classList.remove('is-open');
      scrim?.classList.remove('is-open');
      await new Promise(resolve=>setTimeout(resolve,220));
      this._wasDrawerOpen=false;
      return finish();
    }),
    selectDrawerSection:guarded(function(_event,target){
      const sec=target.dataset.section;
      if(!DRAWER_SECTIONS.includes(sec))return;
      this.activeDrawerSection=sec;
      return this.render({force:true});
    }),
    jumpBlueprint:guarded(function(_event,target){
      const sec=target.dataset.section;
      const tab=target.dataset.tab;
      if(sec&&this.item.system.activity&&tab==='activities'){
        this.activeItemTab='activities';
        this.activeDrawerSection=sec;
        this.selectedVariant=null;
        this.activityDrawerOpen=true;
        return this.render({force:true});
      }
      if(tab&&this.availableTabs().some(entry=>entry.id===tab)){
        this.activeItemTab=tab;
        return this.render({force:true});
      }
    }),
    operateProfession:guarded(function(){return professionDialog(this.item,{sheetSession:issueSheetDialogSession()});}),
    configureHakiRequirements:guarded(async function(){
      if(!this.item.isOwner||this.item.type!=='hakiTalent')throw new Error('Sem permissão para editar este talento.');
      const current=this.item.system.hakiTalent;
      if(hakiTalentConfig(this.item)!==current)throw new Error('Talentos oficiais seguem os requisitos do livro. Para criar uma versão personalizada, altere a origem para Homebrew.');
      const result=await prompt({window:{title:'Pré-requisitos e formas de Haki'},content:`<fieldset class="op-choice"><legend>Talento</legend><label>Identificadores dos talentos exigidos (um por linha)<textarea name="requirements">${escape((current.requirements??[]).join('\n'))}</textarea></label><label>Formas disponíveis<select name="maxRank"><option value="1" ${current.maxRank===1?'selected':''}>Base</option><option value="2" ${current.maxRank===2?'selected':''}>Base e Dominada</option><option value="3" ${current.maxRank===3?'selected':''}>Base, Dominada e Avançada</option></select></label><p class="op-hint">Cada forma custa os PA da forma base. Dominada exige Treinado; Avançada exige Perito. Requisitos mais altos da fonte continuam valendo.</p></fieldset>`,ok:{label:'Salvar',callback:(_e,_b,app)=>{const fields=app.element.querySelector('form').elements;const maxRank=Number(fields.maxRank.value);if(maxRank<(current.rank??0))throw new Error('Não remova uma forma já adquirida.');return {'system.hakiTalent.requirements':[...new Set(fields.requirements.value.split(/\r?\n/).map(value=>value.trim()).filter(Boolean))],'system.hakiTalent.maxRank':maxRank};}}});
      if(result)await this.item.update(result);
    }),
    openActivityEditor:guarded(function(_event,target){
      const variantId=target.dataset.variantId||null;
      if(!this.item.system.activity)throw new Error('Este item não possui atividade.');
      if(variantId&&!this.item.system.variants.some(variant=>variant.id===variantId))throw new Error('Atividade indisponível.');
      const editorId=`op-activity-${this.item.uuid.replaceAll('.','-')}-${variantId??'primary'}`;
      const existing=this.item.apps?.[editorId];
      if(existing)return existing.render({force:true});
      const editor=new NativeActivityEditor({document:this.item,id:editorId});
      editor.selectedVariant=variantId;return editor.render({force:true});
    }),
    createItemEffect:guarded(function(){return effectEditor(this.item);}),
    editItemEffect:guarded(function(_event,target){const effect=this.item.effects.get(target.dataset.effectId);if(!effect)throw new Error('Efeito indisponível.');return effectEditor(this.item,effect);}),
    toggleItemEffect:guarded(function(_event,target){const effect=this.item.effects.get(target.dataset.effectId);if(!this.item.isOwner||!effect?.isOwner)throw new Error('Sem permissão sobre este efeito.');return effect.update({disabled:!effect.disabled});}),
    deleteItemEffect:guarded(function(_event,target){return removeEffect(this.item.effects.get(target.dataset.effectId));}),
    configureWeapon:guarded(async function(){
      if(!this.item.isOwner||this.item.type!=='weapon')throw new Error('Selecione uma arma que possa editar.');
      const source=this.item.toObject().system,category=source.tags.find(tag=>tag.startsWith('weaponCategory:'))?.slice(15)??'';
      const choice=await prompt({window:{title:'Categoria e propriedades da arma'},content:`<label>Categoria<select name="category"><option value="">Não definida</option>${[['armas-cortantes','Armas Cortantes'],['armas-de-fogo','Armas de Fogo'],['armas-especiais','Armas Especiais'],['armas-marciais','Armas Marciais']].map(([key,label])=>`<option value="${key}" ${key===category?'selected':''}>${label}</option>`).join('')}</select></label><label>Propriedades (uma por linha)<textarea name="properties">${escape(source.weapon.properties.join('\n'))}</textarea></label><p class="op-hint">A categoria permite consultar proficiências do personagem. Confira as exceções de cada propriedade na fonte.</p>`,ok:{label:'Salvar',callback:(_e,_b,app)=>{const fields=app.element.querySelector('form').elements;return {'system.tags':[...source.tags.filter(tag=>!tag.startsWith('weaponCategory:')),...(fields.category.value?[`weaponCategory:${fields.category.value}`]:[])],'system.weapon.properties':fields.properties.value.split(/\r?\n/).map(value=>value.trim()).filter(Boolean)};}}});
      if(choice)await this.item.update(choice);
    }),
    selectActivityTab:guarded(function(_event,target){
      if(!['identity','activation','effect'].includes(target.dataset.tab))return;
      this.activeActivityTab=target.dataset.tab;return this.render({force:true});
    }),
    selectActivitySection:guarded(function(_event,target){
      if(!['time','consumption','target'].includes(target.dataset.tab))return;
      this.activeActivitySection=target.dataset.tab;return this.render({force:true});
    }),
    selectItemTab:guarded(function(_event,target){
      if(!this.availableTabs().some(tab=>tab.id===target.dataset.tab))return;
      this.activeItemTab=target.dataset.tab;return this.render({force:true});
    }),
    configureSpecies:guarded(async function(){
      if(!this.item.isOwner||this.item.type!=='species')throw new Error('Selecione uma espécie que possa editar.');
      const source=this.item.toObject().system;
      const group=(title,entries,field)=>`<fieldset class="op-choice"><legend>${title}</legend><div class="op-pair">${entries.map(([key,label])=>`<label>${escape(label)}<input type="number" step="1" name="${field}-${key}" value="${source[field][key]}"></label>`).join('')}</div></fieldset>`;
      const result=await prompt({window:{title:'Bônus e ancestralidades'},content:`<p class="op-hint">Bônus fixos da espécie. As escolhas individuais são configuradas na aba de progressão. Alterações não reescrevem benefícios já recebidos por personagens.</p><label>Ancestralidades (uma por linha)<textarea name="ancestries">${escape(source.ancestries.join('\n'))}</textarea></label>${group('Atributos',Object.entries(ATTRIBUTES),'attributeBonuses')}${group('Perícias',Object.entries(SKILLS).map(([key,skill])=>[key,skill.label]),'skillBonuses')}`,ok:{label:'Salvar',callback:(_e,_b,app)=>{
        const form=app.element.querySelector('form').elements;
        return {'system.ancestries':[...new Set(form.ancestries.value.split(/\r?\n/).map(value=>value.trim()).filter(Boolean))],...Object.fromEntries(['attributeBonuses','skillBonuses'].map(field=>[`system.${field}`,Object.fromEntries(Object.keys(source[field]).map(key=>[key,Number(form.namedItem(`${field}-${key}`).value)]))]))};
      }}});
      if(result)await this.item.update(result);
    }),
    configureProfessionTools:guarded(async function(){
      if(!this.item.isOwner||this.item.type!=='profession')throw new Error('Selecione uma profissão que possa editar.');
      const result=await prompt({window:{title:'Ferramentas da profissão'},content:`<label>Ferramentas (uma por linha)<textarea name="tools">${escape(this.item.toObject().system.profession.tools.join('\n'))}</textarea></label>`,ok:{label:'Salvar',callback:(_e,_b,app)=>[...new Set(app.element.querySelector('form').elements.tools.value.split(/\r?\n/).map(value=>value.trim()).filter(Boolean))]}});
      if(result)await this.item.update({'system.profession.tools':result});
    }),
    calculateProfession:guarded(async function(){
      const choice=await prompt({window:{title:'Aperfeiçoamento profissional'},content:'<fieldset class="op-choice"><legend>Valores da característica</legend><label>Custo predeterminado (฿)<input name="cost" type="number" min="0" value="0"></label><label>CD predeterminada<input name="difficulty" type="number" min="0" value="15"></label><label>Faces do dado (0: não usa dado)<input name="die" type="number" min="0" value="6"></label><label class="op-checkbox"><input name="restoration" type="checkbox"> O dado recupera PV ou PP</label><p class="op-hint">A graduação substitui a anterior. Esses descontos só se aplicam a características profissionais, não a compras gerais ou a dados de dano.</p></fieldset>',ok:{label:'Calcular',callback:(_e,_b,app)=>{const form=app.element.querySelector('form').elements;return {cost:Number(form.cost.value),difficulty:Number(form.difficulty.value),die:Number(form.die.value),restoration:form.restoration.checked};}}});
      if(!choice)return;const result=professionBenefitPlan({...choice,rank:this.item.system.profession.rank});
      return prompt({window:{title:'Resultado profissional'},content:`<fieldset class="op-choice"><legend>${escape(this.item.name)}</legend><p>Custo: <strong>${result.cost} ฿</strong></p><p>CD: <strong>${result.difficulty}</strong></p><p>Dado: <strong>${result.die?'d'+result.die:'não se aplica'}</strong></p><p class="op-hint">A conferência não desconta dinheiro nem altera a característica.</p></fieldset>`,ok:{label:'Fechar'}});
    })
  }};
  static PARTS={body:{template:'systems/oprpg-native/templates/legacy/item.hbs',scrollable:['.op-item-body']}};
  availableTabs(){return [{id:'description',label:'Descrição'},{id:'details',label:'Detalhes'},...(this.item.system.activity?[{id:'activities',label:'Atividades'}]:[]),{id:'benefits',label:'Benefícios'},{id:'effects',label:'Efeitos'}];}
  async _prepareContext(renderOptions){
    await synchronizeClassEffects(this.item);
    if(this.editMode===undefined)this.editMode=this.item.type==='weapon'?Boolean(this.item.isOwner):false;
    if(this.activeItemTab===undefined&&this.item.type==='weapon')this.activeItemTab='details';
    const isActivityWindow=this instanceof NativeActivityEditor;
    if(!isActivityWindow&&!this.activityDrawerOpen)this.selectedVariant=null;
    const context=await super._prepareContext(renderOptions);
    if(this.selectedVariant&&!this.item.system.variants?.some(variant=>variant.id===this.selectedVariant)){this.selectedVariant=null;this.activityDrawerOpen=false;}
    if(['species','style'].includes(this.item.type)){context.canApproveTableContent=canEditTableContent(this.item);context.tableApproved=this.item.getFlag('oprpg-native','tableApproved')===true;context.editable=context.editable&&context.canApproveTableContent;}
    const reserve=this.item.actor?.system.resources.find(resource=>resource.id==='item:'+this.item.id);
    const useStatus=this.item.actor?featureUseStatus(this.item,this.item.actor):featureUseStatus(this.item,null);
    context.recoveryStatus=useStatus?`${useStatus.value} / ${useStatus.max} usos${reserve?.readyAt!=null?' · recuperação em '+Math.max(0,Math.ceil((reserve.readyAt-game.time.worldTime)/60))+' min do mundo':''}`:'';
    context.scalable=this.item.actor?scalableFeatureForItem(this.item,this.item.actor):null;
    context.hasClassEffects=this.item.getFlag('oprpg-native','classEffectsVersion')===1;
    context.weaponBookRules=this.item.type==='weapon'?WEAPON_BOOK_RULES:null;
    const {enrichedItemDescription}=await import('./item-description.mjs');
    context.descriptionHTML=await enrichedItemDescription(this.item);
    context.showDialConfig=['equipment','weapon'].includes(this.item.type)||Boolean(this.item.system.dial?.model);
    context.dialModels=options(Object.fromEntries(Object.keys(DIALS).map(key=>[key,key.toUpperCase()+' DIAL'])),this.item.system.dial?.model);context.isGM=game.user.isGM;context.isLegendary=this.item.type==='legendary';context.itemEffects=[...(this.item.effects??[])].map(effect=>({id:effect.id,name:effect.name,parameters:effect.flags?.['oprpg-native']?.classAutomation?.parameters,rules:effect.flags?.['oprpg-native']?.classAutomation?.rules,disabled:effect.disabled,status:effect.disabled?'Desativado':effect.isSuppressed?'Suprimido / expirado':'Ativo'}));
    context.canOperateProfession=this.item.type==='profession'&&Boolean(this.item.actor?.isOwner);
    context.canLearnHaki=this.item.type==='hakiTalent'&&Boolean(this.item.actor?.isOwner);
    context.formPrefix=this.id??'op-item';
    const tabs=this.availableTabs();
    if(!tabs.some(tab=>tab.id===this.activeItemTab))this.activeItemTab='description';
    const activityTabs=[{id:'identity',label:'Tempo & Alvo',icon:'clock'},{id:'activation',label:'Consumo & Usos',icon:'boxes-stacked'},{id:'effect',label:'Resolução & Dados',icon:'wand-magic-sparkles'}];
    const activitySections=[{id:'time',label:'Tempo',icon:'clock'},{id:'consumption',label:'Consumo',icon:'boxes-stacked'},{id:'target',label:'Alvo',icon:'bullseye'}];
    const activeActivity=this.activeActivityTab??'identity',activeSection=this.activeActivitySection??'time';
    context.activityTabs=activityTabs.map(tab=>({...tab,active:tab.id===activeActivity}));
    context.activityPanels=Object.fromEntries(activityTabs.map(tab=>[tab.id,tab.id===activeActivity]));
    context.activitySections=activitySections.map(tab=>({...tab,active:tab.id===activeSection}));
    context.activitySectionPanels=Object.fromEntries(activitySections.map(tab=>[tab.id,tab.id===activeSection]));
    const sourceSystem=this.item.toObject?.().system??this.item.system??{};
    const actorItems=[...(this.item.actor?.items??[])];
    const actorSystem=this.item.actor?.system??{};
    const isEquipmentOnly=this.item.type==='equipment';
    const isAuxiliary=this.item.type==='auxiliary';
    const equipmentKindLabel=sourceSystem.dial?.model?`${sourceSystem.dial.model.toUpperCase()} DIAL`:sourceSystem.ammunitionDamage?'Munição':sourceSystem.equipment?.consumable?'Consumível':'Equipamento';
    const primaryCard=context.hasActivity?activityCardMeta(this.item.name,'primary','',sourceSystem.activity,sourceSystem.resolution,this.item,actorSystem,actorItems):null;
    const activityCards=context.hasActivity?[
      primaryCard,
      ...(sourceSystem.variants??[]).map(v=>activityCardMeta(v.name||'Atividade alternativa',v.id,v.id,v.activity,v.resolution,this.item,actorSystem,actorItems))
    ]:[];
    const drawerOpen=Boolean(!isActivityWindow&&context.hasActivity&&this.activityDrawerOpen);
    const drawerSection=DRAWER_SECTIONS.includes(this.activeDrawerSection)?this.activeDrawerSection:'tempo';
    const drawerSections=[
      {id:'tempo',label:'Tempo & Alvo',active:drawerSection==='tempo'},
      {id:'consumo',label:'Consumo & Usos',active:drawerSection==='consumo'},
      {id:'resolucao',label:'Resolução & Dados',active:drawerSection==='resolucao'}
    ];
    const drawerSectionPanels=Object.fromEntries(drawerSections.map(s=>[s.id,s.active]));
    const drawerDisplayName=this.selectedVariant?(sourceSystem.variants?.find(v=>v.id===this.selectedVariant)?.name??this.item.name):this.item.name;
    const blueprintChips=buildBlueprintChips(this.item,sourceSystem,primaryCard,isEquipmentOnly);
    context.itemSummaryTags=[context.activations?.find(entry=>entry.value===context.system.activity?.activation)?.label,context.system.activity?.range,context.system.activity?.duration,...(context.system.weapon?.properties??[])].filter(Boolean);
    return {...context,isConstructionCost:context.system.activity?.costMode==='construction',isWeapon:this.item.type==='weapon',isEquipmentOnly,isAuxiliary,equipmentKindLabel,activityCards,blueprintChips,drawerOpen,drawerSection,drawerSections,drawerSectionPanels,drawerDisplayName,selectedVariant:this.selectedVariant??'',areaShapes:options(AREA_SHAPES,context.system.activity?.area?.shape??'auto'),ammunitionTypes:options(DAMAGE_TYPES,context.system.ammunitionType),costQuote:context.hasActivity?activityCost(this.item,context.system.activity,actorSystem,actorItems):null,costModes:options(['technique','auxiliary'].includes(this.item.type)?{final:'Custo final da fonte',construction:'Calcular a partir da construção'}:{final:'Custo final da fonte'},context.system.activity?.costMode),costFamilies:options({combat:'Técnica do estilo',fruit:'Técnica de Akuma no Mi'},context.system.activity?.costFamily),itemTabs:tabs.map(tab=>({...tab,active:tab.id===this.activeItemTab})),itemPanels:Object.fromEntries(tabs.map(tab=>[tab.id,tab.id===this.activeItemTab])),primaryAttributes:optionsForPrimary(this.item.system),isSave:context.system.resolution?.kind==='save',isAttack:context.system.resolution?.kind==='attack',isHealing:context.system.resolution?.kind==='healing',healingTypes:options({vitality:'PV (Pontos de Vida)',temporary:'PVT (PV Temporários)'},context.system.resolution?.healingType||'vitality')};
  }
  async _onRender(context,options){
    await super._onRender(context,options);
    // Disable background item-body fields while the slide-over drawer is open to prevent duplicate FormData keys.
    if(context.drawerOpen){
      for(const field of this.element.querySelectorAll('.op-item-body input,.op-item-body select,.op-item-body textarea'))field.disabled=true;
      const panel=this.element.querySelector('.op-cmd-drawer-panel');
      const scrim=this.element.querySelector('.op-cmd-drawer-scrim');
      if(this._wasDrawerOpen){
        panel?.classList.add('is-open');
        scrim?.classList.add('is-open');
      }else{
        requestAnimationFrame(()=>{
          panel?.classList.add('is-open');
          scrim?.classList.add('is-open');
        });
      }
    }
    this._wasDrawerOpen=Boolean(context.drawerOpen);
    this._drawerKeyController?.abort();
    this._drawerKeyController=new AbortController();
    if(context.drawerOpen){
      this.element.addEventListener('keydown',event=>{
        if(event.key==='Escape'){
          event.preventDefault();
          event.stopPropagation();
          void this.options.actions.closeActivityDrawer.call(this);
        }
      },{signal:this._drawerKeyController.signal});
    }
    for(const input of this.element.querySelectorAll('[data-scalable-input]')){
      input.disabled=!this.item.actor?.isOwner;
      input.addEventListener('change',async event=>{
        event.stopPropagation();
        if(!input.reportValidity())return;
        try{
          const res=await setScalableFeatureValue(this.item.actor,input.dataset.scalableKey,Number(input.value));
          input.value=String(res.value);
          await this.render({force:true});
        }catch(error){ui.notifications.error(error.message);}
      });
    }
  }
  async close(options){
    this._drawerKeyController?.abort();
    return super.close(options);
  }
}
function optionsForPrimary(system){return options(ATTRIBUTES,system.primaryAttribute);}


/** Native equivalent of the old ActivitySheet: flattened 3-tab Painel de Comando window. */
export class NativeActivityEditor extends OriginalLayoutItemSheet {
  static DEFAULT_OPTIONS={classes:['op-native-activity','op-cmd-activity'],position:{width:560,height:'auto'}};
  static PARTS={body:{template:'systems/oprpg-native/templates/legacy/activity.hbs',scrollable:['.op-item-body']}};
  get title(){return this.item.system.variants?.find(variant=>variant.id===this.selectedVariant)?.name??this.item.name;}
  async _prepareContext(renderOptions){
    if(this.selectedVariant&&!this.item.system.variants?.some(variant=>variant.id===this.selectedVariant))throw new Error('Esta atividade foi removida. Feche a janela e selecione outra.');
    if(this.editMode===undefined)this.editMode=this.item.isOwner;
    const isActivityWindow=this instanceof NativeActivityEditor;
    if(!isActivityWindow&&!this.activityDrawerOpen)this.selectedVariant=null;
    const context=await super._prepareContext(renderOptions);
    if(this.selectedVariant&&!this.item.system.variants?.some(variant=>variant.id===this.selectedVariant)){this.selectedVariant=null;this.activityDrawerOpen=false;}
    this._preparedVariantIndex=this.selectedVariant?this.item.system.variants.findIndex(variant=>variant.id===this.selectedVariant):-1;
    context.activityDisplayName=this.title;context.areaShapes=options(AREA_SHAPES,context.system.activity.area?.shape??"auto");return context;
  }
  _processFormData(event,form,formData){
    if(this.selectedVariant&&this.item.system.variants?.[this._preparedVariantIndex]?.id!==this.selectedVariant)throw new Error('As atividades mudaram. Reabra esta janela antes de editar.');
    return super._processFormData(event,form,formData);
  }
}
