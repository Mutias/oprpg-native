import {masteryEffect,masteryParameter} from './mastery-rules.mjs';
import {classEffectRollData} from './class-effects.mjs';
import {validateDamageFormula} from './damage-formula.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
import {controlsFor} from './haki-controls-rules.mjs';
export const PHYSICAL=['bludgeoning','slashing','piercing'];
export function hakiTalent(actor,id){return [...(actor?.items??[])].find(item=>item.type==='hakiTalent'&&item.system.identifier===id&&actor.system.haki?.learned?.includes(item.uuid));}
export const hakiRank=(actor,id)=>{const item=hakiTalent(actor,id);return item?Math.max(1,item.system.hakiTalent.rank??0):0;};
export const hakiState=actor=>structuredClone(actor?.getFlag?.('oprpg-native','hakiState')??{});
export function hakiEffect(actor,kind){return [...(actor?.effects??[])].find(effect=>!effect.disabled&&!effect.isSuppressed&&effect.flags?.['oprpg-native']?.haki?.kind===kind);}
const p=(key,label,formula,dice=false)=>({key,label,formula:String(formula),dice,hint:'@forma acompanha a forma aprendida; @nivel, @prof e modificadores de atributo também estão disponíveis.'});
export const HAKI_PARAMETERS={
 'endurecimento-defensivo':[p('shield','Pontos de Escudo','20 * @forma'),p('supremeShield','Escudo com Armadura Suprema avançada',80),p('renewal','Recuperação fora de combate (segundos)',600)],
 'endurecimento-ofensivo':[p('damage1','Dano na forma base','1',true),p('damage2','Dano na forma dominada','1d4',true),p('damage3','Dano na forma avançada','1d6',true),p('armored1','Dano com Corpo Armadurado avançado · base','1d4',true),p('armored2','Dano com Corpo Armadurado avançado · dominada','1d6',true),p('armored3','Dano com Corpo Armadurado avançado · avançada','1d8',true)],
 'chama-do-armamento':[p('dice','Dados adicionais da técnica na forma avançada','@grau')],
 'emissao-ofensiva':[p('reach','Alcance corpo a corpo adicional (m)',1.5),p('natural','Resultado natural mínimo para maximizar','20 - 2 * @forma')],
 'corpo-armadurado':[p('save','Bônus em salvaguardas',2),p('duration','Duração em segundos',60)],
 'armadura-suprema':[p('damage','Retaliação Contundente','1d10',true),p('vitality','PV máximos na forma avançada',40)],
 'previsao':[p('attack','Acerto comum e de técnicas','@forma')],
 'antevisao':[p('defense','CR em concentração','@forma'),p('reactionDefense','CR na reação','@forma + 1')],
 'rei':[p('will','Vontade adicional',2)],
 'perceber-presenca':[p('range','Percepção às cegas (m)',12)],
 'escudo-de-vontade':[p('dc','CD na forma base',21),p('advancedDC','CD a partir da forma dominada',17)],
 'antecipar-movimentos':[p('range','Alcance (m)',1.5)],
 'autoridade-do-rei':[p('dc','CD de Vontade','8 + @prof + @von'),p('range','Alcance (m)',18)],
 'soberania-do-rei':[p('range1','Raio base (m)',15),p('range2','Raio dominado (m)',30),p('range3','Raio avançado (m)',60),p('duration','Duração em segundos',60)],
 'presenca-esmagadora':[p('damage','Dano Psíquico','2d6',true),p('range','Raio (m)',3)],
 'emissao-de-autoridade':[p('dc','CD de Vontade',18),p('range','Alcance total (m)',120)],
 'vontade-do-rei':[p('duration','Prazo até as consequências (segundos)',120),p('exhaustion','Níveis de exaustão após recuperação',5)],
};
export function hakiEffectData(item){
 if(item.type!=='hakiTalent')return [];
 const controls=controlsFor(item,1),parameters=structuredClone(HAKI_PARAMETERS[item.system.identifier]??[]);
 for(const control of controlsFor(item,3)){
  if(control.uses){const values=[1,2,3].map(rank=>controlsFor(item,rank).find(row=>row.key===control.key)?.uses??0);parameters.push(p('uses:'+control.key,control.label+' · usos máximos',values.every(value=>value===values[0])?values[0]:control.key==='impeto-antecipado'?'0':control.key==='superacao-majestosa'?'@forma':control.key==='vidente'?'@forma':'2 * @forma - 1'));}
  if(control.pp)parameters.push(p('cost:'+control.key,control.label+' · custo em PP',control.key==='defesa-suprema'?'2':control.pp));
 }
 // Base-only costs and uses are absent from the advanced form.
 for(const control of controls){if(control.uses&&!parameters.some(row=>row.key==='uses:'+control.key))parameters.push(p('uses:'+control.key,control.label+' · usos máximos',control.uses));if(control.pp&&!parameters.some(row=>row.key==='cost:'+control.key))parameters.push(p('cost:'+control.key,control.label+' · custo em PP',control.pp));}
 return [{_id:'OPHakiEffect0001',name:item.name+' · Haki',img:item.img??'icons/svg/aura.svg',transfer:true,system:{changes:[]},flags:{'oprpg-native':{hakiAutomation:true,classAutomation:{version:1,style:'haki',identifier:item.system.identifier,parameters,rules:[]}}}}];
}
export function hakiParameter(actor,id,key,fallback,extra={}){
 if(id==='presenca-esmagadora'&&masteryEffect(actor,'aura-abissal')&&['damage','range'].includes(key))return masteryParameter(actor,'aura-abissal',key,fallback);
 const item=hakiTalent(actor,id);if(!item)return typeof fallback==='string'?'0':0;
 if(!item.getFlag?.('oprpg-native','hakiEffectsVersion'))return fallback;
 const effects=[...(item.effects??[])].filter(effect=>!effect.disabled&&effect.transfer!==false&&!effect.isSuppressed);
 const parameter=effects.flatMap(effect=>effect.flags?.['oprpg-native']?.classAutomation?.parameters??[]).find(parameter=>parameter.key===key);
 if(!parameter)return typeof fallback==='string'?'0':0;
 const data={...classEffectRollData(actor,'haki'),forma:hakiRank(actor,id),grau:1,...extra};
 validateDamageFormula(parameter.formula,data,{deterministic:!parameter.dice});
 return parameter.dice?Roll.replaceFormulaData(parameter.formula,data):new Roll(parameter.formula,data).evaluateSync().total;
}
export function hakiEnabled(actor,id){const item=hakiTalent(actor,id);return Boolean(item&&(!item.getFlag?.('oprpg-native','hakiEffectsVersion')||[...(item.effects??[])].some(effect=>effect.flags?.['oprpg-native']?.hakiAutomation&&!effect.disabled&&effect.transfer!==false)));}
export function hakiShieldMax(actor){const rank=hakiRank(actor,'endurecimento-defensivo');return rank?rank>=3&&hakiRank(actor,'armadura-suprema')>=3?hakiParameter(actor,'endurecimento-defensivo','supremeShield',80):hakiParameter(actor,'endurecimento-defensivo','shield',20*rank):0;}
export function hakiShieldTypes(actor){return hakiRank(actor,'corpo-armadurado')>=2&&actor.system.haki?.active?.includes('corpo-armadurado')&&hakiEffect(actor,'corpo-armadurado')?Object.keys(DAMAGE_TYPES).filter(type=>type!=='true'):PHYSICAL;}
export function hakiItemRules(system){
 const actor=system.parent;if(!actor)return [];
 const result=[],push=(kind,key,value,source)=>{if(value)result.push({kind,key,value,source});};
 if(hakiEnabled(actor,'previsao'))push('attackBonus','all',hakiParameter(actor,'previsao','attack',hakiRank(actor,'previsao')),'Previsão');
 if(hakiRank(actor,'armadura-suprema')>=3)push('vitality','',hakiParameter(actor,'armadura-suprema','vitality',40),'Armadura Suprema');
 if(system.haki?.active?.includes('corpo-armadurado')&&hakiEffect(actor,'corpo-armadurado'))for(const key of Object.keys(system.attributes))push('saveBonus',key,hakiParameter(actor,'corpo-armadurado','save',2),'Corpo Armadurado');
 if(system.haki?.active?.includes('perceber-emocoes')&&hakiEnabled(actor,'perceber-emocoes')&&hakiRank(actor,'perceber-emocoes')>=2){
  push('attributeAdvantage','presence',1,'Perceber Emoções');
  for(const skill of ['deception','intimidation','performance','persuasion','provocation'])push('skillAdvantage',skill,1,'Perceber Emoções');
 }
 if(hakiEnabled(actor,'premonicao'))push('conditionImmunity','surprised',1,'Premonição');
 if(hakiEnabled(actor,'antevisao-especial')&&hakiRank(actor,'antevisao-especial')>=2)push('saveAdvantage','dexterity',1,'Antevisão Especial');
 if(system.haki?.active?.includes('rei:animais')&&hakiEnabled(actor,'rei'))push('attributeAdvantage','will',1,'Rei · Espírito Selvagem');
 return result;
}
export async function synchronizeHakiEffects(item){
 if(item.type!=='hakiTalent'||!item.isOwner||item.getFlag('oprpg-native','hakiEffectsVersion')>=3)return;
 const [data]=hakiEffectData(item),existing=[...item.effects].find(effect=>effect.flags?.['oprpg-native']?.hakiAutomation);
 if(!existing)await item.createEmbeddedDocuments('ActiveEffect',[data],{keepId:true});
 else {
  const current=existing.flags['oprpg-native'].classAutomation,parameters=structuredClone(current.parameters);
  for(const parameter of data.flags['oprpg-native'].classAutomation.parameters)if(!parameters.some(row=>row.key===parameter.key))parameters.push(parameter);
  for(const parameter of parameters)if(parameter.formula==='min(2, @forma)')parameter.formula='@forma';
  if(JSON.stringify(parameters)!==JSON.stringify(current.parameters))await existing.update({'flags.oprpg-native.classAutomation.parameters':parameters});
 }
 await item.update({'flags.oprpg-native.hakiEffectsVersion':3});
}


