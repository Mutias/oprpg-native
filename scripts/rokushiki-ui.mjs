import {combatContext} from './combat-rules.mjs';
import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {tokenFromSheetSession} from './chat-auth.mjs';
import {isTekkai,rokushikiLevel,rokushikiPrimary,rokushikiLearned,rokushikiItem,rokushikiEffect,rokushikiFreeCore} from './rokushiki-rules.mjs';
import {performRokushiki,rokushikiLearningSkills,rokushikiPlan} from './rokushiki-services.mjs';
import {activityCost} from './mechanics.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {SKILLS} from './engine.mjs';
const esc=value=>foundry.utils.escapeHTML(String(value??''));
const fieldOf=(fields,name)=>fields?.namedItem?.(name)??fields?.[name]??null;
const select=(name,label,entries,selectedValue=null)=>`<label>${label}<select name="${name}" required>${entries.map(([key,text])=>`<option value="${esc(key)}"${selectedValue!==null&&String(selectedValue)===String(key)?' selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
export function rokushikiSheetContext(actor){
 const level=rokushikiLevel(actor.system);if(!level&&!rokushikiEffect(actor,'shugan')&&!rokushikiEffect(actor,'sleep'))return null;
 if(!level)return {level:0,title:'Efeitos de Rokushiki',uses:[rokushikiEffect(actor,'shugan')?'Ferimento de Shugan':'',rokushikiEffect(actor,'sleep')?'Sono de Ataques Incapacitantes':''].filter(Boolean).join(' · '),actionLabel:'Controlar efeitos'};
 const remaining=(key,max)=>{const row=actor.system.resources.find(r=>r.id==='rokushiki:'+key);return row?.value??max;};
 return {level,title:'Rokushiki',actionLabel:'Táticas e recursos',primary:ATTRIBUTES[rokushikiPrimary(actor.system)],uses:`Salvaguardas ${remaining('six',3)}/3${level>=5?' · Resposta Perfeita '+remaining('perfect',actor.system.proficiency.bonus)+'/'+actor.system.proficiency.bonus:''}${level>=15?' · PR '+remaining('pr',0)+'/'+Math.floor(level/2):''}`};
}
function rokushikiInteractiveFlags(item,selected=null){
 if(!item?.actor||!['technique','auxiliary'].includes(item.type)||!rokushikiItem(item)&&!isTekkai(item))return null;
 const actor=item.actor,level=rokushikiLevel(actor.system);
 if(level<=0&&!isTekkai(item))return null;
 const core=item.flags?.['oprpg-native']?.rokushikiCore??null;
 const resolution=selected?.resolution??item.system?.resolution??{};
 const hasMastered=Boolean(core&&level<19&&rokushikiLearned(actor,'habilidades-dominadas'));
 const hasAssassin=Boolean(item.type==='technique'&&resolution.kind==='attack'&&!resolution.autoHit&&rokushikiLearned(actor,'tecnica-assassina'));
 const hasTekkai=isTekkai(item);
 if(!hasMastered&&!hasAssassin&&!hasTekkai)return null;
 return {actor,level,core,resolution,hasMastered,hasAssassin,hasTekkai};
}
export function hasRokushikiTechniqueModifications(item,selected=null){
 return Boolean(rokushikiInteractiveFlags(item,selected));
}
export function rokushikiTechniqueModFields(item,selected=null,options={}){
 const info=rokushikiInteractiveFlags(item,selected);
 if(!info)return '';
 const {actor,level,hasMastered,hasAssassin,hasTekkai}=info;
 const saved=options?.rokushiki??{};
 const parts=[];
 if(hasMastered){
  const masteredChecked=saved.mastered!==false;
  const freeNow=rokushikiFreeCore(actor,item);
  parts.push(`<label class="op-checkbox"><input type="checkbox" name="rokushikiMastered" ${masteredChecked?'checked':''}> Habilidades Dominadas · ${freeNow?'0 PP neste estado':'sem PP com PV e PP acima da metade e sem exaustão'}${level<10?'; usa somente o perfil original':''}</label>`);
 }
 if(hasAssassin){
  const assassinChecked=Boolean(saved.assassin);
  parts.push(`<label class="op-checkbox"><input type="checkbox" name="rokushikiAssassin" ${assassinChecked?'checked':''}> Técnica Assassina · ${level<19?'+1 PP, ':''}margem crítica 18–20</label>`);
 }
 if(hasTekkai){
  const tempChoice=saved.temporaryChoice??'replace';
  const currentTemp=actor.system?.vitality?.temporary??0;
  parts.push(select('rokushikiTemporary',`PV Temporários ao usar Tekkai${currentTemp>0?` (atual: ${currentTemp} PVT)`:''}`,[['replace','Substituir PV Temporários atuais pela reserva física de Tekkai'],['keep','Manter PV Temporários atuais']],tempChoice)+'<p class="op-tech-mod-note">As reservas não se somam. Tekkai só absorve danos Contundente, Cortante e Perfurante.</p>');
 }
 if(rokushikiLearned(actor,'execucao-impecavel'))parts.push('<p class="op-tech-mod-note">Execução Impecável: −2 PP no custo base (mín. 1 PP).</p>');
 if(level>=19)parts.push('<p class="op-tech-mod-note">Arma de Massacre (nv. 19+): 0 PP em técnicas e características de Rokushiki.</p>');
 return `<fieldset class="op-choice op-tech-mod-group" data-op-tech-mod="rokushiki"><legend>Rokushiki</legend>${parts.join('')}</fieldset>`;
}
export function readRokushikiTechniqueMod(fields,fallback={}){
 const masteredField=fieldOf(fields,'rokushikiMastered');
 const assassinField=fieldOf(fields,'rokushikiAssassin');
 const tempField=fieldOf(fields,'rokushikiTemporary');
 return {
  mastered:masteredField?Boolean(masteredField.checked):fallback?.mastered!==false,
  assassin:assassinField?Boolean(assassinField.checked):Boolean(fallback?.assassin),
  temporaryChoice:tempField?.value??fallback?.temporaryChoice??'replace'
 };
}
export function rokushikiTechniqueCostPreview(item,selected,rokushikiOptions={}){
 const actor=item?.actor;
 const activity=selected?.activity??item?.system?.activity;
 const resolution=selected?.resolution??item?.system?.resolution??{};
 if(!actor?.system||!activity)return {cost:0,baseCost:0,extraCost:0,freePower:false,native:false};
 try{
  const preview=rokushikiPlan(item,activity,resolution,structuredClone(actor.system.resources??[]),rokushikiOptions);
  const quote=activityCost(item,preview.activity,actor.system,[...(actor.items??[])]);
  return {cost:quote.cost+preview.extraCost,baseCost:quote.cost,extraCost:preview.extraCost,freePower:preview.freePower,native:preview.native};
 }catch{
  const quote=activityCost(item,activity,actor.system,[...(actor.items??[])]);
  return {cost:quote.cost,baseCost:quote.cost,extraCost:0,freePower:Boolean(activity.rokushikiFree),native:false};
 }
}
export function rokushikiActivityFields(item){
 if(!rokushikiItem(item)&&!isTekkai(item))return '';
 const actor=item.actor,core=item.flags['oprpg-native'].rokushikiCore,parts=[];
 const level=rokushikiLevel(actor.system);
 if(level>=19)parts.push('<p>Arma de Massacre: técnicas e características de Rokushiki não gastam PP.</p>');
 if(core&&level<19&&rokushikiLearned(actor,'habilidades-dominadas'))parts.push(`<label class="op-checkbox"><input type="checkbox" name="rokushikiMastered" checked> Habilidades Dominadas · sem PP com PV e PP acima da metade e sem exaustão${level<10?'; usa somente o perfil original':''}</label>`);
 if(item.type==='technique'&&rokushikiLearned(actor,'tecnica-assassina'))parts.push(`<label class="op-checkbox"><input type="checkbox" name="rokushikiAssassin"> Técnica Assassina · ${level<19?'+1 PP, ':''}margem crítica 18–20 nos ataques</label>`);
 if(isTekkai(item))parts.push(select('rokushikiTemporary','Ao usar Tekkai, se já houver PV Temporários',[['replace','Substituir pela reserva física de Tekkai'],['keep','Manter a reserva atual']])+'<p>As reservas não se somam. Tekkai só absorve danos Contundente, Cortante e Perfurante.</p>');
 return parts.length?`<fieldset class="op-choice"><legend>Rokushiki · padrão deste item</legend>${parts.join('')}</fieldset>`:'';
}
export async function rokushikiDialog(actor,{sheetSession=null}={}){
 if(!actor.isOwner)throw new Error('Sem permissão sobre esta ficha.');
 const mintToken=()=>tokenFromSheetSession(sheetSession);
 const level=rokushikiLevel(actor.system),entries=level?[{id:'six-reroll',name:'6 Habilidades · repetir salvaguarda (um uso)'}]:[];
 if(rokushikiEffect(actor,'shugan'))entries.push({id:'contain-wound',name:'Shugan · conter ferimento até o fim deste turno'},{id:'treat-wound',name:'Shugan · médico, teste de Sabedoria CD 18'});
 if(rokushikiEffect(actor,'sleep'))entries.push({id:'wake',name:'Ataques Incapacitantes · acordar a criatura'});
 if(level>=2)entries.push({id:'learning',name:'Aprendizado Rápido · escolher duas perícias'},{id:'incapacitate',name:'Ataques Incapacitantes · substituir o dano'});
 if(rokushikiLearned(actor,'folego-treinado'))entries.push({id:'folego',name:`Fôlego Treinado · −1 exaustão, ${level>=19?'sem PP':'6 PP'} após descanso curto`});
 const perfectEntries=[{id:'perfect-reroll',name:'Repetir teste com vantagem'},{id:'perfect-attack',name:'Repetir último ataque comum com vantagem'},{id:'perfect-damage',name:'Dobrar dados do último ataque comum'},{id:'perfect-reaction',name:'Ignorar reação'},{id:'perfect-condition',name:'Devolver condição'},{id:'perfect-vanish',name:'Desaparecer · Destreza do observador'}];
 if(level>=5)entries.push({id:'perfect',name:'Resposta Perfeita · escolher benefício'});
 if(level>=10)entries.push({id:'learning-success',name:'Aprendizado Rápido · sucesso automático'},{id:'shadows',name:rokushikiEffect(actor,'shadows')?'Encerrar invisibilidade de Caminho das Sombras':'Caminho das Sombras · ativar invisibilidade'});
 if(level>=11&&!combatContext(globalThis.game?.combat,actor))entries.push({id:'regenerate',name:'Estratégia de Batalha · início de turno manual'});
 if(level>=14)entries.push({id:'analysis',name:'Análise Aprofundada · escolher criatura por 24 horas'},{id:'force',name:'Análise Aprofundada · impor sucesso ou falha'});
 if(level>=15)entries.push({id:'points',name:'Pontos de Rokushiki · gastar PR'});
 const summary=rokushikiSheetContext(actor);
 let action=await navigationDialog('Rokushiki',entries,`<p>${esc(summary.uses)}</p><p>As seis habilidades e as técnicas são usadas pelos cartões da ficha. Os gatilhos de situação ficam com a mesa.</p>`);
 if(action==='perfect')action=await navigationDialog('Resposta Perfeita',perfectEntries,'<p>Os benefícios compartilham os usos indicados no painel. Repetir o acerto não cobra novamente os custos do ataque.</p>');
 if(!action)return;
 if(['folego','shadows','regenerate','perfect-damage','perfect-attack','perfect-reaction','perfect-condition','perfect-vanish','contain-wound','wake'].includes(action))return performRokushiki(actor,action,{sheetToken:mintToken()});
 let content='';
 if(action==='learning'){
  const skills=rokushikiLearningSkills(actor).map(key=>[key,SKILLS[key].label]);
  if(skills.length<2){ui.notifications.info('Não há duas perícias sem proficiência disponíveis para Aprendizado Rápido.');return;}
  content=select('skill1','Primeira perícia',skills)+select('skill2','Segunda perícia',skills)+'<p>Escolha duas diferentes. Duram até o próximo descanso longo.</p>';
 }else if(action==='treat-wound')content=select('target','Médico',game.actors.filter(target=>target.isOwner&&target.type!=='ship').map(target=>[target.uuid,target.name]))+'<p>O teste é de Sabedoria, CD 18. A mesa determina quem pode atuar como médico.</p>';
 else if(action==='learning-success'){
  const skills=rokushikiEffect(actor,'learning')?.flags['oprpg-native'].rokushiki.skills??[];
  if(!skills.length){ui.notifications.info('Escolha as duas perícias em Aprendizado Rápido antes de usar o sucesso automático.');return;}
  content=select('mode','Perícia escolhida',skills.map(key=>[key,SKILLS[key].label]));
 }
 else if(action==='analysis')content=select('target','Criatura',game.actors.filter(target=>target.type!=='ship'&&target.uuid!==actor.uuid&&target.testUserPermission(game.user,'OBSERVER')).map(target=>[target.uuid,target.name]));
 else if(action==='force')content=select('mode','Resultado imposto',[['success','Sucesso'],['failure','Falha']])+'<p>Use em um teste ou salvaguarda entre você e a criatura analisada. A mesa aplica o resultado.</p>';
 else if(action==='points')content=select('mode','Benefício',[['attack','2 PR · um ataque comum adicional'],['movement','1 PR · dobrar movimento comum até o fim do turno'],['heal','2 PR · recuperar 30 PV']]);
 else if(action==='incapacitate')content=select('status','Condição',[['blinded','Cego'],['deaf','Surdo'],['mute','Sem conseguir falar'],...(level>=5?[['unconscious','Inconsciente · 10 minutos']]:[])])+select('mode','Forma',[['normal','Constituição evita; forma avançada para alvo surpreso'],...(level>=10?[['supreme','Forma suprema · Inconsciente fora do campo de visão alheio']]:[])])+'<p>Substitui o dano do ataque comum corpo a corpo. A mesa determina surpresa, tipo da criatura e campo de visão.</p>';
 else{
  const choices=Object.entries(ATTRIBUTES).map(([key,label])=>['save:'+key,'Salvaguarda · '+label]);
  if(action!=='six-reroll')choices.push(...Object.entries(ATTRIBUTES).map(([key,label])=>['attribute:'+key,'Teste · '+label]),...Object.entries(SKILLS).map(([key,data])=>['skill:'+key,'Perícia · '+data.label]));
  content=select('roll','Jogada que será repetida',choices)+(action==='six-reroll'?'<p>Depois da nova jogada, escolha na mesa qual dos dois resultados manter.</p>':'');
 }
 return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:560},window:{title:[...entries,...perfectEntries].find(entry=>entry.id===action).name},content,render:(_e,app)=>{
  if(action==='learning'){
   const f=app.element.querySelector('form').elements,chosen=rokushikiEffect(actor,'learning')?.flags['oprpg-native'].rokushiki.skills??rokushikiLearningSkills(actor).slice(0,2);
   f.skill1.value=chosen[0];f.skill2.value=chosen[1];
  }
 },ok:{label:action==='learning'?'Salvar perícias':'Aplicar',callback:(_e,_b,app)=>{
  const f=app.element.querySelector('form').elements,[rollKind,attribute]=(f.roll?.value??'save:strength').split(':');
  return performRokushiki(actor,action,{skills:[f.skill1?.value,f.skill2?.value].filter(Boolean),targetUUID:f.target?.value,mode:f.mode?.value,status:f.status?.value,rollKind,attribute,sheetToken:mintToken()});
 }}});
}
