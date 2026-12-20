import {nativePrompt} from './dialog-ui.mjs';
import {resolveAgainstTargets} from './target-resolution.mjs';
import {actorCommand} from './services.mjs';
import {cyborgState} from './cyborg-rules.mjs';

export async function resolveCyborgMissiles(item,operation,damage,targets){
 const hana=operation.resolution.hanaShuriken,count=hana?6:3,width=hana?1:2;
 if(!game.user.isGM||(!hana&&operation.resolution.cyborgMissiles!==3)||operation.itemUUID!==item.uuid||!operation.requestId||operation.prepared)throw new Error('Distribuição de projéteis indisponível.');
 const first=1+(operation.extraDamageComponents??[]).length;
 if(damage.length!==first+(count-1)*width||targets.length!==count||targets.some(a=>!a?.isOwner||a.type==='ship'))throw new Error('Role o dano e selecione um alvo para cada projétil.');
 await actorCommand(item.actor,async()=>{
  const state=hana?null:cyborgState(item.actor);
  const assignments=(hana?item.actor.getFlag('oprpg-native','shurikenTargets'):state.missileTargets)??[];
  const existing=assignments.find(a=>a.id===operation.requestId),chosen=targets.map(a=>a.uuid);
  if(existing){
   if(existing.targets.some((uuid,i)=>uuid!==chosen[i]))throw new Error('Os alvos desta utilização já foram definidos.');
   return;
  }
  const next=[...assignments,{id:operation.requestId,targets:chosen}].slice(-128);
  await item.actor.update(hana?{'flags.oprpg-native.shurikenTargets':next}:{'flags.oprpg-native.cyborg':{...state,missileTargets:next}});
 });
 const results=[];
 for(let i=0;i<count;i++){
  const parts=i===0?damage.slice(0,first):damage.slice(first+(i-1)*width,first+i*width);
  const missile={...structuredClone(operation),requestId:operation.requestId+':missile:'+i,resolution:{...operation.resolution,cyborgMissiles:0,hanaShuriken:false},extraDamageComponents:i===0?operation.extraDamageComponents:hana?[]:[{formula:'2d6',type:'fire',label:'Míssil · Fogo'}]};
  if(hana&&i>0)missile.resolution={kind:'attack',autoHit:true,damageType:'piercing'};
  results.push(...await resolveAgainstTargets(item,missile,{targets:[targets[i]],damage:parts[0].total,extraDamage:parts.slice(1).map(p=>p.total)}));
 }
 return results;
}
export async function cyborgMissileDialog(message){
 if(!game.user.isGM)throw new Error('O Narrador aplica os projéteis aos alvos.');
 const flags=message.flags['oprpg-native'],item=await fromUuid(flags.itemUUID),esc=value=>foundry.utils.escapeHTML(String(value));
 if(!flags.damage?.length)throw new Error('Use Rolar dano no cartão antes de distribuir os projéteis.');
 const hana=flags.operation.resolution.hanaShuriken,indices=hana?[0,1,2,3,4,5]:[0,1,2];
 const title=hana?'Hana Shuriken · seis shuriken':'Rocket Launcher · três mísseis';
 const marked=[...(game.user.targets??[])].map(t=>t.actor);
 const actors=[...marked,...(globalThis.canvas?.tokens?.placeables??[]).map(t=>t.actor),...game.actors];
 const targets=[...new Map(actors.filter(a=>a?.isOwner&&a.type!=='ship').map(a=>[a.uuid,a])).values()];
 const placeholder=marked.length===1&&targets[0]?.uuid===marked[0]?.uuid?'':'<option value="">Escolha o alvo</option>';
 const choices=placeholder+targets.map(a=>'<option value="'+esc(a.uuid)+'">'+esc(a.token?.name??a.name)+(a.isToken?' · token '+esc(a.token.id.slice(-4)):' · ficha')+'</option>').join('');
 const fields=indices.map(i=>'<label>Alvo do projétil '+(i+1)+'<select required name="target'+i+'">'+choices+'</select></label>').join('');
 return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:540},window:{title},content:'<p>Cada projétil acerta automaticamente. Os modificadores entram apenas no primeiro. Você pode repetir o alvo.</p>'+fields,ok:{label:'Aplicar projéteis',callback:(_e,_b,app)=>{
  const f=app.element.querySelector('form').elements;
  return resolveCyborgMissiles(item,flags.operation,flags.damage,indices.map(i=>targets.find(a=>a.uuid===f.namedItem('target'+i).value)));
 }}});
}
