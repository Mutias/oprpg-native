import {cyborgLevel} from './cyborg-rules.mjs';
import {PC_ID,pcMaximum} from './karate-rules.mjs';
import {PO_ID,poMaximum} from './guerrilheiro-rules.mjs';
export function boundedValue(value,maximum){
  if(!Number.isFinite(Number(value))||!Number.isFinite(maximum)||maximum<0)throw new Error('Valor de recurso inválido.');
  return Math.min(maximum,Math.max(0,Number(value)));
}
export function mergeResourceEdits(current,submitted){
 const rows=Array.isArray(submitted)?submitted:Object.values(submitted),edits=new Map();
 for(const row of rows){
  if(!row.id||edits.has(row.id)||!current.some(resource=>resource.id===row.id))throw new Error('A lista de recursos mudou. Reabra a ficha antes de editar.');
  edits.set(row.id,row);
 }
 return current.map(resource=>({...resource,...edits.get(resource.id)}));
}
export function limitResourceChanges(changes,system,source=system){
  for(const [key,resource]of [['vitality',system.vitality],['power',system.power]]){
    if(!resource||!Number.isFinite(resource.max))continue;
    const current=source[key]?.value??resource.value;
    const value=boundedValue(current,resource.max);
    if(value===current)continue;
    const path=`system.${key}.value`;
    if(Object.hasOwn(changes,path)||!changes.system)changes[path]=value;
    else {changes.system[key]??={};changes.system[key].value=value;}
  }
  if(system.haki&&Number.isFinite(system.haki.shieldMax)){
    const current=source.haki?.shield??system.haki.shield;
    const value=boundedValue(current,system.haki.shieldMax);
    if(value!==current){if(!changes.system)changes['system.haki.shield']=value;else{changes.system.haki??={};changes.system.haki.shield=value;}}
  }
  for(const [id,max,recovery='none']of [['cyborg:giga-defense',Math.min(80,5*cyborgLevel(system)),'shortOrLong'],[PC_ID,system.parent?pcMaximum(system.parent):null],[PO_ID,poMaximum(system)]]){
   const current=changes.system?.resources??changes['system.resources']??source.resources,original=current?.find(resource=>resource.id===id);
   if(original&&max!==null&&(original.max!==max||original.value>max||original.recovery!==recovery)){const resources=structuredClone(current),resource=resources.find(value=>value.id===id);Object.assign(resource,{max,value:boundedValue(resource.value,max),recovery});if(!changes.system)changes['system.resources']=resources;else changes.system.resources=resources;}
  }
  const resources=changes.system?.resources??changes['system.resources']??source.resources;
  if(resources?.some(resource=>resource.value!==boundedValue(resource.value,resource.max))){
    const bounded=resources.map(resource=>({...resource,value:boundedValue(resource.value,resource.max)}));
    if(!changes.system)changes['system.resources']=bounded;else changes.system.resources=bounded;
  }
  return changes;
}
export function boundPreparedResources(system,source=system){
  for(const key of ['vitality','power']){
    const resource=system[key];
    if(resource&&Number.isFinite(resource.max)){resource.max=Math.max(0,resource.max);resource.value=boundedValue(source[key]?.value??resource.value,resource.max);}
  }
  const pc=system.resources?.find(resource=>resource.id===PC_ID);if(pc&&system.parent){pc.max=pcMaximum(system.parent);pc.value=boundedValue(source.resources?.find(resource=>resource.id===PC_ID)?.value??pc.value,pc.max);pc.recovery='none';}
  const po=system.resources?.find(resource=>resource.id===PO_ID);if(po){po.max=poMaximum(system);po.value=boundedValue(source.resources?.find(resource=>resource.id===PO_ID)?.value??po.value,po.max);po.recovery='none';}
  const giga=system.resources?.find(r=>r.id==='cyborg:giga-defense');if(giga){giga.max=Math.min(80,5*cyborgLevel(system));giga.value=boundedValue(source.resources?.find(r=>r.id===giga.id)?.value??giga.value,giga.max);giga.recovery='shortOrLong';}
  for(const resource of system.resources??[])resource.value=boundedValue(resource.value,resource.max);
  if(system.haki&&Number.isFinite(system.haki.shieldMax))system.haki.shield=boundedValue(source.haki?.shield??system.haki.shield,system.haki.shieldMax);
}
