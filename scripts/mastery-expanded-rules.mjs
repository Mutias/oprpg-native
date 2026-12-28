import {masteryTrait,masteryParameter,masteryEffect,masteryState,fruitActivity} from './mastery-rules.mjs';
import {equippedWeapons} from './equipment-state.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
import {CONDITIONS} from './conditions.mjs';
import {blacklegPrimary} from './blackleg-rules.mjs';
import {swordsmanPrimary} from './swordsman-rules.mjs';
import {guerrilheiroPrimary} from './guerrilheiro-rules.mjs';
import {cyborgPrimary} from './cyborg-rules.mjs';
import {rokushikiPrimary} from './rokushiki-rules.mjs';
import {STYLE_PRIMARY_ATTRIBUTES} from './rules.mjs';

const normalized=text=>String(text??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function parseChallengeNumber(value){
 const raw=String(value??'').trim();
 if(!raw)return 0;
 const frac=raw.match(/^(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)$/);
 if(frac){const a=Number(frac[1].replace(',','.')),b=Number(frac[2].replace(',','.'));return b>0&&Number.isFinite(a/b)?a/b:0;}
 const num=Number(raw.replace(',','.'));
 return Number.isFinite(num)&&num>=0?num:0;
}
export const masteryWeapon=(item,kind)=>item?.type==='weapon'&&normalized(item.system.identifier+' '+item.name).includes(kind);
export const masteryBow=(item,activity)=>masteryWeapon(item,'arco')||(item?.type==='technique'&&/\barco\b/i.test(normalized((activity?.requirements??'')+' '+(item.name??'')+' '+(item.system?.tags??[]).join(' '))));
export const masteryMelee=(item,activity)=>item?.type==='weapon'?!item.system.weapon?.properties?.some(p=>normalized(p).includes('distancia')&&!normalized(p).includes('arremesso')):Boolean(activity?.unarmed||/toque|corpo a corpo/i.test(activity?.range??''));
export const masteryPrepared=(actor,id)=>masteryEffect(actor,'prepared:'+id);
export const masteryCommonSource=item=>item.flags?.['oprpg-native']?.masteryCommon?{actor:item.actor,type:'weapon',system:item.system,uuid:item.uuid,id:item.id,getFlag:item.getFlag?.bind(item)}:item;
export function masteryStyleAttributes(actor){
 const primary={'black-leg':blacklegPrimary,'espadachim-careca':swordsmanPrimary,guerrilheiro:guerrilheiroPrimary,ciborgue:cyborgPrimary,rokushiki:rokushikiPrimary};
 return [...new Set((actor.system.progression?.styles??[]).map(style=>primary[style.identifier]?.(actor.system)??globalThis.__oprpgCatalog?.find(item=>item.type==='style'&&item.system.identifier===style.identifier)?.system.primaryAttribute??STYLE_PRIMARY_ATTRIBUTES[style.identifier]).filter(Boolean))];
}
export function masteryStatuses(actor,statuses=actor?.statuses){
 const result=new Set(statuses??[]);
 if(masteryEffect(actor,'furia'))for(const id of Object.keys(CONDITIONS))if(!['weakened','unconscious','invisible','empowered'].includes(id)&&!(id==='incapacitated'&&(result.has('weakened')||result.has('unconscious'))))result.delete(id);
 if(masteryTrait(actor,'danca-dos-8-impactos')){result.delete('stunned');result.delete('shaken');}
 if(masteryEffect(actor,'percepcao-verdadeira'))result.delete('blinded');
 if(masteryEffect(actor,'percepcao-verdadeira'))result.delete('surprised');
 return result;
}
export function masteryReactionSuppressed(actor){
 if(!globalThis.canvas?.ready)return false;
 return (actor.getActiveTokens?.()??[]).some(target=>canvas.tokens.placeables.some(token=>{const source=token.actor;return source&&source!==actor&&token.document.disposition*target.document.disposition<0&&masteryTrait(source,'olhar-perfurante')&&source.system.vitality.value>source.system.vitality.max/2&&source.system.exhaustion===0&&canvas.grid.measurePath([token.center,target.center]).distance<=masteryParameter(source,'olhar-perfurante','range',6);}));
}
const parameter=(actor,id,key,fallback)=>id==='estado-infernal'&&!masteryTrait(actor,id)&&masteryEffect(actor,id)?.flags?.['oprpg-native']?.mastery?.granted?masteryParameter(actor,'de-volta-do-inferno',key,fallback):masteryParameter(actor,id,key,fallback);
export function expandedMasteryRules(system){
 const actor=system.parent;if(!actor)return [];
 const rules=[],add=(id,kind,key,value)=>{if(value)rules.push({kind,key,value,source:actor.items.find(i=>i.system.identifier===id)?.name??id});};
 if(masteryTrait(actor,'lanca-e-escudo'))add('lanca-e-escudo','vitality','',parameter(actor,'lanca-e-escudo','vitality',10)*(system.proficiency?.bonus??2));
 if(masteryTrait(actor,'ceifeiro-macabro')&&equippedWeapons(actor).some(e=>masteryWeapon(e.item,'foice')))add('ceifeiro-macabro','defense','',parameter(actor,'ceifeiro-macabro','defense',2));
 if(masteryTrait(actor,'wire-fu')&&system.vitality.value>system.vitality.max/2){add('wire-fu','movement','distance',parameter(actor,'wire-fu','movement',18));if(!['restrained','grappled','stunned','paralyzed','unconscious','petrified'].some(s=>actor.statuses?.has(s)))add('wire-fu','movement','flying',parameter(actor,'wire-fu','flying',12));}
 if(masteryEffect(actor,'corpo-forjado-ignicao'))add('corpo-forjado-ignicao','movement','distance',parameter(actor,'corpo-forjado-ignicao','movement',15));
 if(masteryEffect(actor,'percepcao-verdadeira'))add('percepcao-verdadeira','skillProficiency','haki',1);
 return rules;
}
export function expandedMasteryActivity(item,activity,resolution){
 const actor=item.actor;if(!actor)return {activity,resolution};
 const common=item.type==='weapon',technique=item.type==='technique',melee=masteryMelee(item,activity),bowWeapon=masteryWeapon(item,'arco'),bow=masteryBow(item,activity),kabuto=masteryWeapon(item,'kabuto'),cutting=common?item.system.tags?.includes('weaponCategory:armas-cortantes'):/arma[s]?\s+cortante/i.test(activity.requirements??''),faces=activity.damageFormula?.match(/d(\d+)/i)?.[1],components=[];
 activity={...activity};resolution={...resolution};
 if(item.system?.identifier==='carta-na-manga'&&masteryTrait(actor,'carta-na-manga')){const strMod=actor.system.attributes?.strength?.modifier??0,dexMod=actor.system.attributes?.dexterity?.modifier??0;activity.attribute=dexMod>strMod?'dexterity':'strength';}
 if(item.system?.identifier==='garra-de-dragao'&&masteryTrait(actor,'garra-de-dragao')){const combat=globalThis.game?.combat,roundKey=combat?.started?combat.id+':'+combat.round:null;if(!roundKey||masteryState(actor).dragonClawRound!==roundKey){activity.activation='other';resolution.masteryDragonClawFree=true;}}
 if(item.flags?.['oprpg-native']?.mastery?.expanded&&['attack','save'].includes(resolution.kind))resolution.saveDC=8+actor.system.proficiency.bonus+actor.system.attributes[activity.attribute].modifier;
 const add=(id,key,formula,type)=>components.push({formula:String(formula),type:type??resolution.damageType,label:item.actor.items.find(i=>i.system.identifier===id)?.name??id,mastery:id,masterySameType:type===undefined});
 const ready=id=>masteryPrepared(actor,id)?.flags['oprpg-native'].mastery;
 if(bow&&masteryEffect(actor,'focus-fire'))resolution.autoHit=true;
 if(bow&&masteryTrait(actor,'powershot'))resolution.ignoreCoverage=true;
 if(common&&bowWeapon&&ready('ataque-triplo')){activity.targetLabel='Até '+parameter(actor,'ataque-triplo','targets',3)+' criaturas no cone';resolution.masteryTriple=true;}
 if(common&&bowWeapon&&ready('powershot')?.choice==='damage'&&faces)add('powershot','dice',parameter(actor,'powershot','dice',2)+'d'+faces);
 if(technique&&equippedWeapons(actor).filter(e=>e.item.system.weapon?.properties?.some(p=>/pesada|duas m[aã]os/i.test(p))).reduce((sum,e)=>sum+e.count,0)>=2&&ready('devorador-de-montanhas')?.choice==='reach'&&/instant/i.test(activity.duration)){const reach=parameter(actor,'devorador-de-montanhas','reach',60);activity.range=reach+' metros';if(activity.area?.distance)activity.area={...activity.area,distance:Math.max(Number(activity.area.distance)||0,reach)};resolution.masteryRollTwice=Boolean(masteryEffect(actor,'furia'));resolution.masteryObliteration=true;}
 if(common&&ready('ira'))add('ira','damage',parameter(actor,'ira','damage','8d10'));
 if(common&&kabuto&&ready('mira-elastica')){const removed=ready('mira-elastica').points??0;activity.damageFormula=Math.max(1,parameter(actor,'mira-elastica','dice',6)-removed)+'d'+parameter(actor,'mira-elastica','faces',4);resolution.effectAttackBonus=(resolution.effectAttackBonus??0)+removed*parameter(actor,'mira-elastica','attack',3);}
 if(common&&kabuto&&ready('atirador-imprevisivel')){resolution.masteryStatus=ready('atirador-imprevisivel').choice;resolution.masteryMaximumTargets=1;}
 if(common&&melee&&ready('golpe-ressoante')){add('golpe-ressoante','damage',parameter(actor,'golpe-ressoante','damage',10),'thunder');resolution.secondarySaveAttribute='constitution';resolution.saveDC=8+actor.system.proficiency.bonus+actor.system.attributes[activity.attribute].modifier;resolution.secondaryStatus='prone';}
 if(common&&melee&&masteryTrait(actor,'danca-dos-8-impactos')){const pureDamage=parameter(actor,'danca-dos-8-impactos','damage','1d12');activity.damageFormula=activity.damageFormula.replace(/^\d+d\d+|^\d+/i,pureDamage);resolution.damageType='true';resolution.masteryImpactoPuro=pureDamage;}
 if(cutting&&masteryTrait(actor,'aptidao-sensorial'))resolution.ignoreResistanceTypes=[...new Set([...(resolution.ignoreResistanceTypes??[]),'slashing'])];
 if(technique&&ready('finesse-suprema')){
  const prepared=ready('finesse-suprema');
  if(prepared.choice==='cone'&&/instant/i.test(activity.duration)&&!/^\s*(toque|pessoal)\s*$/i.test(activity.range)){const saveAttr=resolution.kind==='save'&&resolution.saveAttribute?resolution.saveAttribute:'dexterity';activity.range='Cone de '+parameter(actor,'finesse-suprema','cone',90)+' metros';activity.area={shape:'cone',distance:parameter(actor,'finesse-suprema','cone',90),width:0};resolution={...resolution,kind:'save',saveAttribute:saveAttr,onSave:'half',saveDisadvantage:true,masteryNoEvasion:true,masteryCoverage:true,masteryDamageOnly:true,blacklegInstantDeath:false};}
  if(prepared.points&&faces)add('finesse-suprema','dice',prepared.points+'d'+faces);
 }
 if(common&&ready('twist-the-knife'))resolution.masteryTwist=true;
 if(common&&ready('lanca-grip')){add('lanca-e-escudo','grip',parameter(actor,'lanca-e-escudo','grip','6d10'),'bludgeoning');resolution.masteryDragonGrip=true;resolution.masteryMaximumTargets=1;}
 if(common&&ready('malandragem')&&faces)add('malandragem','dice',ready('malandragem').points+'d'+faces);
 if(masteryEffect(actor,'estado-infernal')){
  if(common){resolution.damageType='true';resolution.masteryInfernalMiss=parameter(actor,'estado-infernal','missReduction',5);}
  if(technique&&/instant/i.test(activity.duration)&&faces)add('estado-infernal','techniqueDice',item.system.grade*parameter(actor,'estado-infernal','dicePerGrade',1)+'d'+faces,'true');
 }
 if(common&&masteryWeapon(item,'foice')&&masteryTrait(actor,'killer-instinct'))resolution.masteryWoundedDice=parameter(actor,'killer-instinct','dice',1);
 if(technique&&ready('destruicao-de-nucleo')){
  const mult=parameter(actor,'destruicao-de-nucleo','reach',2);
  if(faces)add('destruicao-de-nucleo','dice',parameter(actor,'destruicao-de-nucleo','dice',2)*item.system.grade+'d'+faces);
  if(!/^\s*(toque|pessoal)\s*$/i.test(activity.range)){activity.range=activity.range.replace(/\d+(?:[.,]\d+)?/g,v=>String(Number(v.replace(',','.'))*mult));if(activity.area?.distance)activity.area={...activity.area,distance:Number(activity.area.distance)*mult};}
  resolution.masteryStructureOnly=true;
 }
 if(common&&(activity.unarmed||item.system.tags?.includes('unarmed')||weaponProperties(item).unarmed)&&masteryTrait(actor,'lanca-e-escudo'))activity.damageFormula=activity.damageFormula.replace(/^\d+d\d+|^\d+/i,parameter(actor,'lanca-e-escudo','damage','1d12'));
 if(melee&&masteryTrait(actor,'eclipse'))add('eclipse','damage',parameter(actor,'eclipse','damage',actor.system.attributes.will.modifier));
 if(common&&melee&&masteryEffect(actor,'pandemonium')){resolution.damageType='bludgeoning';resolution.ignoreReductions=true;resolution.ignoreResistanceImmunity=true;resolution.ignoreShieldResistance=true;resolution.bypassTemporaryHP=true;for(const c of components)if(c.mastery==='eclipse')c.type='bludgeoning';}
 if(common&&melee&&ready('eclipse')?.choice?.startsWith('transfer')){activity.range=parameter(actor,'eclipse','range',9)+' metros';resolution.masteryEclipse=true;if(ready('eclipse').choice==='transfer-damage')add('eclipse','extra',parameter(actor,'eclipse','extra','2d8'));if(ready('eclipse').choice==='transfer-disadvantage')resolution.masteryNextSaveDisadvantage=true;}
 if(technique&&ready('corpo-carregado'))resolution.masteryConvert='lightning';
 if(technique&&masteryEffect(actor,'corpo-forjado-ignicao')&&ready('corpo-forjado-ignicao'))resolution.masteryConvert='fire';
 if(resolution.masteryConvert&&faces){const match=activity.damageFormula.match(/^(\d+)d(\d+)(.*)$/i);if(match&&Number(match[1])>1){activity.damageFormula='1d'+match[2]+match[3];add(resolution.masteryConvert==='fire'?'corpo-forjado-ignicao':'corpo-carregado','damage',(Number(match[1])-1)+'d'+match[2],resolution.masteryConvert);}}
 if(masteryTrait(actor,'voltagem-maxima')&&resolution.damageType==='lightning')resolution.masteryMinimumHalf=true;
 if(technique&&masteryEffect(actor,'kiryu-kirikugi')){if(/instant/i.test(activity.duration)&&faces)add('kiryu-kirikugi','dice',Math.min(item.system.grade,parameter(actor,'kiryu-kirikugi','dice',5))+'d'+faces);if(fruitActivity(item))resolution.saveDisadvantage=true;}
 const credit=masteryEffect(actor,'bravery-action');if(credit&&((credit.flags['oprpg-native'].mastery.action==='action'&&activity.activation==='action')||(credit.flags['oprpg-native'].mastery.action==='powerful'&&activity.activation==='powerful'&&(item.type==='auxiliary'||item.system.grade<=credit.flags['oprpg-native'].mastery.maximumGrade)))){activity.activation='other';resolution.ignoreBudget=true;resolution.countsAsTechnique=false;resolution.masteryBraveryCredit=true;}
 const nativeAttack=item.flags?.['oprpg-native']?.masteryAttack;if(nativeAttack==='harite'&&actor.getFlag('oprpg-native','masteries')?.harite?.remaining===1){const sequence=actor.getFlag('oprpg-native','masteries').harite;if(sequence.extra>0)activity.damageFormula+=' + '+sequence.extra+'d12';resolution.masteryHariteLast=true;}
 if(nativeAttack==='hundred'){components.length=0;resolution.masteryNativeOnly=true;resolution.fruitBaseOnly=true;resolution.addAttributeToDamage=false;resolution.ignoreBudget=true;}
 if(masteryTrait(actor,'danca-dos-8-impactos')&&(['true','thunder'].includes(resolution.damageType)||components.some(c=>['true','thunder'].includes(c.type)))){resolution.structureMultiplier=Math.max(resolution.structureMultiplier??1,parameter(actor,'danca-dos-8-impactos','structure',2));resolution.masteryStructureTypes=['true','thunder'];}
 resolution.masteryComponents=masteryOutgoingComponents(actor,components);
 if((resolution.damageType==='lightning'&&masteryTrait(actor,'voltagem-maxima'))||(resolution.damageType==='fire'&&masteryEffect(actor,'corpo-forjado-ignicao'))){resolution.ignoreResistance=true;resolution.ignoreShieldResistance=true;resolution.immunityHalf=true;resolution.bypassTemporaryHP=true;resolution.masteryUnreduced=true;}
 else if(resolution.damageType==='bludgeoning'&&masteryEffect(actor,'lanca-e-escudo')){resolution.bypassTemporaryHP=true;resolution.masteryUnreduced=true;}
 return {activity,resolution};
}
export function expandedMasteryMitigation(actor,options,mitigation){
 const resist=new Set(mitigation.resistances??[]),immune=new Set(mitigation.immunities??[]);
 if(masteryEffect(actor,'furia')||masteryEffect(actor,'lanca-e-escudo'))for(const type of Object.keys(DAMAGE_TYPES))if(!['psychic','true'].includes(type))resist.add(type);
 if(masteryEffect(actor,'corpo-forjado-labareda'))for(const type of Object.keys(DAMAGE_TYPES)){if(!['thunder','psychic','true'].includes(type))immune.add(type);if(type!=='true')resist.add(type);}
 if(masteryTrait(actor,'danca-dos-8-impactos')){resist.add('bludgeoning');immune.add('thunder');}
 mitigation.resistances=[...resist];mitigation.immunities=[...immune];
 return mitigation;
}
export function masteryOutgoingComponents(actor,components){
 return components.map(c=>{
  const lightning=c.type==='lightning'&&masteryTrait(actor,'voltagem-maxima'),fire=c.type==='fire'&&masteryEffect(actor,'corpo-forjado-ignicao'),body=c.type==='bludgeoning'&&masteryEffect(actor,'lanca-e-escudo');
  if(lightning||fire)return {...c,ignoreResistance:true,immunityHalf:true,bypassTemporaryHP:true,ignoreShieldResistance:true,masteryUnreduced:true,minimumHalf:Boolean(lightning)};
  if(body)return {...c,bypassTemporaryHP:true,masteryUnreduced:true};
  return c;
 });
}
