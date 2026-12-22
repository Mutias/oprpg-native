import {masteryMetadata} from './mastery-rules.mjs';
import {masteryDialog} from './mastery-ui.mjs';
import {individualityMetadata} from './individuality-rules.mjs';
import {individualityUseDialog} from './individuality-ui.mjs';
import {rokushikiDialog,rokushikiActivityFields,hasRokushikiTechniqueModifications,rokushikiTechniqueModFields,readRokushikiTechniqueMod,rokushikiTechniqueCostPreview} from './rokushiki-ui.mjs';
import {cyborgDialog,cyborgActivityFields,hasCyborgTechniqueModifications,cyborgTechniqueModFields,readCyborgTechniqueMod} from './cyborg-ui.mjs';
import {cyborgLevel,cyborgAssimilated,cyborgCorporal,cyborgModification} from './cyborg-rules.mjs';
import {guerrilheiroDialog,guerrilheiroActivityFields,hasGuerrilheiroTechniqueModifications,guerrilheiroTechniqueModFields,syncGuerrilheiroTechniqueMod,readGuerrilheiroTechniqueMod,validateGuerrilheiroTechniqueMod,guerrilheiroTechniqueExtraCost} from './guerrilheiro-ui.mjs';
import {guerrilheiroLevel} from './guerrilheiro-rules.mjs';
import {defaultUseOptions,saveUseOptions} from './activity-defaults.mjs';
import {createActivityCard} from './activity-chat.mjs';
import {blacklegDialog,blacklegActivityFields,hasBlacklegTechniqueModifications,blacklegTechniqueModFields,readBlacklegTechniqueMod,validateBlacklegTechniqueMod} from './blackleg-ui.mjs';
import {reviewedBlackleg,blacklegKick,blacklegCredit} from './blackleg-rules.mjs';
import {rokushikiSpecializations} from './rokushiki-rules.mjs';
import {swordActivityFields,readSwordActivity,hasSwordTechniqueModifications,swordTechniqueModFields,readSwordTechniqueMod,swordTechniqueExtraCost} from './swordsman-activity-ui.mjs';
import {revisedSwordsman} from './swordsman-rules.mjs';
import {swordsmanDialog} from './swordsman-ui.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
import {karateDialog} from './karate-ui.mjs';
import {reviewedKarate} from './karate-rules.mjs';
import {atiradorActivityFields,hasAtiradorTechniqueModifications,atiradorTechniqueModFields,readAtiradorTechniqueMod} from './atirador-ui.mjs';
import {aventureiroActivityFields,hasAventureiroTechniqueModifications,aventureiroTechniqueModFields,readAventureiroTechniqueMod} from './aventureiro-ui.mjs';

import {nativePrompt} from './dialog-ui.mjs';
import {racialBoostOptions} from './racial-combat.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
import {activityFor} from './services.mjs';
import {activityCost} from './mechanics.mjs';
import {ACTIVATIONS} from './rules.mjs';
import {activeHakiRank} from './haki-effects.mjs';
import {hakiState} from './haki-rules.mjs';
import {postItemDescription} from './item-description.mjs';
import {validateDamageComponent} from './damage-formula.mjs';
import {featureUseStatus,confirmConsumeUseDialog,isManagedLimitedFeature,useLimitedFeature} from './feature-uses.mjs';
import {isManagedTrainingFeature,useTrainingFeature} from './training-catalog-rules.mjs';
import {issueSheetRollToken,transferSheetTokenToSession} from './chat-auth.mjs';
import {bookVariantMinimum} from './technique-book.mjs';

export const DIRECT_ACTIVITY_TYPES=new Set(['weapon','technique','auxiliary']);

export function getItemActivities(item){
  if(!item?.system?.activity)return [];
  const variants=(item.system.variants??[]).filter(Boolean);
  const primary=item.system.activity;
  const primaryPassiveOnly=primary.activation==='passive'&&!primary.damageFormula?.trim()&&item.system.resolution?.kind!=='attack'&&variants.length>0;
  const list=[];
  if(!primaryPassiveOnly){
    list.push({
      id:'primary',
      variantId:null,
      name:item.name,
      isPrimary:true,
      activity:primary,
      resolution:item.system.resolution
    });
  }
  for(const variant of variants){
    if(bookVariantMinimum(item,variant.id))continue;
    if(item.flags?.['oprpg-native']?.rokushikiCore&&variant.id&&item.actor&&item.actor.type!=='npc'&&!rokushikiSpecializations(item.actor.system).includes(item.flags['oprpg-native'].rokushikiCore))continue;
    list.push({
      id:variant.id,
      variantId:variant.id,
      name:variant.name||'Atividade alternativa',
      isPrimary:false,
      activity:variant.activity,
      resolution:variant.resolution
    });
  }
  return list;
}

