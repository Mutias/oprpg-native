import {defaultUsesForBasic} from './feature-uses.mjs';
export const BASIC_ACTIVE=new Set(['aprimoramento-de-atributo','concentracao-inabalavel','defesa-ofensiva','gerenciamento-de-energia','mente-e-corpo','perito-em-tecnicas','preparacao-para-a-batalha','primeiros-socorros','prodigio-do-combate','quebrador-de-regras','recuo-estrategico','retomar-o-folego','sortudo','superando-limites']);
export const activeBonus=new Set(['gerenciamento-de-energia','mente-e-corpo','preparacao-para-a-batalha','primeiros-socorros','recuo-estrategico','retomar-o-folego']);
const HEALING_BASIC=new Set(['retomar-o-folego','primeiros-socorros']);
export function configureBasicCatalog(item){
 if(item.type!=='feature'||!item.system.tags?.includes('basic-ability'))return item;
 const id=item.system.identifier;
 const rules=id==='reflexo-afiado'?[{kind:'bonusAction',key:'dash',amount:1},{kind:'bonusAction',key:'hide',amount:1}]:item.system.rules;
 const defaults=defaultUsesForBasic(id);
 const uses=defaults&&!(item.system.uses?.max>0)?defaults:item.system.uses;
 const hasDamage=Boolean(item.system.activity?.damageFormula?.trim());
 const resolution=item.system.resolution&&(!hasDamage&&item.system.resolution.kind==='attack')?{...item.system.resolution,kind:HEALING_BASIC.has(id)?'healing':'utility'}:item.system.resolution;
 return {...item,system:{...item.system,...(rules?{rules}:{}),...(uses?{uses}:{}),...(resolution?{resolution}:{}),activity:{...item.system.activity,activation:activeBonus.has(id)?'bonus':BASIC_ACTIVE.has(id)?'other':'passive'}}};
}

