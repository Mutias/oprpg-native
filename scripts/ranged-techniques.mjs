import {atiradorEffect,isAtiradorRangedAttack} from './atirador-rules.mjs';
import {timedBoundary,lifecycleOf} from './lifecycle.mjs';
import {effectiveWeaponRanges} from './weapon-mechanics.mjs';

const NS='oprpg-native', shot=Symbol('disparo de interrupção');
const data=effect=>effect.flags[NS].atirador;
const prepared=['acerto-debilitante','ruptura'];
import {rangedKey as key,rangedTargets as targets} from './technique-catalog.mjs';
export {ranged as configure} from './technique-catalog.mjs';

async function choose(title,content,choices,fallback){
 const Dialog=globalThis.foundry?.applications?.api?.DialogV2;
 if(!Dialog?.wait)return fallback;
 const result=await Dialog.wait({window:{title},content,buttons:Object.entries(choices).map(([action,label])=>({action,label,callback:()=>action})),rejectClose:false});
 return result||fallback;
}
async function mark(actor,kind,name,{seconds=60,point,next=true,rule,...fields}={}){
 const {atiradorEffectData}=await import('./atirador-services.mjs');
 const boundary=point&&timedBoundary(game.combat,actor,{point,next});
 const old=atiradorEffect(actor,kind);
 const effect=atiradorEffectData(actor,kind,{name,seconds:boundary?86400:point?6:seconds,boundary,...fields});
 if(rule)effect.flags[NS].techniqueRule=rule;
 if(kind==='overwatch'){
  const concentration=lifecycleOf(actor).concentration;
  if(concentration)Object.assign(effect.flags[NS],{concentrationSource:actor.uuid,concentrationId:concentration.id});
 }
 await actor.createEmbeddedDocuments('ActiveEffect',[effect]);
 if(old)await old.delete();
}
const musket=actor=>[...actor.items].find(i=>i.type==='weapon'&&i.system.identifier==='mosquete');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/canvas.dimensions.distancePixels;
async function placement(actor,old){
 if(!globalThis.canvas?.ready)throw new Error('Abra uma cena para posicionar Overwatch.');
 const radius=old?.radius??3*canvas.dimensions.distancePixels;
 const region=await canvas.regions.placeRegion({name:'Overwatch',shapes:[{type:'circle',x:0,y:0,radius}],levels:[canvas.level.id],color:game.user.color,displayMeasurements:true},{create:false});
 if(!region)throw new Error('Posicionamento cancelado.');
 const center=region.toObject().shapes[0];
 if(old&&(old.scene!==canvas.scene.uuid||distance(old,center)>6))throw new Error('Desloque o centro em até 6 m na mesma cena.');
 const weapon=musket(actor),limit=weapon&&effectiveWeaponRanges(weapon).maxMeters;
 if(!old&&limit>0&&!actor.getActiveTokens().some(t=>distance(t.center,center)<=limit))throw new Error('Centro fora do alcance do mosquete.');
 return {x:center.x,y:center.y,radius,scene:canvas.scene.uuid,level:canvas.level.id};
}

export async function prepare(item,ctx){
 const {activity,resolution,options={}}=ctx,actor=item.actor,id=key(item),trigger=options[shot];
 if(targets.has(id))resolution.techniqueTarget=true;
 if(id==='acerto-debilitante')resolution.kind='utility';
 if(id==='defesa-improvisada'){
  const amounts=Object.fromEntries(Array.from({length:8},(_,i)=>[i,'+'+i+' PP · '+(6+i*2)+'d8']));
  const extra=options.defensePP??Number(await choose(item.name,'PP adicionais para reduzir o dano',amounts,'0'));
  if(!Number.isInteger(extra)||extra<0||extra>7)throw new Error('Gaste de 0 a 7 PP adicionais.');
  activity.powerCost+=extra;
  resolution.defenseDice=6+2*extra;
 }
 if(id==='overwatch'){
  const active=atiradorEffect(actor,id);
  resolution.center=await placement(actor,active&&data(active).center);
  activity.ammunitionCost=0;
  if(active){
   resolution.moveCenter=true;
   Object.assign(activity,{activation:'bonus',powerCost:0,concentration:false});
   resolution.countsAsTechnique=false;
  }
 }
 if(id==='quick-draw'){
  resolution.kind=trigger?'attack':'utility';
  activity.damageFormula=trigger?'2d10':'';
  if(trigger)resolution.damageType=trigger.type;
 }
 if(trigger){
  Object.assign(activity,{activation:'other',powerCost:0});
  Object.assign(resolution,{ignoreBudget:true,countsAsTechnique:false,techniqueTarget:true,interrupt:trigger.kind});
  if(trigger.kind==='overwatch'){
   activity.ammunitionCost=1;
   Object.assign(resolution,{secondarySaveAttribute:'constitution',saveDC:trigger.dc});
  }
 }
 if(resolution.kind==='attack'){
  if(atiradorEffect(actor,'covering'))ctx.disadvantage=true;
  if(item.type==='weapon'){
   if(atiradorEffect(actor,'zona-do-atirador'))ctx.advantage=true;
   if(isAtiradorRangedAttack(item,activity,resolution)){
    resolution.preparedShots=prepared.flatMap(kind=>{
     const effect=atiradorEffect(actor,kind);
     return effect?[effect.id]:[];
    });
    if(resolution.preparedShots.length)resolution.techniqueTarget=true;
   }
  }
 }
}

