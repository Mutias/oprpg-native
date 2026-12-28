import {PROFESSION_CATALOG,PROFESSION_FEATURE_CATALOG,PROFESSION_SUPPLIES} from './profession-catalog.mjs';
import {professionMeta} from './profession-features.mjs';
import {professionParent,professionParameter,professionQuote,professionReserve,professionRollTotal} from './profession.mjs';
import {actorCommand,healInside} from './services.mjs';
import {actorNumbers} from './actor-numbers.mjs';
import {hasIndividuality} from './individuality-rules.mjs';
import {isGenericArtwork} from './content-art.mjs';
import {swordsmanExhaustion} from './swordsman-rules.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {SKILLS} from './engine.mjs';
import {extractRollSummary,renderNauticalRollCardHTML} from './nautical-chat-card.mjs';
import {buildChatRollMeta,consumeSheetRollToken,createAuthorizedChatMessage} from './chat-auth.mjs';
import {BONDED_ANIMALS,ANIMAL_TRAININGS,computeCompanionStats,buildCompanionNpcData,rollLostTreasure,GEOMANCER_COMPOUNDS,resinBubbleMaxHP,SCIENTIST_LASER_TECHNIQUE,ENGINEER_ROBOT_DATA,SPY_GADGET_FUNCTIONS,SPECIAL_DRUGS,FORGE_POINT_UPGRADES,forgeRankBonus,INVENTOR_GADGETS,buildCraftedItemData,MUSIC_SONGS,resolveLullabyTargets,shipRoomProfessionBonus,stepWeaponDamageFormula} from './profession-automation.mjs';

