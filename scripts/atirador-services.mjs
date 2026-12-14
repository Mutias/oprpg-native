import {actorCommand} from './services.mjs';
import {timedBoundary} from './lifecycle.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
import {combatContext} from './combat-rules.mjs';
import {
  ATIRADOR_PATHS,
  hasAtiradorPath,
  ATIRADOR_RESOURCES,
  atiradorLevel,
  atiradorState,
  atiradorEffect,
  isAtiradorMasterwork
} from './atirador-rules.mjs';

export function atiradorReserve(resources,id,name,max,recovery='long',amountFormula=null){
  let row=resources.find(entry=>entry.id===id);
  if(!row){
    row={id,name,value:max,max,recovery,...(amountFormula?{amountFormula}:{}),source:'atirador'};
    resources.push(row);
  }
  row.max=max;
  row.recovery=recovery;
  if(amountFormula)row.amountFormula=amountFormula;
  row.value=Math.min(row.max,row.value);
  if(row.value<1)throw new Error(`${name}: sem usos disponíveis.`);
  row.value--;
  return row;
}

export function atiradorEffectData(actor,kind,{name=kind,seconds=60,boundary=null,...data}={}){
  return {
    name,
    img:'systems/oprpg-native/ui/official/classes/atirador.webp',
    system:{changes:[]},
    duration:{value:seconds,units:'seconds'},
    start:globalThis.foundry?.documents?.ActiveEffect?.getEffectStart?.()??0,
    flags:{'oprpg-native':{atirador:{kind,until:(globalThis.game?.time?.worldTime??0)+seconds,...(boundary?{boundary}:{}),...data}}}
  };
}

export function atiradorPlan(item,activity,resolution,resources,options={},targetActorUUID=null){
  const actor=item?.actor,level=atiradorLevel(actor?.system);
  const components=[];
  let advantage=false,disadvantage=false;
  let stateUpdates=null;
  if(!level||!actor)return {activity,resolution,resources,components,advantage,disadvantage,stateUpdates};

  const rangedWeapon=item.type==='weapon'&&weaponProperties(item).ranged;
  const masterwork=isAtiradorMasterwork(actor,item);
  const attackSources=[...(resolution.atiradorAttackSources??[])];
  const damageSources=[...(resolution.atiradorDamageSources??[])];
  const notes=[...(resolution.atiradorNotes??[])];
  let attackBonus=Number(resolution.atiradorAttackBonus??0);

  if(options.powerShot){
    if(level<3||!rangedWeapon||!activity.proficient)throw new Error('Disparo Preciso (-5/+10) exige Atirador nv. 3+ e arma à distância com proficiência.');
    attackBonus-=5;
    attackSources.push({label:'Atirador de Elite (−5/+10)',value:-5});
    damageSources.push({label:'Atirador de Elite (+10)',value:10});
    components.push({formula:'10',type:resolution.damageType,label:'Atirador de Elite (−5/+10)',excludeFromCritical:true});
  }

  if(rangedWeapon){
    const locked=atiradorEffect(actor,'alvo-travado');
    if(locked){
      const lockedTarget=locked.flags?.['oprpg-native']?.atirador?.targetUUID;
      if(lockedTarget&&targetActorUUID===lockedTarget)advantage=true;
      else if(lockedTarget)disadvantage=true;
    }
    if(atiradorEffect(actor,'zona-do-atirador'))advantage=true;
  }

  if(options.bulletCount){
    if(level<10||!rangedWeapon)throw new Error('Contagem de Balas exige Atirador nv. 10+ e arma à distância.');
    const context=combatContext(globalThis.game?.combat,actor);
    const state=atiradorState(actor);
    const roundKey=context?`${context.encounter}:${context.round}`:null;
    if(roundKey&&state.bulletCountRound===roundKey)throw new Error('Contagem de Balas só pode ser usada uma vez por rodada.');
    atiradorReserve(resources,ATIRADOR_RESOURCES.bulletCount,'Contagem de Balas',10,'day');
    if(roundKey){
      state.bulletCountRound=roundKey;
      stateUpdates=state;
    }
    resolution={...resolution,autoHit:true,atiradorBulletCount:true};
    notes.push('Contagem de Balas (acerto automático; dados dobrados)');
  }

  if(options.perfectExecution){
    if(level<11||!['technique','auxiliary'].includes(item.type)||!masterwork&&!options.masterworkWeaponId&&!atiradorState(actor).masterworkWeaponId){
      throw new Error('Execução Perfeita exige Rei Atirador (nv. 11+) e uma arma modificada vinculada.');
    }
    atiradorReserve(resources,ATIRADOR_RESOURCES.perfectExec,'Execução Perfeita · Rei Atirador',3,'long');
    resolution={...resolution,masteryRollTwice:true};
    notes.push('Execução Perfeita (rola o dano 2× e escolhe o maior)');
  }

  if(options.maxPotential){
    if(level<11||!['technique','auxiliary'].includes(item.type)||!atiradorState(actor).masterworkWeaponId){
      throw new Error('Máximo Aproveitamento exige Rei Atirador (nv. 11+) e arma modificada vinculada.');
    }
    const faces=String(activity.damageFormula??'').match(/\d+d(\d+)/i)?.[1];
    if(!faces)throw new Error('A técnica precisa de dados de dano para Máximo Aproveitamento.');
    components.push({formula:`3d${faces}`,type:resolution.damageType,label:'Máximo Aproveitamento · Rei Atirador',capAtMainMaximum:true});
    notes.push('Máximo Aproveitamento (+3 dados limitados ao máximo da técnica)');
  }

  resolution={
    ...resolution,
    atiradorAttackBonus:attackBonus,
    atiradorAttackSources:attackSources,
    atiradorDamageSources:damageSources,
    atiradorNotes:notes
  };
  return {activity,resolution,resources,components,advantage,disadvantage,stateUpdates};
}

