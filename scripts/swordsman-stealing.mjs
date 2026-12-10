import {actorCommand} from './services.mjs';
import {swordsmanLevel,swordsmanState,stolenSwordTechnique,swordTechnique} from './swordsman-rules.mjs';
export async function stealSwordTechnique(actor,{sourceUUID,replaceId=null,ally=false,requestId=foundry.utils.randomID()}={}){
 return actorCommand(actor,async()=>{
  const state=swordsmanState(actor);if((state.stealOperations??[]).includes(requestId))return {duplicate:true};
  if(swordsmanLevel(actor.system)<10)throw new Error('Exige Espadachim 10.');
  const source=await fromUuid(sourceUUID);if(source?.type!=='technique'||source.actor?.uuid===actor.uuid||!source.testUserPermission(game.user,'OBSERVER')||!swordTechnique(source))throw new Error('Fonte indisponível: selecione uma técnica presenciada de outra criatura, com arma cortante e permissão de leitura.');
  const own=actor.items.filter(stolenSwordTechnique),max=actor.system.proficiency.bonus+4,replacement=replaceId?own.find(item=>item.id===replaceId):null;
  if(replaceId&&!replacement)throw new Error('Técnica roubada a substituir não encontrada.');
  if(!replacement&&own.length>=max)throw new Error(`Limite de ${max} técnicas roubadas; escolha uma para substituir.`);
  if(own.some(item=>item.getFlag('oprpg-native','swordsmanStolen').sourceUUID===sourceUUID))throw new Error('Esta técnica já está na coleção roubada.');
  const grade=Math.max(0,...actor.items.filter(item=>item.type==='technique').map(item=>item.system.grade));if(source.system.grade>grade)throw new Error('O grau excede o de uma técnica que você já possui.');
  const sourceKey=encodeURIComponent(sourceUUID).replaceAll('.','%2E');
  state.stealAttempts??={};const previous=state.stealAttempts[sourceKey],now=game.time.worldTime;
  let roll=null,dc;
  if(state.pendingStolen?.sourceUUID!==sourceUUID){
   if(ally&&previous?.allyAttempted)throw new Error('A tentativa única contra esta técnica de aliado já foi realizada.');
   const recent=previous&&now-previous.startedAt<86400?previous:{count:0,startedAt:now};
   dc=15+source.system.grade+(ally?5:0)-(!ally?Math.min(3,recent.count):0);
   roll=await new Roll(`1d20 + ${actor.system.skills.perception.total}`).evaluate();
   state.stealAttempts[sourceKey]={startedAt:recent.startedAt,count:recent.count+1,allyAttempted:ally||previous?.allyAttempted||false};
   if(roll.total>=dc)state.pendingStolen={sourceUUID,dc,total:roll.total};
   await actor.update({'flags.oprpg-native.swordsman':state});
   try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`Roubar Técnicas · Percepção (Vontade) · CD ${dc}`});}catch{}
   if(roll.total<dc)return {success:false,dc,roll};
  }
  dc??=state.pendingStolen?.dc;
  const data=source.toObject(),backup=replacement?.toObject(),power=actor.system.power.value;delete data._id;delete data._stats;delete data.folder;delete data.ownership;
  data.name=`Roubada · ${source.name}`;data.system.tags=[...(data.system.tags??[]).filter(tag=>!tag.startsWith('style:')),'style:espadachim-careca'];data.system.origin='homebrew';data.system.identifier=`roubada-${foundry.utils.randomID().toLowerCase()}`;
  data.flags={...data.flags,'oprpg-native':{...data.flags?.['oprpg-native'],swordsmanReviewed:1,swordsmanStolen:{sourceUUID,name:source.name,learnedAt:now}}};
  const [created]=await actor.createEmbeddedDocuments('Item',[data]);
  try{
   if(replacement)await actor.deleteEmbeddedDocuments('Item',[replacement.id]);
   delete state.pendingStolen;state.stolenCount=actor.items.filter(stolenSwordTechnique).length;state.stealOperations=[...(state.stealOperations??[]),requestId].slice(-64);await actor.update({'flags.oprpg-native.swordsman':state});
  }catch(error){
   if(backup&&!actor.items.has(backup._id))await actor.createEmbeddedDocuments('Item',[backup],{keepId:true});
   if(actor.items.has(created.id))await actor.deleteEmbeddedDocuments('Item',[created.id]);
   await actor.update({'system.power.value':power});throw error;
  }
  return {success:true,item:created,dc,replaced:Boolean(replacement)};
 });
}
export function abandonSwordTechnique(actor,id){
 return actorCommand(actor,async()=>{const item=actor.items.get(id);if(!stolenSwordTechnique(item))throw new Error('Escolha uma técnica roubada.');await actor.deleteEmbeddedDocuments('Item',[id]);const state=swordsmanState(actor);state.stolenCount=actor.items.filter(stolenSwordTechnique).length;state.preparedTechniques=(state.preparedTechniques??[]).filter(value=>value!==id);await actor.update({'flags.oprpg-native.swordsman':state,'system.power.value':Math.min(actor.system.power.value,actor.system.power.max)});});
}
