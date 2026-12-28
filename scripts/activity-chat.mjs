import {techniqueRules} from './technique-effects.mjs';
import {guerrilheiroArea,guerrilheiroHiddenRange} from './guerrilheiro-rules.mjs';
import {applyBasicDifficulty} from './basic-rules.mjs';
import {
  consumeSheetRollToken,
  issueSheetRollToken,
  createAuthorizedChatMessage,
  updateAuthorizedChatMessage,
  isAuthenticatedChatMessage,
  stripForgedChatDOM,
  buildChatRollMeta,
  resolveMessageRollMeta
} from './chat-auth.mjs';
import {masteryOutgoingComponents} from './mastery-expanded-rules.mjs';
import {expandedMasteryTargetInside} from './mastery-expanded-runtime.mjs';
import {fruitDamageComponents,applyFruitTarget} from './fruit-effects.mjs';
import {CATEGORIES,ACTIVATIONS,ATTRIBUTES} from './rules.mjs';
import {DAMAGE_TYPES,HEALING_TYPES,attackResult} from './engine.mjs';
import {fruitActivity} from './mastery-rules.mjs';
import {saveDamageFactor} from './area-rules.mjs';
import {swordsmanEffect} from './swordsman-rules.mjs';
import {blacklegEffect} from './blackleg-rules.mjs';
import {rokushikiEffect} from './rokushiki-rules.mjs';
import {guerrilheiroEffect} from './guerrilheiro-rules.mjs';
import {areaResultsHTML,syncAreaReceiptDamage} from './area-automation.mjs';
import {
  extractRollSummary,
  inferRollCategory,
  cleanActionSubtitle,
  medallionSVG,
  crimsonDieSVG,
  rivetsHTML,
  signedBonusText,
  rollerBadgeHTML,
  collectChromeNodes,
  integrateFoundryChatChrome,
  toRollInstance
} from './nautical-chat-card.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
const busy=new Set();

async function safeEnrichedDescription(item){
  if(!item?.system)return '';
  if(typeof DOMParser==='undefined')return String(item.system.description??'').trim();
  try{
    const {enrichedItemDescription}=await import('./item-description.mjs');
    return await enrichedItemDescription(item,{secrets:false});
  }catch{
    return String(item.system.description??'').trim();
  }
}

export function markedActivityTargets(){
  return [...new Map([...(game.user.targets??[])].filter(token=>token.actor).map(token=>[token.actor.uuid,token])).values()];
}
export function attackTargetResults(operation,targets){
  const attack=operation?.attack;if(!attack)return [];
  return targets.flatMap(token=>{
    const target=token.actor,cr=target?.system?.defense?.rating;
    if(!target||!Number.isFinite(cr))return [];
    const normalHit=attack.automatic||operation.resolution.autoHit?true:attackResult({natural:attack.natural,total:attack.total,targetCR:cr,noCritical:attack.naturalCritical===false&&attack.natural===20}).hit;
    const infernalMiss=!normalHit&&operation.resolution.masteryInfernalMiss!==undefined;
    return [{name:token.name??target.name,actorUUID:target.uuid,hit:normalHit||infernalMiss,...(infernalMiss?{infernalMiss:true,infernalReduction:operation.resolution.masteryInfernalMiss}:{})}];
  });
}
const targetResultsHTML=results=>results.map(result=>`<span class="op-chat-hit ${result.hit?'is-hit':'is-miss'}">${esc(result.name)} · ${result.infernalMiss?`Acertou (Ondas do Inferno · −${result.infernalReduction??5})`:result.hit?'Acertou':'Errou'}</span>`).join('');
export function activityHealingAmount(damage,multiplier=1){
  if(![1,.5,.25].includes(multiplier))throw new Error('Parcela de cura inválida.');
  if(!Array.isArray(damage)||!damage.length)throw new Error('Role a cura antes de aplicar.');
  const raw=damage.reduce((sum,part)=>{
    if(!Number.isFinite(part?.total))throw new Error('Componente de cura inválido.');
    return sum+Math.max(0,Math.floor(part.total));
  },0);
  return Math.floor(raw*multiplier);
}
function healingPoolKey(resolution,damage=[]){
  return (resolution?.healingType??damage?.[0]?.healingType)==='temporary'?'temporary':'vitality';
}
function healingPoolLabel(resolution,damage=[],{full=false}={}){
  const key=healingPoolKey(resolution,damage);
  return full?(key==='temporary'?'PVT (Temporários)':'PV'):HEALING_TYPES[key];
}
export function activityDamageComponents(operation,damage,multiplier=1){
  if(![1,.5,.25].includes(multiplier))throw new Error('Parcela de dano inválida.');
  if(!damage?.length)throw new Error('Role o dano antes de aplicar.');
  return masteryOutgoingComponents(null,fruitDamageComponents(operation,damage.map((part,index)=>{
    if(!Number.isFinite(part.total)||!Object.hasOwn(DAMAGE_TYPES,part.type))throw new Error('Componente de dano inválido.');
    const source=index===0?operation?.resolution:part;
    const amount=Math.max(0,Math.floor(part.total/(operation?.resolution?.cyborgProtoHalf?2:1)));
    return {type:part.type,amount:Math.floor(amount*multiplier),ignoreResistance:source?.ignoreResistance,ignoreImmunity:source?.ignoreImmunity,ignoreNonHakiResistance:source?.ignoreNonHakiResistance,blacklegHell:source?.blacklegHell,immunityHalf:source?.immunityHalf,bypassTemporaryHP:source?.bypassTemporaryHP,ignoreShieldResistance:source?.ignoreShieldResistance,masteryUnreduced:source?.masteryUnreduced};
  })));
}
const damageApplied=(actor,operation)=>(actor.getFlag('oprpg-native','damageOperations')??[]).includes(operation.requestId)||(actor.getFlag('oprpg-native','resolvedActivities')??[]).includes(operation.requestId);
export function activityDamageOptions(operation,item,components,options={}){
  const source=operation.resolution;
  return {sourceUUID:item?.actor?.uuid,components,requestId:operation.requestId,area:Boolean(source.area||source.cyborgArea||operation.activity?.area?.shape&&operation.activity.area.shape!=='none'&&operation.activity.area.shape!=='auto'),attack:source.kind==='attack',flatReduction:source.flatDamageReduction??0,ignoreResistanceImmunity:source.ignoreResistanceImmunity,ignoreReductions:source.ignoreReductions,bypassTemporaryHP:source.bypassTemporaryHP,ignoreResistanceTypes:source.ignoreResistanceTypes,ignoreImmunityTypes:source.ignoreImmunityTypes,fruitTechnique:fruitActivity(item),hakiAttack:Boolean(operation.cyborg?.haki||source.hakiAttack||source.hakiRoyal||source.ignoreNonHakiResistance),blacklegHell:source.blacklegHell,cyborgPistol:item?.type==='weapon'&&['pistola','mosquete'].includes(item.system.identifier),cyborgHaki:operation.cyborg?.haki,...options};
}
function matchingSwordShieldActor(operation,targets){
  if(!operation?.requestId)return null;
  for(const entry of targets){
    const actor=entry?.actor??entry;
    const shield=swordsmanEffect(actor,'shield');
    const against=shield?.flags?.['oprpg-native']?.swordsman?.against;
    if(shield&&(against==='manual'||against===operation.requestId))return actor.uuid;
  }
  return null;
}
function matchingBlacklegParry(operation,actor){
  const parry=blacklegEffect(actor,'parry'),data=parry?.flags?.['oprpg-native']?.blackleg;
  if(!data||!['manual',operation?.requestId].includes(data.against))return false;
  return operation?.resolution?.kind==='attack'||(operation?.resolution?.kind==='save'&&['strength','dexterity'].includes(operation.resolution.saveAttribute));
}
function isMeleeAttackOperation(operation){
  return operation?.cyborg?.melee??operation?.swordsman?.melee??Boolean(operation?.unarmed||/toque|corpo a corpo/i.test(operation?.activity?.range??''));
}
function hasTechniqueDefense(operation,targets,{itemType=null,sourceUUID=null}={}){
  return Boolean(matchingSwordShieldActor(operation,targets))
    ||operation.resolution?.swordsmanPsychic==='partial'
    ||targets.some(({actor})=>matchingBlacklegParry(operation,actor)
      ||(operation.resolution?.kind==='attack'&&(itemType==='weapon'||operation.unarmed)&&Boolean(operation.attack?.natural)&&Boolean(rokushikiEffect(actor,'kamie')))
      ||(operation.resolution?.kind==='attack'&&isMeleeAttackOperation(operation)&&Boolean(rokushikiEffect(actor,'utsugi')))
      ||Boolean(sourceUUID&&actor.uuid!==sourceUUID&&guerrilheiroEffect(actor,'crater'))
      ||techniqueRules(actor).some(r=>
        operation.resolution.kind==='attack'&&['ninpo-bunshin-no-jutsu','nebula-storm'].includes(r.key)||
        operation.resolution.kind==='save'&&r.key==='rolling-aesthe'));
}
export async function applyActivityDamage(message,multiplier=1,{healingType=null,temporaryChoice=null}={}){
  if(![1,.5,.25].includes(multiplier))throw new Error('Parcela de dano inválida.');
  if(!message?.isContentVisible)throw new Error('Cartão indisponível.');
  const flags=message.flags?.['oprpg-native'],operation=flags?.operation;
  if(!operation?.requestId||operation.prepared||flags.card?.blindControl||flags.card?.readOnly)throw new Error('Este cartão não contém dano disponível.');
  if(operation.resolution?.kind==='healing'){
    const amount=activityHealingAmount(flags.damage,multiplier);
    const targetPool=['vitality','temporary'].includes(healingType)?healingType:healingPoolKey(operation.resolution,flags.damage);
    const targets=markedActivityTargets();
    if(!targets.length)throw new Error('Marque os alvos pela ferramenta de mira.');
    for(const {actor}of targets){if(!actor.isOwner)throw new Error(`Sem permissão para alterar ${actor.name}. O mestre pode aplicar esta cura.`);if(actor.type==='ship')throw new Error('Use o painel naval para reparar embarcações.');}
    const {healActor,grantTemporary,actorCommand}=await import('./services.mjs');
    const results=[];
    for(const {actor,name}of targets){
      if(damageApplied(actor,operation)){results.push({name:name??actor.name,duplicate:true,healingType:targetPool});continue;}
      let appliedTotal=amount,kept=false;
      if(targetPool==='temporary'){
        const current=actor.system.vitality?.temporary??0;
        let choice='replace';
        if(current>0&&amount>0){
          if(['keep','replace'].includes(temporaryChoice))choice=temporaryChoice;
          else{
            const picked=await foundry?.applications?.api?.DialogV2?.prompt?.({
              classes:['oprpg-native','op-dialog','op-flow'],
              window:{title:`PV Temporários · ${actor.name}`},
              content:`<p>${esc(actor.name)} já possui <strong>${current} PVT</strong>. Deseja substituir por <strong>${amount} PVT</strong> ou manter os atuais?</p><label>Ação<select name="choice"><option value="replace"${amount>=current?' selected':''}>Substituir por ${amount} PVT</option><option value="keep"${amount<current?' selected':''}>Manter ${current} PVT</option></select></label>`,
              ok:{label:'Confirmar',callback:(_e,_b,app)=>app.element.querySelector('form').elements.choice.value}
            });
            if(!picked){results.push({name:name??actor.name,cancelled:true,healingType:targetPool});continue;}
            choice=picked;
          }
        }
        await grantTemporary(actor,amount,choice);
        kept=choice==='keep';
        appliedTotal=kept?current:amount;
      }else{
        const res=await healActor(actor,amount);
        appliedTotal=res?.recovered??amount;
      }
      await actorCommand(actor,()=>actor.update({'flags.oprpg-native.damageOperations':[...(actor.getFlag('oprpg-native','damageOperations')??[]),operation.requestId].slice(-128)}));
      results.push({name:name??actor.name,total:appliedTotal,healingType:targetPool,kept});
    }
    return results;
  }
  if(operation.resolution.hanaShuriken)throw new Error('Use Resolver alvos para distribuir as seis shuriken.');
  if(operation.resolution.cyborgMissiles===3)throw new Error('Use Resolver alvos para distribuir os três mísseis.');
  if(flags.area&&operation.resolution.kind==='save'){const {requestAreaAction}=await import('./area-automation.mjs');return requestAreaAction(message,'damage',multiplier);}
  const targets=markedActivityTargets();
  const techniqueConditions=operation.resolution.targetConditions?.length;
  if(techniqueConditions&&!game.user.isGM)throw new Error('O Narrador resolve as salvaguardas das condições.');
  if(techniqueConditions&&targets.length>1)throw new Error('Marque um único alvo para esta técnica.');
  const components=operation.activity.damageFormula?.trim()||flags.damage?.length?activityDamageComponents(operation,flags.damage,1):[];
  if(operation.resolution.masteryMaximumTargets&&targets.length>operation.resolution.masteryMaximumTargets)throw new Error('Este ataque consumiu flechas para no máximo '+operation.resolution.masteryMaximumTargets+' alvos.');
  if(!targets.length)throw new Error('Marque os alvos pela ferramenta de mira.');
  for(const {actor}of targets){if(!actor.isOwner)throw new Error(`Sem permissão para alterar ${actor.name}. O mestre pode aplicar este dano.`);if(actor.type==='ship')throw new Error('Use o painel naval para aplicar dano a embarcações.');}
  const {damageActor}=await import('./services.mjs');
  const item=flags.itemUUID?await fromUuid(flags.itemUUID):null,results=[];
  const defended=item&&hasTechniqueDefense(operation,targets,{itemType:item.type??flags.card?.type,sourceUUID:item.actor?.uuid??flags.actorUUID});
  if((operation.resolution.techniqueTarget||defended)&&!techniqueConditions){
    if(!item)throw new Error('A técnica de origem está indisponível.');
    const {resolveAgainstTargets}=await import('./target-resolution.mjs');
    const collision=(operation.resolution.techniqueCollision||operation.resolution.swordsmanCollision||operation.resolution.blacklegCollision||operation.resolution.guerrilheiroCollision||operation.resolution.cyborgCollision||operation.resolution.karateCollision||item?.system?.identifier==='mawashigeri')&&await foundry.applications.api.DialogV2.confirm({
      window:{title:'Colisão'},content:'<p>O empurrão causou uma colisão?</p>'});
    let psychicDamage=null;
    if(operation.resolution.swordsmanPsychic==='partial'){
      const picked=await foundry.applications.api.DialogV2.prompt({
        classes:['oprpg-native','op-dialog','op-flow'],
        window:{title:'Aura do Leão · dano Psíquico'},
        content:'<label>Parcela de dano a converter para Psíquico<input required type="number" name="psychicDamage" min="0" step="1" value="0"></label>',
        ok:{label:'Aplicar',callback:(_e,_b,app)=>Number(app.element.querySelector('form').elements.psychicDamage.value)}
      });
      if(picked===null||picked===undefined||!Number.isInteger(picked)||picked<0)return [];
      psychicDamage=picked;
    }
    const rows=await resolveAgainstTargets(item,operation,{
      targets:targets.map(token=>token.actor),collision,psychicDamage,
      swordDefenseUUID:matchingSwordShieldActor(operation,targets),
      damage:Math.floor((components[0]?.amount??0)*multiplier),
      extraDamage:(operation.extraDamageComponents??[]).map((_,i)=>Math.floor((components[i+1]?.amount??0)*multiplier))
    });
    return rows.map((row,i)=>({name:targets[i].actor.name,total:row.result?.total??0,duplicate:row.duplicate,conditions:row.techniqueConditions}));
  }
  if(techniqueConditions){
    if(!item)throw new Error('A técnica de origem está indisponível.');
    const targetUUID=targets[0].actor.uuid;
    const designated=operation.targetActorUUID??flags.techniqueConditionTarget;
    if(designated&&designated!==targetUUID)throw new Error('Marque o alvo original desta técnica.');
    if(!designated)await message.update({'flags.oprpg-native.techniqueConditionTarget':targetUUID});
    const {resolveAgainstTargets}=await import('./target-resolution.mjs');
    return resolveAgainstTargets(item,operation,{
      targets:targets.map(token=>token.actor),damage:0,extraDamage:(operation.extraDamageComponents??[]).map(()=>0),
      areaDamage:(defender,success,factor)=>components.map(component=>({
        ...component,amount:Math.floor(Math.floor(component.amount*multiplier)*(operation.resolution.kind==='save'
          ?factor??saveDamageFactor(defender,operation.resolution.saveAttribute,operation.resolution.onSave,success,{ignoreEvasion:operation.resolution.masteryNoEvasion||operation.resolution.guerrilheiroIgnoreEvasion}):1))
      }))
    }).then(rows=>rows.map((row,index)=>({name:targets[index].name??targets[index].actor.name,total:row.result?.total??0,duplicate:row.duplicate,conditions:row.techniqueConditions})));
  }
  if(!components.length)throw new Error('Role o dano antes de aplicar.');
  for(const {actor,name}of targets){
    if(damageApplied(actor,operation)){results.push({name:name??actor.name,duplicate:true});continue;}
    const current=structuredClone(components);if(operation.resolution.masteryInfernalMiss!==undefined&&operation.attack&&!operation.attack.automatic&&!operation.resolution.autoHit&&!attackResult({natural:operation.attack.natural,total:operation.attack.total,targetCR:actor.system.defense.rating}).hit){let reduction=operation.resolution.masteryInfernalMiss;for(const c of current){const take=Math.min(reduction,c.amount);c.amount-=take;reduction-=take;}}
    for(const c of current)c.amount=Math.floor(c.amount*multiplier);
    const result=await damageActor(actor,activityDamageOptions(operation,item,current));
    if(item&&!result.duplicate){const {actorCommand}=await import('./services.mjs');const {basicAfterDamageInside}=await import('./basic-services.mjs');await actorCommand(actor,()=>basicAfterDamageInside(item.actor,actor,operation,result,attackTargetResults(operation,[{actor}])[0]?.hit??true));}
    if(item&&!result.duplicate)await expandedMasteryTargetInside(item,actor,operation,{hit:attackTargetResults(operation,[{actor}])[0]?.hit??true,damage:result.total??0});
    if(item&&operation.resolution.fruitElemental&&!result.prevented)await applyFruitTarget(item,operation,actor,{hit:attackTargetResults(operation,[{actor}])[0]?.hit??true,damage:result.total??0});
    results.push({name:name??actor.name,...result});
  }
  return results;
}
export function refreshActivityTargets(element=null){
  if(typeof document==='undefined')return;
  const targets=markedActivityTargets();
  for(const root of element?[element]:document.querySelectorAll('.op-activity-chat[data-op-message]')){
    const flags=game.messages.get(root.dataset.opMessage)?.flags?.['oprpg-native'];if(!flags)continue;
    const hit=root.querySelector('[data-op-hits]');if(hit&&targets.length)hit.innerHTML=targetResultsHTML(attackTargetResults(flags.operation,targets));else if(hit)hit.innerHTML=targetResultsHTML(flags.card?.targetResults??[]);
    const label=root.querySelector('[data-op-targets]');if(label)label.textContent=targets.length?`Alvos: ${targets.map(token=>token.name??token.actor.name).join(', ')}`:'Marque os alvos pela mira.';
    const apply=root.querySelector('[data-op-chat="apply"]');
    if(apply){
      const automated=flags.area&&flags.operation.resolution.kind==='save';
      const invalidTarget=automated&&[...game.user.targets].some(token=>!flags.area.saves?.some(save=>save.tokenUUID===token.document?.uuid&&save.actorUUID===token.actor?.uuid));
      const needsGM=flags.operation.resolution.targetConditions?.length||flags.operation.resolution.techniqueTarget||hasTechniqueDefense(flags.operation,targets,{itemType:flags.card?.type,sourceUUID:flags.actorUUID});
      const permitted=automated
        ? (game.user.isGM||flags.actorUUID&&fromUuidSync(flags.actorUUID)?.isOwner)&&flags.area.saves&&!flags.area.processing&&!flags.area.action
        : (!needsGM||game.user.isGM)&&targets.every(token=>token.actor.isOwner&&token.actor.type!=='ship');
      apply.disabled=!permitted||invalidTarget||(!automated&&flags.operation.resolution.targetConditions?.length&&targets.length!==1)||targets.every(token=>damageApplied(token.actor,flags.operation));
      const isHeal=flags.operation?.resolution?.kind==='healing';
      apply.title=invalidTarget?'Marque apenas alvos com salvaguarda registrada nesta área.':automated?'Aplicar conforme as salvaguardas registradas':needsGM&&!game.user.isGM?'O Narrador resolve os efeitos da técnica.':targets.some(token=>!token.actor.isOwner)?(isHeal?'O mestre pode aplicar esta cura aos alvos.':'O mestre pode aplicar este dano aos alvos.'):(isHeal?'Aplicar cura aos alvos marcados':'Aplicar dano aos alvos marcados');
    }
  }
}

