import {validateDamageFormula} from './damage-formula.mjs';
import {recoveredResource} from './profession.mjs';
import {featureUseStatus} from './feature-uses.mjs';
import {consumeSheetRollToken,sendAuthorizedRollMessage} from './chat-auth.mjs';

export const RECOVERY_OPTIONS={none:'Sem recuperação automática',short:'Descanso curto',long:'Descanso longo',shortOrLong:'Curto ou longo',day:'Diária',interval:'Após intervalo personalizado',recharge:'Recarga por dado'};
const seconds={seconds:1,minutes:60,hours:3600,days:86400};
export const RECOVERY_CONFIG=['recovery','amountFormula','intervalFormula','intervalUnit','rechargeFormula','rechargeThreshold'];
export function validateRecovery(config,data){
 if(!Object.hasOwn(RECOVERY_OPTIONS,config.recovery))throw new Error('Escolha uma recuperação válida.');
 if(config.amountFormula?.trim())validateDamageFormula(config.amountFormula,data);
 if(config.recovery==='interval'){validateDamageFormula(config.intervalFormula,data);if(!seconds[config.intervalUnit])throw new Error('Escolha a unidade do intervalo.');}
 if(config.recovery==='recharge'){validateDamageFormula(config.rechargeFormula,data);if(!Number.isFinite(config.rechargeThreshold))throw new Error('Informe o resultado mínimo da recarga.');}
}
function configuredResource(actor,resource){
 const itemId=resource.id.startsWith('item:')?resource.id.slice(5):null;
 const item=itemId?(actor?.items?.get?.(itemId)??[...(actor?.items??[])].find(i=>i.id===itemId)):null;
 if(!item)return {...resource};
 const status=featureUseStatus(item,actor);
 const config=Object.fromEntries(RECOVERY_CONFIG.map(key=>[key,item.system.uses?.[key]??'none']));
 if(status?.limited){
  config.recovery=status.recovery??config.recovery;
  if(status.amountFormula!==undefined)config.amountFormula=status.amountFormula;
  const max=status.max;
  return {...resource,...config,max,value:Math.min(max,Math.max(0,resource.value+Math.max(0,max-resource.max)))};
 }
 return {...resource,...config,max:item.system.uses.max,value:Math.min(resource.value,item.system.uses.max)};
}
async function recoveryRoll(actor,formula,label){
 validateDamageFormula(formula,actor.getRollData());
 const roll=await new Roll(formula,actor.getRollData()).evaluate();
 if(!Number.isFinite(roll.total))throw new Error('A fórmula de recuperação não produziu um resultado válido.');
 return {roll,amount:Math.max(0,Math.floor(roll.total)),label};
}
async function showRoll(actor,result,{authorized=false}={}){
 if(!result)return;
 try{
  if(authorized)await sendAuthorizedRollMessage(result.roll,{speaker:ChatMessage.getSpeaker({actor}),flavor:result.label,flags:{'oprpg-native':{rollCard:{category:'healing',title:result.label,actorName:actor.name,actorImg:actor.img}}}},{rollMode:game.settings.get('core','rollMode')});
  else await result.roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:result.label},{rollMode:game.settings.get('core','rollMode')});
 }catch(error){console.error('OP RPG · mensagem de recuperação',error);}
}
export async function spendItemUse(item,resources){
 const status=featureUseStatus(item,item.actor);
 const max=status?.limited?status.max:item.system.uses.max;
 const initialValue=status?.limited?status.value:(item.system.uses.value??max);
 let resource=resources.find(row=>row.id==='item:'+item.id);
 if(!resource){resource={id:'item:'+item.id,name:item.name,value:initialValue,max,source:item.uuid};resources.push(resource);}
 Object.assign(resource,configuredResource(item.actor,resource));
 if(resource.value<1)throw new Error('Não há usos disponíveis.');
 let interval;
 if(resource.recovery==='interval'&&resource.readyAt==null){
  interval=await recoveryRoll(item.actor,resource.intervalFormula,item.name+' · intervalo de recuperação');
  if(interval.amount<1)throw new Error('O intervalo de recuperação deve resultar em pelo menos uma unidade.');
  resource.readyAt=game.time.worldTime+interval.amount*seconds[resource.intervalUnit];
 }
 if(resource.recovery==='day'&&resource.readyAt==null)resource.readyAt=game.time.worldTime+86400;
 resource.value--;return interval;
}
export async function recoverRestResources(actor,kinds){
 const result=[];
 for(const source of actor.system.resources){
  const resource=configuredResource(actor,source);
  if(!kinds.includes(resource.recovery)||resource.value>=resource.max){result.push(resource);continue;}
  if(resource.amountFormula?.trim()){
   const rolled=await recoveryRoll(actor,resource.amountFormula,resource.name+' · usos recuperados');
   result.push({...resource,value:Math.min(resource.max,resource.value+rolled.amount)});await showRoll(actor,rolled);
  }else result.push(recoveredResource(resource));
 }
 return result;
}
export async function recoverTimedUsesInside(actor){
 const resources=[],rolls=[];
 for(const source of actor.system.resources){
  const resource=configuredResource(actor,source);
  if(['interval','day'].includes(resource.recovery)&&resource.readyAt!=null&&resource.readyAt<=game.time.worldTime){
   let amount=resource.max;
   if(resource.recovery==='day'&&resource.amountFormula?.trim()){const result=await recoveryRoll(actor,resource.amountFormula,resource.name+' · recuperação diária');amount=result.amount;rolls.push(result);}
   resource.value=Math.min(resource.max,resource.value+amount);resource.readyAt=resource.recovery==='day'&&resource.value<resource.max?game.time.worldTime+86400:null;
  }
  resources.push(resource);
 }
 if(JSON.stringify(resources)!==JSON.stringify(actor.system.resources)){await actor.update({'system.resources':resources});for(const result of rolls)await showRoll(actor,result);}
}
export async function rechargeUsesInside(actor,{itemId=null,epoch=null,authorized=false}={}){
 const resources=actor.system.resources.map(resource=>configuredResource(actor,resource)),rolls=[];
 for(const resource of resources){
  if(itemId&&resource.id!=='item:'+itemId||resource.recovery!=='recharge'||resource.value>=resource.max||epoch&&resource.lastRechargeEpoch===epoch)continue;
  const result=await recoveryRoll(actor,resource.rechargeFormula,resource.name+' · recarga '+resource.rechargeThreshold+'+');
  resource.lastRechargeEpoch=epoch??'';
  if(result.roll.total>=resource.rechargeThreshold)resource.value=resource.max;
  rolls.push(result);
 }
 if(rolls.length){await actor.update({'system.resources':resources});for(const result of rolls)await showRoll(actor,result,{authorized});}
 return rolls;
}
export async function rechargeItemUses(item,{sheetToken=null}={}){
 if(!item.actor?.isOwner)throw new Error('Abra uma habilidade de uma ficha sob seu controle.');
 const authorized=consumeSheetRollToken(sheetToken);
 const {actorCommand}=await import('./services.mjs'),combat=game.combat;
 const epoch=combat?.started?`${combat.id}:${combat.round}:${item.actor.uuid}`:null;
 return actorCommand(item.actor,()=>rechargeUsesInside(item.actor,{itemId:item.id,epoch,authorized}));
}
export {showRoll as showRecoveryRoll};
