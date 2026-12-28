import {openRulePanel} from './rule-panel.mjs';
import {issueSheetDialogSession,issueSheetRollToken} from './chat-auth.mjs';
import {
  shipSpeed,
  shipHasHelmsman,
  shipDamage,
  navalAttack,
  navalManoeuvre,
  navalCollision,
  protectShip,
  navalEmergencyRepair,
  navalStructuralRepair,
  applyShipResinCoating,
  removeShipResinCoating,
  shipVoyageAction,
  previewShipHullDamage,
  cannonRangeStatus,
  resolveShipCrew,
  hasProfession,
  WOODS,
  SHIP_SIZES,
  CANNONS
} from './naval.mjs';
import {hasLearnedTraining} from './training-catalog-rules.mjs';
import {ENGINES,MAST_OPTIONS} from './ship-building.mjs';
import {
  SHIP_STRUCTURE_LIMITS,
  CREW_ROLE_GROUPS,
  CREW_ROLES,
  SHIP_ROLE_FEATURES,
  OFFICIAL_SHIP_ROOMS,
  evaluateShipRooms,
  evaluateShipCrew,
  assignCrewMember,
  updateCrewMemberRoles,
  removeCrewMember as removeCrewEntry,
  addOfficialRoom,
  addCustomRoom,
  updateShipRoom,
  removeShipRoom as removeRoomEntry
} from './ship-crew-rooms.mjs';
import {professionReserveView} from './profession-services.mjs';
import {prepareCharacterContext} from './legacy-layout.mjs';
import {legacyConfigurationActions} from './legacy-config-ui.mjs';
import {expandedConfigurationActions} from './expanded-config-ui.mjs';
import {OPRPGActorSheet} from './sheets.mjs';
import {combatContext} from './combat-rules.mjs';
import {activityFor,grantTemporary} from './services.mjs';
import {damagePreview} from './presentation/damage-preview.mjs';
import {techniqueRollPreview} from './presentation/technique-list.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
import {npcHakiSummary,toggleNpcHakiFeature,toggleNpcHakiCoating,useNpcHakiFeature} from './npc-haki.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
const fmtSigned=value=>Number.isFinite(Number(value))?`${Number(value)>=0?'+':''}${Number(value)}`:'—';
const FORTIFICATIONS={none:'Nenhuma',steel:'Aço',tempered:'Aço temperado'};
const fmtBerries=value=>Number(value||0).toLocaleString('pt-BR');
const resolveActorSync=uuid=>{
  if(!uuid)return null;
  const id=String(uuid).replace(/^Actor\./,'');
  return (typeof fromUuidSync==='function'?fromUuidSync(uuid):null)??globalThis.game?.actors?.get?.(uuid)??globalThis.game?.actors?.get?.(id)??null;
};

function syncShipCrewUpdates(ship,roster,totalAboard,{removedActorUuid='',forceCaptainSync=false}={}){
  const updates={'system.crew.roster':roster,'system.crew.current':totalAboard};
  const findFirstActorByRole=role=>roster.find(m=>m.actorUuid&&m.roles.includes(role));
  const findFirstActorByProf=prof=>roster.find(m=>m.actorUuid&&hasProfession(resolveActorSync(m.actorUuid),prof));
  const captain=findFirstActorByRole('captain');
  if(captain)updates['system.naval.captainUUID']=captain.actorUuid;
  else if(forceCaptainSync||(removedActorUuid&&ship.system.naval?.captainUUID===removedActorUuid))updates['system.naval.captainUUID']='';

  const helmsman=findFirstActorByRole('navigation')&&roster.find(m=>m.actorUuid&&m.roles.includes('navigation')&&hasProfession(resolveActorSync(m.actorUuid),'timoneiro'))||findFirstActorByProf('timoneiro');
  if(helmsman&&(!ship.system.naval?.helmsmanUUID||ship.system.naval?.helmsmanUUID===removedActorUuid))updates['system.naval.helmsmanUUID']=helmsman.actorUuid;
  else if(removedActorUuid&&ship.system.naval?.helmsmanUUID===removedActorUuid)updates['system.naval.helmsmanUUID']='';

  const nav=findFirstActorByProf('navegador');
  if(nav&&(!ship.system.naval?.navigatorUUID||ship.system.naval?.navigatorUUID===removedActorUuid))updates['system.naval.navigatorUUID']=nav.actorUuid;
  else if(removedActorUuid&&ship.system.naval?.navigatorUUID===removedActorUuid)updates['system.naval.navigatorUUID']='';

  const carp=findFirstActorByProf('carpinteiro');
  if(carp&&(!ship.system.naval?.carpenterUUID||ship.system.naval?.carpenterUUID===removedActorUuid))updates['system.naval.carpenterUUID']=carp.actorUuid;
  else if(removedActorUuid&&ship.system.naval?.carpenterUUID===removedActorUuid)updates['system.naval.carpenterUUID']='';

  const eng=findFirstActorByProf('engenheiro');
  if(eng&&(!ship.system.naval?.engineerUUID||ship.system.naval?.engineerUUID===removedActorUuid))updates['system.naval.engineerUUID']=eng.actorUuid;
  else if(removedActorUuid&&ship.system.naval?.engineerUUID===removedActorUuid)updates['system.naval.engineerUUID']='';
  return updates;
}

async function syncShipRoleFeaturesForActor(ship,actorUuid,roles=[]){
  if(!ship?.uuid||!actorUuid)return;
  const linked=(await fromUuid(actorUuid).catch(()=>null))??resolveActorSync(actorUuid);
  if(!linked||!linked.isOwner||linked.type==='ship')return;
  const roleSet=new Set(Array.isArray(roles)?roles:[]);
  const wanted=SHIP_ROLE_FEATURES.filter(def=>{
    const tags=def.system?.tags??[];
    return (roleSet.has('captain')&&tags.includes('ship-role:captain'))||(roleSet.has('firstMate')&&tags.includes('ship-role:firstMate'));
  });
  const wantedIds=new Set(wanted.map(def=>def.system.identifier));
  const items=[...(linked.items??[])];
  const autoItems=items.filter(item=>item.getFlag?.('oprpg-native','shipRoleFeature')===ship.uuid);
  const toRemove=autoItems.filter(item=>!wantedIds.has(item.system?.identifier)).map(item=>item.id);
  if(toRemove.length&&typeof linked.deleteEmbeddedDocuments==='function'){
    await linked.deleteEmbeddedDocuments('Item',toRemove);
  }
  const existingIds=new Set(items.filter(item=>!toRemove.includes(item.id)).map(item=>item.system?.identifier).filter(Boolean));
  const toCreate=wanted.filter(def=>!existingIds.has(def.system.identifier)).map(def=>{
    const copy=structuredClone(def);
    delete copy.id;
    copy.flags={...(copy.flags??{}),'oprpg-native':{...(copy.flags?.['oprpg-native']??{}),shipRoleFeature:ship.uuid}};
    return copy;
  });
  if(toCreate.length&&typeof linked.createEmbeddedDocuments==='function'){
    await linked.createEmbeddedDocuments('Item',toCreate);
  }
}

export async function assignShipActorCrew(ship,actorUuid,roles=[]){
  if(!ship?.isOwner)throw new Error('Sem permissão.');
  const linked=actorUuid?(await fromUuid(actorUuid).catch(()=>null))??resolveActorSync(actorUuid):null;
  if(!linked||linked.type==='ship')throw new Error('Selecione um personagem ou PdN válido.');
  const next=assignCrewMember(ship.system,{kind:'actor',actorUuid:linked.uuid,name:linked.name,roles},linked);
  const updates=syncShipCrewUpdates(ship,next.roster,next.totalAboard);
  await ship.update(updates);
  await syncShipRoleFeaturesForActor(ship,linked.uuid,next.member?.roles??roles);
  return next;
}

export async function addShipGenericCrew(ship,memberData){
  if(!ship?.isOwner)throw new Error('Sem permissão.');
  const next=assignCrewMember(ship.system,{kind:'generic',...memberData},null);
  const updates=syncShipCrewUpdates(ship,next.roster,next.totalAboard);
  await ship.update(updates);
  return next;
}

export async function editShipCrewMember(ship,memberId,patch){
  if(!ship?.isOwner)throw new Error('Sem permissão.');
  const current=(ship.system.crew?.roster??[]).find(m=>m.id===memberId);
  const linked=current?.actorUuid?resolveActorSync(current.actorUuid):null;
  const next=updateCrewMemberRoles(ship.system,memberId,patch,linked);
  const updates=syncShipCrewUpdates(ship,next.roster,next.totalAboard,{forceCaptainSync:Boolean(current?.actorUuid)});
  await ship.update(updates);
  if(current?.actorUuid){
    const edited=next.roster.find(m=>m.id===memberId);
    await syncShipRoleFeaturesForActor(ship,current.actorUuid,edited?.roles??[]);
  }
  return next;
}

export async function removeShipCrewMember(ship,memberId){
  if(!ship?.isOwner)throw new Error('Sem permissão.');
  const current=(ship.system.crew?.roster??[]).find(m=>m.id===memberId);
  const next=removeCrewEntry(ship.system,memberId);
  const updates=syncShipCrewUpdates(ship,next.roster,next.totalAboard,{removedActorUuid:current?.actorUuid||''});
  await ship.update(updates);
  if(current?.actorUuid)await syncShipRoleFeaturesForActor(ship,current.actorUuid,[]);
  return next;
}

function roomCapacityUpdate(ship,roomList){
  const sizeKey=SHIP_STRUCTURE_LIMITS[ship.system.naval?.size]?ship.system.naval.size:'small';
  const limits=SHIP_STRUCTURE_LIMITS[sizeKey];
  const roomsSum=evaluateShipRooms({...ship.system,structure:{...(ship.system.structure||{}),roomList}});
  return {'system.structure.roomList':roomList,'system.crew.capacity':limits.baseMaxCrew+(roomsSum.hasCozinha?5:0)};
}

export async function addShipOfficialRoom(ship,identifier,overrides={}){
  if(!ship?.isOwner)throw new Error('Sem permissão.');
  const roomList=addOfficialRoom(ship.system,identifier,overrides);
  await ship.update(roomCapacityUpdate(ship,roomList));
  return roomList;
}

