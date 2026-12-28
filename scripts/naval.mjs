import {karateEffect} from './karate-rules.mjs';
import {hasLearnedTraining} from './training-catalog-rules.mjs';
import {actorCommand} from './services.mjs';
import {combatContext} from './combat-rules.mjs';
import {savingThrow} from './target-resolution.mjs';
import {lifecycleOf,timedBoundary} from './lifecycle.mjs';
import {operateProfessionFeature} from './profession-services.mjs';
import {professionQuote,professionRollTotal} from './profession.mjs';
import {actorNumbers} from './actor-numbers.mjs';
import {evaluateShipCrew,evaluateShipRooms,SHIP_STRUCTURE_LIMITS,SUBMARINE_WEIGHT_DECELERATION,SUBMARINE_STATS,shipRoomProfessionBonus} from './ship-crew-rooms.mjs';
import {resinBubbleMaxHP} from './profession-automation.mjs';
import {consumeSheetRollToken,issueSheetRollToken,sendAuthorizedRollMessage} from './chat-auth.mjs';
function resolveSyncActor(uuid){if(!uuid)return null;const id=String(uuid).replace(/^Actor\./,'');return (typeof fromUuidSync==='function'?fromUuidSync(uuid):null)??globalThis.game?.actors?.get?.(uuid)??globalThis.game?.actors?.get?.(id)??null;}
export const SHIP_SIZES=Object.freeze({
  small:{name:'Pequeno',wood:200,masts:1,maxMasts:1,fortification:40,days:12,hp:150,crew:1,weightDeceleration:2},
  medium:{name:'Médio',wood:300,masts:1,maxMasts:2,fortification:60,days:18,hp:300,crew:2,weightDeceleration:10},
  large:{name:'Grande',wood:500,masts:2,maxMasts:2,fortification:80,days:25,hp:500,crew:3,weightDeceleration:20},
  huge:{name:'Enorme',wood:600,masts:2,maxMasts:3,fortification:120,days:30,hp:750,crew:7,weightDeceleration:30},
  colossal:{name:'Colossal',wood:800,masts:3,maxMasts:3,fortification:160,days:40,hp:1000,crew:12,weightDeceleration:40}
});
export const MAST_KNOTS=Object.freeze({none:0,simple:8,compound:12,multiple:16});
export const MAST_LABELS=Object.freeze({none:'Sem mastro',simple:'Simples',compound:'Composto',multiple:'Múltiplo'});
export const ENGINE_KNOTS=Object.freeze({none:0,manual:4,steam:6,combustion:8,turbine:8,jet:0});
export const ENGINE_LABELS=Object.freeze({none:'Sem motor',manual:'Manual',steam:'Vapor',combustion:'Combustão',turbine:'Turbina',jet:'Propulsão a jato'});
export const WOODS=Object.freeze({cedar:{name:'Cedro',price:30000,repairCost:40000,cr:10,resistance:5},oak:{name:'Carvalho',price:80000,repairCost:100000,cr:12,resistance:10},cherry:{name:'Cerejeira',price:150000,repairCost:190000,cr:15,resistance:15},adam:{name:'Adam',price:400000,repairCost:500000,cr:18,resistance:30}});
export const CANNONS=Object.freeze({common:{name:'Canhão Comum',normal:90,max:120,bonus:2,multiplier:1,hp:50},improved:{name:'Canhão Aprimorado',normal:120,max:240,bonus:4,multiplier:1,hp:70},superior:{name:'Canhão Superior',normal:45,max:90,bonus:6,multiplier:2,hp:90},long:{name:'Canhão de Longo Alcance',normal:500,max:750,bonus:5,multiplier:.5,hp:120},energy:{name:'Canhão de Energia',normal:500,max:500,bonus:0,formula:'50d12',save:18,batteries:5,hp:250}});
export function cannonRangeStatus(profile,distance=0){
  const dist=Number(distance);
  if(!profile||!Number.isFinite(dist)||dist>profile.max)return {key:'out',label:'Fora de alcance',statusClass:'is-danger'};
  if(dist>profile.normal)return {key:'long',label:'Longo (Desvant.)',statusClass:'is-warn'};
  return {key:'normal',label:'Alcance normal',statusClass:'is-good'};
}
export function previewShipHullDamage(system,rawAmount=0,maneuverDice=0){
  const raw=Math.max(0,Math.trunc(Number(rawAmount)||0));
  const dice=Math.max(0,Math.trunc(Number(maneuverDice)||0));
  const expectedDiceReduction=Math.floor(dice*5.5);
  const afterDice=Math.max(0,raw-expectedDiceReduction);
  const isTempered=system?.naval?.fortification==='tempered';
  const afterFort=isTempered?Math.floor(afterDice/2):afterDice;
  const woodRes=WOODS[system?.naval?.wood]?.resistance??0;
  const afterWood=Math.max(0,afterFort-woodRes);
  const parallelHP=Math.max(0,Number(system?.naval?.parallelHP??0));
  const absorbedParallel=Math.min(parallelHP,afterWood);
  const finalHull=Math.max(0,afterWood-absorbedParallel);
  return {raw,dice,expectedDiceReduction,afterDice,isTempered,afterFort,woodRes,afterWood,absorbedParallel,finalHull};
}
export function shipWeightDeceleration(naval={}){
  if(naval?.vesselType==='submarine'){
    const sizeKey=naval.size==='medium'?'medium':'small';
    const penalty=naval.submerged?SUBMARINE_WEIGHT_DECELERATION.submerged:SUBMARINE_WEIGHT_DECELERATION.surface;
    return {penalty,label:naval.submerged?'Submarino (Submerso)':'Submarino (Superfície)',sizeKey,isSubmarine:true};
  }
  const sizeKey=SHIP_SIZES[naval?.size]?naval.size:'small';
  return {penalty:SHIP_SIZES[sizeKey].weightDeceleration,label:SHIP_SIZES[sizeKey].name,sizeKey,isSubmarine:false};
}
export function computeShipMaxSpeed(naval={},options={}){
  const weight=shipWeightDeceleration(naval);
  const isSubmarine=naval?.vesselType==='submarine';
  const submerged=Boolean(isSubmarine&&naval?.submerged);
  const mastKey=Object.hasOwn(MAST_KNOTS,naval?.mast)?naval.mast:'simple';
  const rawCount=naval?.mastCount;
  const mastCount=rawCount===undefined||rawCount===null||rawCount===''?(SHIP_SIZES[weight.sizeKey]?.masts??1):Math.max(0,Math.trunc(Number(rawCount)||0));
  const autoParts=[];
  const mastKnots=submerged?0:(MAST_KNOTS[mastKey]*mastCount);
  if(mastKnots>0)autoParts.push({label:`${mastCount}× Mastro ${MAST_LABELS[mastKey]}`,value:mastKnots});
  const engineKey=Object.hasOwn(ENGINE_KNOTS,naval?.engine)?naval.engine:'none';
  const roomList=Array.isArray(options?.roomList)?options.roomList:[];
  const roomsInfo=roomList.length?evaluateShipRooms({naval:{size:weight.sizeKey},structure:{roomList}}):null;
  let engineKnots=0;
  if(engineKey==='turbine')engineKnots=isSubmarine?ENGINE_KNOTS.turbine:0;
  else if(engineKey==='jet')engineKnots=0;
  else if(engineKey==='combustion')engineKnots=!isSubmarine&&weight.sizeKey==='colossal'&&(roomsInfo?.salaDasMaquinasSlots??0)>=6?16:ENGINE_KNOTS.combustion;
  else engineKnots=ENGINE_KNOTS[engineKey]??0;
  if(engineKnots>0)autoParts.push({label:`Motor ${ENGINE_LABELS[engineKey]}`,value:engineKnots});
  const carpKnots=naval?.carpenterBuilt?12:0;
  if(carpKnots>0)autoParts.push({label:'Carpinteiro',value:carpKnots});
  const engKnots=naval?.submarineEngineer?6:0;
  if(engKnots>0)autoParts.push({label:'Engenheiro Submarino',value:engKnots});
  const speedBonus=Number.isFinite(Number(naval?.speedBonus))?Number(naval.speedBonus):0;
  if(speedBonus!==0)autoParts.push({label:'Bônus adicional',value:speedBonus});
  const autoGrossMaximum=Math.max(0,mastKnots+engineKnots+carpKnots+engKnots+speedBonus);

  const rawBase=naval?.baseMaximumKnots;
  const hasManualBase=rawBase!==null&&rawBase!==undefined&&rawBase!==''&&Number.isFinite(Number(rawBase));
  const hasPropulsionConfig=['mast','mastCount','vesselType','carpenterBuilt','submarineEngineer','speedBonus'].some(k=>naval?.[k]!==undefined);
  if(!hasManualBase&&!hasPropulsionConfig){
    const finalMaximum=Math.max(0,Number(naval?.maximumKnots)||0);
    const hasSize=Boolean(naval?.size);
    const penalty=hasSize?weight.penalty:0;
    const grossMaximum=finalMaximum+penalty;
    const parts=hasSize?[{label:'Velocidade base',value:grossMaximum}]:[];
    return {grossMaximum,autoGrossMaximum:grossMaximum,weightDeceleration:penalty,weightLabel:hasSize?weight.label:'—',finalMaximum,parts,isManualBase:false,isLegacyFallback:true};
  }
  const grossMaximum=hasManualBase?Math.max(0,Number(rawBase)):autoGrossMaximum;
  const parts=hasManualBase?[{label:'Velocidade base manual',value:grossMaximum}]:autoParts;
  const finalMaximum=Math.max(0,grossMaximum-weight.penalty);
  return {grossMaximum,autoGrossMaximum,weightDeceleration:weight.penalty,weightLabel:weight.label,finalMaximum,parts,isManualBase:hasManualBase,isLegacyFallback:false};
}
export function hasProfession(actor,identifier){return Boolean([...(actor?.items??[])].some(item=>item.type==='profession'&&item.system?.identifier===identifier&&!item.effects?.some(e=>e.flags?.['oprpg-native']?.classAutomation&&(e.disabled||e.isSuppressed))));}
const ROLE_PROFESSION_MAP={helmsman:'timoneiro',navigator:'navegador',carpenter:'carpinteiro',engineer:'engenheiro',cook:'cozinheiro',botanist:'botanico',doctor:'medico',scientist:'cientista'};
export function resolveShipCrew(ship,role,override=null){
 if(override)return override;
 const uuid=ship?.system?.naval?.[`${role}UUID`];
 if(uuid){
  const id=uuid.startsWith('Actor.')?uuid.slice(6):uuid;
  const direct=globalThis.game?.actors?.get(id)??[...(globalThis.game?.combat?.turns??[])].map(t=>t.actor).find(a=>a?.uuid===uuid)??null;
  if(direct)return direct;
 }
 const roster=Array.isArray(ship?.system?.crew?.roster)?ship.system.crew.roster:[];
 const profId=ROLE_PROFESSION_MAP[role];
 if(role==='captain'){
  const entry=roster.find(m=>m?.actorUuid&&Array.isArray(m.roles)&&m.roles.includes('captain'));
  return entry?resolveSyncActor(entry.actorUuid):null;
 }
 if(profId){
  const entry=roster.find(m=>m?.actorUuid&&(role!=='helmsman'||Array.isArray(m.roles)&&m.roles.includes('navigation'))&&hasProfession(resolveSyncActor(m.actorUuid),profId));
  if(entry)return resolveSyncActor(entry.actorUuid);
 }
 return null;
}
async function fetchShipCrew(ship,role,override=null){
 if(override)return override;
 const uuid=ship?.system?.naval?.[`${role}UUID`];
 if(uuid){
  const doc=(typeof fromUuid==='function'?await fromUuid(uuid):null)??resolveShipCrew(ship,role);
  if(doc)return doc;
 }
 return resolveShipCrew(ship,role);
}
export function shipHasHelmsman(system,helmsman=null){
 const actor=helmsman??resolveShipCrew(system?.parent,'helmsman');
 if(hasProfession(actor,'timoneiro')||Boolean(system?.naval?.helmsmanActive))return true;
 const roster=Array.isArray(system?.crew?.roster)?system.crew.roster:[];
 return roster.some(entry=>entry?.actorUuid&&Array.isArray(entry.roles)&&entry.roles.includes('navigation')&&hasProfession(resolveSyncActor(entry.actorUuid),'timoneiro'));
}
export function shipDamageState(value,max){if(max<=0)return {label:'Sem estrutura definida',loss:0,irreparable:false};const fraction=value/max;return fraction<=.05?{label:'Irreparável',loss:20,irreparable:true}:fraction<=.5?{label:'Muito danificado',loss:8,irreparable:false}:fraction<=.8?{label:'Avariado',loss:4,irreparable:false}:{label:'Normal',loss:0,irreparable:false};}
export function shipSpeed(system){
  const naval=system?.naval??{};
  const speedCalc=computeShipMaxSpeed(naval,{roomList:system?.structure?.roomList});
  const condition=shipDamageState(system?.vitality?.value??0,system?.vitality?.max??0);
  const resinActive=Boolean(system?.parent?.getFlag?.('oprpg-native','resinCoating')?.active);
  const weightDeceleration=resinActive&&naval.submerged?0:speedCalc.weightDeceleration;
  const netMax=resinActive&&naval.submerged?speedCalc.grossMaximum:speedCalc.finalMaximum;
  const ignoreLoss=shipHasHelmsman(system);
  const maximum=Math.min(netMax,Math.max(8,netMax-(ignoreLoss?0:condition.loss)));
  const current=Number(naval.currentKnots??0)||0;
  const rawBonus=Number(naval.currentBonusKnots??0)||0;
  const rideCurrent=Boolean(system?.parent?.getFlag?.('oprpg-native','navalRideCurrent'));
  const bonus=rideCurrent?Math.max(4,rawBonus):(ignoreLoss&&rawBonus<0?Math.ceil(rawBonus/2):rawBonus);
  const meters=(system?.vitality?.value??0)<=0||karateEffect(system?.parent,'whirlpool-ship')?0:.75*Math.max(0,Math.min(current,maximum)+bonus);
  return {
    condition,
    grossMaximum:speedCalc.grossMaximum,
    autoGrossMaximum:speedCalc.autoGrossMaximum,
    weightDeceleration,
    weightLabel:resinActive&&naval.submerged?'Bolha de Resina (sem peso)':speedCalc.weightLabel,
    netMaximum:netMax,
    maximum,
    ignoreLoss,
    bonusKnotsEffective:bonus,
    meters,
    parts:speedCalc.parts,
    isManualBase:speedCalc.isManualBase
  };
}
const SHIP_NON_NULLABLE_NUMERIC_PATHS=['system.naval.mastCount','system.naval.speedBonus','system.naval.currentKnots','system.naval.currentBonusKnots','system.naval.headingDegrees','system.vitality.max','system.vitality.value','system.defense.rating','system.structure.decks','system.structure.rooms','system.structure.cargo','system.crew.current','system.crew.required','system.crew.capacity'];
const isPlainObject=value=>Boolean(value)&&typeof value==='object'&&!Array.isArray(value);
const getDot=(obj,dotPath)=>dotPath.split('.').reduce((acc,key)=>acc?.[key],obj);
const setDot=(obj,dotPath,value)=>{
  const parts=dotPath.split('.');
  let cur=obj;
  for(let i=0;i<parts.length-1;i++){
    if(!isPlainObject(cur[parts[i]]))cur[parts[i]]={};
    cur=cur[parts[i]];
  }
  cur[parts[parts.length-1]]=value;
};
const mergePlainInto=(target,source)=>{
  for(const [k,v] of Object.entries(source??{})){
    if(isPlainObject(v)&&isPlainObject(target[k]))mergePlainInto(target[k],v);
    else target[k]=Array.isArray(v)?structuredClone(v):isPlainObject(v)?structuredClone(v):v;
  }
};
const readChange=(changes,fullPath)=>{
  if(Object.hasOwn(changes,fullPath))return {present:true,value:changes[fullPath]};
  if(changes.system&&typeof changes.system==='object'){
    const sub=fullPath.startsWith('system.')?fullPath.slice(7):fullPath;
    const parts=sub.split('.');
    let cur=changes.system;
    for(const part of parts){
      if(!cur||typeof cur!=='object'||!Object.hasOwn(cur,part))return {present:false,value:undefined};
      cur=cur[part];
    }
    return {present:true,value:cur};
  }
  return {present:false,value:undefined};
};
const writeChange=(changes,fullPath,value)=>{
  if(Object.hasOwn(changes,fullPath)){
    changes[fullPath]=value;
    return;
  }
  if(changes.system&&typeof changes.system==='object'&&fullPath.startsWith('system.')){
    setDot(changes.system,fullPath.slice(7),value);
    return;
  }
  changes[fullPath]=value;
};
export function recalculateShipStructure(currentSystem={},changes={}){
  if(!changes||typeof changes!=='object')return changes;
  const cur=structuredClone(currentSystem??{});
  const next=structuredClone(currentSystem??{});
  if(isPlainObject(changes.system))mergePlainInto(next,changes.system);
  for(const [key,val] of Object.entries(changes)){
    if(key.startsWith('system.'))setDot(next,key.slice(7),Array.isArray(val)||isPlainObject(val)?structuredClone(val):val);
  }
  const baseInc=readChange(changes,'system.naval.baseMaximumKnots');
  if(baseInc.present){
    const raw=baseInc.value;
    const normalized=raw===''||raw===null||raw===undefined||!Number.isFinite(Number(raw))?null:Math.max(0,Number(raw));
    setDot(next,'naval.baseMaximumKnots',normalized);
    writeChange(changes,'system.naval.baseMaximumKnots',normalized);
  }
  for(const path of SHIP_NON_NULLABLE_NUMERIC_PATHS){
    const inc=readChange(changes,path);
    if(!inc.present)continue;
    if(inc.value===''||inc.value===null||inc.value===undefined||!Number.isFinite(Number(inc.value))){
      setDot(next,path.slice(7),0);
      writeChange(changes,path,0);
    }
  }
  cur.naval??={};next.naval??={};cur.vitality??={value:0,max:0};next.vitality??={value:0,max:0};
  cur.defense??={rating:10};next.defense??={rating:10};
  cur.structure??={size:'',decks:0,rooms:0,roomList:[],cargo:0};next.structure??={size:'',decks:0,rooms:0,roomList:[],cargo:0};
  cur.crew??={current:0,required:0,capacity:0,roster:[],notes:''};next.crew??={current:0,required:0,capacity:0,roster:[],notes:''};

  const vesselType=(next.naval.vesselType==='submarine')?'submarine':'ship';
  const curVesselType=(cur.naval.vesselType==='submarine')?'submarine':'ship';
  const vesselChanged=vesselType!==curVesselType;
  if(vesselType==='submarine'){
    if(!['small','medium'].includes(next.naval.size)){
      next.naval.size='medium';
      writeChange(changes,'system.naval.size','medium');
    }
    if(vesselChanged&&(next.naval.fortification==='none'||!next.naval.fortification)){
      next.naval.fortification='steel';
      writeChange(changes,'system.naval.fortification','steel');
    }
  }else if(vesselChanged&&next.naval.submerged){
    next.naval.submerged=false;
    writeChange(changes,'system.naval.submerged',false);
  }

  const sizeKey=SHIP_STRUCTURE_LIMITS[next.naval.size]?next.naval.size:'small';
  const curSizeKey=SHIP_STRUCTURE_LIMITS[cur.naval.size]?cur.naval.size:'small';
  const limits=SHIP_STRUCTURE_LIMITS[sizeKey];
  const sizeChanged=sizeKey!==curSizeKey;
  const submergedChanged=Boolean(next.naval.submerged)!==Boolean(cur.naval.submerged);
  const woodChanged=(next.naval.wood||'cedar')!==(cur.naval.wood||'cedar');
  const fortChanged=(next.naval.fortification||'none')!==(cur.naval.fortification||'none');
  const kairoChanged=Boolean(next.naval.kairoseki)!==Boolean(cur.naval.kairoseki);
  const carpenterChanged=Boolean(next.naval.carpenterBuilt)!==Boolean(cur.naval.carpenterBuilt);
  const mastChanged=(next.naval.mast||'simple')!==(cur.naval.mast||'simple');
  const curMastCount=Number(cur.naval.mastCount??1);
  let nextMastCount=Number(next.naval.mastCount??1);
  const mastCountChanged=nextMastCount!==curMastCount;
  const engineChanged=(next.naval.engine||'none')!==(cur.naval.engine||'none');
  const engBonusChanged=Boolean(next.naval.submarineEngineer)!==Boolean(cur.naval.submarineEngineer);
  const speedBonusChanged=Number(next.naval.speedBonus??0)!==Number(cur.naval.speedBonus??0);
  const baseSpeedChanged=(next.naval.baseMaximumKnots??null)!==(cur.naval.baseMaximumKnots??null);
  const roomsChanged=readChange(changes,'system.structure.roomList').present;

  const hullStructChanged=sizeChanged||vesselChanged;
  const armorChanged=hullStructChanged||woodChanged||fortChanged||kairoChanged||carpenterChanged;
  const speedInputsChanged=hullStructChanged||submergedChanged||mastChanged||mastCountChanged||engineChanged||carpenterChanged||engBonusChanged||speedBonusChanged||baseSpeedChanged||roomsChanged;

  if(mastChanged&&(next.naval.mast||'simple')!=='none'&&nextMastCount===0&&!mastCountChanged){
    nextMastCount=limits.minMasts;
    next.naval.mastCount=nextMastCount;
    writeChange(changes,'system.naval.mastCount',nextMastCount);
  }
  if(hullStructChanged){
    if((next.naval.mast||'simple')!=='none'&&!mastCountChanged){
      const clampedMasts=Math.max(limits.minMasts,Math.min(limits.maxMasts,nextMastCount||limits.minMasts));
      if(clampedMasts!==nextMastCount){
        nextMastCount=clampedMasts;
        next.naval.mastCount=clampedMasts;
        writeChange(changes,'system.naval.mastCount',clampedMasts);
      }
    }
    if(next.structure.size!==limits.label){
      next.structure.size=limits.label;
      writeChange(changes,'system.structure.size',limits.label);
    }
    if(Number(next.structure.decks)===Number(cur.structure.decks)){
      next.structure.decks=limits.decks;
      writeChange(changes,'system.structure.decks',limits.decks);
    }
    if(Number(next.structure.rooms)===Number(cur.structure.rooms)){
      next.structure.rooms=limits.maxRooms;
      writeChange(changes,'system.structure.rooms',limits.maxRooms);
    }
    if(Number(next.crew.required)===Number(cur.crew.required)){
      next.crew.required=limits.navMin;
      writeChange(changes,'system.crew.required',limits.navMin);
    }
  }
  if(hullStructChanged||roomsChanged){
    const hasCozinha=evaluateShipRooms({naval:{size:sizeKey},structure:{roomList:next.structure.roomList}}).hasCozinha;
    const expectedCap=limits.baseMaxCrew+(hasCozinha?5:0);
    if(Number(next.crew.capacity)===Number(cur.crew.capacity)){
      next.crew.capacity=expectedCap;
      writeChange(changes,'system.crew.capacity',expectedCap);
    }
  }
  if(hullStructChanged||(vesselType==='submarine'&&fortChanged)){
    const hullHP=vesselType==='submarine'
      ?(SUBMARINE_STATS[sizeKey]?.[next.naval.fortification==='tempered'?'tempered':'steel']?.hp??limits.baseHP)
      :limits.baseHP;
    if(Number(next.vitality.max)===Number(cur.vitality.max)){
      next.vitality.max=hullHP;
      writeChange(changes,'system.vitality.max',hullHP);
      const valUnchanged=Number(next.vitality.value)===Number(cur.vitality.value);
      const wasFullOrUninit=Number(cur.vitality.max)===0||Number(cur.vitality.value)===Number(cur.vitality.max);
      if(valUnchanged&&wasFullOrUninit){
        next.vitality.value=hullHP;
        writeChange(changes,'system.vitality.value',hullHP);
      }else if(Number(next.vitality.value)>hullHP){
        next.vitality.value=hullHP;
        writeChange(changes,'system.vitality.value',hullHP);
      }
    }
  }
  if(armorChanged){
    const fortKey=next.naval.fortification==='tempered'?'tempered':next.naval.fortification==='steel'?'steel':'none';
    const baseCR=vesselType==='submarine'
      ?(SUBMARINE_STATS[sizeKey]?.[fortKey==='tempered'?'tempered':'steel']?.cr??19)
      :((WOODS[next.naval.wood||'cedar']?.cr??10)+(fortKey==='tempered'?2:fortKey==='steel'?1:0));
    const expectedCR=baseCR+(next.naval.kairoseki?1:0)+(next.naval.carpenterBuilt?3:0);
    if(Number(next.defense.rating)===Number(cur.defense.rating)){
      next.defense.rating=expectedCR;
      writeChange(changes,'system.defense.rating',expectedCR);
    }
  }
  const speedCalc=computeShipMaxSpeed(next.naval,{roomList:next.structure.roomList});
  if(speedInputsChanged||cur.naval.maximumKnots===undefined){
    next.naval.maximumKnots=speedCalc.finalMaximum;
    writeChange(changes,'system.naval.maximumKnots',speedCalc.finalMaximum);
  }
  const effectiveMax=speedInputsChanged||cur.naval.maximumKnots===undefined?speedCalc.finalMaximum:Math.max(0,Number(next.naval.maximumKnots??0)||0);
  const clampedKnots=Math.max(0,Math.min(Number(next.naval.currentKnots??0)||0,effectiveMax));
  if(clampedKnots!==Number(next.naval.currentKnots??0)){
    next.naval.currentKnots=clampedKnots;
    writeChange(changes,'system.naval.currentKnots',clampedKnots);
  }
  const knotInputsChanged=speedInputsChanged
    ||Number(next.naval.currentKnots??0)!==Number(cur.naval.currentKnots??0)
    ||Number(next.naval.currentBonusKnots??0)!==Number(cur.naval.currentBonusKnots??0)
    ||Number(next.vitality.value??0)!==Number(cur.vitality.value??0)
    ||Boolean(next.naval.anchorDown)!==Boolean(cur.naval.anchorDown);
  if(knotInputsChanged){
    const distance=(Number(next.vitality.value??0)<=0||next.naval.anchorDown)?0:0.75*Math.max(0,clampedKnots+(Number(next.naval.currentBonusKnots??0)||0));
    writeChange(changes,'system.movement.distance',distance);
  }
  return changes;
}
export function shipConstruction({size,wood}){const selected=SHIP_SIZES[size],material=WOODS[wood];if(!selected||!material)throw new Error('Escolha tamanho e madeira.');return {...selected,...material,woodPieces:selected.wood,price:selected.wood*material.price,constructionDays:selected.days};}
export function shipDamage(actor,amount,options={}){return actorCommand(actor,()=>shipDamageInside(actor,amount,options));}
export async function shipDamageInside(actor,amount,{repair=false,bypassMitigation=false,maneuverDice=0,helmsman=null}={}){
    if(!actor.isOwner||actor.type!=='ship'||!Number.isInteger(amount)||amount<0)throw new Error('Dano/reparo naval inválido.');
    if(repair&&shipDamageState(actor.system.vitality.value,actor.system.vitality.max).irreparable&&!(actor.system.naval.kairoseki&&actor.system.vitality.value>=1))throw new Error('A estrutura está irreparável.');
    let maneuverReduced=0;
    if(!repair&&maneuverDice>0){
      const steer=await fetchShipCrew(actor,'helmsman',helmsman);
      const feature=[...(steer?.items??[])].find(item=>item.system?.identifier==='profession-timoneiro-combate');
      if(!feature)throw new Error('Vincule um Timoneiro com a característica Combate para gastar Dados de Manobra.');
      const res=await operateProfessionFeature(feature,{count:maneuverDice});
      maneuverReduced=res.amount??0;
    }
    const reducedAmount=Math.max(0,amount-maneuverReduced);
    const mitigated=!repair&&!bypassMitigation&&actor.system.naval.fortification==='tempered'?Math.floor(reducedAmount/2):reducedAmount;
    let net=repair?amount:Math.max(0,mitigated-(bypassMitigation?0:WOODS[actor.system.naval.wood]?.resistance??0));
    const currentParallel=actor.system.naval?.parallelHP??0;
    const absorbedParallel=!repair&&!bypassMitigation&&currentParallel>0?Math.min(currentParallel,net):0;
    net-=absorbedParallel;
    const nextParallel=currentParallel-absorbedParallel;
    const value=repair?Math.min(actor.system.vitality.max,actor.system.vitality.value+net):Math.max(0,actor.system.vitality.value-net);
    await actor.update({'system.vitality.value':value,...(absorbedParallel?{'system.naval.parallelHP':nextParallel}:{})});
    return {...shipDamageState(value,actor.system.vitality.max),parallelHP:nextParallel,absorbedParallel,maneuverReduced};
}

