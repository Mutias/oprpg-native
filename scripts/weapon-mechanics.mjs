import {basicCommonDamage} from './basic-rules.mjs';
import {masteryTrait} from './mastery-rules.mjs';
import {cyborgLevel,cyborgCorporal,cyborgModification,cyborgAssimilated} from './cyborg-rules.mjs';
import {guerrilheiroLevel} from './guerrilheiro-rules.mjs';
import {isAtiradorMasterwork} from './atirador-rules.mjs';
import {additionalMeleeReach} from './haki-effects.mjs';
import {swordsmanPosture,swordsmanWielded} from './swordsman-rules.mjs';

const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

export const WEAPON_PROPERTY_LIST=Object.freeze([
  Object.freeze({key:'finesse',label:'Acuidade'}),
  Object.freeze({key:'reach',label:'Alcance'}),
  Object.freeze({key:'siege',label:'Arma de Cerco'}),
  Object.freeze({key:'throwing',label:'Arremesso'}),
  Object.freeze({key:'distance',label:'Distância (normal/máxima)'}),
  Object.freeze({key:'twoHands',label:'Duas Mãos'}),
  Object.freeze({key:'ammunition',label:'Munição'}),
  Object.freeze({key:'heavy',label:'Pesada'}),
  Object.freeze({key:'reload',label:'Recarga'}),
  Object.freeze({key:'versatile',label:'Versátil'})
]);

export const WEAPON_RANGE_UNITS=Object.freeze({m:'Metros',sq:'Quadrados',ft:'Pés'});

export function rangeToMeters(value,unit='m'){
  const amount=Number(value??0);
  if(!Number.isFinite(amount)||amount<=0)return 0;
  if(unit==='sq')return Number((amount*1.5).toFixed(4));
  if(unit==='ft')return Number((amount*0.3).toFixed(4));
  return amount;
}

