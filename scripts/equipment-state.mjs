/** Older characters stored wielded quantities on the actor. Explicit item edits take precedence. */
export function equippedCount(item){
 if(!item?.system.equipment)return 0;
 if(item.type!=='weapon')return item.system.equipment.equipped?1:0;
 const stored=item.flags?.['oprpg-native']?.wieldedCount;
 const legacy=item.actor?.getFlag?.('oprpg-native','swordsman')?.weapons?.find(entry=>entry.id===item.id)?.count;
 const count=stored??legacy??(item.system.equipment.equipped?1:0);
 return Number.isInteger(count)?Math.min(Math.max(0,count),item.system.equipment.quantity):0;
}
export const equippedWeapons=actor=>[...(actor?.items??[])].filter(item=>item.type==='weapon').flatMap(item=>{const count=equippedCount(item);return count>0?[{item,count}]:[];});

export function equipmentUpdate(item,changes){
 if(item.type!=='weapon')return;
 const equipment=changes.system?.equipment,countChange=changes.flags?.['oprpg-native']?.wieldedCount;
 const Deletion=globalThis.foundry?.data?.operators?.ForcedDeletion;
 if(Deletion&&countChange instanceof Deletion)return;
 if(!equipment&&countChange===undefined)return;
 if(equipment?.equipped===undefined&&equipment?.quantity===undefined&&countChange===undefined)return;
 const quantity=equipment?.quantity??item.system.equipment.quantity;
 let count=countChange??equippedCount(item);
 if(countChange!==undefined&&(!Number.isInteger(countChange)||countChange<0||countChange>quantity))throw new Error('A quantidade empunhada deve ser inteira, entre zero e a quantidade no inventário.');
 if(equipment?.equipped===false)count=0;
 else if(equipment?.equipped===true&&count===0)count=1;
 count=Math.min(count,quantity);
 changes.system??={};changes.system.equipment={...equipment,equipped:count>0};
 changes.flags??={};changes.flags['oprpg-native']={...changes.flags['oprpg-native'],wieldedCount:count};
}
