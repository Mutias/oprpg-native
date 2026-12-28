import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {openRulePanel} from './rule-panel.mjs';
import {issueSheetDialogSession} from './chat-auth.mjs';
import {choiceCards} from './classic-dialogs.mjs';
import {COMMON_ACTIONS,performCommonAction,recordMovement,trackMovement,correctCombatCounters} from './action-services.mjs';
import {movementSpeeds,movementCounter} from './mechanics.mjs';
import {combatContext} from './combat-rules.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
import {
  CONDITION_IMMUNITY_MAP,
  WEAPON_CATEGORIES,
  WEAPON_CATALOG_GROUPS,
  PROFESSION_TOOL_PROFICIENCIES,
  COMMON_TOOL_PROFICIENCIES,
  RANGED_SENSES,
  KEEN_SENSES,
  SENSE_METER_PRESETS,
  formatMeters,
  normalizeProficiencyKey,
  collectProficiencyAndResistanceData
} from './proficiency-traits.mjs';
const ptBR=new Intl.Collator('pt-BR',{sensitivity:'base',numeric:true});
const esc=value=>foundry.utils.escapeHTML(String(value??''));
const sortedEntries=map=>Object.entries(map).sort((a,b)=>ptBR.compare(a[1],b[1]));
function renderAutoNotice(entries){
  if(!entries?.length)return '';
  return `<div class="op-checklist-auto"><strong>Concedidas automaticamente:</strong> ${entries.map(e=>esc(e.text)).join(' · ')}</div>`;
}
function renderChecklistItem({name,value,label,checked,autoEntry,isManual}){
  const isAuto=Boolean(autoEntry);
  const disabled=isAuto&&!isManual?'disabled':'';
  const badge=isAuto?`<span class="op-checklist-badge" title="${esc(`Concedido por: ${autoEntry.sources.join(', ')}`)}">Auto</span>`:'';
  return `<label class="op-checkbox"><input type="checkbox" name="${esc(name)}" value="${esc(value)}" ${checked||isAuto?'checked':''} ${disabled}><span>${esc(label)}${badge}</span></label>`;
}
function parseCustomEntries(raw){
  return String(raw??'').split(/[,;\n]+/).map(part=>part.trim()).filter(Boolean);
}
const prompt=options=>nativePrompt({...options,classes:['oprpg-native','op-dialog','op-flow'],position:{width:640}});
const guarded=handler=>async function(...args){try{return await handler.apply(this,args);}catch(error){console.error('OP RPG',error);ui.notifications.error(error.message);}};
const modes={distance:'Caminhada',swimming:'Natação',climbing:'Escalada',flying:'Voo'};
export const expandedConfigurationActions={
  openSheetConfiguration:guarded(async function(){
    const options=[...(this.actor.type==='npc'?[{id:'resources',name:'Pontos de Vida e de Poder'}]:[]),{id:'movement',name:'Deslocamentos'},{id:'mitigation',name:'Defesas contra dano'},{id:'traits',name:'Tamanho, sentidos e idiomas'},{id:'art',name:'Imagem do cabeçalho'},{id:'portrait',name:'Enquadramento do retrato'},{id:'rules',name:'Outras operações · avançado'}];
    const choice=await navigationDialog('Configurações da ficha',options,'<p class="op-hint">Abra a configuração que deseja consultar ou ajustar.</p>');
    if(choice==='resources')return this.options.actions?.configureResources?.call(this);
    if(choice==='movement')return expandedConfigurationActions.configureMovement.call(this);
    if(choice==='mitigation')return expandedConfigurationActions.configureMitigation.call(this);
    if(choice==='traits')return expandedConfigurationActions.configureReferenceTraits.call(this);
    if(choice==='portrait'){
      if(!this.actor.isOwner)throw new Error('Sem permissão.');
      const current=this.actor.getFlag('oprpg-native','portraitFit')??'contain';
      const fit=await prompt({window:{title:'Enquadramento do retrato'},content:`<label>Apresentação<select name="fit"><option value="contain" ${current==='contain'?'selected':''}>Imagem inteira</option><option value="cover" ${current==='cover'?'selected':''}>Preencher moldura · recorta as bordas</option></select></label><p class="op-hint">O token continua sendo exibido inteiro.</p>`,ok:{label:'Aplicar',callback:(_e,_b,app)=>app.element.querySelector('form').elements.fit.value}});
      if(fit)await this.actor.setFlag('oprpg-native','portraitFit',fit);return;
    }
    if(choice==='art'){
      if(!this.actor.isOwner)throw new Error('Sem permissão.');
      return new foundry.applications.apps.FilePicker.implementation({type:'image',current:this.actor.system.appearance.wallpaper,callback:path=>this.actor.update({'system.appearance.wallpaper':path})}).render({force:true});
    }
    if(choice==='rules')return openRulePanel(this.actor,{sheetSession:issueSheetDialogSession()});
  }),
  configureReferenceTraits:guarded(async function(){
    if(!this.actor.isOwner)throw new Error('Sem permissão.');
    const system=this.actor.system;
    const choice=await prompt({window:{title:'Características para consulta'},content:`<label>Tamanho<select name="size">${Object.entries({tiny:'Minúsculo',small:'Pequeno',medium:'Médio',large:'Grande',huge:'Enorme',immense:'Imenso'}).map(([key,label])=>`<option value="${key}" ${system.environment.sizeCategory===key?'selected':''}>${label}</option>`).join('')}</select></label><label>Sentidos<input name="senses" value="${esc(system.referenceTraits?.senses)}"></label><label>Idiomas<input name="languages" value="${esc(system.referenceTraits?.languages)}"></label><p class="op-hint">Sentidos e idiomas são anotações de consulta. Registre aqui os benefícios confirmados na fonte.</p>`,ok:{label:'Salvar',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return {'system.environment.sizeCategory':f.size.value,'system.referenceTraits.senses':f.senses.value.trim(),'system.referenceTraits.languages':f.languages.value.trim()};}}});
    if(choice)await this.actor.update(choice);
  }),
  openRulesPanel:guarded(function(){return openRulePanel(this.actor,{sheetSession:issueSheetDialogSession()});}),
  openCombatPanel:guarded(async function(){
    if(!this.actor.isOwner)throw new Error('Sem permissão.');
    const context=combatContext(game.combat,this.actor),stored=this.actor.system.combat.state;
    const state=context?.ownEpoch===stored.ownEpoch?stored:{};
    const choice=await prompt({window:{title:'Ações do turno'},content:`<fieldset class="op-choice"><legend>Reservas atuais</legend><div class="op-status-grid">${[['Ação',state.actionUsed],['Poderosa',state.powerfulUsed],['Bônus',state.bonusUsed],['Reação',state.reactionUsed]].map(([name,used])=>`<span>${name}: <strong>${used?'usada':'disponível'}</strong></span>`).join('')}</div></fieldset><fieldset class="op-choice"><legend>Ação comum</legend><label>Atividade<select name="action">${Object.entries(COMMON_ACTIONS).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label><label class="op-checkbox"><input type="checkbox" name="bonus"> Usar como bônus (exige benefício ativo)</label><label class="op-checkbox"><input type="checkbox" name="blessing"> Usar ação adicional da Bênção do Mar</label><label class="op-checkbox"><input type="checkbox" name="diable"> Usar ação bônus / reação adicional de Diable Jambe</label><label>Gatilho para preparar<input name="trigger" value="${esc(state.readyTrigger)}"></label><p class="op-hint">Ataques e técnicas usam o botão de uso de seus itens. Ajudar, procurar e influenciar registram a ação; seus alvos e testes dependem da cena. Técnicas preparadas precisam também de PP, ação poderosa e concentração.</p></fieldset>`,ok:{label:'Registrar ação',callback:(_e,_b,app)=>{const form=app.element.querySelector('form').elements;return {action:form.action.value,useBonus:form.bonus.checked,useBlessing:form.blessing.checked,useDiableCredit:form.diable.checked,trigger:form.trigger.value};}}});
    if(choice)await performCommonAction(this.actor,choice);
  }),
  correctCombatCounters:guarded(async function(){
    if(!game.user.isGM||!this.actor.isOwner)throw new Error('O Narrador corrige as reservas.');
    const context=combatContext(game.combat,this.actor),stored=this.actor.system.combat.state;
    const state=context?.ownEpoch===stored.ownEpoch?stored:{};
    const flags={actionUsed:'Ação usada',powerfulUsed:'Ação poderosa usada',bonusUsed:'Ação bônus usada',reactionUsed:'Reação usada',dodging:'Esquiva ativa'};
    const choice=await prompt({window:{title:'Corrigir reservas do turno'},content:`<p>Use para corrigir registros ou uma exceção decidida na mesa. PP, munição, dano e efeitos já aplicados são preservados.</p>${Object.entries(flags).map(([key,label])=>`<label class="op-checkbox"><input type="checkbox" name="${key}" ${state[key]?'checked':''}>${label}</label>`).join('')}<div class="op-pair"><label>Ataques restantes<input name="attacksRemaining" type="number" min="0" step="1" value="${state.attacksRemaining??0}"></label><label>Disparadas registradas<input name="dashes" type="number" min="0" step="1" value="${state.dashes??0}"></label></div><label>Motivo da correção<input name="reason" required></label>`,ok:{label:'Aplicar correção',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return {reason:f.reason.value,values:{...Object.fromEntries(Object.keys(flags).map(key=>[key,f.namedItem(key).checked])),attacksRemaining:Number(f.attacksRemaining.value),dashes:Number(f.dashes.value)}};}}});
    if(choice)await correctCombatCounters(this.actor,choice);
  }),
  configureMovement:guarded(async function(){
    if(!this.actor.isOwner)throw new Error('Sem permissão.');
    const raw=this.actor.toObject().system.movement;
    const choice=await prompt({window:{title:'Configurar deslocamentos'},content:`<fieldset class="op-choice"><legend>Valores base em metros</legend><label class="op-checkbox"><input name="automatic" type="checkbox" ${raw.automatic!==false?'checked':''}> Caminhada automática pela espécie</label><p>Caminhada calculada agora: ${this.actor.system.movementModes.distance} m.</p><div class="op-pair">${Object.entries(modes).map(([key,label])=>`<label>${label}<input type="number" name="${key}" min="0" step="any" value="${raw[key]??0}"></label>`).join('')}</div><p class="op-hint">Desmarque a caminhada automática para usar o valor base editado abaixo. Benefícios e condições continuam sendo calculados sobre a base escolhida.</p></fieldset><fieldset class="op-choice"><legend>Ambiente</legend>${[['submerged','Completamente submerso'],['aquatic','Criatura aquática por outra origem'],['breathesUnderwater','Respira debaixo da água']].map(([key,label])=>`<label class="op-checkbox"><input name="env-${key}" type="checkbox" ${this.actor.system.environment?.[key]?'checked':''}>${label}</label>`).join('')}<p class="op-hint">Povo do Mar e sua ancestralidade aquática são reconhecidos pela origem. A respiração ainda precisa ser conferida ao sofrer dano.</p></fieldset>`,ok:{label:'Salvar',callback:(_e,_b,app)=>Object.fromEntries([['system.movement.automatic',app.element.querySelector('form').elements.automatic.checked],...Object.keys(modes).map(key=>[`system.movement.${key}`,Number(app.element.querySelector('form').elements.namedItem(key).value)]),...['submerged','aquatic','breathesUnderwater'].map(key=>[`system.environment.${key}`,app.element.querySelector('form').elements.namedItem(`env-${key}`).checked])])}});
    if(choice)await this.actor.update(choice);
  }),
  openMovementPanel:guarded(async function(){
    if(!this.actor.isOwner)throw new Error('Sem permissão.');
    const speeds=movementSpeeds(this.actor.system,[...this.actor.items],this.actor.statuses);
    const context=combatContext(game.combat,this.actor),state=this.actor.system.combat.state;
    const counters=Object.fromEntries(Object.keys(modes).map(mode=>[mode,movementCounter(state,{context,speeds,mode})]));
    const choice=await prompt({window:{title:'Deslocamento do turno'},content:`<fieldset class="op-choice"><legend>Contador de movimento</legend><p>Gasto: <strong>${counters.distance.spent} m</strong> · Disparadas: <strong>${counters.distance.dashes}</strong></p><p>${Object.entries(modes).map(([key,label])=>`${label}: ${counters[key].maximum} m no turno (${counters[key].remaining} m restantes)`).join('<br>')}</p><label>Modo<select name="mode">${Object.entries(modes).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label><label>Disparadas usadas (informadas pelo jogador)<input name="dashes" type="number" min="0" step="1" value="${counters.distance.dashes}"></label><label>Operação<select name="operation"><option value="add">Somar gasto informado</option><option value="replace">Corrigir o total gasto</option><option value="rules">Calcular custo detalhado / levantar</option></select></label><label>Metros (gasto informado ou distância no cálculo detalhado)<input name="distance" type="number" min="0" step="any" value="1.5"></label><details><summary>Opções do cálculo detalhado</summary><label class="op-checkbox"><input name="difficult" type="checkbox"> Terreno difícil</label><label class="op-checkbox"><input name="stand" type="checkbox"> Levantar do chão</label></details><p class="op-hint">O contador apenas registra o gasto e avisa quando excede o máximo. Corrigir o total não repete dano ou efeitos. Informe quantas Disparadas usou para aumentar o máximo; a ficha não controla suas ações. O cálculo detalhado é opcional e inclui rastejar, terreno e levantar; este painel não move o token.</p></fieldset>`,ok:{label:'Registrar',callback:(_e,_b,app)=>{const form=app.element.querySelector('form').elements;return {mode:form.mode.value,operation:form.operation.value,dashes:Number(form.dashes.value),distance:Number(form.distance.value),difficult:form.difficult.checked,stand:form.stand.checked};}}});
    if(choice){
      const plan=choice.operation==='rules'?await recordMovement(this.actor,choice):await trackMovement(this.actor,{mode:choice.mode,amount:choice.distance,dashes:choice.dashes,replace:choice.operation==='replace'});
      if(plan.exceeded)ui.notifications.warn('Gasto registrado acima do máximo. Confira a exceção com o Narrador.');
      else ui.notifications.info(`${plan.remaining} m restantes nesse modo.`);
    }
  }),
  configureProficienciesSection:guarded(async function(_event,target){
    if(!this.actor.isOwner)throw new Error('Sem permissão.');
    const section=target?.dataset?.section;
    const data=collectProficiencyAndResistanceData(this.actor);
    const widePrompt=options=>nativePrompt({...options,classes:['oprpg-native','op-dialog','op-flow'],position:{width:680}});

    if(section==='weapons'){
      const cat=data.weapons;
      const knownKeys=new Set([...WEAPON_CATEGORIES,...WEAPON_CATALOG_GROUPS.flatMap(g=>g.items)].map(normalizeProficiencyKey));
      const customInitial=cat.manualList.filter(v=>!knownKeys.has(normalizeProficiencyKey(v))).join(', ');
      const autoEntries=[...cat.autoMap.values()].map(e=>({label:e.label,text:e.sources.length?`${e.label} (${e.sources.join(', ')})`:e.label})).sort((a,b)=>ptBR.compare(a.label,b.label));
      const renderWeapon=label=>{
        const key=normalizeProficiencyKey(label);
        const isManual=cat.manualSet.has(key);
        return renderChecklistItem({name:'weapon',value:label,label,checked:isManual,autoEntry:cat.autoMap.get(key),isManual});
      };
      const content=`${renderAutoNotice(autoEntries)}
        <fieldset class="op-choice"><legend>Categorias e grupos</legend><div class="op-checklist-grid">${WEAPON_CATEGORIES.map(renderWeapon).join('')}</div></fieldset>
        <fieldset class="op-choice"><legend>Armas específicas</legend><div class="op-checklist-scroll">${WEAPON_CATALOG_GROUPS.map(g=>`<h4 class="op-checklist-subhead">${esc(g.label)}</h4><div class="op-checklist-grid op-checklist-grid--three">${g.items.map(renderWeapon).join('')}</div>`).join('')}</div></fieldset>
        <label>Outras armas personalizadas (separadas por vírgula)<input name="customWeapons" value="${esc(customInitial)}" placeholder="Ex.: Espada Longa, Lança Especial"></label>
        <p class="op-hint">Armas e categorias marcadas aqui são salvas na ficha e concedem bônus de proficiência nos ataques.</p>`;
      const choice=await widePrompt({window:{title:'Proficiências · Armas'},content,ok:{label:'Salvar',callback:(_e,_b,app)=>{
        const form=app.element.querySelector('form');
        const checked=[...form.querySelectorAll('input[name="weapon"]:checked:not(:disabled)')].map(el=>el.value);
        const custom=parseCustomEntries(form.elements.customWeapons?.value);
        const seen=new Set(),merged=[];
        for(const v of [...checked,...custom]){const k=normalizeProficiencyKey(v);if(k&&!seen.has(k)){seen.add(k);merged.push(v);}}
        return {'system.referenceTraits.weapons':merged};
      }}});
      if(choice)await this.actor.update(choice);
      return;
    }

    if(section==='tools'){
      const cat=data.tools;
      const knownKeys=new Set([...PROFESSION_TOOL_PROFICIENCIES,...COMMON_TOOL_PROFICIENCIES].map(normalizeProficiencyKey));
      const customInitial=cat.manualList.filter(v=>!knownKeys.has(normalizeProficiencyKey(v))).join(', ');
      const autoEntries=[...cat.autoMap.values()].map(e=>({label:e.label,text:e.sources.length?`${e.label} (${e.sources.join(', ')})`:e.label})).sort((a,b)=>ptBR.compare(a.label,b.label));
      const renderTool=label=>{
        const key=normalizeProficiencyKey(label);
        const isManual=cat.manualSet.has(key);
        return renderChecklistItem({name:'tool',value:label,label,checked:isManual,autoEntry:cat.autoMap.get(key),isManual});
      };
      const content=`${renderAutoNotice(autoEntries)}
        <fieldset class="op-choice"><legend>Ferramentas de profissão</legend><div class="op-checklist-scroll"><div class="op-checklist-grid">${PROFESSION_TOOL_PROFICIENCIES.map(renderTool).join('')}</div></div></fieldset>
        <fieldset class="op-choice"><legend>Kits e instrumentos comuns</legend><div class="op-checklist-grid">${COMMON_TOOL_PROFICIENCIES.map(renderTool).join('')}</div></fieldset>
        <label>Outras ferramentas personalizadas (separadas por vírgula)<input name="customTools" value="${esc(customInitial)}" placeholder="Ex.: Ferramentas de Cartógrafo"></label>
        <p class="op-hint">As ferramentas das profissões aprendidas são marcadas automaticamente.</p>`;
      const choice=await widePrompt({window:{title:'Proficiências · Ferramentas'},content,ok:{label:'Salvar',callback:(_e,_b,app)=>{
        const form=app.element.querySelector('form');
        const checked=[...form.querySelectorAll('input[name="tool"]:checked:not(:disabled)')].map(el=>el.value);
        const custom=parseCustomEntries(form.elements.customTools?.value);
        const seen=new Set(),merged=[];
        for(const v of [...checked,...custom]){const k=normalizeProficiencyKey(v);if(k&&!seen.has(k)){seen.add(k);merged.push(v);}}
        return {'system.referenceTraits.tools':merged};
      }}});
      if(choice)await this.actor.update(choice);
      return;
    }

    if(section==='resistances'){
      const cat=data.resistances;
      const autoEntries=[...cat.autoMap.values()].map(e=>({label:e.label,text:e.sources.length?`${e.label} (${e.sources.join(', ')})`:e.label})).sort((a,b)=>ptBR.compare(a.label,b.label));
      const content=`${renderAutoNotice(autoEntries)}
        <fieldset class="op-choice"><legend>Resistências a tipos de dano</legend><div class="op-checklist-grid op-checklist-grid--three">${sortedEntries(DAMAGE_TYPES).map(([id,label])=>{
          const isManual=cat.manualSet.has(id);
          return renderChecklistItem({name:'resistance',value:id,label,checked:isManual,autoEntry:cat.autoMap.get(id),isManual});
        }).join('')}</div></fieldset>
        <p class="op-hint">Resistências marcadas aqui reduzem o dano recebido automaticamente no combate.</p>`;
      const choice=await widePrompt({window:{title:'Resistências a Dano'},content,ok:{label:'Salvar',callback:(_e,_b,app)=>{
        const form=app.element.querySelector('form');
        const checked=[...form.querySelectorAll('input[name="resistance"]:checked:not(:disabled)')].map(el=>el.value);
        return {'system.damageMitigation.resistances':[...new Set(checked)]};
      }}});
      if(choice)await this.actor.update(choice);
      return;
    }

    if(section==='immunities'){
      const dmg=data.damageImmunities;
      const cond=data.conditionImmunities;
      const autoEntries=[
        ...[...dmg.autoMap.values()].map(e=>({label:e.label,text:e.sources.length?`${e.label} (${e.sources.join(', ')})`:e.label})),
        ...[...cond.autoMap.values()].map(e=>({label:e.label,text:e.sources.length?`${e.label} (${e.sources.join(', ')})`:e.label}))
      ].sort((a,b)=>ptBR.compare(a.label,b.label));
      const content=`${renderAutoNotice(autoEntries)}
        <fieldset class="op-choice"><legend>Imunidades a tipos de dano</legend><div class="op-checklist-grid op-checklist-grid--three">${sortedEntries(DAMAGE_TYPES).map(([id,label])=>{
          const isManual=dmg.manualSet.has(id);
          return renderChecklistItem({name:'dmgImmunity',value:id,label,checked:isManual,autoEntry:dmg.autoMap.get(id),isManual});
        }).join('')}</div></fieldset>
        <fieldset class="op-choice"><legend>Imunidades a condições</legend><div class="op-checklist-scroll"><div class="op-checklist-grid op-checklist-grid--three">${sortedEntries(CONDITION_IMMUNITY_MAP).map(([id,label])=>{
          const isManual=cond.manualSet.has(id);
          return renderChecklistItem({name:'condImmunity',value:id,label,checked:isManual,autoEntry:cond.autoMap.get(id),isManual});
        }).join('')}</div></div></fieldset>
        <p class="op-hint">Imunidades marcadas aqui anulam o dano e bloqueiam a aplicação automática das condições correspondentes.</p>`;
      const choice=await widePrompt({window:{title:'Imunidades · Dano e Condições'},content,ok:{label:'Salvar',callback:(_e,_b,app)=>{
        const form=app.element.querySelector('form');
        const damage=[...form.querySelectorAll('input[name="dmgImmunity"]:checked:not(:disabled)')].map(el=>el.value);
        const conditions=[...form.querySelectorAll('input[name="condImmunity"]:checked:not(:disabled)')].map(el=>el.value);
        return {'system.damageMitigation.immunities':[...new Set(damage)],'system.damageMitigation.conditionImmunities':[...new Set(conditions)]};
      }}});
      if(choice)await this.actor.update(choice);
      return;
    }

    if(section==='senses'){
      const s=data.senses;
      const autoEntries=[
        ...RANGED_SENSES.filter(def=>s.autoRanged.has(def.id)).map(def=>{
          const entry=s.autoRanged.get(def.id);
          return {label:def.label,text:`${def.label} ${formatMeters(entry.meters)} (${entry.sources.join(', ')})`};
        }),
        ...KEEN_SENSES.filter(def=>s.autoKeen.has(def.id)).map(def=>{
          const entry=s.autoKeen.get(def.id);
          return {label:def.label,text:`${def.label} (${entry.sources.join(', ')})`};
        })
      ].sort((a,b)=>ptBR.compare(a.label,b.label));
      const meterOptions=SENSE_METER_PRESETS.map(v=>`<option value="${v}">${esc(formatMeters(v))}</option>`).join('');
      const rangedRows=RANGED_SENSES.map(def=>{
        const manualVal=Number(s.manualConfig[def.id]??0)||0;
        const autoEntry=s.autoRanged.get(def.id);
        const checked=manualVal>0;
        const badge=autoEntry?`<span class="op-checklist-badge" title="${esc(`Concedido por: ${autoEntry.sources.join(', ')}`)}">Auto: ${esc(formatMeters(autoEntry.meters))}</span>`:'';
        return `<div class="op-sense-row">
          <label class="op-checkbox"><input type="checkbox" name="senseEnabled-${def.id}" data-sense-toggle="${def.id}" data-default-meters="${def.defaultMeters}" ${checked?'checked':''}><span>${esc(def.label)}${badge}</span></label>
          <div class="op-sense-meters"><input type="number" name="senseMeters-${def.id}" data-sense-meters="${def.id}" list="op-sense-meters" min="0" step="0.5" value="${checked?manualVal:''}" placeholder="${autoEntry?autoEntry.meters:def.defaultMeters}" ${checked?'':'disabled'}><span>m</span></div>
        </div>`;
      }).join('');
      const keenItems=KEEN_SENSES.map(def=>{
        const isManual=Boolean(s.manualConfig[def.id]);
        return renderChecklistItem({name:`senseKeen-${def.id}`,value:'1',label:def.label,checked:isManual,autoEntry:s.autoKeen.get(def.id),isManual});
      }).join('');
      const content=`${renderAutoNotice(autoEntries)}
        <datalist id="op-sense-meters">${meterOptions}</datalist>
        <fieldset class="op-choice"><legend>Sentidos com alcance (em metros)</legend><div class="op-sense-list">${rangedRows}</div></fieldset>
        <fieldset class="op-choice"><legend>Sentidos aguçados</legend><div class="op-checklist-grid op-checklist-grid--three">${keenItems}</div></fieldset>
        <label>Outros sentidos / anotações (opcional)<input name="customSenses" value="${esc(s.customText)}" placeholder="Ex.: Sentir vibrações na água 30 m"></label>
        <p class="op-hint">Quando um sentido automático e um manual estiverem ativos, o maior alcance prevalece.</p>`;
      const choice=await widePrompt({
        window:{title:'Sentidos'},
        content,
        render:(_e,app)=>{
          for(const toggle of app.element.querySelectorAll('[data-sense-toggle]')){
            const id=toggle.dataset.senseToggle;
            const input=app.element.querySelector(`[data-sense-meters="${id}"]`);
            if(!input)continue;
            toggle.addEventListener('change',()=>{
              input.disabled=!toggle.checked;
              if(toggle.checked){
                if(!input.value||Number(input.value)<=0)input.value=toggle.dataset.defaultMeters;
                input.focus();
                input.select?.();
              }else{
                input.value='';
              }
            });
          }
        },
        ok:{label:'Salvar',callback:(_e,_b,app)=>{
          const form=app.element.querySelector('form');
          const sensesConfig={};
          for(const def of RANGED_SENSES){
            const enabled=Boolean(form.elements.namedItem(`senseEnabled-${def.id}`)?.checked);
            const rawVal=form.elements.namedItem(`senseMeters-${def.id}`)?.value;
            sensesConfig[def.id]=enabled?Math.max(0,Number(rawVal||def.defaultMeters)||0):0;
          }
          for(const def of KEEN_SENSES){
            const el=form.elements.namedItem(`senseKeen-${def.id}`);
            sensesConfig[def.id]=Boolean(el?.checked&&!el.disabled);
          }
          return {
            'system.referenceTraits.sensesConfig':sensesConfig,
            'system.referenceTraits.senses':form.elements.customSenses?.value.trim()??''
          };
        }}
      });
      if(choice)await this.actor.update(choice);
      return;
    }

    throw new Error('Seção de proficiências inválida.');
  }),
  configureMitigation:guarded(async function(){
    if(!this.actor.isOwner)throw new Error('Sem permissão.');
    const source=this.actor.toObject().system.damageMitigation;
    const keys=['resistances','vulnerabilities','immunities'];
    const choice=await prompt({window:{title:'Defesas contra dano'},content:`<div class="op-three-col">${[['resistances','Resistências'],['vulnerabilities','Vulnerabilidades'],['immunities','Imunidades']].map(([key,label])=>`<fieldset class="op-choice"><legend>${label}</legend>${Object.entries(DAMAGE_TYPES).map(([id,name])=>`<label class="op-checkbox"><input name="${key}-${id}" type="checkbox" ${(source[key]??[]).includes(id)?'checked':''}>${name}</label>`).join('')}</fieldset>`).join('')}</div>`,ok:{label:'Salvar',callback:(_e,_b,app)=>Object.fromEntries(keys.map(key=>[`system.damageMitigation.${key}`,Object.keys(DAMAGE_TYPES).filter(id=>app.element.querySelector('form').elements.namedItem(`${key}-${id}`).checked)]))}});
    if(choice)await this.actor.update(choice);
  })
};

