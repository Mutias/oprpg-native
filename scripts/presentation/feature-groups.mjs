import {MASTERIES} from '../mastery-catalog.mjs';
import {classFeatureSections} from '../class-description.mjs';
const families=[
 {key:'posturas',name:'Posturas',tags:['swordsman:posture']},
 {key:'manobras',name:'Manobras',tags:['swordsman:maneuver']},
 {key:'auras',name:'Aura Bestial',tags:['swordsman:aura'],ids:['aura-bestial']},
 {key:'kicker',name:'Pernas Fortes, Mãos Gentis',style:'black-leg',ids:['pernas-fortes-maos-gentis','pacto-sagrado','pernas-marciais']},
 {key:'diable',name:'Diable Jambe',style:'black-leg',ids:['diable-jambe','ifrit-jambe']},
 {key:'aptidoes',name:'Mestre das Armas · Aptidões',style:'guerrilheiro',tags:['guerrilheiro:aptitude'],ids:['mestre-das-armas'],choices:['Guerrilheiro · aptidão','Guerrilheiro · Aptidão']},
 {key:'especialista',name:'Especialista em Combate',style:'guerrilheiro',tags:['guerrilheiro:special'],ids:['especialista-em-combate']},
 {key:'modificacoes',name:'Corpo Robótico · Modificações',style:'ciborgue',ids:['corpo-robotico','cyborg-fonte-de-energia'],prefixes:['cyborg-mod-','cyborg-animal-'],choices:['Ciborgue · traço animal:']},
 {key:'tecnologias',name:'Guerreiro da Ciência · Tecnologias',style:'ciborgue',ids:['guerreiro-da-ciencia','guerreiro-da-ciencia-avancada'],prefixes:['cyborg-tech-']},
 {key:'seis-habilidades',name:'Seis Habilidades',style:'rokushiki',ids:['6-habilidades','habilidades-dominadas','rokushiki-aperfeicoado','soru','shigan','tekkai','rankyaku','kamie','geppo']},
 {key:'arma-viva',name:'Arma Viva · Especializações',style:'rokushiki',ids:['arma-viva'],choices:['Rokushiki · especialização:','Rokushiki · trocar:']}
];
export function featureFamily(item,receipt){
 const meta=item.flags?.['oprpg-native']?.mastery;
 if(meta)return {key:'mastery-'+meta.mastery,name:MASTERIES.find(m=>m.id===meta.mastery)?.name??item.name,mastery:meta.mastery};
 const tags=item.system.tags??[],id=item.system.identifier??'';
 const family=families.find(f=>(!f.style||tags.includes('style:'+f.style)||receipt?.styleKey===f.style)&&(f.tags?.some(tag=>tags.includes(tag))||f.ids?.includes(id)||f.prefixes?.some(prefix=>id.startsWith(prefix))||f.choices?.some(prefix=>item.name.startsWith(prefix))));
 if(family)return family;
 if(!id&&receipt?.kind==='level')return {key:'configuration-'+receipt.styleKey,name:'Escolhas do estilo'};
 return null;
}
export function groupFeatureCards(cards,items,receipts,system){
 const result=[],groups=new Map();
 for(const card of cards){
  const item=items.find(item=>item.id===card.id);
  if(!item)continue;
  const receipt=receipts.get(item.getFlag?.('oprpg-native','grantReceipt'));
  const styleKey=receipt?.kind==='level'?receipt.styleKey:item.system.tags?.find(tag=>tag.startsWith('style:')&&tag!=='style:individuality')?.slice(6);
  const style=system.progression?.styles?.find(style=>style.identifier===styleKey);
  if(receipt?.kind==='level'&&((receipt.items&&!receipt.items.includes(item.id))||(style?.levels??0)<receipt.styleLevel))continue;
  if(styleKey&&!item.flags?.['oprpg-native']?.masteryGift&&(style?.levels??0)<(item.system.levelRequirement??1))continue;
  const family=featureFamily(item,receipt);
  const parts=classFeatureSections(item,system);
  const fullParts=parts.length<=1?classFeatureSections(item,system,{full:true}):[];
  if(!parts.length&&fullParts.length)continue;
  const display=parts.length>1||parts.length&&(fullParts.length>1||parts[0].text.length>220)?{...card,bundle:true,key:'feature-'+item.id,children:parts.map(p=>({...p,benefit:true})),hideCount:parts.length===1,countLabel:'benefícios'}:parts.length?{...card,description:parts[0].text}:card;
  if(!family){result.push(display);continue;}
  let group=groups.get(family.key);
  if(!group){group={bundle:true,key:family.key,name:family.name??'Maestria',img:card.img,children:[]};groups.set(family.key,group);result.push(group);}
  if(family.name)group.name=family.name;
  group.children.push(display);
 }
 for(const group of groups.values())group.countLabel=group.children.length===1?'opção':'opções';
 return result;
}
