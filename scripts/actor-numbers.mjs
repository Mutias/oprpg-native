import {swordsmanExhaustion} from './swordsman-rules.mjs';
import {activeItemRules} from './item-rules.mjs';
import {fruitPhysicalModifier} from './fruit-rules.mjs';
import {hasLearnedTraining} from './training-catalog-rules.mjs';
import {ATTRIBUTES,attributeModifier,proficiencyBonus} from "./rules.mjs";
const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;
import {techniqueRules} from './technique-effects.mjs';
export function actorNumbers(system,type="character") {
  const exhaustion=finite(swordsmanExhaustion(system),0);
  const level=finite(system.progression?.level,1);
  const proficiency=Number.isFinite(system.proficiency?.bonus)?system.proficiency.bonus:type==="npc"?finite(system.proficiencyOverride,0):proficiencyBonus(level);
  const attributes=Object.fromEntries(Object.entries(ATTRIBUTES).map(([id,label])=>{
    const source=system.attributes?.[id]??{};
    const base=finite(source.base,10);
    const modifier=finite(source.modifier,attributeModifier(base));
    const testModifier=fruitPhysicalModifier(system.parent,id,modifier);
    const save=(id==='dexterity'?techniqueRules(system.parent).reduce((n,r)=>n+(r.dexSaveBonus??0),0):0)+(Number.isFinite(source.saveOverride)?source.saveOverride:testModifier+finite(source.saveBonus,0)+(source.saveProficient?Math.floor(proficiency*(source.saveMultiplier??1)):0))-2*exhaustion;
    return [id,{...source,base,modifier,testModifier,label,saveTotal:save,signedModifier:modifier>=0?`+${modifier}`:String(modifier)}];
  }));
  const rules=activeItemRules(system,[...(system.parent?.items??[])]);
  const initiativeBonus=rules.filter(rule=>rule.kind==='attributeBonus'&&rule.key==='dexterity').reduce((sum,rule)=>sum+rule.value,0);
  const dexAttrProficient=rules.some(rule=>rule.kind==='attributeProficiency'&&rule.key==='dexterity');
  const initiativeVersatility=!dexAttrProficient&&hasLearnedTraining(system.parent,'versatilidade-humana')?Math.floor(proficiency/2):0;
  const initiative=attributes.dexterity.modifier+initiativeBonus+initiativeVersatility-2*exhaustion;
  return {attributes,proficiency,exhaustion,initiative,initiativeBreakdown:{dexterity:attributes.dexterity.modifier,bonus:initiativeBonus,versatility:initiativeVersatility,exhaustionPenalty:2*exhaustion}};
}
