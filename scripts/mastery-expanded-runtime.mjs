import {swordDamageFloor} from './swordsman-damage.mjs';
import {masteryTrait,masteryParameter,masteryEffect,masteryState} from './mastery-rules.mjs';
import {masteryEffectData} from './mastery-services.mjs';
import {masteryReserve} from './mastery-expanded-services.mjs';
import {masteryPrepared,masteryWeapon,masteryMelee} from './mastery-expanded-rules.mjs';
import {damageInside,actorCommand} from './services.mjs';
import {savingThrowInside} from './target-resolution.mjs';
import {timedBoundary} from './lifecycle.mjs';
import {spendItemUse} from './use-recovery.mjs';

export function masteryDistance(source,target){
 if(!globalThis.canvas?.ready||!canvas.grid?.measurePath)return null;
 const distances=(source?.getActiveTokens?.()??[]).flatMap(a=>(target?.getActiveTokens?.()??[]).filter(b=>a.scene?.id===b.scene?.id).map(b=>canvas.grid.measurePath([a.center,b.center]).distance));return distances.length?Math.min(...distances):null;
}
export async function gainMalandragemInside(actor,event){
 const item=masteryTrait(actor,'malandragem');if(!item)return;
 const state=masteryState(actor);if(event&&(state.scoundrelEvents??[]).includes(event))return;
 const resources=structuredClone(actor.toObject().system.resources),row=masteryReserve(actor,item,resources,'PM',masteryParameter(actor,'malandragem','maximum',actor.system.proficiency.bonus));row.value=Math.min(row.max,row.value+1);
 if(event)state.scoundrelEvents=[...(state.scoundrelEvents??[]),event].slice(-128);
 await actor.update({'system.resources':resources,'flags.oprpg-native.masteries':state});
}
export async function expandedMasteryFailureInside(actor,event){
 await gainMalandragemInside(actor,event);
 const combat=game.combat;if(!combat?.started)return;
 const round=combat.id+':'+combat.round;
 for(const effect of actor.effects){const meta=effect.flags?.['oprpg-native']?.mastery;if(meta?.kind!=='voltage-mark'||meta.lastProc===round)continue;
  const source=await fromUuid(meta.sourceUUID);if(!source||!masteryTrait(source,'voltagem-maxima'))continue;
  await effect.update({'flags.oprpg-native.mastery.lastProc':round});let roll=await new Roll(meta.formula??'5d6').evaluate();roll=await swordDamageFloor(roll);
  await damageInside(actor,{components:[{type:'lightning',amount:roll.total,ignoreResistance:true,immunityHalf:true,bypassTemporaryHP:true,ignoreShieldResistance:true,masteryUnreduced:true}],requestId:effect.uuid+':'+round});
  try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:source}),flavor:'Voltagem Máxima · '+actor.name});}catch{}
 }
}
export async function expandedMasteryAfterUseInside(item,operation){
 const actor=item.actor;if(operation.attack?.hit===false)await expandedMasteryFailureInside(actor,'attack:'+operation.requestId);const state=masteryState(actor),resources=structuredClone(actor.toObject().system.resources);let changed=false;
 if(operation.attack?.critical&&masteryEffect(actor,'bravery')){const feature=masteryTrait(actor,'forcar-bravura');if(feature){const row=masteryReserve(actor,feature,resources,'PB',masteryParameter(actor,'forcar-bravura','maximum',12));row.value=Math.min(row.max,row.value+masteryParameter(actor,'forcar-bravura','critical',2));changed=true;}}
 const special=item.flags?.['oprpg-native']?.masteryAttack;
 if(special==='harite'){
  if(!state.harite||state.harite.remaining<1)throw new Error('A sequência de Retsu Harite terminou.');state.harite.remaining--;changed=true;
 }
 if(special==='hundred'&&!operation.resolution.masteryHundredReply){state.hundredUsed=(state.hundredUsed??0)+1;changed=true;}
 const keepOnMiss=new Set(['powershot','malandragem','atirador-imprevisivel','lanca-grip']);
 for(const effect of actor.effects.filter(e=>e.flags?.['oprpg-native']?.mastery?.kind?.startsWith('prepared:'))){
  const id=effect.flags['oprpg-native'].mastery.kind.slice(9);
  const applied=operation.resolution.masteryComponents?.some(c=>c.label===actor.items.find(i=>i.system.identifier===id)?.name)||id==='twist-the-knife'&&operation.resolution.masteryTwist||id==='ataque-triplo'&&operation.resolution.masteryTriple||id==='mira-elastica'&&masteryWeapon(item,'kabuto')||id==='devorador-de-montanhas'&&operation.resolution.masteryObliteration||id==='finesse-suprema'&&item.type==='technique'||id==='destruicao-de-nucleo'&&operation.resolution.masteryStructureOnly||id==='corpo-carregado'&&item.type==='technique'||id==='eclipse'&&operation.resolution.masteryEclipse;
  if(applied&&!keepOnMiss.has(id))await effect.delete();
 }
 if(operation.resolution.masteryBraveryCredit){const credit=masteryEffect(actor,'bravery-action');if(credit)await credit.delete();}
 if(changed)await actor.update({'system.resources':resources,'flags.oprpg-native.masteries':state});
 if(item.type==='technique'&&masteryTrait(actor,'corpo-carregado')&&[operation.resolution.damageType,...operation.extraDamageComponents.map(c=>c.type)].includes('lightning')){
  const source=masteryTrait(actor,'corpo-carregado'),amount=masteryParameter(actor,'corpo-carregado','temporary',10)*item.system.grade+(actor.getFlag('oprpg-native','lifecycle')?.sulong?masteryParameter(actor,'corpo-carregado','sulong',30):0);
  let choice='replace';if(actor.system.vitality.temporary>0){const {navigationDialog}=await import('./dialog-ui.mjs');choice=await navigationDialog('Corpo Carregado · PV temporários',[{id:'replace',name:'Substituir por '+amount+' PV temporários'},{id:'keep',name:'Manter os '+actor.system.vitality.temporary+' atuais'}]);}
  if(choice==='replace'){const marker='mastery:'+source.id+':'+operation.requestId;await actor.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(source,'mastery-temporary',{boundary:timedBoundary(game.combat,actor,{point:'end'}),...(!game.combat?.started?{seconds:6}:{}),temporarySource:marker})]);await actor.update({'system.vitality.temporary':amount,'flags.oprpg-native.temporarySource':marker});}
 }
}
export async function expandedMasteryTargetInside(item,target,operation,{hit=true,success=false,damage=0}={}){
 const actor=item.actor;if(!actor.items?.some(i=>i.flags?.['oprpg-native']?.mastery?.expanded))return;const source=operation.resolution,marks=target.getFlag('oprpg-native','masteryTargetOperations')??[],key=operation.requestId+':'+actor.uuid;if(marks.includes(key))return;
 if(hit){
  for(const cut of target.effects.filter(e=>e.flags?.['oprpg-native']?.mastery?.kind==='corte-suave'&&e.flags['oprpg-native'].mastery.sourceUUID===actor.uuid))if(operation.attack?.critical)await cut.update({'flags.oprpg-native.mastery.critical':true});
  if(source.masteryNextSaveDisadvantage){const feature=masteryTrait(actor,'eclipse');if(feature)await target.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(feature,'eclipse-next-save',{boundary:timedBoundary(game.combat,target),...(!game.combat?.started?{seconds:6}:{})})]);}
  if(source.masteryHariteLast)await target.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,'harite-lock',{boundary:timedBoundary(game.combat,target),...(!game.combat?.started?{seconds:6}:{})})]);
  if(source.masteryStatus){const feature=masteryTrait(actor,'atirador-imprevisivel');if(feature){const pay=async()=>{const state=masteryState(actor);if((state.unpredictablePaid??[]).includes(operation.requestId))return;const resources=structuredClone(actor.toObject().system.resources);await spendItemUse(feature,resources);state.unpredictablePaid=[...(state.unpredictablePaid??[]),operation.requestId].slice(-64);await actor.update({'system.resources':resources,'flags.oprpg-native.masteries':state});const pending=masteryPrepared(actor,'atirador-imprevisivel');if(pending)await pending.delete();};await (target===actor?pay():actorCommand(actor,pay));await target.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(feature,'unpredictable-status',{statuses:[source.masteryStatus],boundary:timedBoundary(game.combat,target),...(!game.combat?.started?{seconds:6}:{}),operation:operation.requestId})]);}}
  if(source.masteryTwist){const twist=masteryTrait(actor,'twist-the-knife');if(twist)await target.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(twist,'twist-bleeding',{seconds:masteryParameter(actor,'twist-the-knife','duration',60),statuses:['bleeding'],formula:masteryParameter(actor,'twist-the-knife','bleeding','7d10'),dc:masteryParameter(actor,'twist-the-knife','dc',21)})]);}
  if(source.masteryDragonGrip){const feature=masteryTrait(actor,'lanca-e-escudo');if(feature){const update=async()=>{const state=masteryState(actor);state.gripEncounter=game.combat?.started?game.combat.id:null;await actor.update({'flags.oprpg-native.masteries':state});};await (target===actor?update():actorCommand(actor,update));const save=await savingThrowInside(target,'constitution',masteryParameter(actor,'lanca-e-escudo','dc',21));if(!save.success)await target.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(feature,'dragon-grip',{dc:masteryParameter(actor,'lanca-e-escudo','dc',21),encounter:game.combat?.id??null})]);}}
  for(const id of ['powershot','malandragem','lanca-grip']){const pending=masteryPrepared(actor,id);if(pending)await pending.delete();}
 }
 if(!hit&&masteryTrait(actor,'visao-perseguidora')){
  const seen=masteryState(actor).pursued??{},encounter=game.combat?.started?game.combat.id:'outside',stamp=encounter+':'+target.uuid,loss=masteryParameter(actor,'visao-perseguidora','power',3)+(seen[stamp]?0:Math.floor((target.system.challenge?.rating??target.system.challengeRating??0)*masteryParameter(actor,'visao-perseguidora','ndFraction',.5)));
  await target.update({'system.power.value':Math.max(0,target.system.power.value-loss)});const update=async()=>{const state=masteryState(actor);state.pursued={...state.pursued,[stamp]:true};await actor.update({'flags.oprpg-native.masteries':state});};await (target===actor?update():actorCommand(actor,update));
 }
 if(hit&&damage>0&&(operation.extraDamageComponents?.some(c=>c.type==='lightning')||source.damageType==='lightning')){
  const feature=masteryTrait(actor,'voltagem-maxima');if(feature&&!target.effects.some(e=>e.flags?.['oprpg-native']?.mastery?.kind==='voltage-mark'&&e.flags['oprpg-native'].mastery.sourceUUID===actor.uuid))await target.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(feature,'voltage-mark',{encounter:game.combat?.started?game.combat.id:null,formula:masteryParameter(actor,'voltagem-maxima','retaliation','5d6')})]);
 }
 await target.update({'flags.oprpg-native.masteryTargetOperations':[...marks,key].slice(-128)});
}
export async function expandedMasteryTickInside(actor,{start=false,encounterEnded=null}={}){
 const state=masteryState(actor),combat=game.combat,epoch=combat?.started?combat.id+':'+combat.round+':'+combat.turn:null,ending=!start&&state.activeTurn&&state.activeTurn!==epoch,beginning=start&&epoch&&state.activeTurn!==epoch;let stateChanged=false;
 if(beginning){state.activeTurn=epoch;stateChanged=true;const own=combat.combatant?.token?.object;if(own&&masteryTrait(actor,'dominio-dos-cem-punhos')){state.hundredAttacks=canvas.tokens.placeables.filter(t=>t!==own&&t.actor&&t.document.disposition*own.document.disposition<0&&canvas.grid.measurePath([own.center,t.center]).distance<=masteryParameter(actor,'dominio-dos-cem-punhos','range',3)).length;state.hundredUsed=0;}}
 if(ending){delete state.activeTurn;stateChanged=true;}
 for(const effect of [...actor.effects]){
  const meta=effect.flags?.['oprpg-native']?.mastery;if(!meta)continue;
  if(meta.encounter===null&&combat?.started&&['bravery','mastery-temporary','corte-suave','dragon-grip','voltage-mark'].includes(meta.kind))await effect.update({'flags.oprpg-native.mastery.encounter':combat.id});
  if(meta.kind==='hashogeki'&&ending){const base=actor.system.defense.breakdown.withoutHashogeki,next=meta.defense-masteryParameter(actor,'danca-dos-8-impactos','decay',1);if(next<=base)await effect.delete();else await effect.update({'flags.oprpg-native.mastery.defense':next});}
  if(meta.kind==='corte-suave'&&ending&&actor.system.vitality.value>0){const count=(meta.steps??1)*(meta.critical?2:1),formula=meta.die.replace(/^(\d+)d/i,(_m,n)=>Number(n)*count+'d'),roll=await new Roll(formula).evaluate();await effect.update({'flags.oprpg-native.mastery.steps':(meta.steps??1)+1});await damageInside(actor,{components:[{type:'slashing',amount:roll.total}],requestId:effect.uuid+':'+epoch});await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:'Corte Suave · dano crescente'});}
  if(meta.kind==='corte-suave'&&actor.system.vitality.value===0)await effect.delete();
  if(meta.kind==='dragon-grip'&&ending){const save=await savingThrowInside(actor,'constitution',meta.dc);if(save.success)await effect.delete();}
  if(meta.kind==='infernal-return'&&meta.until<=game.time.worldTime){await actor.update({'system.vitality.value':Math.min(actor.system.vitality.max,meta.wakeHP??actor.system.progression.level)});}
  if(meta.kind==='amado-pela-lua'&&meta.until<=game.time.worldTime&&actor.getFlag('oprpg-native','lifecycle')?.sulong?.mastery===meta.sourceItem)await actor.update({'flags.oprpg-native.lifecycle.-=sulong':null});
 }
 if(encounterEnded){state.scoundrelStops=0;state.scoundrelEvents=[];delete state.braveryEncounter;delete state.kiryuEncounter;stateChanged=true;const resources=actor.toObject().system.resources.map(r=>r.id.startsWith('mastery:malandragem:')||r.id.startsWith('mastery:forcar-bravura:')?{...r,value:0}:r);await actor.update({'system.resources':resources});}
 const temporary=actor.getFlag('oprpg-native','temporarySource');if(temporary?.startsWith('mastery:')&&!actor.effects.some(e=>e.flags?.['oprpg-native']?.mastery?.temporarySource===temporary&&(e.flags['oprpg-native'].mastery.until??Infinity)>game.time.worldTime))await actor.update({'system.vitality.temporary':0,'flags.oprpg-native.temporarySource':null});
 if(stateChanged)await actor.update({'flags.oprpg-native.masteries':state});
}
export async function clearExpandedMasteryRestInside(actor){const effects=actor.effects.filter(e=>e.flags?.['oprpg-native']?.mastery?.rest);if(effects.length)await actor.deleteEmbeddedDocuments('ActiveEffect',effects.map(e=>e.id));}