export async function atiradorDamageFloor(roll,floor){
  const minTotal=Math.max(0,Math.trunc(Number(floor)||0));
  if(!roll||minTotal<=0||roll.total>=minTotal)return roll;
  const diff=minTotal-roll.total;
  const add=await new Roll('0 + '+diff).evaluate();
  return Roll.fromTerms([...roll.terms,...add.terms.slice(1)]);
}

export function performAtirador(actor,action,{path='',weaponId='',targetUUID=null,requestId=globalThis.foundry?.utils?.randomID?.()}={}){
  return actorCommand(actor,async()=>{
    if(!actor?.isOwner)throw new Error('Sem permissão sobre esta ficha.');
    const level=atiradorLevel(actor.system);
    if(!level)throw new Error('Adquira o estilo Atirador primeiro.');
    const operations=actor.getFlag?.('oprpg-native','operations')??[];
    if(requestId&&operations.includes(requestId))return {duplicate:true};

    const state=atiradorState(actor);
    const resources=structuredClone(actor.system?.resources??[]);
    let effect=null;
    const deleteIds=[];
    const actorUpdates={};

    if(action==='set-path'){
      if(!Object.hasOwn(ATIRADOR_PATHS,path))throw new Error('Escolha Caminho do Duelista ou Caminho do Sniper.');
      state.path=path;
      if(path==='duelista'&&(!actor.system.defense?.calculation||actor.system.defense.calculation==='normal')){
        actorUpdates['system.defense.calculation']='auto';
      }
    }else if(action==='adrenaline'){
      if(level<5)throw new Error('Carga de Adrenalina exige Atirador nível 5.');
      if(atiradorEffect(actor,'adrenalina'))throw new Error('Carga de Adrenalina já está ativa.');
      atiradorReserve(resources,ATIRADOR_RESOURCES.adrenaline,'Carga de Adrenalina',3,'long','1');
      effect=atiradorEffectData(actor,'adrenalina',{name:'Carga de Adrenalina · +3 CR',seconds:60});
    }else if(action==='lock-target'){
      if(level<5)throw new Error('Alvo Travado exige Atirador nível 5.');
      const target=targetUUID?await fromUuid(targetUUID):[...(globalThis.game?.user?.targets??[])][0]?.actor;
      if(!target||target.uuid===actor.uuid)throw new Error('Marque ou selecione um alvo válido para Alvo Travado.');
      const old=atiradorEffect(actor,'alvo-travado');
      if(old)deleteIds.push(old.id);
      atiradorReserve(resources,ATIRADOR_RESOURCES.lockTarget,'Alvo Travado',1,'long');
      effect=atiradorEffectData(actor,'alvo-travado',{name:`Alvo Travado · ${target.name}`,seconds:60,targetUUID:target.uuid});
    }else if(action==='end-lock'){
      const old=atiradorEffect(actor,'alvo-travado');
      if(old)deleteIds.push(old.id);
    }else if(action==='toggle-improved-ammo'){
      if(level<5)throw new Error('Melhorar Munição exige Atirador nível 5.');
      state.improvedAmmo=!state.improvedAmmo;
    }else if(action==='aim-range'){
      if(level<3||!hasAtiradorPath(actor,'sniper'))throw new Error('Alvo na Mira exige Caminho do Sniper (nv. 3+) ou Rei Atirador (nv. 11+).');
      const old=atiradorEffect(actor,'alvo-na-mira');
      if(old)deleteIds.push(old.id);
      effect=atiradorEffectData(actor,'alvo-na-mira',{name:'Alvo na Mira · Alcance ×2',seconds:6,boundary:timedBoundary(globalThis.game?.combat,actor,{point:'end'})});
    }else if(action==='masterwork-weapon'){
      if(level<11)throw new Error('Rei Atirador exige nível 11.');
      const weapon=actor.items.get(weaponId);
      if(!weapon||weapon.type!=='weapon')throw new Error('Escolha uma arma da ficha.');
      state.masterworkWeaponId=weapon.id;
    }else if(action==='clear-masterwork'){
      delete state.masterworkWeaponId;
    }else if(action==='emissary-trigger'){
      if(level<6)throw new Error('Emissário da Morte exige Atirador nível 6.');
      const target=targetUUID?await fromUuid(targetUUID):[...(globalThis.game?.user?.targets??[])][0]?.actor;
      if(!target?.isOwner||target.type==='ship')throw new Error('Selecione um alvo sob seu controle (ou peça ao Narrador).');
      if(target.statuses?.has?.('blind-sight')||target.getFlag?.('oprpg-native','blindsight'))throw new Error('Criaturas com Percepção às Cegas não são afetadas por Emissário da Morte.');
      atiradorReserve(resources,'atirador:emissario','Emissário da Morte',1,'shortOrLong');
      const halfMax=Math.floor((target.system?.vitality?.max??0)/2);
      if((target.system?.vitality?.value??0)>halfMax){
        await target.update({'system.vitality.value':halfMax});
      }
    }else if(action==='storm-bonus'){
      if(level<14)throw new Error('Tempestade de Balas exige Atirador nível 14.');
      const combat=structuredClone(actor.system?.combat?.state??{});
      combat.attacksRemaining=Math.max(0,Number(combat.attacksRemaining??0))+2;
      actorUpdates['system.combat.state']=combat;
    }else{
      throw new Error('Ação de Atirador desconhecida.');
    }

    if(deleteIds.length)await actor.deleteEmbeddedDocuments('ActiveEffect',deleteIds);
    const created=effect?await actor.createEmbeddedDocuments('ActiveEffect',[effect]):[];
    try{
      await actor.update({
        ...actorUpdates,
        'system.resources':resources,
        'flags.oprpg-native.atirador':state,
        ...(requestId?{'flags.oprpg-native.operations':[...operations,requestId].slice(-128)}:{})
      });
    }catch(error){
      if(created.length)await actor.deleteEmbeddedDocuments('ActiveEffect',created.map(e=>e.id));
      throw error;
    }
    return {action,state,resources};
  });
}
