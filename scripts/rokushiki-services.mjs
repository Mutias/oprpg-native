import {hasIndividuality} from './individuality-rules.mjs';
import {classParameter} from './class-effects.mjs';
import {actorCommand,healInside} from './services.mjs';
import {isTekkai,isKamie,rokushikiLevel,rokushikiItem,rokushikiLearned,rokushikiPrimary,rokushikiSpecializations,rokushikiFreeCore,rokushikiEffect,rokushikiDC} from './rokushiki-rules.mjs';
import {activationPlan,combatContext} from './combat-rules.mjs';
import {timedBoundary} from './lifecycle.mjs';
import {deliverActivityCard} from './activity-chat.mjs';
import {postNauticalNotice} from './nautical-chat-card.mjs';
import {consumeSheetRollToken,issueSheetRollToken} from './chat-auth.mjs';
import {attackResult,SKILLS} from './engine.mjs';
import {activeItemRules} from './item-rules.mjs';

export function rokushikiResource(resources,key,name,max,{gain=0,spend=0,empty=false}={}){
 let row=resources.find(resource=>resource.id==='rokushiki:'+key);
 if(!row){row={id:'rokushiki:'+key,name,value:empty?0:max,max,recovery:'long',recoveryAmount:empty?0:null,source:'rokushiki'};resources.push(row);}
 row.value=Math.min(max,row.value+(empty?0:Math.max(0,max-row.max))+gain);row.max=max;
 if(row.value<spend)throw new Error(`${name}: precisa de ${spend}; restam ${row.value}.`);
 row.value-=spend;return row;
}
export function rokushikiEffectData(actor,kind,{name=kind,seconds=6,boundary=null,...data}={}){
 const combat=game.combat;
 const timer=seconds>0?{
  until:game.time.worldTime+seconds,
  ...(combat?.started?{combat:combat.id,endRound:combat.round+Math.ceil(seconds/6),endTurn:combat.turn}:{})
 }:{};
 return {
  name,img:'systems/oprpg-native/ui/official/classes/rokushiki.webp',system:{changes:[]},
  duration:{value:seconds||null,units:'seconds'},start:foundry.documents.ActiveEffect.getEffectStart(),
  flags:{'oprpg-native':{rokushiki:{kind,...timer,...(boundary?{boundary}:{}),...data}}}
 };
}
export function rokushikiLearningSkills(actor){
 const granted=new Set(actor.system.progression.receipts.flatMap(receipt=>receipt.benefits).filter(b=>b.kind==='skill').map(b=>b.key));
 const rules=activeItemRules(actor.system,[...actor.items]).filter(rule=>rule.source!=='Rokushiki');
 const source=actor.toObject().system.skills;
 return Object.keys(SKILLS).filter(key=>!['haki','supernatural'].includes(key)&&!source[key].proficient&&!granted.has(key)&&!rules.some(rule=>rule.kind==='skillProficiency'&&rule.key===key||rule.kind==='attributeProficiency'&&rule.key===SKILLS[key].attribute));
}
export function rokushikiPlan(item,activity,resolution,resources,options={},targetUUID=null){
 const actor=item.actor,level=rokushikiLevel(actor.system),own=rokushikiItem(item),components=[];
 let freePower=false,extraCost=0,advantage=false,native=false;
 if(own){
  const variant=activity.rokushikiVariant??'primary',id=item.system.identifier;
  const trained=isTekkai(item)&&item.flags['oprpg-native'].fromTraining&&variant==='primary';
  if(!trained&&level<item.system.levelRequirement||variant==='madara'&&level<12)throw new Error('Nível de Rokushiki insuficiente para esta atividade.');
  if(item.flags['oprpg-native'].rokushikiCore&&variant!=='primary'&&!rokushikiSpecializations(actor.system).includes(id))throw new Error('Escolha a especialização desta habilidade ao subir de nível. A versão normal continua disponível.');
  native=options.mastered!==false&&rokushikiFreeCore(actor,item)&&level<10;
  freePower=level>=19||options.mastered!==false&&rokushikiFreeCore(actor,item);
  if(native){
   activity={...activity,...item.system.activity,attribute:rokushikiPrimary(actor.system),rokushikiVariant:'primary'};
   resolution={...item.system.resolution,...item.flags['oprpg-native'].rokushikiProfiles?.primary?.resolution,saveDC:rokushikiDC(actor)};
  }
  if(options.assassin&&item.type==='technique'&&resolution.kind==='attack'&&!resolution.autoHit&&!native){
   if(!rokushikiLearned(actor,'tecnica-assassina'))throw new Error('Aprenda Técnica Assassina em Arma Viva.');
   resolution={...resolution,criticalThreshold:Math.min(resolution.criticalThreshold??20,18)};extraCost=level>=19?0:1;
  }
  resolution={...resolution,rokushiki:true,rokushikiNative:native};
  if(level>=15&&!options.prepare&&['technique','auxiliary'].includes(item.type))rokushikiResource(resources,'pr','Pontos de Rokushiki',Math.floor(level/2),{gain:1,empty:true});
 }
 if(isTekkai(item)){
  const choice=options.temporaryChoice??'replace';
  if(!['keep','replace'].includes(choice))throw new Error('Escolha manter ou substituir os PV Temporários.');
  resolution={...resolution,rokushikiTemporaryChoice:choice};
 }
 components.push(...rokushikiDamageComponents(item,resolution,{targetUUID,native}));
 if(item.type==='weapon'&&!native&&rokushikiEffect(actor,'analysis')?.flags['oprpg-native'].rokushiki.targetUUID===targetUUID&&targetUUID)advantage=true;
 if(item.type==='weapon'){const soru=rokushikiEffect(actor,'soru');advantage||=Boolean(soru&&!soru.flags['oprpg-native'].rokushiki.attackUsed);}
 if(own)activity={...activity,rokushikiFree:freePower};
 return {activity,resolution,resources,freePower,extraCost,advantage,components,native};
}
async function replaceEffectInside(actor,kind,data){
 const old=actor.effects.filter(effect=>effect.flags?.['oprpg-native']?.rokushiki?.kind===kind);
 const created=await actor.createEmbeddedDocuments('ActiveEffect',[data]);
 if(old.length)await actor.deleteEmbeddedDocuments('ActiveEffect',old.map(effect=>effect.id));
 return created[0];
}
export async function rokushikiActivityEffect(item,operation){
 const actor=item.actor,id=item.system.identifier,core=item.flags?.['oprpg-native']?.rokushikiCore;
 if(item.type==='weapon'){
  const soru=rokushikiEffect(actor,'soru');if(soru)await soru.update({'flags.oprpg-native.rokushiki.attackUsed':true});
 }
 if(!rokushikiItem(item)&&!isTekkai(item)&&!isKamie(item))return;
 const variant=operation.activity.rokushikiVariant??'primary',start=timedBoundary(game.combat,actor,{point:'start'});
 if(id==='soru'||id==='kamisori'){
  const specialized=!operation.resolution.rokushikiNative&&rokushikiSpecializations(actor.system).includes('soru');
  await replaceEffectInside(actor,'soru',rokushikiEffectData(actor,'soru',{name:item.name+' · próximo ataque com vantagem',boundary:start,meters:id==='kamisori'?6:specialized?12:6}));
 }
 if(id==='geppo'||id==='kamisori'){
  const moon=core==='geppo'&&!operation.resolution.rokushikiNative&&rokushikiSpecializations(actor.system).includes('geppo');
  await replaceEffectInside(actor,'geppo',rokushikiEffectData(actor,'geppo',{name:moon?'Geppo: Moon · voo':'Geppo · voo',seconds:moon?300:6,boundary:moon?null:start,moon}));
 }
 if(isKamie(item))await replaceEffectInside(actor,'kamie',rokushikiEffectData(actor,'kamie',{name:variant==='slime'?'Kamie: Slime':item.name,boundary:variant==='slime'?timedBoundary(game.combat,actor,{point:'end',next:false}):start}));
 if(isTekkai(item)){
  const existing=actor.system.vitality.temporary,keep=operation.resolution.rokushikiTemporaryChoice==='keep'&&existing>0;
  if(!keep){
   const roll=await new Roll('6d10').evaluate(),kenpo=variant==='kenpo';
   // O mestre verifica a origem dos PVT em updateActor. A proteção já precisa existir.
   await replaceEffectInside(actor,'tekkai',rokushikiEffectData(actor,'tekkai',{name:'Tekkai · PV Temporários físicos',boundary:start,kenpo}));
   await actor.update({'system.vitality.temporary':kenpo?Math.floor(roll.total/2):roll.total,'flags.oprpg-native.temporarySource':'rokushiki:tekkai'});
   try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:kenpo?'Tekkai Kenpo · metade dos PV Temporários rolados':'Tekkai · PV Temporários físicos'});}catch{}
  }
  if(variant!=='kenpo')await replaceEffectInside(actor,'immobile',rokushikiEffectData(actor,'immobile',{name:'Tekkai · movimento zero',seconds:12,boundary:timedBoundary(game.combat,actor,{point:'end'})}));
 }
 if(id==='zanshin')await replaceEffectInside(actor,'afterimage',rokushikiEffectData(actor,'afterimage',{name:'Zanshin · imagem residual',seconds:600}));
 if(id==='tekkai-utsugi')await replaceEffectInside(actor,'utsugi',rokushikiEffectData(actor,'utsugi',{name:'Tekkai Utsugi · devolver próximo ataque corpo a corpo',boundary:start}));
}
export async function rokushikiDamageInside(actor,damage){
 if(damage<=0)return;
 const ends=actor.effects.filter(effect=>['kamie','sleep'].includes(effect.flags?.['oprpg-native']?.rokushiki?.kind));
 if(ends.length)await actor.deleteEmbeddedDocuments('ActiveEffect',ends.map(effect=>effect.id));
 const geppo=rokushikiEffect(actor,'geppo');if(!geppo)return;
 const moon=geppo.flags['oprpg-native'].rokushiki.moon,dc=17-actor.system.attributes.constitution.modifier;
 const {savingThrowInside}=await import('./target-resolution.mjs');
 const result=await savingThrowInside(actor,'constitution',dc,{advantage:moon});
 if(!result.success){await actor.deleteEmbeddedDocuments('ActiveEffect',[geppo.id]);ui.notifications.warn(actor.name+': Geppo encerrado. O Narrador resolve a queda no mapa.');}
}
export async function clearRokushikiRestInside(actor){
 if(!rokushikiLevel(actor.system))return;
 const ids=actor.effects.filter(effect=>['learning','tekkai','immobile','soru','geppo','kamie','movement'].includes(effect.flags?.['oprpg-native']?.rokushiki?.kind)).map(effect=>effect.id);
 if(ids.length)await actor.deleteEmbeddedDocuments('ActiveEffect',ids);
 const resources=structuredClone(actor.system.resources),pr=resources.find(row=>row.id==='rokushiki:pr');if(pr)pr.value=0;
 await actor.update({'system.resources':resources,...(actor.getFlag('oprpg-native','temporarySource')==='rokushiki:tekkai'?{'system.vitality.temporary':0,'flags.oprpg-native.temporarySource':null}:{})});
}
export async function applyRokushikiTarget(item,operation,target,{hit,success,secondaryPassed}){
 if(!hit)return;
 const source=operation.resolution,id=item.system.identifier;
 let data=null;
 if(source.rokushikiCondition&&!success){
  const sleep=source.rokushikiSleep;
  data=rokushikiEffectData(target,sleep?'sleep':'incapacitated',{name:'Ataques Incapacitantes · '+({blinded:'Cego',deaf:'Surdo',mute:'Sem conseguir falar',unconscious:'Inconsciente'})[source.rokushikiCondition],seconds:sleep?600:0,saveDC:source.saveDC,sourceUUID:item.actor.uuid});
  if(source.rokushikiCondition!=='mute')data.statuses=[source.rokushikiCondition];
 }
 if(source.rokushiki&&id==='shugan')data=rokushikiEffectData(target,'shugan',{name:'Shugan · Constituição ou 6d8 Verdadeiro no fim do turno',seconds:60,saveDC:source.saveDC,sourceUUID:item.actor.uuid});
 if(source.rokushiki&&id==='shigan-oren'&&!secondaryPassed)data=rokushikiEffectData(target,'oren',{name:'Shigan · sem reações; escolher movimento, ação ou bônus',boundary:timedBoundary(game.combat,target,{point:'end'})});
 if(data)await replaceEffectInside(target,data.flags['oprpg-native'].rokushiki.kind,data);
}
export async function rokushikiTargetTurnInside(actor,epoch){
 const {savingThrowInside}=await import('./target-resolution.mjs');
 const {damageInside}=await import('./services.mjs');
 for(const effect of [...actor.effects]){
  const data=effect.flags?.['oprpg-native']?.rokushiki;
  if(!['shugan','incapacitated'].includes(data?.kind)||data.lastEnd===epoch)continue;
  await effect.update({'flags.oprpg-native.rokushiki.lastEnd':epoch});
  if(data.skipEnd){await effect.update({'flags.oprpg-native.rokushiki.skipEnd':false});continue;}
  const save=await savingThrowInside(actor,'constitution',data.saveDC);
  if(save.success&&data.kind==='incapacitated'){await actor.deleteEmbeddedDocuments('ActiveEffect',[effect.id]);continue;}
  if(!save.success&&data.kind==='shugan'){
   const roll=await new Roll('6d8').evaluate();
   await damageInside(actor,{components:[{type:'true',amount:roll.total}],requestId:effect.id+':'+epoch});
   try{await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:'Shugan · dano Verdadeiro'});}catch{}
  }
 }
}
export async function rokushikiTurnInside(actor,epoch){
 if(rokushikiLevel(actor.system)<11||actor.system.vitality.value<=0||actor.system.vitality.value>actor.system.vitality.max/2||actor.system.exhaustion>0)return {recovered:false};
 if(actor.getFlag('oprpg-native','rokushikiRegen')===epoch)return {duplicate:true};
 await actor.update({'flags.oprpg-native.rokushikiRegen':epoch,'system.power.value':Math.min(actor.system.power.max,actor.system.power.value+2)});
 if(!actor.statuses.has('suffocated'))await healInside(actor,Math.max(0,20+actor.system.attributes.constitution.modifier));
 return {recovered:true};
}
export function performRokushiki(actor,action,{skills=[],targetUUID=null,mode='',status='blinded',rollKind='save',attribute='strength',requestId=foundry.utils.randomID(),sheetToken=null}={}){
 const authorized=consumeSheetRollToken(sheetToken);
 return actorCommand(actor,async()=>{
  if(!actor.isOwner)throw new Error('Escolha uma ficha sob seu controle.');
  const shugan=rokushikiEffect(actor,'shugan'),sleep=rokushikiEffect(actor,'sleep');
  if(action==='contain-wound'){
   if(!shugan)throw new Error('Não há ferimento de Shugan ativo.');
   await shugan.update({'flags.oprpg-native.rokushiki.skipEnd':true});return {contained:true};
  }
  if(action==='wake'){
   if(!sleep)throw new Error('Não há sono de Ataques Incapacitantes ativo.');
   await actor.deleteEmbeddedDocuments('ActiveEffect',[sleep.id]);return {awakened:true};
  }
  if(action==='treat-wound'){
   const doctor=await fromUuid(targetUUID??'');
   if(!shugan||doctor?.documentName!=='Actor'||!doctor.isOwner||doctor.type==='ship')throw new Error('Escolha uma ficha de médico sob seu controle.');
   const message=await doctor.rollAttribute('wisdom',{sheetToken:authorized?issueSheetRollToken():null}),success=message.rolls[0]?.total>=18;
   if(success)await actor.deleteEmbeddedDocuments('ActiveEffect',[shugan.id]);return {success};
  }
  if(!rokushikiLevel(actor.system))throw new Error('Adquira Rokushiki para usar suas características.');
  const previous=actor.getFlag('oprpg-native','operations')??[];
  if(previous.includes(requestId))return {duplicate:true};
  const level=rokushikiLevel(actor.system),resources=structuredClone(actor.system.resources),updates={},effects=[];
  const context=combatContext(game.combat,actor);
  let message='',operation=null,item=null,roll=null;
  const spend=(key,name,max)=>rokushikiResource(resources,key,name,max,{spend:1});
  if(action==='learning'){
   if(rokushikiEffect(actor,'learning'))throw new Error('Aprendizado Rápido mantém as perícias escolhidas até o próximo descanso longo.');
   const eligible=rokushikiLearningSkills(actor);
   if(level<2||skills.length!==2||new Set(skills).size!==2||skills.some(key=>!eligible.includes(key)))throw new Error('Escolha duas perícias diferentes sem proficiência, exceto Haki e Sobrenatural.');
   effects.push(['learning',rokushikiEffectData(actor,'learning',{name:'Aprendizado Rápido · '+skills.map(key=>SKILLS[key].label).join(', '),seconds:0,skills})]);
   message='Perícias escolhidas até o próximo descanso longo.';
  }else if(action==='learning-success'){
   if(level<10||!rokushikiEffect(actor,'learning')?.flags['oprpg-native'].rokushiki.skills.includes(mode))throw new Error('Escolha uma perícia de Aprendizado Rápido.');
   spend('learning','Aprendizado Rápido · sucessos',3);message=SKILLS[mode].label+': sucesso automático.';
  }else if(action==='folego'){
   if(!rokushikiLearned(actor,'folego-treinado'))throw new Error('Aprenda Fôlego Treinado em Arma Viva.');
   const cost=level>=19?0:6;if(actor.system.power.value<cost)throw new Error('Fôlego Treinado: PP insuficientes.');
   updates['system.power.value']=actor.system.power.value-cost;updates['system.exhaustion']=Math.max(0,actor.system.exhaustion-1);message=`Fôlego Treinado: −1 exaustão, ${cost} PP.`;
  }else if(action==='analysis'){
   const target=await fromUuid(targetUUID??'');
   if(level<14||target?.documentName!=='Actor'||target.type==='ship'||target.uuid===actor.uuid||!target.testUserPermission(game.user,'OBSERVER'))throw new Error('Escolha uma criatura visível para analisar.');
   if(context?.trackActions&&(!context.isOwnTurn||actor.system.combat.state.ownEpoch===context.ownEpoch&&actor.system.combat.state.bonusUsed))throw new Error('Análise Aprofundada exige uma ação bônus disponível no seu turno.');
   spend('analysis','Análise Aprofundada',1);
   updates['system.combat.state']=activationPlan(actor.system.combat.state,{context,category:'feature',activation:'bonus'}).state;
   effects.push(['analysis',rokushikiEffectData(actor,'analysis',{name:'Análise Aprofundada · '+target.name,seconds:86400,targetUUID})]);message='Alvo analisado por 24 horas.';
  }else if(action==='force'){
   if(level<14||!rokushikiEffect(actor,'analysis')||!['success','failure'].includes(mode))throw new Error('Analise uma criatura e escolha sucesso ou falha.');
   spend('force','Análise · resultados impostos',3);message='Análise Aprofundada: '+(mode==='success'?'sucesso':'falha')+' imposto em teste ou salvaguarda entre você e a criatura analisada. A mesa aplica o resultado.';
  }else if(action==='points'){
   if(level<15||!['attack','movement','heal'].includes(mode))throw new Error('Escolha um uso de Pontos de Rokushiki disponível a partir do nível 15.');
   if(mode==='heal'&&(actor.statuses.has('suffocated')||actor.system.vitalityState.dead))throw new Error('A condição atual impede recuperar PV. Os PR foram mantidos.');
   if(mode==='attack'){
    const budget=actor.system.combat.state;
    if(!context?.isOwnTurn||budget.ownEpoch!==context.ownEpoch||!budget.actionUsed||!Number.isInteger(budget.attacksRemaining))throw new Error('Use a ação Atacar no seu turno antes de comprar o ataque adicional.');
    updates['system.combat.state.attacksRemaining']=budget.attacksRemaining+1;
   }
   rokushikiResource(resources,'pr','Pontos de Rokushiki',Math.floor(level/2),{spend:mode==='movement'?1:2,empty:true});
   if(mode==='movement')effects.push(['movement',rokushikiEffectData(actor,'movement',{name:'PR · movimento dobrado',boundary:timedBoundary(game.combat,actor,{point:'end',next:false})})]);
   if(mode==='heal')message='Pontos de Rokushiki: recuperar 30 PV.';
   if(mode==='attack')message='Pontos de Rokushiki: um ataque comum adicional. Use o cartão normal da arma.';
  }else if(action==='shadows'){
   if(level<10)throw new Error('Caminho das Sombras Supremo exige Rokushiki 10.');
   const old=rokushikiEffect(actor,'shadows');if(old){await actor.deleteEmbeddedDocuments('ActiveEffect',[old.id]);return {ended:true};}
   const data=rokushikiEffectData(actor,'shadows',{name:'Caminho das Sombras · invisível',seconds:0});data.statuses=['invisible'];effects.push(['shadows',data]);message='Invisibilidade ativada. Encerre pelo mesmo controle ao se aproximar de inimigos.';
  }else if(action==='incapacitate'){
   if(level<2||!['blinded','deaf','mute','unconscious'].includes(status)||status==='unconscious'&&level<5)throw new Error('Condição indisponível neste nível de Rokushiki.');
   const supreme=mode==='supreme';if(supreme&&(level<10||status!=='unconscious'))throw new Error('A forma suprema exige Rokushiki 10 e causa Inconsciente.');
   item=actor.items.find(i=>rokushikiItem(i)&&i.system.identifier==='taticas');
   operation={activity:{activation:'reaction',attribute:rokushikiPrimary(actor.system),powerCost:0,damageFormula:'',range:'Criatura do ataque comum corpo a corpo'},resolution:{kind:supreme?'utility':'save',saveAttribute:'constitution',saveDC:rokushikiDC(actor),onSave:'none',rokushikiCondition:status,rokushikiSleep:status==='unconscious'}};
  }else if(action==='six-reroll'||action.startsWith('perfect')){
   if(action==='six-reroll')spend('six','6 Habilidades · repetir salvaguarda',3);
   else{if(level<5)throw new Error('Resposta Perfeita exige Rokushiki 5.');spend('perfect','Resposta Perfeita',actor.system.proficiency.bonus);}
   if(action==='perfect-damage'||action==='perfect-attack'){
    operation=structuredClone(actor.getFlag('oprpg-native','lastActivity'));item=operation?.itemUUID?await fromUuid(operation.itemUUID):null;
    if(item?.actor?.uuid!==actor.uuid||item.type!=='weapon'||!operation.attack||operation.prepared)throw new Error('Execute primeiro o ataque comum que deseja modificar.');
    if(action==='perfect-damage'&&(operation.attack.hit!==true||operation.attack.critical||operation.resolution.rokushikiDoubleDice))throw new Error('Escolha um ataque comum que acertou sem crítico e ainda não teve os dados dobrados.');
    if(action==='perfect-attack'&&(operation.attack.hit!==false||operation.rokushikiPerfectReroll))throw new Error('Resposta Perfeita exige um ataque comum que errou e ainda não foi repetido.');
    if(action==='perfect-damage'){operation.resolution.rokushikiDoubleDice=true;message='Resposta Perfeita · dados dobrados, sem transformar em crítico.';}
    else{
     const formula=operation.attackFormula??`1d20 + ${operation.attack.total-operation.attack.natural}`;
     roll=await new Roll(formula.replace(/\b(?:1|2)d20(?:kh|kl)?(?:1)?\b/,operation.attackDisadvantage?'1d20':'2d20kh')).evaluate();
     const natural=roll.dice.find(die=>die.faces===20).results.find(result=>result.active!==false&&!result.discarded).result;
     operation.attack=attackResult({noCritical:hasIndividuality(actor,'mediocre'),natural,total:roll.total,targetCR:operation.attack.targetCR,criticalThreshold:operation.resolution.criticalThreshold});operation.attackFormula=roll.formula;operation.rokushikiPerfectReroll=true;
    }
   }else if(action==='six-reroll'||action==='perfect-reroll'){
    if(!['save','attribute','skill'].includes(rollKind)||action==='six-reroll'&&rollKind!=='save'||!(rollKind==='skill'?SKILLS[attribute]:actor.system.attributes[attribute]))throw new Error('Escolha um teste ou salvaguarda válido.');
   }else if(action==='perfect-reaction'){
    const round=context?`${context.encounter}:${context.round}`:null;
    if(round&&actor.getFlag('oprpg-native','rokushikiPerfectReactionRound')===round)throw new Error('Só é possível ignorar uma reação por rodada com Resposta Perfeita.');
    if(round)updates['flags.oprpg-native.rokushikiPerfectReactionRound']=round;
    message='Resposta Perfeita: ignorar os efeitos da reação recebida. A mesa controla a reação da criatura.';
   }
   else if(action==='perfect-condition')message='Resposta Perfeita: a criatura responsável, a até 1,5 m, recebe a mesma condição. Aplique a condição na ficha dela.';
   else if(action==='perfect-vanish'){
    item=actor.items.find(i=>rokushikiItem(i)&&i.system.identifier==='resposta-perfeita');
    operation={activity:{activation:'other',attribute:rokushikiPrimary(actor.system),damageFormula:'',range:'Criatura que o viu'},resolution:{kind:'save',saveAttribute:'dexterity',saveDC:rokushikiDC(actor),onSave:'none'}};
   }else throw new Error('Opção de Resposta Perfeita desconhecida.');
  }else if(action==='regenerate'){
   if(context)throw new Error('Em combate, Estratégia de Batalha é aplicada automaticamente no início do turno.');
   return rokushikiTurnInside(actor,`time:${game.time.worldTime}`);
  }
  else throw new Error('Operação de Rokushiki desconhecida.');
  if(operation){
   if(!item)throw new Error('Adicione a característica correspondente à ficha.');
   operation={name:item.name,requestId,itemUUID:item.uuid,activityId:'primary',extraDamageComponents:[],...operation};updates['flags.oprpg-native.lastActivity']=operation;
  }
  const old=actor.effects.filter(effect=>effects.some(([kind])=>effect.flags?.['oprpg-native']?.rokushiki?.kind===kind)),created=[];
  try{
   if(effects.length)created.push(...await actor.createEmbeddedDocuments('ActiveEffect',effects.map(([,data])=>data)));
   await actor.update({...updates,'system.resources':resources,'flags.oprpg-native.operations':[...previous,requestId].slice(-128)});
  }catch(error){if(created.length)await actor.deleteEmbeddedDocuments('ActiveEffect',created.map(effect=>effect.id));throw error;}
  try{
   if(old.length)await actor.deleteEmbeddedDocuments('ActiveEffect',old.map(effect=>effect.id));
   if(action==='points'&&mode==='heal')await healInside(actor,30);
   if(action==='six-reroll'||action==='perfect-reroll')return await (rollKind==='skill'?actor.rollSkill(attribute,{advantage:true,sheetToken:authorized?issueSheetRollToken():null}):actor.rollAttribute(attribute,{save:rollKind==='save',advantage:action!=='six-reroll',sheetToken:authorized?issueSheetRollToken():null}));
   if(operation){await deliverActivityCard(item,{operation,cost:{cost:0},roll,sheetToken:authorized?issueSheetRollToken():null});return {operation,roll};}
   await postNauticalNotice(actor,{title:'Rokushiki',text:message||'Efeito aplicado.',category:'feature'});
   return {committed:true,action};
  }catch(error){ui.notifications.warn('Rokushiki: recursos já aplicados. '+error.message);return {committed:true,deliveryError:error.message,operation};}
 });
}

