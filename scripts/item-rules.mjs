import {expandedMasteryRules} from './mastery-expanded-rules.mjs';
import {hakiItemRules} from './haki-rules.mjs';
import {rokushikiItemRules} from './rokushiki-rules.mjs';
import {cyborgItemRules,cyborgModification} from './cyborg-rules.mjs';
import {guerrilheiroItemRules} from './guerrilheiro-rules.mjs';
import {fruitContext} from './fruit.mjs';
import {equippedCount} from './equipment-state.mjs';
import {classEffectRules} from './class-effects.mjs';
import {fruitRules} from './fruit-rules.mjs';
import {trainingItemRules} from './training-catalog-rules.mjs';
import {atiradorItemRules} from './atirador-rules.mjs';
import {aventureiroItemRules} from './aventureiro-rules.mjs';
import {brutamontesItemRules} from './brutamontes-rules.mjs';
import {espadachimItemRules} from './espadachim-rules.mjs';
import {lutadorItemRules} from './lutador-rules.mjs';
import {ninjaItemRules} from './ninja-rules.mjs';
import {okamaItemRules} from './okama-rules.mjs';
import {samuraiItemRules} from './samurai-rules.mjs';
import {npcHakiItemRules} from './npc-haki.mjs';
export const RULE_KINDS=Object.freeze({incomingCommonDisadvantage:'Desvantagem no primeiro ataque comum recebido (1: sim; 0: não)',defenseAttributeReplacement:'Substituir atributo da CR por Força (1: sim; 0: não)',conditionImmunity:'Imunidade a condição',attributeAdvantage:'Vantagem em atributo',attributeDisadvantage:'Desvantagem em atributo',saveDisadvantage:'Desvantagem em salvaguarda',skillFailure:'Falha automática em perícia',saveBonus:'Bônus em salvaguarda',attributeBonus:'Bônus em teste de atributo',shortRestMinutes:'Duração do descanso curto (minutos)',defense:'Bônus de CR',movement:'Deslocamento mínimo',movementBonus:'Deslocamento adicional',movementMultiplier:'Multiplicador de deslocamento',ignoreDifficultTerrain:'Ignorar terreno difícil',vitality:'PV máximos adicionais',skill:'Bônus em perícia',skillProficiency:'Conceder proficiência em perícia',skillMultiplier:'Multiplicador de proficiência em perícia',saveProficiency:'Conceder proficiência em salvaguarda',attackBonus:'Bônus de ataque',saveMultiplier:'Multiplicador de proficiência em salvaguarda',attributeProficiency:'Proficiência em teste de atributo',attributeMultiplier:'Multiplicador de proficiência em teste de atributo',weaponProficiency:'Proficiência em arma',powerReduction:'Redução de custo em PP',powerMultiplier:'Multiplicador do custo em PP',bonusAction:'Permitir ação comum como bônus',attacks:'Ataques por ação (maior valor)',skillAdvantage:'Vantagem em perícia',saveAdvantage:'Vantagem em salvaguarda',resistance:'Resistência a tipo de dano'});
export function activeItemRules(system,items=[]) {
 const learned=items.filter(item=>(item.type!=='training'||item.system.training?.state==='learned')&&(item.type!=='hakiTalent'||system.haki?.learned?.includes(item.uuid)));
 const result=[];
 for(const item of learned)for(const rule of classEffectRules(item)) {
  if(rule.kind==='defense'&&item.system.tags?.includes('basic-ability')&&cyborgModification(system.parent,'pele-de-aco'))continue;
  if(!Object.hasOwn(RULE_KINDS,rule.kind)||!Number.isFinite(rule.amount))continue;
  if(item.type==='species'&&system.identity?.species?.replacedBenefit&&rule.id?.startsWith(`racial:${system.identity.species.replacedBenefit}:`))continue;
  const condition=rule.condition??{};
  if(condition.minimumLevel&&(system.progression?.level??1)<condition.minimumLevel)continue;
  if(condition.context&&!fruitContext(system,condition.context))continue;
  if(condition.training&&!learned.some(entry=>entry.type==='training'&&entry.system.identifier===condition.training))continue;
  if(condition.aboveHalfHP&&system.vitality.value<=system.vitality.max/2)continue;
  if(condition.equipped&&!equippedCount(item))continue;
  const styleKey=item.system.tags?.find(tag=>tag.startsWith('style:'))?.slice(6);
  const factor=rule.scale==='character'?(system.progression?.level??1):rule.scale==='style'?(system.progression?.styles??[]).find(style=>style.identifier===styleKey)?.levels??0:rule.scale==='proficiency'?(system.proficiency?.bonus??2):1;
  result.push({...rule,value:rule.amount*factor,source:item.name});
 }
 const effects=[...(system.parent?.effects??[])].filter(effect=>!effect.disabled&&!effect.isSuppressed).flatMap(effect=>(effect.flags?.['oprpg-native']?.classAutomation?.rules??[]).filter(rule=>Number.isFinite(rule.amount)).map(rule=>({...rule,value:rule.amount,source:effect.name})));
 return [...result,...effects,...expandedMasteryRules(system),...hakiItemRules(system),...rokushikiItemRules(system),...guerrilheiroItemRules(system),...cyborgItemRules(system),...atiradorItemRules(system),...aventureiroItemRules(system),...brutamontesItemRules(system),...espadachimItemRules(system),...lutadorItemRules(system),...ninjaItemRules(system),...okamaItemRules(system),...samuraiItemRules(system),...npcHakiItemRules(system),...fruitRules(system),...trainingItemRules(system)];
}
export function itemRuleAdvantage(system,items,kind,key) {return activeItemRules(system,items).some(rule=>rule.kind===kind&&rule.key===key);}