const signedValue=value=>`${Number(value)>=0?'+':'−'}${Math.abs(Number(value)||0)}`;

function additiveRollInfo(raw){
  if(!raw)return null;
  const roll=typeof raw==='string'?Roll.fromJSON(raw):Roll.fromData(raw);
  const additive=roll.terms.every((term,index)=>(term.faces!==undefined&&roll.terms[index-1]?.operator!=='-')||term.constructor.name==='NumericTerm'||['+','-'].includes(term.operator));
  let sign=1,bonus=0;
  if(additive)for(const term of roll.terms){if(term.operator)sign=term.operator==='-'?-1:1;else if(term.constructor.name==='NumericTerm')bonus+=sign*term.number;}
  const dice=roll.dice??roll.terms.filter(term=>term.faces!==undefined);
  return {roll,additive,bonus,dice};
}

function rollDetails(raw,highlight={}){
  const info=additiveRollInfo(raw);if(!info)return '';
  const {roll,additive,bonus}=info;
  const dice=roll.dice.map(die=>`<span class="op-chat-dice"><small>d${esc(die.faces)}</small> ${die.results.map(result=>{
    if(result.active===false||result.discarded)return `<s title="Descartado">${esc(result.result)}</s>`;
    const cls=die.faces===20?(highlight.critical?' class="is-crit"':highlight.natural===1&&result.result===1?' class="is-fumble"':''):'';
    return `<b${cls}>${esc(result.result)}</b>`;
  }).join(' ')}</span>`).join('');
  return `<div class="op-chat-breakdown"><small class="op-chat-formula">${esc(roll.formula)}</small><div>${dice}</div>${additive?`<small>Bônus fixos: <b>${signedBonusText(bonus)}</b></small>`:''}</div>`;
}

function actionableAttackNotes(atkBreakdown){
  if(Array.isArray(atkBreakdown?.surfaceNotes))return atkBreakdown.surfaceNotes;
  return (atkBreakdown?.notes??[])
    .filter(note=>!/^Crítico\s+\d+\s*[–-]\s*20\b/i.test(note)&&!/^Vantagem no acerto\b/i.test(note))
    .map(note=>note.replace(/\s*\([^)]*\)\s*$/g,'').replace(/\bapós o crítico\b/gi,'no crítico').replace(/\bresistência\b/gi,'resist.').trim())
    .filter(Boolean);
}

function damageSourceRows(damage,dmgBreakdown,operation){
  const entries=dmgBreakdown?.entries??[];
  const rows=[];
  if(!damage?.length){
    const base=entries.find(e=>e.isBase)??entries[0];
    if(base){
      const source=base.baseModifiers?.length?`${base.baseName} (${base.baseModifiers.join(' · ')})`:(base.baseName||base.label);
      rows.push({value:base.baseDiceFormula||base.formula,source,type:base.type});
      if(base.attrMod)rows.push({value:signedValue(base.attrMod),source:base.attrLabel||'Atributo',type:base.type});
    }
    for(const entry of entries.filter(e=>e!==base))rows.push({value:`+${entry.formula}`,source:entry.label,type:entry.type});
    return rows;
  }
  const baseEntry=entries.find(e=>e.isBase)??entries[0];
  const basePart=damage[0];
  const baseInfo=basePart.json?additiveRollInfo(basePart.json):null;
  const isHealing=operation?.resolution?.kind==='healing';
  const baseType=isHealing?healingPoolLabel(operation?.resolution,damage):DAMAGE_TYPES[basePart.type]??basePart.type??'';
  const baseSource=baseEntry?.baseModifiers?.length?`${baseEntry.baseName} (${baseEntry.baseModifiers.join(' · ')})`:(baseEntry?.baseName||basePart.label||(isHealing?'Cura base':'Dano base'));
  if(baseInfo?.additive){
    const match=/^(\d+)d(\d+)$/i.exec(String(baseEntry?.baseDiceFormula??'').trim());
    const dice=baseInfo.dice;
    if(match&&dice.length===1&&dice[0].faces===Number(match[2])){
      const baseCount=Number(match[1]),faces=Number(match[2]);
      const active=dice[0].results.filter(r=>r.active!==false&&!r.discarded).map(r=>r.result);
      if((operation?.attack?.critical||operation?.resolution?.hakiRoyal)&&!operation?.resolution?.swordsmanObjectDice&&active.length>baseCount){
        const baseVals=active.slice(0,baseCount),critVals=active.slice(baseCount);
        rows.push({value:`${baseCount}d${faces} (${baseVals.join(', ')})`,source:baseSource,type:baseType});
        rows.push({value:`+${critVals.length}d${faces} (${critVals.join(', ')})`,source:operation?.resolution?.guerrilheiroTripleCritical?'Crítico triplo':'Crítico',type:baseType});
      }else{
        rows.push({value:`${active.length}d${faces} (${active.join(', ')})`,source:baseSource,type:baseType});
      }
    }else if(dice.length){
      const diceText=dice.map(d=>{const active=d.results.filter(r=>r.active!==false&&!r.discarded).map(r=>r.result);return `${active.length}d${d.faces} (${active.join(', ')})`;}).join(' + ');
      rows.push({value:diceText,source:baseSource,type:baseType});
    }
    if(baseInfo.bonus!==0){
      const attrMod=Number(baseEntry?.attrMod??0)||0;
      if(attrMod&&baseEntry?.attrLabel){
        rows.push({value:signedValue(attrMod),source:baseEntry.attrLabel,type:baseType});
        const rest=baseInfo.bonus-attrMod;
        if(rest!==0)rows.push({value:signedValue(rest),source:baseEntry.baseName||basePart.label||'Bônus base',type:baseType});
      }else{
        rows.push({value:signedValue(baseInfo.bonus),source:baseEntry?.attrLabel||baseEntry?.baseName||basePart.label||'Bônus fixo',type:baseType});
      }
    }
  }else{
    rows.push({value:basePart.formula?`${basePart.formula} = ${basePart.total}`:String(basePart.total),source:baseEntry?.shortLabel||basePart.label||baseType||'Dano base',type:baseType});
  }
  for(const part of damage.slice(1)){
    const partType=isHealing?healingPoolLabel(operation?.resolution,damage):DAMAGE_TYPES[part.type]??part.type??'';
    const partSource=part.label||partType||'Bônus adicional';
    const info=part.json?additiveRollInfo(part.json):null;
    if(info?.additive){
      if(info.dice.length){
        const diceText=info.dice.map(d=>{const active=d.results.filter(r=>r.active!==false&&!r.discarded).map(r=>r.result);return `${active.length}d${d.faces} (${active.join(', ')})`;}).join(' + ');
        const bonusText=info.bonus?` ${signedValue(info.bonus)}`:'';
        rows.push({value:`+${diceText}${bonusText}`,source:partSource,type:partType});
      }else{
        rows.push({value:signedValue(part.total),source:partSource,type:partType});
      }
    }else{
      rows.push({value:part.formula&&part.formula!==String(part.total)?`${part.formula} = ${part.total}`:signedValue(part.total),source:partSource,type:partType});
    }
  }
  return rows;
}

