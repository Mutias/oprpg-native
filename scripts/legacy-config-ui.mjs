import {nativePrompt} from './dialog-ui.mjs';
import {configureDefense} from './defense-ui.mjs';
import {calculationCard} from './classic-dialogs.mjs';
import {sheetSummary} from './sheet-summary.mjs';
import {progressionHP} from './advancement.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {SKILLS,skillAttribute} from './engine.mjs';
const escape=value=>foundry.utils.escapeHTML(String(value??''));
const prompt=options=>nativePrompt({...options,classes:['oprpg-native','op-dialog','op-flow'],position:{width:620}});
const guarded=handler=>async function(...args){try{return await handler.apply(this,args);}catch(error){console.error('OP RPG',error);ui.notifications.error(error.message);}};
export const legacyConfigurationActions={
  configureDefense:guarded(function(){return configureDefense(this.actor);}),
  configureResources:guarded(async function(){
    if(!this.actor.isOwner)throw new Error('Sem permissão de edição.');
    const source=this.actor.toObject().system,automatic=progressionHP(this.actor.system)!==null;
    const isNpc=this.actor.type==='npc';
    const summary=sheetSummary(this.actor.system,[...this.actor.items]);
    const ppLegend=isNpc
      ?`<p class="op-hint">Define os Pontos de Poder máximos base deste NPC.</p><label>PP máximos base<input name="pp" type="number" min="0" step="1" value="${source.power.maxOverride??''}"></label>`
      :`<p class="op-hint">O cálculo padrão é 4 × nível. Deixe vazio para usar esse cálculo.</p><label>Máximo excepcional<input name="pp" type="number" min="0" step="1" value="${source.power.maxOverride??''}"></label>`;
    const result=await prompt({window:{title:'Pontos de Vida e de Poder'},content:`<div class="op-two-col">${calculationCard("Pontos de Vida",`${this.actor.system.vitality.value} / ${this.actor.system.vitality.max}`,summary.hpExplanation)}${calculationCard("Pontos de Poder",`${this.actor.system.power.value} / ${this.actor.system.power.max}`,summary.powerExplanation)}</div><fieldset class="op-choice"><legend>Ajustes de Pontos de Vida</legend>${automatic?`<p>Máximo calculado: <strong>${this.actor.system.vitality.max}</strong></p><p class="op-hint">A espécie, os níveis, a Constituição e os benefícios definem este valor. Ajuste sua origem na progressão ou adicione um benefício condicional.</p>`:`<label>Máximo informado<input name="hp" type="number" min="0" step="1" value="${source.vitality.max}" required></label>`}<label>PV negativos<input name="negative" type="number" min="0" step="1" value="${source.vitality.negative}" required></label></fieldset><fieldset class="op-choice"><legend>Ajustes de Pontos de Poder</legend>${ppLegend}</fieldset>`,ok:{label:'Salvar',callback:(_e,_b,app)=>{
      const form=app.element.querySelector('form').elements;
      return {...(!automatic?{'system.vitality.max':Number(form.hp.value)}:{}),'system.vitality.negative':Number(form.negative.value),'system.power.maxOverride':form.pp.value===''?null:Number(form.pp.value)};
    }}});if(result)await this.actor.update(result);
  }),
  configureSkill:guarded(async function(_event,target){
    if(!this.actor.isOwner)throw new Error('Sem permissão de edição.');
    const id=target.dataset.skill;if(!Object.hasOwn(SKILLS,id))throw new Error('Perícia desconhecida.');
    const source=this.actor.toObject().system.skills[id];
    const current=this.actor.system.skills[id];
    const defaultAttr=SKILLS[id].attribute;
    const activeAttr=skillAttribute(id,source);
    const hasCustomAttr=Boolean(source.attribute&&source.attribute!==defaultAttr);
    const signed=value=>{const n=Number(value??0);return `${n>=0?'+':''}${n}`;};
    const summary=sheetSummary(this.actor.system,[...this.actor.items]);
    const attrOptions=Object.entries(ATTRIBUTES).map(([key,label])=>`<option value="${key}" ${hasCustomAttr&&activeAttr===key?'selected':''}>${escape(label)} (${signed(this.actor.system.attributes[key]?.modifier??0)})</option>`).join('');
    const result=await prompt({
      window:{title:`Configurar ${SKILLS[id].label}`},
      render:(_event,app)=>{
        const tabs=[...app.element.querySelectorAll('[data-skill-tab]')];
        const panels=[...app.element.querySelectorAll('[data-skill-panel]')];
        const activate=tabId=>{
          for(const btn of tabs)btn.setAttribute('aria-selected',String(btn.dataset.skillTab===tabId));
          for(const panel of panels)panel.hidden=panel.dataset.skillPanel!==tabId;
        };
        for(const btn of tabs)btn.addEventListener('click',()=>activate(btn.dataset.skillTab));
      },
      content:`${calculationCard("Bônus e Passiva",`${signed(current.total)} · Passiva ${current.passive}`,summary.skillDetails[id])}
        <div class="op-dialog-tabs" role="tablist" aria-label="Configurações de ${escape(SKILLS[id].label)}">
          <button type="button" role="tab" class="op-dialog-tab" data-skill-tab="general" aria-selected="true">Geral e Passiva</button>
          <button type="button" role="tab" class="op-dialog-tab" data-skill-tab="attribute" aria-selected="false">Atributo da Perícia${hasCustomAttr?'<span class="op-dialog-tab-dot" title="Atributo alterado"></span>':''}</button>
        </div>
        <div data-skill-panel="general">
          <fieldset class="op-choice"><legend>${escape(SKILLS[id].label)} · ${escape(ATTRIBUTES[activeAttr])}${hasCustomAttr?' (alterado)':''}</legend>
            <p class="op-hint">Proficiências de origem, bônus raciais e exaustão entram automaticamente no cálculo.</p>
            <label>Aplicação da proficiência<select name="multiplier">${[[0.5,'Metade'],[1,'Normal'],[1.5,'Uma vez e meia'],[2,'Dobro']].map(([value,label])=>`<option value="${value}" ${source.multiplier===value?'selected':''}>${label}</option>`).join('')}</select></label>
            <label>Bônus manual adicional<input name="bonus" type="number" step="1" value="${source.bonus??0}" required></label>
            <label>Bônus na perícia passiva<input name="passiveBonus" type="number" step="1" value="${source.passiveBonus??0}" required></label>
            <p class="op-hint">Somado ao valor passivo (10 + total da perícia + bônus passivo). Passiva atual: <strong>${current.passive}</strong>.</p>
            <label>Total excepcional da fonte (vazio: calcular)<input name="override" type="number" step="1" value="${source.override??''}"></label>
          </fieldset>
        </div>
        <div data-skill-panel="attribute" hidden>
          <fieldset class="op-choice"><legend>Atributo utilizado por ${escape(SKILLS[id].label)}</legend>
            <p class="op-hint">O atributo padrão desta perícia é <strong>${escape(ATTRIBUTES[defaultAttr])}</strong>. Alterá-lo atualiza o modificador, o valor passivo, o grupo na ficha e as rolagens.</p>
            <label>Atributo da perícia<select name="attribute"><option value="" ${!hasCustomAttr?'selected':''}>Padrão (${escape(ATTRIBUTES[defaultAttr])} · ${signed(this.actor.system.attributes[defaultAttr]?.modifier??0)})</option>${attrOptions}</select></label>
          </fieldset>
        </div>`,
      ok:{label:'Salvar',callback:(_e,_b,app)=>{
        const form=app.element.querySelector('form').elements;
        const selectedAttr=form.attribute?.value??'';
        const attribute=selectedAttr&&Object.hasOwn(ATTRIBUTES,selectedAttr)&&selectedAttr!==defaultAttr?selectedAttr:'';
        return Object.fromEntries(Object.entries({
          multiplier:Number(form.multiplier.value),
          bonus:Number(form.bonus.value),
          passiveBonus:Number(form.passiveBonus?.value||0),
          attribute,
          override:form.override.value===''?null:Number(form.override.value)
        }).map(([key,value])=>[`system.skills.${id}.${key}`,value]));
      }}
    });if(result)await this.actor.update(result);
  })
};