export async function addShipCustomRoom(ship,customData){
  if(!ship?.isOwner)throw new Error('Sem permissão.');
  const roomList=addCustomRoom(ship.system,customData);
  await ship.update(roomCapacityUpdate(ship,roomList));
  return roomList;
}

export async function editShipRoom(ship,roomId,patch){
  if(!ship?.isOwner)throw new Error('Sem permissão.');
  const roomList=updateShipRoom(ship.system,roomId,patch);
  await ship.update(roomCapacityUpdate(ship,roomList));
  return roomList;
}

export async function toggleShipRoomUpkeep(ship,roomId){
  if(!ship?.isOwner)throw new Error('Sem permissão.');
  const target=(ship.system.structure?.roomList??[]).find(r=>r.id===roomId);
  if(!target)throw new Error('Cômodo não encontrado.');
  const roomList=updateShipRoom(ship.system,roomId,{upkeepPaid:target.upkeepPaid===false});
  await ship.update(roomCapacityUpdate(ship,roomList));
  return roomList;
}

export async function removeShipRoom(ship,roomId){
  if(!ship?.isOwner)throw new Error('Sem permissão.');
  const roomList=removeRoomEntry(ship.system,roomId);
  await ship.update(roomCapacityUpdate(ship,roomList));
  return roomList;
}

export async function spendNpcLegendaryAction(actor,cost=1){
  if(!actor?.isOwner)throw new Error('Sem permissão.');
  const current=Number(actor.system.legendaryActions?.value??0);
  if(current<cost)throw new Error('Sem usos de Ação Lendária restantes nesta rodada.');
  await actor.update({'system.legendaryActions.value':current-cost});
  return current-cost;
}

export async function rechargeNpcLegendaryActions(actor){
  if(!actor?.isOwner)throw new Error('Sem permissão.');
  const max=Math.max(0,Number(actor.system.legendaryActions?.max??0));
  await actor.update({'system.legendaryActions.value':max});
  return max;
}

export async function spendNpcLegendaryResistance(actor){
  if(!actor?.isOwner)throw new Error('Sem permissão.');
  const current=Number(actor.system.npcFeatures?.legendaryResistance?.value??0);
  if(current<1)throw new Error('Sem Resistências Lendárias restantes.');
  await actor.update({'system.npcFeatures.legendaryResistance.value':current-1});
  return current-1;
}

export async function restoreNpcLegendaryResistance(actor){
  if(!actor?.isOwner)throw new Error('Sem permissão.');
  const max=Math.max(0,Number(actor.system.npcFeatures?.legendaryResistance?.max??0));
  await actor.update({'system.npcFeatures.legendaryResistance.value':max});
  return max;
}

export async function toggleNpcReactionState(actor){
  if(!actor?.isOwner)throw new Error('Sem permissão.');
  const used=Boolean(actor.system.combat?.state?.reactionUsed);
  await actor.update({'system.combat.state.reactionUsed':!used});
  return !used;
}

export function buildNpcSummary(actor,context={}){
  const system=actor.system,items=[...(actor.items??[])];
  const legendaryValue=Math.max(0,Number(system.legendaryActions?.value??0));
  const legendaryMax=Math.max(0,Number(system.legendaryActions?.max??0));
  const resistanceValue=Math.max(0,Number(system.npcFeatures?.legendaryResistance?.value??0));
  const resistanceMax=Math.max(0,Number(system.npcFeatures?.legendaryResistance?.max??0));
  let ctx=null;
  try{ctx=combatContext(globalThis.game?.combat,actor);}catch{}
  const combatState=system.combat?.state??{};
  const reactive=Boolean(system.npcFeatures?.reactive);
  const reactionAvailable=reactive&&ctx?combatState.reactionEpoch!==ctx.globalEpoch||!combatState.reactionUsed:!combatState.reactionUsed;
  const stripHtml=html=>String(html??'').replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  const formatItem=item=>{
    const selected=item.system?.activity?activityFor(item):{activity:null,resolution:null};
    const preview=damagePreview(item);
    const roll=selected.activity?techniqueRollPreview(system,actor.type,selected):'';
    const range=selected.activity?.range||'—';
    const act=selected.activity?.activation??item.system?.activity?.activation??'passive';
    const uses=item.system?.uses;
    const usesLabel=uses?.recovery==='recharge'
      ?`Recarga ${uses.rechargeThreshold??5}–6`
      :(uses?.max>0?`${uses.value}/${uses.max}${uses.recovery==='day'?'/dia':uses.recovery==='short'?'/enc.':''}`:'');
    const hasDamage=Boolean(preview.damage&&preview.damage!=='—'&&preview.damage!=='Configurar dano');
    const damageBadge=hasDamage?preview.damage.replace(/\n/g,' + '):'';
    const rollBadge=roll&&roll!=='—'?roll:'';
    const gradeLabel=item.type==='technique'&&item.system?.grade?`${item.system.grade}º Grau`:'';
    const rangeBadge=range&&range!=='—'?range:'';
    const legendaryCost=item.system?.resolution?.legendaryCost>1?item.system.resolution.legendaryCost:0;
    const cost=selected.activity?.powerCost||0;
    const meta=[gradeLabel,rollBadge,damageBadge,rangeBadge,usesLabel].filter(Boolean).join(' · ')||(act==='legendary'?'Ação Lendária':act==='reaction'?'Reação':act==='bonus'?'Ação Bônus':act==='powerful'?'Ação Poderosa':act==='action'?'Ação':'Passivo');
    const summary=stripHtml(item.system?.description);
    const isRollable=Boolean(item.system?.activity)&&act!=='passive'&&(['attack','save','healing'].includes(selected.resolution?.kind)||cost>0||(uses?.max??0)>0);
    return {
      id:item.id,
      type:item.type,
      name:item.name,
      meta,
      gradeLabel,
      rollBadge,
      damageBadge,
      rangeBadge,
      usesLabel,
      legendaryCost,
      activation:act,
      summary,
      cost,
      isRollable,
      canUse:Boolean(item.system?.activity)&&act!=='passive'
    };
  };
  const legendaryItems=[],reactionItems=[],bonusActions=[],powerfulItems=[],actionItems=[],otherActionItems=[],aspectItems=[];
  if(context.includeItems!==false){
    for(const item of items){
      const entry=formatItem(item);
      const isLegendary=item.type==='legendary'||entry.activation==='legendary';
      if(isLegendary){legendaryItems.push(entry);continue;}
      if(entry.activation==='reaction'){reactionItems.push(entry);continue;}
      if(entry.activation==='bonus'){bonusActions.push(entry);continue;}
      if(entry.activation==='powerful'){powerfulItems.push(entry);continue;}
      if(entry.activation==='action'||(item.type==='weapon'&&entry.activation!=='passive')){actionItems.push(entry);continue;}
      if(item.system?.activity&&entry.activation!=='passive'){otherActionItems.push(entry);continue;}
      if(item.type==='feature'&&(!item.system?.activity||item.system.activity.activation==='passive'))aspectItems.push(entry);
    }
  }
  const mit=system.damageMitigation??{};
  const fmtTypes=list=>(list??[]).map(key=>DAMAGE_TYPES[key]??key).join(', ');
  const mitigationParts=[mit.resistances?.length?`Resist.: ${fmtTypes(mit.resistances)}`:'',mit.immunities?.length?`Imun.: ${fmtTypes(mit.immunities)}`:'',mit.vulnerabilities?.length?`Vuln.: ${fmtTypes(mit.vulnerabilities)}`:''].filter(Boolean);
  const saveSummary=(context.attributes??[]).filter(a=>a.manualProficient||a.grantedProficiency).map(a=>({id:a.id,label:a.label,abbreviation:a.abbreviation,saveTotal:a.saveTotal,signedSaveTotal:fmtSigned(a.saveTotal)}));
  const notableSkills=(context.skillGroups??[]).flatMap(g=>g.skills).filter(s=>s.manualProficient||s.bonus||Number.isFinite(s.override));
  const walkDist=Number(system.effectiveMovement??system.movement?.distance??0);
  const swimDist=Number(system.movement?.swimming??0);
  const flyDist=Number(system.movement?.flying??0);
  const climbDist=Number(system.movement?.climbing??0);
  const moveParts=[];
  if(walkDist>0||(swimDist<=0&&flyDist<=0&&climbDist<=0))moveParts.push(`${walkDist||9} m`);
  if(swimDist>0)moveParts.push(`Nado ${swimDist} m`);
  if(flyDist>0)moveParts.push(`Voo ${flyDist} m`);
  if(climbDist>0)moveParts.push(`Escalada ${climbDist} m`);
  const npcHaki=npcHakiSummary(actor);
  const conditionImmunities=String(system.conditionImmunities??'').trim();
  return {
    legendaryValue,
    legendaryMax,
    canSpendLegendary:Boolean(context.canUse)&&legendaryValue>0,
    legendaryPips:Array.from({length:legendaryMax},(_,index)=>({index,number:index+1,filled:index<legendaryValue})),
    resistanceValue,
    resistanceMax,
    canSpendResistance:Boolean(context.canUse)&&resistanceValue>0,
    resistancePips:Array.from({length:resistanceMax},(_,index)=>({index,number:index+1,filled:index<resistanceValue})),
    reactive,
    reactionAvailable,
    reactionModeLabel:reactive?'Reativo (1/turno)':'1 por rodada',
    legendaryItems,
    reactionItems,
    actionItems,
    powerfulItems,
    otherActionItems,
    bonusActions,
    aspectItems,
    saveSummary,
    notableSkills,
    formattedXP:fmtBerries(system.rewardXP),
    movementPrimary:`${walkDist||9} m`,
    movementExtras:moveParts.slice(1).join(' · '),
    movementSummary:moveParts.join(' · '),
    npcHaki,
    conditionImmunities,
    mitigationSummary:mitigationParts.join(' · ')
  };
}

export async function toggleShipAnchor(actor){
  if(!actor?.isOwner||actor.type!=='ship')throw new Error('Selecione uma embarcação sob seu controle.');
  const next=!actor.system.naval?.anchorDown;
  await actor.update({'system.naval.anchorDown':next,...(next?{'system.naval.currentKnots':0,'system.movement.distance':0}:{})});
  return next;
}

