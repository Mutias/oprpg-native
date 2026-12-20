import {nativePrompt} from './dialog-ui.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {DAMAGE_TYPES,HEALING_TYPES} from './engine.mjs';
import {ROLL_ALIASES,buildDamageFormula,simpleDamageParts,validateDamageComponent,validateDamageFormula,configuredDamageComponents} from './damage-formula.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
const options=(choices,current)=>Object.entries(choices).map(([key,label])=>`<option value="${key}" ${key===current?'selected':''}>${esc(label)}</option>`).join('');
const HEALING_OPTIONS={vitality:'PV (Pontos de Vida)',temporary:'PVT (PV Temporários)'};
function componentHTML(component,index,isHealing=false){
  const simple=simpleDamageParts(component.formula);
  const typeField=isHealing
    ?`<label>Tipo de cura<select name="type-${index}">${options(HEALING_OPTIONS,component.type)}</select></label>`
    :`<label>Tipo de dano<select name="type-${index}">${options(DAMAGE_TYPES,component.type)}</select></label>`;
  return `<fieldset class="op-damage-component" data-component="${index}"><legend>${isHealing?'Cura principal':(index?'Dano adicional':'Dano principal')}</legend><label>Modo<select name="mode-${index}"><option value="visual" ${simple?'selected':''}>Editor visual</option><option value="formula" ${!simple?'selected':''}>Fórmula</option></select></label><div data-visual><div class="op-three-col"><label>Quantidade<input name="count-${index}" type="number" min="1" step="1" value="${simple?.count??1}"></label><label>Faces do dado<input name="faces-${index}" type="number" min="2" step="1" value="${simple?.faces??6}" list="op-die-faces"></label><label>Bônus fixo<input name="bonus-${index}" type="number" step="1" value="${simple?.bonus??0}"></label></div></div><label data-formula>Fórmula<input name="formula-${index}" value="${esc(component.formula)}" placeholder="2d6 + @for"></label>${typeField}${index&&!isHealing?'<button type="button" data-remove-component>Remover componente</button>':''}</fieldset>`;
}
function readComponents(root,data,isHealing=false){
  return [...root.querySelectorAll('[data-component]')].map(row=>{
    const id=row.dataset.component,f=root.querySelector('form').elements;
    const formula=f.namedItem(`mode-${id}`).value==='visual'?buildDamageFormula({count:Number(f.namedItem(`count-${id}`).value),faces:Number(f.namedItem(`faces-${id}`).value),bonus:Number(f.namedItem(`bonus-${id}`).value)}):f.namedItem(`formula-${id}`).value;
    const type=f.namedItem(`type-${id}`).value;
    if(isHealing){
      if(!Object.hasOwn(HEALING_TYPES,type))throw new Error('Selecione um tipo de cura válido.');
      return {formula:validateDamageFormula(formula,data),type};
    }
    return validateDamageComponent({formula,type},data);
  });
}
export async function damageEditor(item,variantId=null){
  if(!item?.isOwner||!item.system.activity)throw new Error('Selecione uma atividade que você possa editar.');
  const source=item.toObject().system,variant=variantId?source.variants?.find(variant=>variant.id===variantId):null;
  if(variantId&&!variant)throw new Error('Esta atividade foi removida. Reabra o editor.');
  const activity=variant?.activity??source.activity,resolution=variant?.resolution??source.resolution;
  const isHealing=resolution.kind==='healing';
  const data=item.actor?.getRollData()??{...Object.fromEntries(Object.keys(ROLL_ALIASES).map(key=>[key,0])),nivel:0,prof:0,attributes:Object.fromEntries(Object.keys(ATTRIBUTES).map(key=>[key,{modifier:0,base:0}]))};
  const parts=isHealing
    ?[{formula:activity.damageFormula||'1d8',type:resolution.healingType==='temporary'?'temporary':'vitality'}]
    :[{formula:activity.damageFormula||'1d6',type:resolution.damageType},...configuredDamageComponents(item,variantId??'primary')];
  let next=parts.length;
  const result=await nativePrompt({classes:['oprpg-native','op-dialog','op-flow','op-damage-editor'],position:{width:660},window:{title:`${isHealing?'Editar cura':'Editar dano'} · ${variant?.name??item.name}`},content:`<p>Configure os dados da atividade. Editar não gasta recursos.</p><datalist id="op-die-faces">${[4,6,8,10,12,20,100].map(value=>`<option value="${value}">`).join('')}</datalist><div data-components>${parts.map((c,i)=>componentHTML(c,i,isHealing)).join('')}</div>${isHealing?'':'<button type="button" data-add-component>Adicionar componente</button>'}<label>${isHealing?'Atributo somado à cura':'Atributo somado ao dano'}<select name="attribute"><option value="">Nenhum / já está na fórmula</option>${options(ATTRIBUTES,resolution.addAttributeToDamage?activity.attribute:'')}</select></label><p class="op-hint">O atributo desta atividade também pode ser usado no ataque. Confira antes de alterá-lo.</p><details><summary>Ajuda com fórmulas</summary><p>Exemplo: 2d6 + @for. Modificadores: @for, @des, @con, @sab, @von, @pre. Outros valores: @nivel, @prof. Referências anteriores continuam válidas.</p></details><output class="op-damage-preview" aria-live="polite"></output>${!item.actor?'<p class="op-hint">Item sem portador: a prévia mantém as referências; valores serão obtidos ao rolar na ficha.</p>':''}`,render:(_event,app)=>{
    const root=app.element;
    const refresh=()=>{
      for(const row of root.querySelectorAll('[data-component]')){const visual=row.querySelector('select').value==='visual';row.querySelector('[data-visual]').hidden=!visual;row.querySelector('[data-formula]').hidden=visual;}
      const preview=root.querySelector('output');
      try{
        const components=readComponents(root,data,isHealing),attribute=root.querySelector('[name="attribute"]').value;
        checkAttribute(components[0].formula,attribute);
        preview.textContent=components.map((component,index)=>{
          const formula=component.formula+(index===0&&attribute?` + @attributes.${attribute}.modifier`:'');
          if(isHealing)return `${HEALING_TYPES[component.type]}: ${formula}`;
          const critical=item.actor?new Roll(formula,data).alter(2,0,{multiplyNumeric:false}).formula:'duplica os dados e mantém os bônus; referências dependem do portador';
          return `${DAMAGE_TYPES[component.type]}: ${formula} · crítico: ${critical}`;
        }).join('\n');preview.classList.remove('op-form-error');
      }catch(error){preview.textContent=error.message;preview.classList.add('op-form-error');}
    };
    root.querySelector('[data-add-component]')?.addEventListener('click',()=>{root.querySelector('[data-components]').insertAdjacentHTML('beforeend',componentHTML({formula:'1d6',type:'bludgeoning'},next++,false));refresh();});
    root.addEventListener('click',event=>{if(event.target.closest('[data-remove-component]')){event.target.closest('[data-component]').remove();refresh();}});
    root.addEventListener('input',refresh);root.addEventListener('change',refresh);refresh();
  },ok:{label:isHealing?'Salvar cura':'Salvar dano',callback:(_event,_button,app)=>{const components=readComponents(app.element,data,isHealing),attribute=app.element.querySelector('[name="attribute"]').value;checkAttribute(components[0].formula,attribute);return {components,attribute};}}});
  if(!result)return;
  if(!item.isOwner)throw new Error('Você não tem mais permissão para editar esta atividade.');
  const current=item.toObject().system;
  const main=result.components[0],changes={};
  const patch=isHealing
    ?{activity:{damageFormula:main.formula,...(result.attribute?{attribute:result.attribute}:{})},resolution:{healingType:main.type,addAttributeToDamage:Boolean(result.attribute)}}
    :{activity:{damageFormula:main.formula,...(result.attribute?{attribute:result.attribute}:{})},resolution:{damageType:main.type,addAttributeToDamage:Boolean(result.attribute)}};
  if(variantId){const index=current.variants?.findIndex(variant=>variant.id===variantId);if(!(index>=0))throw new Error('Esta atividade foi removida; nenhuma alteração foi salva.');const variants=current.variants.map(variant=>({...variant}));variants[index]={...variants[index],activity:{...variants[index].activity,...patch.activity},resolution:{...variants[index].resolution,...patch.resolution}};changes['system.variants']=variants;}
  else for(const [section,values] of Object.entries(patch))for(const [key,value] of Object.entries(values))changes[`system.${section}.${key}`]=value;
  if(!isHealing)changes[`flags.oprpg-native.damageComponents.${variantId??'primary'}`]=result.components.slice(1);
  await item.update(changes);
}
function checkAttribute(formula,attribute){
  if(!attribute)return;
  const alias=Object.entries(ROLL_ALIASES).find(([,id])=>id===attribute)?.[0];
  if(new RegExp(`@(?:${alias}|attributes\\.${attribute}\\.modifier)(?![\\w.])`).test(formula))throw new Error('O atributo já está na fórmula. Selecione “Nenhum / já está na fórmula” para não somá-lo duas vezes.');
}
