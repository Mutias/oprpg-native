import {hakiShieldMax} from './haki-rules.mjs';
import {ambitionSourceChanges} from './ambition-sources.mjs';
import {masteryRestrictedAvailable,masterySpendState,masteryState} from './mastery-rules.mjs';
import {swordsmanAura,swordsmanState} from './swordsman-rules.mjs';
import {officialHakiTalent} from './haki-catalog.mjs';
import {actorCommand} from "./services.mjs";
import {hakiStage} from "./engine.mjs";
export async function awardAmbition(actor,amount) {
  if(!game.user.isGM)throw new Error("O mestre concede Pontos de Ambição.");
  if(!Number.isInteger(amount)||amount<0)throw new Error("Quantidade de PA inválida.");
  return actorCommand(actor,async()=>{
    const before=actor.system.haki.unspent;
    const incoming=before+amount;
    const value=actor.system.haki.awakened?Math.min(20,incoming):incoming;
    await actor.update({"system.haki.unspent":value});
    return {awarded:value-before,lost:incoming-value};
  });
}
export const additionalAmbition=haki=>Math.max(0,(haki.additionalGranted??0)-(haki.additionalSpent??0));
export async function awardAdditionalAmbition(actor,amount,{origin='Concessão manual',note=''}={}){
 if(!game.user.isGM||!actor?.isOwner)throw new Error('O mestre concede PA adicionais a uma ficha sob seu controle.');
 if(!Number.isSafeInteger(amount)||amount<1)throw new Error('Informe uma quantidade inteira positiva de PA adicionais.');
 return actorCommand(actor,async()=>{const total=(actor.system.haki.additionalGranted??0)+amount;if(!Number.isSafeInteger(total))throw new Error('Total de PA adicionais acima do limite numérico.');const uid=globalThis.foundry?.utils?.randomID?.()??(Date.now().toString(36)+Math.random().toString(36).slice(2,10));const changes=ambitionSourceChanges(actor,'manual-'+uid,String(origin).trim().slice(0,120)||'Concessão manual',amount,{note});await actor.update(changes);return {awarded:amount,total};});
}
export function hakiTalentConfig(item){
 const current=item.system.hakiTalent;
 const official=item.system.origin==='official'&&officialHakiTalent(item.system.identifier);
 return official?{...current,...official.system.hakiTalent,rank:current.rank??0}:current;
}
export function awakeningBaseTarget(level,firstLevel=level){
 const lv=Math.max(1,Number(level)||1);
 const earlyLevels=Math.max(0,Math.min(lv,7)-Math.max(1,Number(firstLevel)||1)+1);
 return 2*earlyLevels+(lv>=8?5+12*(lv-8):0);
}
export function affinityAmbitionAvailable(actor,focus){
 const haki=actor.system?.haki,state=actor.getFlag?.('oprpg-native','hakiState')??{};
 if(!haki?.awakened||state.awakeningAffinityFocus!==focus)return 0;
 return Math.max(0,(state.awakeningAffinityGranted??0)-(state.awakeningAffinitySpent??0));
}
export function synchronizeAwakeningAmbition(actor,previousLevel){return actorCommand(actor,()=>synchronizeAwakeningAmbitionInside(actor,previousLevel));}
export function awakeningGrant(actor,previousLevel){
 const state=actor.getFlag?.('oprpg-native','hakiState')??{};
 const level=actor.system.progression?.level??1;
 const before=state.awakeningBaseGranted??0;
 // Antigas fichas com 2 PA comprovam um despertar prematuro, mas não o nível exato.
 const firstLevel=state.awakeningLevel??(before===2?Math.min(7,previousLevel??level):level);
 const target=awakeningBaseTarget(level,firstLevel);
 return {firstLevel,baseDelta:Math.max(0,target-before),affinityGranted:state.awakeningAffinityGranted?0:2};
}
export async function synchronizeAwakeningAmbitionInside(actor,previousLevel){
 const haki=actor.system?.haki;
 if(!haki||(!haki.awakened&&(actor.system.progression?.level??1)<8))return {baseDelta:0,affinityGranted:0};
 const state=structuredClone(actor.getFlag?.('oprpg-native','hakiState')??{});
 const {firstLevel,baseDelta,affinityGranted:affinity}=awakeningGrant(actor,previousLevel);
 const affinityGranted=haki.awakened?affinity:0;
 if(!baseDelta&&!affinityGranted&&state.awakeningLevel!=null)return {baseDelta:0,affinityGranted:0};
 state.awakeningLevel=firstLevel;
 const changes={};
 if(baseDelta){
  const incoming=haki.unspent+baseDelta;
  changes['system.haki.unspent']=haki.awakened?Math.min(20,incoming):incoming;
  state.awakeningBaseGranted=(state.awakeningBaseGranted??0)+baseDelta;
 }
 if(affinityGranted){
  state.awakeningAffinityFocus=haki.affinity||'armament';
  state.awakeningAffinityGranted=2;
  state.awakeningAffinitySpent=state.awakeningAffinitySpent??0;
 }
 changes['flags.oprpg-native.hakiState']=state;
 await actor.update(changes);
 return {baseDelta,affinityGranted};
}
export function hakiPurchaseQuote(actor,item) {
  if(item.type!=="hakiTalent"||!actor?.isOwner)throw new Error("Sem permissão para adquirir este talento.");
    const haki=actor.system.haki;
    const config=hakiTalentConfig(item);
    const gift=item.system.identifier==='rei'&&config.focus==='king'&&config.cost===0&&haki.kingAllowed;
    if(!haki.awakened&&!gift)throw new Error("O despertar deve ser autorizado pelo mestre antes de distribuir PA.");
    if(!Number.isInteger(config.cost)||config.cost<0||!Number.isInteger(config.maxRank??1)||(config.maxRank??1)<1||(config.maxRank??1)>3||!Number.isInteger(config.rank??0)||(config.rank??0)<0||(config.rank??0)>(config.maxRank??1))throw new Error('Confira os PA e as formas deste talento.');
    const owned=[...(actor.items??[])];
    const duplicate=item.system.identifier&&owned.find(other=>other.uuid!==item.uuid&&other.type==='hakiTalent'&&other.system.identifier===item.system.identifier&&haki.learned.includes(other.uuid));
    if(duplicate)throw new Error('Este talento já foi aprendido por outro registro da ficha.');
    const current=haki.learned.includes(item.uuid)?Math.max(1,config.rank??0):0;
    const maximum=config.maxRank??1;
    if(current>=maximum)throw new Error('Talento já aprendido em todas as formas disponíveis.');
    const known=new Set(owned.filter(other=>other.type==='hakiTalent'&&haki.learned.includes(other.uuid)).map(other=>other.system.identifier));
    const missing=(config.requirements??[]).filter(identifier=>!known.has(identifier));
    if(missing.length)throw new Error(`Aprenda primeiro os talentos exigidos: ${missing.join(', ')}.`);
    if(config.focus==="king"&&!haki.kingAllowed)throw new Error("O personagem não tem acesso autorizado ao Haki do Rei.");
    const stages=["Latente","Inexperiente","Treinado","Perito"];
    const stage=hakiStage(haki.armament+haki.observation+haki.king);
    const kingRoot=config.focus==='king'&&item.system.identifier==='rei'&&config.cost===0&&current===0;
    const firstTalent=stage==="Latente"&&config.minimumStage==="Inexperiente"&&config.cost>0&&current===0;
    const required=current===0?config.minimumStage:stages[Math.max(stages.indexOf(config.minimumStage),current===1?2:3)];
    if(!firstTalent&&!kingRoot&&stages.indexOf(stage)<stages.indexOf(required))throw new Error("Estágio abaixo do requisito desta forma do talento.");
    const observationPool=haki.awakened&&actor.system.identity?.species?.celestialObservation?Math.max(0,15-(haki.celestialObservationSpent??0)):0;
    const lionPool=haki.awakened&&haki.kingAllowed&&swordsmanAura(actor,'leao')?Math.max(0,20-(swordsmanState(actor).lionSpent??0)):0;
    const affinityPool=affinityAmbitionAvailable(actor,config.focus);
    const affinitySpend=Math.min(config.cost,affinityPool);
    const legacySpend=config.focus==='observation'?Math.min(config.cost-affinitySpend,observationPool):config.focus==='king'?Math.min(config.cost-affinitySpend,lionPool):0;
    const masterySpend=Math.min(config.cost-affinitySpend-legacySpend,masteryRestrictedAvailable(actor,config.focus));
    const restrictedSpend=affinitySpend+legacySpend+masterySpend;
    if(haki.unspent+additionalAmbition(haki)+restrictedSpend<config.cost)throw new Error("PA ociosos insuficientes.");
    const royalTotal=gift?Math.max(0,2*((actor.system.progression?.level??1)-9)):haki.kingBonusGranted??0;
    const bonus=Math.max(0,royalTotal-(haki.kingBonusGranted??0));
    const additionalSpend=Math.max(0,config.cost-restrictedSpend-haki.unspent);
    const remaining=haki.unspent-config.cost+restrictedSpend+additionalSpend;
    return {current,maximum,cost:config.cost,restrictedSpend,affinitySpend,legacySpend,masterySpend,additionalSpend,requiredStage:required,remaining:(haki.awakened?Math.min(20,remaining):remaining)+additionalAmbition(haki)-additionalSpend+bonus,gift};
}
export async function learnHakiTalent(item) {
  const actor=item.actor;
  if(item.type!=="hakiTalent"||!actor?.isOwner)throw new Error("Selecione um talento de Haki pertencente ao personagem.");
  return actorCommand(actor,async()=>{
    const haki=actor.system.haki,config=hakiTalentConfig(item);
    const {current,gift,restrictedSpend,affinitySpend,legacySpend,masterySpend,additionalSpend}=hakiPurchaseQuote(actor,item);
    const masteryBefore=masteryState(actor),swordBefore=swordsmanState(actor),stateBefore=structuredClone(actor.getFlag?.('oprpg-native','hakiState')??{}),lionSpend=config.focus==='king'?legacySpend:0,observationSpend=config.focus==='observation'?legacySpend:0;
    const before={unspent:haki.unspent,additionalSpent:haki.additionalSpent??0,focus:haki[config.focus],learned:[...haki.learned],kingBonusGranted:haki.kingBonusGranted??0,celestialObservationSpent:haki.celestialObservationSpent??0};
    const royalTotal=gift?Math.max(0,2*((actor.system.progression?.level??1)-9)):before.kingBonusGranted;
    const bonus=Math.max(0,royalTotal-before.kingBonusGranted);
    const stateAfter=affinitySpend?{...stateBefore,awakeningAffinitySpent:(stateBefore.awakeningAffinitySpent??0)+affinitySpend}:null;
    const changes={'system.haki.additionalSpent':before.additionalSpent+additionalSpend,...(stateAfter?{'flags.oprpg-native.hakiState':stateAfter}:{}),...(masterySpend?{'flags.oprpg-native.masteries':masterySpendState(actor,config.focus,masterySpend)}:{}),...(lionSpend?{'flags.oprpg-native.swordsman':{...swordBefore,lionSpent:(swordBefore.lionSpent??0)+lionSpend}}:{}),'system.haki.celestialObservationSpent':before.celestialObservationSpent+observationSpend,'system.haki.kingBonusGranted':Math.max(before.kingBonusGranted,royalTotal),"system.haki.unspent":haki.awakened?Math.min(20,before.unspent-config.cost+restrictedSpend+additionalSpend):before.unspent-config.cost+restrictedSpend+additionalSpend,[`system.haki.${config.focus}`]:before.focus+config.cost,"system.haki.learned":[...new Set([...before.learned,item.uuid])]};
    if(royalTotal)ambitionSourceChanges(actor,'rei','Rei · PA por nível',royalTotal,{previous:before.kingBonusGranted,changes});
    const sourcesBefore=actor.getFlag?.('oprpg-native','ambitionSources')??{};const grantedBefore=haki.additionalGranted??0;
    await actor.update(changes);
    const masteryAfter=changes['flags.oprpg-native.masteries']??masteryBefore,payment={rank:current+1,cost:config.cost,common:config.cost-restrictedSpend-additionalSpend,additional:additionalSpend,affinity:affinitySpend,celestial:observationSpend,lion:lionSpend,mastery:Object.entries(masteryAfter.ambition??{}).flatMap(([id,pool])=>{const amount=pool.spent-(masteryBefore.ambition?.[id]?.spent??0);return amount>0?[{id,amount}]:[];})};
    try{if(typeof item.update==='function')await item.update({'system.hakiTalent.rank':current+1,'flags.oprpg-native.hakiPurchases':[...(item.getFlag?.('oprpg-native','hakiPurchases')??[]),payment]});}
    catch(error){await actor.update({...(affinitySpend?{'flags.oprpg-native.hakiState':stateBefore}:{}),'flags.oprpg-native.masteries':masteryBefore,... (lionSpend?{'flags.oprpg-native.swordsman':swordBefore}:{}),'system.haki.celestialObservationSpent':before.celestialObservationSpent,'system.haki.kingBonusGranted':before.kingBonusGranted,'system.haki.unspent':before.unspent,'system.haki.additionalSpent':before.additionalSpent,'system.haki.additionalGranted':grantedBefore,'flags.oprpg-native.ambitionSources':sourcesBefore,...(!sourcesBefore.rei?{'flags.oprpg-native.ambitionSources.-=rei':null}:{}),[`system.haki.${config.focus}`]:before.focus,'system.haki.learned':before.learned});throw error;}
    if(actor.system?.progression&&actor.system?.proficiency&&Array.isArray(actor.system?.resources)&&typeof actor.toObject==='function'&&actor.items?.some?.(i=>i.flags?.['oprpg-native']?.mastery?.kind==='trait')){const {synchronizeMasteryInside}=await import('./mastery-services.mjs');await synchronizeMasteryInside(actor);}
    return {cost:config.cost,rank:current+1,source:item.system.source};
  });
}

