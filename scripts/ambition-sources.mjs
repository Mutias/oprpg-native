import {masteryGrantsPA,masteryState,masteryTrait,masteryTraitLabel} from './mastery-rules.mjs';
import {swordsmanAura,swordsmanState} from './swordsman-rules.mjs';

export const ambitionSources=actor=>structuredClone(actor.getFlag?.('oprpg-native','ambitionSources')??{});
export function ambitionSourceChanges(actor,id,name,total,{previous=0,note='',changes={}}={}){
 if(!Number.isSafeInteger(total)||total<0||!Number.isSafeInteger(previous)||previous<0)throw new Error('Total de PA da origem inválido.');
 const sources=changes['flags.oprpg-native.ambitionSources']??ambitionSources(actor),old=sources[id],baseline=Math.max(previous,old?.granted??0),granted=Math.max(total,baseline),increment=granted-baseline;
 const row={name,granted,legacy:old?.legacy??previous,note:old?.note??String(note).trim().slice(0,1000)};
 if(JSON.stringify(row)!==JSON.stringify(old)){sources[id]=row;changes['flags.oprpg-native.ambitionSources']=sources;}
 if(increment){const value=(changes['system.haki.additionalGranted']??actor.system.haki.additionalGranted??0)+increment;if(!Number.isSafeInteger(value))throw new Error('Total de PA adicionais acima do limite numérico.');changes['system.haki.additionalGranted']=value;}
 return changes;
}
 export function ambitionSourceRows(actor){
 const haki=actor.system.haki,sources=ambitionSources(actor),state=actor.getFlag?.('oprpg-native','individualities')??{},hakiState=actor.getFlag?.('oprpg-native','hakiState')??{},mastery=masteryState(actor);
 const corpoItem=actor.items?.find?.(i=>i.system?.identifier==='corpo-espirituoso');
 const legacy=(id,name,granted)=>{if(granted>0&&!sources[id])sources[id]={name,granted,legacy:granted,note:''};};
 legacy('kuja','Iniciada em Haki',actor.system.training?.kujaGranted??0);
 legacy('observacao-inata','Haki da Observação Inato',state.observationGiftGranted?5:0);
 legacy('corpo-espirituoso',masteryTraitLabel('corpo-espirituoso',corpoItem?.name),mastery.progress?.['corpo-espirituoso']?.credited??0);
 legacy('rei','Rei · PA por nível',haki.kingBonusGranted??0);
 const rows=Object.entries(sources).filter(([,row])=>row.granted>0).map(([id,row])=>({id,...row,name:id==='corpo-espirituoso'?masteryTraitLabel('corpo-espirituoso',corpoItem?.name):row.name,restriction:'Livre',historical:row.legacy>0}));
 const recorded=Object.values(sources).reduce((sum,row)=>sum+row.granted-(row.legacy??0),0),unrecorded=Math.max(0,(haki.additionalGranted??0)-recorded);
 if(unrecorded)rows.push({id:'previous',name:'PA adicionais anteriores',granted:unrecorded,restriction:'Livre',note:'Origem não registrada na versão anterior.'});
 if(haki.awakened&&(hakiState.awakeningAffinityGranted??0)>0){const label={armament:'Armamento',observation:'Observação',king:'Rei'}[hakiState.awakeningAffinityFocus]??'Armamento';rows.push({id:'affinity',name:'Aptidão de Haki · '+label,granted:hakiState.awakeningAffinityGranted,spent:hakiState.awakeningAffinitySpent??0,restriction:'Somente '+label});}
 if(actor.system.identity?.species?.celestialObservation&&haki.awakened)rows.push({id:'celestial',name:'Herança Cultural · Celestial',granted:15,spent:haki.celestialObservationSpent??0,restriction:'Somente Observação'});
 for(const [id,pool]of Object.entries(mastery.ambition??{})){
  const item=actor.items?.find?.(i=>i.system?.identifier===id);
  const trait=masteryTrait(actor,id);
  const blockedByHaki=Boolean(item&&!masteryGrantsPA(item));
  if(blockedByHaki&&!(pool.spent>0))continue;
  rows.push({id:'mastery-'+id,name:masteryTraitLabel(id,item?.name),granted:pool.granted,spent:pool.spent,restriction:{king:'Somente Rei',armament:'Somente Armamento',observation:'Somente Observação'}[pool.focus],inactive:!trait||blockedByHaki});
 }
 if(haki.awakened&&haki.kingAllowed&&swordsmanAura(actor,'leao'))rows.push({id:'lion',name:'Aura do Rei · Leão',granted:20,spent:swordsmanState(actor).lionSpent??0,restriction:'Somente Rei'});
 return rows;
}
