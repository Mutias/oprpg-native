import {basicAbility as defenseFeature} from './basic-rules.mjs';
import {masteryEffect} from './mastery-rules.mjs';
import {ATTRIBUTES,STYLE_PRIMARY_ATTRIBUTES} from './rules.mjs';
import {classParameter,classEffectRules} from './class-effects.mjs';
import {activeItemRules} from './item-rules.mjs';
import {equippedCount} from './equipment-state.mjs';
import {hasIndividuality} from './individuality-rules.mjs';
import {cyborgDefenseBase,cyborgEffect,cyborgState} from './cyborg-rules.mjs';
import {guerrilheiroEffect} from './guerrilheiro-rules.mjs';
import {karateEffect} from './karate-rules.mjs';
import {swordsmanDefense} from './swordsman-rules.mjs';
import {fruitPointActive,fruitParameter} from './fruit-rules.mjs';
import {atiradorHasGunFuDefense,hasAtiradorPath} from './atirador-rules.mjs';

const normalized=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export {basicAbility as defenseFeature} from './basic-rules.mjs';
export function defenseStyle(actor){
 // This is the first level's style, independent of the portrait's primary style.
 const system=actor.system,receipts=system.progression.receipts??[],level1=receipts.find(row=>row.kind==='level'&&row.level===1),style=system.progression.styles.find(row=>row.key===level1?.styleKey)??system.progression.styles[0];
 const styleReceipts=receipts.filter(row=>row.kind==='level'&&(style?row.styleKey===style.key||row.styleKey===style.identifier:true));
 const candidateReceipt=level1??styleReceipts[0];
 const benefits=[...(candidateReceipt?.benefits??[]),...styleReceipts.flatMap(row=>row.benefits??[])].filter(row=>row.kind==='trait');
 const primary=benefits.find(row=>/primário: /i.test(row.key))?.key.split(': ').at(-1);
 const chosen=Object.keys(ATTRIBUTES).find(key=>normalized(key)===normalized(primary)||normalized(ATTRIBUTES[key])===normalized(primary));
 const definition=[...(actor.items??[])].find(item=>item.type==='style'&&item.system.identifier===style?.identifier)??globalThis.__oprpgCatalog?.find(item=>item.type==='style'&&item.system.identifier===style?.identifier);
 const choices=definition?.system.advancements?.find(step=>/primário/i.test(step.label))?.options??[];
 const fallbackSingle=choices.length===1?Object.keys(ATTRIBUTES).find(key=>normalized(key)===normalized(choices[0].split(': ').at(-1))||normalized(ATTRIBUTES[key])===normalized(choices[0].split(': ').at(-1))):'';
 return {name:style?.name??'Estilo do 1º nível',primary:system.defense.primary||chosen||fallbackSingle||(choices.length>1?'':definition?.system.primaryAttribute??STYLE_PRIMARY_ATTRIBUTES[style?.identifier])||'',favorite:system.defense.favorite||benefits.find(row=>/arma favorita: /i.test(row.key))?.key.split(': ').at(-1)||''};
}
export function parryEffect(actor){return [...(actor.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.basicDefense==='parry'&&!effect.disabled&&!effect.isSuppressed);}
import {techniqueEffects} from './technique-effects.mjs';
export function defenseProfile(actor,{mode:chosenMode}={}){
 const system=actor.system,source=actor._source.system.defense,style=defenseStyle(actor),items=[...(actor.items??[])],notes=[],entries=[];
 const warrior=defenseFeature(actor,'corpo-de-guerreiro')||atiradorHasGunFuDefense(actor),offensive=defenseFeature(actor,'defesa-ofensiva');
 const gunFuOnly=!defenseFeature(actor,'corpo-de-guerreiro')&&atiradorHasGunFuDefense(actor);
 let mode=chosenMode??system.defense.calculation??'auto';
 if(mode==='auto'){
  if(warrior&&offensive){const body=defenseProfile(actor,{mode:'warrior'}),guard=defenseProfile(actor,{mode:'offensive'}),best=body.rating>=guard.rating?body:guard;return {...best,notes:[...best.notes,'Selecionada automaticamente a maior CR entre Corpo de Guerreiro e Defesa Ofensiva, sem acumular as duas.']};}
  else if(warrior||offensive)mode=warrior?'warrior':'offensive';
  else mode=actor.type!=='character'||source.rating!==10?'manual':'normal';
 }
 if(mode==='warrior'&&!warrior){notes.push(hasAtiradorPath(actor,'duelista')?'Empunhe sua arma favorita (pistola) para ativar Defesa Aprimorada de Corpo de Guerreiro via Gun-Fu.':'A HB escolhida está ausente ou com o efeito desativado.');mode='normal';}
 if(mode==='offensive'&&!offensive){notes.push('A HB escolhida está ausente ou com o efeito desativado.');mode='normal';}
 if(['warrior','offensive'].includes(mode)&&!style.primary){notes.push('Escolha o atributo primário do estilo do 1º nível para calcular esta defesa.');mode='normal';}
 const protectedBody=system.defense.protected||items.some(item=>equippedCount(item)>0&&(item.system.identifier==='escudo-de-ferro'||item.system.tags?.some(tag=>['armor','protection'].includes(tag))));
 if(mode==='warrior'&&protectedBody){notes.push('Defesa Aprimorada não se aplica enquanto estiver usando armadura ou proteção.');mode='normal';}
 const parameter=(id,key,fallback)=>classParameter(actor,'basic-defense',id,key,fallback);
 const steel=cyborgDefenseBase(system),nativeEffects=[...(actor.allApplicableEffects?.()??[])].filter(effect=>!effect.disabled&&!effect.isSuppressed);
 const override=nativeEffects.find(effect=>effect.system.changes.some(change=>change.key==='system.defense.rating'&&change.type==='override'));
 let base=mode==='manual'?source.rating:10;
 const add=(label,value,key='',bounds={})=>entries.push({label,value,key,...bounds});
 if(steel!==null){base=steel;mode='steel';notes.push('Pele de Aço substitui atributos e HB defensivas; bônus diretos de CR continuam válidos.');}
 if(override){base=system.defense.rating;mode='effect';notes.push('CR definida por um efeito: '+override.name);}
 add(mode==='steel'?'Pele de Aço':mode==='manual'?'CR manual':mode==='effect'?override.name:'Base',base);
 if(mode==='warrior'){
  const warriorLabel=gunFuOnly?'Gun-Fu · Corpo de Guerreiro':'Corpo de Guerreiro';
  entries[0].value=parameter('corpo-de-guerreiro','base',10);
  add(warriorLabel+' · '+ATTRIBUTES[style.primary],system.attributes[style.primary].modifier,style.primary,{minimum:parameter('corpo-de-guerreiro','primaryMinimum',1)});
  add(warriorLabel+' · Constituição',system.attributes.constitution.modifier,'constitution',{maximum:parameter('corpo-de-guerreiro','constitutionCap',Math.max(1,Math.floor(system.progression.level/2)))});
 }else if(mode==='offensive'){
  entries[0].value=parameter('defesa-ofensiva','base',10);
  add('Defesa Ofensiva · '+ATTRIBUTES[style.primary],system.attributes[style.primary].modifier,style.primary);
  const favorite=[normalized(style.favorite),...style.favorite.split('/').map(normalized)],unarmed=favorite.includes('corporal');
  const wielded=unarmed||items.some(item=>item.type==='weapon'&&equippedCount(item)>0&&favorite.some(name=>name&&(normalized(item.system.identifier)===name||normalized(item.name)===name)));
  if(wielded){add(parryEffect(actor)?'Aparar':'Em Guarda',parameter('defesa-ofensiva',parryEffect(actor)?'parry':'guard',parryEffect(actor)?system.proficiency.bonus:Math.floor(system.proficiency.bonus/2)));add('Guarda Aprimorada',parameter('defesa-ofensiva','improvedGuard',system.progression.level>=13?2:system.progression.level>=5?1:0));}
  else notes.push(style.favorite?'Empunhe uma arma do tipo '+style.favorite+' para receber Em Guarda e Guarda Aprimorada.':'Escolha a Arma Favorita do estilo do 1º nível para receber os bônus de guarda.');
 }else if(mode==='normal')add('Destreza',system.attributes.dexterity.modifier,'dexterity');
 const muscle=items.find(item=>item.system.identifier==='armadura-de-musculos'),replacement=muscle&&hasIndividuality(actor,'armadura-de-musculos')&&classEffectRules(muscle).find(rule=>rule.kind==='defenseAttributeReplacement'&&rule.amount>0);
 if(replacement){
  const entry=entries.find(entry=>entry.key===replacement.key);
  if(entry&&!entries.some(entry=>entry.key==='strength')){entry.label+=' → Força · Armadura de Músculos';entry.key='strength';entry.value=system.attributes.strength.modifier;}
  else notes.push('Armadura de Músculos não adiciona Força novamente nem substitui atributos ausentes deste cálculo.');
 }
 for(const entry of entries)entry.value=Math.min(entry.maximum??Infinity,Math.max(entry.minimum??-Infinity,entry.value));
 if(mode!=='effect'){
  for(const rule of activeItemRules(system,items).filter(rule=>rule.kind==='defense'))add(rule.source,rule.value);
  if(karateEffect(actor,'dai-uzu'))add('Dai Uzu',classParameter(actor,'carateca-homem-peixe','dai-uzu','defense',6));
  const swords=swordsmanDefense(actor);if(swords)add('Santoryu',swords);
  if(system.environment.nearShield&&!items.some(item=>item.system.identifier==='escudo-de-ferro'&&equippedCount(item)))add('Proteção próxima',1);
  const native=system.defense.rating-source.rating;if(native)add('Efeitos diretos de CR',native);
 }
 for(const effect of techniqueEffects(actor)){
  const bonus=effect.flags['oprpg-native'].techniqueRule.crBonus;
  if(bonus)add(effect.name,bonus);
 }
 let final=null;
 if(fruitPointActive(actor,'light')&&!actor.statuses?.has('grappled')&&!actor.statuses?.has('restrained')){const before=entries.reduce((sum,e)=>sum+e.value,0);add('Light Point',Math.max(0,Math.min(fruitParameter(actor,'light','defense',1),fruitParameter(actor,'light','cap',21)-before)));}
 if(guerrilheiroEffect(actor,'super')){const value=classParameter(actor,'guerrilheiro','super-soldado','defense',30);if(value>0)final={label:'Super Soldado · CR final',value};}
 if(cyborgEffect(actor,'armor')||cyborgState(actor).virtual?.mode==='pilot'){const value=classParameter(actor,'ciborgue','hard-armor','defense',25);if(value>0)final={label:'Hard Armor / Piloto Automático · CR final',value};}
 const withoutHashogeki=final?.value??entries.reduce((sum,entry)=>sum+entry.value,0);
 const hashogeki=masteryEffect(actor,'hashogeki');if(hashogeki)final={label:'Hashogeki · CR atual',value:hashogeki.flags['oprpg-native'].mastery.defense};
 if(final){entries.splice(0,entries.length,final);notes.push('Este efeito define a CR final, sem adicionar outros bônus.');}
 const rating=entries.reduce((sum,entry)=>sum+entry.value,0),formula=entries.filter(entry=>entry.value!==0).map((entry,index)=>`${index?(entry.value<0?' − ':' + '):entry.value<0?'−':''}${Math.abs(entry.value)} (${entry.label})`).join('')+' = '+rating;
 return {rating,withoutHashogeki,mode,entries,formula,notes,style};
}
