import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {openRulePanel} from './rule-panel.mjs';
import {issueSheetDialogSession} from './chat-auth.mjs';
import {choiceCards} from './classic-dialogs.mjs';
import {COMMON_ACTIONS,performCommonAction,recordMovement,trackMovement,correctCombatCounters} from './action-services.mjs';
import {movementSpeeds,movementCounter} from './mechanics.mjs';
import {combatContext} from './combat-rules.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
const esc=value=>foundry.utils.escapeHTML(String(value??''));
const prompt=options=>nativePrompt({...options,classes:['oprpg-native','op-dialog','op-flow'],position:{width:640}});
const guarded=handler=>async function(...args){try{return await handler.apply(this,args);}catch(error){console.error('OP RPG',error);ui.notifications.error(error.message);}};
const modes={distance:'Caminhada',swimming:'Natação',climbing:'Escalada',flying:'Voo'};
export const expandedConfigurationActions={
  openSheetConfiguration:guarded(async function(){
    const choice=await navigationDialog('Configurações da ficha',[{id:'movement',name:'Deslocamentos'},{id:'mitigation',name:'Defesas contra dano'},{id:'traits',name:'Tamanho, sentidos e idiomas'},{id:'art',name:'Imagem do cabeçalho'},{id:'portrait',name:'Enquadramento do retrato'},{id:'rules',name:'Outras operações · avançado'}],'<p class="op-hint">Abra a configuração que deseja consultar ou ajustar.</p>');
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
  configureMitigation:guarded(async function(){
    if(!this.actor.isOwner)throw new Error('Sem permissão.');
    const source=this.actor.toObject().system.damageMitigation;
    const choice=await prompt({window:{title:'Defesas contra dano'},content:`<div class="op-three-col">${[['resistances','Resistências'],['vulnerabilities','Vulnerabilidades'],['immunities','Imunidades']].map(([key,label])=>`<fieldset class="op-choice"><legend>${label}</legend>${Object.entries(DAMAGE_TYPES).map(([id,name])=>`<label class="op-checkbox"><input name="${key}-${id}" type="checkbox" ${source[key].includes(id)?'checked':''}>${name}</label>`).join('')}</fieldset>`).join('')}</div>`,ok:{label:'Salvar',callback:(_e,_b,app)=>Object.fromEntries(Object.keys(source).map(key=>[`system.damageMitigation.${key}`,Object.keys(DAMAGE_TYPES).filter(id=>app.element.querySelector('form').elements.namedItem(`${key}-${id}`).checked)]))}});
    if(choice)await this.actor.update(choice);
  })
};

