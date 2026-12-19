import {integrateAttributeAdvancements} from './attribute-advancement.mjs';
import {conditionIcon,refreshConditionIcons} from './condition-icons.mjs';
import {registerFruitRuntime} from './fruit-runtime.mjs';
import {registerHakiRuntime} from './haki-runtime.mjs';
import {registerMasteryRuntime} from './mastery-runtime.mjs';
import {OPRPGActiveEffect} from './effect-document.mjs';
import {canEditTableContent,tableContentSource,validateTableIdentifier} from './content-policy.mjs';
let catalogCache=null;
const warmCatalog=()=>import('./catalog.mjs').then(mod=>{catalogCache=mod.CATALOG;return mod.CATALOG;});
import {catalogArtwork,contentArtwork,isGenericArtwork,providedArtwork,refreshProvidedArtwork} from './content-art.mjs';
import FiligreeBoxElement from "./presentation/filigree-box.mjs";
import {ReferenceActorSheet} from "./legacy-layout.mjs";
import {GrandLineActorSheet} from "./grandline-sheet.mjs";
import {OriginalLayoutItemSheet} from "./legacy-item-layout.mjs";
import {OriginalLayoutNPCSheet,OriginalLayoutShipSheet} from './legacy-other-sheets.mjs';
import {OPRPGSettingsWindow} from './settings-window.mjs';
import {registerRuntimeEvents} from './runtime-events.mjs';
import {registerChatResources} from './chat-resources.mjs';
import {registerHotbarHooks,useItemMacro,executeItemFromHotbar,upgradeLegacyActorItemHotbarMacros} from './hotbar.mjs';
import {OPRPGCombatHud,getCombatHud,registerCombatHud,toggleCombatHud} from './combat-hud.mjs';
import {BackgroundData,TrainingData,CharacterData, NPCData, ShipData, ContentData, SpeciesData, ProgressionData, ProfessionData,ActivityData, TechniqueData, WeaponData,AuxiliaryData,HakiTalentData} from "./models.mjs";
import {OPRPGItem} from './item-document.mjs';
import {OPRPGActor} from "./documents.mjs";
import {OPRPGCombat,OPRPGCombatant} from "./combat.mjs";
import {OPRPGActorSheet} from "./sheets.mjs";
import {ATTRIBUTES, CATEGORIES} from "./rules.mjs";
import {CONDITIONS} from "./conditions.mjs";

