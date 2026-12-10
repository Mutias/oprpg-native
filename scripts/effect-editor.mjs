import {RULE_KINDS} from './item-rules.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {SKILLS} from './engine.mjs';
import {nativePrompt} from './dialog-ui.mjs';
import {classEffectRollData} from './class-effects.mjs';
import {EFFECT_FIELDS,effectChange} from './effect-fields.mjs';
import {CONDITIONS} from './conditions.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
import {validateDamageFormula,validateDamageComponent} from './damage-formula.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
const operations={add:'Somar',subtract:'Subtrair',multiply:'Multiplicar',override:'Definir',upgrade:'Valor mínimo',downgrade:'Valor máximo'};
const options=(map,current)=>Object.entries(map).map(([key,label])=>`<option value="${key}" ${key===current?'selected':''}>${esc(label)}</option>`).join('');
export async function removeEffect(effect){
 if(!effect?.isOwner||!effect.parent?.isOwner)throw new Error('Sem permissão para remover este efeito.');
 const confirmed=await nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Remover efeito'},content:`<p>Remover <strong>${esc(effect.name)}</strong>? Seus modificadores e condições deixarão de ser aplicados.</p>`,ok:{label:'Remover',callback:()=>true}});
 if(!confirmed)return;
 if(!effect.isOwner||!effect.parent?.isOwner)throw new Error('Você não tem mais permissão para remover este efeito.');
 return effect.delete();
}
function modifierHTML(change,index){
  return `<div class="op-effect-row" data-modifier="${index}"><label>O que altera<select name="path-${index}">${options(Object.fromEntries(EFFECT_FIELDS.map(field=>[field.path,field.label])),change?.key??EFFECT_FIELDS[0].path)}</select></label><label>Operação<select name="operator-${index}">${options(operations,change?.type??'add')}</select></label><label>Valor ou fórmula<input name="value-${index}" required value="${esc(change?.value??1)}" placeholder="2 ou @nivel + 1"></label><button type="button" data-remove-modifier aria-label="Remover modificador">Remover</button></div>`;
}
export async function effectEditor(parent,effect=null){
  if(!parent.isOwner||effect&&!effect.isOwner)throw new Error('Você precisa ser dono da ficha ou do item para editar este efeito.');
  const source=effect?.toObject()??{name:'Novo efeito',disabled:false,transfer:parent.documentName==='Item',system:{changes:[]},duration:{value:null,units:'seconds',expiry:null}};
  const known=[],preserved=[];
  for(const change of source.system?.changes??[])(EFFECT_FIELDS.some(field=>field.path===change.key&&field.operations.includes(change.type)&&change.phase===field.phase)?known:preserved).push(change);
  const extra=source.flags?.['oprpg-native']?.extraDamage,automation=source.flags?.['oprpg-native']?.classAutomation,actor=parent.documentName==='Item'?parent.actor:parent;
  const rollData=actor?.getRollData?.();
  let next=known.length;
  const read=root=>{
    const form=root.querySelector('form').elements;
    const edits=new Map([...root.querySelectorAll('[data-modifier]')].map(row=>{
      const id=row.dataset.modifier,input=form.namedItem(`value-${id}`).value.trim();
      const value=input!==''&&Number.isFinite(Number(input))?Number(input):validateDamageFormula(input,rollData,{deterministic:true});
      const original=known[Number(id)];
      return [Number(id),{...original,...effectChange(form.namedItem(`path-${id}`).value,form.namedItem(`operator-${id}`).value,value,rollData),priority:original?.priority??null}];
    }));
    const changes=(source.system?.changes??[]).flatMap(change=>{const index=known.indexOf(change);return index<0?[change]:edits.has(index)?[edits.get(index)]:[];});
    for(const [index,change] of edits)if(index>=known.length)changes.push(change);
    const name=form.namedItem('effectName').value.trim();if(!name)throw new Error('Informe um nome para o efeito.');
    const durationText=form.namedItem('durationValue').value,duration=durationText===''?null:Number(durationText);
    if(duration!==null&&(!Number.isFinite(duration)||duration<0))throw new Error('Informe uma duração válida ou deixe vazia para permanente.');
    const damage=form.namedItem('extraEnabled').checked?{...validateDamageComponent({formula:form.namedItem('extraFormula').value,type:form.namedItem('extraType').value},rollData),scope:form.namedItem('extraScope').value}:null;
    const classData=automation?{...automation,parameters:automation.parameters.map((parameter,index)=>({...parameter,formula:validateDamageFormula(form.namedItem('class-'+index).value,{...classEffectRollData(actor,automation.style),diable:4,grau:1,meioGrau:1,touro:10,forma:Math.max(1,parent.system?.hakiTalent?.rank??1)},{deterministic:!parameter.dice})})),rules:automation.rules.map((rule,index)=>({...rule,amount:Number(form.namedItem('class-rule-'+index).value)}))}:null;
    if(classData?.rules.some(rule=>!Number.isFinite(rule.amount)))throw new Error('Informe um valor numérico nos benefícios do efeito.');
    return {name,...(classData?{'flags.oprpg-native.classAutomation':classData}:{}),'flags.oprpg-native.attackBonus':{formula:validateDamageFormula(form.namedItem('attackFormula').value||'0',rollData,{deterministic:true}),scope:form.namedItem('attackScope').value},disabled:form.namedItem('effectDisabled').checked,'system.changes':changes,statuses:[...Array.from(source.statuses??[]).filter(key=>!Object.hasOwn(CONDITIONS,key)),...Object.keys(CONDITIONS).filter(key=>form.namedItem(`status-${key}`).checked)],duration:{value:duration,units:form.namedItem('durationUnits').value,expiry:duration===null?null:form.namedItem('durationExpiry').value||null},'flags.oprpg-native.extraDamage':damage,...((!effect||form.namedItem('restartDuration')?.checked)&&duration!==null?{start:foundry.documents.ActiveEffect.getEffectStart()}:{}),...(parent.documentName==='Item'?{transfer:form.namedItem('transfer').checked,'flags.oprpg-native.requiresEquipped':form.namedItem('equipped').checked}:{})};
  };
  const choice=await nativePrompt({classes:['oprpg-native','op-dialog','op-flow','op-effect-editor'],position:{width:720},window:{title:effect?'Editar efeito':'Adicionar efeito'},content:`<label>Nome<input name="effectName" required value="${esc(source.name)}"></label><label class="op-checkbox"><input name="effectDisabled" type="checkbox" ${source.disabled?'checked':''}> Desativado</label>${parent.documentName==='Item'?`<fieldset><legend>Aplicação</legend><label class="op-checkbox"><input name="transfer" type="checkbox" ${source.transfer?'checked':''}> Aplicar ao portador deste item</label><label class="op-checkbox"><input name="equipped" type="checkbox" ${source.flags?.['oprpg-native']?.requiresEquipped?'checked':''}> Somente enquanto este equipamento estiver equipado</label></fieldset>`:''}${automation?`<fieldset><legend>Automação de ${esc(parent.name)}</legend><p class="op-hint">Os valores abaixo alimentam as regras da característica. Desativar este efeito suspende estes bônus. A ativação e os custos da habilidade continuam no seu painel.</p>${automation.parameters.map((parameter,index)=>`<label>${esc(parameter.label)}<input name="class-${index}" required value="${esc(parameter.formula)}"></label>${parameter.hint?`<p class="op-hint">${esc(parameter.hint)}</p>`:""}`).join("")}${automation.rules.map((rule,index)=>`<label>${esc(RULE_KINDS[rule.kind]??rule.kind)} ${esc(ATTRIBUTES[rule.key]??SKILLS[rule.key]?.label??CONDITIONS[rule.key]??rule.key)}<input type="number" step="any" name="class-rule-${index}" value="${rule.amount}"></label>`).join("")}<p class="op-hint">Fórmulas: @forma (Haki), @estilo, @nivel, @prof, @for, @des, @con, @sab, @von, @pre e @observacao. Diable: 1d@diable. Técnicas: @grau e @meioGrau.</p></fieldset>`:""}<fieldset><legend>Bônus de acerto</legend><label>Valor ou fórmula<input name="attackFormula" value="${esc(source.flags?.['oprpg-native']?.attackBonus?.formula??'0')}" placeholder="2 ou @prof"></label><label>Aplicar em<select name="attackScope">${options({weapon:'Ataques comuns',technique:'Técnicas',all:'Todos os ataques'},source.flags?.['oprpg-native']?.attackBonus?.scope??'weapon')}</select></label></fieldset><fieldset><legend>Modificadores</legend><div data-modifiers>${known.map(modifierHTML).join('')}</div><button type="button" data-add-modifier>Adicionar modificador</button>${preserved.length?`<p class="op-hint">${preserved.length} modificador(es) avançado(s) preservado(s) sem alteração. Consulte o editor nativo para ajustá-los.</p>`:''}<p class="op-hint">Exemplos: CR +2, deslocamento +3. Para fórmulas fixas: @nivel + 1. Dados aleatórios pertencem ao dano adicional.</p></fieldset><fieldset><legend>Dano adicional</legend><label class="op-checkbox"><input name="extraEnabled" type="checkbox" ${extra?.formula?'checked':''}> Adicionar dano às atividades</label><div data-extra-fields><label>Fórmula<input name="extraFormula" value="${esc(extra?.formula??'1d6')}" placeholder="1d6 ou 1d6 + @for"></label><div class="op-pair"><label>Tipo<select name="extraType">${options(DAMAGE_TYPES,extra?.type??'fire')}</select></label><label>Aplicar em<select name="extraScope">${options({weapon:'Armas',technique:'Técnicas de combate',auxiliary:'Técnicas auxiliares',all:'Todas as atividades de dano'},extra?.scope??'weapon')}</select></label></div></div></fieldset><fieldset><legend>Duração</legend><div class="op-three-col"><label>Quantidade (vazio: permanente)<input name="durationValue" type="number" min="0" step="any" value="${source.duration?.value??''}"></label><label>Unidade<select name="durationUnits">${options({seconds:'Segundos',minutes:'Minutos',hours:'Horas',days:'Dias',months:'Meses',years:'Anos',rounds:'Rodadas',turns:'Turnos'},source.duration?.units??'minutes')}</select></label><label>Expiração<select name="durationExpiry">${options({'':'Pelo tempo / duração',combatStart:'Início do combate',roundStart:'Início da rodada',turnStart:'Início do turno',combatEnd:'Fim do combate',roundEnd:'Fim da rodada',turnEnd:'Fim do turno'},source.duration?.expiry??'')}</select></label></div>${effect?'<label class="op-checkbox"><input name="restartDuration" type="checkbox"> Reiniciar a duração ao salvar</label>':''}</fieldset><details><summary>Condições</summary><div class="op-pair">${Object.entries(CONDITIONS).map(([key,label])=>`<label class="op-checkbox"><input name="status-${key}" type="checkbox" ${Array.from(source.statuses??[]).includes(key)?'checked':''}>${label}</label>`).join('')}</div></details><output class="op-damage-preview" aria-live="polite"></output>${effect?'<button type="button" data-native-effect>Editor nativo / avançado</button>':''}`,render:(_event,app)=>{
    const root=app.element;
    const refresh=()=>{
      for(const row of root.querySelectorAll('[data-modifier]')){
        const id=row.dataset.modifier,path=root.querySelector(`[name="path-${id}"]`).value,operator=root.querySelector(`[name="operator-${id}"]`),allowed=EFFECT_FIELDS.find(field=>field.path===path).operations;
        for(const option of operator.options)option.hidden=option.disabled=!allowed.includes(option.value);
        if(!allowed.includes(operator.value))operator.value=allowed[0];
      }
      root.querySelector('[data-extra-fields]').hidden=!root.querySelector('[name="extraEnabled"]').checked;
      const preview=root.querySelector('output');
      try{const value=read(root);preview.textContent=[...value['system.changes'].filter(change=>EFFECT_FIELDS.some(field=>field.path===change.key)).map(change=>`${EFFECT_FIELDS.find(field=>field.path===change.key).label}: ${operations[change.type]} ${change.value}`),...(value['flags.oprpg-native.extraDamage']?[`Dano adicional: ${value['flags.oprpg-native.extraDamage'].formula} (${DAMAGE_TYPES[value['flags.oprpg-native.extraDamage'].type]})`]:[]),value.duration.value===null?'Permanente':`Duração: ${value.duration.value} ${root.querySelector('[name="durationUnits"] option:checked').textContent.toLowerCase()}`].join('\n');preview.classList.remove('op-form-error');}catch(error){preview.textContent=error.message;preview.classList.add('op-form-error');}
    };
    root.querySelector('[data-add-modifier]').addEventListener('click',()=>{root.querySelector('[data-modifiers]').insertAdjacentHTML('beforeend',modifierHTML(null,next++));refresh();});
    root.addEventListener('click',event=>{if(event.target.closest('[data-remove-modifier]')){event.target.closest('[data-modifier]').remove();refresh();}});
    root.querySelector('[data-native-effect]')?.addEventListener('click',()=>effect.sheet.render({force:true}));
    root.addEventListener('input',refresh);root.addEventListener('change',refresh);refresh();
  },ok:{label:'Salvar efeito',callback:(_event,_button,app)=>read(app.element)}});
  if(!choice)return;
  if(!parent.isOwner||effect&&!effect.isOwner)throw new Error('Você não tem mais permissão para alterar este efeito.');
  if(effect&&JSON.stringify(effect.toObject().system?.changes)!==JSON.stringify(source.system?.changes))throw new Error('Este efeito mudou em outra janela. Reabra o editor antes de salvar.');
  if(effect)await effect.update(choice);else await parent.createEmbeddedDocuments('ActiveEffect',[foundry.utils.expandObject({...choice,img:'icons/svg/lightning.svg'})]);
}
