import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {tokenFromSheetSession} from './chat-auth.mjs';
import {blacklegLevel,blacklegEffect,blacklegKick,blacklegState,blacklegPact,blacklegCredit,blacklegParageDice,blacklegExtraKicks,blacklegParryCounter,reviewedBlackleg} from './blackleg-rules.mjs';
import {performBlackleg} from './blackleg-services.mjs';
import {blacklegShootOptions,chooseBlacklegShoot,configureBlacklegFestival} from './blackleg-targets.mjs';
import {activityUseDialog} from './activity-use-ui.mjs';
import {combatContext} from './combat-rules.mjs';
const check=(name,label,checked=false)=>`<label class="op-checkbox"><input type="checkbox" name="${name}"${checked?' checked':''}> ${label}</label>`;
const fieldOf=(fields,name)=>fields?.namedItem?.(name)??fields?.[name]??null;
const hasBlacklegStrike=actor=>Boolean(actor?.items?.some?.(entry=>reviewedBlackleg(entry)&&entry.system?.identifier==='strike'));
function blacklegParryIncomingOptions(actor){
 return [...(game.actors??[])].filter(other=>other!==actor).map(other=>({actor:other,operation:other.getFlag?.('oprpg-native','lastActivity')})).filter(({operation})=>operation&&!operation.prepared&&(operation.attack||operation.resolution?.kind==='save'&&['strength','dexterity'].includes(operation.resolution.saveAttribute)));
}
export function hasBlacklegTechniqueModifications(item,selected=null){
 if(!item?.actor||!['technique','auxiliary'].includes(item.type))return false;
 const level=blacklegLevel(item.actor.system);
 if(!level)return false;
 const activity=selected?.activity??item.system?.activity??{};
 const resolution=selected?.resolution??item.system?.resolution??{};
 const isParry=Boolean(reviewedBlackleg(item)&&item.system?.identifier==='parry-shot'&&level>=6);
 const canStrike=Boolean(item.type==='technique'&&level>=12&&resolution.damageType==='bludgeoning'&&activity.damageFormula?.trim()&&hasBlacklegStrike(item.actor));
 const canCredit=Boolean(blacklegCredit(item.actor)&&(['bonus','reaction'].includes(activity.activation)||canStrike));
 return isParry||canStrike||canCredit;
}
export function blacklegTechniqueModFields(item,selected=null,options={}){
 if(!hasBlacklegTechniqueModifications(item,selected))return '';
 const actor=item.actor,level=blacklegLevel(actor.system);
 const activity=selected?.activity??item.system?.activity??{};
 const resolution=selected?.resolution??item.system?.resolution??{};
 const saved=options?.blackleg??{};
 const parts=[];
 const isParry=Boolean(reviewedBlackleg(item)&&item.system?.identifier==='parry-shot'&&level>=6);
 const canStrike=Boolean(item.type==='technique'&&level>=12&&resolution.damageType==='bludgeoning'&&activity.damageFormula?.trim()&&hasBlacklegStrike(actor));
 if(canStrike)parts.push(check('blacklegStrike','Strike · +5 dados próprios, +4 PP e ação bônus',Boolean(saved.strike)));
 if(isParry){
  const incoming=blacklegParryIncomingOptions(actor);
  const selectedAgainst=saved.against||'manual';
  const points=Number.isInteger(Number(saved.parryPoints))?Math.max(0,Math.min(6,Number(saved.parryPoints))):0;
  parts.push(`<label>Atividade recebida<select name="blacklegAgainst"><option value="manual"${selectedAgainst==='manual'?' selected':''}>Rolagem manual · conferir com o Narrador</option>${incoming.map(({actor:other,operation})=>`<option value="${foundry.utils.escapeHTML(operation.requestId)}"${selectedAgainst===operation.requestId?' selected':''}>${foundry.utils.escapeHTML(other.name)}</option>`).join('')}</select></label><label>PP adicionais · +2d8 por PP<input name="blacklegParryPoints" type="number" min="0" max="6" step="1" value="${points}" required></label>`);
 }
 if(blacklegCredit(actor)&&(['bonus','reaction'].includes(activity.activation)||canStrike)){
  const credit=saved.credit||'none';
  parts.push(`<label>Adicional de Diable Jambe<select name="blacklegCredit"><option value="none"${credit==='none'?' selected':''}>Preservar para depois</option><option value="activation"${credit==='activation'?' selected':''}>Pagar a ativação principal de bônus / reação</option><option value="upgrade"${credit==='upgrade'?' selected':''}>Pagar o bônus de Strike / intensificação de Ifrit</option></select></label>`);
 }
 return parts.length?`<fieldset class="op-choice op-tech-mod-group" data-op-tech-mod="blackleg"><legend>Black Leg</legend>${parts.join('')}</fieldset>`:'';
}
export function readBlacklegTechniqueMod(fields,fallback={}){
 const strikeField=fieldOf(fields,'blacklegStrike');
 const parryField=fieldOf(fields,'blacklegParryPoints');
 const againstField=fieldOf(fields,'blacklegAgainst');
 const creditField=fieldOf(fields,'blacklegCredit');
 const rawPoints=parryField?Number(parryField.value):(fallback?.parryPoints??0);
 const parryPoints=Number.isFinite(rawPoints)?Math.trunc(rawPoints):0;
 return {
  ...fallback,
  strike:strikeField?Boolean(strikeField.checked):Boolean(fallback?.strike),
  parryPoints,
  against:againstField?(againstField.value||'manual'):(fallback?.against??'manual'),
  credit:creditField?(creditField.value||'none'):(fallback?.credit??'none')
 };
}
export function validateBlacklegTechniqueMod(mod,_item,selected=null){
 const resolution=selected?.resolution??_item?.system?.resolution??{};
 if(resolution.blacklegParry){
  const points=mod?.parryPoints??0;
  if(!Number.isInteger(points)||points<0||points>6)throw new Error('Parry Shot permite de 0 a 6 PP adicionais.');
 }
 return true;
}
export async function blacklegDialog(actor,{feature=null,sheetSession=null}={}){
 if(!actor.isOwner)throw new Error('Sem permissão sobre esta ficha.');
 const mintToken=()=>tokenFromSheetSession(sheetSession);
 const level=blacklegLevel(actor.system),entries=[{id:'kick',name:'Chute · ataque comum desarmado'}];
 entries.push({id:'kicker',name:'Kicker · destruir objeto ou construção'});
 if(blacklegPact(actor)){entries.push({id:'pact',name:'Pacto Sagrado · criaturas que experimentaram minha vocação'},{id:'break-pact',name:'Pacto Sagrado · registrar quebra definitiva do voto'});}
 if(level>=3)entries.push({id:blacklegEffect(actor,'diable')?'end-diable':'diable',name:blacklegEffect(actor,'diable')?'Encerrar Diable / Ifrit Jambe':'Ativar Diable Jambe · sem ação · 1 minuto'});
 if(level>=5&&level<11)entries.push({id:'way',name:'Way of the Kick · ação bônus · chutes adicionais'});
 if(level>=10)entries.push({id:blacklegEffect(actor,'enfer')?'end-enfer':'enfer',name:blacklegEffect(actor,'enfer')?'Encerrar Enfer de Flammes · sem ação':'Ativar Enfer de Flammes · sem ação · 1 minuto'});
 if(level>=10)entries.push({id:'stealth',name:'Stealth Walk · sacrificar 9 m e ficar invisível'});
 if(level>=6)entries.push({id:'festival',name:'Kick Festival · ajustar condição do último chute'},{id:'parage',name:'Parage Shoot · criatura voluntária'});
 if(feature&&!['diable-jambe','enfer-de-flammes','way-of-the-kick','ifrit-jambe','overdrive','godspeed','pernas-fortes-maos-gentis','pacto-sagrado','shoot'].includes(feature)){
  const item=actor.items.find(item=>item.flags?.['oprpg-native']?.blacklegReviewed&&item.system.identifier===feature);if(item)return item.sheet.render({force:true});
 }
 const action=await navigationDialog('Black Leg',entries,'<p>Escolha a ação. Custos e limites são conferidos antes de aplicar os efeitos.</p>');if(!action)return null;
 if(action==='kick'){const item=actor.items.find(blacklegKick);if(!item)throw new Error('Chute não encontrado. Confira a progressão do estilo.');return activityUseDialog(item,{requestId:foundry.utils.randomID(),sheetToken:mintToken()});}
 if(action==='festival')return festivalDialog(actor);
 if(action==='parage')return parageDialog(actor,sheetSession);
 if(action.startsWith('end-'))return performBlackleg(actor,action,{sheetToken:mintToken()});
 let content=action==='diable'?`<p>Resistência a Fogo e dano extra por até 1 minuto. ${level>=19?'Diable tem usos ilimitados.':'Três usos por descanso longo.'}</p>`+(level>=15?check('ifrit','Adicionar Ifrit Jambe · consome também um uso de Ifrit'):''):action==='enfer'?'<p>Suspende seus turnos normais. Para interromper uma criatura, use Chute → Interromper na área. O Narrador confere a posição da esfera e os gatilhos no mapa.</p>':action==='stealth'?'<p>Sacrifica 9 m disponíveis, sem contar como distância percorrida para Kicker. A invisibilidade termina no próximo turno ou ao atacar, causar dano ou efeito contra uma criatura.</p>':'<p>'+ (level>=11?'Overdrive libera ':'Way of the Kick usa ação bônus e libera ')+(Math.floor(level/5)+(level>=11?2:0))+' chute(s) adicional(is). Use Chute → Adicional de Way of the Kick / Overdrive. A mesa acompanha as ações.</p>';
 if(action==='kicker')content=`<label>Tamanho<select name="size">${[[1,'small','Pequeno ou menor · sem custo / preparação'],[6,'medium','Médio · 1 PP'],[11,'large','Grande · 2 PP, 1 exaustão, 30 s'],[11,'huge','Enorme · 2 PP, 1 exaustão, 30 s'],[16,'immense','Imenso ou maior · 3 PP, 2 exaustão, 60 s']].filter(([minimum])=>level>=minimum).map(([,id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label><p>Resolva a preparação e a destruição no mapa com o Narrador. O uso desconta PP e exaustão.</p>`;
 if(action==='pact')content=`<label>Minha vocação<input name="vocation" maxlength="500" value="${foundry.utils.escapeHTML(blacklegState(actor).vocation??'')}"></label>`;
 if(action==='break-pact')content='<p>A perda de Pacto Sagrado é definitiva; Kicker permanece. Apenas a expertise da alternativa marcial pode mudar ao ganhar níveis.</p>'+check('confirmed','Remover definitivamente Pacto Sagrado desta ficha.');
 return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:entries.find(entry=>entry.id===action).name},content,ok:{label:action==='break-pact'?'Registrar perda definitiva':'Executar',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return performBlackleg(actor,action,{ifrit:f.ifrit?.checked??false,confirmed:f.confirmed?.checked??false,size:f.size?.value??'small',vocation:f.vocation?.value??'',sheetToken:mintToken()});}}});
}
function parageDialog(actor,sheetSession=null){
 const targets=game.actors.filter(value=>value.type!=='ship'),selected=[...(game.user.targets??[])].map(token=>token.actor).find(value=>value&&value.type!=='ship')??targets.find(value=>value!==actor)??actor;
 return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Parage Shoot · criatura voluntária'},content:`<label>Alvo voluntário<select name="target">${targets.map(value=>`<option value="${value.id}" ${value.id===selected.id?'selected':''}>${foundry.utils.escapeHTML(value.name)}</option>`).join('')}</select></label><label>Quantidade de d4 · nível ou ND do alvo<input name="dice" type="number" min="0" max="1000" step="1" value="${blacklegParageDice(selected)??''}" required></label><p>Dano Contundente. Para ND fracionário, informe a quantidade definida pela mesa. O Narrador registra a aparência e o defeito; o efeito pode ser encerrado no painel.</p>`,render:(_e,app)=>{const f=app.element.querySelector('form').elements;f.target.addEventListener('change',()=>{f.dice.value=blacklegParageDice(game.actors.get(f.target.value))??'';});},ok:{label:'Enviar Parage Shoot ao chat',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return performBlackleg(actor,'parage',{targetUUID:game.actors.get(f.target.value)?.uuid,parageDice:Number(f.dice.value),sheetToken:tokenFromSheetSession(sheetSession)});}}});
}
export function blacklegActivityFields(item,selected=null){
 const level=blacklegLevel(item.actor.system);
 if(!level)return '';
 let fields='';
 const state=blacklegState(item.actor),context=combatContext(globalThis.game?.combat,item.actor);
 const resolvedType=selected?.resolution?.damageType??item.system.resolution?.damageType;
 const hasStrike=hasBlacklegStrike(item.actor);
 if(blacklegKick(item))fields=`<label>Uso do chute<select name="blacklegMode"><option value="normal">Ataque normal · ação Atacar</option>${blacklegExtraKicks(state,context)>0?'<option value="extra">Adicional de Way of the Kick / Overdrive</option>':''}${blacklegParryCounter(state,context)?'<option value="parry-counter">Contra-ataque imediato de Parry Shot</option>':''}${blacklegEffect(item.actor,'enfer')?'<option value="enfer">Interromper uma ação na área de Enfer de Flammes</option>':''}</select></label>`;
 if(item.type==='technique'&&level>=12&&resolvedType==='bludgeoning'&&hasStrike)fields+=check('blacklegStrike','Strike · +5 dados próprios, +4 PP e ação bônus');
 if(blacklegKick(item)&&level>=14)fields+='<label>Spectre · escolha um efeito<select name="blacklegSpectre"><option value="none">Não usar</option><option value="area">Dado básico contra todos a até 1,5 m · sem adicionais / efeitos / crítico</option><option value="push">Empurrar 3 m</option><option value="reach">Aumentar alcance corpo a corpo em 1,5 m</option></select></label>';
 if(blacklegKick(item)&&level>=6)fields+='<label class="op-checkbox"><input type="checkbox" name="blacklegFestival" checked> Aplicar Kick Festival em resultado natural 16–20</label><p>Após rolar, use Shoot → Kick Festival para escolher a condição e a desvantagem usando os acertos anteriores no alvo.</p>';
 if(blacklegKick(item)&&blacklegEffect(item.actor,'diable')?.flags['oprpg-native'].blackleg.ifrit)fields+='<label>Intensificar Ifrit · consome ação bônus<select name="blacklegIfrit"><option value="none">Não intensificar</option><option value="advantage">Vantagem neste chute</option><option value="burn">Constituição para evitar Queimado</option></select></label>';
 if(blacklegCredit(item.actor))fields+='<label>Adicional de Diable Jambe<select name="blacklegCredit"><option value="none">Preservar para depois</option><option value="activation">Pagar a ativação principal de bônus / reação</option><option value="upgrade">Pagar o bônus de Strike / intensificação de Ifrit</option></select></label>';
 if(blacklegEffect(item.actor,'diable')&&item.type==='weapon')fields+=check('blacklegExcludeSequence','Este ataque é uma repetição de jogada ou acerto automático; não vale para a sequência de Diable.');
 if(item.system.identifier==='parry-shot'){
  const incoming=blacklegParryIncomingOptions(item.actor);
  fields+=`<label>Atividade recebida<select name="blacklegAgainst"><option value="manual">Rolagem manual · conferir com o Narrador</option>${incoming.map(({actor,operation})=>`<option value="${foundry.utils.escapeHTML(operation.requestId)}">${foundry.utils.escapeHTML(actor.name)}</option>`).join('')}</select></label><label>PP adicionais · +2d8 por PP<input name="blacklegParryPoints" type="number" min="0" max="6" step="1" value="0" required></label>`;
 }
 return fields?`<fieldset class="op-choice"><legend>Black Leg</legend>${fields}</fieldset>`:'';
}
export async function blacklegShootDialog(actor){
 if(!actor.isOwner)throw new Error('Sem permissão sobre esta ficha.');
 const options=blacklegShootOptions(actor),choice=await navigationDialog('Shoot · escolha uma opção impedida',options.map(([id,name])=>({id,name})),options.length?'<p>Escolha a opção impedida por Shoot. A mesa controla o momento da escolha; não é necessário estar no próprio turno.</p>':'<p>Nenhuma opção está disponível. Conclua sem acrescentar um impedimento.</p>');
 if(choice)return chooseBlacklegShoot(actor,choice);
 if(!options.length)return nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Shoot'},content:'<p>Nenhuma opção disponível.</p>',ok:{label:'Concluir',callback:()=>chooseBlacklegShoot(actor,'none')}});
 return null;
}
async function festivalDialog(actor){
 const op=actor.getFlag('oprpg-native','lastActivity');if(!op?.resolution?.blacklegFestival)throw new Error('Role um chute com Kick Festival e natural 16–20 antes de ajustar a condição.');
 return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Kick Festival · condição após o acerto'},content:`<p>D20 natural ${op.attack.natural} · ${op.resolution.blacklegFestivalBudget??0} acerto(s) anterior(es) no alvo neste turno. Cada ponto ajusta o resultado em 1; desvantagem usa um ponto.</p><label>Condição<select name="result">${[[16,'Letárgico'],[17,'Caído'],[18,'Impedido'],[19,'Cego'],[20,'Atordoado']].map(([id,name])=>`<option value="${id}" ${id===op.attack.natural?'selected':''}>${id} · ${name}</option>`).join('')}</select></label>`+check('disadvantage','Usar um acerto anterior para impor desvantagem na salvaguarda')+(op.attack.natural===20?check('parage','Trocar Kick Festival por Parage Shoot: alvo humanoide confirmado; o Narrador define feições e defeito.'):''),ok:{label:'Salvar antes de aplicar ao alvo',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return configureBlacklegFestival(actor,{value:Number(f.result.value),disadvantage:f.disadvantage.checked,parage:f.parage?.checked??false});}}});
}