export function synchronizeRoyalAmbition(actor){return actorCommand(actor,()=>synchronizeRoyalAmbitionInside(actor));}
export async function synchronizeRoyalAmbitionInside(actor){
  const haki=actor.system.haki;
  if(![...actor.items].some(item=>item.type==='hakiTalent'&&item.system.identifier==='rei'&&haki.learned.includes(item.uuid)))return;
  const total=Math.max(0,2*(actor.system.progression.level-9)),before=haki.kingBonusGranted??0;
  const changes=ambitionSourceChanges(actor,'rei','Rei · PA por nível',Math.max(total,before),{previous:before});if(total>before)changes['system.haki.kingBonusGranted']=total;if(Object.keys(changes).length)await actor.update(changes);
}

export function hakiRemovalQuote(item){
 if(item?.system?.identifier==='rei')throw new Error('O talento Rei é permanente e não pode ser removido.');
 const actor=item?.actor;if(item?.type!=='hakiTalent'||!actor?.isOwner||!actor.system.haki.learned.includes(item.uuid))throw new Error('Selecione um talento de Haki aprendido da própria ficha.');
 const haki=actor.system.haki,c=hakiTalentConfig(item),rank=Math.max(1,c.rank??0),payment=(item.getFlag?.('oprpg-native','hakiPurchases')??[]).findLast(row=>row.rank===rank),cost=payment?.cost??c.cost,next=rank-1;
 if(haki[c.focus]<cost)throw new Error('O investimento deste Haki precisa de revisão antes da remoção.');
 const stages=['Latente','Inexperiente','Treinado','Perito'],stage=hakiStage(haki.armament+haki.observation+haki.king-cost),blocked=[];
 for(const other of actor.items.filter(i=>i.type==='hakiTalent'&&haki.learned.includes(i.uuid))){const config=hakiTalentConfig(other),form=other.uuid===item.uuid?next:Math.max(1,config.rank??0);if(!form)continue;
  if(!next&&(config.requirements??[]).includes(item.system.identifier)){blocked.push(other.name);continue;}
  const required=form===1?config.minimumStage:stages[Math.max(stages.indexOf(config.minimumStage),form===2?2:3)];
  if(other.system.identifier!=='rei'&&stages.indexOf(stage)<stages.indexOf(required))blocked.push(other.name);
 }
 if(next<2)blocked.push(...actor.items.filter(other=>other.getFlag?.('oprpg-native','masteryHakiSource')===item.uuid).map(other=>other.name));
 if(blocked.length)throw new Error('Remova primeiro as formas ou talentos dependentes: '+[...new Set(blocked)].join(', ')+'.');
 return {rank,next,cost,payment};
}
export function unlearnHakiTalent(item){return actorCommand(item.actor,async()=>{
 const {rank,next,cost,payment}=hakiRemovalQuote(item),actor=item.actor,haki=actor.system.haki,c=hakiTalentConfig(item),before=structuredClone(actor.toObject().system.haki),masteryBefore=masteryState(actor),swordBefore=swordsmanState(actor),sourcesBefore=actor.getFlag?.('oprpg-native','ambitionSources')??{},stateBefore=actor.getFlag?.('oprpg-native','hakiState')??{},lifeBefore=actor.getFlag?.('oprpg-native','lifecycle')??{},updates={[`system.haki.${c.focus}`]:haki[c.focus]-cost,'system.haki.learned':next?haki.learned:haki.learned.filter(uuid=>uuid!==item.uuid)},refundId='haki-refund-'+item.id+'-'+rank;
 const sources=structuredClone(sourcesBefore);
 if(!next&&item.system.identifier==='rei'&&(haki.kingBonusGranted??0)>0){const row=sources.rei;if(!row||row.legacy>0)throw new Error('Os PA antigos de Rei precisam de revisão antes de remover esta característica.');if(additionalAmbition(haki)<row.granted)throw new Error('Recupere os PA concedidos por Rei antes de remover sua forma base.');updates['system.haki.additionalGranted']=(haki.additionalGranted??0)-row.granted;updates['system.haki.kingBonusGranted']=0;updates['flags.oprpg-native.ambitionSources.-=rei']=null;}
 if(payment){
  if((haki.additionalSpent??0)<payment.additional||(haki.celestialObservationSpent??0)<payment.celestial||(swordBefore.lionSpent??0)<payment.lion||(payment.affinity&&(stateBefore.awakeningAffinitySpent??0)<payment.affinity))throw new Error('As reservas originais deste gasto precisam de revisão.');
  updates['system.haki.additionalSpent']=(haki.additionalSpent??0)-payment.additional;updates['system.haki.celestialObservationSpent']=(haki.celestialObservationSpent??0)-payment.celestial;
  if(payment.lion)updates['flags.oprpg-native.swordsman']={...swordBefore,lionSpent:swordBefore.lionSpent-payment.lion};
  const mastery=structuredClone(masteryBefore);for(const row of payment.mastery){const pool=mastery.ambition?.[row.id];if(!pool||pool.spent<row.amount)throw new Error('A reserva de Maestria usada nesta compra precisa de revisão.');pool.spent-=row.amount;}if(payment.mastery.length)updates['flags.oprpg-native.masteries']=mastery;
  const common=haki.unspent+payment.common,ordinary=haki.awakened?Math.min(20,common):common;updates['system.haki.unspent']=ordinary;if(common>ordinary)ambitionSourceChanges(actor,refundId,'Reembolso · '+item.name,(sources[refundId]?.granted??0)+common-ordinary,{changes:updates,note:'Excedente devolvido fora do limite de 20 PA comuns.'});
 }else if(cost)ambitionSourceChanges(actor,refundId,'Reembolso · '+item.name,(sources[refundId]?.granted??0)+cost,{changes:updates,note:'Forma antiga sem histórico da reserva usada na compra.'});
 const ownEffects=[...(actor.effects??[])].filter(e=>e.flags?.['oprpg-native']?.haki?.itemUUID===item.uuid),effectData=ownEffects.map(e=>e.toObject()),activeKinds=ownEffects.map(e=>e.flags['oprpg-native'].haki.kind),state=structuredClone(stateBefore),life=structuredClone(lifeBefore);
 if(payment?.affinity)state.awakeningAffinitySpent=(state.awakeningAffinitySpent??0)-payment.affinity;
 updates['system.haki.active']=(haki.active??[]).filter(id=>id!==item.system.identifier&&!id.startsWith(item.system.identifier+':')&&!activeKinds.includes(id));
 for(const [id,keys]of Object.entries({'armamento-do-rei':['royalReady'],'presenca-esmagadora':['crushingDice'],vidente:['vidente'],'previsao-sobrenatural':['extraordinary','extraordinaryReady']}))if(item.system.identifier===id)for(const key of keys)delete state[key];
 if(state.commonCredit?.kind===item.system.identifier)delete state.commonCredit;if(life.concentration?.itemUUID===item.uuid)delete life.concentration;for(const key of ['extraConcentrations','pendingConcentrations'])if(life[key])life[key]=life[key].filter(row=>row.itemUUID!==item.uuid);
 updates['flags.oprpg-native.hakiState']=state;updates['flags.oprpg-native.lifecycle']=life;
 for(const [key,old,current]of [['hakiState',stateBefore,state],['lifecycle',lifeBefore,life]])for(const name of Object.keys(old))if(!Object.hasOwn(current,name))updates['flags.oprpg-native.'+key+'.-='+name]=null;
 const history=item.getFlag?.('oprpg-native','hakiPurchases')??[],newHistory=history.filter(row=>row.rank!==rank);
 await actor.update(updates);
 try{await item.update({'system.hakiTalent.rank':next,'flags.oprpg-native.hakiPurchases':newHistory});await actor.update({'system.haki.shield':Math.min(before.shield??0,hakiShieldMax(actor))});if(ownEffects.length)await actor.deleteEmbeddedDocuments('ActiveEffect',ownEffects.map(e=>e.id));}
 catch(error){await actor.update({'system.haki':before,'flags.oprpg-native.masteries':masteryBefore,'flags.oprpg-native.swordsman':swordBefore,'flags.oprpg-native.ambitionSources':sourcesBefore,...(!sourcesBefore[refundId]?{['flags.oprpg-native.ambitionSources.-='+refundId]:null}:{}),'flags.oprpg-native.hakiState':stateBefore,'flags.oprpg-native.lifecycle':lifeBefore});await item.update({'system.hakiTalent.rank':rank,'flags.oprpg-native.hakiPurchases':history});const missing=effectData.filter(e=>!actor.effects.get(e._id));if(missing.length)await actor.createEmbeddedDocuments('ActiveEffect',missing,{keepId:true});throw error;}
 if(actor.system?.progression&&actor.system?.proficiency&&Array.isArray(actor.system?.resources)&&typeof actor.toObject==='function'&&actor.items?.some?.(i=>i.flags?.['oprpg-native']?.mastery?.kind==='trait')){const {synchronizeMasteryInside}=await import('./mastery-services.mjs');await synchronizeMasteryInside(actor);}
 return {rank:next,refunded:cost};
 });}

