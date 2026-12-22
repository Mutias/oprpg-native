import {swordsmanLevel,swordsmanWielded,swordsmanAura,swordsmanLearned,swordsmanState,swordsmanEffect,swordTechnique,stolenSwordTechnique,swordsmanGrip} from './swordsman-rules.mjs';
import {combatContext} from './combat-rules.mjs';
const apogeeField=(actor,item,activity,selected='double')=>{
 if(swordsmanLevel(actor.system)<15||item.type!=='technique'||!swordTechnique(item,activity)||/toque/i.test(activity.range??'')||!/\d/.test(activity.range??''))return '';
 const options=[['double','Dobrar'],['normal','Manter'],['short','Reduzir para até 3 m']];
 return '<label>Alcance de Apogeu<select name="sword-apogeeRange">'+options.map(([key,label])=>'<option value="'+key+'"'+(selected===key?' selected':'')+'>'+label+'</option>').join('')+'</select></label>';
};
const esc=value=>foundry.utils.escapeHTML(String(value??''));
const fieldOf=(fields,name)=>fields?.namedItem?.(name)??fields?.[name]??null;
const check=(name,label,checked=false,disabled=false)=>`<label class="op-checkbox"><input type="checkbox" name="sword-${name}" ${checked?'checked':''}${disabled?' disabled':''}> ${label}</label>`;
export function hasSwordTechniqueModifications(item,selected=null){
 const actor=item?.actor,level=swordsmanLevel(actor?.system);
 const activity=selected?.activity??item?.system?.activity;
 return Boolean(level&&swordTechnique(item,activity)&&(level>=10||swordsmanWielded(actor).length>1||swordsmanAura(actor,'dragao')||swordsmanAura(actor,'leao')||selected?.resolution?.swordsmanShield));
}
export function swordTechniqueModFields(item,selected=null,options={}){
 if(!hasSwordTechniqueModifications(item,selected))return '';
 const actor=item.actor,level=swordsmanLevel(actor.system);
 const activity=selected?.activity??item.system.activity;
 const resolution=selected?.resolution??item.system.resolution??{};
 const wielded=swordsmanWielded(actor),state=swordsmanState(actor),saved=options?.swordsman??{};
 const demonActive=Boolean(swordsmanEffect(actor,'demon'));
 const canDemonic=['attack','save'].includes(resolution.kind);
 const demonFormCovers=demonActive&&['slashing','piercing'].includes(resolution.damageType);
 const highlight=[];
 if(level>=14&&canDemonic){
  highlight.push(check('demonic',demonFormCovers?'Aura Demoníaca pontual (+2 PP) · já concedida pela forma ativa':'Aura Demoníaca pontual (+2 PP) · vantagem no ataque e desvantagem na salvaguarda',!demonFormCovers&&Boolean(saved.demonic),demonFormCovers));
  if(demonActive)highlight.push(`<p class="op-tech-mod-note op-tech-mod-badge">${demonFormCovers?'Forma Aura Demoníaca ativa · vantagem no ataque e desvantagem na salvaguarda já concedidas sem custo extra.':'Forma Aura Demoníaca ativa (+1d10; em dano não Cortante/Perfurante, marque acima para aplicar vantagem/desvantagem por +2 PP).'}</p>`);
 }else if(demonActive){
  highlight.push('<p class="op-tech-mod-note op-tech-mod-badge">Forma Aura Demoníaca ativa.</p>');
 }
 const grade=activity.swordsmanGrade??item.system.grade;
 if(swordsmanAura(actor,'dragao')&&item.type==='technique'&&['attack','save'].includes(resolution.kind)){
  if(grade<=4)highlight.push(check('dragon',`Aura do Dragão · dano máximo (${(state.dragonUses??0)===0?1:2} nível(is) de exaustão)`,Boolean(saved.dragon)));
  else highlight.push(`<p class="op-tech-mod-note">Aura do Dragão: exige técnica até 4º grau (atual: ${esc(grade)}º grau).</p>`);
 }
 if(swordsmanAura(actor,'leao')&&['attack','save'].includes(resolution.kind)){
  const lionRemaining=actor.system?.resources?.find(r=>r.id==='espadachim:lion')?.value??3;
  const lionMode=saved.lionMode??'all';
  highlight.push(check('lion',`Aura do Leão · converter dano para Psíquico (${lionRemaining}/3 usos por descanso longo)`,lionRemaining>0&&Boolean(saved.lion),lionRemaining<=0));
  highlight.push(`<label>Conversão da Aura do Leão<select name="sword-lionMode"${lionRemaining<=0?' disabled':''}><option value="all" ${lionMode==='all'?'selected':''}>Todo o dano</option><option value="partial" ${lionMode==='partial'?'selected':''}>Parte do dano · informar parcela ao aplicar</option></select></label>`);
 }
 const extras=[apogeeField(actor,item,activity,saved.apogeeRange)].filter(Boolean);
 if(level>=10&&item.type==='technique'&&Boolean(activity.damageFormula?.trim())&&!stolenSwordTechnique(item)){
  const extraRemaining=actor.system?.resources?.find(r=>r.id==='espadachim:own-extra')?.value??3;
  const bonusDice=Math.floor((actor.system?.proficiency?.bonus??2)/2);
  extras.push(check('extraDice',`Dados adicionais (nv. 10) · +${bonusDice} dado(s) próprio(s) (${extraRemaining}/3 usos por descanso longo)`,extraRemaining>0&&Boolean(saved.extraDice),extraRemaining<=0));
 }
 if(stolenSwordTechnique(item)&&activity.activation==='powerful'){
  const swiftRemaining=actor.system?.resources?.find(r=>r.id==='espadachim:stolen-swift')?.value??1;
  extras.push(check('swift',`Técnica Roubada rápida · executar como Ação Bônus (${swiftRemaining}/1 uso por descanso longo)`,swiftRemaining>0&&Boolean(saved.swift),swiftRemaining<=0));
 }
 if(wielded.length>0){
  const chosenWeaponId=wielded.some(entry=>entry.item.id===saved.weaponId)?saved.weaponId:wielded[0].item.id;
  extras.push(`<label>Arma usada na técnica<select name="sword-weaponId" required>${wielded.map(entry=>`<option value="${esc(entry.item.id)}" ${chosenWeaponId===entry.item.id?'selected':''}>${esc(entry.item.name)}</option>`).join('')}</select></label>`);
 }else{
  extras.push('<p class="op-tech-mod-note">Nenhuma arma cortante empunhada no momento.</p>');
 }
 if(resolution.swordsmanShield){
  const incoming=[...(globalThis.game?.actors??[])].filter(value=>value!==actor).map(value=>({actor:value,operation:value.getFlag?.('oprpg-native','lastActivity')})).filter(value=>value.operation&&!value.operation.prepared&&(value.operation.attack||value.operation.resolution?.kind==='save'));
  const defenseAgainst=saved.defenseAgainst??'manual';
  extras.push(`<label>Atividade recebida<select name="sword-defenseAgainst"><option value="manual" ${defenseAgainst==='manual'?'selected':''}>Ataque rolado manualmente · conferir com o Narrador</option>${incoming.map(value=>`<option value="${esc(value.operation.requestId)}" ${defenseAgainst===value.operation.requestId?'selected':''}>${esc(value.actor.name)} · ${esc(value.actor.items?.find?.(entry=>entry.uuid===value.operation.itemUUID)?.name??'Atividade')}</option>`).join('')}</select></label>`);
  if(resolution.swordsmanShield==='kiri'){
   const shieldDice=Math.max(0,Math.min(8,Number(saved.shieldDice)||0));
   extras.push(`<label>Kiri Shigure · d8 adicionais (+1 PP por dado)<input type="number" name="sword-shieldDice" min="0" max="8" step="1" value="${shieldDice}" required></label>`);
  }
  extras.push(`<p class="op-tech-mod-note">Proteção: ${esc(resolution.swordsmanProtectionRange??activity.range)}.</p>`);
 }
 const highlightBlock=highlight.length?`<div class="op-tech-mod-highlight">${highlight.join('')}</div>`:'';
 return `<fieldset class="op-choice op-tech-mod-group" data-op-tech-mod="swordsman"><legend>Espadachim · Nível ${level}</legend>${highlightBlock}${extras.join('')}</fieldset>`;
}
export function swordTechniqueExtraCost(swordsmanOptions={}){
 return (swordsmanOptions?.demonic?2:0)+Math.max(0,Number(swordsmanOptions?.shieldDice)||0);
}
export function readSwordTechniqueMod(fields,fallback={}){
 return {...fallback,...readSwordActivity(fields)};
}
export function swordActivityFields(item,selected,options={}){
 const actor=item.actor,level=swordsmanLevel(actor.system);if(!level)return '';
 const wielded=swordsmanWielded(actor),technique=swordTechnique(item,selected.activity),common=item.type==='weapon'&&wielded.some(entry=>entry.item.id===item.id),state=swordsmanState(actor);let fields='';
 fields+=apogeeField(actor,item,selected.activity,options.swordsman?.apogeeRange);
 const context=combatContext(globalThis.game?.combat,actor);
 if(technique)fields+=`<label>Arma usada na técnica<select name="sword-weaponId" required>${wielded.length>1?'<option value="">Escolha a arma</option>':''}${wielded.map(entry=>`<option value="${esc(entry.item.id)}" ${options.swordsman?.weaponId===entry.item.id?'selected':''}>${esc(entry.item.name)}</option>`).join('')}</select></label>`;
 if(common){const modes=[['normal','Ataque normal']];if(swordsmanGrip(actor,item,'gentle'))modes.push(['rapidez','Rapidez · ataque com ação bônus']);if(context?.isOwnTurn&&state.impetusReadyTurn===context.ownEpoch&&state.impetusTurn!==context.ownEpoch&&swordsmanGrip(actor,item,'strong'))modes.push(['impeto','Ímpeto · após crítico, uma vez no próprio turno']);if(swordsmanLearned(actor,'contra-atacar'))modes.push(['counter','Contra-Atacar · reação, antes do ataque recebido']);if(swordsmanAura(actor,'tigre'))modes.push(['tiger','Caçada Selvagem · reação contra inimigo fugindo']);fields+=`<label>Forma de ataque<select name="sword-attackMode">${modes.map(([id,label])=>`<option value="${id}" ${options.swordsman?.attackMode===id?'selected':''}>${label}</option>`).join('')}</select></label>`;if(level>=8)fields+=check('opening','Ativar Leitura de Aberturas se este ataque errar',true);}
 if(technique&&item.type==='technique'&&['attack','save'].includes(selected.resolution.kind)){
  if(level>=10&&!stolenSwordTechnique(item))fields+=check('extraDice',`Adicionar ${Math.floor(actor.system.proficiency.bonus/2)} dados próprios · 3 usos por descanso longo`);
  if(swordsmanAura(actor,'dragao')&&(selected.activity.swordsmanGrade??item.system.grade)<=4)fields+=check('dragon',`Dragão · dano máximo; ${(state.dragonUses??0)===0?1:2} nível(is) de exaustão`);
  if(level>=14){const demonFormCovers=Boolean(swordsmanEffect(actor,'demon'))&&['slashing','piercing'].includes(selected.resolution.damageType);fields+=check('demonic',demonFormCovers?'Aura Demoníaca pontual (+2 PP) · já concedida pela forma ativa':'Aura Demoníaca pontual · +2 PP, vantagem no ataque e desvantagem na salvaguarda',false,demonFormCovers);}
  if(stolenSwordTechnique(item)&&selected.activity.activation==='powerful')fields+=check('swift','Executar como ação bônus · 1 uso por descanso longo');
 }
 if((common||technique)&&swordsmanAura(actor,'leao')&&['attack','save'].includes(selected.resolution.kind))fields+=check('lion','Aura do Rei · converter dano para Psíquico; 3 usos por descanso longo.')+'<label>Conversão de Leão<select name="sword-lionMode"><option value="all">Todo o dano</option><option value="partial">Parte do dano · informar parcela ao aplicar</option></select></label>';
 if(level>=2&&(common||technique)&&selected.activity.damageFormula&&['attack','save'].includes(selected.resolution.kind))fields+=`<label>Consciência Expandida · alvo material<select name="sword-objectMaterial"><option value="">Criatura / sem benefício</option>${[[2,'stone','Pedra / cedro'],[4,'iron','Ferro / carvalho'],[6,'steel','Aço / cerejeira'],[8,'tempered','Aço temperado / Adam']].filter(([minimum])=>level>=minimum).map(([,id,label])=>`<option value="${id}">${label} · dobrar dados</option>`).join('')}</select></label>`;
 if(selected.resolution.swordsmanShield){const incoming=[...(globalThis.game?.actors??[])].filter(value=>value!==actor).map(value=>({actor:value,operation:value.getFlag('oprpg-native','lastActivity')})).filter(value=>value.operation&&!value.operation.prepared&&(value.operation.attack||value.operation.resolution?.kind==='save'));fields+=`<label>Atividade recebida<select name="sword-defenseAgainst"><option value="manual">Ataque rolado manualmente · conferir com o Narrador</option>${incoming.map(value=>`<option value="${esc(value.operation.requestId)}">${esc(value.actor.name)} · ${esc(value.actor.items.find(item=>item.uuid===value.operation.itemUUID)?.name??'Atividade')}</option>`).join('')}</select></label>`;if(selected.resolution.swordsmanShield==='kiri')fields+='<label>Kiri Shigure · d8 adicionais (1 PP por dado)<input type="number" name="sword-shieldDice" min="0" max="8" value="0" required></label>';}
 if(state.honorReaction&&!state.honorReaction.used&&selected.activity.activation==='reaction')fields+=check('honorReaction','Usar a reação adicional de Honra');
 if(selected.resolution.swordsmanShield)fields+=`<p>Proteção: ${esc(selected.resolution.swordsmanProtectionRange??selected.activity.range)}.</p>`;
 return fields?`<details class="op-choice" open><summary>Espadachim</summary>${fields}</details>`:'';
}
export function readSwordActivity(fields){
 const result={};for(const key of ['extraDice','dragon','demonic','swift','lion','honorReaction'])result[key]=fieldOf(fields,'sword-'+key)?.checked??false;
 for(const key of ['weaponId','attackMode','defenseAgainst','objectMaterial','lionMode','apogeeRange']){const field=fieldOf(fields,'sword-'+key);if(field)result[key]=field.value;}
 for(const key of ['shieldDice']){const field=fieldOf(fields,'sword-'+key);if(field)result[key]=Number(field.value);}
 const opening=fieldOf(fields,'sword-opening');if(opening)result.opening=opening.checked;return result;
}
