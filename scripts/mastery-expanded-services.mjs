import {temporaryHP,DAMAGE_TYPES} from './engine.mjs';
import {EXPANDED_MASTERY_DEFINITIONS} from './mastery-expanded-catalog.mjs';
import {masteryMetadata,masteryParameter,masteryEffect,masteryState,masteryTrait,assertMasteryActivity} from './mastery-rules.mjs';
import {masteryEffectData} from './mastery-services.mjs';
import {masteryPrepared} from './mastery-expanded-rules.mjs';
import {equippedWeapons} from './equipment-state.mjs';
import {hakiEnabled} from './haki-rules.mjs';
import {spendItemUse,showRecoveryRoll} from './use-recovery.mjs';
import {activationPlan,combatContext} from './combat-rules.mjs';
import {damageInside,healInside} from './services.mjs';
import {timedBoundary,lifecycleOf} from './lifecycle.mjs';
import {postItemDescription} from './item-description.mjs';

const COMPASS=['Norte','Nordeste','Leste','Sudeste','Sul','Sudoeste','Oeste','Noroeste'];
export function masteryReserve(actor,item,resources,key,maximum,{initial=0}={}){
 const id='mastery:'+item.system.identifier+':'+key;let row=resources.find(r=>r.id===id);
 if(!row){row={id,name:item.name+' · '+key,source:item.uuid,value:initial,max:maximum,recovery:'none'};resources.push(row);}
 row.max=maximum;row.value=Math.min(maximum,row.value);return row;
}
export async function masteryActivityItem(item,key,data){
 const actor=item.actor,identifier=item.uuid+':'+key,existing=actor.items.find(i=>i.getFlag('oprpg-native','masteryActivityKey')===identifier),source={...data,flags:{...data.flags,'oprpg-native':{...data.flags?.['oprpg-native'],masteryGift:item.system.identifier,masteryActivityKey:identifier}}};
 if(existing){await existing.update(source);return existing;}
 return (await actor.createEmbeddedDocuments('Item',[source]))[0];
}
async function describe(item,note=''){
 await postItemDescription(item);
 if(note)ui.notifications.info(note);
}
export async function operateExpandedMasteryInside(item,{choice,points=1,amount=0,targets=[...(globalThis.game?.user?.targets??[])].map(t=>t.actor).filter(Boolean),rollMessage=null,temporaryChoice,damageType}={}){
 const actor=item.actor,id=item.system.identifier,definition=EXPANDED_MASTERY_DEFINITIONS[id];
 if(!definition||!masteryTrait(actor,id))throw new Error('A característica ou seu efeito está desativado.');
 choice??=definition.options?.[0]?.id??'activate';
 if(!Number.isSafeInteger(points)||points<0||points>1000||!Number.isSafeInteger(amount)||amount<0||amount>1000000)throw new Error('Informe quantidades inteiras dentro dos limites do formulário.');
 if(definition.options&&!definition.options.some(o=>o.id===choice))throw new Error('Escolha uma atividade da característica.');
 const p=(key,fallback=0)=>masteryParameter(actor,id,key,fallback),resources=structuredClone(actor.toObject().system.resources),state=masteryState(actor),updates={},effects=[],context=combatContext(game.combat,actor);
 const active=masteryEffect(actor,id);
 if(definition.action==='toggle'&&active&&(choice==='activate'||!definition.options)){await active.delete();if(id==='corpo-forjado-ignicao'){const conv=masteryPrepared(actor,'corpo-forjado-ignicao');if(conv)await conv.delete();}if(id==='amado-pela-lua')await actor.update({'flags.oprpg-native.lifecycle.-=sulong':null});return {ended:true};}
 if(id==='corpo-forjado-ignicao'&&choice==='convert'){
  if(!active)throw new Error('Ative Corpo Forjado: Ignição antes de preparar a conversão de Técnica para Fogo.');
  const old=masteryPrepared(actor,'corpo-forjado-ignicao');if(old){await old.delete();return {ended:true};}
  await actor.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,'prepared:corpo-forjado-ignicao')]);return {prepared:true};
 }
 if(definition.action==='reference'||definition.action==='passive')return describe(item);
 if(id==='killer-instinct'){
  const existing=masteryEffect(actor,'killer-instinct-rush');if(existing){await existing.delete();return {ended:true};}
  await actor.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,'killer-instinct-rush',{rules:[{kind:'movementBonus',key:'distance',amount:p('movement',6),scale:'fixed'}]})]);return {applied:true};
 }
 if(id==='dominio-dos-cem-punhos'&&['attack','reply'].includes(choice)){
  if(choice==='reply'&&!active)throw new Error('Ative a posição punitiva de Domínio dos Cem Punhos antes de realizar ataques em resposta.');
  if(choice==='attack'&&context){
   if(!context.isOwnTurn)throw new Error('Os ataques adicionais de Domínio dos Cem Punhos só podem ser feitos no seu turno.');
   const maxAtk=state.hundredAttacks??0,usedAtk=state.hundredUsed??0;
   if(maxAtk<1)throw new Error('Nenhum inimigo hostil a até '+p('range',3)+' m no início do seu turno.');
   if(usedAtk>=maxAtk)throw new Error('Todos os '+maxAtk+' ataques adicionais de Domínio dos Cem Punhos deste turno já foram usados.');
  }
  const attack=await masteryActivityItem(item,'hundred-'+choice,{name:'Cem Punhos · '+(choice==='reply'?'resposta punitiva':'ataque adicional'),type:'feature',img:item.img,system:{description:item.system.description,activity:{activation:'other',attribute:item.system.activity.attribute,damageFormula:p('damage','1d12 + 6'),range:'Corpo a corpo',proficient:true},resolution:{kind:'attack',damageType:'bludgeoning',addAttributeToAttack:true,addAttributeToDamage:false,ignoreBudget:true,masteryHundredReply:choice==='reply'}},flags:{'oprpg-native':{masteryAttack:'hundred',masteryCommon:true}}});const {createActivityCard}=await import('./activity-chat.mjs');return createActivityCard(attack);
 }
 if(id==='garra-de-dragao'&&choice==='counter'){
  const counter=await masteryActivityItem(item,'dragon-claw-counter',{name:'Garra de Dragão · contra-ataque',type:'feature',img:item.img,system:{description:item.system.description,activity:{activation:'other',attribute:item.system.activity.attribute,damageFormula:p('damage','2d10'),range:'1,5 metro',proficient:true},resolution:{kind:'attack',autoHit:true,damageType:'bludgeoning',addAttributeToAttack:false,addAttributeToDamage:false,ignoreBudget:true}},flags:{'oprpg-native':{masteryGift:id,masteryTransient:true}}});const {createActivityCard}=await import('./activity-chat.mjs');return createActivityCard(counter);
 }
 if(definition.action==='attack'||definition.action==='save'){
  if(id==='twist-the-knife'){const weapon=actor.items.get(item.getFlag('oprpg-native','masteryWeapon'));if(!weapon||weapon.type!=='weapon')throw new Error('Escolha uma arma ou objeto no campo Arma de origem.');if(!masteryPrepared(actor,id))await actor.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,'prepared:'+id)]);const {createActivityCard}=await import('./activity-chat.mjs');return createActivityCard(weapon);}
  if(id==='fogo-inato'){
   if(amount<1)throw new Error('Informe o maior dano de Fogo causado pelo ataque original.');
   if(context&&state.innateFireEpoch===context.globalEpoch)throw new Error('Fogo Inato só pode ser usado uma vez por turno.');
   await item.update({'system.activity.damageFormula':String(Math.floor(amount/2)+points*p('extra',2))});
   if(context){state.innateFireEpoch=context.globalEpoch;await actor.update({'flags.oprpg-native.masteries':state});}
  }
  if(id==='garra-de-dragao'){
   const roundKey=context?context.encounter+':'+context.round:null;
   if(roundKey&&state.dragonClawRound===roundKey)assertMasteryActivity(item,{activation:'reaction',powerCost:0});
  }
  const {createActivityCard}=await import('./activity-chat.mjs');return createActivityCard(item);
 }
 if(definition.action==='auras')throw new Error('Escolha as auras pelo botão Escolher auras da característica.');
 if(id==='aura-abissal'&&!active&&!hakiEnabled(actor,'presenca-esmagadora'))throw new Error('Aura Abissal exige o talento Presença Esmagadora (Haki do Rei) aprendido e ativo.');
 if(id==='de-volta-do-inferno'&&!actor.system.vitalityState?.dead&&actor.system.vitality.value>0)throw new Error('De Volta do Inferno só pode ser ativado ao morrer (0 PV / morto).');
 if(id==='forcar-bravura'&&context&&!context.isOwnTurn)throw new Error('Forçar Bravura só pode ser ativado e gasto no seu turno.');
 if(id==='malandragem'&&choice==='end-turn')assertMasteryActivity(item,{activation:'reaction',powerCost:0});
 let payUse=Boolean(definition.uses)&&definition.action!=='prepare'&&!(id==='percepcao-verdadeira'&&choice==='senses')&&!(id==='golpe-ressoante'&&choice==='aura')&&!(id==='lanca-e-escudo'&&choice==='grip'),activation=id==='golpe-ressoante'&&choice!=='aura'||id==='oni-muso'&&choice==='stomp'?'bonus':id==='malandragem'&&choice==='end-turn'?'reaction':definition.activation??'other',recovery;
 const plan=activationPlan(actor.system.combat.state,{context,category:'common',activation});if(payUse)recovery=await spendItemUse(item,resources);
 let pendingHeal=0;
 if(definition.action==='prepare'){
  if(definition.uses&&(resources.find(r=>r.id==='item:'+item.id)?.value??item.system.uses.value)<1)throw new Error('Não há usos disponíveis.');
  const old=masteryPrepared(actor,id);if(old){await old.delete();return {ended:true};}
  if(['powershot','atirador-imprevisivel','mira-elastica'].includes(id)&&context&&state.oncePerTurn?.[id]===context.ownEpoch)throw new Error(item.name+' só pode ser usado uma vez por turno.');
  if(id==='mira-elastica'&&points>=p('dice',6))throw new Error('Mira Elástica precisa manter pelo menos um dado de dano.');
  if(id==='finesse-suprema'&&points>p('dice',3))throw new Error('Finesse Suprema permite no máximo três dados adicionais.');
  if(id==='devorador-de-montanhas'&&choice==='echo'){
   if(equippedWeapons(actor).filter(e=>e.item.system.weapon?.properties?.some(prop=>/pesada|duas m[aã]os/i.test(prop))).reduce((sum,e)=>sum+e.count,0)<2)throw new Error('Força Ecoante exige empunhar duas armas Pesadas ou de Duas Mãos.');
   if(amount<2)throw new Error('Informe o dano causado pelo ataque comum (mínimo 2).');
   if(!Object.hasOwn(DAMAGE_TYPES,damageType))throw new Error('Escolha o tipo do dano do ataque original.');
   const {createActivityCard}=await import('./activity-chat.mjs');
   const data={name:'Força Ecoante',type:'feature',img:item.img,system:{description:item.system.description,activity:{activation:'other',attribute:item.system.activity.attribute,damageFormula:String(Math.floor(amount/2)),range:'Cone de '+p('cone',9)+' metros',area:{shape:'cone',distance:p('cone',9)}},resolution:{kind:'save',saveAttribute:'dexterity',onSave:'half',damageType,structureMultiplier:p('structure',2)}}};
   const temporary=await masteryActivityItem(item,'echo',data);return createActivityCard(temporary);
  }
  if(id==='powershot'&&choice==='push'){
   const dirRoll=await new Roll('1d8').evaluate(),direction=COMPASS[(dirRoll.total-1)%8];
   if(context){state.oncePerTurn={...state.oncePerTurn,powershot:context.ownEpoch};await actor.update({'flags.oprpg-native.masteries':state});}
   try{await dirRoll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`Powershot · arrasto de até ${p('push',18)} m para ${direction}`});}catch{}
   return describe(item,`Arraste o alvo em até ${p('push',18)} m para ${direction}.`);
  }
  if(id==='eclipse'&&choice==='pandemonium'){const old=masteryEffect(actor,'pandemonium');if(old){await old.delete();return {ended:true};}effects.push(masteryEffectData(item,'pandemonium'));}
  else{effects.push(masteryEffectData(item,'prepared:'+id,{choice,points}));if(id==='mira-elastica'&&context)state.oncePerTurn={...state.oncePerTurn,'mira-elastica':context.ownEpoch};}
  payUse=false;
 }
 if(id==='lanca-e-escudo'&&choice==='object')return describe(item);
 if(id==='lanca-e-escudo'&&choice==='grip'){if(!active)throw new Error('Ative a intensificação de Lança e Escudo antes de preparar Dragon Grip.');if(context&&state.gripEncounter===context.encounter)throw new Error('Dragon Grip já foi usado neste encontro.');const old=masteryPrepared(actor,'lanca-grip');if(old){await old.delete();return {ended:true};}effects.push(masteryEffectData(item,'prepared:lanca-grip'));payUse=false;}
 if(definition.action==='toggle'&&!(id==='lanca-e-escudo'&&choice==='grip'))effects.push(masteryEffectData(item,id,{...(definition.duration?{seconds:p('duration',definition.duration)}:{}),...(id==='kiryu-kirikugi'?{remaining:p('buffer',10)*actor.system.progression.level}:{}),...(id==='aura-abissal'?{radius:p('range',9),seen:[],outcome:item.getFlag('oprpg-native','auraOutcome')??'frightened'}:{}),...(id==='dominio-dos-cem-punhos'?{punitive:true}:{})}));
 if(id==='corte-suave'){const target=targets[0];if(targets.length!==1||!target)throw new Error('Marque uma criatura pela mira.');if(!target.isOwner)throw new Error('O mestre aplica Corte Suave no alvo marcado.');const encKey=context?.encounter??'outside',previous=Object.values(state.cuts??{}).find(row=>row.encounter===(context?.encounter??null)&&row.current);if(previous){const old=await fromUuid(previous.current);if(old&&old.system.vitality.value>0)throw new Error('O alvo anterior ainda está acima de 0 PV.');if(!context&&(!old||old.system.vitality.value===0))delete state.cuts.outside;}const used=state.cuts?.[encKey]??{count:0};if(used.count>=p('targets',2))throw new Error('Os dois alvos deste encontro já foram escolhidos.');const alreadyCrit=Boolean(state.criticalHits?.[encKey]?.includes(target.uuid));await target.createEmbeddedDocuments('ActiveEffect',[masteryEffectData(item,'corte-suave',{die:p('damage','1d6'),steps:1,critical:alreadyCrit,encounter:context?.encounter??null})]);state.cuts={...state.cuts,[encKey]:{count:used.count+1,current:target.uuid,encounter:context?.encounter??null}};}
 if(id==='ira'){
  if(choice==='heal'){pendingHeal=Math.floor(actor.system.vitality.max*p('healing',.5));updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+Math.floor(actor.system.power.max*p('healing',.5)));updates['system.exhaustion']=0;}
  if(choice==='rage'){const rage=masteryTrait(actor,'furia');if(!rage)throw new Error('Escolha Fúria antes de reativá-la com Ira.');if(masteryEffect(actor,'furia'))throw new Error('Fúria já está ativa.');const rageRes=resources.find(r=>r.id==='item:'+rage.id),rageMax=rageRes?.max??rage.system.uses.max??1,rageVal=rageRes?.value??rage.system.uses.value??0;if(rageVal>=rageMax)throw new Error('Fúria ainda possui uso disponível; ative-a diretamente antes de reativar com Ira.');effects.push(masteryEffectData(rage,'furia',{seconds:masteryParameter(actor,'furia','duration',60)}));}
  if(choice==='damage')effects.push(masteryEffectData(item,'prepared:ira',{choice}));
 }
 if(id==='forcar-bravura'){
  const row=masteryReserve(actor,item,resources,'PB',p('maximum',12));
  if(choice==='start'){
   if(context&&state.braveryHitEncounter!==context.encounter)throw new Error('Acerte ao menos uma jogada de ataque neste encontro antes de ativar Forçar Bravura.');
   if(state.braveryEncounter&&context?.encounter===state.braveryEncounter)throw new Error('Forçar Bravura já foi ativado neste encontro.');
   row.value=p('initial',10);state.braveryEncounter=context?.encounter??null;effects.push(masteryEffectData(item,'bravery',{encounter:context?.encounter??null}));
  }else{
   if(!masteryEffect(actor,'bravery'))throw new Error('Ative Forçar Bravura antes de gastar Pontos de Bravura.');
   const cost=p(choice==='temporary'?'tempCost':choice==='heal'?'healCost':'actionCost',choice==='temporary'?2:choice==='heal'?3:5);if(row.value<cost)throw new Error('Pontos de Bravura insuficientes.');
   if(['action','powerful'].includes(choice)){const round=context?context.encounter+':'+context.round:null;if(round&&state.braveryActionRound===round)throw new Error('A ação adicional de Forçar Bravura só pode ser usada uma vez por rodada.');if(round)state.braveryActionRound=round;effects.push(masteryEffectData(item,'bravery-action',{action:choice,maximumGrade:p('grade',3),boundary:timedBoundary(game.combat,actor,{point:'end',next:false}),...(!context?{seconds:6}:{})}));}
   row.value-=cost;
   if(choice==='heal')pendingHeal=(await new Roll(p('healing','6d10')).evaluate()).total;
   if(choice==='temporary')updates['system.vitality.temporary']=temporaryHP(actor.system.vitality.temporary,(await new Roll(p('temporary','4d10')).evaluate()).total,temporaryChoice);
  }
 }
 if(id==='golpe-ressoante'){
  if(choice==='aura'){payUse=false;return describe(item,'Dano próximo: '+p('auraDamage',5)+' Trovejante.');}
  activation='bonus';effects.push(masteryEffectData(item,'prepared:golpe-ressoante'));
 }
 if(id==='danca-dos-8-impactos')effects.push(masteryEffectData(item,'hashogeki',{defense:p('defense',30)}));
 if(id==='percepcao-verdadeira'){
  if(choice==='senses'){payUse=false;activation='other';if(active){await active.delete();return {ended:true};}effects.push(masteryEffectData(item,id));}
  else{
   if(!active)throw new Error('Ative Percepção Verdadeira (sem enxergar) antes de usar a guarda.');
   if(!equippedWeapons(actor).some(e=>e.item.system.tags?.includes('weaponCategory:armas-cortantes')))throw new Error('Empunhe uma arma cortante para usar a guarda de Percepção Verdadeira.');
   effects.push(masteryEffectData(item,'true-guard',{boundary:timedBoundary(game.combat,actor,{point:'start'}),...(!context?{seconds:6}:{}),rules:[{kind:'defense',key:'',amount:p('defense',3),scale:'fixed'}]}));
  }
 }
 if(id==='malandragem'){
  const row=masteryReserve(actor,item,resources,'PM',p('maximum',actor.system.proficiency.bonus));
  if(choice==='gain')row.value=Math.min(row.max,row.value+1);
  else{const cost=choice==='damage'?points*p('dieCost',1):p(choice==='end-turn'?'turnCost':'redirectCost',choice==='end-turn'?3:4);if(cost<1||row.value<cost)throw new Error('Pontos de Malandragem insuficientes.');if(choice==='damage'&&points>p('dice',5))throw new Error('Malandragem permite no máximo cinco dados.');if(choice==='end-turn'&&(state.scoundrelStops??0)>=p('turnUses',3))throw new Error('Os três encerramentos deste encontro já foram usados.');row.value-=cost;if(choice==='damage')effects.push(masteryEffectData(item,'prepared:malandragem',{points}));else{if(choice==='end-turn'){state.scoundrelStops=(state.scoundrelStops??0)+1;activation='reaction';}ui.notifications.info('Gasto registrado. O Narrador resolve o encerramento ou redirecionamento indicado na regra.');}}
 }
 if(id==='de-volta-do-inferno'){
  updates['system.vitalityState.dead']=false;updates['system.vitality.negative']=0;
  if(choice==='now'){updates['system.vitality.value']=Math.floor(actor.system.vitality.max*p('fraction',.5));updates['system.power.value']=Math.max(actor.system.power.value,Math.floor(actor.system.power.max*p('fraction',.5)));effects.push(masteryEffectData(item,'estado-infernal',{seconds:p('stateDuration',60),granted:true}));}
  else{updates['system.vitality.value']=0;effects.push(masteryEffectData(item,'infernal-life',{rules:[{kind:'vitality',key:'',amount:p('vitality',actor.system.progression.level),scale:'fixed'}]}));effects.push(masteryEffectData(item,'infernal-return',{seconds:p('delay',6)*3600,wakeHP:p('wakeHP',actor.system.progression.level),statuses:['unconscious']}));}
 }
 if(id==='rei-do-mundo'){
  const count=actor.items.filter(i=>masteryMetadata(i)?.mastery==='soberano'&&masteryMetadata(i)?.kind==='trait').length,row=masteryReserve(actor,item,resources,'Pontos de Soberano',count*p('maximum',1));
  if(choice==='grant'){if(!game.user.isGM)throw new Error('O mestre concede Pontos de Soberano.');row.value=Math.min(row.max,row.value+1);}else{if(row.value<1)throw new Error('Sem Pontos de Soberano.');row.value--;}
 }
 if(id==='devoto-de-davy-jones'){
  const message=rollMessage?game.messages.get(rollMessage):null,original=message?.rolls?.[0];
  const tokenActor=message?.speaker?.token&&message?.speaker?.scene?await fromUuid(`Scene.${message.speaker.scene}.Token.${message.speaker.token}`).then(t=>t?.actor??null).catch(()=>null):null;
  const target=tokenActor??(message?.speaker?.actor?game.actors.get(message.speaker.actor):null);
  const category=message?.flags?.['oprpg-native']?.rollCard?.category;
  const flavorText=String(message?.flavor??'').replace(/<[^>]*>/g,'');
  const invalidRoll=!original||!target||message.isContentVisible===false||message.flags?.['oprpg-native']?.operation||message.flags?.['oprpg-native']?.standaloneDamage||(category&&!['attribute','save','skill','concentration'].includes(category))||/\b(iniciativa|dano|cura|dado de vida)\b/i.test(flavorText);
  if(invalidRoll)throw new Error('Escolha no chat uma rolagem de atributo, perícia ou salvaguarda.');
  const originalId=message.flags?.['oprpg-native']?.masteryRerollOf??message.id,spent=state.davy?.[originalId]??0;if(spent>=p('rerolls',3))throw new Error('Este teste já foi refeito três vezes.');
  const reroll=await original.reroll(),hurt=await new Roll(p('damage','2d10')).evaluate();
  try{await hurt.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:'Devoto de Davy Jones · dano Psíquico e redução de PV máximos'});}catch{}
  const received=await damageInside(actor,{components:[{type:'psychic',amount:hurt.total,bypassTemporaryHP:true}],bypassTemporaryHP:true});
  if(received.total)effects.push(masteryEffectData(item,'davy-cost',{rules:[{kind:'vitality',key:'',amount:-received.total,scale:'fixed'}],rest:true}));
  state.davy={...state.davy,[originalId]:spent+1};
  await reroll.toMessage({speaker:message.speaker,flavor:flavorText+' · Devoto de Davy Jones',flags:{'oprpg-native':{masteryRerollOf:originalId,...(category?{rollCard:{...message.flags['oprpg-native'].rollCard}}:{} )}}});
 }
 if(id==='amado-pela-lua'){const life=lifecycleOf(actor);life.sulong={startedAt:game.time.worldTime,combat:context?.encounter,round:context?.round,controlled:true,mastery:item.uuid};updates['flags.oprpg-native.lifecycle']=life;}
 if(id==='oni-muso'){
  if(choice==='success')ui.notifications.info('Uso gasto: registre sucesso automático no teste indicado pela regra.');
  else{activation='bonus';updates['system.vitality.temporary']=temporaryHP(actor.system.vitality.temporary,p('temporary',30),temporaryChoice);const attack=await masteryActivityItem(item,'stomp',{name:'Oni Muso · Pisão',type:'feature',img:item.img,system:{description:item.system.description,activity:{activation:'other',attribute:item.system.activity.attribute,damageFormula:p('damage','6d6'),range:'Raio de '+p('range',6)+' metros',area:{shape:'emanation',distance:p('range',6)}},resolution:{kind:'save',saveAttribute:'dexterity',onSave:'half',damageType:'thunder'}},flags:{'oprpg-native':{masteryGift:id,masteryTransient:true}}});const {createActivityCard}=await import('./activity-chat.mjs');await createActivityCard(attack);}
 }
 if(id==='retsu-harite'){
  const rolled=await new Roll(p('attacks','1d10')).evaluate();await rolled.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:item.name+' · quantidade de ataques'});const count=rolled.total;if(!Number.isInteger(count)||count<1||count>100)throw new Error('Quantidade de ataques inválida.');state.harite={remaining:count,total:count,extra:Math.max(0,p('maximum',10)-count),source:item.uuid,ownEpoch:context?.ownEpoch??null};
  const attack=await masteryActivityItem(item,'harite',{name:'Retsu Harite · ataque da sequência',type:'feature',img:item.img,system:{tags:['unarmed'],description:item.system.description,activity:{activation:'other',attribute:item.system.activity.attribute,damageFormula:p('damage','1d12 + 6'),range:'Corpo a corpo',proficient:true,unarmed:true},resolution:{kind:'attack',damageType:'bludgeoning',addAttributeToAttack:true,addAttributeToDamage:false}},flags:{'oprpg-native':{masteryGift:id,masteryTransient:true,masteryAttack:'harite',masteryCommon:true}}});const {createActivityCard}=await import('./activity-chat.mjs');await createActivityCard(attack);
 }
 if(updates['system.vitality.temporary']!==undefined&&temporaryChoice!=='keep'){const marker='mastery:'+item.id+':'+foundry.utils.randomID();updates['flags.oprpg-native.temporarySource']=marker;effects.push(masteryEffectData(item,'mastery-temporary',{temporarySource:marker,encounter:context?.encounter??null}));}
 if(id==='kiryu-kirikugi'&&context){if(state.kiryuEncounter===context.encounter)throw new Error('Kiryu Kirikugi já foi usado neste encontro.');state.kiryuEncounter=context.encounter;}
 updates['system.combat.state']=plan.state;
 const created=effects.length?await actor.createEmbeddedDocuments('ActiveEffect',effects):[];
 try{await actor.update({...updates,'system.resources':resources,'flags.oprpg-native.masteries':state});}
 catch(error){if(created.length)await actor.deleteEmbeddedDocuments('ActiveEffect',created.map(e=>e.id));throw error;}
 if(pendingHeal>0)await healInside(actor,pendingHeal);
 if(actor.system.vitality.value>actor.system.vitality.max)await actor.update({'system.vitality.value':actor.system.vitality.max});
 if(definition.exclusive){const previous=masteryEffect(actor,definition.exclusive);if(previous)await previous.delete();}
 await showRecoveryRoll(actor,recovery);await describe(item);return {applied:true};
}

