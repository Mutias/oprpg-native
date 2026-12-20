import {weaponProperties} from './weapon-mechanics.mjs';

export {martial as configure} from './technique-catalog.mjs';

const data=effect=>effect?.flags?.['oprpg-native']?.techniqueRule;
const now=()=>globalThis.game?.time?.worldTime??0;
const effects=actor=>[...(actor?.effects??[])].filter(e=>data(e)?.martial&&!e.disabled&&!e.isSuppressed);
const active=(actor,id)=>effects(actor).find(e=>data(e).martial===id&&(!data(e).until||data(e).until>now()));
async function grant(actor,id,name,fields={},flags={}){
  const previous=active(actor,id);
  const rule={martial:id,...fields};
  const payload={name,flags:{'oprpg-native':{...flags,techniqueRule:rule}},system:{changes:[]}};
  if(fields.until)payload.duration={value:fields.until-now(),units:'seconds'};
  if(previous)await previous.delete();
  await actor.createEmbeddedDocuments('ActiveEffect',[payload]);
}

export async function prepare(item,ctx){
  const {actor}=item,{activity,resolution:r,targetActor}=ctx,id=r.martial,key=r.martialVariant;
  if(active(actor,'oni-no-youna')&&['technique','auxiliary'].includes(item.type))throw new Error('Oni no Youna impede o uso de técnicas.');
  if(r.kind==='attack'&&active(actor,'kiri-zutsumi'))ctx.disadvantage=true;
  if(item.type==='weapon'&&r.kind==='attack'&&!ctx.options?.throwing){
    const props=weaponProperties(item);
    if(!props.ranged&&props.unarmed&&active(actor,'dempsey-roll'))ctx.advantage=true;
    if(!props.ranged&&active(targetActor,'dempsey-roll'))ctx.disadvantage=true;
  }
  if(r.oniStun)r.techniqueTarget=true;
  if(!id)return;
  if(['attack','save'].includes(r.kind))r.techniqueTarget=true;
  if(id==='berserker-barrage'&&key==='reacao'){
    if(actor.system.vitality.value!==0||actor.system.vitalityState?.dead||actor.statuses?.has('incapacitated')||active(actor,id))throw new Error('A reação exige 0 PV, sem morte ou Incapacitado, uma vez por descanso longo.');
  }
  if(id==='kick-course'&&key==='voluntario'&&['large','huge','immense'].includes(targetActor?.system.environment?.sizeCategory))throw new Error('Escolha uma criatura voluntária Média ou menor.');
  if(id==='dempsey-roll'&&key==='ataques'&&!active(actor,id))throw new Error('Assuma a postura Dempsey Roll primeiro.');
  if(id==='mangetsu'&&key==='exaustao'&&!(actor.system.exhaustion>0))throw new Error('Não há exaustão a reduzir.');
  if(id==='kiri-shigure'&&key==='refletir'){
    const reflected=actor.getFlag('oprpg-native','swordsman')?.reflection;
    if(!reflected||reflected.used)throw new Error('Resolva a redução total do dano com Kiri Shigure antes de refletir.');
    if(reflected.deflect){
      r.reflectedAttacker=reflected.sourceUUID;
      r.masteryMaximumTargets=1;
      if(targetActor&&targetActor.uuid!==reflected.sourceUUID)throw new Error('A deflexão exige o atacante original.');
    }
    const [first,...extras]=reflected.components??[{type:reflected.type,amount:reflected.damage}];
    activity.damageFormula=String(first.amount);
    activity.range=reflected.range??activity.range;
    r.damageType=first.type;
    ctx.extraDamageComponents.push(...extras.map(c=>({formula:String(c.amount),type:c.type,label:'Reflexão · componente adicional'})));
  }
  if(r.swordsmanShield){
    r.swordsmanShieldFormula=r.martialFormula??'2d8';
    activity.swordsmanDefenseAgainst??='manual';
  }
  if(key==='shi-shishi-sonson')activity.swordsmanGrade=5;
}

// A duração "próximo turno" só passa a contar no início do turno do beneficiário.
const nextEnd=()=>({point:'end',waitingStart:Boolean(game.combat?.started),...(!game.combat?.started?{until:now()+12}:{})});
const currentEnd=()=>({point:'end',...(!game.combat?.started?{until:now()+6}:{})});