export async function endWatch(actor){
 const watch=atiradorEffect(actor,'overwatch');
 if(watch){
  const state=lifecycleOf(actor);
  if(state.concentration?.id===watch.flags[NS].concentrationId&&state.concentration){
   delete state.concentration;
   await actor.update({'flags.oprpg-native.lifecycle':state});
  }
  await watch.delete();
 }
}
export async function after(item,operation){
 if(operation.prepared)return;
 const actor=item.actor,id=key(item),{activity,resolution:r}=operation;
 if(r.kind==='attack')await atiradorEffect(actor,'covering')?.delete();
 if(id!=='overwatch'&&!(item.type==='weapon'&&r.kind==='attack'))await endWatch(actor);
 if(!id||r.interrupt)return;
 const dc=()=>r.saveDC??(actor.type==='npc'?actor.system.saveDifficulty:8+actor.system.attributes[activity.attribute].modifier+actor.system.proficiency.bonus);
 if(id==='manobra-evasiva')await mark(actor,id,'Manobra Evasiva · +3 CR · até 9 m sem reações',{point:'start'});
 if(id==='defesa-improvisada')await mark(actor,id,'Defesa Improvisada · '+r.defenseDice+'d8',{dice:r.defenseDice,seconds:6});
 if(prepared.includes(id))await mark(actor,id,item.name+' · próximo acerto à distância',{point:id==='ruptura'?'start':'end',dc:dc()});
 if(id==='quick-draw')await mark(actor,id,item.name+' · início de cada turno',{itemId:item.id});
 if(id==='overwatch'){
  const watch=atiradorEffect(actor,'overwatch');
  if(watch&&r.moveCenter)await watch.update({'flags.oprpg-native.atirador.center':r.center});
  else await mark(actor,id,'Overwatch · use novamente para mover até 6 m',{center:r.center,dc:dc()});
 }
}

