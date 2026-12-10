import {ATTRIBUTES} from './rules.mjs';

// Receipts retain provenance; permanent increases live in the editable score once.
export function integrateAttributeAdvancements(source,changes={},royalBonus=0) {
 const current=source.progression?.receipts??[];
 let next=changes['system.progression.receipts']??changes.system?.progression?.receipts??current;
 const royalId='haki-rei-permanent-attribute',existing=current.find(row=>row.id===royalId);
 let changed=false;
 if(!next.some(row=>row.id===royalId)&&(existing||royalBonus)){
  next=[...next,existing??{id:royalId,kind:'haki',name:'Rei · Vontade permanente',benefits:[{kind:'attribute',key:'will',amount:royalBonus}],pending:[],items:[]}];changed=true;
 }
 const history=structuredClone(next),updates={};
 for(const id of Object.keys(ATTRIBUTES)){
  const total=(rows,appliedOnly)=>rows.flatMap(row=>row.benefits??[]).filter(b=>b.kind==='attribute'&&b.key===id&&(!appliedOnly||b.integrated)).reduce((sum,b)=>sum+b.amount,0);
  const delta=total(next,false)-total(current,true);
  if(delta){
   const path=`system.attributes.${id}.base`,explicit=changes[path]??changes.system?.attributes?.[id]?.base;
   updates[path]=explicit??source.attributes[id].base+delta;
  }
 }
 for(const row of history)for(const b of row.benefits??[])if(b.kind==='attribute'&&!b.integrated){b.integrated=true;changed=true;}
 if(changed)updates['system.progression.receipts']=history;
 return updates;
}
