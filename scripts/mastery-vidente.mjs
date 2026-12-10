import {masteryTrait,masteryParameter} from './mastery-rules.mjs';
import {actorCommand} from './services.mjs';
import {nativePrompt} from './dialog-ui.mjs';
import {activityCardHTML} from './activity-chat.mjs';
import {attackResult} from './engine.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
export function videnteValues(actor){return ['first','second','third'].map((key,index)=>masteryParameter(actor,'visao-mistica',key,[1,12,20][index]));}
export function replaceD20Data(roll,value){
 if(!Number.isInteger(value)||value<1||value>20)throw new Error('O valor de Vidente deve ser um inteiro de 1 a 20.');
 const data=roll.toJSON(),die=data.terms.find(term=>term.faces===20),result=die?.results.find(result=>result.active!==false&&!result.discarded);
 if(!result)throw new Error('A jogada não possui um d20 ativo.');
 data.total=roll.total+value-result.result;result.result=value;return data;
}
export async function useVidente(actor,message,value){return actorCommand(actor,async()=>{
 if(!masteryTrait(actor,'visao-mistica')||!actor.items.some(item=>item.type==='hakiTalent'&&item.system.identifier==='vidente'&&actor.system.haki.learned.includes(item.uuid)))throw new Error('Aprenda Vidente e Visão Mística para usar esses valores.');
 if(!message?.isOwner||!message.isContentVisible)throw new Error('O Narrador precisa alterar jogadas de outro usuário ou resultados ocultos.');
 if(message.flags?.['oprpg-native']?.vidente)throw new Error('Esta jogada já recebeu um valor de Vidente.');
 if(message.flags?.['oprpg-native']?.damage?.length)throw new Error('O dano deste ataque já foi rolado. O Narrador precisa resolver a substituição manualmente.');
 if(!videnteValues(actor).includes(value))throw new Error('Valor de Vidente indisponível.');
 const talent=actor.items.find(item=>item.system.identifier==='vidente'&&actor.system.haki.learned.includes(item.uuid)),resources=structuredClone(actor.toObject().system.resources),recovery=talent.system.hakiTalent.rank>=2?'shortOrLong':'long';
 for(const number of videnteValues(actor)){const id='mastery:vidente:'+number;let row=resources.find(row=>row.id===id);if(!row){row={id,name:'Vidente · '+number,value:1,max:1,recovery};resources.push(row);}row.recovery=recovery;}
 const row=resources.find(row=>row.id==='mastery:vidente:'+value);if(!row.value)throw new Error('Este valor de Vidente já foi consumido.');
 const index=message.rolls.findIndex(roll=>roll.dice.some(die=>die.faces===20));if(index<0)throw new Error('Escolha uma jogada com d20.');
 const rolls=message.rolls.map(roll=>roll.toJSON()),raw=replaceD20Data(message.rolls[index],value);rolls[index]=raw;
 const flags=message.flags?.['oprpg-native'],changes={rolls,'flags.oprpg-native.vidente':{source:actor.uuid,value}};
 if(flags?.operation?.attack){
  const operation=structuredClone(flags.operation),card=structuredClone(flags.card),original=operation.attack;
  operation.attack=attackResult({natural:value,total:raw.total,targetCR:original.targetCR??null,criticalThreshold:operation.resolution.criticalThreshold??20});
  card.attackRoll=raw;changes['flags.oprpg-native.operation']=operation;changes['flags.oprpg-native.attack']=operation.attack;changes['flags.oprpg-native.card']=card;changes.content=activityCardHTML(card,operation);
 }else changes.content=await Roll.fromData(raw).render();
 row.value--;
 const backup={rolls:message.rolls.map(roll=>roll.toJSON()),content:message.content,flags:structuredClone(message.flags)};
 await message.update(changes);
 try{await actor.update({'system.resources':resources});}catch(error){await message.update(backup,{recursive:false});throw error;}
 return {value,total:raw.total};
});}
export async function videnteDialog(actor){
 const values=videnteValues(actor),messages=game.messages.filter(message=>message.isOwner&&message.isContentVisible&&!message.flags?.['oprpg-native']?.vidente&&message.rolls.some(roll=>roll.dice.some(die=>die.faces===20))&&(!message.flags?.['oprpg-native']?.card||message.flags?.['oprpg-native']?.operation?.attack)).slice(-30).reverse();
 return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Visão Mística · Vidente'},content:`<p>Substitui o d20, mantendo os modificadores e os outros dados da jogada. Use antes de resolver seu resultado. Aplicações já realizadas aos alvos precisam de revisão pelo Narrador.</p><label>Valor<select name="value">${values.map(value=>{const row=actor.system.resources.find(row=>row.id==='mastery:vidente:'+value);return `<option value="${value}" ${row?.value===0?'disabled':''}>${value}${row?.value===0?' · consumido':''}</option>`;}).join('')}</select></label><label>Jogada<select name="message" required>${messages.map(message=>`<option value="${message.id}">${esc(message.speaker.alias)} · ${esc(String(message.flavor??'Jogada').replace(/<[^>]*>/g,'').slice(0,70))} · ${message.rolls.find(roll=>roll.dice.some(die=>die.faces===20))?.total}</option>`).join('')}</select></label>${!messages.length?'<p>Não há jogadas visíveis com d20 que você possa editar. Role primeiro ou peça ao Narrador para aplicar numa jogada de outro jogador.</p>':''}`,validate:({message,value})=>useVidente(actor,game.messages.get(message),value),ok:{label:'Aplicar valor',callback:(_e,_b,app)=>({message:app.element.querySelector('[name=message]').value,value:Number(app.element.querySelector('[name=value]').value)})}});
}
