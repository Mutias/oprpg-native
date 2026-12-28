import {rokushikiSheetContext} from '../rokushiki-ui.mjs';
import {cyborgSheetContext} from '../cyborg-ui.mjs';
import {guerrilheiroSheetContext} from '../guerrilheiro-ui.mjs';
import {atiradorSheetContext} from '../atirador-ui.mjs';
import {aventureiroSheetContext} from '../aventureiro-ui.mjs';
import {brutamontesSheetContext} from '../brutamontes-ui.mjs';
import {espadachimSheetContext} from '../espadachim-ui.mjs';
import {lutadorSheetContext} from '../lutador-ui.mjs';
import {ninjaSheetContext} from '../ninja-ui.mjs';
import {okamaSheetContext} from '../okama-ui.mjs';
import {samuraiSheetContext} from '../samurai-ui.mjs';
import {blacklegShootPending} from '../blackleg-rules.mjs';
import {blacklegSheetContext} from '../blackleg-services.mjs';
import {swordsmanSheetContext} from '../swordsman-ui.mjs';
import {karateSheetContext} from '../karate-ui.mjs';
import {SKILLS,skillAttribute} from '../engine.mjs';
import {CONDITIONS,conditionSet} from '../conditions.mjs';
import {techniqueRollPreview} from './technique-list.mjs';
import {activityFor,grantTemporary} from '../services.mjs';
import {activeItemRules} from '../item-rules.mjs';
import {classBannerArt,contentArtwork} from '../content-art.mjs';
import {normalizedText} from './item-lists.mjs';
import {damagePreview} from './damage-preview.mjs';
import {groupFeatureCards} from './feature-groups.mjs';
import {playerEffectContext} from './effect-controls.mjs';
import {featureUseStatus} from '../feature-uses.mjs';
import {scalableFeatureForItem,setScalableFeatureValue} from '../scalable-features.mjs';
import {availableTrainingPoints} from '../training-sources.mjs';
import {collectProficiencyAndResistanceData} from '../proficiency-traits.mjs';

const DESC_TEXT_CACHE=new Map();
const DESC_CACHE_MAX=400;

function descriptionText(html){
  const key=typeof html==='string'?html:'';
  const cached=DESC_TEXT_CACHE.get(key);
  if(cached!==undefined)return cached;
  const document=new DOMParser().parseFromString(key,'text/html');
  for(const element of document.querySelectorAll('script,style,details'))element.remove();
  const highlights=[...document.querySelectorAll('.op-rule-highlights li')];
  const text=(highlights.length?highlights.slice(0,2).map(element=>element.textContent).join(' '):document.body.textContent).replace(/\s+/g,' ').trim();
  if(DESC_TEXT_CACHE.size>=DESC_CACHE_MAX){
    const oldest=DESC_TEXT_CACHE.keys().next().value;
    if(oldest!==undefined)DESC_TEXT_CACHE.delete(oldest);
  }
  DESC_TEXT_CACHE.set(key,text);
  return text;
}

const byName=new Intl.Collator('pt-BR',{sensitivity:'base',numeric:true});
export function alphabeticalCards(cards){return [...cards].sort((a,b)=>byName.compare(a.name??'',b.name??'')).map(card=>({...card,...(card.children?{children:alphabeticalCards(card.children)}:{})}));}

export function hasConfiguredAttack(item,activity,resolution){
 if(!item||!activity||activity.activation==='passive'||resolution?.kind!=='attack')return false;
 if(['profession','training','species','background','hakiTalent','personalization','style'].includes(item.type))return false;
 if(item.type==='weapon')return true;
 if(item.system?.tags?.includes('basic-ability'))return Boolean(activity.damageFormula?.trim());
 if(['technique','auxiliary'].includes(item.type))return true;
 return Boolean(activity.damageFormula?.trim()||(resolution.attackBonus!==null&&resolution.attackBonus!==undefined)||item.flags?.['oprpg-native']?.masteryAttack);
}