function activityChoiceIcon(kind){
  if(kind==='attack')return 'fa-solid fa-swords';
  if(kind==='save')return 'fa-solid fa-shield-halved';
  if(kind==='healing')return 'fa-solid fa-heart-pulse';
  return 'fa-solid fa-bolt';
}

export async function promptActivityChoice(item,activities,{selectVariantFn=null}={}){
  if(typeof selectVariantFn==='function')return selectVariantFn(item,activities);
  const esc=value=>foundry.utils.escapeHTML(String(value??''));
  const rows=activities.map(entry=>{
    const selected=activityFor(item,entry.variantId);
    const kind=selected.resolution?.kind??'utility';
    const actLabel=ACTIVATIONS[selected.activity?.activation]??'Uso';
    const quote=item.actor?.system?activityCost(item,selected.activity,item.actor.system,[...(item.actor.items??[])]):{cost:selected.activity?.powerCost??0};
    const dmg=selected.activity?.damageFormula?.trim()?(selected.resolution?.kind==='healing'?`${selected.activity.damageFormula} · ${selected.resolution.healingType==='temporary'?'PVT':'PV'}`:(DAMAGE_TYPES[selected.resolution?.damageType]?`${selected.activity.damageFormula} · ${DAMAGE_TYPES[selected.resolution.damageType]}`:selected.activity.damageFormula)):'';
    const meta=[actLabel,dmg,selected.activity?.range,quote.cost>0?`${quote.cost} PP`:''].filter(Boolean);
    const title=entry.isPrimary?`${item.name} (Principal)`:entry.name;
    return `<button type="button" class="op-activity-pick-btn" data-variant-choice="${esc(entry.id)}">
      <span class="op-activity-pick-icon" aria-hidden="true"><i class="${activityChoiceIcon(kind)}"></i></span>
      <span class="op-activity-pick-copy">
        <strong>${esc(title)}</strong>
        <span class="op-activity-pick-meta">${meta.map(part=>`<span>${esc(part)}</span>`).join(' · ')}</span>
      </span>
      <i class="fa-solid fa-chevron-right op-activity-pick-chevron" aria-hidden="true"></i>
    </button>`;
  }).join('');

  return new Promise(resolve=>{
    let settled=false;
    const finish=val=>{if(!settled){settled=true;resolve(val);}};
    const Base=foundry.applications.api.DialogV2;
    Base.wait({
      classes:['oprpg-native','op-dialog','op-activity-selector-dialog'],
      window:{title:`${item.name} · Escolher Atividade`},
      position:{width:460},
      rejectClose:false,
      content:`<div class="op-activity-pick-list"><p class="op-activity-pick-intro">Escolha qual atividade deseja executar diretamente:</p>${rows}</div>`,
      render:(_event,app)=>{
        for(const btn of app.element.querySelectorAll('[data-variant-choice]')){
          btn.addEventListener('click',()=>{
            const chosen=activities.find(a=>a.id===btn.dataset.variantChoice);
            finish(chosen?{variantId:chosen.variantId}:null);
            void app.close();
          });
        }
        app.element.querySelector('[data-variant-choice]')?.focus({preventScroll:true});
      },
      buttons:[{action:'opCancel',label:'Cancelar',type:'button',callback:()=>{finish(null);return null;}}]
    }).then(()=>finish(null),()=>finish(null));
  });
}

export async function ensureArmamentFlameDamageType(actor){
  if(!actor||activeHakiRank(actor,'chama-do-armamento')<=0)return true;
  if(hakiState(actor)?.flameDamageType)return true;
  const {armamentFlameDialog}=await import('./haki-panel.mjs');
  const damageType=await armamentFlameDialog(actor);
  if(!damageType)return false;
  const state={...(actor.getFlag?.('oprpg-native','hakiState')??{}),flameDamageType:damageType};
  await actor.update({'flags.oprpg-native.hakiState':state});
  return true;
}

