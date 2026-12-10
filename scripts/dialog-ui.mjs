const classes=new WeakMap();
export const searchText=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
export function bindChoiceSearch(root){
  for(const picker of root.querySelectorAll('.op-picker')){
    const input=picker.querySelector('[data-op-search]'),status=picker.querySelector('[data-op-search-status]');
    if(!input||input.dataset.opBound)continue;
    input.dataset.opBound='true';
    const entries=[...picker.querySelectorAll('.op-pick-entry')];
    const filter=()=>{
      const words=searchText(input.value).trim().split(/\s+/).filter(Boolean);let visible=0;
      for(const entry of entries){entry.hidden=!words.every(word=>searchText(entry.textContent).includes(word));if(!entry.hidden)visible++;}
      status.textContent=`${visible} de ${entries.length} opções${visible?'':'. Nenhuma corresponde à busca.'}`;
    };
    input.addEventListener('input',filter);filter();
  }
}
function nativeDialog(){
  const Base=foundry.applications.api.DialogV2;
  if(typeof Base!=='function'||!Base.prototype._onSubmit)return Base;
  if(!classes.has(Base))classes.set(Base,class extends Base{
    async _onSubmit(target,event){
      if(this._opSubmitting){event.preventDefault();return this;}
      this._opSubmitting=true;
      const states=[...this.element.querySelectorAll('.form-footer button')].map(button=>[button,button.disabled]);
      try{return await super._onSubmit(target,event);}
      catch(error){
        let notice=this.element.querySelector('.op-form-error');
        if(!notice){notice=document.createElement('p');notice.className='op-form-error';notice.setAttribute('role','alert');notice.tabIndex=-1;this.element.querySelector('.dialog-content').prepend(notice);}
        notice.textContent=error.message||'Não foi possível confirmar. Confira os campos.';notice.focus();
        for(const [button,disabled]of states)button.disabled=disabled;
        return this;
      }finally{this._opSubmitting=false;}
    }
  });
  return classes.get(Base);
}
export async function nativePrompt({validate,render,ok={},buttons=[],...options}){
  const callback=ok.callback;
  const result=await nativeDialog().prompt({...options,buttons:[...buttons,{action:'opCancel',label:'Cancelar',type:'button',callback:()=> '__op_cancel__'}],render:(event,app)=>{bindChoiceSearch(app.element);render?.(event,app);},ok:{...ok,callback:async(...args)=>{const result=await callback?.(...args);await validate?.(result,args[2]);return result;}}});
  return result==='__op_cancel__'?null:result;
}
export const ROLL_SHORTCUT_HINT='Atalhos rápidos: segure Ctrl + clique para rolar Normal direto; Shift + clique para rolar direto com Vantagem (2d20, maior); Alt + clique para rolar direto com Desvantagem (2d20, menor).';
export function resolveRollShortcut(event){
  const shift=Boolean(event?.shiftKey),alt=Boolean(event?.altKey),ctrl=Boolean(event?.ctrlKey||event?.metaKey);
  if(shift&&!alt&&!ctrl)return {mode:'advantage',advantage:true,disadvantage:false};
  if(alt&&!shift&&!ctrl)return {mode:'disadvantage',advantage:false,disadvantage:true};
  if(ctrl&&!shift&&!alt)return {mode:'normal',advantage:false,disadvantage:false};
  return null;
}
export async function promptRollMode({title='Tipo de rolagem',subtitle='',showShortcutHint=true,promptFn=null}={}){
  if(promptFn)return promptFn({title,subtitle,showShortcutHint,hint:ROLL_SHORTCUT_HINT});
  const esc=value=>foundry.utils.escapeHTML(String(value??''));
  const result=await nativeDialog().wait({
    classes:['oprpg-native','op-dialog','op-roll-mode-dialog'],
    window:{title},
    position:{width:460},
    rejectClose:false,
    content:`<div class="op-roll-mode-body">${subtitle?`<p class="op-roll-mode-subtitle">${esc(subtitle)}</p>`:''}${showShortcutHint?`<div class="op-roll-shortcut-hint" aria-label="${esc(ROLL_SHORTCUT_HINT)}"><i class="fa-regular fa-keyboard" aria-hidden="true"></i><div class="op-roll-shortcut-lines"><span class="op-roll-shortcut-title">Atalhos rápidos (sem abrir este diálogo):</span><span class="op-roll-shortcut-keys"><kbd>Ctrl</kbd> + clique = <strong>Normal</strong> · <kbd>Shift</kbd> + clique = <strong>Vantagem</strong> · <kbd>Alt</kbd> + clique = <strong>Desvantagem</strong></span></div></div>`:''}</div>`,
    render:(_event,app)=>{app.element.querySelector('.form-footer button[data-action="normal"]')?.focus({preventScroll:true});},
    buttons:[
      {action:'advantage',label:'Com Vantagem',icon:'fa-solid fa-angles-up',type:'button',callback:()=>({mode:'advantage',advantage:true,disadvantage:false})},
      {action:'normal',label:'Normal',icon:'fa-solid fa-dice-d20',type:'button',default:true,callback:()=>({mode:'normal',advantage:false,disadvantage:false})},
      {action:'disadvantage',label:'Com Desvantagem',icon:'fa-solid fa-angles-down',type:'button',callback:()=>({mode:'disadvantage',advantage:false,disadvantage:true})}
    ]
  });
  return result&&typeof result==='object'?result:null;
}
export async function navigationDialog(title,entries,content=''){
  const result=await nativeDialog().wait({classes:['oprpg-native','op-dialog','op-menu'],window:{title},position:{width:520},content,render:(_event,app)=>{app.element.querySelector('[autofocus]')?.removeAttribute('autofocus');app.element.querySelector('.form-footer button')?.focus({preventScroll:true});app.element.querySelector('.window-content').scrollTop=0;},buttons:[...entries.map(entry=>({action:entry.id,label:entry.name,type:'button',callback:()=>entry.id})),{action:'opCancel',label:'Fechar',type:'button',default:true,callback:()=> '__op_cancel__'}]});
  return result==='__op_cancel__'?null:result;
}
