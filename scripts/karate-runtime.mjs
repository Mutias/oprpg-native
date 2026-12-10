import {actorCommand,damageInside} from './services.mjs';
import {savingThrowInside} from './target-resolution.mjs';
import {karateEffect,karateGrabs} from './karate-rules.mjs';

// Called inside the target's queue, only by the runtime authority.
export async function karateTurnInside(actor,combat,point){
  for(const effect of [...actor.effects]){
    if(effect.disabled||effect.isSuppressed)continue;
    const data=effect.flags?.['oprpg-native']?.karate;
    if(!data||!(point==='end'&&['soshark','buraikan'].includes(data.kind)||point==='start'&&data.kind==='whirlpool'))continue;
    const epoch=`${combat.id}:${combat.round}:${point}`;
    if(data.lastTick===epoch)continue;
    await effect.update({'flags.oprpg-native.karate.lastTick':epoch});
    if(data.kind==='soshark'){
      const roll=await new Roll(data.damageFormula,actor.getRollData()).evaluate();
      await damageInside(actor,{...data.damageOptions,components:[{type:data.damageType,amount:Math.max(0,roll.total)}]});
      try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:'Soshark — dano no final do turno'});}catch{ui.notifications.warn('Dano do Soshark aplicado; o cartão não foi enviado.');}
    }
    const source=data.sourceUUID?await fromUuid(data.sourceUUID):null;const save=await savingThrowInside(actor,data.saveAttribute,data.saveDC,{disadvantage:Boolean(karateEffect(source,'giganteum'))});
    if(data.kind==='whirlpool')await effect.update({'flags.oprpg-native.karate.trapped':!save.success});
    else if(save.success)await actor.deleteEmbeddedDocuments('ActiveEffect',[effect.id]);
  }
}
export async function hinowaraMovement(source,event){
  if(!event?.id||!Number.isFinite(event.distance)||event.distance<=0||event.distance>10000)return;
  for(const target of karateGrabs(source).filter(target=>event.targets?.includes(target.uuid))){
    await actorCommand(target,async()=>{
      const effect=karateEffect(target,'hinowara');if(!effect)return;
      const data=effect.flags['oprpg-native'].karate;
      if((data.movements??[]).includes(event.id))return;
      const previous=data.meters??0,next=previous+event.distance,dice=Math.floor((next+1e-8)/1.5)-Math.floor((previous+1e-8)/1.5);
      await effect.update({'flags.oprpg-native.karate.meters':next,'flags.oprpg-native.karate.movements':[...(data.movements??[]),event.id].slice(-64)});
      if(dice){const roll=await new Roll(`${dice}d6`).evaluate();await damageInside(target,{components:[{type:'bludgeoning',amount:roll.total}]});try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:source}),flavor:`Hinowara — arrastar ${target.name}`});}catch{ui.notifications.warn('Dano do arrasto aplicado; cartão não enviado.');}}
    });
  }
}
