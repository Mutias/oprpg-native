import {actorCommand,healInside,damageInside} from './services.mjs';
import {savingThrowInside,savingThrow} from './target-resolution.mjs';
import {cyborgLevel,cyborgState,cyborgPrimary,cyborgModification,cyborgTechnology,cyborgEffect,fuelPlan} from './cyborg-rules.mjs';
import {timedBoundary} from './lifecycle.mjs';
export function cyborgReserve(resources,key,name,max,recovery){let row=resources.find(r=>r.id==='cyborg:'+key);if(!row){row={id:'cyborg:'+key,name,value:max,max,recovery,source:'ciborgue'};resources.push(row);}if(row.value<1)throw new Error(name+': sem usos disponíveis.');row.value--;return row;}
export function cyborgEffectData(kind,{name=kind,seconds=60,...data}={}){return {name,img:'icons/skills/trades/electronics-tech-circuit-blue.webp',system:{changes:[]},duration:{value:seconds,units:'seconds'},start:foundry.documents.ActiveEffect.getEffectStart(),flags:{'oprpg-native':{cyborg:{kind,...(seconds===null?{}:{until:game.time.worldTime+seconds}),...data}}}};}
export function cyborgActivityPlan(item,activity,resolution,resources,options={}){
 const actor=item.actor,level=cyborgLevel(actor.system),proto=actor.getFlag('oprpg-native','cyborgProtoOwner');let freePower=false;
 if(!level&&!proto)return {activity,resolution,resources,freePower};
 if(item.flags?.['oprpg-native']?.cyborgReviewed&&level&&!proto&&level<(activity.cyborgMinimumLevel??item.system.levelRequirement))throw new Error('Nível de Ciborgue insuficiente para esta atividade.');
 if(options.certain){if(!cyborgTechnology(actor,'mega-head')||item.type!=='weapon')throw new Error('Análise Certa utiliza um ataque comum com Mega-Head.');cyborgReserve(resources,'analysis','Análise Certa',3,'long');resolution={...resolution,autoHit:true};}
 if(options.assimilated&&item.type==='technique'){
  if(!actor.items.some(i=>i.flags?.['oprpg-native']?.cyborgAssimilated))throw new Error('Escolha sua Arma Assimilada primeiro.');
  activity={...activity,ammunitionCost:0,...(options.wisdom?{attribute:'wisdom'}:{})};resolution={...resolution,cyborgAssimilated:true,ignoreNonHakiResistance:true};
 }
 if(resolution.cyborgAssimilated)resolution={...resolution,cyborgAttackBonus:actor.system.proficiency.bonus};
 if(proto&&item.type==='technique')cyborgReserve(resources,'proto-weapons','Armas do Proto-Body',3,'none');
 if(level>=15&&item.type==='technique'&&item.flags?.['oprpg-native']?.cyborgReviewed&&cyborgState(actor).protocols?.includes('efficiency'))freePower=Boolean(options.freePower);
 return {activity,resolution,resources,freePower};
}
export async function cyborgActivityEffect(item,operation){
 const kind=operation.resolution.cyborgSelf;if(!kind)return;
 const actor=item.actor,old=cyborgEffect(actor,kind);if(old)await actor.deleteEmbeddedDocuments('ActiveEffect',[old.id]);
 await actor.createEmbeddedDocuments('ActiveEffect',[cyborgEffectData(kind,{name:item.name,seconds:kind==='shield'?6:60,...(kind==='shield'?{boundary:timedBoundary(game.combat,actor,{point:'start'})}:{})})]);
}
export function cyborgFuelChanges(actor,changes){
 if(!cyborgLevel(actor.system))return;
 const pp=changes['system.power.value']??changes.system?.power?.value,operations=changes['flags.oprpg-native.operations']??changes.flags?.['oprpg-native']?.operations;
 if(!operations||!Number.isFinite(pp)||pp>=actor.system.power.value)return;
 const state=structuredClone(changes['flags.oprpg-native.cyborg']??changes.flags?.['oprpg-native']?.cyborg??cyborgState(actor)),plan=fuelPlan(state.fuel,game.time.worldTime,actor.system.power.value-pp);
 if(!plan.fuel)return;state.fuel=plan.fuel;changes['flags.oprpg-native.cyborg']=state;
 if(plan.exhaustion)changes['system.exhaustion']=Math.min(6,(changes['system.exhaustion']??changes.system?.exhaustion??actor.system.exhaustion)+plan.exhaustion);
}
export function cyborgHealthChanges(actor,changes,options={}){
 const state=cyborgState(actor);if(!state.virtual||options.cyborgHealth)return;
 const hp=changes['system.vitality.value']??changes.system?.vitality?.value;if(!Number.isFinite(hp)||hp<=actor.system.vitality.value)return;
 const next=structuredClone(changes['flags.oprpg-native.cyborg']??changes.flags?.['oprpg-native']?.cyborg??state),amount=hp-actor.system.vitality.value;
 if(next.virtual.mode==='pilot')next.virtual.value=Math.min(next.virtual.max,next.virtual.value+amount);else next.virtual.healing=(next.virtual.healing??0)+amount;
 changes['system.vitality.value']=actor.system.vitality.value;if(changes.system?.vitality)delete changes.system.vitality.value;
 changes['flags.oprpg-native.cyborg']=next;
}
export async function endVirtualInside(actor){
 const state=cyborgState(actor),virtual=state.virtual;if(!virtual)return;delete state.virtual;
 await actor.update({'flags.oprpg-native.cyborg':state,'system.vitality.value':Math.min(actor.system.vitality.max,virtual.healing??0),'system.vitality.negative':0},{cyborgHealth:true});
}
export async function synchronizeCyborgEncounterInside(actor,combat){
 if(!cyborgLevel(actor.system))return;const state=cyborgState(actor),encounter=combat?.started&&combat.turns.some(t=>t.actor?.uuid===actor.uuid)?combat.id:null;if(state.encounter===encounter)return;
 state.encounter=encounter;state.protocols=[];await actor.update({'flags.oprpg-native.cyborg':state,'system.resources':actor.system.resources.map(r=>r.id==='cyborg:virtual'?{...r,value:r.max}:r)});
}
export async function cyborgGrabTurnInside(actor){
 const grip=cyborgEffect(actor,'giga-grab');if(!grip)return;const roll=await new Roll('2d6').evaluate();await damageInside(actor,{components:[{type:'bludgeoning',amount:roll.total}]});await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:'Giga-Grabber · dano no início do turno'});
}
export async function cyborgTimeInside(actor){
 const state=cyborgState(actor),now=game.time.worldTime,plan=fuelPlan(state.fuel,now);let changed=false;
 if(plan.fuel&&(plan.fuel.last!==state.fuel.last)){state.fuel=plan.fuel;changed=true;}
 if(state.destructAt!==undefined&&state.destructAt<=now){delete state.destructAt;changed=true;await actor.update({'system.vitality.value':0,'system.vitality.negative':0},{cyborgHealth:true});ui.notifications.warn(actor.name+': Autodestruição concluída. Aplique 20d10 de Fogo na esfera de 15 m; Destreza reduz à metade.');const roll=await new Roll('20d10').evaluate();await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:'Autodestruição · 15 m · Destreza para metade'});}
 if(changed)await actor.update({'flags.oprpg-native.cyborg':state,...(plan.exhaustion?{'system.exhaustion':Math.min(6,actor.system.exhaustion+plan.exhaustion)}:{})});
 if(state.virtual&&state.virtual.until<=now)await endVirtualInside(actor);
}
const modificationActions={'self-destruct':'autodestruicao',cancel:'autodestruicao',mind:'mente-artificial',legs:'pernas-adaptaveis',vision:'visao-adaptavel',hologram:'holograma',death:'morte-forjada',reduction:'dureza-reforcada'};
export function performCyborg(actor,action,{amount=1,mode='',protocols=[],effectId='',targetUUID=null,requestId=foundry.utils.randomID()}={}){
 return actorCommand(actor,async()=>{
  const level=cyborgLevel(actor.system);if(!actor.isOwner||!level)throw new Error('Escolha uma ficha de Ciborgue sob seu controle.');
  const operations=actor.getFlag('oprpg-native','operations')??[];if(operations.includes(requestId))return {duplicate:true};
  const state=cyborgState(actor),resources=structuredClone(actor.system.resources),updates={};let effect=null,roll=null,effectTarget=actor;
  if(['grab','release','flash'].includes(action)){effectTarget=await fromUuid(targetUUID);if(!effectTarget?.isOwner||effectTarget.type==='ship')throw new Error('Escolha uma criatura sob seu controle ou peça ao Narrador.');}
  const mod=modificationActions[action];if(mod&&!cyborgModification(actor,mod))throw new Error('Modificação não aprendida.');
  if(action==='refuel'){
   if(!Number.isInteger(amount)||amount<1)throw new Error('Informe unidades inteiras de combustível.');
   const tanks=actor.items.filter(i=>i.system.identifier==='cyborg-combustivel');if(tanks.reduce((sum,i)=>sum+i.system.equipment.quantity,0)<amount)throw new Error('Combustível insuficiente no inventário.');
   const plan=fuelPlan(state.fuel,game.time.worldTime);state.fuel={...(plan.fuel??{seconds:0,remainder:0}),seconds:(plan.fuel?.seconds??0)+amount*864000,last:game.time.worldTime,starvation:0,exhaustionGranted:0};
   if(plan.exhaustion)updates['system.exhaustion']=Math.min(6,actor.system.exhaustion+plan.exhaustion);
   const before=tanks.map(i=>({_id:i.id,'system.equipment.quantity':i.system.equipment.quantity}));let remaining=amount;const stock=tanks.map(i=>{const used=Math.min(remaining,i.system.equipment.quantity);remaining-=used;return {_id:i.id,'system.equipment.quantity':i.system.equipment.quantity-used};});
   await actor.updateEmbeddedDocuments('Item',stock);
   try{await actor.update({'flags.oprpg-native.cyborg':state,...updates,'flags.oprpg-native.operations':[...operations,requestId].slice(-128)});}catch(error){await actor.updateEmbeddedDocuments('Item',before);throw error;}
   return state.fuel;
  }else if(action==='giga'){if(!cyborgTechnology(actor,'giga-arm'))throw new Error('Giga-Arm não aprendido.');const old=cyborgEffect(actor,'giga');if(old)await actor.deleteEmbeddedDocuments('ActiveEffect',[old.id]);else effect=cyborgEffectData('giga',{name:'Giga-Arm',seconds:null});
  }else if(action==='grab'){
   if(!cyborgTechnology(actor,'giga-arm'))throw new Error('Giga-Arm não aprendido.');effect=cyborgEffectData('giga-grab',{name:'Giga-Grabber · Agarrado / 2d6 por turno',sourceUUID:actor.uuid,seconds:null});effect.statuses=['grappled'];
  }else if(action==='release'){const ids=effectTarget.effects.filter(e=>e.flags?.['oprpg-native']?.cyborg?.kind==='giga-grab'&&e.flags['oprpg-native'].cyborg.sourceUUID===actor.uuid).map(e=>e.id);if(ids.length)await effectTarget.deleteEmbeddedDocuments('ActiveEffect',ids);
  }else if(action==='throw'){if(!cyborgTechnology(actor,'giga-arm'))throw new Error('Giga-Arm não aprendido.');roll=await new Roll('2d12').evaluate();
  }else if(action==='flash'){
   if(!cyborgModification(actor,'farol-especial'))throw new Error('Farol Especial não aprendido.');const save=await (effectTarget===actor?savingThrowInside:savingThrow)(effectTarget,'constitution',8+actor.system.proficiency.bonus+actor.system.attributes[cyborgPrimary(actor.system)].modifier);if(!save.success){effect=cyborgEffectData('flash',{name:'Farol Especial · Cego',seconds:6,boundary:timedBoundary(game.combat,effectTarget,{point:'end'})});effect.statuses=['blinded'];}
  }else if(action==='absorb'){
   if(!cyborgTechnology(actor,'giga-arm')||!Number.isInteger(amount)||amount<1)throw new Error('Informe o dano a absorver com Giga-Defense.');
   const max=Math.min(80,5*level);let row=resources.find(r=>r.id==='cyborg:giga-defense');if(!row){row={id:'cyborg:giga-defense',name:'Giga-Defense · absorção',value:max,max,recovery:'shortOrLong',source:'ciborgue'};resources.push(row);}if(row.value<amount)throw new Error('Absorção restante: '+row.value+'.');row.value-=amount;
  }else if(action==='repair'){
   if(level<5)throw new Error('Reparos de Emergência exige nível 5.');if(effectId&&!actor.effects.has(effectId))throw new Error('Efeito não encontrado.');cyborgReserve(resources,'repair','Reparos de Emergência',3,'shortOrLong');roll=await new Roll('5d10 + '+level).evaluate();
  }else if(action==='power'){
   if(level<7)throw new Error('Tecnologia Avançada exige nível 7.');cyborgReserve(resources,'power','Tecnologia Avançada',1,'shortOrLong');updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+Math.floor(actor.system.power.max/2));
  }else if(action==='overclock'){if(level<11)throw new Error('Overclock exige nível 11.');cyborgReserve(resources,'overclock','Overclock',1,'shortOrLong');effect=cyborgEffectData('overclock',{name:'Overclock',seconds:300});
  }else if(action==='virtual'||action==='pilot'){
   if(level<(action==='pilot'?19:14))throw new Error('Nível insuficiente.');if(state.virtual)throw new Error('Já há PVV ativos; encerre o recurso atual antes de iniciar outro.');cyborgReserve(resources,action,action==='pilot'?'Piloto Automático':'PV Virtuais',1,action==='pilot'?'long':'none');
   const max=action==='pilot'?200:Math.floor(actor.system.vitality.max/2);state.virtual={mode:action==='pilot'?'pilot':'virtual',value:max,max,until:game.time.worldTime+(action==='pilot'?300:180),healing:0};updates['system.vitality.value']=0;updates['system.vitality.negative']=0;
  }else if(action==='end-virtual'){await endVirtualInside(actor);return {action};
  }else if(action==='virtual-power'){
   if(state.virtual?.mode!=='pilot'||!Number.isInteger(amount)||amount<1||state.virtual.value<amount)throw new Error('PVV do Piloto Automático insuficientes ou quantidade inválida.');state.virtual.value-=amount;
  }else if(action==='protocols'){
   if(level<15||!Array.isArray(protocols)||protocols.length!==2||new Set(protocols).size!==2||protocols.some(k=>!['offensive','defensive','tactical','efficiency'].includes(k)))throw new Error('Escolha dois protocolos diferentes.');state.protocols=protocols;
  }else if(action==='encounter'){for(const row of resources)if(row.id==='cyborg:virtual')row.value=row.max;state.protocols=[];
  }else if(action==='self-destruct')state.destructAt=game.time.worldTime+30;
  else if(action==='cancel')delete state.destructAt;
  else if(action==='mind'){for(const id of ['frightened','charmed','enraged','lethargic','sleepy'])await actor.toggleStatusEffect(id,{active:false});}
  else if(action==='legs'){if(!['tank','climb','extend'].includes(mode))throw new Error('Escolha um modo das pernas.');const old=cyborgEffect(actor,'legs');if(old)await actor.deleteEmbeddedDocuments('ActiveEffect',[old.id]);effect=cyborgEffectData('legs',{name:'Pernas Adaptáveis',mode,seconds:null});}
  else if(action==='vision'){const old=cyborgEffect(actor,'vision');if(old)await actor.deleteEmbeddedDocuments('ActiveEffect',[old.id]);else effect=cyborgEffectData('vision',{name:'Visão Adaptável · calor 6 m / visão noturna',seconds:null});}
  else if(action==='hologram'||action==='death'){const kind=action==='hologram'?'hologram':'death',old=cyborgEffect(actor,kind);if(old)await actor.deleteEmbeddedDocuments('ActiveEffect',[old.id]);else {effect=cyborgEffectData(kind,{name:action==='hologram'?'Holograma · sentidos na projeção':'Morte Forjada',seconds:action==='hologram'?86400:3600});effect.statuses=action==='hologram'?['blinded','deaf']:['blinded','incapacitated','restrained'];}}
  else if(action==='reduction'){roll=await new Roll(level>=15?'2d10':level>=9?'1d10':'1d8').evaluate();}
  else if(action==='forensic'){if(!cyborgTechnology(actor,'mega-head')||!['perception','investigation'].includes(mode))throw new Error('Escolha Percepção ou Investigação visual.');const skill=actor.system.skills[mode],attribute=mode==='perception'?'will':'wisdom';roll=await new Roll('1d20 + '+(actor.system.attributes[attribute].modifier+Math.max(2,skill.multiplier??1)*actor.system.proficiency.bonus+(skill.bonus??0))).evaluate();}
  else throw new Error('Ação do Ciborgue desconhecida.');
  const created=effect?await effectTarget.createEmbeddedDocuments('ActiveEffect',[effect]):[];
  try{await actor.update({...updates,'system.resources':resources,'flags.oprpg-native.cyborg':state,'flags.oprpg-native.operations':[...operations,requestId].slice(-128)},{cyborgHealth:action==='virtual'||action==='pilot'});}catch(error){if(created.length)await effectTarget.deleteEmbeddedDocuments('ActiveEffect',created.map(e=>e.id));throw error;}
  if(action==='repair'){await healInside(actor,roll.total);if(effectId)await actor.deleteEmbeddedDocuments('ActiveEffect',[effectId]);}
  if(roll)await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:action==='throw'?'Giga-Throw · colisão após arremesso de 6 m':action==='reduction'?'Dureza Reforçada · redução para aplicar ao ataque à distância':action==='repair'?'Reparos de Emergência':'Visão Forense · teste visual'});
  if(state.virtual?.value===0)await endVirtualInside(actor);
  return {action,roll,state,resources};
 });
}