export async function adjustShipKnots(actor,delta){
  if(!actor?.isOwner||actor.type!=='ship'||!Number.isFinite(delta))throw new Error('Ajuste de nós inválido.');
  if(delta>0&&actor.system.naval?.anchorDown)throw new Error('Recolha a âncora antes de acelerar.');
  const max=shipSpeed(actor.system).maximum;
  const next=Math.max(0,Math.min(max,(actor.system.naval?.currentKnots??0)+delta));
  await actor.update({'system.naval.currentKnots':next,'system.movement.distance':0.75*next});
  return next;
}

export async function addShipCannon(actor,model){
  if(!actor?.isOwner||actor.type!=='ship')throw new Error('Sem permissão.');
  if(!CANNONS[model])throw new Error('Modelo de canhão desconhecido.');
  const list=[...(actor.system.naval?.cannons??[])].map(slot=>({...slot}));
  list.push({model,destroyed:false});
  await actor.update({'system.naval.cannons':list});
  return list;
}

export async function removeShipCannon(actor,index){
  if(!actor?.isOwner||actor.type!=='ship')throw new Error('Sem permissão.');
  const list=(actor.system.naval?.cannons??[]).filter((_,idx)=>idx!==index).map(slot=>({...slot}));
  await actor.update({'system.naval.cannons':list});
  return list;
}

export async function reloadShipCannon(actor,index){
  if(!actor?.isOwner||actor.type!=='ship')throw new Error('Sem permissão.');
  const list=(actor.system.naval?.cannons??[]).map(slot=>({...slot}));
  const target=list[index];if(!target)throw new Error('Canhão não encontrado.');
  const wasDestroyed=Boolean(target.destroyed);
  target.destroyed=!wasDestroyed;
  const fired=(actor.system.naval?.state?.cannons??[]).filter(i=>i!==index);
  await actor.update({'system.naval.cannons':list,...(wasDestroyed?{'system.naval.state.cannons':fired}:{})});
  return target;
}

export class OriginalLayoutNPCSheet extends OPRPGActorSheet{
  async close(options){this._npcController?.abort();return super.close(options);}
  static DEFAULT_OPTIONS={
    classes:['oprpg-native','op-document-sheet','op-reference','op-npc-sheet','sheet','actor','npc'],
    position:{width:1240,height:880},
    actions:{
      ...legacyConfigurationActions,
      ...expandedConfigurationActions,
      spendLegendaryAction:async function(){try{return await spendNpcLegendaryAction(this.actor);}catch(error){ui.notifications.error(error.message);}},
      rechargeLegendaryActions:async function(){try{return await rechargeNpcLegendaryActions(this.actor);}catch(error){ui.notifications.error(error.message);}},
      spendLegendaryResistance:async function(){try{return await spendNpcLegendaryResistance(this.actor);}catch(error){ui.notifications.error(error.message);}},
      restoreLegendaryResistance:async function(){try{return await restoreNpcLegendaryResistance(this.actor);}catch(error){ui.notifications.error(error.message);}},
      toggleNpcReaction:async function(){try{return await toggleNpcReactionState(this.actor);}catch(error){ui.notifications.error(error.message);}},
      toggleNpcHakiFeature:async function(_e,t){try{return await toggleNpcHakiFeature(this.actor,t.dataset.featureId);}catch(error){ui.notifications.error(error.message);}},
      toggleNpcHakiCoating:async function(){try{return await toggleNpcHakiCoating(this.actor);}catch(error){ui.notifications.error(error.message);}},
      useNpcHakiFeature:async function(_e,t){try{return await useNpcHakiFeature(this.actor,t.dataset.featureId);}catch(error){ui.notifications.error(error.message);}}
    }
  };
  static PARTS={body:{template:'systems/oprpg-native/templates/legacy/npc.hbs',templates:['systems/oprpg-native/templates/legacy/npc-header.hbs','systems/oprpg-native/templates/grandline/imperial-attributes.hbs','systems/oprpg-native/templates/groups.hbs'],scrollable:['.op-npc-body']}};
  _preSyncPartState(partId,newElement,priorElement,state){
    super._preSyncPartState(partId,newElement,priorElement,state);
    state.npcDetails=state.npcDetails??{};
    for(const details of priorElement.querySelectorAll('details[data-sync]'))state.npcDetails[details.dataset.sync]=details.open;
  }
  _syncPartState(partId,newElement,priorElement,state){
    for(const details of newElement.querySelectorAll('details[data-sync]')){
      const open=state.npcDetails?.[details.dataset.sync];if(open!==undefined)details.open=open;
    }
    super._syncPartState(partId,newElement,priorElement,state);
    if(this._resetTabScroll){const body=newElement.querySelector('.op-npc-body');if(body)body.scrollTop=0;this._resetTabScroll=false;}
  }
  async _prepareContext(options){
    if(this.editMode===undefined)this.editMode=this.actor.isOwner;
    const context=await prepareCharacterContext(this,options),system=this.actor.system;
    const hakiShieldMax=Number(system.haki?.shieldMax??0);
    context.attributes=(context.attributes??[]).map(attribute=>({...attribute,signedSaveTotal:fmtSigned(attribute.saveTotal)}));
    context.skillGroups=(context.skillGroups??[]).map(group=>({...group,skills:group.skills.map(skill=>({...skill,signedTotal:Number.isFinite(skill.total)?(skill.total>=0?'+':'')+skill.total:'—'}))}));
    context.referenceHakiShield=Boolean(system.haki?.active?.includes('endurecimento-defensivo')||hakiShieldMax>0);
    context.referenceShieldPercent=Math.max(0,Math.min(100,100*(system.haki?.shield??0)/(hakiShieldMax||1)));
    const tabLabels={details:'Bloco',powers:'Haki',effects:'Itens & Efeitos',personal:'Notas'};
    const visibleTabs=['details','powers','effects','personal'];
    context.tabs=visibleTabs.map(id=>({id,label:tabLabels[id],active:Boolean(context.active?.[id])}));
    context.featureGroups=(context.featureGroups??[]).filter(g=>!['style','background','personalization'].includes(g.type)||g.items.length>0);
    context.npcSummary=buildNpcSummary(this.actor,{...context,includeItems:Boolean(context.active?.details)});
    return context;
  }
  async _onRender(context,options){
    await super._onRender(context,options);
    this._npcController?.abort();this._npcController=new AbortController();
    const signal=this._npcController.signal;
    for(const field of this.element.querySelectorAll('.op-npc-layout input:not([data-op-list-control]),.op-npc-layout select:not([data-op-list-control]),.op-npc-layout textarea'))field.disabled=!context.editable||field.dataset.derived==='true';
    for(const field of this.element.querySelectorAll('[name="system.vitality.value"],[name="system.power.value"],[name="system.haki.shield"],[data-temporary-hp]'))field.disabled=!context.canUse;
    for(const button of this.element.querySelectorAll('[data-action="rollInitiative"],[data-action="rollAttribute"],[data-action="rollSkill"],[data-action="useItem"]'))button.disabled=!context.canUse;
    for(const input of this.element.querySelectorAll('[data-temporary-hp]')){
      input.addEventListener('change',async event=>{
        event.stopPropagation();if(!input.reportValidity())return;
        try{await grantTemporary(this.actor,Number(input.value),'replace');}catch(error){ui.notifications.error(error.message);}
      },{signal});
    }
    if(this._focusNpcTabId){
      const targetTab=this.element.querySelector(`#npc-tab-${CSS.escape(context.sheetUid)}-${CSS.escape(this._focusNpcTabId)}`);
      this._focusNpcTabId=null;
      targetTab?.focus();
    }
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
      const nextTab=tabs[nextIdx];
      for(const tab of tabs)tab.setAttribute('tabindex',tab===nextTab?'0':'-1');
      this._focusNpcTabId=nextTab.dataset.tab||null;
      nextTab.click();
    },{signal});
  }
}