/** Presentation of existing documents; the reference images supply no character data. */
export function referenceSheetContext(context,actor){
  const items=[...actor.items],system=actor.system;
  const itemsById=new Map(items.map(item=>[item.id,item]));
  const receipts=new Map((system.progression?.receipts??[]).map(receipt=>[receipt.id,receipt]));
  const rules=activeItemRules(system,items);
  const cards=context.groups.flatMap(group=>group.items.map(row=>{
    const item=itemsById.get(row.id),selected=item?.system.activity?activityFor(item):{},{activity,resolution,attackBreakdown}=selected;
    const extra=rules.filter(rule=>rule.kind==='attackBonus'&&(!rule.key||rule.key==='all'||rule.key===item.type||rule.key===item.system.identifier)).reduce((sum,rule)=>sum+rule.value,0);
    const rollTitle=attackBreakdown?.summary?`Origens (${resolution?.kind==='save'?'CD':'Acerto'}): ${attackBreakdown.summary}${attackBreakdown.notes?.length?` · ${attackBreakdown.notes.join(' · ')}`:''}`:'';
    const useStatus=featureUseStatus(item,actor),scalable=scalableFeatureForItem(item,actor);
    return {...row,img:contentArtwork(item),type:item.type,category:group.label,description:item.type==='style'?item.system.source:descriptionText(item.system.description),source:item.system.source,
      range:activity?.range||'—',roll:activity?techniqueRollPreview(system,actor.type,{activity,resolution},extra):'—',rollTitle,rollSources:attackBreakdown?.summary??'',
      ...damagePreview(item),attackExtra:extra,hasDamage:Boolean(activity?.damageFormula),attack:hasConfiguredAttack(item,activity,resolution),properties:item.system.weapon?.properties?.join(', ')||item.system.traits||'—',
      usesLimited:Boolean(useStatus?.limited??row.usesLimited),usesValue:useStatus?.value??row.usesValue??null,usesMax:useStatus?.max??row.usesMax??null,usesSummary:useStatus?.label??row.usesSummary??'',usesDepleted:Boolean(useStatus?.depleted??row.usesDepleted),scalable,isDial:Boolean(item.system.dial?.model),
      basic:item.system.tags?.includes('basic-ability'),
      origin:receipts.get(item.getFlag?.('oprpg-native','grantReceipt'))?.kind,
      styleFeature:item.system.tags?.some(tag=>tag.startsWith('style:')),
      passive:!activity||activity.activation==='passive'&&!item.system.tags?.includes('swordsman:maneuver')};
  }));
  const needCombat=!context.active||Boolean(context.active.combat);
  const attacks=needCombat?cards.flatMap(card=>{
    const item=itemsById.get(card.id);
    return [...(card.attack?[card]:[]),...(item?.system.variants??[]).filter(v=>hasConfiguredAttack(item,v.activity,v.resolution)).map(v=>{
      const {activity,resolution,attackBreakdown}=activityFor(item,v.id);
      const rollTitle=attackBreakdown?.summary?`Origens (Acerto): ${attackBreakdown.summary}${attackBreakdown.notes?.length?` · ${attackBreakdown.notes.join(' · ')}`:''}`:'';
      return {...card,name:card.name+' · '+v.name,variantId:v.id,canUse:true,passive:false,range:activity.range||'—',roll:techniqueRollPreview(system,actor.type,{activity,resolution},card.attackExtra),rollTitle,rollSources:attackBreakdown?.summary??'',...damagePreview(item,v.id),hasDamage:Boolean(activity.damageFormula),cost:activity.powerCost};
    })];
  }):[];
  const styleChoices=cards.filter(card=>card.origin==='level'&&!itemsById.get(card.id)?.system.identifier);
  const styleChoiceIds=new Set(styleChoices.map(choice=>choice.id));
  const features=cards.filter(card=>(['feature','species','background','personalization','legendary'].includes(card.type)||itemsById.get(card.id)?.flags?.['oprpg-native']?.rokushikiCore)&&!styleChoiceIds.has(card.id));
  const racial=card=>['species','background'].includes(card.type)||['species','background'].includes(card.origin);
  const mastery=card=>Boolean(itemsById.get(card.id)?.flags?.['oprpg-native']?.mastery);
  const style=card=>card.type!=='personalization'&&!card.basic&&!racial(card)&&!mastery(card)&&(card.styleFeature||card.origin==='level');
  const groups=[
    {label:'Características de estilo',items:features.filter(style)},
    {label:'Habilidades básicas',items:features.filter(card=>card.basic)},
    {label:'Maestrias',items:features.filter(mastery)},
    {label:'Singularidades e Defeitos',items:features.filter(card=>card.type==='personalization')},
    {label:'Espécie e antecedente',items:features.filter(racial)},
    {label:'Outras características',items:features.filter(card=>!card.basic&&!racial(card)&&!style(card)&&!mastery(card)&&card.type!=='personalization')}
  ];
  const main=['details','features','techniques','combat','powers','fruit','inventory','personal'];
  const names={details:'Resumo',personal:'Biografia'};
  const bannerStyle=context.styleSummary.find(style=>style.primary)?.identifier;
  const profTraits=collectProficiencyAndResistanceData(actor);
  const referenceContentOnly=['features','masteries','individualities','techniques','powers','inventory','personal','effects','professions','creation','training','fruit'].some(id=>context.active?.[id]);
  const needClassControls=!referenceContentOnly;
  return {
    ...playerEffectContext(actor,context.effects),
    hakiAffinities:[['armament','Armamento'],['observation','Observação'],['king','Rei']].map(([id,label])=>({id,label,selected:system.haki.affinity===id})),
    rokushiki:needClassControls?rokushikiSheetContext(actor):null,
    cyborg:needClassControls?cyborgSheetContext(actor):null,
    guerrilheiro:needClassControls?guerrilheiroSheetContext(actor):null,
    atirador:needClassControls?atiradorSheetContext(actor):null,
    aventureiro:needClassControls?aventureiroSheetContext(actor):null,
    brutamontes:needClassControls?brutamontesSheetContext(actor):null,
    espadachim:needClassControls?espadachimSheetContext(actor):null,
    lutador:needClassControls?lutadorSheetContext(actor):null,
    ninja:needClassControls?ninjaSheetContext(actor):null,
    okama:needClassControls?okamaSheetContext(actor):null,
    samurai:needClassControls?samuraiSheetContext(actor):null,
    blacklegShoot:needClassControls?Boolean(blacklegShootPending(actor)):false,
    blackleg:needClassControls?blacklegSheetContext(actor):null,
    karate:needClassControls?karateSheetContext(actor):null,
    swordsman:needClassControls?swordsmanSheetContext(actor):null,
    referenceContentOnly,
    attributes:['strength','dexterity','constitution','wisdom','will','presence'].map(id=>({...context.attributes.find(attribute=>attribute.id===id),medallion:{strength:'fa-hand-fist',dexterity:'fa-person-running',constitution:'fa-shield-heart',wisdom:'fa-eye',will:'fa-fire-flame-curved',presence:'fa-crown'}[id]})),
    skillGroups:context.skillGroups.map(group=>({...group,abbreviation:{strength:'FOR',dexterity:'DES',constitution:'CON',wisdom:'SAB',will:'VON',presence:'PRE'}[group.attribute??skillAttribute(group.skills[0]?.id,system.skills?.[group.skills[0]?.id])],skills:group.skills.map(skill=>({...skill,icon:{athletics:'fa-person-running',acrobatics:'fa-person-falling',stealth:'fa-user-ninja',sleightOfHand:'fa-hand-sparkles',history:'fa-book',investigation:'fa-magnifying-glass',medicine:'fa-kit-medical',nature:'fa-leaf',survival:'fa-campground',haki:'fa-hand-fist',insight:'fa-eye',perception:'fa-binoculars',supernatural:'fa-star',luck:'fa-dice',performance:'fa-masks-theater',deception:'fa-mask',intimidation:'fa-skull',persuasion:'fa-comments',provocation:'fa-fire'}[skill.id]??'fa-diamond',signedTotal:Number.isFinite(skill.total)?(skill.total>=0?'+':'')+skill.total:'—'}))})),
    referenceMainTabs:main.flatMap(id=>context.tabs.filter(tab=>tab.id===id).map(tab=>({...tab,label:names[id]??tab.label,active:tab.active||(id==='features'&&['masteries','individualities','training','professions','effects','creation'].some(id=>context.active[id]))}))),
    referenceMasteryAffinity:{armament:'Armamento',observation:'Observação',king:'Rei'}[system.haki?.affinity]??'Não definida',
    referenceMasteryOwnedCount:items.filter(item=>item.flags?.['oprpg-native']?.mastery?.kind==='trait').length,
    referenceMoreTabs:context.tabs.filter(tab=>!main.includes(tab.id)),
    referenceFeatureGroups:groups.map(group=>({...group,items:alphabeticalCards(groupFeatureCards(group.items,items,receipts,system))})).filter(group=>group.items.length),
    referenceCombatGroups:needCombat?[{label:'Ataques',items:attacks,icon:'fa-solid fa-crosshairs'},{label:'Características de estilo',items:features.filter(style),icon:'fa-solid fa-gear'},{label:'Maestrias',items:features.filter(mastery),icon:'fa-solid fa-star',mastery:true},{label:'Habilidades básicas',items:features.filter(card=>card.basic),icon:'fa-solid fa-hand-fist'},{label:'Espécie e antecedente',items:features.filter(racial),icon:'fa-solid fa-users'}].map(group=>({...group,items:group.label==='Ataques'?group.items:groupFeatureCards(group.items,items,receipts,system)})).filter(group=>group.items.length||group.mastery):[],
    referenceTechniques:cards.filter(card=>['technique','auxiliary'].includes(card.type)&&itemsById.get(card.id)?.system.activity?.costFamily!=='fruit'),
    referenceFruit:cards.filter(card=>card.type==='fruit'||itemsById.get(card.id)?.system.activity?.costFamily==='fruit'),
    referenceEquipment:cards.filter(card=>['weapon','equipment'].includes(card.type)&&!itemsById.get(card.id)?.flags?.['oprpg-native']?.fruit?.pointActivity),
    referenceFeaturePreview:features.slice(0,6),
    referenceStyleChoices:groupFeatureCards(styleChoices,items,receipts,system).flatMap(group=>group.children??[group]),
    featureGroups:context.featureGroups.map(group=>({...group,items:group.items.filter(row=>!styleChoiceIds.has(row.id))})).filter(group=>group.items.length),
    referenceHakiShield:system.haki.active.includes('endurecimento-defensivo'),
    referenceShieldPercent:Math.max(0,Math.min(100,100*system.haki.shield/(system.haki.shieldMax||1))),
    referenceConditions:[...conditionSet(actor.statuses,{...system.vitality,dead:system.vitalityState?.dead})].map(id=>({id,label:CONDITIONS[id]??id})),
    referenceEffects:context.effects.filter(effect=>effect.active),
    referenceProficiencies:profTraits.weapons.display,
    referenceProficienciesAndResistances:profTraits.summaryRows,
    availableTrainingPoints:availableTrainingPoints(system.training),
    referenceTools:profTraits.tools.display,
    referenceExhaustion:[...context.exhaustionLeft,...context.exhaustionRight],
    referenceBounty:Number.isSafeInteger(system.identity?.bounty)&&system.identity.bounty>=0?`${new Intl.NumberFormat('pt-BR').format(system.identity.bounty)} ฿`:null,
    isNightChild:system.identity?.species?.rareVariation==='filho-da-noite',
    referenceStyleLabel:context.primaryStyleName||'Estilo ainda não escolhido',
    referenceClassStyle:!system.appearance.wallpaper?(bannerStyle||''):'',
    referenceClassArt:!system.appearance.wallpaper?(classBannerArt(bannerStyle)||context.headerArt):context.headerArt
  };
}