export async function ensureArmamentFlameForItem(item){
  if(!item?.actor)return true;
  if(activeHakiRank(item.actor,'chama-do-armamento')<=0)return true;
  if(item.type!=='technique'&&activeHakiRank(item.actor,'endurecimento-ofensivo')<=0)return true;
  return ensureArmamentFlameDamageType(item.actor);
}

function getFormFields(root){
  const formEl=root?.querySelector?.('form');
  if(formEl?.elements)return formEl.elements;
  return {
    namedItem:name=>root?.querySelector?.(`[name="${name}"]`)??root?.querySelector?.(`select[name="${name}"]`)??root?.querySelector?.(`input[name="${name}"]`)??null
  };
}

function stripTransientUIOptions(options={}){
  const {
    selectVariantFn:_dropSel,
    rollModePromptFn:_dropPrompt,
    techniqueModPromptFn:_dropTechMod,
    rollShortcut:_dropShort,
    rollModeResolved:_dropRes,
    skipRollDialog:_dropSkip,
    skipTechniqueModDialog:_dropSkipTech,
    fromHotbar:_dropHot,
    event:_dropEv,
    configure:_dropCfg,
    saveOnly:_dropSave,
    ...clean
  }=options;
  return clean;
}

export function hasTechniqueModifications(item,selected=null){
  if(!item||!['technique','auxiliary'].includes(item.type))return false;
  const resolved=selected??activityFor(item);
  return hasRokushikiTechniqueModifications(item,resolved)
    ||hasSwordTechniqueModifications(item,resolved)
    ||hasGuerrilheiroTechniqueModifications(item)
    ||hasBlacklegTechniqueModifications(item,resolved)
    ||hasCyborgTechniqueModifications(item,resolved)
    ||hasAtiradorTechniqueModifications(item,resolved)
    ||hasAventureiroTechniqueModifications(item,resolved);
}

export function computeTechniquePreviewCost(item,selected,options={}){
  const actor=item?.actor;
  const activity=selected?.activity??item?.system?.activity;
  if(!actor?.system||!activity)return 0;
  let baseCost=0;
  let rokushikiExtra=0;
  let rokushikiNative=false;
  if(item.flags?.['oprpg-native']?.rokushikiReviewed||item.flags?.['oprpg-native']?.rokushikiCore){
    const rokuPreview=rokushikiTechniqueCostPreview(item,selected,options.rokushiki);
    baseCost=rokuPreview.baseCost;
    rokushikiExtra=rokuPreview.extraCost;
    rokushikiNative=Boolean(rokuPreview.native);
  }else{
    baseCost=activityCost(item,activity,actor.system,[...(actor.items??[])]).cost;
  }
  if(options.cyborg?.freePower)baseCost=0;
  const swordExtra=rokushikiNative?0:swordTechniqueExtraCost(options.swordsman);
  const guerrillaExtra=rokushikiNative?0:guerrilheiroTechniqueExtraCost(item,selected,options.guerrilheiro);
  const blacklegExtra=(options.blackleg?.strike?4:0)+(selected?.resolution?.blacklegParry?Math.max(0,Number(options.blackleg?.parryPoints)||0):0);
  return baseCost+rokushikiExtra+swordExtra+guerrillaExtra+blacklegExtra;
}

