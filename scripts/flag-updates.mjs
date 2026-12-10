const scope='oprpg-native';
// Complete snapshots: Foundry 14 otherwise keeps stale fields from the previous activity.
export function replaceManagedFlags(changes){
  const Replacement=foundry.data.operators.ForcedReplacement;
  for(const key of ['lastActivity','lastUnarmedActivity','lifecycle','karate','swordsman','blackleg','guerrilheiro','cyborg','individualities','professions','hakiState']){
    const path=`flags.${scope}.${key}`,nested=changes.flags?.[scope];
    if(changes[path]&&typeof changes[path]==='object')changes[path]=Replacement.create(changes[path]);
    else if(nested?.[key]&&typeof nested[key]==='object')nested[key]=Replacement.create(nested[key]);
  }
}