export async function after(item,operation){
  if(operation.prepared)return;
  const {actor}=item,r=operation.resolution,id=r.martial,key=r.martialVariant;
  if(r.kind==='attack'){
    await active(actor,'kiri-zutsumi')?.delete();
    const oni=active(actor,'oni-no-youna');
    if(oni&&item.type==='weapon')await oni.update({'flags.oprpg-native.techniqueRule.attacked':true});
  }
  if(!id)return;
  if(id==='kiri-shigure'&&key==='refletir')return actor.update({'flags.oprpg-native.swordsman.reflection.used':true});
  if(r.swordsmanShield||r.swordsmanSelfEffect){
    // O fluxo do Espadachim Revisado já cria o efeito em fichas multiclasse.
    if(!actor.system.progression?.styles?.some(s=>s.identifier==='espadachim-careca'&&s.levels)){
      const {swordActivityEffect}=await import('./swordsman-activity.mjs');
      await swordActivityEffect(item,operation);
    }
    return;
  }
  if(id==='shinsoku-hakujaku')return grant(actor,id,item.name,{movementBonus:6,movementImmune:true,...currentEnd()});
  if(id==='berserker-barrage'&&key==='reacao')return grant(actor,id,item.name+' · +2 exaustão após descanso longo',{longRest:true,restExhaustion:2});
  if(id==='oni-no-youna'){
    const until=now()+60;
    return grant(actor,id,item.name+' · Sedutor, Chorão, Brigão, Sanguinário e Risonho',{until,attacked:false,wasAttacked:false},{brutamontes:{kind:'oni',until}});
  }
  if(id==='dempsey-roll'&&key==='primary')return grant(actor,id,item.name,{until:now()+60});
  if(id==='engetsu'&&key==='salvaguarda')return grant(actor,id,item.name+' · salvaguarda',{saveAdvantage:['strength','dexterity'],until:now()+6});
  if(id==='engetsu'||id==='dempsey-roll'){
    const state=actor.system.combat?.state;
    if(state?.actionUsed&&game.combat?.combatant?.actor?.uuid===actor.uuid)
      return actor.update({'system.combat.state.attacksRemaining':(state.attacksRemaining??0)+2});
    return grant(actor,id+'-ataques',item.name+' · dois ataques comuns',{extraAttacks:2,...currentEnd()});
  }
  if(id==='mangetsu'&&key==='exaustao')return actor.update({'system.exhaustion':Math.max(0,actor.system.exhaustion-1)});
  if(!r.martialFormula)return;
  const roll=await new Roll(r.martialFormula).evaluate();
  try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:item.name});}catch(error){console.warn(item.name,error);}
  if(id==='mangetsu'){
    const current=actor.system.vitality.temporary;
    if(current>0){
      const replace=await foundry.applications.api.DialogV2.confirm({window:{title:'Mangetsu'},content:'<p>Substituir '+current+' PV temporários por '+roll.total+'?</p>'});
      if(!replace)return;
    }
    const temporarySource='mangetsu:'+operation.requestId;
    await grant(actor,id,item.name,{temporarySource,until:now()+60});
    return actor.update({'system.vitality.temporary':roll.total,'flags.oprpg-native.temporarySource':temporarySource});
  }
  const expiry=id==='yamantaka'?nextEnd():{point:'start',...(!game.combat?.started?{until:now()+6}:{})};
  await grant(actor,id,item.name+' · reserva '+roll.total,{remaining:roll.total,...expiry});
}

export async function target(item,operation,actor,{hit,secondaryPassed,secondaryTotal}){
  const r=operation.resolution,id=r.martial,oni=active(actor,'oni-no-youna');
  if(oni&&r.kind==='attack')await oni.update({'flags.oprpg-native.techniqueRule.wasAttacked':true});
  if(!hit)return;
  if(r.oniStun&&operation.attack?.critical)await actor.toggleStatusEffect('stunned',{active:true});
  if(id==='kiri-zutsumi')return grant(actor,id,item.name+' · próximo ataque com desvantagem');
  if(secondaryPassed||r.secondarySaveDisabled)return;
  if(id==='gundari-ryuseigun')return grant(actor,id,item.name+' · sem reação, escolha movimento, ação ou bônus',{noReaction:true,actionChoice:true,...nextEnd()});
  if(id==='kick-overdrive'){
    const severe=Number.isFinite(secondaryTotal)&&secondaryTotal<8+item.actor.system.attributes.strength.modifier;
    const label=severe?'até descanso longo':'até o final do próximo turno';
    return grant(actor,id,item.name+' · metade do deslocamento '+label,{movementHalf:true,...(severe?{longRest:true}:nextEnd())});
  }
}

export async function turn(actor,point){
  for(const effect of effects(actor)){
    const rule=data(effect);
    let expired=rule.until&&now()>=rule.until;
    if(!expired&&point==='start'&&rule.waitingStart)await effect.update({'flags.oprpg-native.techniqueRule.waitingStart':false});
    if(rule.point===point&&!rule.waitingStart)expired=true;
    if(!expired&&rule.martial==='oni-no-youna'&&point==='end'){
      if(!rule.attacked||!rule.wasAttacked)expired=true;
      else await effect.update({'flags.oprpg-native.techniqueRule.attacked':false,'flags.oprpg-native.techniqueRule.wasAttacked':false});
    }
    if(!expired)continue;
    if(rule.temporarySource&&actor.getFlag('oprpg-native','temporarySource')===rule.temporarySource)await actor.update({'system.vitality.temporary':0,'flags.oprpg-native.temporarySource':null});
    await effect.delete();
  }
}

export async function damage(actor,amount){
  for(const effect of effects(actor)){
    const rule=data(effect);
    if(!rule.remaining||!amount||rule.until&&now()>=rule.until)continue;
    const absorbed=Math.min(amount,rule.remaining),remaining=rule.remaining-absorbed;
    amount-=absorbed;
    if(!remaining)await effect.delete();
    else await effect.update({name:effect.name.replace(/\d+$/,String(remaining)),'flags.oprpg-native.techniqueRule.remaining':remaining});
  }
  return amount;
}