export async function navalCollision(actor,target,{confirmed=false,ramming=false,attribute='strength',helmsman=null,sheetToken=null}={}){
  if(!game.user.isGM||!confirmed||actor===target||actor.type!=='ship'||target?.type!=='ship'||!actor.isOwner||!target.isOwner)throw new Error('O Narrador confirma os dois navios envolvidos na colisão.');
  const authorized=consumeSheetRollToken(sheetToken);
  if(Math.max(actor.system.naval.currentKnots,target.system.naval.currentKnots)<=14)throw new Error('Dano de colisão exige velocidade superior a 14 nós.');
  const sizes=['small','medium','large','huge','colossal','greater'],dice=[5,10,15,20,30,40];
  const index=Math.max(sizes.indexOf(actor.system.naval.size),sizes.indexOf(target.system.naval.size));if(index<0)throw new Error('Defina o tamanho dos navios.');
  const damage=(await new Roll(`${dice[index]}d10`).evaluate()).total;
  const actorSteer=await fetchShipCrew(actor,'helmsman',helmsman),targetSteer=await fetchShipCrew(target,'helmsman');
  const actorHasHelmsman=hasProfession(actorSteer,'timoneiro')||Boolean(actor.system.naval.helmsmanActive);
  const targetHasHelmsman=hasProfession(targetSteer,'timoneiro')||Boolean(target.system.naval.helmsmanActive);
  let ramSuccess=false,ramRoll=null;
  if(ramming){
    if(!actorHasHelmsman||!actorSteer)throw new Error('Investida controlada exige um Timoneiro vinculado à embarcação.');
    if(!['strength','wisdom'].includes(attribute))throw new Error('Escolha Força ou Sabedoria para a Investida.');
    const parentProf=[...(actorSteer.items??[])].find(i=>i.type==='profession'&&i.system?.identifier==='timoneiro');
    const rank=parentProf?.system?.profession?.rank??'professional';
    const numbers=actorNumbers(actorSteer.system,actorSteer.type);
    const mod=numbers.attributes[attribute].modifier+actorSteer.system.proficiency.bonus-2*(actorSteer.system.exhaustion??0);
    ramRoll=await new Roll(`1d20 + ${mod}`).evaluate();
    const natural=ramRoll.dice.find(d=>d.faces===20)?.results.find(r=>r.active!==false&&!r.discarded)?.result??10;
    const total=professionRollTotal(ramRoll.total,natural,rank);
    ramSuccess=total>=target.system.defense.rating;
    const ramFlavor=`Investida do Timoneiro (${actorSteer.name}) · total ${total} vs CR ${target.system.defense.rating} · ${ramSuccess?'Sucesso (3d10 no próprio navio)':'Falha'}`;
    try{
      if(authorized)await sendAuthorizedRollMessage(ramRoll,{speaker:ChatMessage.getSpeaker({actor}),flavor:ramFlavor,flags:{'oprpg-native':{rollCard:{category:'ship',title:`Investida (${actorSteer.name})`,actorName:actor.name,actorImg:actor.img,sources:[{value:`${mod>=0?'+':''}${mod}`,source:`Timoneiro (${actorSteer.name})`}],sourceNotes:[ramSuccess?'Sucesso · 3d10 no próprio navio':'Falha']}}}});
      else await ramRoll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:ramFlavor});
    }catch{}
  }
  let first=ramSuccess?(await new Roll('3d10').evaluate()).total:(actor.system.defense.rating>target.system.defense.rating?Math.floor(damage/2):damage);
  let second=target.system.defense.rating>actor.system.defense.rating?Math.floor(damage/2):damage;
  if(!ramSuccess&&actorHasHelmsman)first=Math.floor(first/2);
  if(targetHasHelmsman)second=Math.floor(second/2);
  await shipDamage(actor,first);await shipDamage(target,second);return {damage,first,second,ramSuccess};
}
export async function protectShip(protector,ship){
 if(!game.user.isGM||!protector?.isOwner||!ship?.isOwner||ship.type!=='ship'||protector.system.progression?.level<8)throw new Error('O Narrador escolhe um protetor de nível 8 ou superior.');
 const context=combatContext(game.combat,protector);if(!context?.isOwnTurn)throw new Error('Proteger o navio exige pular o próprio turno.');
 const effects=[...ship.effects].filter(effect=>effect.flags?.['oprpg-native']?.shipProtector);if(effects.length>=3)throw new Error('O bônus de proteção do navio já atingiu +3.');
 if(effects.some(effect=>effect.flags['oprpg-native'].shipProtector===protector.uuid))throw new Error('Esta criatura já está protegendo o navio.');
 const raw=protector.system.combat.state;if(raw.ownEpoch===context.ownEpoch&&[raw.actionUsed,raw.powerfulUsed,raw.bonusUsed,raw.movementSpent>0].some(Boolean))throw new Error('O turno já foi usado parcialmente.');
 await actorCommand(protector,()=>protector.update({'system.combat.state':{...raw,ownEpoch:context.ownEpoch,actionUsed:true,powerfulUsed:true,bonusUsed:true,attacksRemaining:0,movementSpent:1000000},'system.rest.startedAt':null}));
 await actorCommand(ship,async()=>{const [effect]=await ship.createEmbeddedDocuments('ActiveEffect',[{name:`Proteção · ${protector.name}`,system:{changes:[{key:'system.defense.rating',type:'add',value:1,phase:'initial',priority:null}]},flags:{'oprpg-native':{shipProtector:protector.uuid}}}]);const state=lifecycleOf(ship);state.timers=[...(state.timers??[]),{...timedBoundary(game.combat,protector,{point:'start'}),effectId:effect.id}];await ship.update({'flags.oprpg-native.lifecycle':state});});
}
export async function navalInitiative(ship,{sheetToken=null}={}){
 if(!ship.isOwner||ship.type!=='ship')throw new Error('Selecione uma embarcação.');
 const authorized=consumeSheetRollToken(sheetToken);
 const captain=await fromUuid(ship.system.naval.captainUUID);if(!captain?.isOwner||captain.type==='ship')throw new Error('Defina um capitão controlável.');
 const roll=await new Roll(`1d20 + ${captain.system.attributes.presence.modifier-2*captain.system.exhaustion}`).evaluate();
 const combatants=game.combat?.turns.filter(turn=>turn.actor?.uuid===ship.uuid)??[];if(combatants.length!==1)throw new Error('Inclua o navio uma vez no combate.');
 await game.combat.setInitiative(combatants[0].id,roll.total);
 try{
  if(authorized)await sendAuthorizedRollMessage(roll,{speaker:ChatMessage.getSpeaker({actor:ship}),flavor:'Iniciativa naval · Presença do capitão',flags:{'oprpg-native':{rollCard:{category:'initiative',title:'Iniciativa Naval',actorName:ship.name,actorImg:ship.img,sources:[{value:`${captain.system.attributes.presence.modifier>=0?'+':''}${captain.system.attributes.presence.modifier}`,source:`Presença (${captain.name})`}]}}}});
  else await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:ship}),flavor:'Iniciativa naval · Presença do capitão'});
 }catch{}return roll;
}
export function navalManoeuvre(actor,{action,knots,steersmanConfirmed=false,helmsman=null}){
  return actorCommand(actor,async()=>{
    if(actor.type!=='ship'||!steersmanConfirmed)throw new Error('Confirme capitão, navegador ou timoneiro no comando.');
    if(actor.system.vitality.value<=0)throw new Error('O navio não pode navegar com 0 PV.');
    const context=combatContext(game.combat,actor);if(!context?.isOwnTurn)throw new Error('A manobra exige o turno do navio.');
    const steer=await fetchShipCrew(actor,'helmsman',helmsman);
    const hasHelmsman=hasProfession(steer,'timoneiro')||shipHasHelmsman(actor.system,steer);
    const maxManoeuvres=hasHelmsman?6:1;
    const state=actor.system.naval.state.epoch===context.ownEpoch?{...actor.system.naval.state}:{epoch:context.ownEpoch,manoeuvreUsed:false,manoeuvresUsed:0,combatUsed:false,cannons:[]};
    const usedCount=state.manoeuvresUsed??(state.manoeuvreUsed?maxManoeuvres:0);
    const cost=action==='impulse'?3:action==='surf'?4:1;
    if(['impulse','surf','rideCurrent'].includes(action)&&!hasHelmsman)throw new Error('Impulso, Surf Naval e Cavalgar Correntes exigem um Timoneiro no comando.');
    if(state.manoeuvreUsed||usedCount+cost>maxManoeuvres)throw new Error('As ações de manobra deste turno já foram esgotadas.');
    const baseMin=SHIP_SIZES[actor.system.naval.size]?.crew??actor.system.crew.required;
    const minimum=hasHelmsman?Math.max(1,baseMin-10):baseMin;
    const roster=Array.isArray(actor.system.crew?.roster)?actor.system.crew.roster:[];
    const effectiveNavCount=roster.length>0?evaluateShipCrew(actor,{resolveActor:resolveSyncActor}).sectorMap.navigation.current:actor.system.crew.current;
    if(effectiveNavCount<minimum)throw new Error('Efetivo insuficiente para navegar.');
    const updates={};
    if(action==='speed'){
      const maximum=shipSpeed(actor.system).maximum;if(!Number.isFinite(knots)||knots<2||knots>maximum||Math.abs(knots-actor.system.naval.currentKnots)>6)throw new Error('Ajuste entre 2 nós e o máximo, até 6 nós por manobra.');
      if(actor.system.naval.anchorDown)throw new Error('Recolha a âncora antes de acelerar.');updates['system.naval.currentKnots']=knots;
    }else if(action==='port'||action==='starboard')updates['system.naval.headingDegrees']=(actor.system.naval.headingDegrees+(action==='port'?-45:45)+360)%360;
    else if(action==='anchor'){
      updates['system.naval.anchorDown']=!actor.system.naval.anchorDown;
      if(!actor.system.naval.anchorDown){const lifecycle=lifecycleOf(actor);lifecycle.timers=[...(lifecycle.timers??[]),{...timedBoundary(game.combat,actor,{point:'end',next:false}),reason:'anchorStop'}];updates['flags.oprpg-native.lifecycle']=lifecycle;}
    }else if(action==='impulse'){
      if(actor.system.naval.anchorDown)throw new Error('Recolha a âncora antes de usar Impulso.');
      const lifecycle=lifecycleOf(actor);
      const prevBonusKnots=Number(actor.system.naval.currentBonusKnots??0);
      lifecycle.timers=[...(lifecycle.timers??[]),{...timedBoundary(game.combat,actor,{point:'start',next:true}),reason:'navalImpulse',prevBonusKnots}];
      updates['system.naval.currentBonusKnots']=6;
      updates['flags.oprpg-native.lifecycle']=lifecycle;
    }else if(action==='rideCurrent'){
      const next=!Boolean(actor.getFlag?.('oprpg-native','navalRideCurrent'));
      updates['flags.oprpg-native.navalRideCurrent']=next;
    }else if(action==='jetBurst'){
      if(actor.system.naval.engine!=='jet')throw new Error('Propulsão a Jato não está instalada nesta embarcação.');
      const battery=[...(actor.items??[])].find(i=>i.type==='equipment'&&/bateria/i.test(i.name)&&(i.system?.equipment?.quantity??0)>=2);
      if(!battery)throw new Error('São necessárias 2 Baterias Grandes para acionar a Propulsão a Jato.');
      await battery.update({'system.equipment.quantity':battery.system.equipment.quantity-2});
      const lifecycle=lifecycleOf(actor);
      const prevBonusKnots=Number(actor.system.naval.currentBonusKnots??0);
      lifecycle.timers=[...(lifecycle.timers??[]),{...timedBoundary(game.combat,actor,{point:'start',next:true}),reason:'navalImpulse',prevBonusKnots}];
      updates['system.naval.currentBonusKnots']=20;
      updates['flags.oprpg-native.lifecycle']=lifecycle;
    }else if(action==='surf'){
      const existing=[...(actor.effects??[])].filter(e=>e.flags?.['oprpg-native']?.navalSurf);
      if(existing.length)await actor.deleteEmbeddedDocuments('ActiveEffect',existing.map(e=>e.id));
      await actor.createEmbeddedDocuments('ActiveEffect',[{name:'Surf Naval · Timoneiro',img:'icons/svg/anchor.svg',duration:{value:1,units:'minutes'},system:{changes:[]},flags:{'oprpg-native':{navalSurf:true}}}]);
    }
    else throw new Error('Manobra desconhecida.');
    state.manoeuvresUsed=usedCount+cost;
    state.manoeuvreUsed=state.manoeuvresUsed>=maxManoeuvres;
    await actor.update({...updates,'system.naval.state':state});return updates;
  });
}
export async function navalAttack(actor,{cannonIndex,target,distance,ammunitionItem,gunnersDexterity,crewConfirmed=false,strategy='attack',hitDamage=0,preparedEnergy=false,helmsman=null,sheetToken=null}){
  if(actor.type!=='ship'||!actor.isOwner||!target?.isOwner||target.type!=='ship'||target===actor)throw new Error('O Narrador confirma os navios/alvos.');
  const authorized=consumeSheetRollToken(sheetToken);
  const result=await actorCommand(actor,async()=>{
    const context=combatContext(game.combat,actor);if(!context?.isOwnTurn)throw new Error('Ataque exige turno do navio.');
    const steer=await fetchShipCrew(actor,'helmsman',helmsman);
    const hasHelmsman=hasProfession(steer,'timoneiro')||Boolean(actor.system.naval.helmsmanActive);
    const sizeIdx=Math.max(0,Object.keys(SHIP_SIZES).indexOf(actor.system.naval.size));
    const rhythmBonus=hasHelmsman?3+2*sizeIdx:0;
    const state=actor.system.naval.state.epoch===context.ownEpoch?{...actor.system.naval.state}:{epoch:context.ownEpoch,manoeuvreUsed:false,manoeuvresUsed:0,combatUsed:false,hadHit:false,cannons:[]};
    const slot=actor.system.naval.cannons[cannonIndex],profile=CANNONS[slot?.model];
    const rhythmActive=hasHelmsman&&state.cannons.length>=1&&state.cannons.length<3+rhythmBonus;
    if(!profile||(!rhythmActive&&state.cannons.includes(cannonIndex))||slot.destroyed)throw new Error('Canhão indisponível neste turno.');
    if(!crewConfirmed||!Number.isFinite(distance)||distance<0||distance>profile.max)throw new Error('Confirme efetivo, apontamento e alcance.');
    if(profile.batteries&&!preparedEnergy)throw new Error('Canhão de energia exige 10 minutos de preparo e concentração.');
    const ammo=actor.items.get(ammunitionItem),needed=profile.batteries??1;if(!ammo||ammo.system.equipment.quantity<needed)throw new Error('Munição/baterias insuficientes.');
    const rosterCaptainUuid=actor.system.crew?.roster?.find?.(entry=>entry?.actorUuid&&Array.isArray(entry.roles)&&entry.roles.includes('captain'))?.actorUuid;
    const captainUuid=actor.system.naval.captainUUID||rosterCaptainUuid;
    const captain=captainUuid?await fromUuid(captainUuid):null;
    if(!captain?.isOwner||captain.type==='ship')throw new Error('Escolha um capitão sob seu controle.');
    const bombardeadorBonus=hasLearnedTraining(captain,'bombardeador')?captain.system.proficiency.bonus:0;
    const masterAtArmsBonus=Array.isArray(actor.system.crew?.roster)&&actor.system.crew.roster.some(entry=>Array.isArray(entry?.roles)&&entry.roles.includes('masterAtArms'))?3:0;
    const gunnersDex=Number.isFinite(Number(gunnersDexterity))?Number(gunnersDexterity):0;
    const captainPre=captain.system.attributes?.presence?.modifier??0;
    const modifier=Math.max(captainPre,gunnersDex)+profile.bonus+bombardeadorBonus+masterAtArmsBonus;
    const count=state.cannons.length;if(count>=3+rhythmBonus&&!['bombardment','test'].includes(strategy))throw new Error('Depois do terceiro canhão, escolha Bombardeio ou Tiros de Teste.');
    let amount=0,hit=false,roll=null;
    const testBonusUsed=strategy==='attack'?(state.testBonus??0):0;
    const targetSurf=Boolean(target.effects?.some(e=>!e.disabled&&e.flags?.['oprpg-native']?.navalSurf));
    if(strategy==='test'){state.testBonus=(state.testBonus??0)+3;}
    else if(strategy==='bombardment'){
      hit=hitDamage>0||Boolean(state.hadHit);if(!hit)throw new Error('Bombardeio exige ataque anterior bem-sucedido confirmado.');
      amount=Math.floor((await new Roll(ammo.system.ammunitionDamage||'3d10').evaluate()).total*profile.multiplier/2);
    }
    else if(profile.save){const commander=await fromUuid(target.system.naval.captainUUID);if(!commander?.isOwner||commander.type==='ship')throw new Error('Defina o comandante do alvo para a salvaguarda.');const save=await savingThrow(commander,'dexterity',profile.save,{sheetToken:authorized?issueSheetRollToken():null});amount=(await new Roll(profile.formula).evaluate()).total;if(save.success)amount=Math.floor(amount/2);hit=true;}
    else {const dis=distance>profile.normal||targetSurf;roll=await new Roll(`${dis?'2d20kl':'1d20'} + ${modifier+testBonusUsed}`).evaluate();state.testBonus=0;const natural=roll.dice.find(die=>die.faces===20).results.find(value=>value.active!==false&&!value.discarded).result;hit=natural===20||natural!==1&&roll.total>=target.system.defense.rating;amount=hit?Math.floor((await new Roll(profile.formula??(ammo.system.ammunitionDamage||'3d10')).evaluate()).total*(profile.multiplier??1)):0;}
    state.hadHit=Boolean(state.hadHit||hit);
    const before=ammo.system.equipment.quantity;state.cannons=[...state.cannons,cannonIndex];state.combatUsed=true;
    await ammo.update({'system.equipment.quantity':before-needed});try{await actor.update({'system.naval.state':state});}catch(error){await ammo.update({'system.equipment.quantity':before});throw error;}
    try{
      if(globalThis.ChatMessage){
        const bonusParts=[`Base ${Math.max(captainPre,gunnersDex)>=0?'+':''}${Math.max(captainPre,gunnersDex)}`,`Canhão +${profile.bonus}`];
        if(masterAtArmsBonus)bonusParts.push(`Homem das Armas +${masterAtArmsBonus}`);
        if(bombardeadorBonus)bonusParts.push(`Bombardeador +${bombardeadorBonus}`);
        if(testBonusUsed)bonusParts.push(`Tiros de Teste +${testBonusUsed}`);
        const label=strategy==='test'?'Tiros de Teste (+3 no próximo ataque)':strategy==='bombardment'?`Bombardeio · ${amount} de dano`:profile.save?`${profile.name} (Salvaguarda CD ${profile.save}) · ${amount} de dano`:`${profile.name} · Acerto ${roll?.total??modifier} (${bonusParts.join(' · ')}) · ${hit?`Acertou (${amount} de dano)`:'Errou'}`;
        if(roll&&authorized)await sendAuthorizedRollMessage(roll,{speaker:ChatMessage.getSpeaker({actor}),flavor:`${profile.name} vs ${target.name} · ${label}`},{rollMode:game.settings?.get?.('core','rollMode')});
        else if(roll)await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`${profile.name} vs ${target.name} · ${label}`},{rollMode:game.settings?.get?.('core','rollMode')});
        else await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor}),content:`<div class="op-chat-note"><strong>${actor.name} · ${profile.name}</strong> vs ${target.name}<br>${label}</div>`});
      }
    }catch{}
    return {amount,hit,roll,modifier,masterAtArmsBonus,bombardeadorBonus,testBonusUsed};
  });
  if(result.amount)await shipDamage(target,result.amount);return result;
}
export async function navalEmergencyRepair(ship,carpenter=null,options={}){
  if(ship?.type!=='ship'||!ship.isOwner)throw new Error('Selecione uma embarcação sob seu controle.');
  const worker=await fetchShipCrew(ship,'carpenter',carpenter);
  const feature=[...(worker?.items??[])].find(item=>item.system?.identifier==='profession-carpinteiro-reparo-emergencial-reforcar-estruturas');
  if(!feature)throw new Error('Vincule um Carpinteiro com Reparo Emergencial / Reforçar Estruturas.');
  return operateProfessionFeature(feature,{...options,ship});
}
export async function navalStructuralRepair(ship,{specialist=null,points=1,advanced=false}={}){
  if(ship?.type!=='ship'||!ship.isOwner)throw new Error('Selecione uma embarcação sob seu controle.');
  if(!Number.isInteger(points)||points<1)throw new Error('Informe os PV a recuperar.');
  const state=shipDamageState(ship.system.vitality.value,ship.system.vitality.max);
  if(state.irreparable&&!(ship.system.naval.kairoseki&&ship.system.vitality.value>=1))throw new Error('A estrutura está irreparável.');
  const role=advanced?'engineer':'carpenter',profId=advanced?'engenheiro':'carpinteiro',featId=advanced?'profession-engenheiro-conserto-avancado':'profession-carpinteiro-conserto-em-madeira';
  const worker=await fetchShipCrew(ship,role,specialist);
  const feature=[...(worker?.items??[])].find(item=>item.system?.identifier===featId);
  if(!worker||!feature||!hasProfession(worker,profId))throw new Error(`Vincule um ${advanced?'Engenheiro':'Carpinteiro'} para realizar este conserto.`);
  const fraction=ship.system.vitality.max>0?ship.system.vitality.value/ship.system.vitality.max:1;
  const variant=advanced?(fraction<=.3?2:fraction<=.7?1:0):(fraction<=.5?2:fraction<=.8?1:0);
  const quote=professionQuote(feature,{variant});
  const unitCost=advanced?(ship.system.naval.fortification==='tempered'?750000:550000):(WOODS[ship.system.naval.wood]?.repairCost??40000);
  const missing=Math.max(0,ship.system.vitality.max-ship.system.vitality.value),healed=Math.min(points,missing);
  const totalCost=quote.cost+healed*unitCost;
  if(worker.system.currency<totalCost)throw new Error(`Bellys insuficientes no especialista (${totalCost.toLocaleString('pt-BR')} ฿ necessários).`);
  const timeFormula=advanced?(['2d6','4d6','8d6'][variant]):(['1d6','2d6','4d6'][variant]);
  const daysRoll=await new Roll(timeFormula).evaluate();
  await actorCommand(worker,()=>worker.update({'system.currency':worker.system.currency-totalCost}));
  const after=await shipDamage(ship,healed,{repair:true});
  try{if(globalThis.ChatMessage)await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor:ship}),content:`<p><strong>${advanced?'Conserto Avançado':'Conserto em Madeira'}</strong> (${worker.name}): +${healed} PV · Prazo: ${daysRoll.total} dia(s) · Custo: ${totalCost.toLocaleString('pt-BR')} ฿.</p>`});}catch{}
  return {healed,totalCost,baseCost:quote.cost,unitCost,days:daysRoll.total,state:after};
}
export async function navalNavigationCheck(ship,{difficulty=12,disaster=false,advantage=false,disadvantage=false,rollMode='normal',forceSuccess=false,bonus=0,infallible=false,pressureControl=false,sheetToken=null}={}){
  if(ship?.type!=='ship'||!ship.isOwner)throw new Error('Selecione uma embarcação sob seu controle.');
  const authorized=consumeSheetRollToken(sheetToken);
  const nav=await fetchShipCrew(ship,'navigator'),steer=await fetchShipCrew(ship,'helmsman');
  const hasNav=hasProfession(nav,'navegador'),hasSteer=hasProfession(steer,'timoneiro');
  const voyage={...(ship.getFlag?.('oprpg-native','voyage')??{})};
  const libBonus=shipRoomProfessionBonus(ship,'navegador','wisdom').bonus;
  const forecastAdv=Boolean(voyage.forecastAdvantage);
  const totalBonus=Number(bonus??0)+libBonus;
  const kairoNote=ship.system.naval?.kairoseki?'Casco de Kairoseki: imune a encontros com Rei dos Mares.':'';
  if(infallible){
    if(voyage.infallibleUsed)throw new Error('Preparo Infalível já foi usado nesta viagem.');
    voyage.infallibleUsed=true;
    await actorCommand(ship,()=>ship.update({'flags.oprpg-native.voyage':voyage}));
  }
  if(!disaster&&hasNav){
    const feature=[...(nav.items??[])].find(i=>i.system?.identifier==='profession-navegador-navegacao');
    if(feature)return operateProfessionFeature(feature,{difficulty,advantage:advantage||forecastAdv,disadvantage,rollMode,forceSuccess:forceSuccess||infallible,bonus:totalBonus,ship,roomBonus:false,...(authorized?{sheetToken:issueSheetRollToken()}:{})});
  }
  const specialist=disaster?(hasSteer?steer:hasNav?nav:null):(hasNav?nav:hasSteer?steer:null);
  if(specialist){
    const profId=specialist===steer?'timoneiro':'navegador';
    const parent=[...(specialist.items??[])].find(i=>i.type==='profession'&&i.system?.identifier===profId);
    const rank=parent?.system?.profession?.rank??'professional';
    const numbers=actorNumbers(specialist.system,specialist.type);
    const mod=numbers.attributes.wisdom.modifier+specialist.system.proficiency.bonus-2*(specialist.system.exhaustion??0)+totalBonus;
    const situAdv=rollMode==='advantage',situDis=rollMode==='disadvantage'||Boolean(disadvantage);
    const finalAdv=Boolean(advantage||situAdv||(!disaster&&forecastAdv)),finalDis=Boolean(situDis);
    const dieTerm=finalAdv===finalDis?'1d20':finalAdv?'2d20kh':'2d20kl';
    const modeTag=finalAdv===finalDis?'':finalAdv?' · Com Vantagem':' · Com Desvantagem';
    const roll=await new Roll(`${dieTerm} + ${mod}`).evaluate();
    const natural=roll.dice.find(d=>d.faces===20)?.results.find(r=>r.active!==false&&!r.discarded)?.result??10;
    const total=professionRollTotal(roll.total,natural,rank);
    let success=total>=difficulty||Boolean(forceSuccess&&rank==='grandMaster')||infallible;
    let pressureUsed=false;
    if(!success&&disaster&&pressureControl&&hasSteer&&!voyage.pressureControlUsed){
      voyage.pressureControlUsed=true;
      await actorCommand(ship,()=>ship.update({'flags.oprpg-native.voyage':voyage}));
      success=true;pressureUsed=true;
    }
    const navNotes=[`${success?'Sucesso':'Falha'} vs CD ${difficulty}`,...(libBonus?[`Biblioteca (+${libBonus})`]:[]),...(forecastAdv&&!disaster?['Previsão Marítima: Vantagem']:[]),...(pressureUsed?['Controle Sob Pressão: falha convertida em sucesso (1×/viagem)']:[]),...(kairoNote?[kairoNote]:[]),...(total!==roll.total?[`Mínimo 10 no d20 → Resultado Profissional: ${total}`]:[]),...(disaster&&specialist===steer?['Resiliência Náutica: metade do dano na falha, zero no sucesso']:[])];
    const flavor=`${disaster?'Desastre Natural':'Teste de Navegação'} · ${specialist.name} · total ${total} vs CD ${difficulty} · ${success?'Sucesso':'Falha'}${modeTag}${disaster&&specialist===steer?' (Resiliência Náutica: metade do dano na falha, zero no sucesso)':''}`;
    try{
      if(authorized)await sendAuthorizedRollMessage(roll,{speaker:ChatMessage.getSpeaker({actor:ship}),flavor,flags:{'oprpg-native':{rollCard:{category:'ship',title:disaster?'Desastre Natural':'Teste de Navegação',actorName:ship.name,actorImg:ship.img,advantage:finalAdv,disadvantage:finalDis,sources:[{value:`${mod>=0?'+':''}${mod}`,source:`${specialist.name} · Sabedoria + Prof.`}],sourceNotes:navNotes,statusNotes:navNotes}}}});
      else await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:ship}),flavor});
    }catch{}
    return {roll,total,success,specialist:specialist.name,untrained:false,resilience:Boolean(disaster&&specialist===steer),pressureUsed,libBonus};
  }
  const captain=await fetchShipCrew(ship,'captain');
  if(!captain||captain.type==='ship')throw new Error('Sem Navegador ou Timoneiro, defina o Capitão para o teste com desvantagem.');
  const numbers=actorNumbers(captain.system,captain.type);
  const mod=numbers.attributes.will.modifier-2*(captain.system.exhaustion??0)+totalBonus;
  const roll=await new Roll(`2d20kl + ${mod}`).evaluate();
  const success=roll.total>=difficulty;
  const capFlavor=`${disaster?'Desastre Natural':'Teste de Navegação'} sem especialista · Vontade do Capitão (${captain.name}) com desvantagem · total ${roll.total} vs CD ${difficulty} · ${success?'Sucesso':'Falha'}`;
  try{
    if(authorized)await sendAuthorizedRollMessage(roll,{speaker:ChatMessage.getSpeaker({actor:ship}),flavor:capFlavor,flags:{'oprpg-native':{rollCard:{category:'ship',title:disaster?'Desastre Natural':'Teste de Navegação',actorName:ship.name,actorImg:ship.img,disadvantage:true,sources:[{value:`${mod>=0?'+':''}${mod}`,source:`Vontade do Capitão (${captain.name})`}],sourceNotes:[`${success?'Sucesso':'Falha'} vs CD ${difficulty}`,'Sem especialista · rolagem com desvantagem',...(kairoNote?[kairoNote]:[])]}}}});
    else await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:ship}),flavor:capFlavor});
  }catch{}
  return {roll,total:roll.total,success,specialist:captain.name,untrained:true,resilience:false};
}
export async function applyShipResinCoating(ship,{botanist=null}={}){
  if(ship?.type!=='ship'||!ship.isOwner)throw new Error('Selecione uma embarcação sob seu controle.');
  const max=resinBubbleMaxHP(ship);
  const bubble={active:true,hp:max,max,source:botanist?.uuid??''};
  await actorCommand(ship,()=>ship.update({'flags.oprpg-native.resinCoating':bubble}));
  return bubble;
}
export async function damageShipResinCoating(ship,amount,{damageType='bludgeoning'}={}){
  if(ship?.type!=='ship'||!ship.isOwner)throw new Error('Selecione uma embarcação sob seu controle.');
  const cur=ship.getFlag?.('oprpg-native','resinCoating');
  if(!cur?.active)return null;
  const mult=damageType==='bludgeoning'?0.5:['slashing','piercing'].includes(damageType)?2:1;
  const nextHP=Math.max(0,cur.hp-Math.floor(Math.max(0,Number(amount)||0)*mult));
  const next={...cur,hp:nextHP,active:nextHP>0};
  await actorCommand(ship,()=>ship.update({'flags.oprpg-native.resinCoating':next}));
  return {hp:nextHP,max:cur.max,burst:nextHP===0};
}
export async function removeShipResinCoating(ship){
  if(ship?.type!=='ship'||!ship.isOwner)throw new Error('Selecione uma embarcação sob seu controle.');
  await actorCommand(ship,()=>ship.update({'flags.oprpg-native.resinCoating':{active:false,hp:0,max:0}}));
}
export async function shipVoyageAction(ship,action){
  if(ship?.type!=='ship'||!ship.isOwner)throw new Error('Selecione uma embarcação sob seu controle.');
  const voyage={...(ship.getFlag?.('oprpg-native','voyage')??{})};
  if(action==='newVoyage'){
    await actorCommand(ship,()=>ship.update({'flags.oprpg-native.voyage':{infallibleUsed:false,instinctiveUsed:false,pressureControlUsed:false,forecastAdvantage:false,routeMapped:Boolean(voyage.routeMapped)}}));
    return {reset:true};
  }
  if(action==='forecast'){
    voyage.forecastAdvantage=!voyage.forecastAdvantage;
    await actorCommand(ship,()=>ship.update({'flags.oprpg-native.voyage':voyage}));
    return {forecastAdvantage:voyage.forecastAdvantage};
  }
  if(action==='toggleRouteMap'){
    voyage.routeMapped=!voyage.routeMapped;
    await actorCommand(ship,()=>ship.update({'flags.oprpg-native.voyage':voyage}));
    return {routeMapped:voyage.routeMapped};
  }
  if(action==='instinctiveReaction'){
    if(voyage.instinctiveUsed)throw new Error('Reação Instintiva já foi usada nesta viagem.');
    voyage.instinctiveUsed=true;
    await actorCommand(ship,()=>ship.update({'flags.oprpg-native.voyage':voyage}));
    return {instinctiveUsed:true};
  }
  if(action==='pressureControl'){
    if(voyage.pressureControlUsed)throw new Error('Controle Sob Pressão já foi usado nesta viagem.');
    voyage.pressureControlUsed=true;
    await actorCommand(ship,()=>ship.update({'flags.oprpg-native.voyage':voyage}));
    return {pressureControlUsed:true};
  }
  if(action==='rechargeBatteries'){
    const rooms=evaluateShipRooms(ship);
    if(!rooms.dailyBatteryRecharge)throw new Error('Instale um Gerador de Energia (+3/dia) ou Centelha de Mother Flame (+10/dia).');
    const existing=[...(ship.items??[])].find(i=>i.type==='equipment'&&/bateria grande/i.test(i.name));
    if(existing)await existing.update({'system.equipment.quantity':(existing.system.equipment.quantity??0)+rooms.dailyBatteryRecharge});
    else await ship.createEmbeddedDocuments('Item',[{name:'Bateria Grande',type:'equipment',img:'icons/commodities/tech/battery-green.webp',system:{identifier:'bateria-grande',equipment:{quantity:rooms.dailyBatteryRecharge,price:0,weight:2,consumable:true}}}]);
    return {recharged:rooms.dailyBatteryRecharge};
  }
  if(action==='klabautermannRepair'){
    if(!ship.system.naval?.klabautermann)throw new Error('O navio não possui o espírito Klabautermann ativo.');
    const sizeIdx=Math.max(0,Object.keys(SHIP_SIZES).indexOf(ship.system.naval?.size));
    const amount=(sizeIdx+1)*50;
    const after=await shipDamage(ship,amount,{repair:true});
    return {healed:amount,state:after};
  }
  if(action==='serveCrewChefMeal'){
    const crew=evaluateShipCrew(ship,{resolveActor:resolveSyncActor});
    const cook=crew.cookActor;
    const feat=[...(cook?.items??[])].find(i=>i.system?.identifier==='profession-cozinheiro-refeicao-do-chef');
    if(!cook||!feat)throw new Error('Vincule um Cozinheiro com Refeição do Chef à tripulação.');
    const targets=crew.members.map(m=>m.actor).filter(a=>a&&a.type!=='ship');
    if(!targets.length)throw new Error('Nenhum personagem vinculado à tripulação para receber a refeição.');
    return operateProfessionFeature(feat,{targets,sheetToken:issueSheetRollToken()});
  }
  throw new Error('Ação de viagem desconhecida.');
}