export function buildShipCombatSummary(actor,uiState={},options={}){
  const system=actor?.system??{};
  const naval=system.naval??{};
  const navalSummary=options.navalSummary??{};
  const crewSummary=options.crewSummary??{};
  const resolveActor=options.resolveActor??resolveActorSync;
  const allActors=Array.isArray(options.actors)?options.actors:[...(globalThis.game?.actors??[])];
  const phase=['helm','artillery','defense'].includes(uiState.phase)?uiState.phase:'helm';
  const combatCtx=options.combatCtx??null;
  const inCombat=Boolean(combatCtx);
  const isOwnTurn=Boolean(combatCtx?.isOwnTurn);
  const turnStatusLabel=inCombat?(isOwnTurn?'Turno do Navio':'Aguardando turno'):'Fora de combate';
  const turnStatusClass=inCombat?(isOwnTurn?'is-good':'is-warn'):'';
  const roster=Array.isArray(system.crew?.roster)?system.crew.roster:[];
  const captainFromRoster=roster.find(entry=>entry?.actorUuid&&Array.isArray(entry.roles)&&entry.roles.includes('captain'));
  const captain=resolveShipCrew(actor,'captain')??(captainFromRoster?resolveActor(captainFromRoster.actorUuid):null);
  const helmsman=resolveShipCrew(actor,'helmsman');
  const carpenter=resolveShipCrew(actor,'carpenter');
  const navigator=resolveShipCrew(actor,'navigator');
  const hasHelmsman=Boolean(navalSummary.hasHelmsman??shipHasHelmsman(system,helmsman));
  const maxManoeuvres=Number(navalSummary.maxManoeuvres??(hasHelmsman?6:1));
  const stateObj=(combatCtx&&naval.state?.epoch===combatCtx.ownEpoch?naval.state:null)??(!combatCtx&&naval.state?.epoch?naval.state:{manoeuvresUsed:0,cannons:[],hadHit:false,testBonus:0});
  const manoeuvresUsed=Math.max(0,Number(navalSummary.manoeuvresUsed??stateObj.manoeuvresUsed??0));
  const remainingManoeuvres=Math.max(0,maxManoeuvres-manoeuvresUsed);
  const manoeuvrePips=Array.from({length:maxManoeuvres},(_,i)=>({filled:i<remainingManoeuvres}));
  const surfActive=Boolean([...(actor?.effects??[])].some(e=>!e.disabled&&e.flags?.['oprpg-native']?.navalSurf));
  const anchorDown=Boolean(naval.anchorDown);
  const speedMaximum=Number(navalSummary.maximum??shipSpeed(system).maximum??0);
  const currentKnots=Number(naval.currentKnots??0);
  const canImpulse=hasHelmsman&&remainingManoeuvres>=3&&!anchorDown;
  const canSurf=hasHelmsman&&remainingManoeuvres>=4;
  const canAdjustSpeed=!anchorDown&&speedMaximum>=2&&remainingManoeuvres>=1;
  const targetCandidates=allActors.filter(a=>a?.type==='ship'&&a!==actor&&a.isOwner);
  const selectedTarget=targetCandidates.find(a=>a.uuid===uiState.targetUuid)??targetCandidates[0]??null;
  const targetShips=targetCandidates.map(s=>({
    uuid:s.uuid,
    name:s.name,
    cr:Number(s.system?.defense?.rating??10),
    hp:Number(s.system?.vitality?.value??0),
    maxHp:Number(s.system?.vitality?.max??0),
    surf:Boolean([...(s.effects??[])].some(e=>!e.disabled&&e.flags?.['oprpg-native']?.navalSurf)),
    selected:selectedTarget?.uuid===s.uuid
  }));
  const targetSurf=Boolean(targetShips.find(s=>s.selected)?.surf);
  const selectedTargetSummary=targetShips.find(s=>s.selected)??null;
  const ammoItems=[...(actor?.items??[])].filter(item=>item.type==='equipment').sort((a,b)=>(b.system?.ammunitionDamage?1:0)-(a.system?.ammunitionDamage?1:0));
  const selectedAmmo=ammoItems.find(a=>a.id===uiState.ammoId)??ammoItems[0]??null;
  const ammoOptions=ammoItems.map(a=>({
    id:a.id,
    name:a.name,
    quantity:Number(a.system?.equipment?.quantity??0),
    damage:a.system?.ammunitionDamage||'',
    selected:selectedAmmo?.id===a.id
  }));
  const captainPre=Number(captain?.system?.attributes?.presence?.modifier??0);
  const gunnerDexMods=roster.filter(entry=>entry?.actorUuid&&Array.isArray(entry.roles)&&(entry.roles.includes('gunner')||entry.roles.includes('masterAtArms'))).map(entry=>resolveActor(entry.actorUuid)?.system?.attributes?.dexterity?.modifier).filter(Number.isFinite);
  const defaultGunnerDex=gunnerDexMods.length?Math.max(...gunnerDexMods):0;
  const rawGunnerDex=uiState.gunnersDex;
  const effectiveGunnerDex=(rawGunnerDex!==''&&rawGunnerDex!==null&&rawGunnerDex!==undefined&&Number.isFinite(Number(rawGunnerDex)))?Number(rawGunnerDex):defaultGunnerDex;
  const hasMasterAtArms=Boolean(crewSummary.hasMasterAtArms??roster.some(entry=>Array.isArray(entry?.roles)&&entry.roles.includes('masterAtArms')));
  const masterAtArmsBonus=hasMasterAtArms?3:0;
  const hasBombardeador=Boolean(captain&&hasLearnedTraining(captain,'bombardeador'));
  const bombardeadorBonus=hasBombardeador?Number(captain.system?.proficiency?.bonus??0):0;
  const strategy=['attack','test','bombardment'].includes(uiState.strategy)?uiState.strategy:'attack';
  const hadHit=Boolean(stateObj.hadHit);
  const testBonus=Number(stateObj.testBonus??0);
  const baseAttackBonus=Math.max(captainPre,effectiveGunnerDex)+masterAtArmsBonus+bombardeadorBonus;
  const sizeKeys=Object.keys(SHIP_SIZES);
  const sizeIdx=Math.max(0,sizeKeys.indexOf(naval.size));
  const rhythmBonus=hasHelmsman?3+2*sizeIdx:0;
  const maxVolley=3+rhythmBonus;
  const firedList=Array.isArray(stateObj.cannons)?stateObj.cannons:[];
  const firedCount=firedList.length;
  const rhythmActive=hasHelmsman&&firedCount>=1&&firedCount<maxVolley;
  const rawCannons=navalSummary.cannons??(naval.cannons??[]).map((slot,index)=>{
    const profile=CANNONS[slot.model]??CANNONS.common;
    const firedThisTurn=firedList.includes(index);
    return {index,number:index+1,model:slot.model,name:profile.name,bonusLabel:profile.save?`CD ${profile.save}`:`+${profile.bonus}`,rangeLabel:`${profile.normal}/${profile.max} m`,damageLabel:profile.formula??`×${profile.multiplier} mun.`,hp:profile.hp,destroyed:Boolean(slot.destroyed),firedThisTurn,statusLabel:slot.destroyed?'Destruído':firedThisTurn?'Disparado':'Pronto'};
  });
  const distance=Number.isFinite(Number(uiState.distance))&&uiState.distance!==''&&uiState.distance!==null&&uiState.distance!==undefined?Math.max(0,Number(uiState.distance)):(CANNONS[rawCannons[0]?.model]?.normal??90);
  const energyPrepared=Boolean(uiState.energyPrepared);
  const hasEnergyCannon=rawCannons.some(c=>Boolean(CANNONS[c.model]?.batteries));
  const cannons=rawCannons.map(c=>{
    const profile=CANNONS[c.model]??CANNONS.common;
    const range=cannonRangeStatus(profile,distance);
    const totalMod=baseAttackBonus+Number(profile.bonus??0)+(strategy==='attack'?testBonus:0);
    const attackLabel=profile.save?`CD ${profile.save} DES`:`${totalMod>=0?'+':''}${totalMod} acerto`;
    const isEnergy=Boolean(profile.batteries);
    const canFire=!c.destroyed&&(rhythmActive||!c.firedThisTurn)&&range.key!=='out'&&Boolean(selectedTarget)&&Boolean(selectedAmmo)&&(!isEnergy||energyPrepared);
    return {...c,attackLabel,range,isEnergy,batteries:profile.batteries??0,canFire};
  });
  const damageAmount=Math.max(0,Math.trunc(Number(uiState.damageAmount)||0));
  const maxManeuverDice=Number(navalSummary.maneuverReserve?.value??0);
  const maneuverDice=Math.max(0,Math.trunc(Number(uiState.maneuverDice)||0));
  const damagePreview=previewShipHullDamage(system,damageAmount,maneuverDice);
  const activeProtectors=[...(actor?.effects??[])]
    .filter(e=>e.flags?.['oprpg-native']?.shipProtector)
    .map(e=>{
      const uuid=e.flags['oprpg-native'].shipProtector;
      const doc=resolveActor(uuid);
      return {effectId:e.id,uuid,name:doc?.name??String(e.name??'').replace(/^Proteção\s*·\s*/,'')};
    });
  const protectorBonus=activeProtectors.length;
  const activeProtectorUuids=new Set(activeProtectors.map(p=>p.uuid));
  const protectorCandidates=allActors
    .filter(a=>a?.type!=='ship'&&a.isOwner&&(a.system?.progression?.level??0)>=8&&!activeProtectorUuids.has(a.uuid))
    .map(a=>({uuid:a.uuid,name:a.name,level:a.system?.progression?.level??8,selected:a.uuid===uiState.protectorUuid}));
  if(protectorCandidates.length&&!protectorCandidates.some(c=>c.selected))protectorCandidates[0].selected=true;
  const ramAttribute=uiState.ramAttribute==='wisdom'?'wisdom':'strength';
  const canCollide=currentKnots>14;
  return {
    phase,
    isHelm:phase==='helm',
    isArtillery:phase==='artillery',
    isDefense:phase==='defense',
    inCombat,
    isOwnTurn,
    turnStatusLabel,
    turnStatusClass,
    hasHelmsman,
    maxManoeuvres,
    manoeuvresUsed,
    remainingManoeuvres,
    manoeuvrePips,
    surfActive,
    anchorDown,
    currentKnots,
    speedMaximum,
    canImpulse,
    canSurf,
    canAdjustSpeed,
    headingDegrees:Number(naval.headingDegrees??0),
    headingLabel:String(Number(naval.headingDegrees??0)).padStart(3,'0'),
    targetShips,
    selectedTarget:selectedTargetSummary,
    hasTarget:Boolean(selectedTarget),
    targetSurf,
    ammoOptions,
    hasAmmo:Boolean(selectedAmmo),
    distance,
    strategy,
    isStrategyAttack:strategy==='attack',
    isStrategyTest:strategy==='test',
    isStrategyBombardment:strategy==='bombardment',
    effectiveGunnerDex,
    defaultGunnerDex,
    energyPrepared,
    hasEnergyCannon,
    captainPre,
    masterAtArmsBonus,
    bombardeadorBonus,
    baseAttackBonus,
    baseAttackSigned:`${baseAttackBonus>=0?'+':''}${baseAttackBonus}`,
    hadHit,
    testBonus,
    rhythmBonus,
    maxVolley,
    firedCount,
    rhythmActive,
    cannons,
    damageAmount,
    maneuverDice,
    maxManeuverDice,
    damagePreview,
    activeProtectors,
    protectorBonus,
    protectorCanAdd:protectorBonus<3&&protectorCandidates.length>0,
    protectorCandidates,
    ramAttribute,
    isRamStrength:ramAttribute==='strength',
    isRamWisdom:ramAttribute==='wisdom',
    canCollide,
    crewOfficers:{
      captainName:captain?.name||'—',
      helmsmanName:helmsman?.name||(hasHelmsman?'Ativo (manual)':'—'),
      carpenterName:carpenter?.name||crewSummary.carpenterName||'—',
      engineerName:crewSummary.engineerName||'—',
      navigatorName:navigator?.name||crewSummary.navigatorName||'—',
      cookName:crewSummary.cookName||'—',
      botanistName:crewSummary.botanistName||'—',
      doctorName:crewSummary.doctorName||'—',
      scientistName:crewSummary.scientistName||'—',
      hasMasterAtArms,
      hasBombardeador,
      bombardeadorBonus,
      surfActive
    },
    activeProfessionRooms:crewSummary.roomsSummary?.activeProfessionRooms??[],
    resinActive:Boolean(actor?.getFlag?.('oprpg-native','resinCoating')?.active),
    resinHP:Number(actor?.getFlag?.('oprpg-native','resinCoating')?.hp??0),
    resinMax:Number(actor?.getFlag?.('oprpg-native','resinCoating')?.max??0),
    rideCurrentActive:Boolean(actor?.getFlag?.('oprpg-native','navalRideCurrent')),
    hasJetEngine:naval.engine==='jet',
    voyage:{
      forecastAdvantage:Boolean(actor?.getFlag?.('oprpg-native','voyage')?.forecastAdvantage),
      routeMapped:Boolean(actor?.getFlag?.('oprpg-native','voyage')?.routeMapped),
      instinctiveUsed:Boolean(actor?.getFlag?.('oprpg-native','voyage')?.instinctiveUsed),
      pressureControlUsed:Boolean(actor?.getFlag?.('oprpg-native','voyage')?.pressureControlUsed)
    }
  };
}

