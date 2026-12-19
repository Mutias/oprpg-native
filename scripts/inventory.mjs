import {actorCommand} from './services.mjs';
import {activeItemRules} from './item-rules.mjs';
const WEAPON_AMMUNITION=Object.freeze({escopeta:['municao-esferica'],metralhadora:['municao-perfurante'],'canhao-bazuca':['bola-de-chumbo','bola-explosiva'],pistola:['municao-esferica','municao-perfurante','municao-de-kairoseki'],mosquete:['municao-esferica','municao-perfurante','municao-de-kairoseki'],'arco-estilingue':['flecha','municao-esferica'],zarabatana:['dardo'],dinamite:['dinamite']});
export function resolveAmmunitionItem(actor,activity,weapon=null) {
 const explicit=activity?.ammunitionItem?actor?.items?.get(activity.ammunitionItem):null;
 if(explicit)return explicit;
 if(!actor?.items||weapon?.type!=='weapon')return null;
 const allowed=WEAPON_AMMUNITION[weapon.system?.identifier];if(!allowed)return null;
 if(weapon.system.identifier==='dinamite'&&weapon.actor===actor)return weapon;
 const matches=[...actor.items].filter(item=>['equipment','weapon'].includes(item.type)&&allowed.includes(item.system?.identifier));
 const funded=matches.filter(item=>(item.system.equipment?.quantity??0)>=(activity?.ammunitionCost||1));
 const pool=funded.length?funded:matches;
 return new Set(pool.map(item=>item.system.identifier)).size===1?pool[0]:null;
}
export function ammunitionPlan(actor,activity,weapon=null) {
 const amount=activity.ammunitionCost??0;if(!amount)return null;
 if(!Number.isInteger(amount)||amount<0)throw new Error('Quantidade de munição inválida.');
 const item=resolveAmmunitionItem(actor,activity,weapon);
 if(!item||!['equipment','weapon'].includes(item.type))throw new Error('Selecione a munição na configuração da atividade.');
 const quantity=item.system.equipment.quantity;if(quantity<amount)throw new Error('Munição insuficiente.');
 return {item,before:quantity,after:quantity-amount};
}
export function weaponProficient(actor,item) {
 if(!actor)return false;
 const groups=[...(actor.system.progression?.styles??[]).flatMap(style=>style.equipmentProficiencies??[]),...(actor.system.referenceTraits?.weapons??[]),...activeItemRules(actor.system,[...(actor.items??[])]).filter(rule=>rule.kind==='weaponProficiency').map(rule=>rule.key)];
 const normalize=text=>String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-');
 const categories=(item.system.tags??[]).filter(tag=>tag.startsWith('weaponCategory:')).map(tag=>tag.slice(15));
 if(categories.includes('unarmed')||categories.includes('corporal')||['ataque-desarmado','desarmado','chute-black-leg','cyborg-corporal','guerrilheiro-corporal','rokushiki-corporal'].includes(item.system?.identifier))return true;
 const names=item.name.split('/').map(normalize);
 return groups.some(group=>categories.some(category=>normalize(group).includes(category))||names.some(name=>normalize(group).includes(name)));
}
export function consumeEquipment(actor,item,amount=1) {
 return actorCommand(actor,async()=>{
  if(item.actor!==actor||!item.system.equipment?.consumable)throw new Error('Este item não é um consumível deste personagem.');
  if(!Number.isInteger(amount)||amount<1||amount>item.system.equipment.quantity)throw new Error('Quantidade de consumo inválida ou estoque insuficiente.');
  await item.update({'system.equipment.quantity':item.system.equipment.quantity-amount});
  return amount;
 });
}