function sourcesDrawerHTML({atkBreakdown,dmgBreakdown,damageRows,attackRoll,attackSummary,damage,damageEdits=[],isSave,isHealing,metaHTML='',summaryLabel='Detalhes / Fontes'}){
  const hasAtk=Boolean(atkBreakdown?.entries?.length||atkBreakdown?.notes?.length||attackRoll);
  const hasDmg=Boolean(damageRows.length||dmgBreakdown?.notes?.length||damage?.length||damageEdits?.length);
  if(!hasAtk&&!hasDmg&&!metaHTML)return '';
  const atkDiceDetail=attackRoll?rollDetails(attackRoll,{critical:attackSummary?.critical,natural:attackSummary?.natural}):'';
  const atkHTML=hasAtk?`<div class="op-chat-drawer-section"><h4 class="op-chat-drawer-heading">${isSave?'CD da Salvaguarda':'Acerto'}</h4>${atkDiceDetail}${atkBreakdown?.entries?.length?`<dl class="op-chat-source-list">${atkBreakdown.entries.map(e=>`<dt class="op-chat-source-val">${esc(e.category==='base'&&e.label==='Base'?e.value:e.formatted)}</dt><dd class="op-chat-source-label">${esc(e.label)}</dd>`).join('')}</dl>`:''}${atkBreakdown?.notes?.length?`<ul class="op-chat-drawer-notes">${atkBreakdown.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}</div>`:'';
  const dmgDetail=damage?.length?damage.map(part=>`<div class="op-chat-detail"><b>${esc(isHealing?healingPoolLabel({healingType:part.healingType},damage):DAMAGE_TYPES[part.type]??part.type)} · ${part.total}</b>${rollDetails(part.json)||`<small class="op-chat-formula">${esc(part.formula)}</small>`}</div>`).join(''):'';
  const dmgHTML=hasDmg?`<div class="op-chat-drawer-section"><h4 class="op-chat-drawer-heading">${isHealing?'Cura':'Dano'}</h4>${dmgDetail}${damageRows.length?`<dl class="op-chat-source-list">${damageRows.map(r=>`<dt class="op-chat-source-val">${esc(r.value)}</dt><dd class="op-chat-source-label">${esc(r.source)}${r.type?` <span class="op-chat-source-type">${esc(r.type)}</span>`:''}</dd>`).join('')}</dl>`:''}${dmgBreakdown?.notes?.length?`<ul class="op-chat-drawer-notes">${dmgBreakdown.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}${damageEdits?.length?`<div class="op-chat-drawer-edits"><h5 class="op-chat-drawer-heading">${isHealing?'Ajustes de Cura':'Ajustes de Dano'}</h5><ul class="op-chat-drawer-notes">${damageEdits.map(entry=>`<li>${esc(entry)}</li>`).join('')}</ul></div>`:''}</div>`:'';
  const extraHTML=metaHTML?`<div class="op-chat-drawer-section">${metaHTML}</div>`:'';
  return `<details class="op-chat-drawer" data-op-sources-drawer><summary><i class="fa-solid fa-folder-open" aria-hidden="true"></i><span>${esc(summaryLabel)}</span></summary><div class="op-chat-drawer-body">${atkHTML}${dmgHTML}${extraHTML}</div></details>`;
}

const STANDARD_DAMAGE_FACES=[4,6,8,10,12,20];
const ALLOWED_EXTRA_FACES=[4,6,8,10,12,20,100];

function normalizeRollData(raw){
  if(!raw)return null;
  if(typeof raw==='string'){
    try{return JSON.parse(raw);}catch{
      const inst=toRollInstance(raw);
      return inst?(typeof inst.toJSON==='function'?inst.toJSON():inst):null;
    }
  }
  if(typeof raw==='object'){
    if(Array.isArray(raw.terms))return raw;
    if(typeof raw.toJSON==='function'){
      const json=raw.toJSON();
      if(json&&typeof json==='object')return json;
    }
    const inst=toRollInstance(raw);
    if(inst&&inst!==raw)return typeof inst.toJSON==='function'?inst.toJSON():inst;
    return raw;
  }
  return null;
}

const isTermOperator=t=>typeof t?.operator==='string';
const isTermDie=t=>t?.faces!==undefined&&Array.isArray(t?.results);
const isTermNumeric=t=>t?.faces===undefined&&t?.operator===undefined&&Number.isFinite(Number(t?.number))&&!Array.isArray(t?.terms);

export function extractDamageDice(damage=[]){
  const parts=Array.isArray(damage)?damage:[];
  const dice=[],formulas=[];
  let diceSum=0,flatBonus=0,allAdditive=parts.length>0,primaryFaces=null;
  const total=parts.reduce((sum,part)=>sum+(Number(part?.total)||0),0);
  const primaryType=parts[0]?.type??'slashing';
  parts.forEach((part,partIndex)=>{
    if(!part)return;
    if(part.formula)formulas.push(String(part.formula).trim());
    const rollObj=normalizeRollData(part.json);
    const terms=Array.isArray(rollObj?.terms)?rollObj.terms:(Array.isArray(rollObj?.dice)?rollObj.dice:null);
    if(!terms||!terms.length){
      if((!part.formula||!/d\d+/i.test(String(part.formula)))&&Number.isFinite(Number(part.total))){
        flatBonus+=Number(part.total);
      }else{
        allAdditive=false;
      }
      return;
    }
    let sign=1;
    terms.forEach((term,termIndex)=>{
      if(isTermOperator(term)){
        if(['+','-'].includes(term.operator))sign=term.operator==='-'?-1:1;
        else allAdditive=false;
        return;
      }
      if(isTermDie(term)){
        const faces=Number(term.faces)||0;
        if(primaryFaces===null&&STANDARD_DAMAGE_FACES.includes(faces))primaryFaces=faces;
        const typeKey=part.type??primaryType;
        const typeLabel=DAMAGE_TYPES[typeKey]??typeKey??'';
        const partLabel=part.label??'';
        const added=Boolean(part.addedExtra);
        term.results.forEach((r,resultIndex)=>{
          if(r?.active===false||r?.discarded)return;
          const value=Number(r?.result)||0;
          const metaEntry=part.opDiceMeta?.[`${termIndex}:${resultIndex}`];
          const rerolledFrom=Array.isArray(metaEntry?.rerolledFrom)
            ?metaEntry.rerolledFrom.map(v=>Number(v))
            :(Array.isArray(r?.previousResults)?r.previousResults.map(v=>Number(v)):[]);
          const rerolled=Boolean(r?.rerolled||rerolledFrom.length>0);
          diceSum+=sign*value;
          dice.push({
            key:`${partIndex}:${termIndex}:${resultIndex}`,
            partIndex,
            termIndex,
            resultIndex,
            faces,
            value,
            sign,
            type:typeKey,
            typeLabel,
            partLabel,
            isMax:faces>1&&value===faces,
            isMin:faces>1&&value===1,
            rerolled,
            rerolledFrom,
            added
          });
        });
        return;
      }
      if(isTermNumeric(term)){
        flatBonus+=sign*Number(term.number);
        return;
      }
      allAdditive=false;
    });
  });
  return {
    dice,
    diceSum,
    flatBonus,
    total,
    allAdditive,
    formulaSummary:formulas.filter(Boolean).join(' + '),
    primaryType,
    primaryFaces:primaryFaces??6
  };
}

function damageDieIconClass(faces){
  const f=Number(faces);
  if([4,6,8,10,12,20].includes(f))return `d${f}`;
  if(f===100)return 'd10';
  return 'd6';
}

function buildDamageNauticalSection(damage,kind,typeSummary){
  const isHealing=kind==='healing';
  const label=isHealing?'Cura':'Dano';
  const info=extractDamageDice(damage);
  const hasMixedTypes=new Set(damage.map(p=>p?.type).filter(Boolean)).size>1;

  const bonusNode=info.allAdditive&&(info.flatBonus!==0||!info.dice.length)
    ?`<span class="op-chat-bonus" title="Bônus fixos">${esc(signedBonusText(info.flatBonus))}</span>`
    :(!info.allAdditive&&info.formulaSummary?`<small class="op-chat-formula" title="Fórmula">${esc(info.formulaSummary)}</small>`:'');

  const totalTitle=`Dados: ${info.diceSum}${info.flatBonus?` · Fixo: ${signedBonusText(info.flatBonus)}`:''}`;
  const headHTML=`<div class="op-damage-compact-head">
    <div class="op-damage-head-left">
      <span class="op-damage-label">${label}</span>
      ${typeSummary?`<span class="op-nautical-damage-type">${esc(typeSummary)}</span>`:''}
    </div>
    <div class="op-damage-head-right">
      ${bonusNode}
      <span class="op-damage-total-badge" data-dice-sum="${esc(info.diceSum)}" title="${esc(totalTitle)}" aria-label="Total de ${label.toLowerCase()}: ${esc(info.total)}"><strong>${esc(info.total)}</strong></span>
    </div>
  </div>`;

  const diceHTML=info.dice.length
    ?info.dice.map(d=>{
      const classes=['op-damage-die',damageDieIconClass(d.faces)];
      if(d.isMax)classes.push('is-max');
      if(d.isMin)classes.push('is-min');
      if(d.rerolled)classes.push('is-rerolled');
      if(d.added)classes.push('is-added');
      const titleParts=[`${d.sign<0?'-':''}d${d.faces}: ${d.value}`];
      if(hasMixedTypes&&d.typeLabel)titleParts.push(d.typeLabel);
      if(d.rerolledFrom.length)titleParts.push(`Rerolado de ${d.rerolledFrom.join(' → ')}`);
      if(d.added)titleParts.push('Adicionado');
      return `<span class="${classes.join(' ')}" data-op-die-key="${esc(d.key)}" title="${esc(titleParts.join(' · '))}">${d.sign<0?'−':''}${esc(d.value)}</span>`;
    }).join('')
    :`<span class="op-damage-flat-note">${esc(info.formulaSummary||String(info.total))}</span>`;

  const trayHTML=`<div class="op-damage-dice-tray" role="group" aria-label="Dados de ${label.toLowerCase()}">${diceHTML}</div>`;

  return `<div class="op-nautical-stage op-damage-stage"><section aria-label="${label}"><div class="op-damage-compact">${headHTML}${trayHTML}</div></section></div>`;
}

function cardSave(resolution,card){
  const attribute=resolution.kind==='save'?resolution.saveAttribute:resolution.kind==='attack'?resolution.secondarySaveAttribute:null;
  const dc=resolution.saveDC??card.saveDC;
  if(!Object.hasOwn(ATTRIBUTES,attribute)||!Number.isFinite(dc))return null;
  return {attribute,dc,label:`Salvaguarda de ${ATTRIBUTES[attribute]} · CD ${dc}`};
}
export function activityCardHTML(card,operation=null,damage=[],area=null,damageEdits=[]){
  const activity=operation?.activity??card.activity,resolution=operation?.resolution??card.resolution,attack=operation?.attack;
  const used=Boolean(operation),hasDamage=Boolean(activity.damageFormula?.trim())&&!operation?.prepared,rolled=damage.length>0;
  if(card.blindControl)damage=[];
  const visibleAttack=card.blindControl?null:attack;
  const atkBreakdown=card.blindControl?null:(operation?.attackBreakdown??card.attackBreakdown??null);
  const dmgBreakdown=card.blindControl?null:(operation?.damageBreakdown??card.damageBreakdown??null);
  const actionableNotes=[...actionableAttackNotes(atkBreakdown)];
  if(visibleAttack?.critical&&visibleAttack.swordsmanImpetus){
    actionableNotes.push('Lâmina Forte · Ímpeto: você pode fazer +1 ataque comum corpo a corpo neste turno.');
  }
  const actionableHTML=actionableNotes.length?`<ul class="op-chat-actionable op-nautical-actionable">${actionableNotes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:'';

  const cat=inferRollCategory({itemType:card.type,resolutionKind:resolution.kind,flags:{operation}});
  const cardMeta=card.meta??operation?.meta??null;
  const actorId=cardMeta?.actorId||card.actorId||'';
  const actorName=cardMeta?.actorName||card.actorName||operation?.actorName||card.name||'Aventureiro';
  const portrait=cardMeta?.actorImg||card.actorImg||operation?.actorImg||card.img||'icons/svg/mystery-man.svg';
  const rollerHTML=rollerBadgeHTML({actorName,rollerId:cardMeta?.userId||card.rollerId||'',rollerName:cardMeta?.userName||card.rollerName||'',rollerColor:cardMeta?.userColor||card.rollerColor||''});
  const subtitle=cleanActionSubtitle(cat,'',card.name);
  const save=cardSave(resolution,card);
  const saveFact=save?.label??ACTIVATIONS[activity.activation];
  const saveButton=save&&used&&!operation.prepared&&!area&&!card.readOnly&&!card.blindControl
    ?`<button type="button" class="op-nautical-action-btn" data-op-chat="save" title="Rolar pelo token selecionado ou pelo personagem vinculado"><span>${esc(save.label)}</span></button>`:'';
  const factsLine=`${saveFact} · ${activity.range||'Alcance não informado'} · ${card.cost??0} PP${used?' gastos':''}`;

  const isHealing=resolution.kind==='healing';
  const healingTarget=isHealing?healingPoolKey(resolution,damage):'vitality';
  const healingShort=HEALING_TYPES[healingTarget];
  const useButton=!used&&!card.readOnly?`<button type="button" class="op-nautical-action-btn" data-op-chat="use"><i class="${isHealing&&hasDamage?'fa-solid fa-heart-pulse':'fa-solid fa-dice-d20'}" aria-hidden="true"></i><span>${resolution.kind==='attack'?'Rolar acerto':(isHealing&&hasDamage?`Rolar cura (${healingShort})`:'Usar')}</span><i class="${isHealing&&hasDamage?'fa-solid fa-dice-d6':'fa-solid fa-dice-d20'}" aria-hidden="true"></i></button>`:'';
  const damageButton=hasDamage&&!rolled&&!card.readOnly&&!(isHealing&&!used)?`<button type="button" class="op-nautical-action-btn" data-op-chat="damage" ${!used||area?.processing||area?.action?'disabled':''}><i class="fa-solid fa-dice-d6" aria-hidden="true"></i><span>${isHealing?`Rolar cura (${healingShort})`:(visibleAttack?.critical?'Dano crítico':'Rolar dano')}</span><i class="fa-solid fa-dice-d6" aria-hidden="true"></i></button>`:'';

  const damageTypes=[...new Set(damage.map(part=>DAMAGE_TYPES[part.type]??part.type).filter(Boolean))];
  const damageTypeSummary=isHealing?healingPoolLabel(resolution,damage,{full:true}):(damageTypes.length===1?damageTypes[0]:damageTypes.length?`Misto · ${damageTypes.join(' · ')}`:'');
  const isCrit=Boolean(visibleAttack?.critical);
  const isFumble=Boolean(!isCrit&&visibleAttack?.natural===1);
  const cardStateCls=isCrit?'is-critical':isFumble?'is-fumble':'';

  let stageHTML='';
  if(card.blindControl){
    stageHTML=`<div class="op-nautical-blind-box"><i class="fa-solid fa-eye-slash" aria-hidden="true"></i><span>Rolagem oculta enviada ao Narrador.</span></div>`;
  }else{
    let attackStageHTML='';
    if(visibleAttack&&resolution.kind==='attack'){
      if(visibleAttack.automatic){
        attackStageHTML=`<div class="op-nautical-stage"><section aria-label="Acerto"><div class="op-nautical-results-wrap"><span class="op-chat-automatic">Automático</span>${isCrit?'<div class="op-nautical-state-banner is-critical" role="status"><span class="op-chat-crit-pill"><i class="fa-solid fa-swords" aria-hidden="true"></i> CRÍTICO!</span></div>':''}${actionableHTML}</div></section></div>`;
      }else{
        const atkSummary=extractRollSummary(card.attackRoll?[card.attackRoll]:[],{
          totalOverride:visibleAttack.total,
          naturalOverride:visibleAttack.natural,
          critical:isCrit,
          fumble:isFumble,
          noCritical:!isCrit&&visibleAttack.naturalCritical===false
        });
        const atkBonus=atkSummary.additive
          ?`<div class="op-nautical-bonus-plaque"><span class="op-chat-bonus" title="Bônus fixos">${esc(signedBonusText(atkSummary.bonus))}</span></div>`
          :`<div class="op-nautical-bonus-plaque"><small class="op-chat-formula">${esc(atkSummary.formula)}</small></div>`;
        const advRolls=atkSummary.droppedValues.length
          ?`<div class="op-nautical-die-rolls">${atkSummary.keptValues.map(v=>`<b>${esc(v)}</b>`).join(' ')} ${atkSummary.droppedValues.map(v=>`<s>${esc(v)}</s>`).join(' ')}</div>`
          :'';
        const critOrFumbleBanner=isCrit
          ?`<div class="op-nautical-state-banner is-critical" role="status"><span class="op-chat-crit-pill"><i class="fa-solid fa-swords" aria-hidden="true"></i> CRÍTICO!</span></div>`
          :isFumble
            ?`<div class="op-nautical-state-banner is-fumble" role="status"><span class="op-chat-fumble-pill"><i class="fa-solid fa-skull" aria-hidden="true"></i> FALHA CRÍTICA!</span></div>`
            :'';
        const weaponExpertise=operation?.weaponExpertise??card.weaponExpertise??null;
        const showWeaponExpertise=Boolean(!card.blindControl&&resolution.kind==='attack'&&!resolution.blacklegSpectre&&visibleAttack&&!visibleAttack.automatic&&Number(visibleAttack.natural)===20&&visibleAttack.naturalCritical!==false&&weaponExpertise?.description);
        const expertiseBannerHTML=showWeaponExpertise
          ?`<div class="op-nautical-expertise" data-op-weapon-expertise="${esc(weaponExpertise.id)}"><div class="op-nautical-expertise-head"><i class="fa-solid fa-star" aria-hidden="true"></i><span>Expertise · ${esc(weaponExpertise.name||'Crítico Natural')}</span>${weaponExpertise.proficient===false?'<small class="op-nautical-expertise-warn">Requer proficiência</small>':''}</div><p class="op-nautical-expertise-desc">${esc(weaponExpertise.description)}</p></div>`:'';
        const hitLine=!card.targetResults?.length&&visibleAttack.hit!==null&&visibleAttack.hit!==undefined
          ?`<p class="op-chat-status">${visibleAttack.hit?'Acertou o alvo':'Errou o alvo'}</p>`:'';
        attackStageHTML=`<div class="op-nautical-stage"><section aria-label="Acerto">
          <div class="op-nautical-results-wrap">
            <div class="op-nautical-grid">
              <div class="op-nautical-col-total">${medallionSVG(atkSummary.total,{isCritical:isCrit,isFumble})}</div>
              <div class="op-nautical-divider" aria-hidden="true"></div>
              <div class="op-nautical-col-die">${crimsonDieSVG(atkSummary.dieValue,{faces:20,isCritical:isCrit,isFumble})}${advRolls}${atkBonus}</div>
            </div>
            ${critOrFumbleBanner}${expertiseBannerHTML}${hitLine}${actionableHTML}
          </div>
        </section></div>`;
      }
    }else if(actionableHTML){
      attackStageHTML=`<section class="op-nautical-stage"><p class="op-chat-status">${esc(factsLine)}</p>${actionableHTML}</section>`;
    }else if(!damage.length){
      attackStageHTML=`<section class="op-nautical-stage"><p class="op-chat-status">${esc(factsLine)}</p></section>`;
    }
    const damageStageHTML=damage.length?buildDamageNauticalSection(damage,resolution.kind,damageTypeSummary):'';
    stageHTML=attackStageHTML+damageStageHTML;
  }

  const hitsHTML=visibleAttack?`<div class="op-chat-hits" data-op-hits>${targetResultsHTML(card.targetResults??[])}</div>`:'';
  const areaHTML=!card.blindControl?areaResultsHTML(area,operation):'';
  const conditionOnly=used&&!hasDamage&&!operation.prepared&&!card.blindControl&&!card.readOnly&&
    !resolution.hanaShuriken&&(area?area.saves&&(resolution.techniqueTarget||resolution.status||resolution.statusOnSuccess||resolution.secondaryStatus||resolution.targetConditions?.length)
      :resolution.techniqueTarget||resolution.targetConditions?.length);
  const applyBarHTML=damage.length&&operation?.requestId&&isHealing&&!card.blindControl
    ?`<div class="op-chat-apply op-chat-apply-healing"><div class="op-chat-fractions" role="group" aria-label="Parcela da cura"><button type="button" data-op-scale="1" aria-pressed="true" title="Cura integral">1×</button><button type="button" data-op-scale="0.5" aria-pressed="false" title="Metade da cura">½</button><button type="button" data-op-scale="0.25" aria-pressed="false" title="Um quarto da cura">¼</button></div><div class="op-chat-fractions op-chat-heal-targets" role="group" aria-label="Destino da cura"><button type="button" data-op-heal-target="vitality" aria-pressed="${healingTarget==='vitality'}" title="Curar Pontos de Vida">PV</button><button type="button" data-op-heal-target="temporary" aria-pressed="${healingTarget==='temporary'}" title="Conceder PV Temporários">PVT</button></div><span class="op-chat-apply-total">Total <b data-op-damage-total>${activityHealingAmount(damage)}</b></span><button type="button" data-op-chat="apply" disabled>Aplicar</button></div><p class="op-chat-targets" data-op-targets>Marque os alvos pela mira.</p><p class="op-chat-feedback" role="status" aria-live="polite"></p>`
    :damage.length&&operation?.requestId&&!isHealing&&resolution.cyborgMissiles!==3&&!resolution.hanaShuriken&&!card.blindControl
    ?`<div class="op-chat-apply"><div class="op-chat-fractions" role="group" aria-label="Parcela do dano"><button type="button" data-op-scale="1" aria-pressed="true" title="Dano integral">1×</button><button type="button" data-op-scale="0.5" aria-pressed="false" title="Metade do dano">½</button><button type="button" data-op-scale="0.25" aria-pressed="false" title="Um quarto do dano">¼</button></div><span class="op-chat-apply-total" title="O dano base recebe os resultados de salvaguarda individualmente.">${area?'Base':'Total'} <b data-op-damage-total>${activityDamageComponents(operation,damage).reduce((sum,part)=>sum+part.amount,0)}</b></span><button type="button" data-op-chat="apply" disabled>Aplicar</button></div><p class="op-chat-targets" data-op-targets>Marque os alvos pela mira.</p><p class="op-chat-feedback" role="status" aria-live="polite"></p>`
    :conditionOnly?'<div class="op-chat-apply"><button type="button" data-op-chat="apply" disabled>Aplicar efeitos</button></div><p class="op-chat-targets" data-op-targets>Marque os alvos pela mira.</p><p class="op-chat-feedback" role="status" aria-live="polite"></p>':'';

  const statusLines=[];
  if(card.blindControl)statusLines.push('Resultados enviados em segredo ao Narrador.');
  else if(operation?.prepared)statusLines.push('Técnica preparada. Libere-a em Usar com opções.');
  if(resolution.masteryGalactic)statusLines.push('Alcance Galático: o dano afeta o cone. Escolha os alvos dos demais efeitos na quantidade original e resolva suas salvaguardas separadamente.');
  if(resolution.cyborgProtoHalf)statusLines.push('Proto-Body: aplicar metade dos valores de dano rolados.');
  if(resolution.basicMiraRicochet)statusLines.push('Mira Treinada (Crítico): pode atingir outra criatura na mesma linha reta (dentro do alcance e até 9 m após o alvo) causando metade do dano.');
  const statusHTML=statusLines.map(line=>`<p class="op-chat-status">${esc(line)}</p>`).join('');

  const isAdvSelected=Boolean(card.options?.advantage&&!card.options?.disadvantage);
  const isDisSelected=Boolean(card.options?.disadvantage&&!card.options?.advantage);
  const modeSelectHTML=!used&&!card.readOnly&&resolution.kind==='attack'&&!resolution.autoHit
    ?`<div class="op-nautical-mode-row"><label class="op-nautical-mode-label"><span class="op-nautical-mode-caption">Modo</span><select data-op-chat-mode aria-label="Modo de rolagem"><option value="normal"${!isAdvSelected&&!isDisSelected?' selected':''}>Normal</option><option value="advantage"${isAdvSelected?' selected':''}>Vantagem</option><option value="disadvantage"${isDisSelected?' selected':''}>Desvantagem</option></select></label></div>`
    :'';
  const optionsTitle=rolled
    ?(isHealing?'Opções da cura (rerolar / adicionar dados) ou nova jogada':'Opções do dano (rerolar / adicionar dados) ou nova jogada')
    :(used?'Nova jogada com opções':'Usar com opções');
  const toolsHTML=`<div class="op-chat-tools">${used&&!operation.prepared?'<button type="button" data-op-chat="resolve" title="Resolver alvos" aria-label="Resolver alvos"><i class="fa-solid fa-crosshairs" aria-hidden="true"></i>Alvos</button>':''}<button type="button" data-op-chat="options" title="${optionsTitle}" aria-label="${optionsTitle}">Opções</button><button type="button" data-op-chat="item" title="Abrir item" aria-label="Abrir item">Item</button></div>`;

  const damageRows=card.blindControl?[]:damageSourceRows(damage,dmgBreakdown,operation);
  const metaHTML=`<p class="op-chat-facts">${esc(CATEGORIES[card.type]??card.type)} · ${esc(factsLine)}</p>${activity.requirements?`<p>${esc(activity.requirements)}</p>`:''}${activity.duration?`<p>Duração: ${esc(activity.duration)}</p>`:''}`;
  const sourcesDrawer=card.blindControl?'':sourcesDrawerHTML({
    atkBreakdown,
    dmgBreakdown,
    damageRows,
    attackRoll:card.attackRoll,
    attackSummary:visibleAttack?{critical:isCrit,natural:visibleAttack.natural}:null,
    damage,
    damageEdits,
    isSave:resolution.kind==='save',
    isHealing:resolution.kind==='healing',
    metaHTML
  });

  const cleanDesc=String(card.descriptionHTML??'').trim();
  const descDrawer=!card.blindControl&&cleanDesc
    ?`<details class="op-chat-drawer op-chat-desc-drawer" data-op-description-drawer><summary><i class="fa-solid fa-scroll" aria-hidden="true"></i><span>Descrição</span></summary><div class="op-chat-drawer-body op-nautical-description">${cleanDesc}</div></details>`
    :'';

  const footerHTML=modeSelectHTML||useButton||damageButton||saveButton
    ?`<footer class="op-nautical-footer">${modeSelectHTML}${useButton}${saveButton}${damageButton}</footer>`
    :'';

  return `<article class="op-activity-chat op-nautical-card ${cardStateCls}"${actorId?` data-op-actor-id="${esc(actorId)}"`:''} aria-label="${esc(card.name)}">
    ${rivetsHTML()}
    <header class="op-nautical-header">
      <div class="op-nautical-portrait-frame"><img src="${esc(portrait)}" alt="${esc(actorName)}" loading="lazy"></div>
      <div class="op-nautical-title-stack">
        <h3 class="op-nautical-actor-name">${esc(actorName)}</h3>
        ${rollerHTML}
        <div class="op-nautical-ribbon"><i class="${esc(cat.icon)}" aria-hidden="true"></i><span>${esc(subtitle)}</span></div>
      </div>
    </header>
    <div class="op-chat-body op-nautical-body">
      ${stageHTML}
      ${hitsHTML}
      ${areaHTML}
      ${applyBarHTML}
      ${statusHTML}
      ${toolsHTML}
      ${sourcesDrawer}
      ${descDrawer}
      ${footerHTML}
    </div>
  </article>`;
}

export function standaloneDamageCardHTML(name,components,{critical=false,breakdown=null,operation=null,img='',actorId='',actorName='',actorImg='',rollerId='',rollerName='',rollerColor='',meta=null,descriptionHTML='',damageEdits=[],readOnly=false}={}){
  const isHealing=operation?.resolution?.kind==='healing';
  const healingTarget=isHealing?healingPoolKey(operation?.resolution,components):'vitality';
  const healingShort=HEALING_TYPES[healingTarget];
  const damageTypes=[...new Set(components.map(part=>DAMAGE_TYPES[part.type]??part.type).filter(Boolean))];
  const typeLabel=isHealing?healingPoolLabel(operation?.resolution,components,{full:true}):(damageTypes.length===1?damageTypes[0]:damageTypes.length?`Misto · ${damageTypes.join(' · ')}`:'Dano');
  const rows=damageSourceRows(components,breakdown,operation);
  const drawer=sourcesDrawerHTML({
    atkBreakdown:null,
    dmgBreakdown:breakdown,
    damageRows:rows,
    damage:components,
    damageEdits,
    isSave:false,
    isHealing,
    summaryLabel:'Detalhes / Fontes'
  });
  const cleanDesc=String(descriptionHTML??'').trim();
  const descDrawer=cleanDesc
    ?`<details class="op-chat-drawer op-chat-desc-drawer" data-op-description-drawer><summary><i class="fa-solid fa-scroll" aria-hidden="true"></i><span>Descrição</span></summary><div class="op-chat-drawer-body op-nautical-description">${cleanDesc}</div></details>`
    :'';
  const cat=isHealing?'healing':'damage';
  const subtitle=`${isHealing?`CURA (${healingShort})`:`DANO${critical?' CRÍTICO':''}`}: ${name}`;
  const resolvedId=meta?.actorId||actorId||'';
  const displayActor=meta?.actorName||actorName||name||'Aventureiro';
  const portrait=meta?.actorImg||actorImg||img||'icons/svg/mystery-man.svg';
  const rollerHTML=rollerBadgeHTML({actorName:displayActor,rollerId:meta?.userId??rollerId,rollerName:meta?.userName??rollerName,rollerColor:meta?.userColor??rollerColor});

  const toolsHTML=!readOnly
    ?'<div class="op-chat-tools"><button type="button" data-op-chat="options" title="Rerolar ou adicionar dados ao dano" aria-label="Opções do dano">Opções</button></div>'
    :'';

  return `<article class="op-activity-chat op-nautical-card op-damage-only-chat"${resolvedId?` data-op-actor-id="${esc(resolvedId)}"`:''} aria-label="${esc(name)}">
    ${rivetsHTML()}
    <header class="op-nautical-header">
      <div class="op-nautical-portrait-frame"><img src="${esc(portrait)}" alt="${esc(displayActor)}" loading="lazy"></div>
      <div class="op-nautical-title-stack">
        <h3 class="op-nautical-actor-name">${esc(displayActor)}</h3>
        ${rollerHTML}
        <div class="op-nautical-ribbon"><i class="${esc(cat==='healing'?'fa-solid fa-heart-pulse':'fa-solid fa-burst')}" aria-hidden="true"></i><span>${esc(subtitle)}</span></div>
      </div>
    </header>
    <div class="op-chat-body op-nautical-body">
      ${buildDamageNauticalSection(components,operation?.resolution?.kind??'damage',typeLabel)}
      ${toolsHTML}
      ${drawer}
      ${descDrawer}
    </div>
  </article>`;
}

export async function createActivityCard(item,options={}){
  if(!item.actor?.isOwner)throw new Error('Abra um item de uma ficha sob seu controle.');
  const {sheetToken=null,sheetSession:_sheetSession,...cleanOptions}=options??{};
  const authorized=consumeSheetRollToken(sheetToken);
  const {activityFor}=await import('./services.mjs'),{activityCost}=await import('./mechanics.mjs');
  const selected=activityFor(item,cleanOptions.variantId,cleanOptions.swordsman);
  if(selected.activity.activation==='passive'&&!selected.activity.damageFormula?.trim()&&selected.resolution.kind!=='attack'){
    const {postItemDescription}=await import('./item-description.mjs');
    return postItemDescription(item);
  }
  if(!authorized){
    const {ensureArmamentFlameForItem}=await import('./activity-use-ui.mjs');
    if(!await ensureArmamentFlameForItem(item))return null;
    const {useActivity}=await import('./services.mjs');
    const result=await useActivity(item,{...cleanOptions,requestId:cleanOptions.requestId??foundry.utils.randomID(),suppressChat:true,sheetToken:null});
    if(result?.duplicate)throw new Error('Este uso já foi cobrado. Não repita a atividade.');
    const speaker=ChatMessage.getSpeaker({actor:item.actor});
    const label=`${result.operation?.name??item.name}${result.cost?.cost?` · ${result.cost.cost} PP`:''}`;
    if(result?.roll)return result.roll.toMessage({speaker,flavor:label},{rollMode:game.settings.get('core','rollMode')});
    if(result.operation?.resolution?.kind==='healing'&&result.operation.activity?.damageFormula?.trim()){
      const {rollDamage}=await import('./services.mjs');
      const rolled=await rollDamage(item,{operation:result.operation,variantId:cleanOptions.variantId??null,critical:false,createMessage:false});
      return rolled.roll.toMessage({speaker,flavor:`${label} · ${healingPoolLabel(result.operation.resolution,rolled.components)}`},{rollMode:game.settings.get('core','rollMode')});
    }
    const plain={speaker,content:`<p>${foundry.utils.escapeHTML(label)}</p>`};
    ChatMessage.applyMode?.(plain);
    return ChatMessage.create(plain);
  }

  let rokushikiExtra=0;
  let rokushikiNative=false;
  const {rokushikiItem,rokushikiLevel}=await import('./rokushiki-rules.mjs');
  if(rokushikiItem(item)&&rokushikiLevel(item.actor.system)>0){
    const {rokushikiPlan}=await import('./rokushiki-services.mjs');
    const preview=rokushikiPlan(item,selected.activity,selected.resolution,structuredClone(item.actor.system.resources??[]),cleanOptions.rokushiki,cleanOptions.targetActorUUID);
    selected.activity=preview.activity;
    selected.resolution=preview.resolution;
    rokushikiExtra=preview.extraCost;
    rokushikiNative=Boolean(preview.native);
  }

  let previewAdvantage=false;
  let swordExtra=0;
  let guerrillaExtra=0;
  if(!rokushikiNative){
    const {swordsmanLevel,swordTechnique,stolenSwordTechnique,swordsmanAddDice,swordsmanAura}=await import('./swordsman-rules.mjs');
    swordExtra=(cleanOptions.swordsman?.demonic?2:0)+Math.max(0,Number(cleanOptions.swordsman?.shieldDice)||0);
    const swLevel=swordsmanLevel(item.actor.system);
    if(swLevel>0&&swordTechnique(item,selected.activity)){
      if(cleanOptions.swordsman?.swift&&stolenSwordTechnique(item)&&selected.activity.activation==='powerful'){
        selected.activity={...selected.activity,activation:'bonus'};
      }
      if(cleanOptions.swordsman?.extraDice&&swLevel>=10&&item.type==='technique'&&selected.activity.damageFormula?.trim()&&!stolenSwordTechnique(item)){
        const bonusDice=Math.floor((item.actor.system.proficiency?.bonus??2)/2);
        selected.activity={...selected.activity,damageFormula:swordsmanAddDice(selected.activity.damageFormula,bonusDice)};
      }
      if(cleanOptions.swordsman?.demonic&&swLevel>=14&&['attack','save'].includes(selected.resolution.kind)){
        selected.resolution={...selected.resolution,swordsmanAdvantage:true,saveDisadvantage:true};
      }
      if(cleanOptions.swordsman?.lion&&swordsmanAura(item.actor,'leao')&&selected.resolution.kind!=='utility'){
        const lionMode=cleanOptions.swordsman.lionMode??'all';
        selected.resolution={
          ...selected.resolution,
          swordsmanPsychic:lionMode,
          ...(lionMode==='all'?{
            damageType:'psychic',
            swordsmanAdvantage:Boolean(cleanOptions.swordsman.demonic),
            saveDisadvantage:Boolean(cleanOptions.swordsman.demonic||(!selected.resolution.swordsmanDemonSave&&selected.resolution.saveDisadvantage))
          }:{})
        };
      }
      if(selected.resolution.kind==='attack'&&(cleanOptions.swordsman?.demonic||selected.resolution.swordsmanAdvantage)){
        previewAdvantage=true;
      }
    }

    const special=Array.isArray(cleanOptions.guerrilheiro?.special)?cleanOptions.guerrilheiro.special:[];
    if(item.type==='technique'&&special.length){
      if(special.includes('veloz')){
        guerrillaExtra=Math.floor((selected.activity.guerrilheiroGrade??item.system.grade)/2);
      }
      if(special.includes('escondida'))selected.activity=guerrilheiroHiddenRange(selected.activity);
      if(special.includes('insistente')){
        if(selected.resolution.kind==='attack')previewAdvantage=true;
        if(selected.resolution.kind==='save'&&guerrilheiroArea(selected.activity))selected.resolution={...selected.resolution,onSave:'half',guerrilheiroIgnoreEvasion:true};
      }
      if(special.includes('otimizada')){
        selected.resolution={...selected.resolution,maximizeDamage:true};
      }
    }
    if(cleanOptions.blackleg?.strike&&item.type==='technique'&&selected.activity.damageFormula?.trim()){
      selected.activity={...selected.activity,damageFormula:swordsmanAddDice(selected.activity.damageFormula,5)};
    }
  }

  if(item.actor?.system){
    const {attackRollBreakdown,damageRollBreakdown}=await import('./buff-attribution.mjs');
    selected.attackBreakdown=attackRollBreakdown(item.actor,item,selected.activity,selected.resolution);
    selected.damageBreakdown=damageRollBreakdown(item.actor,item,selected,{
      extraDice:!rokushikiNative&&cleanOptions.swordsman?.extraDice?Math.floor((item.actor.system.proficiency?.bonus??0)/2):0,
      strikeDice:cleanOptions.blackleg?.strike?5:0
    });
  }

  const blacklegExtra=(cleanOptions.blackleg?.strike?4:0)+(selected.resolution.blacklegParry?Math.max(0,Number(cleanOptions.blackleg?.parryPoints)||0):0);
  const extraCost=rokushikiExtra+swordExtra+guerrillaExtra+blacklegExtra;
  const baseCost=cleanOptions.cyborg?.freePower?0:activityCost(item,selected.activity,item.actor.system,[...item.actor.items]).cost;
  const descriptionHTML=await safeEnrichedDescription(item);
  const meta=buildChatRollMeta({actor:item.actor});
  const cardOptions={
    ...cleanOptions,
    ...(previewAdvantage?{advantage:true}:{}),
    requestId:cleanOptions.requestId??foundry.utils.randomID()
  };
  const card={
    name:selected.name,
    img:item.img,
    actorId:meta.actorId,
    actorName:item.actor.name,
    actorImg:item.actor.img,
    meta,
    type:item.type,
    descriptionHTML,
    activity:structuredClone(selected.activity),
    resolution:structuredClone(selected.resolution),
    attackBreakdown:structuredClone(selected.attackBreakdown??null),
    damageBreakdown:structuredClone(selected.damageBreakdown??null),
    cost:baseCost+extraCost,
    saveDC:selected.resolution.saveDC??8+(item.actor.system.proficiency?.bonus??0)+(item.actor.system.attributes?.[selected.activity.attribute]?.modifier??0),
    options:cardOptions
  };
  const data={speaker:ChatMessage.getSpeaker({actor:item.actor}),content:activityCardHTML(card),flags:{'oprpg-native':{actorUUID:item.actor.uuid,itemUUID:item.uuid,activityId:cleanOptions.variantId??'primary',meta,card}}};
  ChatMessage.applyMode(data);
  if(data.blind){card.blindControl=true;card.rollVisibility={whisper:[...data.whisper],blind:true};data.whisper=[game.user.id];data.blind=false;data.content=activityCardHTML(card);}
  return createAuthorizedChatMessage(data,{actor:item.actor});
}

async function updateActivityMessage(message,data){
  if(!isAuthenticatedChatMessage(message))throw new Error('Cartão não autenticado.');
  const flags={...message.flags['oprpg-native'],...data.flags?.['oprpg-native']};
  const edits=flags.damageEdits??[];
  if(flags.card.blindControl){
    const card={...flags.card,blindControl:false,readOnly:true},hidden={...data,content:activityCardHTML(card,flags.operation,flags.damage??[],flags.area,edits),flags:{'oprpg-native':{...flags,card}},...flags.card.rollVisibility};
    let result=game.messages.get(flags.card.blindResultId);
    if(result)await updateAuthorizedChatMessage(result,hidden);
    else result=await createAuthorizedChatMessage({...hidden,speaker:message.speaker});
    flags.card={...flags.card,blindResultId:result.id};
    data={...data,rolls:[],content:activityCardHTML(flags.card,flags.operation,flags.damage??[],flags.area,edits)};
  }
  return updateAuthorizedChatMessage(message,{...data,flags:{'oprpg-native':flags}});
}

export async function recordActivityDamage(message,components){
  const flags=message.flags['oprpg-native'],source=flags.card.blindResultId?game.messages.get(flags.card.blindResultId):message;
  const rawAttack=flags.operation.attack&&!flags.operation.attack.automatic?(flags.card.attackRoll??source?.rolls?.[0]?.toJSON?.()??source?.rolls?.[0]??null):null;
  const edits=flags.damageEdits??[];
  return updateActivityMessage(message,{content:activityCardHTML(flags.card,flags.operation,components,flags.area,edits),flags:{'oprpg-native':{damage:components,damageEdits:edits}},rolls:[...(rawAttack?[rawAttack]:[]),...components.map(part=>part.json).filter(Boolean)]});
}

export async function deliverActivityCard(item,{operation,cost,roll,damage=[],message=null,sheetToken=null}={}){
  const authorized=(message&&isAuthenticatedChatMessage(message))||consumeSheetRollToken(sheetToken);
  if(!authorized){
    const speaker=ChatMessage.getSpeaker({actor:item.actor});
    const label=`${operation?.name??item.name}${cost?.cost?` · ${cost.cost} PP`:''}`;
    if(roll){
      if(!roll._evaluated&&typeof roll.evaluate==='function')await roll.evaluate();
      return roll.toMessage({speaker,flavor:label},{rollMode:game.settings?.get?.('core','rollMode')??'publicroll'});
    }
    if(damage.length&&damage[0]?.json){
      const healRoll=toRollInstance(damage[0].json);
      if(healRoll?.toMessage)return healRoll.toMessage({speaker,flavor:`${label} · ${healingPoolLabel(operation?.resolution,damage)}`},{rollMode:game.settings?.get?.('core','rollMode')??'publicroll'});
    }
    const fallback={speaker,content:`<p>${foundry.utils.escapeHTML(label)}</p>`};
    ChatMessage.applyMode?.(fallback);
    return ChatMessage.create(fallback);
  }
  applyBasicDifficulty(item,operation);
  const existingCard=message?.flags?.['oprpg-native']?.card??{};
  const descriptionHTML=existingCard.descriptionHTML??await safeEnrichedDescription(item);
  const meta=buildChatRollMeta({actor:item.actor,existing:message?.flags?.['oprpg-native']?.meta??existingCard.meta});
  const card={
    ...existingCard,
    name:operation.name??item.name,
    img:item.img,
    actorId:meta.actorId,
    actorName:existingCard.actorName??item.actor.name,
    actorImg:existingCard.actorImg??item.actor.img,
    meta,
    type:item.type,
    descriptionHTML,
    activity:operation.activity,
    resolution:operation.resolution,
    attackBreakdown:operation.attackBreakdown??null,
    damageBreakdown:operation.damageBreakdown??null,
    cost:cost.cost,
    attackFormula:roll?.formula,
    attackRoll:roll?.toJSON()
  };
  if(operation.attack){let targets=markedActivityTargets();if(!targets.length&&operation.targetActorUUID){const target=await fromUuid(operation.targetActorUUID);if(target)targets=[{actor:target,name:target.name}];}card.targetResults=attackTargetResults(operation,targets);}
  const flags={'oprpg-native':{requestId:operation.requestId,actorUUID:item.actor.uuid,itemUUID:item.uuid,activityId:operation.activityId,attack:operation.attack,meta,operation:structuredClone(operation),card,...(damage.length?{damage}:{})}};
  const data={content:activityCardHTML(card,operation,damage),flavor:'',rolls:[...(roll?[roll.toJSON()]:[]),...damage.map(part=>part.json).filter(Boolean)],flags};
  if(message)return updateActivityMessage(message,data);
  const creation={...data,speaker:ChatMessage.getSpeaker({actor:item.actor})};ChatMessage.applyMode(creation);return createAuthorizedChatMessage(creation);
}

export async function refreshActivityDamage(actor,requestId,roll){
  const messages=game.messages.filter(message=>message.flags?.['oprpg-native']?.actorUUID===actor.uuid&&message.flags?.['oprpg-native']?.operation?.requestId===requestId&&message.flags?.['oprpg-native']?.damage?.length&&!message.flags?.['oprpg-native']?.card?.readOnly);
  for(const message of messages){
    const flags=message.flags['oprpg-native'],parts=structuredClone(flags.damage),edits=flags.damageEdits??[];
    parts[0]={...parts[0],formula:roll.formula,total:roll.total,json:roll.toJSON()};
    const source=flags.card.blindResultId?game.messages.get(flags.card.blindResultId):message;
    const rawAttack=flags.operation.attack&&source?.rolls?.[0]?(source.rolls[0]?.toJSON?.()??source.rolls[0]):null;
    await updateActivityMessage(message,{content:activityCardHTML(flags.card,flags.operation,parts,flags.area,edits),flags:{'oprpg-native':{damage:parts,damageEdits:edits}},rolls:[...(rawAttack?[rawAttack]:[]),...parts.map(part=>part.json).filter(Boolean)]});
  }
  return messages.length>0;
}

async function resolveDamageActor(message,flags){
  let actor=null;
  if(flags?.actorUUID&&typeof globalThis.fromUuid==='function'){
    try{actor=await fromUuid(flags.actorUUID);}catch{}
  }
  return actor??message?.speakerActor??(message?.speaker?.actor?globalThis.game?.actors?.get?.(message.speaker.actor):null)??null;
}

async function persistUpdatedDamage(message,parts,damageEdits){
  if(!isAuthenticatedChatMessage(message))throw new Error('Cartão não autenticado.');
  const flags=message.flags['oprpg-native']??{};
  if(flags.card){
    const source=flags.card.blindResultId?globalThis.game?.messages?.get?.(flags.card.blindResultId):message;
    const rawAttack=flags.operation?.attack&&!flags.operation.attack.automatic
      ?(flags.card.attackRoll??source?.rolls?.[0]?.toJSON?.()??source?.rolls?.[0]??null)
      :null;
    const updated=await updateActivityMessage(message,{
      content:activityCardHTML(flags.card,flags.operation,parts,flags.area,damageEdits),
      flags:{'oprpg-native':{damage:parts,damageEdits}},
      rolls:[...(rawAttack?[rawAttack]:[]),...parts.map(part=>part.json).filter(Boolean)]
    });
    if(flags.area&&globalThis.game?.user?.isGM)await syncAreaReceiptDamage(message,parts);
    return updated;
  }
  if(flags.standaloneDamage){
    const actor=await resolveDamageActor(message,flags);
    const resolvedMeta=resolveMessageRollMeta(message,actor);
    let descriptionHTML=flags.standaloneDamage.descriptionHTML??'';
    if(!descriptionHTML&&flags.itemUUID&&typeof globalThis.fromUuid==='function'){
      try{const item=await fromUuid(flags.itemUUID);if(item)descriptionHTML=await safeEnrichedDescription(item);}catch{}
    }
    const content=standaloneDamageCardHTML(flags.standaloneDamage.name,parts,{
      ...flags.standaloneDamage,
      actorId:resolvedMeta.actorId||actor?.id||'',
      actorName:resolvedMeta.actorName||actor?.name||'',
      actorImg:resolvedMeta.actorImg||actor?.img||'',
      meta:resolvedMeta,
      descriptionHTML,
      damageEdits
    });
    return updateAuthorizedChatMessage(message,{
      content,
      flags:{'oprpg-native':{...flags,damage:parts,damageEdits}},
      rolls:parts.map(part=>part.json).filter(Boolean)
    });
  }
  throw new Error('Cartão sem suporte para ajuste de dano.');
}

async function assertDamageEditable(message){
  if(!message?.isContentVisible)throw new Error('Cartão indisponível.');
  if(!isAuthenticatedChatMessage(message))throw new Error('Cartão não autenticado.');
  const flags=message.flags?.['oprpg-native'];
  if(flags?.card?.readOnly||flags?.card?.blindControl||flags?.standaloneDamage?.readOnly){
    throw new Error('Este cartão não permite edição de dados.');
  }
  const actor=await resolveDamageActor(message,flags);
  const user=globalThis.game?.user;
  const canEdit=Boolean((actor?.isOwner||user?.isGM)&&(message.isOwner||user?.isGM));
  if(!canEdit)throw new Error('Sem permissão para alterar os dados deste cartão.');
  return flags;
}

export async function rerollActivityDamageDice(message,dieKeys=[]){
  const flags=await assertDamageEditable(message);
  if(!Array.isArray(flags?.damage)||!flags.damage.length)throw new Error('Role o dano antes de rerolar dados.');
  const keys=[...new Set((Array.isArray(dieKeys)?dieKeys:[dieKeys]).map(k=>String(k??'').trim()).filter(Boolean))];
  if(!keys.length)throw new Error('Selecione ao menos um dado para rerolar.');
  if(busy.has(message.id))return null;
  busy.add(message.id);
  try{
    const parts=structuredClone(flags.damage);
    const edits=structuredClone(flags.damageEdits??[]);
    const targets=[];
    for(const key of keys){
      const match=/^(\d+):(\d+):(\d+)$/.exec(key);
      if(!match)continue;
      const partIndex=Number(match[1]),termIndex=Number(match[2]),resultIndex=Number(match[3]);
      const part=parts[partIndex];
      if(!part)continue;
      const wasString=typeof part.json==='string';
      const rollData=normalizeRollData(part.json);
      const terms=Array.isArray(rollData?.terms)?rollData.terms:(Array.isArray(rollData?.dice)?rollData.dice:null);
      const term=terms?.[termIndex];
      if(!term||!Number.isFinite(Number(term.faces))||!Array.isArray(term.results))continue;
      const res=term.results[resultIndex];
      if(!res||res.active===false||res.discarded)continue;
      let sign=1;
      for(let i=0;i<=termIndex;i++){
        if(isTermOperator(terms[i]))sign=terms[i].operator==='-'?-1:1;
      }
      targets.push({key,partIndex,termIndex,resultIndex,part,wasString,rollData,terms,term,res,sign});
    }
    if(!targets.length)throw new Error('Nenhum dado válido encontrado para rerolar.');
    const rollCache=new Map();
    const changes=[];
    for(const t of targets){
      const faces=Number(t.term.faces)||6;
      const origRoll=rollCache.has(t.partIndex)?rollCache.get(t.partIndex):t.rollData;
      rollCache.set(t.partIndex,origRoll);
      const nextRoll=await new Roll(`1d${faces}`).evaluate();
      const prev=Number(t.res.result)||0;
      const next=Number(nextRoll.total)||0;
      const metaKey=`${t.termIndex}:${t.resultIndex}`;
      const existingPrev=Array.isArray(t.part.opDiceMeta?.[metaKey]?.rerolledFrom)
        ?t.part.opDiceMeta[metaKey].rerolledFrom
        :(Array.isArray(t.res.previousResults)?t.res.previousResults:[]);
      const nextPrevList=[...existingPrev,prev];
      t.res.result=next;
      t.res.rerolled=true;
      t.res.previousResults=nextPrevList;
      if(Array.isArray(origRoll.dice)&&origRoll.terms!==origRoll.dice){
        const dieRes=origRoll.dice.find(d=>Number(d.faces)===faces&&Array.isArray(d.results)&&d.results[t.resultIndex])?.results?.[t.resultIndex];
        if(dieRes){dieRes.result=next;dieRes.rerolled=true;dieRes.previousResults=nextPrevList;}
      }
      t.part.opDiceMeta={...(t.part.opDiceMeta??{}),[metaKey]:{rerolledFrom:nextPrevList}};
      const delta=t.sign*(next-prev);
      origRoll.total=(Number(origRoll.total)||0)+delta;
      t.part.total=Math.max(0,(Number(t.part.total)||0)+delta);
      t.part.json=t.wasString?JSON.stringify(origRoll):origRoll;
      changes.push({key:t.key,faces,from:prev,to:next,type:t.part.type});
    }
    edits.push(`Rerolou ${changes.length} dado(s): ${changes.map(c=>`d${c.faces} (${c.from}→${c.to})`).join(', ')}`);
    await persistUpdatedDamage(message,parts,edits);
    return {components:parts,changes,damageEdits:edits};
  }finally{busy.delete(message.id);}
}

export async function addActivityDamageDice(message,{count=1,faces=6,flatBonus=null,type=null,label=''}={}){
  const flags=await assertDamageEditable(message);
  if(!Array.isArray(flags?.damage)||!flags.damage.length)throw new Error('Role o dano antes de adicionar dados.');
  if(busy.has(message.id))return null;
  busy.add(message.id);
  try{
    const parts=structuredClone(flags.damage);
    const edits=structuredClone(flags.damageEdits??[]);
    const isHealing=flags.operation?.resolution?.kind==='healing';
    const resolvedType=type&&Object.hasOwn(DAMAGE_TYPES,type)
      ?type
      :(parts[0]?.type&&Object.hasOwn(DAMAGE_TYPES,parts[0].type)?parts[0].type:'slashing');
    const typeLabel=isHealing?healingPoolLabel(flags.operation?.resolution,parts):(DAMAGE_TYPES[resolvedType]??resolvedType);
    let addedComponent;
    if(faces==='flat'||(flatBonus!==null&&flatBonus!==undefined)){
      const amount=Math.trunc(Number(flatBonus!==null&&flatBonus!==undefined?flatBonus:count));
      if(!Number.isInteger(amount)||amount===0||Math.abs(amount)>999){
        throw new Error('Informe um bônus fixo inteiro diferente de zero (entre −999 e 999).');
      }
      const roll=await new Roll(String(amount)).evaluate();
      const total=Number.isFinite(Number(roll.total))?Number(roll.total):amount;
      addedComponent={
        type:resolvedType,
        formula:signedBonusText(amount),
        total,
        label:label||'Bônus extra',
        json:typeof roll.toJSON==='function'?roll.toJSON():roll,
        addedExtra:true
      };
      edits.push(`Adicionou ${signedBonusText(amount)} (${typeLabel})`);
    }else{
      const diceCount=Math.trunc(Number(count));
      const dieFaces=Math.trunc(Number(faces));
      if(!Number.isInteger(diceCount)||diceCount<1||diceCount>20){
        throw new Error('Informe entre 1 e 20 dados para adicionar.');
      }
      if(!ALLOWED_EXTRA_FACES.includes(dieFaces)){
        throw new Error('Escolha um tipo de dado válido (d4, d6, d8, d10, d12, d20 ou d100).');
      }
      const roll=await new Roll(`${diceCount}d${dieFaces}`).evaluate();
      const rollJson=typeof roll.toJSON==='function'?roll.toJSON():roll;
      const rollInfo=extractDamageDice([{type:resolvedType,formula:roll.formula||`${diceCount}d${dieFaces}`,total:Number(roll.total)||0,json:rollJson}]);
      const rolledVals=rollInfo.dice.map(d=>d.value);
      const total=Number(roll.total)||rollInfo.diceSum||0;
      addedComponent={
        type:resolvedType,
        formula:roll.formula||`${diceCount}d${dieFaces}`,
        total,
        label:label||'Dados extras',
        json:rollJson,
        addedExtra:true
      };
      edits.push(`Adicionou ${diceCount}d${dieFaces} (${typeLabel}): [${rolledVals.join(', ')}] = +${total}`);
    }
    parts.push(addedComponent);
    await persistUpdatedDamage(message,parts,edits);
    return {components:parts,addedComponent,damageEdits:edits};
  }finally{busy.delete(message.id);}
}

export function buildDamageOptionsDialogHTML(damage=[],{kind='damage',healingType=null,hasNewUse=false}={}){
  const isHealing=kind==='healing';
  const parts=Array.isArray(damage)?damage:[];
  const info=extractDamageDice(parts);
  const damageTypes=[...new Set(parts.map(part=>DAMAGE_TYPES[part.type]??part.type).filter(Boolean))];
  const typeSummary=isHealing?healingPoolLabel({healingType},parts,{full:true}):(damageTypes.length===1?damageTypes[0]:damageTypes.length?`Misto · ${damageTypes.join(' · ')}`:'Dano');
  const hasMixedTypes=new Set(parts.map(p=>p?.type).filter(Boolean)).size>1;
  const bonusText=info.allAdditive&&(info.flatBonus!==0||!info.dice.length)
    ?` <span class="op-chat-bonus" title="Bônus fixos">${esc(signedBonusText(info.flatBonus))}</span>`
    :'';

  const diceButtons=info.dice.length
    ?info.dice.map(d=>{
      const classes=['op-damage-die','op-damage-die-btn',damageDieIconClass(d.faces)];
      if(d.isMax)classes.push('is-max');
      if(d.isMin)classes.push('is-min');
      if(d.rerolled)classes.push('is-rerolled');
      if(d.added)classes.push('is-added');
      const titleParts=[`${d.sign<0?'-':''}d${d.faces}: ${d.value}`];
      if(hasMixedTypes&&d.typeLabel)titleParts.push(d.typeLabel);
      if(d.rerolledFrom.length)titleParts.push(`Rerolado de ${d.rerolledFrom.join(' → ')}`);
      if(d.added)titleParts.push('Adicionado');
      return `<button type="button" class="${classes.join(' ')}" data-op-die-key="${esc(d.key)}" aria-pressed="false" title="${esc(titleParts.join(' · '))}">${d.sign<0?'−':''}${esc(d.value)}</button>`;
    }).join('')
    :`<span class="op-damage-flat-note">${esc(info.formulaSummary||String(info.total))}</span>`;

  const faceOptions=STANDARD_DAMAGE_FACES.map(f=>`<option value="${f}"${f===info.primaryFaces?' selected':''}>d${f}</option>`).join('')+'<option value="flat">Fixo</option>';
  const typeSelectHTML=isHealing
    ?''
    :`<select data-op-add-type aria-label="Tipo de dano">${Object.entries(DAMAGE_TYPES).map(([k,lbl])=>`<option value="${esc(k)}"${k===info.primaryType?' selected':''}>${esc(lbl)}</option>`).join('')}</select>`;

  return `<div class="op-dmg-opt-summary">
      <span>Total atual: <strong>${esc(info.total)}</strong>${bonusText}</span>
      ${typeSummary?`<span class="op-nautical-damage-type">${esc(typeSummary)}</span>`:''}
    </div>
    <fieldset class="op-dmg-opt-section">
      <legend>Rerolar dados</legend>
      <p class="op-hint">Clique nos dados que deseja rerolar.</p>
      <div class="op-dmg-opt-dice">${diceButtons}</div>
      <button type="button" class="op-dmg-opt-btn is-primary" data-op-opt-action="reroll" disabled><i class="fa-solid fa-rotate-right" aria-hidden="true"></i><span>Rerolar selecionados</span> <b data-op-reroll-count></b></button>
    </fieldset>
    <fieldset class="op-dmg-opt-section">
      <legend>Adicionar dados ou bônus</legend>
      <div class="op-dmg-opt-add-row">
        <input type="number" data-op-add-count min="1" max="20" step="1" value="1" aria-label="Quantidade">
        <select data-op-add-faces aria-label="Dado">${faceOptions}</select>
        ${typeSelectHTML}
        <button type="button" class="op-dmg-opt-btn" data-op-opt-action="confirm-add"><i class="fa-solid fa-plus" aria-hidden="true"></i><span>Adicionar</span></button>
      </div>
    </fieldset>
    ${hasNewUse?'<div class="op-dmg-opt-extra"><button type="button" class="op-dmg-opt-btn is-secondary" data-op-opt-action="new-use"><i class="fa-solid fa-sliders" aria-hidden="true"></i><span>Nova jogada com opções</span></button></div>':''}`;
}

export async function openDamageOptionsDialog(message,item=null){
  const initialFlags=await assertDamageEditable(message);
  if(!Array.isArray(initialFlags?.damage)||!initialFlags.damage.length)throw new Error('Role o dano antes de configurar dados.');
  const kind=initialFlags.operation?.resolution?.kind??'damage';
  const healingType=initialFlags.operation?.resolution?.healingType??null;
  const itemName=initialFlags.card?.name??initialFlags.standaloneDamage?.name??item?.name??(kind==='healing'?'Cura':'Dano');
  const hasNewUse=Boolean(item&&initialFlags.card);
  const renderRoot=rootEl=>{
    const currentFlags=globalThis.game?.messages?.get?.(message.id)?.flags?.['oprpg-native']??message.flags?.['oprpg-native']??initialFlags;
    rootEl.innerHTML=buildDamageOptionsDialogHTML(currentFlags.damage??[],{kind,healingType,hasNewUse});
  };
  return foundry.applications.api.DialogV2.wait({
    classes:['oprpg-native','op-dialog','op-damage-options-dialog'],
    window:{title:`${kind==='healing'?'Opções de cura':'Opções de dano'} · ${itemName}`},
    content:`<div class="op-dmg-opt-root">${buildDamageOptionsDialogHTML(initialFlags.damage,{kind,healingType,hasNewUse})}</div>`,
    buttons:[{action:'close',label:'Fechar',default:true}],
    render:(_event,app)=>{
      const host=app?.element??app;
      const rootEl=host?.querySelector?.('.op-dmg-opt-root')??host;
      if(!rootEl||typeof rootEl.addEventListener!=='function')return;
      rootEl.addEventListener('change',event=>{
        if(!event.target?.matches?.('[data-op-add-faces]'))return;
        const countInput=rootEl.querySelector('[data-op-add-count]');
        if(!countInput)return;
        if(event.target.value==='flat'){
          countInput.min='-999';
          countInput.max='999';
          if(countInput.value===''||Number(countInput.value)===0)countInput.value='1';
        }else{
          countInput.min='1';
          countInput.max='20';
          const val=Math.trunc(Number(countInput.value)||1);
          countInput.value=String(Math.min(20,Math.max(1,val)));
        }
      });
      rootEl.addEventListener('click',async event=>{
        const dieBtn=event.target.closest('.op-damage-die-btn[data-op-die-key]');
        if(dieBtn&&!dieBtn.disabled){
          const selected=dieBtn.classList.toggle('is-selected');
          dieBtn.setAttribute('aria-pressed',String(selected));
          const count=rootEl.querySelectorAll('.op-damage-die-btn.is-selected').length;
          const rerollBtn=rootEl.querySelector('[data-op-opt-action="reroll"]');
          const countEl=rootEl.querySelector('[data-op-reroll-count]');
          if(countEl)countEl.textContent=count>0?`(${count})`:'';
          if(rerollBtn)rerollBtn.disabled=count===0;
          return;
        }
        const actionBtn=event.target.closest('[data-op-opt-action]');
        if(!actionBtn||actionBtn.disabled)return;
        const optAction=actionBtn.dataset.opOptAction;
        if(optAction==='reroll'){
          const keys=[...rootEl.querySelectorAll('.op-damage-die-btn.is-selected[data-op-die-key]')].map(el=>el.dataset.opDieKey).filter(Boolean);
          if(!keys.length)return;
          actionBtn.disabled=true;
          try{
            await rerollActivityDamageDice(message,keys);
            renderRoot(rootEl);
          }catch(error){
            ui.notifications.error(error.message);
            if(actionBtn.isConnected)actionBtn.disabled=false;
          }
          return;
        }
        if(optAction==='confirm-add'){
          const countInput=rootEl.querySelector('[data-op-add-count]');
          const facesSelect=rootEl.querySelector('[data-op-add-faces]');
          const typeSelect=rootEl.querySelector('[data-op-add-type]');
          const faceValue=facesSelect?.value??'6';
          actionBtn.disabled=true;
          try{
            if(faceValue==='flat'){
              await addActivityDamageDice(message,{faces:'flat',flatBonus:Number(countInput?.value),type:typeSelect?.value??null});
            }else{
              await addActivityDamageDice(message,{count:Number(countInput?.value),faces:Number(faceValue),type:typeSelect?.value??null});
            }
            renderRoot(rootEl);
          }catch(error){
            ui.notifications.error(error.message);
            if(actionBtn.isConnected)actionBtn.disabled=false;
          }
          return;
        }
        if(optAction==='new-use'&&item){
          await app?.close?.();
          const currentFlags=globalThis.game?.messages?.get?.(message.id)?.flags?.['oprpg-native']??message.flags?.['oprpg-native']??initialFlags;
          const {activityUseDialog}=await import('./activity-use-ui.mjs');
          return activityUseDialog(item,{configure:true,variantId:currentFlags.activityId==='primary'?null:currentFlags.activityId,sheetToken:issueSheetRollToken()});
        }
      });
    }
  });
}

export async function operateActivityCard(message,action,{mode=null,critical=false,multiplier=1,healingType=null,temporaryChoice=null}={}){
  if(!message?.isContentVisible)throw new Error('Cartão indisponível.');
  if(action==='save'){
    const {card,operation,area}=message.flags?.['oprpg-native']??{};
    const save=operation&&card&&cardSave(operation.resolution,card);
    if(!isAuthenticatedChatMessage(message)||!save||area||operation.prepared||card.blindControl||card.readOnly)throw new Error('Salvaguarda indisponível.');
    const {chatResourceActors}=await import('./chat-resources.mjs');
    const actors=chatResourceActors();
    if(actors.length!==1)throw new Error('Selecione um único token sob seu controle ou vincule uma ficha ao perfil.');
    const {savingThrow}=await import('./target-resolution.mjs');
    const result=await savingThrow(actors[0],save.attribute,save.dc,{
      advantage:mode==='advantage',disadvantage:mode==='disadvantage'||operation.resolution.saveDisadvantage,
      automaticFailure:operation.resolution.kind==='save'&&operation.resolution.automaticFailure,sheetToken:issueSheetRollToken()
    });
    if(!result.roll)ui.notifications.info(`${actors[0].name} · ${save.label} · ${result.success?'Sucesso':'Falha'} sem rolagem`);
    return result;
  }
  if(action==='apply'){
    if(!isAuthenticatedChatMessage(message))throw new Error('Cartão não autenticado.');
    return applyActivityDamage(message,multiplier,{healingType,temporaryChoice});
  }
  if(action==='area-retry'){
    if(!isAuthenticatedChatMessage(message))throw new Error('Cartão não autenticado.');
    const {requestAreaAction}=await import('./area-automation.mjs');
    return requestAreaAction(message);
  }
  const flags=message.flags?.['oprpg-native'];
  const actor=await resolveDamageActor(message,flags);
  const item=flags?.itemUUID&&typeof globalThis.fromUuid==='function'?await fromUuid(flags.itemUUID):null;
  if(action==='options'&&Array.isArray(flags?.damage)&&flags.damage.length>0&&!flags?.card?.readOnly&&!flags?.card?.blindControl&&!flags?.standaloneDamage?.readOnly){
    return openDamageOptionsDialog(message,item);
  }
  if(!actor?.isOwner||item?.actor?.uuid!==actor.uuid)throw new Error('O item ou personagem deste cartão não está disponível para você.');
  if(!isAuthenticatedChatMessage(message))throw new Error('Cartão não autenticado.');
  if(action==='options'){
    const {activityUseDialog}=await import('./activity-use-ui.mjs');
    return activityUseDialog(item,{configure:true,variantId:flags.activityId==='primary'?null:flags.activityId,sheetToken:issueSheetRollToken()});
  }
  if(action==='item')return item.sheet.render({force:true});
  if(action==='resolve'){const {resolveChatActivity}=await import('./chat-resources.mjs');return resolveChatActivity(message);}
  if(!message.isOwner)throw new Error('Envie o item ao chat pelo seu usuário para rolar este cartão.');
  if(flags.card?.readOnly)throw new Error('Use os controles no cartão original desta jogada.');
  if(busy.has(message.id))return;busy.add(message.id);
  try{
    if(action==='use'){
      if(flags.operation)return;
      const {ensureArmamentFlameForItem}=await import('./activity-use-ui.mjs');
      if(!await ensureArmamentFlameForItem(item))return null;
      let placed=false;
      if(flags.card.resolution.kind==='attack'&&!flags.card.resolution.manualRegion){
        const {prepareAreaPlacement}=await import('./area-automation.mjs');
        const placement=await prepareAreaPlacement(item,{...flags.card.activity,fruitTargetUUIDs:flags.card.resolution.fruitTargetUUIDs},flags.activityId);
        if(placement.cancelled)return;
        placed=placement.required;
      }
      if(flags.card.resolution.kind==='save'){const {positionActivityArea,requestAreaAction}=await import('./area-automation.mjs');const area=await positionActivityArea(message,item);if(area.cancelled)return;if(area.required)return requestAreaAction(message);}
      const {useActivity}=await import('./services.mjs');
      const targets=[...(game.user.targets??[])],target=targets.length===1?targets[0].actor:null;
      const resolvedAdv=mode===null?Boolean(flags.card.options?.advantage):mode==='advantage';
      const resolvedDis=mode===null?Boolean(flags.card.options?.disadvantage):mode==='disadvantage';
      const result=await useActivity(item,{...flags.card.options,requestId:flags.card.options.requestId,advantage:resolvedAdv,disadvantage:resolvedDis,targetActorUUID:placed?target?.uuid??null:flags.card.options.targetActorUUID??target?.uuid??null,suppressChat:true,sheetToken:issueSheetRollToken()});
      if(result.duplicate)throw new Error('Este uso já foi cobrado. Não repita a atividade; consulte a última jogada da ficha.');
      if(result.operation){
        let rolledDamage=[];
        if(!result.operation.prepared&&result.operation.resolution?.kind==='healing'&&result.operation.activity?.damageFormula?.trim()){
          const {rollDamage}=await import('./services.mjs');
          rolledDamage=(await rollDamage(item,{operation:result.operation,variantId:flags.activityId==='primary'?null:flags.activityId,critical:false,createMessage:false})).components;
        }
        await deliverActivityCard(item,{...result,damage:rolledDamage,message});
      }
      if(message.flags['oprpg-native'].area&&result.operation&&!result.operation.prepared){const {requestAreaAction}=await import('./area-automation.mjs');await requestAreaAction(message);}
      if(result.deliveryError)throw new Error('Uso registrado. '+result.deliveryError);
      return result;
    }
    if(action==='damage'){
      if(!flags.operation||flags.damage?.length)return;
      if(flags.area&&flags.operation.resolution.kind==='save'){const {requestAreaAction}=await import('./area-automation.mjs');return requestAreaAction(message,'rollDamage');}
      const {rollDamage}=await import('./services.mjs');
      const result=await rollDamage(item,{operation:flags.operation,variantId:flags.activityId==='primary'?null:flags.activityId,critical:flags.operation.attack?.critical||critical,createMessage:false});
      await recordActivityDamage(message,result.components);
      return result;
    }
    throw new Error('Comando de cartão desconhecido.');
  }finally{busy.delete(message.id);}
}

export async function bindActivityCard(message,html){
  let root=html.querySelector?.('.op-activity-chat');
  if(!root)return;
  const host=typeof html.closest==='function'?html:root.closest('li.chat-message');
  const contentBox=html.classList?.contains?.('message-content')?html:html.querySelector?.('.message-content')??html;
  if(!isAuthenticatedChatMessage(message)){
    await stripForgedChatDOM(message,contentBox,host);
    return;
  }
  if(!message.isContentVisible)return;
  host?.classList?.add('op-has-nautical-card');
  const flags=message.flags?.['oprpg-native'];
  const actor=message.speakerActor??game.actors?.get?.(message.speaker?.actor);
  const preservedChrome=collectChromeNodes(root);
  // Refresh stored cards on display without changing their rolls or charging resources again.
  const resolvedMeta=resolveMessageRollMeta(message,actor);
  if(flags?.card){
    let enrichedCard=flags.card;
    if(!enrichedCard.actorName||!enrichedCard.actorImg||!enrichedCard.meta?.userName||(!enrichedCard.descriptionHTML&&flags.itemUUID&&!enrichedCard.blindControl)){
      let descriptionHTML=enrichedCard.descriptionHTML??'';
      if(!descriptionHTML&&flags.itemUUID&&!enrichedCard.blindControl&&typeof fromUuid==='function'){
        try{const item=await fromUuid(flags.itemUUID);if(item)descriptionHTML=await safeEnrichedDescription(item);}catch{}
      }
      const mergedMeta={
        ...resolvedMeta,
        ...(enrichedCard.meta??{}),
        actorId:enrichedCard.meta?.actorId||enrichedCard.actorId||resolvedMeta.actorId,
        actorName:enrichedCard.meta?.actorName||enrichedCard.actorName||resolvedMeta.actorName||actor?.name||'',
        actorImg:enrichedCard.meta?.actorImg||enrichedCard.actorImg||resolvedMeta.actorImg||actor?.img||'',
        userId:enrichedCard.meta?.userId||resolvedMeta.userId,
        userName:enrichedCard.meta?.userName||resolvedMeta.userName,
        userColor:enrichedCard.meta?.userColor||resolvedMeta.userColor
      };
      enrichedCard={...enrichedCard,actorId:mergedMeta.actorId,actorName:mergedMeta.actorName,actorImg:mergedMeta.actorImg,meta:mergedMeta,descriptionHTML};
    }
    root.outerHTML=activityCardHTML(enrichedCard,flags.operation,flags.damage??[],flags.area,flags.damageEdits??[]);
    root=html.querySelector('.op-activity-chat');
  }else if(flags?.standaloneDamage&&Array.isArray(flags?.damage)&&flags.damage.length){
    let descriptionHTML=flags.standaloneDamage.descriptionHTML??'';
    if(!descriptionHTML&&flags.itemUUID&&typeof fromUuid==='function'){
      try{const item=await fromUuid(flags.itemUUID);if(item)descriptionHTML=await safeEnrichedDescription(item);}catch{}
    }
    root.outerHTML=standaloneDamageCardHTML(flags.standaloneDamage.name,flags.damage,{
      ...flags.standaloneDamage,
      actorId:resolvedMeta.actorId||actor?.id||'',
      actorName:resolvedMeta.actorName||actor?.name||'',
      actorImg:resolvedMeta.actorImg||actor?.img||'',
      meta:resolvedMeta,
      descriptionHTML,
      damageEdits:flags.damageEdits??[]
    });
    root=html.querySelector('.op-activity-chat');
  }else if(actor||resolvedMeta.userName){
    const img=root.querySelector('.op-nautical-portrait-frame img');
    if(actor&&img&&(!img.getAttribute('src')||img.getAttribute('src').includes('mystery-man'))&&actor.img)img.src=actor.img;
    if(resolvedMeta.userName&&!root.querySelector('[data-op-roller]')){
      const ribbon=root.querySelector('.op-nautical-title-stack .op-nautical-ribbon');
      if(typeof ribbon?.insertAdjacentHTML==='function'){
        ribbon.insertAdjacentHTML('beforebegin',rollerBadgeHTML({actorName:resolvedMeta.actorName,rollerId:resolvedMeta.userId,rollerName:resolvedMeta.userName,rollerColor:resolvedMeta.userColor}));
      }
    }
  }
  root.dataset.opMessage=message.id;let multiplier=1;
  let healTarget=healingPoolKey(flags?.operation?.resolution,flags?.damage);
  integrateFoundryChatChrome(message,host,root,preservedChrome);
  for(const button of root.querySelectorAll('[data-op-chat]')){
    const op=button.dataset.opChat;
    if(op==='apply'||op==='save')continue;
    if(op==='options'){
      if(!(actor?.isOwner||globalThis.game?.user?.isGM))button.disabled=true;
      continue;
    }
    if(!actor?.isOwner||(op==='resolve'&&!globalThis.game?.user?.isGM))button.disabled=true;
  }
  refreshActivityTargets(root);
  root.addEventListener('click',async event=>{
    const targetBtn=event.target.closest('[data-op-heal-target]');if(targetBtn){healTarget=targetBtn.dataset.opHealTarget==='temporary'?'temporary':'vitality';root.querySelectorAll('[data-op-heal-target]').forEach(button=>button.setAttribute('aria-pressed',String(button===targetBtn)));return;}
    const scale=event.target.closest('[data-op-scale]');if(scale){const currentFlags=globalThis.game?.messages?.get?.(message.id)?.flags?.['oprpg-native']??message.flags?.['oprpg-native']??flags;multiplier=Number(scale.dataset.opScale);root.querySelectorAll('[data-op-scale]').forEach(button=>button.setAttribute('aria-pressed',String(button===scale)));const totalEl=root.querySelector('[data-op-damage-total]');if(totalEl)totalEl.textContent=currentFlags.operation?.resolution?.kind==='healing'?activityHealingAmount(currentFlags.damage,multiplier):activityDamageComponents(currentFlags.operation,currentFlags.damage,multiplier).reduce((sum,part)=>sum+part.amount,0);return;}
    const button=event.target.closest('[data-op-chat]');if(!button||button.disabled)return;
    button.disabled=true;root.setAttribute('aria-busy','true');
    try{const modeValue=root.querySelector('[data-op-chat-mode]')?.value??(event.shiftKey&&!event.altKey&&!event.ctrlKey&&!event.metaKey?'advantage':event.altKey&&!event.shiftKey&&!event.ctrlKey&&!event.metaKey?'disadvantage':(event.ctrlKey||event.metaKey)&&!event.shiftKey&&!event.altKey?'normal':null);const result=await operateActivityCard(message,button.dataset.opChat,{mode:modeValue,critical:event.shiftKey,multiplier,healingType:healTarget});if(button.dataset.opChat==='apply'&&root.isConnected){const isHeal=(globalThis.game?.messages?.get?.(message.id)?.flags?.['oprpg-native']??flags)?.operation?.resolution?.kind==='healing';root.querySelector('.op-chat-feedback').textContent=result.map(target=>{if(isHeal){if(target.duplicate)return `${target.name}: já aplicado`;if(target.cancelled)return `${target.name}: cancelado`;if(target.kept)return `${target.name}: PVT mantido (${target.total})`;return `${target.name}: +${target.total} ${target.healingType==='temporary'?'PVT':'PV'}`;}return `${target.name}: ${target.pending?'resolvendo automaticamente':target.duplicate?'já aplicado':target.total??0}${target.conditions?.length?` · ${target.conditions.join(', ')}`:''}`;}).join(' · ');}}
    catch(error){ui.notifications.error(error.message);}
    finally{root.removeAttribute('aria-busy');if(button.isConnected)button.disabled=false;refreshActivityTargets();}
  });
}