export function parseCatalogRanges(properties=[]){
  for(const raw of properties??[]){
    const text=String(raw??'');
    const pair=text.match(/(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/);
    if(pair)return {normal:Number(pair[1].replace(',','.')),max:Number(pair[2].replace(',','.'))};
    const single=text.match(/(?:distancia|cone\s+de)\s*\(?\s*(?:cone\s+de\s+)?(\d+(?:[.,]\d+)?)/i);
    if(single){
      const val=Number(single[1].replace(',','.'));
      return {normal:val,max:val};
    }
  }
  return {normal:0,max:0};
}

export function effectiveWeaponRanges(item){
  const weapon=item?.system?.weapon??{};
  let normal=Number(weapon.normalRange??0);
  let max=Number(weapon.maximumRange??0);
  const unit=Object.hasOwn(WEAPON_RANGE_UNITS,weapon.rangeUnit)?weapon.rangeUnit:'m';
  if((!Number.isFinite(normal)||normal===0)&&(!Number.isFinite(max)||max===0)){
    const parsed=parseCatalogRanges(weapon.properties);
    normal=parsed.normal;
    max=parsed.max;
  }
  normal=Number.isFinite(normal)&&normal>0?normal:0;
  max=Number.isFinite(max)&&max>0?max:0;
  return {normal,max,unit,normalMeters:rangeToMeters(normal,unit),maxMeters:rangeToMeters(max,unit)};
}

export function weaponProperties(item){
  const rawList=(item?.system?.weapon?.properties??[]).map(v=>String(v??'').trim()).filter(v=>v&&v!=='-');
  const values=rawList.map(normalize);
  const has=name=>values.some(value=>value.includes(name));
  const explicitDistance=values.some(value=>/^distancia\b/.test(value)||/\bdistancia\s*\(\d/.test(value));
  const distance=explicitDistance||(has('distancia')&&!has('arremesso'));
  const throwing=has('arremesso');
  const reload=Boolean(item?.system?.weapon?.reload||has('recarga'));
  const hasVersatile=Boolean(has('versatil')||String(item?.system?.weapon?.versatileDamage??'').trim());
  const versatile=String(item?.system?.weapon?.versatileDamage??'').trim()
    ||values.map(value=>value.match(/versatil.*?(\d+d\d+(?:\s*[+-]\s*\d+)?)/)?.[1]).find(Boolean)
    ||(has('versatil')?'1d8':undefined);
  const tags=item?.system?.tags??[];
  const combatRange=item?.system?.weapon?.combatRange??'';
  const unarmed=Boolean(
    tags.includes('weaponCategory:unarmed')
    ||tags.includes('weaponCategory:corporal')
    ||tags.includes('unarmed')
    ||['desarmado','unarmed','ataque-desarmado','chute-black-leg','cyborg-corporal','guerrilheiro-corporal','rokushiki-corporal'].includes(item?.system?.identifier)
  );
  const ranged=combatRange==='ranged'
    ?true
    :combatRange==='melee'||unarmed
      ?false
      :Boolean(distance||tags.includes('weaponCategory:armas-de-fogo')||(!throwing&&values.length===0&&(item?.system?.weapon?.normalRange??0)>0));
  return {
    finesse:has('acuidade'),
    heavy:has('pesada'),
    reach:has('alcance'),
    siege:has('cerco'),
    twoHands:has('duas maos'),
    throwing,
    distance,
    ammunition:has('municao'),
    reload,
    hasVersatile,
    versatile,
    martial:tags.includes('weaponCategory:armas-marciais'),
    unarmed,
    ranged
  };
}

export function weaponPropertyFlags(item){
  const p=weaponProperties(item);
  return {
    finesse:p.finesse,
    reach:p.reach,
    siege:p.siege,
    throwing:p.throwing,
    distance:p.distance,
    twoHands:p.twoHands,
    ammunition:p.ammunition,
    heavy:p.heavy,
    reload:p.reload,
    versatile:p.hasVersatile
  };
}

export function serializeWeaponProperties(flags={},versatileDamage=''){
  const result=[];
  for(const entry of WEAPON_PROPERTY_LIST){
    if(!flags[entry.key])continue;
    if(entry.key==='versatile'){
      const dmg=String(versatileDamage??'').trim()||'1d8';
      result.push(`Versátil (${dmg})`);
    }else{
      result.push(entry.label);
    }
  }
  return result;
}

export function formatWeaponRangeLabel(item){
  const p=weaponProperties(item);
  const ranges=effectiveWeaponRanges(item);
  const unitShort={m:'m',sq:'q',ft:'ft'}[ranges.unit]??'m';
  const parts=[];
  if(p.ranged){
    if(ranges.normal>0||ranges.max>0){
      const span=ranges.max>0&&ranges.max!==ranges.normal?`${ranges.normal}/${ranges.max}`:`${ranges.normal||ranges.max}`;
      parts.push(`Distância (${span} ${unitShort})`);
    }else{
      parts.push('À distância');
    }
  }else{
    parts.push(`Corpo a corpo (${p.reach?'3':'1,5'} m)`);
    if(p.throwing){
      if(ranges.normal>0||ranges.max>0){
        const span=ranges.max>0&&ranges.max!==ranges.normal?`${ranges.normal}/${ranges.max}`:`${ranges.normal||ranges.max}`;
        parts.push(`Arremesso (${span} ${unitShort})`);
      }else{
        parts.push('Arremesso');
      }
    }
  }
  return parts.join(' · ');
}

export function resolveWeaponAttribute(item,actor,{attributeOverride=null,throwing=false,spearThrown=false}={}){
  const properties=weaponProperties(item);
  const allowWisdom=Boolean(actor&&(guerrilheiroLevel(actor.system)>=2||cyborgLevel(actor.system)>=2||cyborgCorporal(item)&&cyborgModification(actor,'strong-hammer')||cyborgAssimilated(item)));
  if(attributeOverride!==null&&attributeOverride!==undefined&&attributeOverride!==''){
    if(!['strength','dexterity',...(allowWisdom?['wisdom']:[])].includes(attributeOverride)||attributeOverride==='dexterity'&&!properties.finesse&&!properties.ranged&&!properties.throwing&&!spearThrown){
      throw new Error('O atributo não é permitido por esta arma.');
    }
    return attributeOverride;
  }
  if(item?.system?.activity?.attribute==='wisdom'&&allowWisdom)return 'wisdom';
  if(properties.finesse){
    const strMod=Number(actor?.system?.attributes?.strength?.modifier??0);
    const dexMod=Number(actor?.system?.attributes?.dexterity?.modifier??0);
    return dexMod>strMod?'dexterity':'strength';
  }
  return properties.ranged?'dexterity':'strength';
}

export function martialDamage(base,{allow2d6=false}={}){
  const clean=String(base??'').trim();
  if(clean==='3d6')return '3d6';
  if(clean==='2d6')return '2d6';
  const steps=['1','1d4','1d6','1d8','1d10','1d12',...(allow2d6?['2d6']:[])],index=steps.indexOf(clean);
  if(index<0)throw new Error('Configure o dado de dano desarmado antes de usar a arma marcial.');
  return steps[Math.min(index+1,steps.length-1)];
}

export function weaponAttackSetup(item,actor,{attributeOverride=null,twoHands=false,throwing=false,targetDistance=null,baseFormula,additionalReach=0,overrideFormula=null}={}){
  const properties=weaponProperties(item);
  const spearThrown=throwing&&['lanca','tridente'].includes(item.system.identifier)&&(actor.items??[]).some(t=>t.system.identifier==='lanceiro-treinado'&&t.system.training?.state==='learned');
  if(throwing&&!properties.throwing&&!spearThrown)throw new Error('Esta arma não permite arremesso.');
  const attribute=resolveWeaponAttribute(item,actor,{attributeOverride,throwing,spearThrown});
  if(properties.twoHands&&!twoHands&&!masteryTrait(actor,'devorador-de-montanhas'))throw new Error('Confirme a empunhadura com duas mãos.');
  const size=actor.system.environment?.sizeCategory??'medium';
  const ranges=effectiveWeaponRanges(item);
  const max=properties.ranged||throwing?ranges.maxMeters:additionalReach+Math.max((properties.reach?3:1.5)+additionalMeleeReach(actor),swordsmanPosture(actor,'yontoryu')&&swordsmanWielded(actor).some(entry=>entry.item.id===item.id)?6:0);
  if(targetDistance!==null&&max>0&&targetDistance>max&&!isAtiradorMasterwork(item?.actor,item))throw new Error('Alvo além do alcance máximo desta forma de ataque.');
  let formula=overrideFormula??baseFormula??item.system.activity.damageFormula;
  if(!overrideFormula){
    if(properties.unarmed&&(item?.system?.identifier==='ataque-desarmado'||!String(baseFormula??'').trim()||['1',''].includes(String(formula??'').trim())))formula=actor?.system?.combat?.unarmedDamage??'1';
    if(properties.martial)formula=martialDamage(actor.system.combat.unarmedDamage??'1',{allow2d6:actor.system.combat.martial2d6});
    if(twoHands&&properties.versatile)formula=properties.versatile;
    if(cyborgAssimilated(item))formula='2d6';
    if(actor.statuses?.has('empowered')&&!properties.ranged&&!throwing&&['1','1d4','1d6','1d8','1d10'].includes(formula))formula='1d12';
    if(!properties.ranged&&!throwing&&(actor.items??[]).some(entry=>['guerreiro-nato','pequeno-gigante'].includes(entry.system.identifier)&&entry.system.training?.state==='learned')&&['1','1d4','1d6','1d8','1d10'].includes(formula))formula='1d12';
    formula=basicCommonDamage(actor,formula,{ranged:properties.ranged||throwing,identifier:item.system.identifier,unarmed:properties.unarmed,martial:properties.martial});
  }
  return {attribute,damageFormula:formula,disadvantage:properties.heavy&&!masteryTrait(actor,'devorador-de-montanhas')&&['tiny','small'].includes(size),siege:properties.siege};
}

export const WEAPON_TYPE_OPTIONS=Object.freeze([
  Object.freeze({value:'melee',label:'Corpo a Corpo (Simples / Comum)',category:'',ranged:false}),
  Object.freeze({value:'unarmed',label:'Desarmado (Corpo a Corpo)',category:'unarmed',ranged:false}),
  Object.freeze({value:'ranged',label:'À Distância (Simples / Comum)',category:'',ranged:true}),
  Object.freeze({value:'armas-cortantes',label:'Arma Cortante (Corpo a Corpo)',category:'armas-cortantes',ranged:false}),
  Object.freeze({value:'armas-marciais',label:'Arma Marcial (Corpo a Corpo)',category:'armas-marciais',ranged:false}),
  Object.freeze({value:'armas-de-fogo',label:'Arma de Fogo (À Distância)',category:'armas-de-fogo',ranged:true}),
  Object.freeze({value:'armas-especiais',label:'Arma Especial (Corpo a Corpo)',category:'armas-especiais',ranged:false}),
  Object.freeze({value:'armas-especiais-ranged',label:'Arma Especial (À Distância)',category:'armas-especiais',ranged:true})
]);

export const WEAPON_PROFICIENCY_OPTIONS=Object.freeze([
  Object.freeze({value:'style',label:'Automático (Estilo / Ficha)'}),
  Object.freeze({value:'proficient',label:'Proficiente'}),
  Object.freeze({value:'not-proficient',label:'Não Proficiente'})
]);

export const WEAPON_DIE_OPTIONS=Object.freeze([
  Object.freeze({value:'1',label:'1 (fixo)'}),
  Object.freeze({value:'4',label:'d4'}),
  Object.freeze({value:'6',label:'d6'}),
  Object.freeze({value:'8',label:'d8'}),
  Object.freeze({value:'10',label:'d10'}),
  Object.freeze({value:'12',label:'d12'}),
  Object.freeze({value:'20',label:'d20'})
]);

export function resolveWeaponTypeValue(item){
  const tags=item?.system?.tags??[];
  const cat=tags.find(t=>t.startsWith('weaponCategory:'))?.slice(15)??'';
  const props=weaponProperties(item);
  if(cat==='unarmed'||cat==='corporal')return 'unarmed';
  if(cat==='armas-cortantes'||cat==='armas-marciais'||cat==='armas-de-fogo')return cat;
  if(cat==='armas-especiais')return props.ranged?'armas-especiais-ranged':'armas-especiais';
  if(props.unarmed)return 'unarmed';
  return props.ranged?'ranged':'melee';
}

export function resolveWeaponProficiencyValue(item){
  if(item?.system?.activity?.proficiencyMode==='style')return 'style';
  return item?.system?.activity?.proficient?'proficient':'not-proficient';
}

export function parseWeaponDamageQuickView(formula='',customFormulaFlag=false){
  const raw=String(formula??'').trim();
  const validFaces=new Set(['4','6','8','10','12','20']);
  if(!raw){
    return {canQuick:true,customFormula:Boolean(customFormulaFlag),count:1,faces:'6',bonus:''};
  }
  const fixedMatch=raw.match(/^(\d+)(?:\s*([+-])\s*(.+))?$/);
  if(fixedMatch&&!/d/i.test(raw)){
    const n=Math.max(1,Number(fixedMatch[1]));
    const sign=fixedMatch[2]==='-'?'-':'+';
    const tail=fixedMatch[3]?.trim();
    return {canQuick:true,customFormula:Boolean(customFormulaFlag),count:n,faces:'1',bonus:tail?(sign==='-'?`-${tail.replace(/^[+-]/,'')}`:tail.replace(/^\+/,'')):''};
  }
  const diceMatch=raw.match(/^(\d+)d(\d+)(?:\s*([+-])\s*([^d]+))?$/i);
  if(diceMatch&&validFaces.has(diceMatch[2])){
    const count=Math.max(1,Number(diceMatch[1]));
    const faces=diceMatch[2];
    const sign=diceMatch[3]==='-'?'-':'+';
    const tail=diceMatch[4]?.trim()??'';
    const bonus=tail?(sign==='-'?`-${tail.replace(/^[+-]\s*/,'')}`:tail.replace(/^\+\s*/,'')):'';
    return {canQuick:true,customFormula:Boolean(customFormulaFlag),count,faces,bonus};
  }
  return {canQuick:false,customFormula:true,count:1,faces:'6',bonus:''};
}

export function buildWeaponQuickDamageFormula({count=1,faces='6',bonus=''}={}){
  const qty=Math.max(1,Math.trunc(Number(count)||1));
  const cleanFaces=String(faces??'6').trim();
  const dicePart=cleanFaces==='1'?String(qty):`${qty}d${cleanFaces}`;
  const rawBonus=String(bonus??'').trim();
  if(!rawBonus)return dicePart;
  if(rawBonus.startsWith('-'))return `${dicePart} - ${rawBonus.slice(1).trim()}`;
  return `${dicePart} + ${rawBonus.replace(/^\+\s*/,'')}`;
}
