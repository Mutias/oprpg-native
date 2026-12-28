import {lifecycleOf,timedBoundary} from './lifecycle.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
import {techniqueEffects as active} from './technique-effects.mjs';

const scope='oprpg-native';
const enton='ninpo-enton-no-jutsu',bunshin='ninpo-bunshin-no-jutsu',kawarimi='ninpo-kawarimi-no-jutsu';
const kanashibari='ninpo-kanashibari-no-jutsu',grand='grand-fouette-ano-natsu-no-hi-no-memoir';
const rule=effect=>effect?.flags?.[scope]?.techniqueRule;
const find=(actor,key)=>active(actor).find(e=>rule(e).key===key);
import {keyOf,targetsActor} from './technique-catalog.mjs';
export {special as configure} from './technique-catalog.mjs';

export async function prepare(item,{activity,resolution,extraDamageComponents}){
  const key=keyOf(item);
  if(targetsActor(key))resolution.techniqueTarget=true;
  if(key===grand)delete resolution.secondarySaveAttribute;
  if(key==='power-whip'||key==='keri-pointe'){
    resolution.techniqueCollision=key==='power-whip'?'2d8':'3d8';
    resolution.pushMaximumTargetSize='large';
    resolution.push=key==='power-whip'?6:9;
  }
  if(key==='laco-de-dominacao'){
    activity.damageFormula='3d8';
    resolution.lacoInitial=true;
  }
  if([kanashibari,'conforto','prison-whip','furia-okama','laco-de-dominacao'].includes(key))resolution.masteryMaximumTargets=1;
  if(item.type!=='technique'||!/^instant/i.test(String(activity.duration??'').trim())||!find(item.actor,'fire-lash'))return;
  const faces=activity.damageFormula?.match(/d(\d+)/i)?.[1];
  const grade=Math.min(5,Number(resolution.variantGrade??activity.rokushikiGrade??activity.cyborgGrade??activity.guerrilheiroGrade??
    activity.blacklegGrade??activity.karateGrade??activity.swordsmanGrade??activity.grade??item.system.grade));
  if(!faces||!(grade>0))return;
  extraDamageComponents.push({formula:grade+'d'+faces,type:'fire',label:'Fire Lash'});
  activity.powerCost=Math.max(0,activity.powerCost-(5-grade));
  resolution.fireLash=true;
}

async function add(actor,name,key,data={},options={}){
  const {status,seconds=60,boundary,sourceUUID,concentrationId}=options;
  const flags={techniqueRule:{key,...data}};
  if(seconds&&!boundary)flags.techniqueRule.until=game.time.worldTime+seconds;
  if(concentrationId)Object.assign(flags,{concentrationSource:sourceUUID,concentrationId});
  const [effect]=await actor.createEmbeddedDocuments('ActiveEffect',[{
    name,statuses:status?[status]:[],system:{changes:[]},flags:{[scope]:flags}
  }]);
  if(effect&&(seconds||boundary)){
    const state=lifecycleOf(actor);
    const timer=boundary??{time:flags.techniqueRule.until};
    state.timers=[...(state.timers??[]),{...timer,effectId:effect.id}];
    await actor.update({'flags.oprpg-native.lifecycle':state});
  }
  return effect;
}

async function release(actor,id){
  const state=lifecycleOf(actor);
  if(state.concentration?.id===id)delete state.concentration;
  else if(state.extraConcentrations?.some(c=>c.id===id))state.extraConcentrations=state.extraConcentrations.filter(c=>c.id!==id);
  else return;
  state.concentrationChecks=state.concentrationChecks?.filter(check=>check.source!==id)??[];
  await actor.update({'flags.oprpg-native.lifecycle':state});
}

async function rollFor(actor,formula,flavor){
  const roll=await new Roll(formula).evaluate();
  await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor});
  return roll.total;
}