const clone=value=>JSON.parse(JSON.stringify(value));
export const professionState=actor=>clone(actor.getFlag('oprpg-native','professions')??{});
export const professionBenefit=(actor,kind)=>[...(actor.effects??[])].find(effect=>!effect.disabled&&!effect.isSuppressed&&effect.flags?.['oprpg-native']?.professionBenefit?.kind===kind);
export function professionBenefitParameter(actor,kind,key,fallback){const effect=professionBenefit(actor,kind);return effect?professionParameter({actor,effects:[effect]},key,fallback):fallback;}
function externalHealingFeature(item){return !professionMeta(item)&&item.actor?.items.find(row=>row.system.identifier==='profession-medico-especialista-em-cura'&&row.effects.some(effect=>!effect.disabled&&effect.transfer!==false&&!effect.isSuppressed));}
export function professionHealingFormula(item,formula){
 const specialist=externalHealingFeature(item);if(!specialist)return formula;
 if(/\d+d\d+/i.test(formula))return professionParameter(specialist,'step',1)>0?formula.replace(/(\d+)d(4|6|8|10|12)\b/gi,(_s,count,faces)=>Number(faces)===12?`${Number(count)*2}d8`:`${count}d${{4:6,6:8,8:10,10:12}[faces]}`):formula;
 return `floor((${formula}) * ${professionParameter(specialist,'fixedHealing',1.5)})`;
}
export async function professionHealingFloor(item,roll){
 const specialist=externalHealingFeature(item);if(!specialist||!roll.dice.length)return roll;
 const maximum=await new Roll(roll.formula).evaluate({maximize:true}),minimum=Math.ceil(maximum.total*professionParameter(specialist,'minimum',0.5));
 if(roll.total>=minimum)return roll;
 const extra=await new Roll(`0 + ${minimum-roll.total}`).evaluate();return Roll.fromTerms([...roll.terms,...extra.terms.slice(1)]);
}
export function recoverChefHitDice(actor,updates){
 const state=professionState(actor);if(!professionBenefit(actor,'chef-meal')||state.chefDiceRecovered)return;
 let remaining=actor.system.proficiency.bonus;
 if(actor.system.hitDice.pools?.length){const spent={...(updates['system.training.spentHitDice']??actor.toObject().system.training.spentHitDice)};for(const pool of actor.system.hitDice.pools){const amount=Math.min(remaining,spent[pool.faces]??0);spent[pool.faces]=(spent[pool.faces]??0)-amount;remaining-=amount;}updates['system.training.spentHitDice']=spent;}
 else updates['system.hitDice.available']=Math.min(actor.system.hitDice.max,(updates['system.hitDice.available']??actor.system.hitDice.available)+remaining);
 updates['flags.oprpg-native.professions']={...state,chefDiceRecovered:true};
}
export function useChefNutrition(actor){return actorCommand(actor,async()=>{
 const state=professionState(actor);if(!professionBenefit(actor,'chef-meal'))throw new Error('Sem Refeição do Chef ativa.');if((state.chefNutritionReadyAt??0)>game.time.worldTime)throw new Error('Nutrição Superior já foi utilizada hoje.');
 await healInside(actor,Math.max(0,professionBenefitParameter(actor,'chef-meal','dailyHealing',2*(actor.system.progression?.level??1))));state.chefNutritionReadyAt=game.time.worldTime+86400;await actor.update({'flags.oprpg-native.professions':state});
});}
export function professionGrantedData(source,receipt){
 return PROFESSION_FEATURE_CATALOG.filter(item=>professionMeta(item).profession===source.system.identifier).map(item=>{const row=clone(item);delete row.id;row.flags['oprpg-native'].grantReceipt=receipt;return row;});
}
export function professionInitialSupplies(source){
 const sets={medico:[['kit-medico',1],['kit-de-primeiros-socorros',3]],cozinheiro:[['kit-de-temperos',1]],carpinteiro:[['kit-de-construcao',1]],inventor:[['kit-de-construcao',1]],psiquiatra:[['kit-medico',1]]};
 return (sets[source.system.identifier]??[]).map(([identifier,quantity])=>{const row=clone(PROFESSION_SUPPLIES.find(item=>item.system.identifier===identifier));delete row.id;row.system.equipment.quantity=quantity;return row;});
}
export async function synchronizeProfessionsInside(actor){
 if(!actor.isOwner)return false;
 let changed=false;
 for(const parent of actor.items.filter(item=>item.type==='profession')){
  const source=PROFESSION_CATALOG.find(item=>item.system.identifier===parent.system.identifier);if(!source||parent.system.origin==='homebrew'&&!parent.getFlag('oprpg-native','professionReviewed'))continue;
  const receipt=parent.getFlag('oprpg-native','grantReceipt'),updates={};
  if(!parent.getFlag('oprpg-native','professionReviewed')){
   if(isGenericArtwork(parent.img))updates.img=source.img;
   updates['system.description']=source.system.description;updates['system.rulesReviewed']=true;updates['flags.oprpg-native.professionReviewed']=true;updates['flags.oprpg-native.profession']=source.flags['oprpg-native'].profession;
   if(source.effects?.length&&!parent.effects.some(effect=>effect.flags?.['oprpg-native']?.classAutomation?.style==='profession'))await parent.createEmbeddedDocuments('ActiveEffect',clone(source.effects));
   await parent.update(updates);changed=true;
  }
  for(const existing of actor.items.filter(item=>item.flags?.['oprpg-native']?.profession?.kind==='feature'&&item.flags['oprpg-native'].profession.profession===parent.system.identifier)){
   const template=PROFESSION_FEATURE_CATALOG.find(row=>row.system.identifier===existing.system.identifier);
   if(!template)continue;
   const patch={};
   if(template.system?.uses?.max>0&&!(existing.system.uses?.max>0)){patch['system.uses']=template.system.uses;patch['system.resolution.kind']='utility';}
   const nextMeta=template.flags?.['oprpg-native']?.profession;
   if(nextMeta&&JSON.stringify(existing.flags?.['oprpg-native']?.profession)!==JSON.stringify(nextMeta))patch['flags.oprpg-native.profession']=clone(nextMeta);
   if(Object.keys(patch).length){await existing.update(patch);changed=true;}
  }
  const rows=professionGrantedData(source,receipt).filter(row=>!actor.items.some(item=>item.system.identifier===row.system.identifier));
  if(!rows.length)continue;
  const created=await actor.createEmbeddedDocuments('Item',rows);
  if(created.length!==rows.length){if(created.length)await actor.deleteEmbeddedDocuments('Item',created.map(item=>item.id));throw new Error('Não foi possível validar todas as características da profissão.');}
  try{
   const oldHelp=actor.system.resources.find(row=>row.id==='no-profession:help:'+parent.id),helper=created.find(row=>professionMeta(row)?.feature==='ajudante-perfeito');
   if(oldHelp&&helper)await actor.update({'system.resources':[...actor.system.resources.filter(row=>row.id!==oldHelp.id),{...clone(oldHelp),id:'profession-feature:'+helper.id,source:helper.uuid}]});
   if(receipt){const history=clone(actor.system.progression.receipts),entry=history.find(row=>row.id===receipt);if(entry){entry.items.push(...created.map(item=>item.id));await actor.update({'system.progression.receipts':history});}}
  }catch(error){await actor.deleteEmbeddedDocuments('Item',created.map(item=>item.id));throw error;}
  changed=true;
 }
 return changed;
}
export function setProfessionRank(item,rank){return actorCommand(item.actor,async()=>{
 if(!['professional','specialist','master','grandMaster'].includes(rank)||item.type!=='profession')throw new Error('Graduação inválida.');
 if(hasIndividuality(item.actor,'ignorante')&&rank!=='professional')throw new Error('Ignorante não permite aumentar a graduação.');
 await item.update({'system.profession.rank':rank});
 if(item.system.identifier==='ferreiro'){
  const state=professionState(item.actor),rankOrder={professional:0,specialist:1,master:2,grandMaster:3};
  const prevIdx=rankOrder[state.forgeRankAwarded??'professional']??0,nextIdx=rankOrder[rank]??0;
  if(nextIdx>prevIdx){
   state.forgePoints=(Number(state.forgePoints??0))+(forgeRankBonus(rank)-forgeRankBonus(state.forgeRankAwarded??'professional'));
   state.forgeRankAwarded=rank;
   await item.actor.update({'flags.oprpg-native.professions':state});
  }
 }
});}
export function professionReserveView(item){
 const meta=professionMeta(item),max=Math.max(0,Math.floor(professionParameter(item,'reserve',professionParameter(item,'uses',meta?.uses??0))));
 const reserve=item.actor?.system.resources.find(resource=>resource.id==='profession-feature:'+item.id);
 return {max,value:reserve?Math.max(0,max-Math.max(0,reserve.max-reserve.value)):max};
}
function spendReserve(item,resources,amount){
 const view=professionReserveView(item);if(!view.max)return;
 if(!Number.isInteger(amount)||amount<1||amount>view.value)throw new Error('Reserva insuficiente.');
 let row=resources.find(row=>row.id==='profession-feature:'+item.id);
 if(!row){row={id:'profession-feature:'+item.id,name:item.name,value:view.value,max:view.max,recovery:professionMeta(item).recovery??'long',recoveryAmount:null,source:item.uuid};resources.push(row);}
 Object.assign(row,{value:view.value-amount,max:view.max});
}
function materialPlan(actor,meta,settings,amount){
 if(!meta.kit)return [];
 const selected=settings.kitId?actor.items.get(settings.kitId):null;
 const rows=selected?[selected]:actor.items.filter(item=>item.type==='equipment'&&(item.system.identifier===meta.kit||item.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll(' ','-')===meta.kit));
 if(rows.some(item=>item.type!=='equipment')||rows.reduce((sum,item)=>sum+(item.system.equipment.quantity??0),0)<amount)throw new Error(`Material insuficiente: ${meta.kit.replaceAll('-',' ')} (${amount} unidades). Adicione ao inventário ou configure o material usado.`);
 let remaining=amount;return rows.flatMap(item=>{const take=Math.min(remaining,item.system.equipment.quantity);remaining-=take;return take?[{_id:item.id,'system.equipment.quantity':item.system.equipment.quantity-take}]:[];});
}
export function buildProfessionRollSources(actor,{attribute='wisdom',skillKey=null,modifier=0,bonus=0,difficulty=0,cost=0}={}){
 const signed=value=>{const n=Math.trunc(Number(value)||0);return `${n>=0?'+':'-'}${Math.abs(n)}`;};
 const numbers=actorNumbers(actor.system,actor.type);
 const profBonus=Math.trunc(Number(actor.system.proficiency?.bonus??0));
 const exhaustionPenalty=-2*swordsmanExhaustion(actor.system);
 const sources=[];
 if(skillKey&&actor.system.skills?.[skillKey]){
  const skill=actor.system.skills[skillKey];
  const skillAttr=skill.attribute??attribute;
  const attrMod=Math.trunc(Number(numbers.attributes?.[skillAttr]?.modifier??0));
  sources.push({value:signed(attrMod),source:ATTRIBUTES[skillAttr]??skillAttr});
  const profMult=skill.expertise?2:1;
  const profPart=profBonus*profMult;
  if(profPart){
   sources.push({
    value:signed(profPart),
    source:skill.expertise?'Especialização (2× Proficiência)':(skill.proficient?'Bônus de Proficiência':'Proficiência da Profissão')
   });
  }
  if(exhaustionPenalty)sources.push({value:signed(exhaustionPenalty),source:'Exaustão'});
  const remainder=Math.trunc(Number(modifier??0))-(attrMod+profPart+exhaustionPenalty);
  if(remainder)sources.push({value:signed(remainder),source:`${SKILLS[skillKey]?.label??skillKey} (bônus)`});
 }else{
  const attrMod=Math.trunc(Number(numbers.attributes?.[attribute]?.modifier??0));
  sources.push({value:signed(attrMod),source:ATTRIBUTES[attribute]??attribute});
  if(profBonus)sources.push({value:signed(profBonus),source:'Bônus de Proficiência'});
  if(exhaustionPenalty)sources.push({value:signed(exhaustionPenalty),source:'Exaustão'});
  const remainder=Math.trunc(Number(modifier??0))-(attrMod+profBonus+exhaustionPenalty);
  if(remainder)sources.push({value:signed(remainder),source:'Outros modificadores'});
 }
 if(bonus)sources.push({value:signed(bonus),source:'Bônus adicional'});
 if(Number(difficulty)>0)sources.push({value:`CD ${Number(difficulty)}`,source:'Dificuldade'});
 if(Number(cost)>0)sources.push({value:`${Number(cost).toLocaleString('pt-BR')} ฿`,source:'Custo'});
 return sources;
}