export function rokushikiDamageComponents(item,resolution,{targetUUID=null,native=false}={}){
 const actor=item.actor,components=[];if(!actor)return components;
 const analysis=rokushikiEffect(actor,'analysis')?.flags['oprpg-native'].rokushiki;
 if(targetUUID&&analysis?.targetUUID===targetUUID&&resolution.kind==='attack'&&['weapon','technique'].includes(item.type)&&!native){
  components.push({formula:classParameter(actor,'rokushiki','analise-aprofundada','damage','3d8'),type:resolution.damageType,label:'Análise Aprofundada'});
 }
 if(item.type==='weapon'){
  const tekkai=rokushikiEffect(actor,'tekkai');
  const unarmed=(item.system.tags?.includes('weaponCategory:unarmed')||/corporal|desarmad|chute-black-leg/.test(item.system.identifier))&&!item.system.weapon?.normalRange;
  if(tekkai?.flags['oprpg-native'].rokushiki.kenpo&&actor.getFlag('oprpg-native','temporarySource')==='rokushiki:tekkai'&&actor.system.vitality.temporary>0&&unarmed)components.push({formula:classParameter(actor,'rokushiki','tekkai','kenpo','1d8'),type:resolution.damageType,label:'Tekkai Kenpo'});
 }
 return components;
}