export async function observeExpandedMasteryMessage(message){
 if(!game.user.isGM)return;
 const flags=message.flags?.['oprpg-native'],operation=flags?.operation;if(!operation?.attack||!flags.actorUUID||operation.prepared)return;
 const actor=await fromUuid(flags.actorUUID);let item=operation.itemUUID?await fromUuid(operation.itemUUID):null;if(!item&&operation.unarmed)item={actor,type:'weapon',system:{identifier:'unarmed',tags:[],weapon:{properties:[]}},flags:{}};if(!actor||!item||item.actor?.uuid!==actor.uuid||!actor.testUserPermission(message.author,'OWNER'))return;
 const results=flags.card?.targetResults??[],victims=await Promise.all(results.map(r=>fromUuid(r.actorUUID)));if(!masteryTrait(actor,'visao-perseguidora')&&!masteryTrait(actor,'golpe-ressoante')&&!victims.some(a=>a&&masteryTrait(a,'ceifeiro-macabro')))return;
 const claim=await actorCommand(actor,async()=>{const state=masteryState(actor);if((state.chatOperations??[]).includes(operation.requestId))return false;state.chatOperations=[...(state.chatOperations??[]),operation.requestId].slice(-128);await actor.update({'flags.oprpg-native.masteries':state});return true;});if(!claim)return;
 if(masteryTrait(actor,'visao-perseguidora'))for(const result of results.filter(r=>!r.hit)){const target=await fromUuid(result.actorUUID);if(target)await actorCommand(target,()=>expandedMasteryTargetInside(item,target,operation,{hit:false}));}
 const melee=operation.unarmed||operation.cyborg?.melee||masteryMelee(item,operation.activity),resonant=masteryTrait(actor,'golpe-ressoante');
 if(melee&&(item.type==='weapon'||item.flags?.['oprpg-native']?.masteryCommon||operation.unarmed)&&resonant&&globalThis.canvas?.ready){
  const targets=[...new Map(canvas.tokens.placeables.filter(t=>{const distance=t.actor&&masteryDistance(actor,t.actor);return t.actor&&t.actor.uuid!==actor.uuid&&distance!==null&&distance<=masteryParameter(actor,'golpe-ressoante','range',1.5);}).map(t=>[t.actor.uuid,t.actor])).values()];
  for(const target of targets)await actorCommand(target,()=>damageInside(target,{components:[{type:'thunder',amount:masteryParameter(actor,'golpe-ressoante','auraDamage',5)}],sourceUUID:actor.uuid,requestId:operation.requestId+':resonant:'+target.uuid}));
 }
 for(const result of results){const target=await fromUuid(result.actorUUID),feature=target&&masteryTrait(target,'ceifeiro-macabro'),distance=target&&masteryDistance(actor,target);if(!feature||distance===null||distance>masteryParameter(target,'ceifeiro-macabro','range',3)||!target.items.some(i=>masteryWeapon(i,'foice')&&i.system.equipment.equipped))continue;
  const requestId=operation.requestId+':reaper:'+target.uuid;if((actor.getFlag('oprpg-native','damageOperations')??[]).includes(requestId))continue;const roll=await new Roll(masteryParameter(target,'ceifeiro-macabro','damage','2d6')).evaluate();await actorCommand(actor,()=>damageInside(actor,{components:[{type:'slashing',amount:roll.total}],sourceUUID:target.uuid,requestId}));try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:target}),flavor:'Ceifeiro Macabro · retaliação'});}catch{}
 }
}
