import {actorCommand} from './services.mjs';
import {hakiRank,hakiState,hakiTalent,hakiParameter} from './haki-rules.mjs';
import {hakiResourceId,useHakiTalent} from './haki-use.mjs';
import {nativePrompt} from './dialog-ui.mjs';
import {replaceD20Data,videnteDialog,videnteValues} from './mastery-vidente.mjs';
import {masteryTrait} from './mastery-rules.mjs';
import {activityCardHTML} from './activity-chat.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
const esc=value=>foundry.utils.escapeHTML(String(value??''));
export async function hakiRestInside(actor,kind){
 const rank=hakiRank(actor,'vidente');
 if(masteryTrait(actor,'visao-mistica')&&rank){
  if(kind==='long'||(kind==='short'&&rank>=2)){
   const values=videnteValues(actor),recovery=rank>=2?'shortOrLong':'long';
   const resources=structuredClone(actor.toObject().system.resources),before=JSON.stringify(resources);
   for(const number of values){
    const id='mastery:vidente:'+number;
    let row=resources.find(r=>r.id===id);
    if(!row){row={id,name:'Vidente · '+number,value:1,max:1,recovery};resources.push(row);}
    else{row.value=1;row.max=1;row.recovery=recovery;}
   }
   if(JSON.stringify(resources)!==before)await actor.update({'system.resources':resources});
   await postNauticalNotice(actor,{title:'Visão Mística · Vidente',text:`Valores fixos disponíveis: ${values.join(', ')}.`,category:'haki'});
  }
  if(kind!=='long')return;
 }
 if(kind!=='long')return;
 const restState=hakiState(actor);if(restState.royalExhaustionRemaining){restState.royalExhaustionRemaining=Math.max(0,restState.royalExhaustionRemaining-1);await actor.update({'flags.oprpg-native.hakiState':restState});}
 if(!rank||masteryTrait(actor,'visao-mistica'))return;
 const values=[];for(let i=0;i<hakiParameter(actor,'vidente','uses:vidente',rank>=2?2:1);i++){const roll=await new Roll('1d20').evaluate();values.push({value:roll.total,used:false});}
 const state=hakiState(actor);state.vidente=values;
 await actor.update({'flags.oprpg-native.hakiState':state});
 await postNauticalNotice(actor,{title:'Vidente',text:`d20 guardados: ${values.map(row=>row.value).join(' e ')}.`,category:'haki'});
}
export async function hakiVidenteDialog(actor){
 if(masteryTrait(actor,'visao-mistica'))return videnteDialog(actor);
 const values=hakiState(actor).vidente??[],messages=game.messages.filter(message=>message.isOwner&&message.isContentVisible&&!message.flags?.['oprpg-native']?.vidente&&/^(Teste de|Salvaguarda)/i.test(message.flavor??'')&&message.rolls.some(roll=>roll.dice.some(die=>die.faces===20))).slice(-30).reverse();
 if(!values.some(row=>!row.used))throw new Error('Sem d20 guardados. Vidente prepara os valores ao concluir um descanso longo.');
 return nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Vidente · substituir d20'},content:`<p>Substitui apenas o d20; mantém os demais bônus. Aplicações já resolvidas aos alvos exigem revisão do Narrador.</p><label>Valor guardado<select name="value">${values.map((row,index)=>`<option value="${index}" ${row.used?'disabled':''}>${row.value}${row.used?' · usado':''}</option>`).join('')}</select></label><label>Teste de atributo ou salvaguarda<select name="message">${messages.map(message=>`<option value="${message.id}">${esc(message.speaker.alias)} · ${esc(message.flavor)} · ${message.rolls[0]?.total}</option>`).join('')}</select></label>`,ok:{label:'Usar valor e enviar',callback:(_event,_button,app)=>({index:Number(app.element.querySelector('[name=value]').value),message:app.element.querySelector('[name=message]').value})},validate:async choice=>actorCommand(actor,async()=>{
  if(!hakiTalent(actor,'vidente'))throw new Error('Vidente não está aprendido.');
  const state=hakiState(actor),row=state.vidente?.[choice.index],message=game.messages.get(choice.message);
  if(!row||row.used||!message?.isOwner||!message.isContentVisible||message.flags?.['oprpg-native']?.vidente||!/^(Teste de|Salvaguarda)/i.test(message.flavor??''))throw new Error('Escolha um valor e uma jogada disponíveis.');
  const index=message.rolls.findIndex(roll=>roll.dice.some(die=>die.faces===20));if(index<0)throw new Error('A jogada não contém d20.');
  const rolls=message.rolls.map(roll=>roll.toJSON());rolls[index]=replaceD20Data(message.rolls[index],row.value);row.used=true;
  const backup={rolls:message.rolls.map(roll=>roll.toJSON()),content:message.content};
  await message.update({rolls,content:await Roll.fromData(rolls[index]).render(),'flags.oprpg-native.vidente':{source:actor.uuid,value:row.value}});
  try{await actor.update({'flags.oprpg-native.hakiState':state});}catch(error){await message.update({...backup,'flags.oprpg-native.-=vidente':null});throw error;}
 })});
}
export async function hakiRefundDialog(item,free=false){
 const actor=item.actor,messages=game.messages.filter(message=>message.flags?.['oprpg-native']?.operation?.actorUUID===actor.uuid||message.flags?.['oprpg-native']?.operation?.itemUUID?.startsWith(actor.uuid+'.Item.')).filter(message=>{const op=message.flags['oprpg-native'].operation,source=fromUuidSync(op.itemUUID);return source?.type==='technique'&&!op.prepared&&(op.powerPaid??op.guerrilheiroPaid)>0&&(op.resolution.kind==='attack'||hakiRank(actor,'clarividencia')>=3&&op.resolution.kind==='save');}).slice(-30).reverse();
 return nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:free?'Clarividência · isenção':'Clarividência · restituição parcial'},content:`<p>Escolha uma técnica que não causou dano, efeito ou alteração no ambiente. Cada execução só pode receber uma restituição.</p><label>Técnica<select name="message">${messages.map(message=>{const op=message.flags['oprpg-native'].operation;return `<option value="${message.id}">${esc(op.name)} · ${op.powerPaid??op.guerrilheiroPaid} PP</option>`;}).join('')}</select></label>`,ok:{label:free?'Gastar 1 uso e restituir PP':'Restituir PP',callback:(_event,_button,app)=>app.element.querySelector('[name=message]').value},validate:async id=>{
  const message=game.messages.get(id),op=message?.flags?.['oprpg-native']?.operation;if(!op||!messages.includes(message))throw new Error('Selecione uma execução de técnica.');
  await actorCommand(actor,async()=>{
   const state=hakiState(actor);if((state.refunded??[]).includes(op.requestId))throw new Error('Essa técnica já recebeu restituição.');
   const resources=structuredClone(actor.toObject().system.resources),updates={};
   if(free){if(hakiRank(actor,'clarividencia')<2)throw new Error('Aprenda a forma dominada.');const id=hakiResourceId(item,'clarividencia:isencao');let row=resources.find(row=>row.id===id);if(!row){row={id,name:'Clarividência · isenção',max:3,value:3,recovery:'long',source:item.uuid};resources.push(row);}if(!row.value)throw new Error('Sem usos de Clarividência.');row.value--;updates['system.resources']=resources;}
   const paid=op.powerPaid??op.guerrilheiroPaid,refund=free?paid:Math.floor(paid/2);state.refunded=[...(state.refunded??[]),op.requestId].slice(-128);
   await actor.update({...updates,'system.power.value':Math.min(actor.system.power.max,actor.system.power.value+refund),'flags.oprpg-native.hakiState':state});
   await postNauticalNotice(actor,{title:'Clarividência',text:`${refund} PP restituídos de ${op.name}${free?' · 1 uso gasto':''}.`,category:'haki'});
  });
 }});
}
export async function hakiExtraordinaryDialog(actor){
 const state=hakiState(actor);
 return nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Previsão Sobrenatural'},content:`<p>${state.extraordinary??0} / 5 dados extraordinários. Técnicas de ataque que erram todos os alvos já concedem o dado automaticamente.</p><label>Operação<select name="operation"><option value="spend">Preparar dados para a próxima técnica</option><option value="gain">Registrar técnica sem efeito ou alteração no ambiente</option></select></label><label>Quantidade<input name="amount" type="number" min="1" max="5" step="1" value="1"></label>`,ok:{label:'Aplicar e enviar',callback:(_e,_b,app)=>({operation:app.element.querySelector('[name=operation]').value,amount:Number(app.element.querySelector('[name=amount]').value)})},validate:choice=>actorCommand(actor,async()=>{
  if(!hakiTalent(actor,'previsao-sobrenatural'))throw new Error('Talento não aprendido.');
  const state=hakiState(actor);if(!Number.isInteger(choice.amount)||choice.amount<1||choice.amount>5)throw new Error('Escolha de 1 a 5 dados.');
  if(choice.operation==='gain')state.extraordinary=Math.min(5,(state.extraordinary??0)+1);
  else {if(choice.amount>(state.extraordinary??0))throw new Error('Dados extraordinários insuficientes.');if(state.extraordinaryReady)throw new Error('Use os dados já preparados antes de separar outra reserva.');state.extraordinary-=choice.amount;state.extraordinaryReady=choice.amount;}
  await actor.update({'flags.oprpg-native.hakiState':state});await postNauticalNotice(actor,{title:'Previsão Sobrenatural',text:`${choice.operation==='gain'?'1 dado recebido':choice.amount+' dados preparados para a próxima técnica'}.`,category:'haki'});
 })});
}
export async function hakiSuccessDialog(item){
 const actor=item.actor,choices=game.messages.filter(message=>{const flags=message.flags?.['oprpg-native'],operation=flags?.operation;return message.isOwner&&message.isContentVisible&&message.speaker.actor===actor.id&&!flags?.hakiSuccess&&(/^(Salvaguarda)/i.test(message.flavor??'')||operation?.attack&&(operation.unarmed||operation.itemUUID&&fromUuidSync(operation.itemUUID)?.type==='weapon'));}).slice(-30).reverse();
 return nativePrompt({classes:['oprpg-native','op-dialog'],window:{title:'Ver o Futuro · converter em sucesso'},content:`<p>Gasta 1 dos 3 usos por descanso longo. Os dados originais permanecem visíveis; o resultado passa a ser um sucesso. Se o dano já foi aplicado, o Narrador deve revisar essa aplicação.</p><label>Sua jogada<select name="message">${choices.map(message=>`<option value="${message.id}">${esc(message.flavor??message.flags['oprpg-native']?.operation?.name??'Ataque comum')}</option>`).join('')}</select></label>`,ok:{label:'Gastar 1 uso e converter',callback:(_e,_b,app)=>app.element.querySelector('[name=message]').value},validate:async id=>{
  const message=game.messages.get(id);if(!choices.includes(message)||message.flags?.['oprpg-native']?.hakiSuccess)throw new Error('Escolha uma jogada disponível.');
  const flags=message.flags?.['oprpg-native'],operation=structuredClone(flags?.operation),backup={content:message.content,flags:structuredClone(message.flags)},changes={'flags.oprpg-native.hakiSuccess':{source:actor.uuid}};
  if(operation?.attack){operation.attack={...operation.attack,automatic:true,hit:true,critical:false};changes['flags.oprpg-native.operation']=operation;changes['flags.oprpg-native.attack']=operation.attack;changes.content=flags.card?activityCardHTML(flags.card,operation):`<p><strong>Ver o Futuro · acerto automático</strong></p>${message.content}`;}
  else changes.content=`<p><strong>Ver o Futuro · sucesso na salvaguarda</strong></p>${message.content}`;
  await message.update(changes);
  try{await useHakiTalent(item,{confirmed:true,requestId:'haki-success:'+message.id});}catch(error){await message.update(backup,{recursive:false});throw error;}
 }});
}