export class OriginalLayoutShipSheet extends OPRPGActorSheet{
  static DEFAULT_OPTIONS={
    classes:['oprpg-native','op-document-sheet','op-reference','op-ship-sheet','sheet','actor','vehicle'],
    position:{width:1120,height:840},
    actions:{
      openRulesPanel:async function(_event,target){try{return await openRulePanel(this.actor,{selectedOperation:target?.dataset?.operation||null,sheetSession:issueSheetDialogSession()});}catch(error){ui.notifications.error(error.message);}},
      shipToggleAnchor:async function(){try{return await toggleShipAnchor(this.actor);}catch(error){ui.notifications.error(error.message);}},
      shipAdjustKnots:async function(_event,target){try{return await adjustShipKnots(this.actor,Number(target?.dataset?.delta??0));}catch(error){ui.notifications.error(error.message);}},
      shipQuickDamage:async function(){
        try{
          const choice=await foundry.applications.api.DialogV2.prompt({window:{title:'Aplicar dano naval'},content:'<label>Quantidade de dano<input type="number" name="amount" min="0" step="1" value="0" required></label><label>Dados de Manobra do Timoneiro (opcional)<input type="number" name="maneuverDice" min="0" step="1" value="0"></label>',ok:{label:'Aplicar',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return {amount:Number(f.amount.value),maneuverDice:Number(f.maneuverDice.value)};}}});
          if(choice)await shipDamage(this.actor,choice.amount,{maneuverDice:choice.maneuverDice});
        }catch(error){ui.notifications.error(error.message);}
      },
      shipQuickRepair:async function(){
        try{
          const amount=await foundry.applications.api.DialogV2.prompt({window:{title:'Reparar casco'},content:'<label>PV a recuperar<input type="number" name="amount" min="1" step="1" value="10" required></label>',ok:{label:'Reparar',callback:(_e,_b,app)=>Number(app.element.querySelector('form').elements.amount.value)}});
          if(Number.isInteger(amount)&&amount>0)await shipDamage(this.actor,amount,{repair:true});
        }catch(error){ui.notifications.error(error.message);}
      },
      shipAddCannon:async function(){
        try{
          const model=this.element.querySelector('[data-ship-new-cannon]')?.value||'common';
          return await addShipCannon(this.actor,model);
        }catch(error){ui.notifications.error(error.message);}
      },
      shipRemoveCannon:async function(_event,target){
        try{return await removeShipCannon(this.actor,Number(target.dataset.cannonIndex));}catch(error){ui.notifications.error(error.message);}
      },
      shipReloadCannon:async function(_event,target){
        try{return await reloadShipCannon(this.actor,Number(target.dataset.cannonIndex));}catch(error){ui.notifications.error(error.message);}
      },
      shipFireCannon:async function(_event,target){
        try{
          const cannonIndex=Number(target.dataset.cannonIndex),slot=this.actor.system.naval?.cannons?.[cannonIndex],profile=CANNONS[slot?.model];
          if(!profile)throw new Error('Canhão indisponível.');
          const ships=[...(game.actors??[])].filter(a=>a.type==='ship'&&a!==this.actor&&a.isOwner);
          const ammos=this.actor.items.filter(item=>item.type==='equipment').sort((a,b)=>(b.system.ammunitionDamage?1:0)-(a.system.ammunitionDamage?1:0));
          if(!ships.length||!ammos.length)return openRulePanel(this.actor,{selectedOperation:'cannon',sheetSession:issueSheetDialogSession()});
          const roster=this.actor.system.crew?.roster??[];
          const hasMasterAtArms=roster.some(entry=>Array.isArray(entry?.roles)&&entry.roles.includes('masterAtArms'));
          const gunnerDexMods=roster.filter(entry=>entry?.actorUuid&&Array.isArray(entry.roles)&&(entry.roles.includes('gunner')||entry.roles.includes('masterAtArms'))).map(entry=>resolveActorSync(entry.actorUuid)?.system?.attributes?.dexterity?.modifier).filter(Number.isFinite);
          const defaultDex=gunnerDexMods.length?Math.max(...gunnerDexMods):0;
          const hadHit=Boolean(this.actor.system.naval?.state?.hadHit);
          const testBonus=Number(this.actor.system.naval?.state?.testBonus??0);
          const bonusHint=`<p class="op-hint">Canhão +${profile.bonus}${hasMasterAtArms?' · <strong>Homem das Armas (+3)</strong>':''}${testBonus?` · Tiros de Teste (+${testBonus})`:''}</p>`;
          const choice=await foundry.applications.api.DialogV2.prompt({window:{title:`Disparar #${cannonIndex+1} · ${profile.name}`},content:`${bonusHint}<label>Navio alvo<select name="target">${ships.map(s=>`<option value="${esc(s.uuid)}">${esc(s.name)}</option>`).join('')}</select></label><label>Munição / bateria<select name="ammo">${ammos.map(a=>`<option value="${esc(a.id)}">${esc(a.name)}${a.system.ammunitionDamage?` (${a.system.ammunitionDamage})`:''} · ${a.system.equipment?.quantity??0} un.</option>`).join('')}</select></label><label>Distância (m) · normal ${profile.normal} / máx ${profile.max} m<input type="number" name="distance" min="0" value="${profile.normal}"></label><label>Maior mod. Destreza dos atiradores<input type="number" name="dexterity" step="1" value="${defaultDex}"></label><label>Estratégia<select name="strategy"><option value="attack">Ataque</option><option value="bombardment">Bombardeio (½ dano se já acertou neste turno)</option><option value="test">Tiros de Teste (+3 no próximo ataque)</option></select></label><label class="op-checkbox"><input type="checkbox" name="crew"> Efetivo e apontamento confirmados</label><label class="op-checkbox"><input type="checkbox" name="priorHit" ${hadHit?'checked':''}> Confirmar acerto anterior (para Bombardeio)</label>${profile.batteries?'<label class="op-checkbox"><input type="checkbox" name="energy"> Canhão de energia preparado (10 min)</label>':''}`,ok:{label:'Disparar',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return {cannonIndex,target:ships.find(s=>s.uuid===f.target.value),ammunitionItem:f.ammo.value,distance:Number(f.distance.value),gunnersDexterity:Number(f.dexterity.value),strategy:f.strategy.value,crewConfirmed:f.crew.checked,hitDamage:f.priorHit.checked?1:0,preparedEnergy:Boolean(f.energy?.checked)};}}});
          if(choice){const res=await navalAttack(this.actor,{...choice,sheetToken:issueSheetRollToken()});ui.notifications.info(choice.strategy==='test'?'Tiros de Teste registrados (+3 no próximo ataque).':res.hit?`Impacto no alvo: ${res.amount} de dano!`:'Disparo errou o alvo.');}
        }catch(error){ui.notifications.error(error.message);}
      },
      shipCombatPhase:function(_event,target){
        const phase=target?.dataset?.phase;
        if(!['helm','artillery','defense'].includes(phase))return;
        this._combatUI={...(this._combatUI??{}),phase};
        return this.render({force:true});
      },
      shipManoeuvre:async function(_event,target){
        try{
          const action=target?.dataset?.manoeuvre;
          if(action==='speed'){
            const delta=Number(target?.dataset?.delta??0);
            const max=shipSpeed(this.actor.system).maximum;
            const current=Number(this.actor.system.naval?.currentKnots??0);
            const targetKnots=Math.max(2,Math.min(max,current+delta));
            if(targetKnots===current){ui.notifications.warn(`Velocidade já está no limite (${current} nós).`);return null;}
            return await navalManoeuvre(this.actor,{action:'speed',knots:targetKnots,steersmanConfirmed:true});
          }
          return await navalManoeuvre(this.actor,{action,steersmanConfirmed:true});
        }catch(error){ui.notifications.error(error.message);}
      },
      shipCombatFire:async function(_event,target){
        try{
          const ui=this._combatUI??{};
          const cannonIndex=Number(target?.dataset?.cannonIndex);
          const ships=[...(game.actors??[])].filter(a=>a.type==='ship'&&a!==this.actor&&a.isOwner);
          const ammos=this.actor.items.filter(item=>item.type==='equipment').sort((a,b)=>(b.system.ammunitionDamage?1:0)-(a.system.ammunitionDamage?1:0));
          const targetShip=ships.find(s=>s.uuid===ui.targetUuid)??ships[0];
          const ammo=ammos.find(a=>a.id===ui.ammoId)??ammos[0];
          if(!targetShip||!ammo)return openRulePanel(this.actor,{selectedOperation:'cannon',sheetSession:issueSheetDialogSession()});
          const slot=this.actor.system.naval?.cannons?.[cannonIndex],profile=CANNONS[slot?.model];
          if(!profile)throw new Error('Canhão indisponível.');
          const roster=this.actor.system.crew?.roster??[];
          const gunnerDexMods=roster.filter(entry=>entry?.actorUuid&&Array.isArray(entry.roles)&&(entry.roles.includes('gunner')||entry.roles.includes('masterAtArms'))).map(entry=>resolveActorSync(entry.actorUuid)?.system?.attributes?.dexterity?.modifier).filter(Number.isFinite);
          const defaultDex=gunnerDexMods.length?Math.max(...gunnerDexMods):0;
          const gunnersDexterity=ui.gunnersDex!==''&&ui.gunnersDex!==null&&ui.gunnersDex!==undefined&&Number.isFinite(Number(ui.gunnersDex))?Number(ui.gunnersDex):defaultDex;
          const distance=ui.distance!==''&&ui.distance!==null&&ui.distance!==undefined&&Number.isFinite(Number(ui.distance))?Math.max(0,Number(ui.distance)):profile.normal;
          const strategy=['attack','test','bombardment'].includes(ui.strategy)?ui.strategy:'attack';
          const hadHit=Boolean(this.actor.system.naval?.state?.hadHit);
          const res=await navalAttack(this.actor,{
            cannonIndex,
            target:targetShip,
            ammunitionItem:ammo.id,
            distance,
            gunnersDexterity,
            strategy,
            crewConfirmed:true,
            hitDamage:hadHit?1:0,
            preparedEnergy:Boolean(ui.energyPrepared),
            sheetToken:issueSheetRollToken()
          });
          globalThis.ui.notifications.info(strategy==='test'?'Tiros de Teste registrados (+3 no próximo ataque).':res.hit?`Impacto em ${targetShip.name}: ${res.amount} de dano!`:'Disparo errou o alvo.');
          return res;
        }catch(error){globalThis.ui.notifications.error(error.message);}
      },
      shipCombatApplyDamage:async function(){
        try{
          const ui=this._combatUI??{};
          const amount=Math.max(0,Math.trunc(Number(ui.damageAmount)||0));
          const maneuverDice=Math.max(0,Math.trunc(Number(ui.maneuverDice)||0));
          const res=await shipDamage(this.actor,amount,{maneuverDice});
          this._combatUI={...ui,maneuverDice:0};
          const notes=[`Casco: ${this.actor.system.vitality?.value??0}/${this.actor.system.vitality?.max??0} PV`];
          if(res.maneuverReduced)notes.push(`Manobra −${res.maneuverReduced}`);
          if(res.absorbedParallel)notes.push(`PVP absorveu ${res.absorbedParallel}`);
          globalThis.ui.notifications.info(`Dano naval aplicado · ${notes.join(' · ')}.`);
          return res;
        }catch(error){globalThis.ui.notifications.error(error.message);}
      },
      shipEmergencyRepair:async function(){
        try{return await navalEmergencyRepair(this.actor,null,{sheetToken:issueSheetRollToken()});}catch(error){globalThis.ui.notifications.error(error.message);}
      },
      shipStructuralRepair:async function(_event,target){
        try{
          const advanced=target?.dataset?.advanced==='true';
          const points=await foundry.applications.api.DialogV2.prompt({window:{title:advanced?'Conserto Avançado':'Conserto em Madeira'},content:'<label>PV a recuperar<input type="number" name="points" min="1" step="1" value="10" required></label>',ok:{label:'Reparar',callback:(_e,_b,app)=>Number(app.element.querySelector('form').elements.points.value)}});
          if(Number.isInteger(points)&&points>0)return await navalStructuralRepair(this.actor,{points,advanced});
        }catch(error){globalThis.ui.notifications.error(error.message);}
      },
      shipToggleResin:async function(){
        try{
          const cur=this.actor.getFlag?.('oprpg-native','resinCoating');
          if(cur?.active)return await removeShipResinCoating(this.actor);
          return await applyShipResinCoating(this.actor);
        }catch(error){globalThis.ui.notifications.error(error.message);}
      },
      shipVoyageAction:async function(_event,target){
        try{
          const action=target?.dataset?.voyageAction;
          const res=await shipVoyageAction(this.actor,action);
          if(res?.recharged)globalThis.ui.notifications.info(`+${res.recharged} Bateria(s) Grande(s) recarregada(s).`);
          if(res?.healed)globalThis.ui.notifications.info(`Klabautermann reparou +${res.healed} PV.`);
          return res;
        }catch(error){globalThis.ui.notifications.error(error.message);}
      },
      shipCombatProtect:async function(){
        try{
          const ui=this._combatUI??{};
          const candidates=[...(globalThis.game?.actors??[])].filter(a=>a?.type!=='ship'&&a.isOwner&&(a.system?.progression?.level??0)>=8);
          const protector=candidates.find(a=>a.uuid===ui.protectorUuid)??candidates[0];
          if(!protector)throw new Error('Selecione um tripulante de nível 8 ou superior.');
          return await protectShip(protector,this.actor);
        }catch(error){globalThis.ui.notifications.error(error.message);}
      },
      shipRemoveProtector:async function(_event,target){
        try{
          if(!this.actor?.isOwner)throw new Error('Sem permissão.');
          const effectId=target?.dataset?.effectId;
          if(!effectId)throw new Error('Efeito de proteção não encontrado.');
          return await this.actor.deleteEmbeddedDocuments('ActiveEffect',[effectId]);
        }catch(error){globalThis.ui.notifications.error(error.message);}
      },
      shipCombatCollision:async function(_event,target){
        try{
          const ui=this._combatUI??{};
          const ramming=target?.dataset?.ramming==='true';
          const ships=[...(game.actors??[])].filter(a=>a.type==='ship'&&a!==this.actor&&a.isOwner);
          const targetShip=ships.find(s=>s.uuid===ui.targetUuid)??ships[0];
          if(!targetShip)return openRulePanel(this.actor,{selectedOperation:'collision',sheetSession:issueSheetDialogSession()});
          const label=ramming?'Investida do Timoneiro':'Colisão Direta';
          const confirmed=await foundry.applications.api.DialogV2.confirm({
            window:{title:`Confirmar ${label}`},
            content:`<p>${esc(label)} entre <strong>${esc(this.actor.name)}</strong> (${Number(this.actor.system.naval?.currentKnots??0)} nós) e <strong>${esc(targetShip.name)}</strong> (CR ${Number(targetShip.system.defense?.rating??10)})?</p>`
          });
          if(!confirmed)return null;
          return await navalCollision(this.actor,targetShip,{confirmed:true,ramming,attribute:ui.ramAttribute==='wisdom'?'wisdom':'strength',sheetToken:issueSheetRollToken()});
        }catch(error){globalThis.ui.notifications.error(error.message);}
      },
      shipAddActorCrew:async function(){
        try{
          const uuid=this.element.querySelector('[data-crew-add-actor]')?.value||'';
          const role=this.element.querySelector('[data-crew-add-role]')?.value||'';
          if(!uuid)throw new Error('Selecione um personagem ou PdN para vincular.');
          await assignShipActorCrew(this.actor,uuid,role?[role]:[]);
        }catch(error){ui.notifications.error(error.message);}
      },
      shipAddGenericCrew:async function(){
        try{
          const roleHtml=CREW_ROLE_GROUPS.map(g=>`<fieldset style="margin:6px 0;padding:6px 8px;border:1px solid rgba(168,131,80,.45);border-radius:4px;"><legend>${esc(g.label)}</legend><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;">${CREW_ROLES.filter(r=>r.group===g.id).map(r=>`<label class="op-checkbox" style="margin:0;"><input type="checkbox" name="role_${esc(r.id)}"> ${esc(r.name)}</label>`).join('')}</div></fieldset>`).join('');
          const choice=await foundry.applications.api.DialogV2.prompt({
            window:{title:'Adicionar Tripulação Genérica (PdN)'},
            content:`<label>Nome / Grupo<input name="name" value="Marujos" required></label><label>Quantidade de tripulantes<input type="number" name="count" min="1" step="1" value="2" required></label>${roleHtml}<label class="op-checkbox"><input type="checkbox" name="hasFreeTime"> Sem Profissão — Tempo Livre (até 5 funções)</label><label class="op-checkbox"><input type="checkbox" name="dedicatedToEngine"> Dedicado exclusivamente ao motor</label><label>Anotações<input name="notes" placeholder="Opcional"></label>`,
            ok:{label:'Adicionar',callback:(_e,_b,app)=>{
              const form=app.element.querySelector('form'),f=form.elements;
              const roles=CREW_ROLES.filter(r=>form.querySelector(`[name="role_${r.id}"]`)?.checked).map(r=>r.id);
              return {name:f.name.value,count:Number(f.count.value),roles,hasFreeTime:f.hasFreeTime.checked,dedicatedToEngine:f.dedicatedToEngine.checked,notes:f.notes.value};
            }}
          });
          if(choice)await addShipGenericCrew(this.actor,choice);
        }catch(error){ui.notifications.error(error.message);}
      },
      shipEditCrewMember:async function(_event,target){
        try{
          const memberId=target.dataset.memberId;
          const member=(this.actor.system.crew?.roster??[]).find(m=>m.id===memberId);
          if(!member)throw new Error('Tripulante não encontrado.');
          const activeSet=new Set(member.roles??[]);
          const roleHtml=CREW_ROLE_GROUPS.map(g=>`<fieldset style="margin:6px 0;padding:6px 8px;border:1px solid rgba(168,131,80,.45);border-radius:4px;"><legend>${esc(g.label)}</legend><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;">${CREW_ROLES.filter(r=>r.group===g.id).map(r=>`<label class="op-checkbox" style="margin:0;"><input type="checkbox" name="role_${esc(r.id)}" ${activeSet.has(r.id)?'checked':''}> ${esc(r.name)}</label>`).join('')}</div></fieldset>`).join('');
          const countField=member.kind==='generic'?`<label>Quantidade<input type="number" name="count" min="1" step="1" value="${Number(member.count||1)}" required></label>`:'';
          const choice=await foundry.applications.api.DialogV2.prompt({
            window:{title:`Editar Funções · ${member.name}`},
            content:`<label>Nome<input name="name" value="${esc(member.name)}" required></label>${countField}${roleHtml}<label class="op-checkbox"><input type="checkbox" name="hasFreeTime" ${member.hasFreeTime?'checked':''}> Sem Profissão — Tempo Livre (até 5 funções)</label><label class="op-checkbox"><input type="checkbox" name="dedicatedToEngine" ${member.dedicatedToEngine?'checked':''}> Dedicado exclusivamente ao motor</label><label>Anotações<input name="notes" value="${esc(member.notes)}"></label>`,
            ok:{label:'Salvar Funções',callback:(_e,_b,app)=>{
              const form=app.element.querySelector('form'),f=form.elements;
              const roles=CREW_ROLES.filter(r=>form.querySelector(`[name="role_${r.id}"]`)?.checked).map(r=>r.id);
              return {name:f.name.value,...(f.count?{count:Number(f.count.value)}:{}),roles,hasFreeTime:f.hasFreeTime.checked,dedicatedToEngine:f.dedicatedToEngine.checked,notes:f.notes.value};
            }}
          });
          if(choice)await editShipCrewMember(this.actor,memberId,choice);
        }catch(error){ui.notifications.error(error.message);}
      },
      shipRemoveCrewMember:async function(_event,target){
        try{
          const memberId=target.dataset.memberId;
          const member=(this.actor.system.crew?.roster??[]).find(m=>m.id===memberId);
          if(!member)throw new Error('Tripulante não encontrado.');
          const confirmed=await foundry.applications.api.DialogV2.confirm({window:{title:'Remover tripulante'},content:`<p>Deseja remover <strong>${esc(member.name)}</strong> da matriz da tripulação?</p>`});
          if(confirmed)await removeShipCrewMember(this.actor,memberId);
        }catch(error){ui.notifications.error(error.message);}
      },
      shipAddOfficialRoom:async function(){
        try{
          const identifier=this.element.querySelector('[data-room-official-select]')?.value;
          if(!identifier)throw new Error('Selecione um cômodo oficial.');
          await addShipOfficialRoom(this.actor,identifier);
        }catch(error){ui.notifications.error(error.message);}
      },
      shipCreateCustomRoom:async function(){
        try{
          const choice=await foundry.applications.api.DialogV2.prompt({
            window:{title:'Novo Cômodo Personalizado'},
            content:`<label>Nome do cômodo<input name="name" placeholder="Ex.: Oficina de Popa" required></label><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;"><label>Categoria<input name="category" value="Personalizado"></label><label>Espaços por unidade<input type="number" name="slots" min="1" step="1" value="1"></label><label>Quantidade<input type="number" name="quantity" min="1" step="1" value="1"></label><label>Custo de construção (฿)<input type="number" name="cost" min="0" step="1000" value="0"></label><label>Tempo de construção (dias)<input type="number" name="buildDays" min="0" step="1" value="1"></label><label>Despesas semanais (฿)<input type="number" name="weeklyUpkeep" min="0" step="1000" value="0"></label></div><label class="op-checkbox"><input type="checkbox" name="countsTowardLimit" checked> Consome limite de cômodos do navio</label><label class="op-checkbox"><input type="checkbox" name="upkeepPaid" checked> Despesas semanais pagas (benefícios ativos)</label><label style="display:flex;flex-direction:column;align-items:stretch;gap:4px;">Descrição<textarea name="description" rows="2"></textarea></label><label style="display:flex;flex-direction:column;align-items:stretch;gap:4px;">Benefício mecânico<textarea name="benefit" rows="2"></textarea></label><label>Notas<input name="notes"></label>`,
            ok:{label:'Criar Cômodo',callback:(_e,_b,app)=>{
              const f=app.element.querySelector('form').elements;
              return {name:f.name.value,category:f.category.value,slots:Number(f.slots.value),quantity:Number(f.quantity.value),cost:Number(f.cost.value),buildDays:Number(f.buildDays.value),weeklyUpkeep:Number(f.weeklyUpkeep.value),countsTowardLimit:f.countsTowardLimit.checked,upkeepPaid:f.upkeepPaid.checked,description:f.description.value,benefit:f.benefit.value,notes:f.notes.value};
            }}
          });
          if(choice)await addShipCustomRoom(this.actor,choice);
        }catch(error){ui.notifications.error(error.message);}
      },
      shipEditRoom:async function(_event,target){
        try{
          const roomId=target.dataset.roomId;
          const room=(this.actor.system.structure?.roomList??[]).find(r=>r.id===roomId);
          if(!room)throw new Error('Cômodo não encontrado.');
          const choice=await foundry.applications.api.DialogV2.prompt({
            window:{title:`Editar Cômodo · ${room.name}`},
            content:`<label>Nome<input name="name" value="${esc(room.name)}" required></label><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;"><label>Categoria<input name="category" value="${esc(room.category)}"></label><label>Espaços por unidade<input type="number" name="slots" min="1" step="1" value="${Number(room.slots||1)}"></label><label>Quantidade<input type="number" name="quantity" min="1" step="1" value="${Number(room.quantity||1)}"></label><label>Custo de construção (฿)<input type="number" name="cost" min="0" step="1000" value="${Number(room.cost||0)}"></label><label>Tempo de construção (dias)<input type="number" name="buildDays" min="0" step="1" value="${Number(room.buildDays||0)}"></label><label>Despesas semanais (฿)<input type="number" name="weeklyUpkeep" min="0" step="1000" value="${Number(room.weeklyUpkeep||0)}"></label></div><label class="op-checkbox"><input type="checkbox" name="countsTowardLimit" ${room.countsTowardLimit!==false?'checked':''}> Consome limite de cômodos do navio</label><label class="op-checkbox"><input type="checkbox" name="upkeepPaid" ${room.upkeepPaid!==false?'checked':''}> Despesas semanais pagas (benefícios ativos)</label><label style="display:flex;flex-direction:column;align-items:stretch;gap:4px;">Descrição<textarea name="description" rows="2">${esc(room.description)}</textarea></label><label style="display:flex;flex-direction:column;align-items:stretch;gap:4px;">Benefício mecânico<textarea name="benefit" rows="2">${esc(room.benefit)}</textarea></label><label>Notas<input name="notes" value="${esc(room.notes)}"></label>`,
            ok:{label:'Salvar Cômodo',callback:(_e,_b,app)=>{
              const f=app.element.querySelector('form').elements;
              return {name:f.name.value,category:f.category.value,slots:Number(f.slots.value),quantity:Number(f.quantity.value),cost:Number(f.cost.value),buildDays:Number(f.buildDays.value),weeklyUpkeep:Number(f.weeklyUpkeep.value),countsTowardLimit:f.countsTowardLimit.checked,upkeepPaid:f.upkeepPaid.checked,description:f.description.value,benefit:f.benefit.value,notes:f.notes.value};
            }}
          });
          if(choice)await editShipRoom(this.actor,roomId,choice);
        }catch(error){ui.notifications.error(error.message);}
      },
      shipToggleRoomUpkeep:async function(_event,target){
        try{return await toggleShipRoomUpkeep(this.actor,target.dataset.roomId);}catch(error){ui.notifications.error(error.message);}
      },
      shipRemoveRoom:async function(_event,target){
        try{
          const roomId=target.dataset.roomId;
          const room=(this.actor.system.structure?.roomList??[]).find(r=>r.id===roomId);
          if(!room)throw new Error('Cômodo não encontrado.');
          const confirmed=await foundry.applications.api.DialogV2.confirm({window:{title:'Remover cômodo'},content:`<p>Deseja remover <strong>${esc(room.name)}</strong> da embarcação?</p>`});
          if(confirmed)await removeShipRoom(this.actor,roomId);
        }catch(error){ui.notifications.error(error.message);}
      }
    }
  };
  static PARTS={body:{template:'systems/oprpg-native/templates/legacy/ship.hbs',templates:['systems/oprpg-native/templates/groups.hbs'],scrollable:['.op-ship-body']}};
  _processFormData(event,form,formData){
    const data=super._processFormData(event,form,formData);
    if(data.system?.naval){
      const rawBase=data.system.naval.baseMaximumKnots;
      if(rawBase===''||rawBase===undefined||rawBase===null||!Number.isFinite(Number(rawBase)))data.system.naval.baseMaximumKnots=null;
      else data.system.naval.baseMaximumKnots=Math.max(0,Number(rawBase));
      for(const key of ['mastCount','speedBonus','currentKnots','currentBonusKnots','headingDegrees']){
        if(data.system.naval[key]===''||data.system.naval[key]===undefined)data.system.naval[key]=0;
      }
    }
    if(data.system?.structure&&(data.system.structure.cargo===''||data.system.structure.cargo===undefined)){
      data.system.structure.cargo=0;
    }
    return data;
  }
  async _prepareContext(options){
    if(this.editMode===undefined)this.editMode=this.actor.isOwner;
    if(!this._combatUI)this._combatUI={phase:'helm',targetUuid:'',distance:'',ammoId:'',strategy:'attack',gunnersDex:'',energyPrepared:false,damageAmount:0,maneuverDice:0,protectorUuid:'',ramAttribute:'strength'};
    const context=await super._prepareContext(options),system=this.actor.system;
    const speed=shipSpeed(system),candidates=[...(globalThis.game?.actors??[])].filter(actor=>actor.type!=='ship'&&actor.testUserPermission?.(globalThis.game.user,'OBSERVER'));
    const crewOptions=key=>candidates.map(actor=>({uuid:actor.uuid,name:actor.name,selected:actor.uuid===system.naval?.[key]}));
    const helmsman=resolveShipCrew(this.actor,'helmsman'),carpenter=resolveShipCrew(this.actor,'carpenter');
    const maneuverFeature=[...(helmsman?.items??[])].find(item=>item.system?.identifier==='profession-timoneiro-combate');
    const maneuverReserve=maneuverFeature?professionReserveView(maneuverFeature):null;
    let ctx=null;try{ctx=combatContext(globalThis.game?.combat,this.actor);}catch{}
    const state=ctx&&system.naval?.state?.epoch===ctx.ownEpoch?system.naval.state:{manoeuvresUsed:0,cannons:[]};
    const activeHelmsman=shipHasHelmsman(system,helmsman);
    const baseCrew=SHIP_SIZES[system.naval?.size]?.crew??system.crew?.required??0;
    const maxHull=Math.max(1,Number(system.vitality?.max||0)),parallelHP=Math.max(0,Number(system.naval?.parallelHP||0));
    const cannons=(system.naval?.cannons??[]).map((slot,index)=>{
      const profile=CANNONS[slot.model]??CANNONS.common;
      const firedThisTurn=Boolean(state.cannons?.includes(index));
      return {index,number:index+1,model:slot.model,name:profile.name,bonusLabel:profile.save?`CD ${profile.save}`:`+${profile.bonus}`,rangeLabel:`${profile.normal}/${profile.max} m`,damageLabel:profile.formula??`×${profile.multiplier} mun.`,hp:profile.hp,destroyed:Boolean(slot.destroyed),firedThisTurn,statusLabel:slot.destroyed?'Destruído':firedThisTurn?'Disparado':'Pronto'};
    });
    const frac=system.vitality?.max>0?system.vitality.value/system.vitality.max:1;
    const crewEval=evaluateShipCrew(this.actor,{resolveActor:resolveActorSync});
    const statusClassMap={fulfilled:'is-good',skeleton:'is-warn',below_min:'is-danger',inactive:''};
    const groupLabelMap=Object.fromEntries(CREW_ROLE_GROUPS.map(g=>[g.id,g.label]));
    const roomsEval=crewEval.roomsSummary;
    const crewSummary={
      ...crewEval,
      statusClass:statusClassMap[crewEval.overallStatus]??'',
      navMin:crewEval.sectorMap.navigation?.min??Math.max(1,baseCrew-(activeHelmsman?10:0)),
      sectors:crewEval.sectors.map(s=>({...s,statusClass:statusClassMap[s.status]??''})),
      alerts:[
        ...crewEval.penalties.map(text=>({text,isWarn:crewEval.overallStatus!=='below_min'})),
        ...crewEval.validationWarnings.map(text=>({text,isWarn:true}))
      ],
      members:crewEval.members.map(m=>({...m,isActor:m.kind==='actor'})),
      actorCandidates:candidates.map(actor=>{
        const prof=[...(actor.items??[])].find(i=>i.type==='profession')?.name||'';
        return {uuid:actor.uuid,name:actor.name,professionLabel:prof};
      }),
      roleOptions:CREW_ROLES.map(r=>({id:r.id,name:r.name,groupLabel:groupLabelMap[r.group]??r.group})),
      roleGroups:CREW_ROLE_GROUPS.map(group=>({
        ...group,
        roles:crewEval.rolesMatrix
          .filter(role=>role.group===group.id)
          .map(role=>({
            ...role,
            assignedText:role.members.length
              ?role.members.map(m=>m.kind==='generic'&&m.count>1?`${m.name} (×${m.count})`:m.name).join(', ')
              :'Vago'
          }))
      }))
    };
    const roomsSummary={
      ...roomsEval,
      totalWeeklyUpkeepFormatted:fmtBerries(roomsEval.totalWeeklyUpkeep),
      officialOptions:OFFICIAL_SHIP_ROOMS.map(room=>({
        identifier:room.identifier,
        label:`${room.name} (${room.countsTowardLimit?`${room.slots} esp.`:'0 do lim.'} · ${fmtBerries(room.cost)} ฿ · ${fmtBerries(room.weeklyUpkeep)} ฿/sem)`
      })),
      rooms:roomsEval.rooms.map(room=>({
        ...room,
        hasMultiple:room.quantity>1,
        slotsLabel:room.countsTowardLimit?`${room.occupiedSlots} espaço(s)`:'0 do limite (mastro múltiplo)',
        costFormatted:fmtBerries(room.cost),
        totalWeeklyUpkeepFormatted:fmtBerries(room.totalWeeklyUpkeep)
      }))
    };
    const vesselType=system.naval?.vesselType==='submarine'?'submarine':'ship';
    const isSubmarine=vesselType==='submarine';
    const sizeKey=SHIP_SIZES[system.naval?.size]?system.naval.size:'small';
    const allowedSizes=isSubmarine?['small','medium']:Object.keys(SHIP_SIZES);
    const mastKey=MAST_OPTIONS[system.naval?.mast]?system.naval.mast:'simple';
    const speedPartsFormatted=(speed.parts??[]).map(p=>({label:p.label,valueLabel:`${p.value>=0?'+':'−'}${Math.abs(p.value)} nós`}));
    const hasDamageSpeedLoss=speed.condition.loss>0;
    const speedTooltip=speed.weightDeceleration>0
      ?`Base ${speed.grossMaximum} nós − Peso ${speed.weightDeceleration} nós (${speed.weightLabel}) = Máx. ${speed.maximum} nós`
      :`Velocidade máx. ${speed.maximum} nós`;
    const shipTabOrder=['details','combat','crew','rooms','inventory','effects'];
    const tabs=(context.tabs??[]).slice().sort((a,b)=>shipTabOrder.indexOf(a.id)-shipTabOrder.indexOf(b.id));
    const navalSummary={
      ...speed,
      vesselType,
      isSubmarine,
      vesselTypeLabel:isSubmarine?(system.naval?.submerged?'Submarino (Submerso)':'Submarino (Superfície)'):'Navio',
      vesselTypeOptions:[{id:'ship',name:'Navio',selected:!isSubmarine},{id:'submarine',name:'Submarino',selected:isSubmarine}],
      mastOptions:Object.entries(MAST_OPTIONS).map(([id,row])=>({id,name:`${row.name} (+${row.knots} nós)`,selected:id===mastKey})),
      maxMastsForSize:SHIP_SIZES[sizeKey]?.maxMasts??3,
      baseMaximumKnotsInput:system.naval?.baseMaximumKnots??'',
      speedPartsFormatted,
      hasDamageSpeedLoss,
      speedTooltip,
      woodLabel:WOODS[system.naval?.wood]?.name??system.naval?.wood,
      woodResistance:WOODS[system.naval?.wood]?.resistance??0,
      sizeLabel:SHIP_SIZES[sizeKey]?.name??(system.structure?.size||'Pequeno'),
      fortificationLabel:FORTIFICATIONS[system.naval?.fortification]??'Nenhuma',
      conditionClass:frac<=.05?'is-danger':frac<=.5?'is-danger':frac<=.8?'is-warn':'is-good',
      hullPercent:Math.max(0,Math.min(100,100*(system.vitality?.value??0)/maxHull)),
      parallelPercent:Math.max(0,Math.min(100,100*parallelHP/maxHull)),
      hasParallelHP:parallelHP>0,
      hasHelmsman:activeHelmsman,
      hasCarpenter:hasProfession(carpenter,'carpinteiro'),
      maneuverReserve,
      effectiveMinCrew:activeHelmsman?Math.max(1,baseCrew-10):baseCrew,
      maxManoeuvres:activeHelmsman?6:1,
      manoeuvresUsed:state.manoeuvresUsed??0,
      cannonsFiredCount:state.cannons?.length??0,
      cannons,
      totalCannons:cannons.length,
      readyCannons:cannons.filter(c=>!c.destroyed&&!c.firedThisTurn).length,
      sizeOptions:allowedSizes.map(id=>({id,name:isSubmarine?SHIP_SIZES[id].name:`${SHIP_SIZES[id].name} (−${SHIP_SIZES[id].weightDeceleration} nós)`,selected:id===sizeKey})),
      woodOptions:Object.entries(WOODS).map(([id,row])=>({id,name:`${row.name} (CR ${row.cr} · Red. ${row.resistance})`,selected:id===system.naval?.wood})),
      fortificationOptions:Object.entries(FORTIFICATIONS).map(([id,name])=>({id,name,selected:id===system.naval?.fortification})),
      engineOptions:Object.entries(ENGINES).map(([id,row])=>({id,name:row.knots?`${row.name} (+${row.knots} nós)`:row.name,selected:id===(system.naval?.engine||'none')})),
      cannonModelOptions:Object.entries(CANNONS).map(([id,row])=>({id,name:`${row.name} (${row.normal}/${row.max} m)`})),
      crewOptions:{captain:crewOptions('captainUUID'),helmsman:crewOptions('helmsmanUUID'),carpenter:crewOptions('carpenterUUID'),engineer:crewOptions('engineerUUID'),navigator:crewOptions('navigatorUUID')}
    };
    const combatSummary=buildShipCombatSummary(this.actor,this._combatUI,{
      navalSummary,
      crewSummary,
      combatCtx:ctx,
      actors:[...(globalThis.game?.actors??[])],
      resolveActor:resolveActorSync
    });
    return {...context,tabs,crewSummary,roomsSummary,navalSummary,combatSummary};
  }
  async _onDropActor(event,actor){
    if(!this.isEditable||!actor||actor.type==='ship')return super._onDropActor?.(event,actor);
    const role=event?.target?.closest?.('[data-crew-role]')?.dataset?.crewRole;
    try{
      await assignShipActorCrew(this.actor,actor.uuid,role?[role]:[]);
      return this.actor;
    }catch(error){
      ui.notifications.error(error.message);
      return false;
    }
  }
  async _onRender(context,options){
    await super._onRender(context,options);
    this._shipController?.abort();this._shipController=new AbortController();
    for(const field of this.element.querySelectorAll('.op-ship-layout input:not([data-op-list-control]),.op-ship-layout select:not([data-op-list-control]),.op-ship-layout textarea'))field.disabled=!context.editable;
    for(const field of this.element.querySelectorAll('[name="system.vitality.value"],[name="system.naval.parallelHP"],[data-ship-new-cannon]'))field.disabled=!context.canUse;
    for(const ctrl of this.element.querySelectorAll('[data-ship-combat]')){
      ctrl.disabled=!context.canUse||ctrl.dataset.combatDisabled==='true';
      const key=ctrl.dataset.shipCombat;
      if(key==='damageAmount'||key==='maneuverDice'){
        ctrl.addEventListener('input',()=>{
          this._combatUI={...(this._combatUI??{}),[key]:ctrl.value};
          const preview=previewShipHullDamage(this.actor.system,this._combatUI.damageAmount,this._combatUI.maneuverDice);
          const map={afterFort:String(preview.afterFort),afterWood:String(preview.afterWood),absorbed:String(preview.absorbedParallel),finalHull:`−${preview.finalHull} PV`};
          for(const [name,text] of Object.entries(map)){
            const out=this.element.querySelector(`[data-combat-preview="${name}"]`);
            if(out)out.textContent=text;
          }
        },{signal:this._shipController.signal});
      }else{
        ctrl.addEventListener('change',()=>{
          this._combatUI={...(this._combatUI??{}),[key]:ctrl.type==='checkbox'?ctrl.checked:ctrl.value};
          this.render({force:true});
        },{signal:this._shipController.signal});
      }
    }
    for(const hullVal of this.element.querySelectorAll('[name="system.vitality.value"]'))hullVal.removeAttribute('max');
    for(const card of this.element.querySelectorAll('[data-crew-role]')){
      card.addEventListener('dragover',()=>card.classList.add('is-drag-over'),{signal:this._shipController.signal});
      card.addEventListener('dragleave',()=>card.classList.remove('is-drag-over'),{signal:this._shipController.signal});
      card.addEventListener('drop',()=>card.classList.remove('is-drag-over'),{signal:this._shipController.signal});
    }
  }
}
