import {expandedMasteryActivity,masteryReactionSuppressed} from './mastery-expanded-rules.mjs';
import {MASTERIES,MASTERY_CATALOG} from './mastery-catalog.mjs';
import {classEffectRollData} from './class-effects.mjs';
import {validateDamageFormula} from './damage-formula.mjs';
import {timerExpired} from './lifecycle.mjs';

export const masteryMetadata=item=>item?.flags?.['oprpg-native']?.mastery;
export const masteryState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','masteries')??{});
export const masteryGrantsPA=item=>Boolean(item&&!(item.getFlag?.('oprpg-native','masteryNoPA')??item.flags?.['oprpg-native']?.masteryNoPA)&&!(item.getFlag?.('oprpg-native','masteryHakiSource')??item.flags?.['oprpg-native']?.masteryHakiSource));
export const masteryOfTrait=id=>MASTERIES.find(m=>m.traits.includes(id))??null;
export function masteryTraitLabel(id,itemName=null){const mastery=masteryOfTrait(id),traitName=itemName||MASTERY_CATALOG.find(entry=>entry.system.identifier===id)?.name||id;return mastery?`${mastery.name} · ${traitName}`:traitName;}
export const hasAkumaNoMi=actor=>Boolean((actor?.system?.fruit?.category&&actor.system.fruit.category!=='none')||actor?.system?.fruit?.consumed?.length);
export function hasPremeditatedHakiActive(actor){const keys=new Set(['perceber-presenca','antevisao','antevisao:concentracao','antevisao:reacao']);if((actor?.system?.haki?.active??[]).some(id=>keys.has(id)))return true;return [...(actor?.effects??[])].some(effect=>!effect.disabled&&!effect.isSuppressed&&keys.has(effect.flags?.['oprpg-native']?.haki?.kind));}
const enabled=effect=>!effect.disabled&&!effect.isSuppressed;
export function masteryTrait(actor,id){
 for(const item of actor?.items??[]){
  if(masteryMetadata(item)?.kind!=='trait'||item.system.identifier!==id)continue;
  for(const effect of item.effects??[]){
   if(enabled(effect)&&effect.transfer!==false&&effect.flags?.['oprpg-native']?.classAutomation)return item;
  }
 }
}
export function masteryParameter(actor,id,key,fallback=0){
 const item=masteryTrait(actor,id);if(!item)return typeof fallback==='string'?'0':0;
 const parameter=[...item.effects].filter(effect=>enabled(effect)&&effect.transfer!==false).flatMap(effect=>effect.flags?.['oprpg-native']?.classAutomation?.parameters??[]).find(parameter=>parameter.key===key);
 if(!parameter)return fallback;
 const data=classEffectRollData(actor,'mastery');validateDamageFormula(parameter.formula,data,{deterministic:!parameter.dice});
 return parameter.dice?Roll.replaceFormulaData(parameter.formula,data):new Roll(parameter.formula,data).evaluateSync().total;
}
export function masteryEffect(actor,kind){
 for(const effect of actor?.effects??[]){
  const meta=effect.flags?.['oprpg-native']?.mastery;
  if(!meta||meta.kind!==kind||!enabled(effect))continue;
  if(meta.until!==undefined&&!(meta.until>(globalThis.game?.time?.worldTime??0)))continue;
  if(meta.boundary&&timerExpired(meta.boundary,globalThis.game?.combat))continue;
  if(meta.sourceUUID===actor.uuid){
   const source=[...(actor.items??[])].find(item=>item.uuid===meta.sourceItem);
   if(masteryMetadata(source)?.expanded&&!masteryTrait(actor,source.system.identifier))continue;
  }
  return effect;
 }
}
export function masterySlots(actor){return Math.min(3,(actor.system.progression?.styles??[]).reduce((sum,style)=>sum+[9,13,17].filter(level=>style.levels>=level).length,0));}
export function masteryHakiSources(actor,mastery){
 const allowed={'destruicao-interna':['armamento-maximo','imaculado'],'previsao-especial':['profeta','imaculado'],'presenca-esmagadora':['ambicao-suprema','imaculado']};
 return actor.items.filter(item=>item.type==='hakiTalent'&&actor.system.haki.learned.includes(item.uuid)&&item.system.hakiTalent.rank>=2&&allowed[item.system.identifier]&&(!mastery||allowed[item.system.identifier].includes(mastery))&&!actor.items.some(trait=>trait.getFlag('oprpg-native','masteryHakiSource')===item.uuid));
}
export function masteryPurchaseOptions(actor,id){
 const eligibility=masteryEligibility(actor,id),parent=actor.items.find(item=>masteryMetadata(item)?.kind==='mastery');
 const used=actor.items.filter(item=>masteryMetadata(item)?.kind==='trait'&&!item.getFlag('oprpg-native','masteryNoPA')).length,slots=masterySlots(actor);
 const reason=!eligibility.valid?eligibility.reason:parent&&masteryMetadata(parent).mastery!==id?'As compras por nível pertencem à Maestria '+parent.name+'.':used>=slots?'Sem compras por nível disponíveis: liberadas nos níveis de estilo 9, 13 e 17.':'';
 const sources=[...(!reason?[{id:null,name:'Nível de estilo · '+(slots-used)+' disponível(is)'}]:[]),...masteryHakiSources(actor,id).map(item=>({id:item.uuid,name:item.name+' · forma dominada · sem PA adicionais'}))];
 return {sources,reason,used,slots};
}
export function masteryEligibility(actor,id){
 const mastery=MASTERIES.find(m=>m.id===id);if(!mastery)return {valid:false,reason:'Maestria desconhecida.'};
 if(!mastery.attributes.some(key=>(actor.system.attributes?.[key]?.base??0)>=mastery.minimum))return {valid:false,reason:'Atributo mínimo não atendido: '+mastery.minimum+'.'};
 const species=actor.system.identity?.species??{},lineage=[species.identifier,...species.ancestries??[]];
 const speciesLabels={lunarianos:'Lunariano',minks:'Mink'},trainingLabels={ceifador:'Ceifador','leao-da-lua':'Leão da Lua'},equipmentLabels={kabuto:'Kabuto'};
 if(mastery.species&&!lineage.some(id=>id===mastery.species||id?.startsWith(mastery.species+'-')))return {valid:false,reason:'Exige a espécie '+(speciesLabels[mastery.species]??mastery.species)+' ou um mestiço dela.'};
 if(mastery.training&&!actor.items.some(i=>i.type==='training'&&i.system.identifier===mastery.training&&i.system.training.state==='learned'))return {valid:false,reason:'Aprenda primeiro o treinamento '+(trainingLabels[mastery.training]??mastery.training)+'.'};
 if(mastery.equipment&&!actor.items.some(i=>i.type==='weapon'&&(i.system.identifier+' '+i.name).toLowerCase().includes(mastery.equipment)))return {valid:false,reason:'Adicione o equipamento '+(equipmentLabels[mastery.equipment]??mastery.equipment)+' ao inventário.'};
 if(mastery.affinity&&actor.system.haki?.affinity!==mastery.affinity)return {valid:false,reason:'A Maestria exige a aptidão de Haki indicada.'};
 return {valid:true,slots:masterySlots(actor)};
}
export function masteryPowerBonus(actor){return ['corpo-espirituoso','energia-impetuosa','estrategias-do-imaculado'].reduce((sum,id)=>sum+masteryParameter(actor,id,'traitPower',5),0)+masteryParameter(actor,'estrategias-do-imaculado','power',0);}
export function masteryDiscount(actor){return !hasAkumaNoMi(actor)?Math.max(0,masteryParameter(actor,'energia-impetuosa','discount')):0;}
export function masteryRestrictedAvailable(actor,focus){return Object.entries(masteryState(actor).ambition??{}).filter(([id,pool])=>pool.focus===focus&&masteryGrantsPA(masteryTrait(actor,id))).reduce((sum,[,pool])=>sum+Math.max(0,pool.granted-pool.spent),0);}
export function masterySpendState(actor,focus,amount){
 if(!Number.isInteger(amount)||amount<0)throw new Error('Gasto de PA inválido.');
 const state=masteryState(actor);let remaining=amount;
 for(const [id,pool] of Object.entries(state.ambition??{})){if(pool.focus!==focus||!masteryGrantsPA(masteryTrait(actor,id)))continue;const used=Math.min(remaining,Math.max(0,pool.granted-pool.spent));pool.spent+=used;remaining-=used;}
 if(remaining)throw new Error('PA exclusivos de Maestria insuficientes.');return state;
}
export const fruitActivity=item=>item?.type==='fruit'||item?.system?.activity?.costFamily==='fruit'||item?.system?.tags?.includes('fruit-technique');
export function assertMasteryActivity(item,activity,resolution=null){
 const actor=item.actor;
 const raging=Boolean(masteryEffect(actor,'furia')&&!actor.statuses?.has('weakened')&&!actor.statuses?.has('unconscious'));
 if(activity.activation==='reaction'&&!raging&&masteryReactionSuppressed(actor))throw new Error('Olhar Perfurante impede reações neste alcance.');
 if(!raging&&((masteryEffect(actor,'harite-lock')&&activity.activation==='powerful')||(masteryEffect(actor,'dragon-grip')&&['reaction','bonus'].includes(activity.activation))))throw new Error('Esta atividade está impedida por um efeito de Maestria.');
 if(masteryEffect(actor,'seja-como-a-agua')&&['attack','save'].includes(resolution?.kind??item.system?.resolution?.kind))throw new Error('Encerre Seja como a Água antes de atacar ou causar dano.');
 if(masteryEffect(actor,'corpo-forjado-labareda')&&(activity.activation==='powerful'||item.system?.identifier==='heat'))throw new Error('Labareda impede ações poderosas e Heat.');
 if(masteryEffect(actor,'fruit-lock')&&fruitActivity(item))throw new Error('Liberação Magnífica está suprimindo os poderes de Akuma no Mi.');
 if(!raging&&masteryEffect(actor,'noryoku-lock')&&(activity.activation==='powerful'||activity.powerCost>0))throw new Error('Noryoku Hunter impede ações poderosas e atividades que consomem PP até o fim do próximo turno.');
}
export function masteryActivity(item,activity,resolution){
 const actor=item.actor,id=item.system.identifier;
 if(item.type==='weapon'&&masteryEffect(actor,'premeditated-attack')){activity={...activity,activation:'other'};resolution={...resolution,ignoreBudget:true};}
 if(masteryMetadata(item)?.action==='damage'){
  activity={...activity,damageFormula:masteryParameter(actor,id,'damage',activity.damageFormula)};
  if(id==='emissao-deifica'){const km=masteryParameter(actor,id,'range');activity.range=km>0?km+' km':'120 m';}
 }
 if(item.type==='technique'&&activity.damageFormula&&masteryEffect(actor,'galactic-ready')&&/instant/i.test(activity.duration)&&!/^\s*(toque|pessoal)\s*$/i.test(activity.range)){
  const single=/^(uma?|1)\s+(criatura|alvo)/i.test(activity.targetLabel??''),cone=masteryParameter(actor,'alcance-galatico','cone',60);
  activity={...activity,range:'Cone de '+cone+' m',area:{shape:'cone',distance:cone,width:0},...(single?{damageFormula:activity.damageFormula.replace(/d\d+/gi,'d'+masteryParameter(actor,'alcance-galatico','singleDie',8))}:{}),targetLabel:'Criaturas no cone'};
  resolution={...resolution,kind:'save',saveAttribute:'dexterity',onSave:'half',saveDisadvantage:true,masteryNoEvasion:true,blacklegInstantDeath:false,masteryGalactic:true,masteryOriginalTargets:item.system.activity.targetLabel};
 }
 const reinforced=item.type==='technique'&&!resolution.masteryGalactic&&activity.damageFormula&&masteryEffect(actor,'galactic-damage-ready');
 if(reinforced){
  const faces=Roll.replaceFormulaData(activity.damageFormula,actor.getRollData()).match(/d(\d+)/i)?.[1];
  if(faces){const points=reinforced.flags['oprpg-native'].mastery.points,count=points*masteryParameter(actor,'alcance-galatico','damagePerPoint',1);if(!Number.isInteger(count)||count<1)throw new Error('A quantidade adicional de dados deve ser inteira e positiva.');activity={...activity,damageFormula:activity.damageFormula+' + '+count+'d'+faces};resolution={...resolution,masteryGalacticDamagePoints:points};}
 }
 return expandedMasteryActivity(item,activity,resolution);
}
