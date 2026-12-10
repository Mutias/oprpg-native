import {issueSheetRollToken} from './chat-auth.mjs';
import {resolveRollShortcut} from './dialog-ui.mjs';

const LEGACY_TOGGLE_PATTERN=/^Hotbar\.toggleDocumentSheet\(\s*["']([^"']*Item\.[^"']+)["'](?:\s*,[^)]*)?\s*\);?$/;

const ACTIVE_BASIC_ABILITIES=new Set([
  'aprimoramento-de-atributo',
  'quebrador-de-regras',
  'prodigio-do-combate',
  'defesa-ofensiva',
  'primeiros-socorros',
  'retomar-o-folego',
  'sortudo',
  'mente-e-corpo',
  'recuo-estrategico',
  'preparacao-para-a-batalha',
  'superando-limites',
  'gerenciamento-de-energia',
  'perito-em-tecnicas',
  'concentracao-inabalavel'
]);

const PASSIVE_ONLY_TYPES=new Set(['species','style','background','fruit','profession']);

async function postPassiveItem(item,note=''){
  const {postItemDescription}=await import('./item-description.mjs');
  if(item.actor?.isOwner)return postItemDescription(item,{note});
  const esc=value=>globalThis.foundry?.utils?.escapeHTML?.(String(value??''))??String(value??'');
  const {itemDescription}=await import('./item-description.mjs');
  const {CATEGORIES}=await import('./rules.mjs');
  const data={
    speaker:ChatMessage.getSpeaker(),
    content:`<article class="op-info-chat"><header><img src="${esc(item.img)}" alt=""><div><h3>${esc(item.name)}</h3><small>${esc(CATEGORIES[item.type]??item.type)}</small></div></header><div class="op-info-description">${note?`<p class="op-info-use">${esc(note)}</p>`:''}${itemDescription(item)||'<p>Este item ainda não possui descrição.</p>'}${item.system?.source?`<p class="op-info-source">${esc(item.system.source)}</p>`:''}</div></article>`
  };
  ChatMessage.applyMode?.(data);
  return ChatMessage.create(data);
}

export function isPassiveOrDescriptiveItem(item){
  if(!item)return true;
  if(item.system?.dial?.model)return false;
  if(item.type==='equipment')return !item.system?.equipment?.consumable;
  if(PASSIVE_ONLY_TYPES.has(item.type))return true;
  const prof=item.flags?.['oprpg-native']?.profession;
  if(prof?.kind==='feature')return prof.action==='reference'||!prof.action;
  const ind=item.flags?.['oprpg-native']?.individuality;
  if(ind)return !ind.action;
  const mastery=item.flags?.['oprpg-native']?.mastery;
  if(mastery){
    if(mastery.kind==='mastery')return true;
    if(mastery.action==='damage'||['alcance-galatico','batalha-premeditada','voz-soberana'].includes(item.system?.identifier))return false;
    return mastery.action==='passive'||mastery.action==='reference';
  }
  if(item.type==='feature'&&item.system?.tags?.includes('basic-ability')){
    return !ACTIVE_BASIC_ABILITIES.has(item.system?.identifier)&&item.system?.activity?.activation==='passive';
  }
  if(['weapon','technique','auxiliary','legendary'].includes(item.type)){
    const hasAttackOrDamage=Boolean(item.system?.activity?.damageFormula?.trim())||item.system?.resolution?.kind==='attack';
    return item.system?.activity?.activation==='passive'&&!hasAttackOrDamage&&!(item.system?.uses?.max>0);
  }
  if(item.type==='training'){
    return (!item.system?.activity||item.system.activity.activation==='passive')&&!(item.system?.uses?.max>0);
  }
  if(item.type==='hakiTalent')return false;
  const hasUses=Number(item.system?.uses?.max??0)>0;
  const hasDamage=Boolean(item.system?.activity?.damageFormula?.trim());
  const activation=item.system?.activity?.activation;
  return (!activation||activation==='passive')&&!hasUses&&!hasDamage;
}

async function resolveHotbarItem(reference){
  if(!reference)return null;
  if(typeof reference==='object'&&reference.documentName==='Item')return reference;
  if(typeof reference==='string'){
    if(reference.includes('.Item.')||reference.startsWith('Item.')){
      const resolved=await fromUuid(reference).catch(()=>null);
      if(resolved?.documentName==='Item')return resolved;
    }
    const controlled=canvas?.tokens?.controlled?.[0]?.actor??game.user?.character;
    if(controlled){
      return controlled.items.get(reference)
        ??controlled.items.find(i=>i.system?.identifier===reference||i.name===reference)
        ??null;
    }
    return game.items?.get(reference)??null;
  }
  if(typeof reference==='object'){
    if(reference.itemUuid){
      const byUuid=await fromUuid(reference.itemUuid).catch(()=>null);
      if(byUuid?.documentName==='Item')return byUuid;
    }
    const actor=(reference.actorUuid?await fromUuid(reference.actorUuid).catch(()=>null):null)
      ??(reference.actorId?game.actors?.get(reference.actorId):null)
      ??canvas?.tokens?.controlled?.[0]?.actor
      ??game.user?.character;
    if(actor){
      return (reference.itemId?actor.items.get(reference.itemId):null)
        ??(reference.itemName?actor.items.find(i=>i.name===reference.itemName):null)
        ??null;
    }
  }
  return null;
}

export async function executeItemFromHotbar(item,options={}){
  if(!item){
    ui?.notifications?.warn?.('Item da hotbar não encontrado na ficha.');
    return null;
  }
  if(!item.actor)return postPassiveItem(item);
  if(!item.actor.isOwner){
    const error=new Error('Você não tem permissão para acionar este item.');
    ui?.notifications?.error?.(error.message);
    throw error;
  }

  const ev=options.event??globalThis.window?.event??null;
  const shortcut=options.rollShortcut!==undefined?options.rollShortcut:(ev?resolveRollShortcut(ev):null);
  const {event:_dropEvent,...cleanOptions}=options;
  const shiftHeld=Boolean(shortcut?.advantage??(ev?.shiftKey&&!ev?.altKey));
  const altHeld=Boolean(shortcut?.disadvantage??(ev?.altKey&&!ev?.shiftKey));
  const buildActivityOptions=()=>({
    requestId:foundry.utils.randomID(),
    fromHotbar:true,
    ...cleanOptions,
    advantage:Boolean(cleanOptions.advantage||shiftHeld),
    disadvantage:Boolean(cleanOptions.disadvantage||altHeld),
    sheetToken:cleanOptions.sheetToken??issueSheetRollToken()
  });

  if(item.system?.dial?.model){
    const {openRulePanel}=await import('./rule-panel.mjs');
    return openRulePanel(item.actor,{selectedOperation:'dial',dialItemId:item.id});
  }
  if(item.type==='equipment'){
    if(item.system?.equipment?.consumable){
      const {consumeEquipment}=await import('./inventory.mjs');
      return consumeEquipment(item.actor,item);
    }
    return postPassiveItem(item);
  }
  if(PASSIVE_ONLY_TYPES.has(item.type))return postPassiveItem(item);

  if(item.type==='hakiTalent'){
    const learned=item.actor.system?.haki?.learned?.includes(item.uuid);
    if(learned){
      const {hakiControls}=await import('./haki-use.mjs');
      const controls=hakiControls(item);
      if(controls.some(control=>control.kind!=='reference')){
        const {openHakiControls}=await import('./haki-panel.mjs');
        return openHakiControls(item.actor);
      }
    }
    return postPassiveItem(item);
  }

  if(item.flags?.['oprpg-native']?.profession?.kind==='feature'){
    const {professionMeta}=await import('./profession-features.mjs');
    const meta=professionMeta(item);
    if(!meta||meta.action==='reference')return postPassiveItem(item);
    const {professionUseDialog}=await import('./presentation/profession-list.mjs');
    return professionUseDialog(item,{fromHotbar:true,sheetToken:cleanOptions.sheetToken??issueSheetRollToken(),...cleanOptions});
  }

  const {individualityMetadata}=await import('./individuality-rules.mjs');
  const indMeta=individualityMetadata(item);
  if(indMeta){
    if(!indMeta.action)return postPassiveItem(item);
    const {individualityUseDialog}=await import('./individuality-ui.mjs');
    return individualityUseDialog(item,{fromHotbar:true,...cleanOptions});
  }

  const {masteryMetadata}=await import('./mastery-rules.mjs');
  const mastery=masteryMetadata(item);
  if(mastery){
    if(mastery.kind==='mastery')return postPassiveItem(item);
    const {EXPANDED_MASTERY_DEFINITIONS}=await import('./mastery-expanded-catalog.mjs');
    const expanded=EXPANDED_MASTERY_DEFINITIONS[item.system?.identifier];
    const passiveMastery=expanded
      ? ['passive','reference'].includes(expanded.action)
      : mastery.action==='passive'&&!['alcance-galatico','batalha-premeditada','voz-soberana'].includes(item.system?.identifier);
    if(passiveMastery)return postPassiveItem(item);
    if(mastery.action==='damage'){
      const {activityUseDialog}=await import('./activity-use-ui.mjs');
      return activityUseDialog(item,buildActivityOptions());
    }
    const {masteryDialog}=await import('./mastery-ui.mjs');
    return masteryDialog(item.actor,{trait:item.system.identifier});
  }

  if(item.type==='feature'&&item.system?.tags?.includes('basic-ability')){
    const {useBasicAbility}=await import('./basic-services.mjs');
    return useBasicAbility(item,{promptConsume:true,fromHotbar:true,sheetToken:cleanOptions.sheetToken??issueSheetRollToken(),...cleanOptions});
  }

  const {isManagedTrainingFeature}=await import('./training-catalog-rules.mjs');
  const {isManagedLimitedFeature,featureUseStatus}=await import('./feature-uses.mjs');
  if(item.type==='training'){
    if(isManagedTrainingFeature(item)||featureUseStatus(item,item.actor)?.limited||(item.system?.activity&&item.system.activity.activation!=='passive')){
      const {activityUseDialog}=await import('./activity-use-ui.mjs');
      return activityUseDialog(item,buildActivityOptions());
    }
    return postPassiveItem(item);
  }

  const useStatus=featureUseStatus(item,item.actor);
  const reviewedStyle=Boolean(
    item.flags?.['oprpg-native']?.rokushikiReviewed
    ||item.flags?.['oprpg-native']?.cyborgReviewed
    ||item.flags?.['oprpg-native']?.guerrilheiroReviewed
    ||item.flags?.['oprpg-native']?.blacklegReviewed
    ||item.flags?.['oprpg-native']?.swordsmanReviewed
    ||item.flags?.['oprpg-native']?.karateReviewed
  );

  if(item.type==='feature'&&reviewedStyle&&item.system?.activity?.activation==='passive'&&!useStatus?.limited&&!item.system?.activity?.damageFormula?.trim()){
    return postPassiveItem(item);
  }

  if(isPassiveOrDescriptiveItem(item)&&!isManagedLimitedFeature(item)&&!useStatus?.limited&&!reviewedStyle){
    return postPassiveItem(item);
  }

  const {activityUseDialog}=await import('./activity-use-ui.mjs');
  return activityUseDialog(item,buildActivityOptions());
}

export async function useItemMacro(reference,options={}){
  const capturedEvent=options.event??globalThis.window?.event??null;
  const item=await resolveHotbarItem(reference);
  return executeItemFromHotbar(item,capturedEvent&&options.event===undefined?{...options,event:capturedEvent}:options);
}

export function buildItemMacroCommand(uuid){
  return `game.oprpg.useItemMacro(${JSON.stringify(String(uuid))});`;
}

export async function createItemHotbarMacro(data,slot){
  if(!data||data.type!=='Item'||!data.uuid)return null;
  const item=await fromUuid(data.uuid).catch(()=>null);
  if(!item||item.documentName!=='Item')return null;
  const {contentArtwork}=await import('./content-art.mjs');
  const command=buildItemMacroCommand(item.uuid);
  const existing=game.macros?.find?.(m=>m.isOwner&&m.type==='script'&&m.command===command);
  const macro=existing??await Macro.create({
    name:item.name,
    type:'script',
    img:contentArtwork(item)||item.img||'icons/svg/dice-target.svg',
    command,
    flags:{'oprpg-native':{itemMacro:true,itemUuid:item.uuid,itemId:item.id,actorUuid:item.actor?.uuid??null}}
  });
  if(macro&&game.user?.assignHotbarMacro)await game.user.assignHotbarMacro(macro,slot);
  return macro;
}

export function extractLegacyHotbarItemUuid(command){
  const match=String(command??'').trim().match(LEGACY_TOGGLE_PATTERN);
  return match?match[1]:null;
}

export async function upgradeLegacyActorItemHotbarMacros(){
  if(!game?.macros||!game?.user)return 0;
  let upgraded=0;
  for(const macro of game.macros){
    if(!macro.isOwner||macro.type!=='script')continue;
    const legacyUuid=extractLegacyHotbarItemUuid(macro.command);
    if(!legacyUuid)continue;
    await macro.update({
      command:buildItemMacroCommand(legacyUuid),
      'flags.oprpg-native.itemMacro':true,
      'flags.oprpg-native.itemUuid':legacyUuid
    });
    upgraded++;
  }
  return upgraded;
}

export function registerHotbarHooks(){
  Hooks.on('hotbarDrop',(_bar,data,slot)=>{
    if(data?.type!=='Item'||!data?.uuid)return;
    void createItemHotbarMacro(data,slot);
    return false;
  });
}