export function bindReferenceLists(sheet){
  sheet._referenceController?.abort();sheet._referenceController=new AbortController();
  sheet._referenceListObserver?.disconnect();
  const isGrandLine=sheet.element?.classList?.contains('op-grandline')||Boolean(sheet.element?.closest?.('.op-grandline'));
  // Grand Line bounds card lists purely via CSS; avoid JS ResizeObserver layout thrashing there.
  if(!isGrandLine){
    const allLists=[...sheet.element.querySelectorAll('.op-bounded-cards')];
    const nestedLists=[];
    for(const list of allLists){
      if(list.parentElement?.matches('[data-feature-group]'))list.style.maxHeight='none';
      else nestedLists.push(list);
    }
    if(nestedLists.length){
      let rafId=0;
      const measure=()=>{
        rafId=0;
        const writes=[];
        for(const list of nestedLists){
          const rows=[...list.children].filter(row=>!row.hidden).slice(0,4);
          const gap=parseFloat(getComputedStyle(list).rowGap)||0;
          const height=rows.reduce((sum,row)=>sum+row.getBoundingClientRect().height,0)+gap*Math.max(0,rows.length-1)+4;
          if(height>4)writes.push([list,`${Math.ceil(Math.min(420,height))}px`]);
        }
        for(const [list,value] of writes)list.style.maxHeight=value;
      };
      sheet._referenceListObserver=new ResizeObserver(()=>{
        if(!rafId)rafId=requestAnimationFrame(measure);
      });
      for(const list of nestedLists)for(const row of list.children)sheet._referenceListObserver.observe(row);
    }
  }

  // Foundry does not treat SUMMARY as an input; keep its native keys away from world shortcuts.
  for(const type of ['keydown','keyup'])sheet.element.addEventListener(type,event=>{
    if(event.target.tagName==='SUMMARY'&&['Enter',' '].includes(event.key))event.stopPropagation();
  },{signal:sheet._referenceController.signal});
  for(const select of sheet.element.querySelectorAll('[data-haki-affinity]')){
    select.disabled=!sheet.actor.isOwner;
    select.addEventListener('change',async event=>{
      event.stopPropagation();
      try{
        if(!sheet.actor.isOwner||!['armament','observation','king'].includes(select.value))throw new Error('Aptidão de Haki inválida ou sem permissão.');
        await sheet.actor.update({'system.haki.affinity':select.value});
      }catch(error){select.value=sheet.actor.system.haki.affinity;ui.notifications.error(error.message);}
    },{signal:sheet._referenceController.signal});
  }
  for(const input of sheet.element.querySelectorAll('[data-temporary-hp]')){
    input.disabled=!sheet.actor.isOwner;
    input.addEventListener('change',async event=>{
      event.stopPropagation();
      if(!input.reportValidity())return;
      try{await grantTemporary(sheet.actor,Number(input.value),'replace');}catch(error){ui.notifications.error(error.message);}
    },{signal:sheet._referenceController.signal});
  }
  for(const input of sheet.element.querySelectorAll('[data-scalable-input]')){
    input.disabled=!sheet.actor.isOwner;
    input.addEventListener('change',async event=>{
      event.stopPropagation();
      if(!input.reportValidity())return;
      try{
        const res=await setScalableFeatureValue(sheet.actor,input.dataset.scalableKey,Number(input.value));
        input.value=String(res.value);
        await sheet.render({force:true});
      }catch(error){ui.notifications.error(error.message);}
    },{signal:sheet._referenceController.signal});
  }
  sheet._referenceSearch??=new Map();
  for(const list of sheet.element.querySelectorAll('[data-reference-list]')){
    const key=list.dataset.referenceList,state=sheet._referenceSearch.get(key)??{query:'',kind:'all'};
    sheet._referenceSearch.set(key,state);
    const search=list.querySelector('[data-reference-search]'),rows=[...list.querySelectorAll('[data-item-id].op-refsheet-item,[data-item-id].op-refsheet-equipment-row,[data-item-id].op-gl-item')];
    const refresh=()=>{
      const words=normalizedText(state.query).split(/\s+/).filter(Boolean);let count=0;
      for(const row of rows){row.hidden=!words.every(word=>normalizedText(row.dataset.itemName).includes(word))||(state.kind!=='all'&&state.kind!==row.dataset.itemType);if(!row.hidden)count++;}
      list.querySelector('[data-reference-empty]').hidden=count>0;
      for(const button of list.querySelectorAll('[data-reference-kind]'))button.setAttribute('aria-pressed',String(button.dataset.referenceKind===state.kind));
    };
    if(search){search.disabled=false;search.value=state.query;search.addEventListener('input',()=>{state.query=search.value;refresh();},{signal:sheet._referenceController.signal});}
    for(const button of list.querySelectorAll('[data-reference-kind]')){button.disabled=false;button.addEventListener('click',()=>{state.kind=button.dataset.referenceKind;refresh();},{signal:sheet._referenceController.signal});}
    refresh();
  }
}