Hooks.once("init", () => {
  registerRuntimeEvents();
  registerHotbarHooks();
  registerFruitRuntime();
  registerHakiRuntime();
  registerMasteryRuntime();
  Hooks.on('preCreateItem',(item,data)=>{if(canEditTableContent(item)&&item.getFlag('oprpg-native','tableApproved')){try{validateTableIdentifier(item);}catch(error){ui.notifications.error(error.message);return false;}}if(['species','style'].includes(item.type)&&!canEditTableContent(item)){const table=tableContentSource(item),official=catalogCache?.find(e=>e.type===item.type&&e.system.identifier===item.system.identifier);if(!table&&!official){if(!catalogCache){void warmCatalog();return true;}ui.notifications.warn('Escolha uma origem oficial ou um conteúdo da mesa aprovado pelo Narrador.');return false;}item.updateSource({system:table?.toObject().system??official.system});}const supplied=providedArtwork(item);if(supplied)item.updateSource({img:supplied});else if(isGenericArtwork(data.img)){const art=catalogArtwork(item)??contentArtwork(item);if(art&&art!==data.img)item.updateSource({img:art});}});
  registerChatResources();
  Hooks.on('preUpdateItem',(item,changes)=>{if(canEditTableContent(item)){const next=foundry.utils.mergeObject(item.toObject(),foundry.utils.expandObject(changes),{inplace:false});if(next.flags?.['oprpg-native']?.tableApproved){try{validateTableIdentifier(next);}catch(error){ui.notifications.error(error.message);return false;}}}if(['species','style'].includes(item.type)&&!canEditTableContent(item)&&(changes.system||changes.flags||Object.keys(changes).some(key=>key.startsWith('system.')||key.startsWith('flags.')))){ui.notifications.warn('Edite o conteúdo da mesa pelo Narrador; as origens aplicadas preservam seus benefícios registrados.');return false;}});
  if(!customElements.get(FiligreeBoxElement.tagName))customElements.define(FiligreeBoxElement.tagName,FiligreeBoxElement);
  CONFIG.ActiveEffect.documentClass = OPRPGActiveEffect;
  CONFIG.Actor.documentClass = OPRPGActor;
  CONFIG.Item.documentClass=OPRPGItem;
  CONFIG.Combat.documentClass=OPRPGCombat;
  CONFIG.Combatant.documentClass=OPRPGCombatant;
  CONFIG.time.roundTime=6; // Jogador 2.1 p.284: one round is six seconds.
  CONFIG.Combat.initiative.formula='1d20 + @initiative';
  CONFIG.statusEffects=Object.entries(CONDITIONS).map(([id,name])=>({id,name,img:conditionIcon(id)}));
  CONFIG.Actor.dataModels.character = CharacterData;
  CONFIG.Actor.dataModels.npc = NPCData;
  CONFIG.Actor.dataModels.ship=ShipData;
  Object.assign(CONFIG.Item.dataModels, {species: SpeciesData, style:ProgressionData,profession:ProfessionData,background:BackgroundData,training:TrainingData,hakiTalent:HakiTalentData,fruit:ContentData,personalization:ActivityData,equipment: ContentData, weapon: WeaponData, feature: ActivityData, technique: TechniqueData, auxiliary: AuxiliaryData, legendary: ActivityData});
  CONFIG.Actor.trackableAttributes = {character: {bar: ["vitality", "power"], value: ["defense.rating"]}, npc: {bar: ["vitality", "power", "legendaryActions"], value: ["defense.rating"]}};
  const sheets = foundry.applications.apps.DocumentSheetConfig;
  sheets.registerSheet(Actor,'oprpg-native',OriginalLayoutNPCSheet,{types:['npc'],makeDefault:true,label:'Ficha de inimigo — OP RPG'});
  sheets.registerSheet(Actor,'oprpg-native',OriginalLayoutShipSheet,{types:['ship'],makeDefault:true,label:'Ficha de embarcação — OP RPG'});
  sheets.registerSheet(Actor,"oprpg-native",ReferenceActorSheet,{types:["character"],makeDefault:false,label:"Ficha de personagem — OP RPG"});
  sheets.registerSheet(Actor,"oprpg-native",GrandLineActorSheet,{types:["character"],makeDefault:true,label:"Diário de Bordo · Grand Line — OP RPG"});
  sheets.registerSheet(Item, "oprpg-native", OriginalLayoutItemSheet, {types: Object.keys(CATEGORIES), makeDefault: true, label: "Editor original — OP RPG"});
  game.settings.register("oprpg-native", "creationAssistant", {
    name: "OPRPG.CreationAssistant", hint: "OPRPG.CreationAssistantHint", scope: "world", config: true, type: Boolean, default: true, requiresReload: true
  });
  game.settings.register("oprpg-native","multiStyle",{name:"Permitir Multiestilo",hint:"Regra opcional do Jogador 2.1, p.113–115. Exige os atributos do novo estilo e usa o nível total para PP e proficiência.",scope:"world",config:true,type:Boolean,default:false});
  game.settings.registerMenu('oprpg-native','configuration',{name:'Painel de OP RPG',label:'Configurar OP RPG',hint:'Criação, Multiestilo e regras adotadas pela mesa.',icon:'fa-solid fa-gear',type:OPRPGSettingsWindow,restricted:true});
  game.settings.register('oprpg-native','suffocationAutomation',{name:'Automatizar respiração e sufocamento',hint:'Ativa testes após dano submerso e consequências pelo relógio e turnos, incluindo inconsciência e morte. Desativado: o Narrador acompanha e aplica essas consequências.',scope:'world',config:true,type:Boolean,default:false});
  game.settings.register('oprpg-native','regenerationAutomation',{name:'Aplicar regeneração automaticamente',hint:'Desativado: a mesa aplica a recuperação de PV manualmente. Não altera os benefícios da ficha.',scope:'world',config:true,type:Boolean,default:true});
  game.settings.register('oprpg-native','actionTracking',{name:'Controle interno de ações',scope:'world',config:false,type:Boolean,default:false});
  registerCombatHud();
  game.oprpg = Object.freeze({version: game.system.version, attributes: ATTRIBUTES, categories: CATEGORIES, useItemMacro, executeItemFromHotbar, combatHud: getCombatHud, toggleCombatHud, OPRPGCombatHud, capabilities: Object.freeze({speciesReview:'2026-10-20',attributeRolls: true, speciesSnapshots: true, automaticDamage: false, manualDamageApplication: true, automaticCosts: true, rests: true, targetResolution: true, preparedTechniques:true,karate:true,weaponExpertise:true,dials:true,naval:true, dae: false, argon: true})});
});

Hooks.once('ready',async()=>{
 if(game.users.activeGM?.id!==game.user.id)return;
 try{const actors=new Map([...game.actors,...[...game.scenes].flatMap(scene=>[...scene.tokens].filter(token=>!token.actorLink).map(token=>token.actor).filter(Boolean))].map(actor=>[actor.uuid,actor]));await refreshConditionIcons(actors.values());for(const actor of actors.values())if(actor.type==='character'){const changes=integrateAttributeAdvancements(actor.toObject().system);const royal=actor.items.find(item=>item.type==='hakiTalent'&&item.system.identifier==='rei'&&actor.system.haki.learned.includes(item.uuid));if(Object.keys(changes).length||royal&&!actor.system.progression.receipts.some(row=>row.id==='haki-rei-permanent-attribute'))await actor.update({...changes,'system.progression.receipts':changes['system.progression.receipts']??actor.toObject().system.progression.receipts});}}
 catch(error){console.error('OP RPG: não foi possível concluir a atualização de condições e atributos permanentes.',error);}
});