export async function promptTechniqueModifications(item,selected,options={}){
  if(typeof options.techniqueModPromptFn==='function')return options.techniqueModPromptFn(item,selected,options);
  const hasRokushiki=hasRokushikiTechniqueModifications(item,selected);
  const hasSwordsman=hasSwordTechniqueModifications(item,selected);
  const hasGuerrilheiro=hasGuerrilheiroTechniqueModifications(item);
  const hasBlackleg=hasBlacklegTechniqueModifications(item,selected);
  const hasCyborg=hasCyborgTechniqueModifications(item,selected);
  const hasAtirador=hasAtiradorTechniqueModifications(item,selected);
  const hasAventureiro=hasAventureiroTechniqueModifications(item,selected);
  if(!hasRokushiki&&!hasSwordsman&&!hasGuerrilheiro&&!hasBlackleg&&!hasCyborg&&!hasAtirador&&!hasAventureiro)return null;

  const sections=[
    hasRokushiki?rokushikiTechniqueModFields(item,selected,options):'',
    hasSwordsman?swordTechniqueModFields(item,selected,options):'',
    hasGuerrilheiro?guerrilheiroTechniqueModFields(item,selected,options):'',
    hasBlackleg?blacklegTechniqueModFields(item,selected,options):'',
    hasCyborg?cyborgTechniqueModFields(item,selected,options):'',
    hasAtirador?atiradorTechniqueModFields(item,selected,options):'',
    hasAventureiro?aventureiroTechniqueModFields(item,selected,options):''
  ].filter(Boolean).join('');
  if(!sections)return null;

  const initialCost=computeTechniquePreviewCost(item,selected,options);
  const balance=item.actor?.system?.power?.value??0;
  const readCurrent=root=>{
    const fields=getFormFields(root);
    return {
      ...(hasRokushiki?{rokushiki:readRokushikiTechniqueMod(fields,options.rokushiki)}:{ }),
      ...(hasSwordsman?{swordsman:readSwordTechniqueMod(fields,options.swordsman)}:{ }),
      ...(hasGuerrilheiro?{guerrilheiro:readGuerrilheiroTechniqueMod(fields,options.guerrilheiro)}:{ }),
      ...(hasBlackleg?{blackleg:readBlacklegTechniqueMod(fields,options.blackleg)}:{ }),
      ...(hasCyborg?{cyborg:readCyborgTechniqueMod(fields,options.cyborg)}:{ }),
      ...(hasAtirador?{atirador:readAtiradorTechniqueMod(fields,options.atirador)}:{ }),
      ...(hasAventureiro?{aventureiro:readAventureiroTechniqueMod(fields,options.aventureiro)}:{ })
    };
  };

  return nativePrompt({
    classes:['oprpg-native','op-dialog','op-flow','op-technique-mod-dialog'],
    position:{width:500},
    window:{title:`${selected.name} · Modificações da Técnica`},
    content:`<div class="op-tech-mod-dialog-body"><header class="op-tech-mod-summary" data-tech-mod-header><span class="op-tech-mod-cost-pill">Custo: <strong data-activity-cost data-tech-mod-cost>${initialCost} PP</strong></span><span class="op-tech-mod-balance">Saldo: <strong>${balance} PP</strong></span></header>${sections}</div>`,
    validate:result=>{
      if(hasGuerrilheiro)validateGuerrilheiroTechniqueMod(result?.guerrilheiro?.special??[],item,selected);
      if(hasBlackleg)validateBlacklegTechniqueMod(result?.blackleg,item,selected);
    },
    render:(_event,app)=>{
      const root=app?.element;
      const update=()=>{
        if(hasGuerrilheiro)syncGuerrilheiroTechniqueMod(root);
        const live=readCurrent(root);
        const nextCost=computeTechniquePreviewCost(item,selected,{
          ...options,
          ...(live.rokushiki?{rokushiki:{...options.rokushiki,...live.rokushiki}}:{ }),
          ...(live.swordsman?{swordsman:{...options.swordsman,...live.swordsman}}:{ }),
          ...(live.guerrilheiro?{guerrilheiro:{...options.guerrilheiro,...live.guerrilheiro}}:{ }),
          ...(live.blackleg?{blackleg:{...options.blackleg,...live.blackleg}}:{ }),
          ...(live.cyborg?{cyborg:{...options.cyborg,...live.cyborg}}:{ }),
          ...(live.atirador?{atirador:{...options.atirador,...live.atirador}}:{ }),
          ...(live.aventureiro?{aventureiro:{...options.aventureiro,...live.aventureiro}}:{ })
        });
        const badge=root?.querySelector?.('[data-tech-mod-cost]');
        if(badge)badge.textContent=`${nextCost} PP`;
      };
      root?.addEventListener?.('input',update);
      root?.addEventListener?.('change',update);
      update();
    },
    ok:{
      label:'Enviar ao chat',
      callback:(_e,_b,app)=>readCurrent(app?.element)
    }
  });
}

