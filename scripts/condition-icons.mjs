const aliases={weakened:'exhaustion',burned:'burning',sleepy:'sleeping',suffocated:'suffocation',deaf:'deafened'};
export const conditionIcon=id=>'systems/oprpg-native/ui/conditions/'+(aliases[id]??id)+'.svg';
export async function refreshConditionIcons(actors){
 let changed=0;
 for(const actor of actors){
  const updates=[...actor.effects].filter(effect=>effect.img==='icons/svg/hazard.svg'&&effect.statuses.size===1&&CONFIG.statusEffects.some(status=>effect.statuses.has(status.id))).map(effect=>({_id:effect.id,img:conditionIcon([...effect.statuses][0])}));
  if(updates.length){await actor.updateEmbeddedDocuments('ActiveEffect',updates);changed+=updates.length;}
 }
 return changed;
}