export async function after(item,operation){
  if(operation.prepared)return;
  const actor=item.actor,key=keyOf(item),source=operation.resolution;
  if(source.fireLash)await find(actor,'fire-lash')?.delete();
  if(source.kind==='attack'||['technique','auxiliary'].includes(item.type))await find(actor,enton)?.delete();
  if(![enton,bunshin,kawarimi,'rolling-aesthe','fire-lash','nebula-storm'].includes(key))return;
  await find(actor,key)?.delete();
  const end={boundary:timedBoundary(game.combat,actor,{next:false}),seconds:6};
  switch(key){
    case enton:return add(actor,item.name,key,{},{status:'invisible',sourceUUID:actor.uuid,concentrationId:operation.requestId});
    case bunshin:return add(actor,item.name+' · 10 duplicatas',key,{clones:10},{seconds:120});
    case kawarimi:{
      const result=await rollFor(actor,'1d10','Kawarimi · transferência de dano');
      return add(actor,item.name+' · '+result,key,{result},{seconds:6});
    }
    case 'rolling-aesthe':return add(actor,item.name,key,{},{seconds:6});
    case 'fire-lash':return add(actor,item.name,key,{},end);
    case 'nebula-storm':return add(actor,item.name,key,{crBonus:2,extraAttacks:2});
  }
}

export async function target(item,operation,actor,{hit,success,secondaryPassed,beforeHP}){
  const key=keyOf(item);
  if(!hit||!targetsActor(key)||actor.type==='ship')return;
  const caster=item.actor,sourceUUID=caster.uuid,concentrationId=operation.requestId;
  const end={boundary:timedBoundary(game.combat,actor),seconds:6};
  const apply=(data,options)=>add(actor,item.name,key,data,options);
  const save=(attribute,status,options={})=>{
    const dc=operation.resolution.saveDC??(caster.type==='npc'?caster.system.saveDifficulty:
      8+caster.system.attributes[operation.activity.attribute].modifier+caster.system.proficiency.bonus);
    return apply({repeat:attribute,dc,sourceUUID},{status,...options});
  };
  switch(key){
    case 'whiplash':if(!secondaryPassed&&!success)return apply({movementHalf:true},end);break;
    case 'pain-whip':if(!secondaryPassed)return apply({oneAttack:true,noReaction:true,noBonus:true,exclusiveMove:true},end);break;
    case 'prison-whip':if(!success)return save('strength','paralyzed',{sourceUUID,concentrationId});break;
    case 'laco-de-dominacao':if(!success)return save('strength','incapacitated');break;
    case 'ninpo-kintama-tsubushi':return save('constitution','stunned');
    case 'newkama-kenpo-ogi-mudade-shori-ken':if(secondaryPassed)return apply({actionChoice:true},end);break;
    case grand:if(beforeHP<=100)return save('constitution','shaken');break;
    case 'ballet-chop':return apply({nextSaveDisadvantage:true},end);
    case 'conforto':return apply({movementBonus:6,crBonus:1,dexSaveAdvantage:true,extraAction:true});
    case 'furia-okama':
      if(success)return;
      await actor.update({'system.vitality.temporary':0,'flags.oprpg-native.temporarySource':null});
      return apply({movementHalf:true,crBonus:-2,dexSaveBonus:-5,noReaction:true,exclusiveAction:true,oneAttack:true,noHealing:true});
    case kanashibari:{
      const options={status:'paralyzed',seconds:0,sourceUUID,concentrationId};
      if(actor.uuid===sourceUUID)throw new Error('Escolha outra criatura para Kanashibari.');
      if(lifecycleOf(caster).concentration?.id!==concentrationId)throw new Error('Concentração de Kanashibari encerrada.');
      const effect=await apply({lost:0},options);
      try{return await add(caster,item.name,key,{maintainKanashibari:true,targetUUID:actor.uuid},options);}
      catch(error){await effect?.delete();throw error;}
    }
  }
}

export async function lostHP(actor,loss){
  if(!(loss>0))return;
  for(const effect of active(actor)){
    const data=rule(effect);
    if(data.key===kanashibari&&!data.maintainKanashibari)await effect.update({'flags.oprpg-native.techniqueRule.lost':data.lost+loss});
  }
}