export async function activityUseDialog(item,options={}){
 const sheetSession=transferSheetTokenToSession(options.sheetToken)??options.sheetSession??null;
 const mintToken=()=>sheetSession?issueSheetRollToken():null;
 const {sheetToken:_dropToken,sheetSession:_dropSession,...cleanOptions}=options;
 if(item.type==='feature'&&item.system.tags?.includes('basic-ability')){const {useBasicAbility}=await import('./basic-services.mjs');return useBasicAbility(item,{promptConsume:true,sheetToken:mintToken()});}
 if(item.type==='hakiTalent'){const {openHakiControls}=await import('./haki-panel.mjs');return openHakiControls(item.actor);}
  if(!item.actor?.isOwner)throw new Error('Abra um item de um ator sob seu controle.');
  if(item.flags?.['oprpg-native']?.profession?.kind==='feature'){const {professionUseDialog}=await import('./presentation/profession-list.mjs');return professionUseDialog(item,{sheetToken:mintToken()});}
  if(masteryMetadata(item)&&masteryMetadata(item).action!=='damage')return masteryDialog(item.actor,{trait:item.system.identifier,sheetSession});
  if(individualityMetadata(item))return individualityUseDialog(item,{sheetSession});
  if(reviewedBlackleg(item)&&item.system.identifier==='strike'){
    const techniques=item.actor.items.filter(value=>value.type==='technique'&&activityFor(value).resolution.damageType==='bludgeoning'&&activityFor(value).activity.damageFormula);
    if(!techniques.length)throw new Error('Adicione à ficha uma técnica de dano Contundente para receber Strike.');
    const id=await nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Strike · escolher técnica'},content:`<label>Técnica<select name="technique">${techniques.map(value=>`<option value="${value.id}">${foundry.utils.escapeHTML(value.name)}</option>`).join('')}</select></label><p>Acrescenta cinco dados e 4 PP ao custo da técnica. Os recursos serão gastos ao usar o cartão.</p>`,ok:{label:'Enviar técnica com Strike ao chat',callback:(_e,_b,app)=>app.element.querySelector('[name=technique]').value}});
    return id?activityUseDialog(item.actor.items.get(id),{blackleg:{strike:true},skipTechniqueModDialog:!blacklegCredit(item.actor),sheetToken:mintToken()}):null;
  }
  if(item.type==='feature'&&item.flags?.['oprpg-native']?.rokushikiReviewed)return rokushikiDialog(item.actor,{sheetSession});
  if(item.type==='feature'&&item.flags?.['oprpg-native']?.cyborgReviewed)return cyborgDialog(item.actor);
  if(item.type==='feature'&&item.flags?.['oprpg-native']?.guerrilheiroReviewed)return guerrilheiroDialog(item.actor);
  if(item.type==='feature'&&reviewedBlackleg(item))return blacklegDialog(item.actor,{feature:item.system.identifier,sheetSession});
  if(item.type==='feature'&&revisedSwordsman(item))return swordsmanDialog(item.actor,{feature:item.system.identifier,sheetSession});
  if(item.type==='feature'&&reviewedKarate(item))return karateDialog(item.actor,{feature:item.system.identifier,sheetSession});
  if(item.type==='feature'&&isManagedLimitedFeature(item))return useLimitedFeature(item,{promptConsume:cleanOptions.consumeUse===undefined,consumeUse:cleanOptions.consumeUse!==false,sheetToken:mintToken()});
  if(item.type==='training'&&isManagedTrainingFeature(item))return useTrainingFeature(item,{promptConsume:cleanOptions.consumeUse===undefined,consumeUse:cleanOptions.consumeUse!==false,sheetToken:mintToken()});
  let effectiveCleanOptions=cleanOptions;
  const isDirect=DIRECT_ACTIVITY_TYPES.has(item.type);
  if(isDirect&&!effectiveCleanOptions.saveOnly&&!effectiveCleanOptions.configure&&effectiveCleanOptions.variantId===undefined){
    const activities=getItemActivities(item);
    if(activities.length>=2){
      const picked=await promptActivityChoice(item,activities,{selectVariantFn:effectiveCleanOptions.selectVariantFn});
      if(!picked)return null;
      effectiveCleanOptions={...effectiveCleanOptions,variantId:picked.variantId};
    }else if(activities.length===1&&activities[0].variantId!==null){
      effectiveCleanOptions={...effectiveCleanOptions,variantId:activities[0].variantId};
    }
  }
  options=defaultUseOptions(item,effectiveCleanOptions);
  if(!isDirect&&!options.saveOnly&&options.consumeUse===undefined){
   const useStatus=featureUseStatus(item,item.actor);
   if(useStatus?.limited){
    const decision=await confirmConsumeUseDialog(item,useStatus);
    if(!decision)return null;
    options={...options,consumeUse:decision==='consume'};
   }
  }
  const selected=activityFor(item,options.variantId,options.swordsman);
  const racialOptions=racialBoostOptions(item.actor),properties=weaponProperties(item);
  const quote=activityCost(item,selected.activity,item.actor.system,[...item.actor.items]);
  if(!options.configure&&!options.saveOnly){
    if(selected.activity.activation==='passive'&&!selected.activity.damageFormula?.trim()&&selected.resolution.kind!=='attack'){
      return postItemDescription(item);
    }
    if(['technique','auxiliary'].includes(item.type)&&!options.skipTechniqueModDialog&&hasTechniqueModifications(item,selected)){
      const modChoice=await promptTechniqueModifications(item,selected,options);
      if(!modChoice)return null;
      options={
        ...options,
        ...(modChoice.rokushiki?{rokushiki:{...options.rokushiki,...modChoice.rokushiki}}:{ }),
        ...(modChoice.swordsman?{swordsman:{...options.swordsman,...modChoice.swordsman}}:{ }),
        ...(modChoice.guerrilheiro?{guerrilheiro:{...options.guerrilheiro,...modChoice.guerrilheiro}}:{ }),
        ...(modChoice.blackleg?{blackleg:{...options.blackleg,...modChoice.blackleg}}:{ }),
        ...(modChoice.cyborg?{cyborg:{...options.cyborg,...modChoice.cyborg}}:{ }),
        ...(modChoice.atirador?{atirador:{...options.atirador,...modChoice.atirador}}:{ }),
        ...(modChoice.aventureiro?{aventureiro:{...options.aventureiro,...modChoice.aventureiro}}:{ })
      };
    }
    return createActivityCard(item,{...stripTransientUIOptions(options),sheetToken:mintToken()});
  }
  const choice=await nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:580},window:{title:options.saveOnly?'Configurar uso padrão':'Usar com opções'},validate:choice=>{if(choice.guerrilheiro?.special&&new Set(choice.guerrilheiro.special).size!==choice.guerrilheiro.special.length)throw new Error('Escolha efeitos diferentes de Especialista em Combate.');if(choice.extraDamageFormula.trim())validateDamageComponent({formula:choice.extraDamageFormula,type:choice.extraDamageType},item.actor.getRollData());},render:(_event,app)=>{const root=app.element;prefillUseOptions(root,options);const update=()=>{const fields=root.querySelector('form').elements,extra=(fields.namedItem('sword-demonic')?.checked?2:0)+Number(fields.namedItem('sword-shieldDice')?.value??0)+(fields.namedItem('blacklegStrike')?.checked?4:0)+Number(fields.namedItem('blacklegParryPoints')?.value??0)+([fields.guerrilheiroSpecial0?.value,fields.guerrilheiroSpecial1?.value].includes('veloz')?Math.floor((selected.activity.guerrilheiroGrade??item.system.grade)/2):0);root.querySelector('[data-activity-cost]').textContent=String(quote.cost+extra)+' PP';};root.addEventListener('input',update);root.addEventListener('change',update);update();},content:`<fieldset class="op-choice"><legend>${foundry.utils.escapeHTML(selected.name)}</legend><p>Custo calculado: <strong data-activity-cost>${quote.cost} PP</strong> · Saldo: ${item.actor.system.power.value} PP</p>${selected.resolution.kind==='attack'?'<label>CR do alvo (vazio: resolver depois)<input name="targetCR" type="number" min="0"></label>':''}${selected.resolution.kind==='attack'?'<label>Distância até o alvo (m, opcional)<input name="distance" type="number" min="0" step="any"></label>':''}${item.type==='technique'&&item.actor.system.power.value===0?`<label class="op-checkbox"><input name="overload" type="checkbox"> Usar sobrecarga: ${selected.activity.swordsmanGrade??selected.activity.karateGrade??item.system.grade} nível(is) de exaustão</label>`:''}${selected.activity.activation==='powerful'?'<label class="op-checkbox"><input name="prepare" type="checkbox"> Preparar a técnica (ação + poderosa + PP)</label><label>Gatilho<input name="trigger"></label>':''}${item.actor.getFlag('oprpg-native','lifecycle')?.concentration?.prepared?'<label class="op-checkbox"><input name="release" type="checkbox"> Liberar a técnica preparada com reação</label>':''}${item.type==='weapon'&&item.actor.system.combat.state.specialAttacks>0?'<label class="op-checkbox"><input name="expertiseAttack" type="checkbox"> Ataque adicional de expertise (somente dano da arma/munição)</label>':''}${item.type==='weapon'&&!blacklegKick(item)?`<label>Atributo desta empunhadura<select name="attribute"><option value="">Padrão</option><option value="strength">Força</option><option value="dexterity">Destreza (exige Acuidade ou arma à distância)</option>${guerrilheiroLevel(item.actor.system)>=2||cyborgLevel(item.actor.system)>=2||cyborgAssimilated(item)||cyborgCorporal(item)&&cyborgModification(item.actor,'strong-hammer')?'<option value="wisdom">Sabedoria · estilo de combate</option>':''}</select></label>`:''}${item.type==='weapon'&&(properties.twoHands||properties.versatile)?'<label class="op-checkbox"><input name="twoHands" type="checkbox"> Usar duas mãos</label>':''}${item.actor.getFlag('oprpg-native','karate')?.blessing?.available?'<label class="op-checkbox"><input type="checkbox" name="blessing"> Usar ação adicional da Bênção do Mar</label>':''}${item.type==='weapon'&&properties.throwing?'<label class="op-checkbox"><input name="throwing" type="checkbox"> Arremessar a arma</label>':''}${selected.resolution.kind==='attack'&&racialOptions.length?`<label>Benefício racial neste ataque<select name="racialBoost"><option value="">Nenhum / Sulong automático</option>${racialOptions.map(option=>`<option value="${option.value}">${option.label}</option>`).join('')}</select></label><label class="op-checkbox"><input type="checkbox" name="racialAlternative"> Uso racial sem bônus (até cinco usos por descanso longo)</label>`:' '}${rokushikiActivityFields(item)}${cyborgActivityFields(item)}${guerrilheiroActivityFields(item)}${atiradorActivityFields(item)}${aventureiroActivityFields(item)}${blacklegActivityFields(item,selected)}${swordActivityFields(item,selected,options)}${['attack','save'].includes(selected.resolution.kind)?`<details class="op-choice"><summary>Modificadores desta jogada</summary>${selected.resolution.kind==='attack'?'<label>Modificador de acerto<input type="number" name="attackModifier" value="0" min="-1000" max="1000" step="1"></label>':''}<label>Dano adicional (opcional)<input name="extraDamageFormula" placeholder="Ex.: 2d10 ou 5"></label><label>Tipo do dano adicional<select name="extraDamageType">${Object.entries(DAMAGE_TYPES).map(([key,label])=>`<option value="${key}" ${key===selected.resolution.damageType?'selected':''}>${label}</option>`).join('')}</select></label><p>Valem somente para este uso. O mestre pode usar estes campos para os dados de Honra em ataques de oportunidade.</p></details>`:''}<p class="op-hint">O uso registra os custos e recursos da atividade. Confira o alvo e as exceções da fonte antes de confirmar.</p></fieldset>`,ok:{label:options.saveOnly?'Salvar padrão':'Enviar ao chat',callback:(_e,_b,app)=>{
    const fields=app.element.querySelector('form').elements;
    return {rokushiki:{mastered:fields.rokushikiMastered?.checked??true,assassin:fields.rokushikiAssassin?.checked??false,temporaryChoice:fields.rokushikiTemporary?.value??'replace'},cyborg:{certain:fields.cyborgCertain?.checked??false,assimilated:fields.cyborgAssimilated?.checked??false,wisdom:fields.cyborgWisdom?.checked??false,freePower:fields.cyborgFreePower?.checked??false},guerrilheiro:{special:[fields.guerrilheiroSpecial0?.value,fields.guerrilheiroSpecial1?.value].filter(Boolean),transposition:fields.guerrilheiroTransposition?.checked??false},atirador:{powerShot:fields.atiradorPowerShot?.checked??false,bulletCount:fields.atiradorBulletCount?.checked??false,perfectExecution:fields.atiradorPerfectExecution?.checked??false,maxPotential:fields.atiradorMaxPotential?.checked??false},aventureiro:{impatientShot:fields.aventureiroImpatientShot?.checked??false,whapah:fields.aventureiroWhapah?.value||'',outOfCombatFree:fields.aventureiroOutOfCombatFree?.checked??false,damageDice:Math.max(0,Math.trunc(Number(fields.aventureiroDamageDice?.value)||0)),splitTarget:fields.aventureiroSplitTarget?.checked??false},blackleg:{mode:fields.blacklegMode?.value??'normal',strike:fields.blacklegStrike?.checked??false,parryPoints:Number(fields.blacklegParryPoints?.value??0),against:fields.blacklegAgainst?.value??'',credit:fields.blacklegCredit?.value??'none',ifrit:fields.blacklegIfrit?.value??'none',spectre:fields.blacklegSpectre?.value??'none',festival:fields.blacklegFestival?.checked??true,excludeSequence:fields.blacklegExcludeSequence?.checked??false},swordsman:readSwordActivity(fields),attackModifier:Number(fields.attackModifier?.value??0),extraDamageFormula:fields.extraDamageFormula?.value??'',extraDamageType:fields.extraDamageType?.value??'slashing',useBlessing:fields.blessing?.checked??false,racialBoost:fields.racialBoost?.value??'',racialAlternative:fields.racialAlternative?.checked??false,attributeOverride:fields.attribute?.value||null,twoHands:fields.twoHands?.checked??false,throwing:fields.throwing?.checked??false,expertiseAttack:fields.expertiseAttack?.checked??false,targetActorUUID:[...(game.user.targets??[])].length===1?[...(game.user.targets??[])][0].actor?.uuid:null,targetCR:fields.targetCR?.value?Number(fields.targetCR.value):null,targetDistance:fields.distance?.value?Number(fields.distance.value):null,overload:fields.overload?.checked??false,prepare:fields.prepare?.checked??false,trigger:fields.trigger?.value??'',releasePrepared:fields.release?.checked??false};
  }}});
  if(!choice)return null;
  if(options.saveOnly){await saveUseOptions(item,choice,options.variantId);return null;}
  const merged={...options,...choice,swordsman:{...options.swordsman,...choice.swordsman},atirador:{...options.atirador,...choice.atirador},aventureiro:{...options.aventureiro,...choice.aventureiro}};
  return createActivityCard(item,{...stripTransientUIOptions(merged),sheetToken:mintToken()});
}