Hooks.once('ready',async()=>{try{const CATALOG=await warmCatalog();if(game.users.activeGM?.id!==game.user.id)return;const {synchronizeBookTechniques}=await import('./technique-book.mjs');const actors=new Map([...game.actors,...[...game.scenes].flatMap(scene=>[...scene.tokens].filter(t=>!t.actorLink).map(t=>t.actor).filter(Boolean))].map(a=>[a.uuid,a]));await synchronizeBookTechniques(actors.values(),CATALOG);}catch(error){console.error('OP RPG: falha ao atualizar técnicas do livro.',error);}});

Hooks.once('ready',async()=>{if(game.users.activeGM?.id!==game.user.id)return;try{const actors=new Map([...game.actors,...[...game.scenes].flatMap(s=>s.tokens.filter(t=>!t.actorLink).map(t=>t.actor).filter(Boolean))].map(a=>[a.uuid,a]));await refreshProvidedArtwork(actors.values(),game.items);}catch(error){console.error('OP RPG: falha ao atualizar ícones fornecidos.',error);}});

Hooks.on('createItem',async(item,_options,userId)=>{
 if(userId!==game.user.id||!item.actor?.isOwner)return;
 if(['technique','auxiliary'].includes(item.type)){
  try{
   const [CATALOG,{synchronizeBookTechniques}]=await Promise.all([warmCatalog(),import('./technique-book.mjs')]);
   await synchronizeBookTechniques([{items:[item],updateEmbeddedDocuments:(...args)=>item.actor.updateEmbeddedDocuments(...args)}],CATALOG);
  }catch(error){console.error('OP RPG: falha ao atualizar a técnica adicionada.',error);}
  return;
 }
 if(item.system.identifier==='guerreiro-treinado'&&item.system.training?.state==='learned'){const {ensureUnarmedAttackItem}=await import('./basic-services.mjs');void ensureUnarmedAttackItem(item.actor);}
 if(item.flags?.['oprpg-native']?.fruit?.kind==='point'&&['arm','kung-fu','tail'].includes(item.flags['oprpg-native'].fruit.id)){const {ensureUnarmedAttackItem}=await import('./basic-services.mjs');void ensureUnarmedAttackItem(item.actor);}
 if(!item.system.tags?.includes('basic-ability'))return;
 if(['corpo-de-guerreiro','defesa-ofensiva'].includes(item.system.identifier))await item.actor.update({'system.defense.calculation':'auto','flags.oprpg-native.basicDefenseAuto':true});
 if(item.system.identifier==='corpo-de-guerreiro'){const {ensureUnarmedAttackItem}=await import('./basic-services.mjs');void ensureUnarmedAttackItem(item.actor);}
 if(item.system.identifier==='quebrador-de-regras'){const {promptPendingRuleBreaker}=await import('./basic-services.mjs');void promptPendingRuleBreaker(item.actor);}
});
Hooks.on('updateActor',async(actor,changes,_options,userId)=>{
 if(userId!==game.user.id||!actor?.isOwner||actor.type!=='character')return;
 if(changes.system?.progression!==undefined){const {pendingRuleBreakerCount,promptPendingRuleBreaker}=await import('./basic-services.mjs');if(pendingRuleBreakerCount(actor)>0)void promptPendingRuleBreaker(actor);}
});
Hooks.once('ready',async()=>{try{await upgradeLegacyActorItemHotbarMacros();}catch(error){console.error('OP RPG: falha ao atualizar atalhos legados da hotbar.',error);}try{getCombatHud().requestRefresh();}catch(error){console.error('OP RPG: falha ao iniciar Combat HUD.',error);}});

Hooks.once('ready',async()=>{if(game.users.activeGM?.id!==game.user.id)return;try{const {synchronizeBasicAbilities}=await import('./basic-services.mjs');const {synchronizeLimitedFeatures}=await import('./feature-uses.mjs');const {synchronizeTrainingSpecies}=await import('./training-catalog-rules.mjs');const actors=new Map([...game.actors,...[...game.scenes].flatMap(s=>s.tokens.filter(t=>!t.actorLink).map(t=>t.actor).filter(Boolean))].map(a=>[a.uuid,a]));await synchronizeBasicAbilities(actors.values());await synchronizeLimitedFeatures(actors.values());await synchronizeTrainingSpecies(actors.values(),game.items);}catch(error){console.error('OP RPG: falha ao atualizar HB.',error);}});
