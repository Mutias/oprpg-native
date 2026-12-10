// Guerrilheiro options use the same per-item defaults as other styles.
import {equippedWeapons} from './equipment-state.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';

// Targets, confirmations, reactions and temporary roll modifiers belong to one use only.
export function persistentUseOptions(options={}){
 const result={};
 for(const key of ['attributeOverride','twoHands','throwing'])if(options[key]!==undefined)result[key]=options[key];
 const sword={};for(const key of ['weaponId','attackMode','opening','extraDice','dragon','demonic','swift','lion','lionMode','shieldDice'])if(options.swordsman?.[key]!==undefined)sword[key]=options.swordsman[key];
 if(Object.keys(sword).length)result.swordsman=sword;
 const leg={};for(const key of ['mode','strike','parryPoints','ifrit','spectre','festival'])if(options.blackleg?.[key]!==undefined)leg[key]=options.blackleg[key];
 if(Object.keys(leg).length)result.blackleg=leg;
 if(options.guerrilheiro)result.guerrilheiro={special:[...(options.guerrilheiro.special??[])],transposition:Boolean(options.guerrilheiro.transposition)};
 if(options.rokushiki)result.rokushiki={mastered:options.rokushiki.mastered!==false,assassin:Boolean(options.rokushiki.assassin),temporaryChoice:options.rokushiki.temporaryChoice??'replace'};
 if(options.cyborg)result.cyborg={certain:Boolean(options.cyborg.certain),assimilated:Boolean(options.cyborg.assimilated),wisdom:Boolean(options.cyborg.wisdom)};
 return result;
}
export function defaultUseOptions(item,options={}){
 const saved=persistentUseOptions(item.getFlag?.('oprpg-native','useDefaults')?.[options.variantId??'primary']??{});
 const properties=weaponProperties(item);
 const result={twoHands:properties.twoHands,...persistentUseOptions(saved),...options,swordsman:{...saved.swordsman,...options.swordsman},blackleg:{...saved.blackleg,...options.blackleg},guerrilheiro:{...saved.guerrilheiro,...options.guerrilheiro},cyborg:{...saved.cyborg,...options.cyborg},rokushiki:{...saved.rokushiki,...options.rokushiki}};
 if(!result.swordsman.weaponId)result.swordsman.weaponId=equippedWeapons(item.actor).find(entry=>entry.item.system.tags?.includes('weaponCategory:armas-cortantes'))?.item.id;
 return result;
}
export async function saveUseOptions(item,options,variantId=null){
 if(!item.isOwner)throw new Error('Sem permissão para configurar este item.');
 const id=variantId??'primary';if(variantId&&!item.system.variants.some(variant=>variant.id===id))throw new Error('Atividade alternativa não encontrada.');
 await item.update({[`flags.oprpg-native.useDefaults.${id}`]:foundry.data.operators.ForcedReplacement.create(persistentUseOptions(options))});
}