function prefillUseOptions(root,options){
 const fields=root.querySelector('form').elements;
 const values={attribute:options.attributeOverride??'',twoHands:options.twoHands,throwing:options.throwing};
 for(const [key,value]of Object.entries(options.swordsman??{}))values['sword-'+key]=value;
 for(const [key,value]of Object.entries(options.blackleg??{}))values['blackleg'+key[0].toUpperCase()+key.slice(1)]=value;
 for(let i=0;i<2;i++)values['guerrilheiroSpecial'+i]=options.guerrilheiro?.special?.[i]??'';values.guerrilheiroTransposition=options.guerrilheiro?.transposition;
 values.cyborgWisdom=options.cyborg?.wisdom;values.cyborgCertain=options.cyborg?.certain;values.cyborgAssimilated=options.cyborg?.assimilated;values.cyborgFreePower=options.cyborg?.freePower;
 values.rokushikiMastered=options.rokushiki?.mastered??true;values.rokushikiAssassin=options.rokushiki?.assassin;values.rokushikiTemporary=options.rokushiki?.temporaryChoice??'replace';
 values.atiradorPowerShot=options.atirador?.powerShot;values.atiradorBulletCount=options.atirador?.bulletCount;
 values.aventureiroWhapah=options.aventureiro?.whapah??'';
 const persistent=new Set(['rokushikiMastered','rokushikiAssassin','rokushikiTemporary','cyborgCertain','cyborgAssimilated','cyborgWisdom','guerrilheiroSpecial0','guerrilheiroSpecial1','guerrilheiroTransposition','atiradorPowerShot','aventureiroWhapah','attribute','twoHands','throwing',...['mode','strike','parryPoints','ifrit','spectre','festival'].map(key=>'blackleg'+key[0].toUpperCase()+key.slice(1)),...['weaponId','attackMode','opening','extraDice','dragon','demonic','swift','lion','lionMode','shieldDice','apogeeRange'].map(key=>'sword-'+key)]);
 for(const [name,value]of Object.entries(values)){const field=fields.namedItem(name);if(field){if(field.type==='checkbox')field.checked=Boolean(value);else field.value=String(value??'');}}
 if(options.saveOnly){
  for(const field of root.querySelectorAll('input,select,textarea'))if(!persistent.has(field.name)){field.disabled=true;field.required=false;const label=field.closest('label');if(label)label.hidden=true;}
  for(const details of root.querySelectorAll('details'))if(![...details.querySelectorAll('input,select,textarea')].some(field=>!field.disabled))details.hidden=true;
  for(const hint of root.querySelectorAll('.op-hint'))hint.hidden=true;
  const hint=document.createElement('p');hint.className='op-hint';hint.textContent='Salvo somente para este item e esta variante. Alvos, gatilhos, sobrecarga e modificadores pontuais são definidos em Usar com opções. Salvar não gasta recursos.';root.querySelector('fieldset').prepend(hint);
 }
}