export async function operateProfessionFeature(item,options={}){
 const authorized=consumeSheetRollToken(options.sheetToken);
 const actor=item.actor,parent=professionParent(item),meta=professionMeta(item),settings=item.getFlag('oprpg-native','professionSettings')??{};
 if(!actor?.isOwner||!parent||meta?.kind!=='feature')throw new Error('Selecione uma característica profissional da sua ficha.');
 const variant=Number(options.variant??settings.variant??0),preset=meta.presets?.[variant];
 if(meta.presets&&(!Number.isInteger(variant)||!preset))throw new Error('Escolha uma aplicação válida.');
 const config={...meta,...preset},action=config.action;
 const multiTargetAction=['meal','caloric','inspection','personalityCare'].includes(action)||(action==='song'&&Boolean(config.multiTarget));
 const needsTarget=['treat','meal','perfect','caloric','paramedic','condition','vivreCard','resinCoating','markTarget','genetic','cyborgize','inspection','personalityCare','mentalPoints'].includes(action)||(action==='song'&&config.songId==='musica-do-heroi')||Boolean(config.patientCD)||Boolean(config.allyHelp)||config.targetEffect==='demotivate';
 const target=options.target??(needsTarget&&!config.shipTarget&&!['markTarget','vivreCard'].includes(action)?actor:null);
 if(needsTarget&&!config.shipTarget&&!['markTarget','vivreCard'].includes(action)&&(!target||(target.type==='ship'&&action!=='resinCoating')||(!target.isOwner&&!target.testUserPermission?.(game.user,'OBSERVER'))))throw new Error('Selecione um alvo visível.');
 if(['treat','paramedic'].includes(action)&&target?.statuses?.has('suffocated'))throw new Error('O alvo sufocado não pode recuperar PV.');
 const recipients=multiTargetAction?(options.targets??(target?[target]:[])):(target?[target]:[]);
 if(multiTargetAction&&(!recipients.length||new Set(recipients.map(row=>row.uuid)).size!==recipients.length||recipients.some(row=>row.type==='ship'||(!row.isOwner&&!row.testUserPermission?.(game.user,'OBSERVER')))))throw new Error('Escolha beneficiados distintos e visíveis.');
 const count=action==='meal'?recipients.length:Number(options.count??1);if(!Number.isInteger(count)||count<1||count>1000)throw new Error('Quantidade inválida.');
 if(!Number.isInteger(Number(options.untreatedDays??0))||Number(options.untreatedDays??0)<0)throw new Error('Dias sem tratamento inválidos.');
 const requestedCost=meta.variableCost||meta.dynamicCD?settings.cost:undefined;
 let difficulty=meta.dynamicCD?Number(options.difficulty??settings.difficulty??0):undefined;
 if(meta.challengeCD){const challenge=Number(options.challenge??0);if(!Number.isInteger(challenge)||challenge<0)throw new Error('Informe um ND válido.');difficulty=professionParameter(item,'difficulty',10)+challenge;}
 const combat=Boolean(options.inCombat??(game.combat?.started&&game.combat.combatants.some(combatant=>combatant.actor?.uuid===actor.uuid)));
 const costMultiplier=config.allowNewTech&&options.newTech?100:1;
 const canCreateActor=Boolean(game.user?.isGM||game.user?.can?.('ACTOR_CREATE'));
 const result=await actorCommand(actor,async()=>{
  const quote=professionQuote(item,{variant,cost:requestedCost,difficulty,restoration:action==='treat'||action==='caloric',costMultiplier});
  if(config.patientCD&&target)quote.difficulty=Math.max(0,quote.difficulty-target.system.attributes.constitution.modifier+Number(options.untreatedDays??0));
  if(!Number.isFinite(quote.difficulty)||!Number.isInteger(quote.difficulty))throw new Error('CD inválida.');
  if(!actor.items.get(item.id)||professionParent(item)?.id!==parent.id)throw new Error('A característica foi removida.');
  const effect=[...item.effects].find(effect=>effect.flags?.['oprpg-native']?.classAutomation);if(effect&&(effect.disabled||effect.transfer===false||effect.isSuppressed))throw new Error('O efeito desta característica está desativado.');
  const resources=clone(actor.system.resources);
  const materialRoll=config.kit?await new Roll(config.kitFormula??'1d4').evaluate():null;
  const materials=materialPlan(actor,config,settings,materialRoll?.total??0);
  const cost=quote.cost*(action==='meal'?count:1);if(actor.system.currency<cost)throw new Error('Bellys insuficientes.');
  const consumeUse=action!=='uses'||options.consumeUse!==false;
  if(['treat','maneuver','caloric'].includes(action)||(action==='uses'&&consumeUse))spendReserve(item,resources,['treat','maneuver','caloric'].includes(action)?count:1);
  const rolls=[],messages=[],cardNotes=[],createdNotes=[];let success=true,amount=0,checkDetail=null;
  const state=professionState(actor);
  let stateDirty=false;
  if(action==='uses'){const useNote=consumeUse?'1 uso registrado.':'Executado sem consumir uso.';messages.push(useNote);cardNotes.push(useNote);}
  if(materialRoll){rolls.push(materialRoll);const matNote=`${materialRoll.total} ${config.kit.replaceAll('-',' ')} consumido(s); preço unitário do inventário preservado.`;messages.push(matNote);cardNotes.push(matNote);}
  const roomBonusInfo=options.ship&&options.roomBonus?shipRoomProfessionBonus(options.ship,meta.profession,settings.attribute??config.attribute??'wisdom'):{bonus:0,rooms:[]};
  const roomBonus=Number(roomBonusInfo.bonus??0);
  let helperBonus=0;
  if((quote.difficulty||meta.dynamicCD||action==='paramedic')&&Number(state.perfectHelperBonus??0)>0){
   helperBonus=Number(state.perfectHelperBonus);
   delete state.perfectHelperBonus;
   stateDirty=true;
   const hNote=`Ajudante Perfeito consumido (+${helperBonus}).`;messages.push(hNote);cardNotes.push(hNote);
  }
  if(quote.difficulty||meta.dynamicCD||action==='paramedic'){
   if(options.forceSuccess&&config.noAutoSuccess)throw new Error('Esta característica não permite sucesso automático.');
   if(options.advantage&&quote.rank==='professional'||options.forceSuccess&&quote.rank!=='grandMaster')throw new Error('Graduação insuficiente para o benefício escolhido.');
   const attribute=settings.attribute??config.attribute??'wisdom',numbers=actorNumbers(actor.system,actor.type),bonus=Number(options.bonus??0)+helperBonus+roomBonus;
   if(!numbers.attributes[attribute]||!Number.isFinite(bonus))throw new Error('Atributo ou bônus inválido.');
   const skill=config.skill?actor.system.skills[config.skill]:null;
   const modifier=skill?skill.total+(skill.proficient?0:actor.system.proficiency.bonus):numbers.attributes[attribute].modifier+actor.system.proficiency.bonus-2*swordsmanExhaustion(actor.system);
   if(options.advantage)professionReserve(resources,parent,'advantage');
   const situAdv=options.rollMode==='advantage'||Boolean(config.autoAdvantage)||Boolean(config.searchCrew&&Number(options.weeks??0)>2);
   const situDis=options.rollMode==='disadvantage'||Boolean(options.disadvantage);
   const finalAdv=Boolean(options.advantage||situAdv),finalDis=Boolean(situDis);
   const dieTerm=finalAdv===finalDis?'1d20':finalAdv?'2d20kh':'2d20kl';
   const modeTag=finalAdv===finalDis?'':finalAdv?' · Com Vantagem':' · Com Desvantagem';
   const roll=await new Roll(`${dieTerm} + ${modifier+bonus}`).evaluate(),natural=roll.dice.find(die=>die.faces===20)?.results.find(result=>result.active!==false&&!result.discarded)?.result??20;
   amount=professionRollTotal(roll.total,natural,quote.rank);success=amount>=quote.difficulty;
   let forcedSuccess=false;
   if(!success&&options.forceSuccess){professionReserve(resources,parent,'success');success=true;forcedSuccess=true;}
   const checkRollIndex=rolls.length;
   checkDetail={attribute,skillKey:config.skill||null,modifier,bonus,natural,rawTotal:roll.total,adjustedTotal:amount,difficulty:quote.difficulty,success,forcedSuccess,advantage:finalAdv,disadvantage:finalDis,checkRollIndex};
   rolls.push(roll);messages.push(`Teste ${amount} (bônus ${modifier+bonus>=0?'+':''}${modifier+bonus}${amount!==roll.total?'; mínimo 10 no d20':''}) · ${quote.difficulty?'CD '+quote.difficulty+' · '+(success?'Sucesso':'Falha'):'resultado para o Narrador'}${modeTag}`);
   if(roomBonus){const rNote=`Cômodo ativo (${roomBonusInfo.rooms.join(', ')}): +${roomBonus}.`;messages.push(rNote);cardNotes.push(rNote);}
   if(quote.retryReduction){const rrNote=`Redução por tentativa anterior: −${quote.retryReduction} na CD.`;messages.push(rrNote);cardNotes.push(rrNote);}
   if(natural===20&&config.nat20Note){messages.push(config.nat20Note);cardNotes.push(config.nat20Note);}
   if(natural===1&&config.nat1Breaks&&config.modKind!=='repair'){const bNote='1 NATURAL: o equipamento quebrou automaticamente e não pode ser reparado!';messages.push(bNote);cardNotes.push(bNote);}
   if(meta.retryReduction){
    state.retries??={};
    const rKey=item.id+':'+variant;
    if(success)delete state.retries[rKey];
    else state.retries[rKey]=Math.min(10,Number(state.retries[rKey]??0)+1);
    stateDirty=true;
   }
  }
  if(['treat','maneuver','caloric'].includes(action)){
   if(![4,6,8,10,12,20].includes(quote.die))throw new Error('Faces de dado inválidas nos efeitos.');
   const roll=await new Roll(`${count}d${quote.die}`).evaluate({maximize:action==='treat'&&Boolean(professionBenefit(target,'chef-meal'))});rolls.push(roll);amount=Math.max(0,Math.floor(roll.total/(combat&&action!=='maneuver'?2:1)));
   const recNote=`${action==='maneuver'?'Redução de dano disponível':'Recuperação'}: ${amount}${combat&&action!=='maneuver'?' (metade em combate)':''}`;
   messages.push(recNote);cardNotes.push(recNote);
  }
  if(config.roll){const roll=await new Roll(professionParameter(item,'roll',config.roll,{dice:true})).evaluate();rolls.push(roll);const rollNote=`${config.rollLabel??'Rolagem'}: ${roll.total}`;messages.push(rollNote);cardNotes.push(rollNote);}
  if(action==='repair'&&success){const roll=await new Roll(professionParameter(item,'pool',config.pool,{dice:true})).evaluate();rolls.push(roll);amount=roll.total;const repNote=`PV paralelos: ${roll.total}; substituem a reserva anterior.`;messages.push(repNote);cardNotes.push(repNote);}
  if(config.time&&success){const roll=await new Roll(config.time).evaluate();rolls.push(roll);const timeNote=`Prazo: ${roll.total} dia(s).`;messages.push(timeNote);cardNotes.push(timeNote);}
  if(config.rollTreasure&&success){
   const treasure=rollLostTreasure(actor.system.progression?.level??1);
   const tNote=`Tesouro Perdido (d8=${treasure.mainRoll}): ${treasure.label} → ${treasure.items.join(' / ')}${treasure.testandoASorte?' (Testando a Sorte: escolha 1)':''}.`;
   messages.push(tNote);cardNotes.push(tNote);
  }
  if(config.bountyCalc&&success){
   const bounty=Math.max(0,Math.trunc(Number(options.bounty??0)));
   if(bounty>0){const bNote=`Contrato Clandestino: recompensa ${bounty.toLocaleString('pt-BR')} ฿.`;messages.push(bNote);cardNotes.push(bNote);}
  }
  if(config.bargain){const bgNote='Barganha ativa: −40% no preço de qualquer compra intermediada pelo Informante.';messages.push(bgNote);cardNotes.push(bgNote);}
  if(config.grantNote){messages.push(config.grantNote);cardNotes.push(config.grantNote);}
  if(action==='companion'){
   const arch=options.archetype??state.companion?.archetype??'cachorro-cobra-gato-raposa';
   if(!BONDED_ANIMALS[arch])throw new Error('Arquétipo de animal inválido.');
   state.companion={...(state.companion??{}),archetype:arch,name:String(options.companionName||state.companion?.name||BONDED_ANIMALS[arch].name),primaryAttribute:options.primaryAttribute??state.companion?.primaryAttribute??'wisdom',trainings:state.companion?.trainings??[]};
   stateDirty=true;
   const stats=computeCompanionStats(actor,state.companion);
   const cNote=`Animal Vinculado: ${stats.name} (${stats.sizeLabel} · PV ${stats.hpMax} · CR ${stats.cr} · Ataque +${stats.attackBonus}, ${stats.damageFormula}).`;
   messages.push(cNote);cardNotes.push(cNote);
   if(canCreateActor&&typeof game.actors?.documentClass?.create==='function'&&options.createNpc){
    const npc=await game.actors.documentClass.create(buildCompanionNpcData(actor,state.companion));
    state.companion.actorUuid=npc.uuid;
    createdNotes.push(`PdN criado: ${npc.name}.`);
   }else if(options.createNpc&&!canCreateActor)createdNotes.push('Peça ao Narrador para criar a ficha do Animal Vinculado.');
  }
  if(action==='companionTrain'){
   if(!state.companion)throw new Error('Defina primeiro um Animal Vinculado.');
   const trainingId=options.trainingId??'poder-bruto';
   if(!ANIMAL_TRAININGS.some(t=>t.id===trainingId))throw new Error('Treinamento inválido.');
   const current=Array.isArray(state.companion.trainings)?state.companion.trainings:[];
   const maxAllowed=Math.min(6,Math.floor((actor.system.progression?.level??1)/2)*2);
   if(current.length>=maxAllowed)throw new Error(`Limite de treinamentos atingido (${current.length}/${maxAllowed} para o nível atual).`);
   state.companion.trainings=[...current,{id:trainingId,mode:options.trainingMode??null}];
   stateDirty=true;
   const stats=computeCompanionStats(actor,state.companion);
   const tNote=`Treinamento aplicado (${current.length+1}/${maxAllowed}): ${ANIMAL_TRAININGS.find(t=>t.id===trainingId).name} · Dano ${stats.damageFormula} · Desl. ${stats.speed} m.`;
   messages.push(tNote);cardNotes.push(tNote);
  }
  if(action==='popGreen'){
   const delta=Math.max(1,Math.trunc(Number(options.popGreenDelta??1)));
   state.popGreenCount=Number(state.popGreenCount??0)+delta;
   stateDirty=true;
   const chosen=state.popGreenCount>=10?' · Você pode escolher qual tipo germinará amanhã!':'';
   if(state.popGreenCount>=10&&options.resetPopGreen)state.popGreenCount%=10;
   const pNote=`Pop Green cultivadas: ${state.popGreenCount}/10${chosen}`;
   messages.push(pNote);cardNotes.push(pNote);
  }
  if(action==='vivreCard'){
   const itemData=buildCraftedItemData('vivre-card',{targetName:options.label||target?.name||''});
   await actor.createEmbeddedDocuments('Item',[itemData]);
   const vNote=`Vivre Card criada: ${itemData.name}.`;messages.push(vNote);cardNotes.push(vNote);
  }
  if(action==='markTarget'){
   const markName=String(options.label||target?.name||'').trim();
   if(!markName)throw new Error('Selecione ou informe o alvo.');
   state.markedTargets=Array.isArray(state.markedTargets)?state.markedTargets:[];
   if(options.removeMark){state.markedTargets=state.markedTargets.filter(m=>m.name!==markName);}
   else{
    if(state.markedTargets.length>=3&&!state.markedTargets.some(m=>m.name===markName))throw new Error('Máximo de 3 Alvos Marcados simultâneos.');
    if(!state.markedTargets.some(m=>m.name===markName))state.markedTargets.push({name:markName,uuid:target?.uuid??''});
   }
   stateDirty=true;
   const mNote=`Alvos Marcados (${state.markedTargets.length}/3): ${state.markedTargets.map(m=>m.name).join(', ')||'nenhum'}.`;
   messages.push(mNote);cardNotes.push(mNote);
  }
  if(action==='analyzeLineage'){
   const aNote=`Fator de Linhagem analisado: ${String(options.label||'Amostra registrada')}. Habilita Green Blood / Akuma no Mi Artificial / Clonagem.`;
   messages.push(aNote);cardNotes.push(aNote);
  }
  if(action==='smuggle'){
   const basePrice=Math.max(0,Number(options.basePrice??0)),mult=Number(config.multiplier??2);
   const totalPrice=Math.floor(basePrice*mult);
   const sNote=`Aquisição Sombria (${config.name}): ${totalPrice.toLocaleString('pt-BR')} ฿ (×${mult} do preço base).`;
   messages.push(sNote);cardNotes.push(sNote);
  }
  if(action==='coyote'){
   const cNote='Coiote: passagem clandestina organizada para a tripulação ou carga através de fronteiras/bloqueios.';
   messages.push(cNote);cardNotes.push(cNote);
  }
  if(action==='buildRobot'){
   if(config.robotMode==='build'){
    if(canCreateActor&&typeof game.actors?.documentClass?.create==='function'){
     const npcData=clone(ENGINEER_ROBOT_DATA);delete npcData.items;
     const robot=await game.actors.documentClass.create(npcData);
     if(ENGINEER_ROBOT_DATA.items?.length)await robot.createEmbeddedDocuments('Item',clone(ENGINEER_ROBOT_DATA.items));
     state.robotUuid=robot.uuid;stateDirty=true;
     const rNote=`Robô construído e criado: ${robot.name} (PV 651 · CR 18 · ND 10).`;messages.push(rNote);cardNotes.push(rNote);
    }else{const rNote='Robô construído (ND 10 · PV 651 · CR 18). Peça ao Narrador para criar a ficha do Robô.';messages.push(rNote);cardNotes.push(rNote);}
   }else{
    const oNote=`Robô · ${config.name} registrada.`;messages.push(oNote);cardNotes.push(oNote);
   }
  }
  if(action==='spyGadget'){
   const selectedFuncs=Array.isArray(options.gadgetFunctions)?options.gadgetFunctions.filter(id=>SPY_GADGET_FUNCTIONS.some(f=>f.id===id)).slice(0,3):(state.spyGadgetFunctions??[]);
   state.spyGadgetFunctions=selectedFuncs;stateDirty=true;
   const labels=selectedFuncs.map(id=>SPY_GADGET_FUNCTIONS.find(f=>f.id===id)?.name??id);
   const gNote=`Dispositivo de Espião (${labels.length}/3): ${labels.join(', ')||'nenhuma função selecionada'}.`;
   messages.push(gNote);cardNotes.push(gNote);
  }
  if(action==='craftDrug'){
   const drug=SPECIAL_DRUGS.find(d=>d.id===config.drugId);
   if(!drug)throw new Error('Droga inválida.');
   const itemData=buildCraftedItemData('drug',{drugId:drug.id,drugName:drug.name,summary:drug.summary,quantity:drug.quantity,price:drug.cost});
   await actor.createEmbeddedDocuments('Item',[itemData]);
   const dNote=`Droga criada: ${drug.quantity}× ${drug.name} (${drug.timeLabel??`${drug.days} dia(s)`}).`;messages.push(dNote);cardNotes.push(dNote);
  }
  if(action==='forgeBlade'){
   const upId=config.upgradeId??'common';
   if(upId==='common'){
    state.bladesForged=Number(state.bladesForged??0)+1;
    let extra='';
    if(state.bladesForged%10===0){state.forgePoints=Number(state.forgePoints??0)+1;extra=' → +1 Ponto de Forja conquistado!';}
    stateDirty=true;
    const fNote=`Lâmina comum registrada (${state.bladesForged} forjadas · PF disponíveis: ${state.forgePoints??0})${extra}`;
    messages.push(fNote);cardNotes.push(fNote);
   }else{
    const upgrade=FORGE_POINT_UPGRADES.find(u=>u.id===upId);
    if(!upgrade)throw new Error('Aprimoramento de forja inválido.');
    const pf=Number(state.forgePoints??0);
    if(pf<upgrade.pf)throw new Error(`Pontos de Forja insuficientes (${pf}/${upgrade.pf} PF).`);
    state.forgePoints=pf-upgrade.pf;stateDirty=true;
    let weaponNote='';
    if(options.weaponId){
     const weapon=actor.items.get(options.weaponId);
     if(weapon&&weapon.type==='weapon'){
      const patch={'flags.oprpg-native.forgeUpgrades':[...(weapon.getFlag?.('oprpg-native','forgeUpgrades')??[]),upId]};
      if(upId==='fio'){const nextDmg=stepWeaponDamageFormula(weapon.system.weapon?.damageFormula??weapon.system.activity?.damageFormula??'1d6',1);patch['system.weapon.damageFormula']=nextDmg;patch['system.activity.damageFormula']=nextDmg;}
      await weapon.update(patch);
      weaponNote=` aplicada em ${weapon.name}`;
     }
    }
    const fNote=`${upgrade.name} (−${upgrade.pf} PF · restam ${state.forgePoints} PF)${weaponNote}.`;
    messages.push(fNote);cardNotes.push(fNote);
   }
  }
  if(action==='endSong'){
   delete state.activeSong;stateDirty=true;
   const eNote='Canção atual encerrada.';messages.push(eNote);cardNotes.push(eNote);
  }
  if(action==='song'){
   const song=MUSIC_SONGS[config.songId];
   state.activeSong=config.songId;stateDirty=true;
   if(config.songId==='musica-de-ninar'&&recipients.length){
    const poolRoll=rolls.find(r=>r.formula?.includes('30d10'));
    const res=resolveLullabyTargets(recipients,poolRoll?.total??0);
    const lNote=`Música de Ninar (${poolRoll?.total??0} PV): afetados = ${res.affected.map(e=>e.actor.name).join(', ')||'nenhum'} · reserva restante ${res.remaining}.`;
    messages.push(lNote);cardNotes.push(lNote);
   }else if(song){const sNote=`Canção ativa: ${song.name} (${song.duration}) — ${song.effect}`;messages.push(sNote);cardNotes.push(sNote);}
  }
  if(success&&config.craftKind&&action!=='vivreCard'){
   if(config.craftKind==='geomancer'){
    const comp=GEOMANCER_COMPOUNDS.find(c=>c.id===config.compoundId)??GEOMANCER_COMPOUNDS[0];
    const itemData=buildCraftedItemData('geomancer',{compoundId:comp.id,compoundName:comp.name,summary:comp.summary,quantity:1});
    await actor.createEmbeddedDocuments('Item',[itemData]);
    createdNotes.push(`Item criado: ${comp.name}.`);
   }else if(config.craftKind==='inventor-gadget'){
    const gad=INVENTOR_GADGETS.find(g=>g.id===config.gadgetId);
    const itemData=buildCraftedItemData('inventor-gadget',{gadgetId:gad?.id??'dial',name:gad?.name??config.name,summary:`${gad?.dials??''} · Tempo: ${gad?.time??'—'}`,price:cost});
    await actor.createEmbeddedDocuments('Item',[itemData]);
    createdNotes.push(`Engenhoca criada: ${itemData.name}.`);
   }else{
    const itemData=buildCraftedItemData(config.craftKind,{name:config.name,quantity:config.quantity??1,summary:config.mass?'Cura em massa (esfera de 9 m).':undefined,price:cost});
    await actor.createEmbeddedDocuments('Item',[itemData]);
    createdNotes.push(`Item criado: ${itemData.name} (×${config.quantity??1}).`);
   }
  }
  if(success&&config.modKind==='ammo-1d12'){
   const itemData=buildCraftedItemData('ammo-1d12',{quantity:20});
   await actor.createEmbeddedDocuments('Item',[itemData]);
   createdNotes.push('20× Munição 1d12 criada.');
  }
  for(const n of createdNotes){messages.push(n);cardNotes.push(n);}
  const beforeMaterials=materials.map(row=>({_id:row._id,'system.equipment.quantity':actor.items.get(row._id).system.equipment.quantity}));
  if(materials.length)await actor.updateEmbeddedDocuments('Item',materials);
  if(meta.materials){state.projects??={};if(success)delete state.projects[item.id+':'+variant];else state.projects[item.id+':'+variant]=true;stateDirty=true;const projNote=success?'Projeto concluído.':'Projeto em andamento: próximas tentativas desta aplicação cobram somente 10% em materiais adicionais. Para abandonar o projeto, use Configurar.';messages.push(projNote);cardNotes.push(projNote);}
  try{await actor.update({'system.resources':resources,'system.currency':actor.system.currency-cost,...(stateDirty?{'flags.oprpg-native.professions':state}:{})});}
  catch(error){if(beforeMaterials.length)await actor.updateEmbeddedDocuments('Item',beforeMaterials);throw error;}
  if(cost){const costNote=`${cost.toLocaleString('pt-BR')} Bellys gastos${quote.discount?' · redução de '+quote.discount+'% na característica':''}${costMultiplier===100?' · tecnologia nova (×100)':''}.`;messages.push(costNote);cardNotes.push(costNote);}
  return {rolls,messages,cardNotes,amount,success,cost,checkDetail};
 });
 try{
  if(['repair','shipRepair','shipControl','shipDisaster','resinCoating','motherFlame','installCannon','shipService'].includes(action)&&options.ship?.type==='ship'){
   const naval=await import('./naval.mjs');
   if(action==='repair'&&result.success){
    if(options.ship.isOwner){await actorCommand(options.ship,()=>options.ship.update({'system.naval.parallelHP':result.amount}));const msg=`${options.ship.name}: ${result.amount} PV paralelos aplicados à estrutura.`;result.messages.push(msg);result.cardNotes.push(msg);}
    else{const msg=`${options.ship.name}: o Narrador aplica os ${result.amount} PV paralelos na embarcação.`;result.messages.push(msg);result.cardNotes.push(msg);}
   }else if(action==='shipRepair'){
    const rep=await naval.navalStructuralRepair(options.ship,{specialist:actor,points:Number(options.repairPoints??1),advanced:Boolean(config.advanced)});
    const msg=`${options.ship.name}: +${rep.healed} PV reparados (${rep.totalCost.toLocaleString('pt-BR')} ฿).`;result.messages.push(msg);result.cardNotes.push(msg);
   }else if(action==='resinCoating'){
    const bubble=await naval.applyShipResinCoating(options.ship,{botanist:actor});
    const msg=`${options.ship.name}: Bolha de Resina ativa (${bubble.hp}/${bubble.max} PV).`;result.messages.push(msg);result.cardNotes.push(msg);
   }else if(action==='motherFlame'){
    const rooms=clone(options.ship.system.structure?.roomList??[]);
    if(!rooms.some(r=>r.identifier==='centelha-de-mother-flame')){
     rooms.push({id:foundry.utils.randomID(),identifier:'centelha-de-mother-flame',name:'Centelha de Mother Flame',official:false,category:'Propulsão e Tecnologia',slots:5,countsTowardLimit:true,cost:50000000000,buildDays:30,weeklyUpkeep:0,upkeepPaid:true,quantity:1,description:'Reator lendário construído pelo Cientista.',benefit:'Comporta e recarrega 10 baterias grandes após 1 dia de viagem.',notes:''});
     await actorCommand(options.ship,()=>options.ship.update({'system.structure.roomList':rooms}));
    }
    const msg=`${options.ship.name}: Centelha de Mother Flame instalada (5 espaços · recarrega 10 baterias/dia).`;result.messages.push(msg);result.cardNotes.push(msg);
   }else if(action==='installCannon'&&config.cannonModel){
    const cannons=[...(options.ship.system.naval?.cannons??[]),{model:config.cannonModel,destroyed:false}];
    await actorCommand(options.ship,()=>options.ship.update({'system.naval.cannons':cannons}));
    const msg=`${options.ship.name}: canhão (${config.name}) instalado.`;result.messages.push(msg);result.cardNotes.push(msg);
   }else if(action==='shipControl'){
    if(config.controlAction==='rideCurrent')await naval.navalManoeuvre(options.ship,{action:'rideCurrent',steersmanConfirmed:true,helmsman:actor});
    else if(config.controlAction==='impulse')await naval.navalManoeuvre(options.ship,{action:'impulse',steersmanConfirmed:true,helmsman:actor});
    else if(config.controlAction==='surf')await naval.navalManoeuvre(options.ship,{action:'surf',steersmanConfirmed:true,helmsman:actor});
    const msg=`${options.ship.name}: ${config.name} executado.`;result.messages.push(msg);result.cardNotes.push(msg);
   }else if(action==='shipDisaster'){
    if(config.disasterAction==='instinctive')await naval.shipVoyageAction(options.ship,'instinctiveReaction');
    else if(config.disasterAction==='pressure')await naval.shipVoyageAction(options.ship,'pressureControl');
    else await naval.navalNavigationCheck(options.ship,{disaster:true,difficulty:Number(options.difficulty??15)});
    const msg=`${options.ship.name}: ${config.name} executado.`;result.messages.push(msg);result.cardNotes.push(msg);
   }else if(action==='shipService'){
    const msg=`${options.ship.name}: serviço naval (${item.name}) registrado.`;result.messages.push(msg);result.cardNotes.push(msg);
   }
  }else if(action==='resinCoating'&&target&&target.type!=='ship'&&target.isOwner){
   const hp=resinBubbleMaxHP(target);
   await target.createEmbeddedDocuments('ActiveEffect',[{name:'Bolha de Resina',img:item.img,system:{changes:[]},flags:{'oprpg-native':{resinCoating:{hp,max:hp,source:item.uuid}}}}]);
   const msg=`${target.name}: Bolha de Resina aplicada (${hp}/${hp} PV).`;result.messages.push(msg);result.cardNotes.push(msg);
  }
  if(needsTarget&&!config.shipTarget)for(const target of recipients){if(!target||target.type==='ship')continue;if(!target.isOwner){const msg=`${target.name}: o dono da ficha ou o Narrador aplica o resultado; você não possui permissão para alterar esta ficha.`;result.messages.push(msg);result.cardNotes.push(msg);continue;}await actorCommand(target,async()=>{
   const state=professionState(target),level=target.system.progression?.level??1;
   if(action==='treat'||action==='caloric'){
    const key=action==='treat'?'medicalHealing':'nutritionalPower',cap=Math.max(0,professionParameter(item,'cap',action==='treat'?20:2)*level),available=Math.max(0,cap-(state[key]??0)),amount=Math.min(available,result.amount);
    if(action==='treat'){const before=target.system.vitality.value;const healed=await healInside(target,amount);state[key]=(state[key]??0)+(healed?.deferred?amount:Math.max(0,target.system.vitality.value-before));}
    else {const actual=Math.min(amount,Math.max(0,target.system.power.max-target.system.power.value));await target.update({'system.power.value':target.system.power.value+actual});state[key]=(state[key]??0)+actual;}
    const limMsg=`${target.name}: limite restante ${Math.max(0,cap-(state[key]??0))}.`;result.messages.push(limMsg);result.cardNotes.push(limMsg);await target.update({'flags.oprpg-native.professions':state});
   }
   if(action==='meal'){
    const existing=professionBenefit(target,'chef-meal');if(existing)await existing.delete();
    const parameters=[...(item.effects??[])].flatMap(effect=>effect.flags?.['oprpg-native']?.classAutomation?.parameters??[]).filter(parameter=>['exhaustion','dailyHealing'].includes(parameter.key));
    await target.createEmbeddedDocuments('ActiveEffect',[{name:'Refeição do Chef',img:item.img,system:{changes:[]},flags:{'oprpg-native':{professionBenefit:{kind:'chef-meal',source:item.uuid},classAutomation:{style:'profession',identifier:'chef-meal',parameters,rules:[]}}}}]);const mealMsg=`${target.name}: Refeição do Chef ativa até o próximo descanso longo.`;result.messages.push(mealMsg);result.cardNotes.push(mealMsg);
   }
   if(action==='perfect'){
    const max=Math.min(3,Math.max(1,target.system.attributes.constitution.modifier));if((state.perfectUses??0)>=max)throw new Error('O alvo já gastou os usos de Preparo Perfeito.');
    if(options.choice==='exhaustion')await target.update({'system.exhaustion':Math.max(0,target.system.exhaustion-1)});
    else if(options.choice==='healing')await healInside(target,Math.max(0,professionParameter(item,'healing',5)*target.system.attributes.constitution.modifier));
    else await target.createEmbeddedDocuments('ActiveEffect',[{name:'Preparo Perfeito · Constituição',img:item.img,duration:{value:1,units:'minutes'},system:{changes:[]},flags:{'oprpg-native':{classAutomation:{style:'profession',identifier:'perfect',parameters:[],rules:[{kind:'saveAdvantage',key:'constitution',amount:1}]}}}}]);
    state.perfectUses=(state.perfectUses??0)+1;await target.update({'flags.oprpg-native.professions':state});
   }
   if(action==='paramedic'){
    await target.update({'system.vitality.temporary':Math.max(target.system.vitality.temporary,professionParameter(item,'temporary',50))});
    if(result.success&&!state.paramedic){await target.update({'system.vitalityState.dead':false});await healInside(target,Math.max(0,Math.floor(target.system.vitality.max*professionParameter(item,'healing',0.5))-target.system.vitality.value));await target.toggleStatusEffect('unconscious',{active:false});state.paramedic={expires:game.time.worldTime+60};await target.update({'flags.oprpg-native.professions':state});}
    const paraMsg='Remova manualmente somente condições não sustentadas por meios sobrenaturais.';result.messages.push(paraMsg);result.cardNotes.push(paraMsg);
   }
   if(action==='condition'){
    if(!['frightened','empowered','charmed','enraged'].includes(options.choice))throw new Error('Escolha uma condição válida.');await target.toggleStatusEffect(options.choice,{active:false});
   }
   if(config.allyHelp){
    state.perfectHelperBonus=professionParameter(item,'bonus',5);
    await target.update({'flags.oprpg-native.professions':state});
    const hMsg=`${target.name}: receberá +${state.perfectHelperBonus} no próximo teste de profissão.`;result.messages.push(hMsg);result.cardNotes.push(hMsg);
   }
   if(action==='mentalPoints'){
    const maxPts=Math.max(1,Number(target.system.attributes?.wisdom?.modifier??0));
    state.mentalPoints=maxPts;
    await target.update({'flags.oprpg-native.professions':state});
    const mpMsg=`${target.name}: ${maxPts} Ponto(s) Mental(is) concedidos até o próximo descanso longo.`;result.messages.push(mpMsg);result.cardNotes.push(mpMsg);
   }
   if(action==='genetic'){
    if(state.geneticTreatment)throw new Error(`${target.name} já recebeu Melhoria Genética.`);
    state.geneticTreatment=true;
    await target.update({'flags.oprpg-native.professions':state});
    await target.createEmbeddedDocuments('ActiveEffect',[{name:'Melhoria Genética',img:item.img,system:{changes:[]},flags:{'oprpg-native':{professionBenefit:{kind:'genetic',source:item.uuid}}}}]);
    const gMsg=`${target.name}: Melhoria Genética registrada.`;result.messages.push(gMsg);result.cardNotes.push(gMsg);
   }
   if(action==='cyborgize'){
    if(![...target.items].some(i=>i.system?.identifier==='cientista-raio-laser'))await target.createEmbeddedDocuments('Item',[clone(SCIENTIST_LASER_TECHNIQUE)]);
    const cMsg=`${target.name}: Ciborguização aplicada — técnica Raio Laser adicionada.`;result.messages.push(cMsg);result.cardNotes.push(cMsg);
   }
   if(action==='inspection'){
    if(!professionBenefit(target,'medical-inspection'))await target.createEmbeddedDocuments('ActiveEffect',[{name:'Inspeção Médica',img:item.img,system:{changes:[]},flags:{'oprpg-native':{professionBenefit:{kind:'medical-inspection',source:item.uuid}}}}]);
    const iMsg=`${target.name}: Inspeção Médica ativa (vantagem contra Envenenado, Letárgico, Queimado, Sangramento e doenças).`;result.messages.push(iMsg);result.cardNotes.push(iMsg);
   }
   if(action==='personalityCare'){
    if(!professionBenefit(target,'personality-care'))await target.createEmbeddedDocuments('ActiveEffect',[{name:'Aprimorar Personalidade',img:item.img,system:{changes:[]},flags:{'oprpg-native':{professionBenefit:{kind:'personality-care',source:item.uuid}}}}]);
    const pcMsg=`${target.name}: Aprimorar Personalidade ativo (+1 Singularidade Suave e Defeitos anulados).`;result.messages.push(pcMsg);result.cardNotes.push(pcMsg);
   }
   if(config.targetEffect==='demotivate'&&result.success){
    if((state.demotivateCooldownUntil??0)>game.time.worldTime)throw new Error(`${target.name} já foi afetado nas últimas 24 horas.`);
    state.demotivateCooldownUntil=game.time.worldTime+86400;
    await target.update({'flags.oprpg-native.professions':state});
    await target.createEmbeddedDocuments('ActiveEffect',[{name:'Discurso Desmotivacional',img:item.img,duration:{value:5,units:'minutes'},system:{changes:[]},flags:{'oprpg-native':{professionBenefit:{kind:'demotivate',source:item.uuid}}}}]);
    const dmMsg=`${target.name}: desvantagem em Testes de Atributo por 5 min (−1 cumulativo por falha).`;result.messages.push(dmMsg);result.cardNotes.push(dmMsg);
   }
   if(config.songId==='musica-do-heroi'){
    await target.createEmbeddedDocuments('ActiveEffect',[{name:'Música do Herói',img:item.img,duration:{value:1,units:'minutes'},system:{changes:[]},flags:{'oprpg-native':{professionBenefit:{kind:'hero-song',source:item.uuid}}}}]);
    const hsMsg=`${target.name}: imune a Amedrontado por 1 minuto.`;result.messages.push(hsMsg);result.cardNotes.push(hsMsg);
   }
  });}
 }catch(error){const errMsg='Aplicação no alvo pendente: '+error.message+' Os recursos já foram consumidos; não repita o uso para aplicar novamente.';result.messages.push(errMsg);result.cardNotes.push(errMsg);ui.notifications.warn(errMsg);}
 if(action==='song'){const songMsg=`Salvaguarda de Presença CD ${professionParameter(item,'save',8)} · alcance ${professionParameter(item,'range',15)} m. A mesa resolve quem foi afetado.`;result.messages.push(songMsg);result.cardNotes.push(songMsg);}
 let descriptionHTML=String(item.system.description??'').trim();
 if(typeof DOMParser!=='undefined'){try{const {enrichedItemDescription}=await import('./item-description.mjs');descriptionHTML=await enrichedItemDescription(item,{secrets:false});}catch{}}
 const cd=result.checkDetail;
 const rollCardSources=cd
  ?buildProfessionRollSources(actor,{attribute:cd.attribute,skillKey:cd.skillKey,modifier:cd.modifier,bonus:cd.bonus,difficulty:cd.difficulty,cost:result.cost})
  :(result.cost?[{value:`${Number(result.cost).toLocaleString('pt-BR')} ฿`,source:'Custo'}]:[]);
 const checkOutcome=cd?{
  difficulty:Number(cd.difficulty??0),
  success:Boolean(cd.success),
  forcedSuccess:Boolean(cd.forcedSuccess),
  minTenApplied:cd.adjustedTotal!==cd.rawTotal,
  advantage:Boolean(cd.advantage&&!cd.disadvantage),
  disadvantage:Boolean(cd.disadvantage&&!cd.advantage)
 }:null;
 const cardStatusNotes=result.cardNotes??[];
 const statusNotes=result.messages??[];
 const rollMeta=buildChatRollMeta({actor});
 const cardCategory=action==='treat'||action==='caloric'?'healing':'profession';
 const cardSubtitle=`PROFISSÃO: ${item.name}`;
 const noCritical=!cd||hasIndividuality(actor,'mediocre');
 let content;
 if(authorized){
  if(result.rolls.length){
   const primaryRollIndex=cd?cd.checkRollIndex:null;
   const primaryRolls=cd?[result.rolls[primaryRollIndex]??result.rolls.find(r=>r.dice?.some(d=>d.faces===20))??result.rolls[0]]:result.rolls;
   const summary=extractRollSummary(primaryRolls,{
    totalOverride:cd?cd.adjustedTotal:null,
    naturalOverride:cd?cd.natural:null,
    advantage:Boolean(cd?.advantage),
    disadvantage:Boolean(cd?.disadvantage),
    noCritical
   });
   content=renderNauticalRollCardHTML({
    actorId:rollMeta.actorId,
    actorName:actor.name,
    actorImg:actor.img,
    rollerId:rollMeta.userId,
    rollerName:rollMeta.userName,
    rollerColor:rollMeta.userColor,
    category:cardCategory,
    subtitle:cardSubtitle,
    ...summary,
    checkOutcome,
    statusNotes:cardStatusNotes,
    sourceSections:[{heading:'Detalhes da Profissão',rows:rollCardSources,notes:cardStatusNotes}],
    descriptionHTML
   });
  }else{
   content=`<article class="op-info-chat"><header><img src="${item.img}" alt=""><h3>${foundry.utils.escapeHTML(item.name)}</h3></header><p>${result.messages.map(message=>foundry.utils.escapeHTML(message)).join('<br>')||'Aplicação conforme a descrição.'}</p><details><summary>Descrição</summary>${descriptionHTML}</details></article>`;
  }
  const data={
   speaker:ChatMessage.getSpeaker({actor}),
   content,
   rolls:result.rolls,
   flags:{
    'oprpg-native':{
     actorUUID:actor.uuid,
     itemUUID:item.uuid,
     meta:rollMeta,
     rollCard:{
      category:cardCategory,
      subtitle:cardSubtitle,
      title:item.name,
      itemUUID:item.uuid,
      actorId:rollMeta.actorId,
      actorName:actor.name,
      actorImg:actor.img,
      rollerId:rollMeta.userId,
      rollerName:rollMeta.userName,
      rollerColor:rollMeta.userColor,
      primaryRollIndex:cd?cd.checkRollIndex:null,
      totalOverride:cd?cd.adjustedTotal:null,
      naturalOverride:cd?cd.natural:null,
      advantage:Boolean(cd?.advantage),
      disadvantage:Boolean(cd?.disadvantage),
      noCritical,
      checkOutcome,
      sourcesHeading:'Detalhes da Profissão',
      sources:rollCardSources,
      sourceNotes:cardStatusNotes,
      statusNotes:cardStatusNotes,
      descriptionHTML
     }
    }
   }
  };
  ChatMessage.applyMode(data);
  try{await createAuthorizedChatMessage(data,{actor});}catch(error){ui.notifications.warn('Uso concluído; não foi possível enviar o resultado ao chat.');console.error('OP RPG · profissão',error);}
 }else{
  const esc=value=>foundry.utils.escapeHTML(String(value??''));
  const plainText=statusNotes.join(' · ')||'Aplicação registrada.';
  const nativeData=result.rolls.length
   ?{speaker:ChatMessage.getSpeaker({actor}),flavor:`${item.name} · ${plainText}`,content:String(result.rolls[0]?.total??''),rolls:result.rolls}
   :{speaker:ChatMessage.getSpeaker({actor}),content:`<p><strong>${esc(item.name)}</strong>: ${esc(plainText)}</p>`};
  ChatMessage.applyMode(nativeData);
  try{await ChatMessage.create(nativeData);}catch(error){ui.notifications.warn('Uso concluído; não foi possível enviar o resultado ao chat.');console.error('OP RPG · profissão',error);}
 }
 return result;
}
export async function professionTimeInside(actor){
 const state=professionState(actor);if(!state.paramedic||state.paramedic.expires>game.time.worldTime||state.paramedic.collapsed)return;
 state.paramedic.collapsed=true;await actor.update({...(!actor.system.vitalityState.dead?{'system.vitality.value':1}:{}),'flags.oprpg-native.professions':state});if(!actor.system.vitalityState.dead)await actor.toggleStatusEffect('unconscious',{active:true});
}
export async function clearProfessionRestInside(actor){
 const effects=actor.effects.filter(effect=>effect.flags?.['oprpg-native']?.professionBenefit?.kind==='chef-meal');if(effects.length)await actor.deleteEmbeddedDocuments('ActiveEffect',effects.map(effect=>effect.id));
 const state=professionState(actor),keep={};
 for(const key of ['chefNutritionReadyAt','projects','retries','companion','forgePoints','bladesForged','forgeRankAwarded','markedTargets','geneticTreatment','popGreenCount','solucionadorProgress','spyGadgetFunctions','robotUuid','demotivateCooldownUntil'])if(state[key]!==undefined)keep[key]=state[key];
 await actor.update({'flags.oprpg-native.professions':keep});
 if(state.companion?.actorUuid&&typeof fromUuid==='function'){
  try{const pet=await fromUuid(state.companion.actorUuid);if(pet?.isOwner&&pet.system?.vitality?.max>0)await pet.update({'system.vitality.value':pet.system.vitality.max});}catch{}
 }
}