async function rollValue(actor,formula,flavor){
 const roll=await new Roll(formula).evaluate();
 await roll.toMessage?.({speaker:globalThis.ChatMessage?.getSpeaker?.({actor}),flavor});
 return roll.total;
}
export async function damage(actor,amount,options={}){
 const defense=atiradorEffect(actor,'defesa-improvisada');
 if(!defense||!options.attack||amount<=0||options.ignoreReductions||options.bypassMitigation)return amount;
 const reduction=await rollValue(actor,data(defense).dice+'d8','Defesa Improvisada');
 await defense.delete();
 return Math.max(0,amount-reduction);
}
async function extraDamage(actor,sourceUUID,formula,type,name){
 const {damageInside}=await import('./services.mjs');
 const amount=await rollValue(actor,formula,name);
 return damageInside(actor,{sourceUUID,components:[{amount,type}],attack:type!=='true',requestId:foundry.utils.randomID()});
}
async function save(actor,dc){
 const {savingThrowInside}=await import('./target-resolution.mjs');
 return (await savingThrowInside(actor,'constitution',dc,{disadvantage:true})).success;
}
export async function target(item,operation,actor,{hit,success,secondaryPassed,amount,result}){
 if(!hit||actor.type==='ship')return;
 const id=key(item),source=item.actor,r=operation.resolution;
 if(id==='zona-do-atirador'){
  await mark(source,id,'Zona do Atirador · vantagem nos ataques comuns');
  if(source.system.vitality.temporary<=60){
   const temporarySource='zona:'+operation.requestId,state=lifecycleOf(source);
   state.timers=[...state.timers??[],{time:game.time.worldTime+60,temporarySource}];
   await source.update({'system.vitality.temporary':60,'flags.oprpg-native.temporarySource':temporarySource,'flags.oprpg-native.lifecycle':state});
  }
 }
 if(id==='covering')await mark(actor,id,'Covering · desvantagem no próximo ataque',{point:'end'});
 if(id==='mira-cruel')await mark(actor,id,'Mira Cruel · metade do deslocamento',{point:'end',rule:{halfMovement:true}});
 if(id==='saida-forcada'&&!success){
  const combat=game.combat,last=combat?.turns?.at(-1)?.actor;
  await mark(actor,id,'Saída Forçada · sem reação nesta rodada',{seconds:6,boundary:last&&timedBoundary(combat,last,{next:false}),rule:{blockReaction:true}});
 }
 if(id==='tiro-de-advertencia'&&!secondaryPassed){
  const action=await choose(item.name,'Escolha da criatura atingida',{move:'Mover',action:'Agir'},'action')==='action';
  await mark(actor,id,'Tiro de Advertência · '+(action?'sem movimento':'sem ação')+', reação ou bônus',{point:'end',rule:{blockBonus:true,blockReaction:true,noMovement:action,blockAction:!action}});
 }
 if(id==='headshot'&&operation.attack?.natural===20&&amount>0&&!result?.prevented&&!actor.system.damageMitigation?.immunities?.includes('piercing')){
  const outcome=await choose('Headshot','A criatura precisa da cabeça atingida para sobreviver? Se ela tiver Ações Lendárias ou for inelegível, escolha dano extra.',{none:'Imune ao dano',extra:'+6d10 Perfurante',kill:'Morte'},'none');
  if(outcome==='kill')await actor.update({'system.vitality.value':0,'system.vitalityState.dead':true});
  if(outcome==='extra')await extraDamage(actor,source.uuid,'6d10','piercing','Headshot');
 }
 if(r.interrupt==='quick-draw'){
  const choice=await choose('Quick Draw','Escolha o efeito do acerto',{damage:'+2d10',stop:'Movimento zero',action:'Sem ação'},'damage');
  if(choice==='damage')await extraDamage(actor,source.uuid,'2d10',r.damageType,'Quick Draw');
  else await mark(actor,'quick-draw-hit','Quick Draw · '+(choice==='stop'?'sem movimento':'sem ação'),{point:'end',next:false,rule:{noMovement:choice==='stop',blockAction:choice==='action'}});
 }
 if(item.type==='weapon'){
  for(const kind of prepared){
   const effect=atiradorEffect(source,kind);
   if(!effect||!r.preparedShots?.includes(effect.id))continue;
   const {dc}=data(effect);
   await effect.delete();
   if(kind==='ruptura')await mark(actor,'ruptura-hit','Ruptura · 8d10 Verdadeiro se mover voluntariamente · Medicina CD 20',{sourceUUID:source.uuid});
   else if(!await save(actor,dc))await mark(actor,'debilitado','Acerto Debilitante · ação ou poderosa, sem bônus ou reação, metade do deslocamento',{dc,rule:{blockBonus:true,blockReaction:true,exclusiveActions:true,halfMovement:true}});
  }
 }
 if((id==='quick-fire'||r.interrupt==='overwatch')&&!secondaryPassed&&game.combat?.combatant?.actor?.uuid===actor.uuid){
  await game.combat.nextTurn();
 }
}

