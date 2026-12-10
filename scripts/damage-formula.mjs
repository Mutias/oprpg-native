import {DAMAGE_TYPES} from './engine.mjs';

export const ROLL_ALIASES=Object.freeze({for:'strength',des:'dexterity',con:'constitution',sab:'wisdom',von:'will',pre:'presence'});
export function rollAliases(attributes,level,proficiency){
  return {...Object.fromEntries(Object.entries(ROLL_ALIASES).map(([key,id])=>[key,attributes[id]?.modifier??0])),nivel:level,prof:proficiency};
}
export function validateDamageFormula(formula,data,{deterministic=false}={}){
  formula=String(formula??'').trim();
  if(!formula||!Roll.validate(formula))throw new Error('Fórmula inválida. Confira os dados e os sinais; exemplo: 2d6 + 3.');
  for(const [,key] of formula.matchAll(/@([a-zA-Z_][a-zA-Z0-9_.]*)/g)){
    const value=key.split('.').reduce((value,part)=>value?.[part],data);
    if(typeof value!=='number'||!Number.isFinite(value))throw new Error(`Referência @${key} desconhecida ou sem valor neste personagem.`);
  }
  if(deterministic&&!new Roll(formula,data).isDeterministic)throw new Error('Bônus permanentes não rolam dados. Use um valor fixo ou uma fórmula como @nivel + 2.');
  return formula;
}
export function simpleDamageParts(formula){
  const match=String(formula??'').trim().match(/^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/i);
  return match?{count:Number(match[1]),faces:Number(match[2]),bonus:Number(match[4]??0)*(match[3]==='-'?-1:1)}:null;
}
export function buildDamageFormula({count,faces,bonus}){
  if(!Number.isInteger(count)||count<1||!Number.isInteger(faces)||faces<2||!Number.isInteger(bonus))throw new Error('Use quantidade e bônus inteiros, e um dado com pelo menos duas faces.');
  return `${count}d${faces}${bonus?` ${bonus<0?'-':'+'} ${Math.abs(bonus)}`:''}`;
}
export function validateDamageComponent(component,data){
  if(!Object.hasOwn(DAMAGE_TYPES,component.type))throw new Error('Selecione um tipo de dano válido.');
  return {formula:validateDamageFormula(component.formula,data),type:component.type};
}
export function configuredDamageComponents(item,activityId='primary'){
  return item.getFlag?.('oprpg-native','damageComponents')?.[activityId]??[];
}
export function effectAttackBonusEntries(actor,item){
 return [...(actor?.allApplicableEffects?.()??[])].filter(effect=>effect.active).flatMap(effect=>{
  const bonus=effect.getFlag?.('oprpg-native','attackBonus');
  if(!bonus?.formula||bonus.scope!=='all'&&bonus.scope!==item?.type)return [];
  validateDamageFormula(bonus.formula,actor.getRollData(),{deterministic:true});
  const value=new Roll(bonus.formula,actor.getRollData()).evaluateSync().total;
  return value?[{label:effect.name||'Efeito ativo',value}]:[];
 });
}
export function effectAttackBonus(actor,item){
 return effectAttackBonusEntries(actor,item).reduce((sum,entry)=>sum+entry.value,0);
}
export function effectDamageComponents(actor,item){
  return [...(actor.allApplicableEffects?.()??[])].filter(effect=>effect.active).flatMap(effect=>{
    const extra=effect.getFlag('oprpg-native','extraDamage');
    if(!extra?.formula||extra.scope!=='all'&&extra.scope!==item.type)return [];
    return [{...validateDamageComponent(extra,actor.getRollData()),label:effect.name}];
  });
}
