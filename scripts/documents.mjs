import {applySaveEffects} from './technique-effects.mjs';
import {integrateAttributeAdvancements} from './attribute-advancement.mjs';
import {consumeSheetRollToken,createAuthorizedChatMessage,sendAuthorizedRollMessage} from './chat-auth.mjs';
import {basicAidChanges} from './basic-rules.mjs';
import {hakiEnabled,hakiEffect,hakiParameter} from './haki-rules.mjs';
import {cyborgState} from './cyborg-rules.mjs';
import {hasIndividuality,individualityImmunities,individualityRollModifiers,individualityRestProfile,individualityEffect} from './individuality-rules.mjs';
import {defenseProfile} from './defense.mjs';
import {cyborgFuelChanges,cyborgHealthChanges} from './cyborg-services.mjs';
import {guerrilheiroEffect} from './guerrilheiro-rules.mjs';
import {blacklegPactBonus} from './blackleg-rules.mjs';
import {replaceManagedFlags} from './flag-updates.mjs';
import {karateEffect} from './karate-rules.mjs';
import {rollAliases} from './damage-formula.mjs';
import {itemRuleAdvantage,activeItemRules} from "./item-rules.mjs";
import {hasLearnedTraining} from './training-catalog-rules.mjs';
import {proficiencyFactor,underwaterContext} from './mechanics.mjs';
import {combatContext} from './combat-rules.mjs';
import {applicableLeaderAura} from './auras.mjs';
import {ATTRIBUTES,attributeModifier,proficiencyBonus,d20Formula} from "./rules.mjs";
import {SKILLS,skillAttribute} from "./engine.mjs";
import {conditionSet,conditionModifiers} from "./conditions.mjs";
import {actorNumbers} from "./actor-numbers.mjs";
import {limitResourceChanges,boundPreparedResources} from './resource-limits.mjs';
import {recalculateShipStructure} from './naval.mjs';
import {atiradorReliableTalent} from './atirador-rules.mjs';
import {samuraiTotalConcentrationActive} from './samurai-rules.mjs';
import {masteryStatuses} from './mastery-expanded-rules.mjs';
import {masteryEffect} from './mastery-rules.mjs';
export class OPRPGActor extends foundry.documents.Actor {
  async _preUpdate(changes,options,user){
    if(await super._preUpdate(changes,options,user)===false)return false;
    if(this.type==='character'){
      const royal=this.items.find(item=>item.type==='hakiTalent'&&item.system.identifier==='rei');
      const learned=changes['system.haki.learned']??changes.system?.haki?.learned??this.system.haki.learned;
      if(royal&&this.system.haki.learned.includes(royal.uuid)&&!learned.includes(royal.uuid))throw new Error('O talento Rei é permanente e não pode ser removido.');
      const royalActor=royal&&learned.includes(royal.uuid)&&!this.system.haki.learned.includes(royal.uuid)?this.clone({'system.haki.learned':learned},{keepId:true}):this;
      const updates=integrateAttributeAdvancements(this.toObject().system,changes,royal&&learned.includes(royal.uuid)?hakiParameter(royalActor,'rei','will',2):0);
      for(const [path,value] of Object.entries(updates)){if(Object.hasOwn(changes,path))changes[path]=value;else foundry.utils.setProperty(changes,path,value);}
    }
    if(this.getFlag('oprpg-native','cyborgProtoOwner')){if(changes.system?.exhaustion!==undefined)changes.system.exhaustion=0;if(changes['system.exhaustion']!==undefined)changes['system.exhaustion']=0;}
    if(hasIndividuality(this,'doenca-terminal')&&this.system.vitality.value>0&&(changes.system?.vitality?.value??changes['system.vitality.value'])===0)options.opIndividualityTerminal=true;
    cyborgFuelChanges(this,changes);cyborgHealthChanges(this,changes,options);
    basicAidChanges(this,changes);
    replaceManagedFlags(changes);
    if(this.type==='ship'&&(changes.system||Object.keys(changes).some(key=>key.startsWith('system.')))){
      recalculateShipStructure(this.toObject().system,changes);
    }
    if(changes.system||Object.keys(changes).some(key=>key.startsWith('system.'))){
      const projected=this.clone(changes,{keepId:true});
      limitResourceChanges(changes,projected.system,projected.toObject().system);
    }
  }
  prepareData() {
    super.prepareData();
    // Core already prepares the type model. Recheck bounds after final-phase effects.
    boundPreparedResources(this.system,this._source.system);
    if(this.type!=='ship'){
      const hasSovereignFear=[...this.effects].some(effect=>!effect.disabled&&(effect.flags?.['oprpg-native']?.mastery?.sovereignFear||effect.flags?.['oprpg-native']?.haki?.sovereignFear));
      for(const status of individualityImmunities(this))if(status!=='frightened'||!hasSovereignFear)this.statuses.delete(status);
      for(const rule of activeItemRules(this.system,[...(this.items??[])]))if(rule.kind==='conditionImmunity'&&rule.value>0&&(rule.key!=='frightened'||!hasSovereignFear))this.statuses.delete(rule.key);
      for(const status of this._source?.system?.damageMitigation?.conditionImmunities??[])if(status!=='frightened'||!hasSovereignFear)this.statuses.delete(status);
      const defense=defenseProfile(this);this.system.defense.rating=defense.rating;this.system.defense.breakdown=defense;
      if(hakiEffect(this,'movement-zero')||hakiEffect(this,'authority-limited')){this.system.effectiveMovement=0;for(const key of Object.keys(this.system.movementModes))this.system.movementModes[key]=0;}
      const virtual=cyborgState(this).virtual;if(virtual)this.system.vitality.virtualValue=virtual.value;
    }
  }
  getRollData() {
    if(this.type==="ship") return {vitality:{value:this.system.vitality.value,max:this.system.vitality.max},defense:{rating:this.system.defense.rating},movement:{distance:this.system.movement.distance}};
    let input=this.system;
    // Initial-phase effects run before derived modifiers and proficiency exist.
    if(input._opAttributesPrepared===false){
      const environment=underwaterContext(input);
      const attributes=Object.fromEntries(Object.entries(input.attributes).map(([id,attribute])=>{let modifier=attributeModifier(attribute.base);if(id==='strength'&&environment.submerged&&!environment.aquatic)modifier=Math.floor(modifier/2);return [id,{...attribute,modifier}];}));
      input={...input,attributes,proficiency:{bonus:this.type==='npc'?input.proficiencyOverride:proficiencyBonus(input.progression.level)}};
    }
    const numbers=actorNumbers(input,this.type);
    return {...rollAliases(numbers.attributes,this.system.progression.level,numbers.proficiency),attributes: Object.fromEntries(Object.entries(numbers.attributes).map(([id, a]) => [id, {base: a.base, modifier: a.modifier}])), initiative:numbers.initiative,proficiency: {bonus:numbers.proficiency}, level: this.system.progression.level,exhaustionPenalty:2*numbers.exhaustion};
  }
  async rollSheetInitiative({advantage=false,disadvantage=false,sheetToken=null}={}) {
    if(!this.isOwner||this.type==='ship')throw new Error('Você não pode rolar iniciativa por este ator.');
    const authorized=consumeSheetRollToken(sheetToken);
    advantage||=Boolean(individualityEffect(this,'hero'));disadvantage||=individualityRestProfile(this).initiativeDisadvantage;
    const formula=hakiEnabled(this,'premonicao')?'0':d20Formula({advantage,disadvantage,modifier:actorNumbers(this.system,this.type).initiative});
    const combatants=[...(game.combat?.combatants??[])].filter(c=>c.actor?.uuid===this.uuid);
    const tokenId=this.token?.id;
    const match=tokenId?combatants.find(c=>c.tokenId===tokenId):combatants.length===1?combatants[0]:null;
    const initNumbers=actorNumbers(this.system,this.type);
    const initMod=initNumbers.initiative;
    const bd=initNumbers.initiativeBreakdown??{dexterity:initMod,bonus:0,versatility:0,exhaustionPenalty:0};
    const signed=v=>`${v>=0?'+':'-'}${Math.abs(v)}`;
    const initSources=[{value:signed(bd.dexterity),source:'Destreza'}];
    if(bd.versatility)initSources.push({value:signed(bd.versatility),source:'Versatilidade Humana'});
    if(bd.bonus)initSources.push({value:signed(bd.bonus),source:'Bônus em Destreza'});
    if(bd.exhaustionPenalty)initSources.push({value:`-${bd.exhaustionPenalty}`,source:`Exaustão (${initNumbers.exhaustion})`});
    const initCard={category:'initiative',title:'Iniciativa',actorName:this.name,actorImg:this.img,advantage,disadvantage,noCritical:hasIndividuality(this,'mediocre'),sources:initSources};
    if(match){
      if(authorized&&typeof game.combat?.setInitiative==='function'){
        const roll=await new Roll(formula).evaluate();
        await game.combat.setInitiative(match.id,roll.total);
        return sendAuthorizedRollMessage(roll,{speaker:ChatMessage.getSpeaker({actor:this}),flavor:'Iniciativa',flags:{'oprpg-native':{rollCard:initCard}}},{rollMode:game.settings.get('core','rollMode')});
      }
      return game.combat.rollInitiative([match.id],{formula});
    }
    if(combatants.length>1)throw new Error('Selecione o token no combate para rolar sua iniciativa.');
    if(authorized)return sendAuthorizedRollMessage(new Roll(formula),{speaker:ChatMessage.getSpeaker({actor:this}),flavor:'Iniciativa',flags:{'oprpg-native':{rollCard:initCard}}},{rollMode:game.settings.get('core','rollMode')});
    return new Roll(formula).toMessage({speaker:ChatMessage.getSpeaker({actor:this}),flavor:'Iniciativa'},{rollMode:game.settings.get('core','rollMode')});
  }
  async rollAttribute(id, {save = false, advantage = false, disadvantage = false,usesSight=false,usesHearing=false,fearSourceVisible=false,sheetToken=null} = {}) {
    if (!this.isOwner) throw new Error("Você não pode rolar por este ator.");
    if (!Object.hasOwn(ATTRIBUTES, id)) throw new Error("Atributo desconhecido.");
    const authorized=consumeSheetRollToken(sheetToken);
    const numbers=actorNumbers(this.system,this.type);const attribute = numbers.attributes[id];
    const modifiers=conditionModifiers(conditionSet(masteryStatuses(this),{...this.system.vitality,dead:this.system.vitalityState.dead}),{kind:save?"save":"attribute",attribute:id,usesSight,usesHearing,fearSourceVisible});
    const individuality=individualityRollModifiers(this,save?'save':'attribute',id);modifiers.automaticFailure||=individuality.automaticFailure;disadvantage||=individuality.disadvantage;
    if(save&&masteryEffect(this,'furia')&&['strength','dexterity','constitution'].includes(id)&&!this.statuses?.has('weakened')&&!this.statuses?.has('unconscious')){const data={speaker:ChatMessage.getSpeaker({actor:this}),content:`Salvaguarda de ${ATTRIBUTES[id]}: sucesso automático por Fúria.`};ChatMessage.applyRollMode(data,game.settings.get("core","rollMode"));return authorized?createAuthorizedChatMessage(data):ChatMessage.create(data);}
    if(!save&&usesHearing&&masteryEffect(this,'percepcao-verdadeira')){const data={speaker:ChatMessage.getSpeaker({actor:this}),content:`Teste de ${ATTRIBUTES[id]} (audição): sucesso automático por Percepção Verdadeira.`};ChatMessage.applyRollMode(data,game.settings.get("core","rollMode"));return authorized?createAuthorizedChatMessage(data):ChatMessage.create(data);}
    if(save){const eclipse=masteryEffect(this,'eclipse-next-save');if(eclipse){disadvantage=true;await eclipse.delete();}}
    if(modifiers.automaticFailure){const data={speaker:ChatMessage.getSpeaker({actor:this}),content:`Falha automática por condição: ${save?"salvaguarda":"teste"} de ${ATTRIBUTES[id]}.`};ChatMessage.applyRollMode(data,game.settings.get("core","rollMode"));return authorized?createAuthorizedChatMessage(data):ChatMessage.create(data);}
    if(save&&id==='dexterity'&&this.getFlag('oprpg-native','expertise')?.kind==='autoDexSave'){await this.update({'flags.oprpg-native.expertise':null});const data={speaker:ChatMessage.getSpeaker({actor:this}),content:'Salvaguarda de Destreza: sucesso automático por expertise.'};return authorized?createAuthorizedChatMessage(data):ChatMessage.create(data);}
    if(save)({advantage,disadvantage}=await applySaveEffects(this,id,{advantage,disadvantage}));
    if(save&&karateEffect(this,'dai-uzu'))advantage=true;
    if(save)advantage||=itemRuleAdvantage(this.system,[...(this.items??[])],"saveAdvantage",id);
    else advantage||=itemRuleAdvantage(this.system,[...(this.items??[])],"attributeAdvantage",id);
    if(save&&id==='dexterity'&&this.system.combat.state.dodging&&combatContext(game.combat,this)?.ownEpoch===this.system.combat.state.ownEpoch&&this.system.effectiveMovement>0&&!modifiers.incapacitated)advantage=true;
    advantage||=modifiers.advantage;disadvantage||=modifiers.disadvantage;
    const sourceBonus=save&&attribute.saveOverride!=null;
    const rules=activeItemRules(this.system,[...(this.items??[])]);
    const testProficient=rules.some(rule=>rule.kind==='attributeProficiency'&&rule.key===id);
    if(!save&&testProficient&&guerrilheiroEffect(this,'seiretsu'))advantage=true;
    const factor=save?(attribute.saveMultiplier??1):proficiencyFactor(1,rules.filter(rule=>rule.kind==='attributeMultiplier'&&rule.key===id));
    const checkProf=!sourceBonus&&(save?attribute.saveProficient:testProficient)?Math.floor(numbers.proficiency*factor):(!save&&!sourceBonus&&hasLearnedTraining(this,'versatilidade-humana')?Math.floor(numbers.proficiency/2):0);
    const attrBase=sourceBonus?attribute.saveOverride:(attribute.testModifier??attribute.modifier);
    const matchingRules=sourceBonus?[]:rules.filter(rule=>rule.kind===(save?'saveBonus':'attributeBonus')&&rule.key===id&&Number(rule.value));
    const extraBonus=sourceBonus?0:(save?(attribute.saveBonus??0):matchingRules.reduce((sum,rule)=>sum+Number(rule.value),0));
    const exhPenalty=2*numbers.exhaustion;
    const formula = d20Formula({advantage, disadvantage, modifier: save?attribute.saveTotal-checkProf:attrBase+extraBonus-exhPenalty, proficiency: checkProf});
    const aura=save?applicableLeaderAura(this):null;
    const modeTag=advantage===disadvantage?'':advantage?' · Com Vantagem':' · Com Desvantagem';
    const signed=value=>`${value>=0?'+':'-'}${Math.abs(value)}`;
    const sources=[];
    const techniqueBonus=save?attribute.saveTotal-checkProf-attrBase-extraBonus+exhPenalty:0;
    if(techniqueBonus)sources.push({value:signed(techniqueBonus),source:'Técnicas ativas'});
    if(sourceBonus){
      sources.push({value:signed(attribute.saveOverride),source:`Valor fixo (${ATTRIBUTES[id]})`});
    }else{
      const baseMod=attribute.modifier??0;
      sources.push({value:signed(baseMod),source:`Atributo (${ATTRIBUTES[id]})`});
      const testDelta=attrBase-baseMod;
      if(testDelta)sources.push({value:signed(testDelta),source:`Bônus (${this.system.fruit?.name?.trim()||'Akuma no Mi'})`});
    }
    if(checkProf){
      const profLabel=!save&&!testProficient&&hasLearnedTraining(this,'versatilidade-humana')?'Proficiência (Versatilidade Humana)':factor!==1?`Proficiência (×${factor})`:'Proficiência';
      sources.push({value:signed(checkProf),source:profLabel});
    }
    let explainedExtra=0;
    for(const r of matchingRules){
      const val=Number(r.value);
      explainedExtra+=val;
      sources.push({value:signed(val),source:`Bônus (${r.source||'Característica'})`});
    }
    const residualExtra=extraBonus-explainedExtra;
    if(residualExtra)sources.push({value:signed(residualExtra),source:save?'Bônus de salvaguarda':'Bônus em atributo'});
    if(exhPenalty)sources.push({value:`-${exhPenalty}`,source:`Exaustão (${numbers.exhaustion})`});
    if(aura)sources.push({value:`+${aura.dice}`,source:'Aura de Liderança'});
    const rollCard={category:save?'save':'attribute',title:ATTRIBUTES[id],actorName:this.name,actorImg:this.img,advantage,disadvantage,noCritical:hasIndividuality(this,'mediocre'),sources,statusNotes:modeTag?[modeTag.slice(3)]:[]};
    const roll=new Roll(formula+(aura?' + '+aura.dice:''));
    if(atiradorReliableTalent(this,!save&&testProficient)||samuraiTotalConcentrationActive(this)){
      await roll.evaluate();
      const natural=roll.dice.find(d=>d.faces===20)?.results.find(r=>r.active)?.result??20;
      if(natural<10){
        rollCard.totalOverride=roll.total+(10-natural);
        rollCard.naturalOverride=10;
        rollCard.checkOutcome={...(rollCard.checkOutcome??{}),minTenApplied:true};
      }
    }
    if(authorized)return sendAuthorizedRollMessage(roll,{speaker: ChatMessage.getSpeaker({actor: this}), flavor: `${save ? "Salvaguarda" : "Teste"} de ${ATTRIBUTES[id]}${modeTag}`, flags:{'oprpg-native':{rollCard}}}, {rollMode: game.settings.get("core", "rollMode")});
    return roll.toMessage({speaker: ChatMessage.getSpeaker({actor: this}), flavor: `${save ? "Salvaguarda" : "Teste"} de ${ATTRIBUTES[id]}${modeTag}`}, {rollMode: game.settings.get("core", "rollMode")});
  }
  async rollSkill(id,{advantage=false,disadvantage=false,targetUUID=null,sheetToken=null}={}) {
    if(!this.isOwner) throw new Error("Você não pode rolar por este ator.");
    if(!Object.hasOwn(SKILLS,id)) throw new Error("Perícia desconhecida.");
    const authorized=consumeSheetRollToken(sheetToken);
    const individuality=individualityRollModifiers(this,'skill',id);disadvantage||=individuality.disadvantage;
    if(individuality.automaticFailure){const data={speaker:ChatMessage.getSpeaker({actor:this}),content:`Falha automática em ${SKILLS[id].label} pelo defeito ativo.`};ChatMessage.applyMode(data);return authorized?createAuthorizedChatMessage(data):ChatMessage.create(data);}
    const attrKey=skillAttribute(id,this.system.skills[id]);
    const modifiers=conditionModifiers(conditionSet(masteryStatuses(this),{...this.system.vitality,dead:this.system.vitalityState.dead}),{kind:"attribute",attribute:attrKey});
    advantage||=itemRuleAdvantage(this.system,[...(this.items??[])],"skillAdvantage",id);
    const environment=underwaterContext(this.system);if(id==='perception'&&environment.submerged&&!environment.aquatic)disadvantage=true;
    advantage||=modifiers.advantage;disadvantage||=modifiers.disadvantage;
    if(this.system.identity?.species?.rareVariation==='experimento-cientifico'&&['performance','insight','persuasion'].includes(id)){advantage=false;disadvantage=true;}
    const selected=[...(game.user.targets??[])],target=targetUUID?await fromUuid(targetUUID):selected.length===1?selected[0].actor:null,bonus=blacklegPactBonus(this,target,id);
    if(id==='perception'&&target&&hasLearnedTraining(target,'furtividade-animal'))advantage=false;
    const numbers=actorNumbers(this.system,this.type);
    const attrDelta=(numbers.attributes[attrKey].testModifier??this.system.attributes[attrKey].modifier)-this.system.attributes[attrKey].modifier;
    const skillObj=this.system.skills[id];
    const totalMod=skillObj.total+bonus+attrDelta;
    const signed=value=>`${value>=0?'+':'-'}${Math.abs(value)}`;
    const skillSources=[];
    if(skillObj.override!=null){
      skillSources.push({value:signed(skillObj.override),source:`Valor fixo (${SKILLS[id].label})`});
      if(attrDelta)skillSources.push({value:signed(attrDelta),source:`Bônus (${this.system.fruit?.name?.trim()||'Akuma no Mi'})`});
      if(bonus)skillSources.push({value:`+${bonus}`,source:'Pacto Sagrado'});
    }else{
      const rules=activeItemRules(this.system,[...(this.items??[])]);
      const baseAttrMod=this.system.attributes[attrKey]?.modifier??0;
      const proficient=Boolean(skillObj.proficient);
      const effMult=skillObj.effectiveMultiplier??skillObj.multiplier??1;
      const profPart=proficient?Math.floor((numbers.proficiency??this.system.proficiency.bonus)*effMult):(!proficient&&hasLearnedTraining(this,'versatilidade-humana')?Math.floor((numbers.proficiency??this.system.proficiency.bonus)/2):0);
      const manualBonus=Number(skillObj.bonus??0);
      const skillRules=rules.filter(r=>(r.kind==='skill'&&r.key===id)||(r.kind==='attributeBonus'&&r.key===attrKey)).filter(r=>Number(r.value));
      const racialBenefits=(this.system.progression?.receipts??[]).flatMap(rec=>(rec.benefits??[]).filter(b=>b.kind==='skillBonus'&&b.key===id&&Number(b.amount)).map(b=>({source:rec.name||'Espécie / Origem',value:Number(b.amount)})));
      const exhPenalty=2*(numbers.exhaustion??0);
      let explained=baseAttrMod+profPart+manualBonus-exhPenalty;
      for(const rb of racialBenefits)explained+=rb.value;
      for(const sr of skillRules)explained+=Number(sr.value);
      const residual=skillObj.total-explained;
      if(baseAttrMod!==0||residual===0)skillSources.push({value:signed(baseAttrMod),source:`Atributo (${ATTRIBUTES[attrKey]})`});
      if(attrDelta)skillSources.push({value:signed(attrDelta),source:`Bônus (${this.system.fruit?.name?.trim()||'Akuma no Mi'})`});
      if(profPart){
        const profLabel=!proficient&&hasLearnedTraining(this,'versatilidade-humana')?'Proficiência (Versatilidade Humana)':effMult!==1?`Proficiência (×${effMult})`:'Proficiência';
        skillSources.push({value:signed(profPart),source:profLabel});
      }
      if(manualBonus)skillSources.push({value:signed(manualBonus),source:`Bônus (${SKILLS[id].label})`});
      for(const rb of racialBenefits)skillSources.push({value:signed(rb.value),source:`Bônus (${rb.source})`});
      for(const sr of skillRules)skillSources.push({value:signed(Number(sr.value)),source:`Bônus (${sr.source||'Característica'})`});
      if(exhPenalty)skillSources.push({value:`-${exhPenalty}`,source:`Exaustão (${numbers.exhaustion})`});
      if(residual)skillSources.push({value:signed(residual),source:`${SKILLS[id].label} (${ATTRIBUTES[attrKey]})`});
      if(bonus)skillSources.push({value:`+${bonus}`,source:'Pacto Sagrado'});
    }
    const modeTag=advantage===disadvantage?'':advantage?' · Com Vantagem':' · Com Desvantagem';
    const rollCard={category:'skill',title:SKILLS[id].label,actorName:this.name,actorImg:this.img,advantage,disadvantage,noCritical:hasIndividuality(this,'mediocre'),sources:skillSources,statusNotes:modeTag?[modeTag.slice(3)]:[]};
    const roll=new Roll(d20Formula({advantage,disadvantage,modifier:totalMod}));
    if(atiradorReliableTalent(this,Boolean(skillObj?.proficient))||samuraiTotalConcentrationActive(this)){
      await roll.evaluate();
      const natural=roll.dice.find(d=>d.faces===20)?.results.find(r=>r.active)?.result??20;
      if(natural<10){
        rollCard.totalOverride=roll.total+(10-natural);
        rollCard.naturalOverride=10;
        rollCard.checkOutcome={...(rollCard.checkOutcome??{}),minTenApplied:true};
      }
    }
    if(authorized)return sendAuthorizedRollMessage(roll,{speaker:ChatMessage.getSpeaker({actor:this}),flavor:`${SKILLS[id].label}${bonus?' · Pacto Sagrado +10':''}${modeTag}`,flags:{'oprpg-native':{rollCard}}},{rollMode:game.settings.get("core","rollMode")});
    return roll.toMessage({speaker:ChatMessage.getSpeaker({actor:this}),flavor:`${SKILLS[id].label}${bonus?' · Pacto Sagrado +10':''}${modeTag}`},{rollMode:game.settings.get("core","rollMode")});
  }
}