export async function rangedMovement(actor){
 const wound=atiradorEffect(actor,'ruptura-hit');
 if(wound&&!data(wound).moved)await wound.update({'flags.oprpg-native.atirador.moved':true});
}
async function fire(item,victim,trigger,targetDistance){
 const {useActivity,rollDamage}=await import('./services.mjs');
 const {resolveAgainstTargets}=await import('./target-resolution.mjs');
 const {operation}=await useActivity(item,{twoHands:item.type==='weapon',targetDistance,targetActorUUID:victim.uuid,targetCR:victim.system.defense.rating,requestId:foundry.utils.randomID(),techniqueOptions:{[shot]:trigger}});
 const {components}=await rollDamage(item,{operation,critical:operation.attack.critical,createMessage:false});
 await resolveAgainstTargets(item,operation,{targets:[victim],damage:components[0].total,extraDamage:components.slice(1).map(c=>c.total),distance:targetDistance});
}
async function interrupts(victim,kind){
 if(!globalThis.game?.user?.isGM||!game.combat?.started||!globalThis.canvas?.ready)return;
 const {masteryDistance}=await import('./mastery-expanded-runtime.mjs');
 const combat=game.combat,round=combat.round,index=combat.turn;
 for(const {actor} of combat.turns){
  if(!actor||actor.uuid===victim.uuid||actor.statuses?.has('incapacitated')||actor.system.vitalityState?.dead)continue;
  const effect=atiradorEffect(actor,kind);
  if(!effect)continue;
  const {center,dc,itemId}=data(effect),range=masteryDistance(actor,victim);
  if(range===null)continue;
  const quick=kind==='quick-draw';
  if(quick?range>15:!center||center.scene!==canvas.scene.uuid||center.level!==canvas.level.id||!victim.getActiveTokens().some(t=>distance(t.center,center)<=center.radius/canvas.dimensions.distancePixels))continue;
  const item=quick?actor.items.get(itemId):musket(actor);
  if(!item){ui.notifications.warn('Disparo indisponível. Confira a técnica ou o mosquete de '+actor.name);continue;}
  const options=quick?{skip:'Não disparar',piercing:'Perfurante',bludgeoning:'Contundente'}:{skip:'Não disparar',fire:'Atacar'};
  const choice=await choose((quick?'Quick Draw':'Overwatch')+' · '+actor.name,'Disparar contra a criatura em turno? Confirme a visibilidade e o alcance.',options,'skip');
  if(choice==='skip')continue;
  if(combat.round!==round||combat.turn!==index)return true;
  await fire(item,victim,{kind,dc,type:choice},range);
  if(combat.round!==round||combat.turn!==index||victim.system.vitalityState?.dead)return true;
 }
}
const awaitingGM=new Map();
export function registerRanged(){
 Hooks.on('updateActor',async(actor,changes,options,userId)=>{
  const message=changes.flags?.[NS]?.overwatchReply??changes.flags?.[NS]?.overwatch;
  if(!message||typeof message.id!=='string'||message.id.length!==16)return;
  const gm=game.users.activeGM;
  if(!gm)return;
  if(userId===gm.id){
   const pending=awaitingGM.get(message.id);
   if(pending?.uuid===actor.uuid)pending.resolve(actor.getFlag(NS,'overwatchReply')?.interrupted!==false);
   return;
  }
  const requester=game.users.get(userId);
  if(game.user.id!==gm.id||!requester||!actor.testUserPermission(requester,'OWNER')||
     !game.combat?.started||game.combat.combatant?.actor?.uuid!==actor.uuid)return;
  const request=actor.getFlag(NS,'overwatch');
  if(request?.id!==message.id)return;
  const item=actor.items.get(request.itemId);
  if(request.itemId!=='common'&&(!item||item.system.activity?.activation!=='action'))return;
  let interrupted=true;
  try{interrupted=Boolean(await interrupts(actor,'overwatch'));}
  catch(error){ui.notifications.error(error.message);}
  await actor.setFlag(NS,'overwatchReply',{id:message.id,interrupted});
 });
}
async function requestInterrupt(item){
 if(game.user.isGM)return interrupts(item.actor,'overwatch');
 if(!game.users.activeGM)throw new Error('Um mestre conectado precisa resolver Overwatch.');
 const id=foundry.utils.randomID(),uuid=item.actor.uuid;
 let timer;
 const response=new Promise(resolve=>{
  awaitingGM.set(id,{resolve,uuid});
  timer=setTimeout(()=>resolve(null),90000);
 });
 try{
  await item.actor.setFlag(NS,'overwatch',{id,itemId:item.id});
  const stopped=await response;
  if(stopped===null)throw new Error('Overwatch sem resposta do mestre. A ação não foi gasta.');
  return stopped;
 }finally{clearTimeout(timer);awaitingGM.delete(id);}
}
export async function beforeUse(item,options={}){
 if(options[shot]||item.system.activity?.activation!=='action'||!game.combat?.started||
    game.combat.combatant?.actor?.uuid!==item.actor.uuid||
    !game.combat.turns.some(t=>t.actor?.uuid!==item.actor.uuid&&atiradorEffect(t.actor,'overwatch')))return;
 if(await requestInterrupt(item))throw new Error('Overwatch interrompeu a ação.');
}
export async function turn(actor,point){
 if(point==='start'){
  if(game.combat?.turns?.some(t=>atiradorEffect(t.actor,'quick-draw'))){
   setTimeout(()=>interrupts(actor,'quick-draw').catch(error=>ui.notifications.error(error.message)),0);
  }
  return;
 }
 const debuff=atiradorEffect(actor,'debilitado');
 if(debuff&&await choose('Acerto Debilitante','Repetir a salvaguarda de Constituição com desvantagem?',{yes:'Rolar',no:'Manter'},'yes')==='yes'&&await save(actor,data(debuff).dc))await debuff.delete();
 const wound=atiradorEffect(actor,'ruptura-hit');
 if(wound){
  const {moved,sourceUUID}=data(wound);
  const outcome=await choose('Ruptura','Confirme se houve movimento voluntário. Empurrões e deslocamentos forçados não causam dano.',{still:'Não houve',move:'Movimento voluntário',treated:'Tratado com ação e Medicina CD 20'},moved?'move':'still');
  if(outcome==='treated')await wound.delete();
  else{
   if(outcome==='move')await extraDamage(actor,sourceUUID,'8d10','true','Ruptura');
   if(moved)await wound.update({'flags.oprpg-native.atirador.moved':false});
  }
 }
}


