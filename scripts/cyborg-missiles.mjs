import {nativePrompt} from './dialog-ui.mjs';
import {resolveAgainstTargets} from './target-resolution.mjs';
import {actorCommand} from './services.mjs';
import {cyborgState} from './cyborg-rules.mjs';
export async function resolveCyborgMissiles(item,operation,damage,targets){
 if(!game.user.isGM||operation.resolution.cyborgMissiles!==3||operation.itemUUID!==item.uuid)throw new Error('Rocket Launcher indisponível para resolução.');
 const first=1+(operation.extraDamageComponents??[]).length;if(damage.length!==first+4||targets.length!==3||targets.some(a=>!a?.isOwner||a.type==='ship'))throw new Error('Role o dano dos três mísseis e selecione um alvo para cada um.');
 await actorCommand(item.actor,async()=>{
  const state=cyborgState(item.actor),assignments=state.missileTargets??[],existing=assignments.find(a=>a.id===operation.requestId),chosen=targets.map(a=>a.uuid);
  if(existing){if(existing.targets.some((uuid,i)=>uuid!==chosen[i]))throw new Error('Os alvos desta utilização de Rocket Launcher já foram definidos.');return;}
  state.missileTargets=[...assignments,{id:operation.requestId,targets:chosen}].slice(-128);await item.actor.update({'flags.oprpg-native.cyborg':state});
 });
 const results=[];for(let i=0;i<3;i++){
  const parts=i===0?damage.slice(0,first):damage.slice(first+(i-1)*2,first+i*2);
  const missile={...structuredClone(operation),requestId:operation.requestId+':missile:'+i,resolution:{...operation.resolution,cyborgMissiles:0},extraDamageComponents:i===0?operation.extraDamageComponents:[{formula:'2d6',type:'fire',label:'Míssil · Fogo'}]};
  results.push(...await resolveAgainstTargets(item,missile,{targets:[targets[i]],damage:parts[0].total,extraDamage:parts.slice(1).map(p=>p.total)}));
 }return results;
}
export async function cyborgMissileDialog(message){
 if(!game.user.isGM)throw new Error('O Narrador aplica os mísseis aos alvos.');const flags=message.flags['oprpg-native'],item=await fromUuid(flags.itemUUID),targets=game.actors.filter(a=>a.isOwner&&a.type!=='ship'),esc=value=>foundry.utils.escapeHTML(String(value));
 if(!flags.damage?.length)throw new Error('Use Rolar dano no cartão antes de distribuir os mísseis.');
 return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:540},window:{title:'Rocket Launcher · três mísseis'},content:'<p>Cada míssil acerta automaticamente. Os modificadores adicionais entram apenas no primeiro. Você pode repetir o alvo.</p>'+[0,1,2].map(i=>`<label>Alvo do míssil ${i+1}<select name="target${i}">${targets.map(a=>`<option value="${a.uuid}">${esc(a.name)}</option>`).join('')}</select></label>`).join(''),ok:{label:'Aplicar os três mísseis',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return resolveCyborgMissiles(item,flags.operation,flags.damage,[0,1,2].map(i=>targets.find(a=>a.uuid===f.namedItem('target'+i).value)));}}});
}