export function movement(token,changes){
  if(changes.x===undefined&&changes.y===undefined)return true;
  const center=token.object?.center;
  if(!center||!globalThis.canvas?.grid?.measurePath)return true;
  const to={x:center.x+(changes.x??token.x)-token.x,y:center.y+(changes.y??token.y)-token.y};
  for(const effect of active(token.actor)){
    const data=rule(effect);
    if(data.key!=='laco-de-dominacao')continue;
    const caster=globalThis.fromUuidSync?.(data.sourceUUID);
    const origins=(caster?.getActiveTokens?.()??[]).filter(t=>t.center&&t.scene?.id===token.parent?.id);
    const distance=point=>Math.min(...origins.map(t=>canvas.grid.measurePath([t.center,point]).distance));
    if(distance(to)>distance(center)){
      globalThis.ui?.notifications?.warn('Laço de Dominação impede que você se afaste.');
      return false;
    }
  }
  return true;
}

export async function turn(actor,point){
  for(const effect of active(actor)){
    const data=rule(effect),laco=data.key==='laco-de-dominacao';
    if(point==='start'&&laco){
      const amount=await rollFor(actor,'2d8','Laço de Dominação · dano recorrente');
      const {damageInside}=await import('./services.mjs');
      await damageInside(actor,{sourceUUID:data.sourceUUID,components:[{type:'bludgeoning',amount}]});
    }
    if(point!=='end'||!(data.repeat||data.maintainKanashibari))continue;
    const {savingThrowInside}=await import('./target-resolution.mjs');
    if(data.maintainKanashibari){
      const victim=await fromUuid(data.targetUUID),id=effect.flags[scope].concentrationId;
      const bound=active(victim).find(e=>rule(e).key===kanashibari&&e.flags[scope].concentrationId===id);
      if(!bound||!(await savingThrowInside(actor,'will',8+Math.floor(rule(bound).lost/10))).success)await release(actor,id);
    }else if((await savingThrowInside(actor,data.repeat,data.dc,{disadvantage:laco})).success)await effect.delete();
  }
}

export async function removed(effect){
  const data=rule(effect);
  if(!data)return;
  const actor=effect.parent;
  if(data.key==='conforto'&&!find(actor,'conforto')){
    await add(actor,'Conforto · letargia','conforto-letargia',{noMove:true,noAction:true},{boundary:timedBoundary(game.combat,actor),seconds:6});
  }
  const {concentrationSource,concentrationId}=effect.flags[scope];
  if(concentrationSource){
    const caster=await fromUuid(concentrationSource);
    if(caster)await release(caster,concentrationId);
  }
}

export async function damage(actor,amount){
  const effect=find(actor,kawarimi);
  if(!effect||amount<=0)return amount;
  const {result}=rule(effect);
  const extra=result<=5?await rollFor(actor,'1d10','Kawarimi · dano adicional'):0;
  await effect.delete();
  return result>=9?0:Math.min(amount,Math.floor(amount/2)+extra);
}

export async function rolling(actor,resolution,success,multiplier){
  if(resolution.lacoInitial)return 1;
  const effect=find(actor,'rolling-aesthe');
  if(!effect||resolution.saveAttribute!=='dexterity'||resolution.onSave!=='half')return multiplier;
  await effect.delete();
  return Math.min(multiplier,success?0:0.5);
}

export async function intercept(item,operation,actor){
  const {attack,resolution}=operation;
  if(!attack||resolution.kind!=='attack'||resolution.autoHit)return false;
  if(item.type==='weapon'&&find(actor,'nebula-storm')&&(weaponProperties(item).ranged||operation.cyborg?.melee===false))return true;
  const effect=find(actor,bunshin);
  if(!effect||item.actor.statuses?.has('blinded'))return false;
  const dialog=globalThis.foundry?.applications?.api?.DialogV2;
  if(dialog&&!await dialog.confirm({window:{title:'Bunshin'},content:'<p>O atacante depende da visão e pode ser enganado pelas duplicatas?</p>'}))return false;
  const {clones}=rule(effect);
  if(await rollFor(actor,'1d20','Bunshin · desvio a partir de '+(16-clones))<16-clones)return false;
  const cr=10+actor.system.attributes.dexterity.modifier;
  if(attack.automatic||attack.natural===20||attack.natural!==1&&attack.total>=cr){
    if(clones===1)await effect.delete();
    else await effect.update({name:'Bunshin · '+(clones-1)+' duplicatas','flags.oprpg-native.techniqueRule.clones':clones-1});
  }
  return true;
}
