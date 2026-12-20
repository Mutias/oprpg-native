import {techniqueRules,comfortCredit} from './technique-effects.mjs';
import {ATTRIBUTES, CATEGORIES, ACTIVATIONS, attributeModifier, proficiencyBonus} from './rules.mjs';
import {SKILLS, DAMAGE_TYPES, skillCheck, skillAttribute} from './engine.mjs';
import {CONDITIONS, conditionSet} from './conditions.mjs';
import {conditionIcon} from './condition-icons.mjs';
import {actorNumbers} from './actor-numbers.mjs';
import {combatContext, activationPlan} from './combat-rules.mjs';
import {activityCost, movementSpeeds, movementCounter, movementCounterPlan, movementPlan, commonActionActivation} from './mechanics.mjs';
import {COMMON_ACTIONS} from './action-services.mjs';
import {activityFor} from './services.mjs';
import {equippedCount} from './equipment-state.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
import {resolveAmmunitionItem} from './inventory.mjs';
import {featureUseStatus, limitedFeatureSpec} from './feature-uses.mjs';
import {isManagedTrainingFeature, configureTrainingCatalog, hasLearnedTraining} from './training-catalog-rules.mjs';
import {BASIC_ACTIVE, activeBonus as BASIC_BONUS_IDS} from './basic-catalog.mjs';
import {hakiControls} from './haki-use.mjs';
import {hakiEffect} from './haki-rules.mjs';
import {swordsmanExhaustion, swordsmanLevel} from './swordsman-rules.mjs';
import {rokushikiLevel} from './rokushiki-rules.mjs';
import {guerrilheiroLevel} from './guerrilheiro-rules.mjs';
import {atiradorLevel} from './atirador-rules.mjs';
import {aventureiroLevel} from './aventureiro-rules.mjs';
import {brutamontesLevel} from './brutamontes-rules.mjs';
import {espadachimLevel} from './espadachim-rules.mjs';
import {lutadorLevel} from './lutador-rules.mjs';
import {ninjaLevel} from './ninja-rules.mjs';
import {okamaLevel} from './okama-rules.mjs';
import {samuraiLevel} from './samurai-rules.mjs';
import {blacklegLevel} from './blackleg-rules.mjs';
import {cyborgLevel} from './cyborg-rules.mjs';
import {karateLevel} from './karate-rules.mjs';
import {masteryMetadata} from './mastery-rules.mjs';
import {contentArtwork} from './content-art.mjs';

export const DEFAULT_METERS_PER_SQUARE = 1.5;

export const HUD_CATEGORY_ORDER = Object.freeze(['action', 'bonus', 'reaction', 'powerful', 'special']);

export const HUD_CATEGORIES = Object.freeze({
  action: Object.freeze({id: 'action', label: 'Ação', shortLabel: 'Ação', icon: 'fa-solid fa-swords'}),
  bonus: Object.freeze({id: 'bonus', label: 'Ação Bônus', shortLabel: 'Bônus', icon: 'fa-solid fa-bolt'}),
  reaction: Object.freeze({id: 'reaction', label: 'Reação', shortLabel: 'Reação', icon: 'fa-solid fa-shield-halved'}),
  powerful: Object.freeze({id: 'powerful', label: 'Ação Poderosa', shortLabel: 'Poderosa', icon: 'fa-solid fa-fire-flame-curved'}),
  special: Object.freeze({id: 'special', label: 'Especial', shortLabel: 'Especial', icon: 'fa-solid fa-wand-magic-sparkles'})
});

export const HUD_ATTRIBUTE_ORDER = Object.freeze(['strength', 'dexterity', 'constitution', 'wisdom', 'will', 'presence']);

export const ATTRIBUTE_ABBREVIATIONS = Object.freeze({
  strength: 'FOR',
  dexterity: 'DES',
  constitution: 'CON',
  wisdom: 'SAB',
  will: 'VON',
  presence: 'PRE'
});

const COMMON_ACTION_ICONS = Object.freeze({
  dash: 'fa-solid fa-person-running',
  dodge: 'fa-solid fa-user-shield',
  hide: 'fa-solid fa-user-ninja',
  help: 'fa-solid fa-handshake-angle',
  ready: 'fa-solid fa-hourglass-half',
  release: 'fa-solid fa-bolt-lightning',
  search: 'fa-solid fa-magnifying-glass',
  study: 'fa-solid fa-book-open',
  influence: 'fa-solid fa-comments',
  useObject: 'fa-solid fa-hand-holding',
  improvise: 'fa-solid fa-wand-sparkles'
});

const COMMON_ACTION_HINTS = Object.freeze({
  dash: 'Adiciona +1 vez o deslocamento máximo neste turno.',
  dodge: 'Ataques contra você têm desvantagem e salvaguardas de Destreza têm vantagem até o próximo turno.',
  hide: 'Realiza teste de Destreza (Furtividade) para ocultar sua posição.',
  help: 'Auxilia um aliado em teste de atributo ou próxima jogada de ataque.',
  ready: 'Prepara uma ação comum vinculada a um gatilho explícito.',
  release: 'Usa sua reação para disparar a ação preparada quando o gatilho ocorrer.',
  search: 'Dedica atenção para localizar criaturas, pistas ou objetos ocultos.',
  study: 'Analisa criatura, estrutura, mecanismo ou fenômeno em combate.',
  influence: 'Interage socialmente para persuadir, enganar, provocar ou intimidar.',
  useObject: 'Interage com objeto ou equipamento que exija uma ação.',
  improvise: 'Executa manobra criativa avaliada pelo Narrador.'
});

const ptCollator = new Intl.Collator('pt-BR', {sensitivity: 'base', numeric: true});
const round2 = value => Math.round((Number(value) || 0) * 100) / 100;
const signedNumber = value => {
  const n = Number(value) || 0;
  return n >= 0 ? `+${n}` : String(n);
};

export function plainTextFromHTML(html, maxLength = 260) {
  if (!html) return '';
  const cleaned = String(html)
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return maxLength > 0 && cleaned.length > maxLength ? `${cleaned.slice(0, maxLength - 1).trimEnd()}…` : cleaned;
}

export function formatSquaresNumber(value) {
  const n = round2(value);
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
}

export function resolveGridMetersPerSquare(sceneGrid = null) {
  if (typeof sceneGrid === 'number' && Number.isFinite(sceneGrid) && sceneGrid > 0) return sceneGrid;
  const source = sceneGrid ?? globalThis.canvas?.scene?.grid ?? globalThis.canvas?.grid ?? null;
  if (!source || typeof source !== 'object') return DEFAULT_METERS_PER_SQUARE;
  const direct = Number(source.metersPerSquare ?? source.distance);
  if (!Number.isFinite(direct) || direct <= 0) return DEFAULT_METERS_PER_SQUARE;
  const units = String(source.units ?? 'm').trim().toLowerCase();
  if (['sq', 'qds', 'quadrado', 'quadrados', 'square', 'squares'].includes(units)) return DEFAULT_METERS_PER_SQUARE;
  if (['ft', 'feet', 'pe', 'pes', 'pés'].includes(units)) return round2(direct * 0.3);
  return direct;
}

export function metersToSquares(meters, metersPerSquare = DEFAULT_METERS_PER_SQUARE) {
  const scale = Number.isFinite(metersPerSquare) && metersPerSquare > 0 ? metersPerSquare : DEFAULT_METERS_PER_SQUARE;
  return round2((Number(meters) || 0) / scale);
}

export function squaresToMeters(squares, metersPerSquare = DEFAULT_METERS_PER_SQUARE) {
  const scale = Number.isFinite(metersPerSquare) && metersPerSquare > 0 ? metersPerSquare : DEFAULT_METERS_PER_SQUARE;
  return round2((Number(squares) || 0) * scale);
}

export function computeTokenStepDistanceMeters(tokenDoc, changes = {}, sceneGrid = null) {
  if (!tokenDoc || (changes.x === undefined && changes.y === undefined)) return 0;
  const fromX = Number(tokenDoc.x ?? 0);
  const fromY = Number(tokenDoc.y ?? 0);
  const toX = Number(changes.x ?? fromX);
  const toY = Number(changes.y ?? fromY);
  if (![fromX, fromY, toX, toY].every(Number.isFinite)) return 0;
  const dxPx = Math.abs(toX - fromX);
  const dyPx = Math.abs(toY - fromY);
  if (dxPx < 0.5 && dyPx < 0.5) return 0;
  const gridObj = sceneGrid ?? tokenDoc.parent?.grid ?? globalThis.canvas?.scene?.grid ?? globalThis.canvas?.grid ?? null;
  const gridPx = Number(gridObj?.size ?? gridObj?.sizeX ?? globalThis.canvas?.dimensions?.size ?? 100) || 100;
  const metersPerSquare = resolveGridMetersPerSquare(gridObj);
  const gridType = Number(gridObj?.type ?? 1);
  // Square grid (type 1) uses grid steps (Chebyshev / tactical squares); gridless (type 0) uses Euclidean.
  const squaresMoved = gridType === 0
    ? Math.hypot(dxPx / gridPx, dyPx / gridPx)
    : Math.max(dxPx / gridPx, dyPx / gridPx);
  return round2(squaresMoved * metersPerSquare);
}

export function safeCombatContext(combat, actor) {
  if (!combat?.started || !actor) return null;
  const safeCombat = typeof combat.getFlag === 'function'
    ? combat
    : {...combat, getFlag: (scope, key) => combat.flags?.[scope]?.[key]};
  if (typeof globalThis.game?.settings?.get === 'function') {
    try {
      return combatContext(safeCombat, actor);
    } catch {
      // Fall through to deterministic standalone calculation for minimal mocks.
    }
  }
  const turns = Array.isArray(safeCombat.turns) ? safeCombat.turns : [];
  const actorUUID = actor.uuid ?? actor.id ?? 'actor';
  const matches = turns.filter(turn => (turn.actor?.uuid ?? turn.actorId) === actorUUID);
  if (matches.length !== 1) return null;
  const controlled = actor.getFlag?.('oprpg-native', 'controlledMount');
  const rider = controlled?.combatId === safeCombat.id ? turns.find(turn => turn.actor?.uuid === controlled.riderUUID) : null;
  const acting = rider ?? matches[0];
  const index = turns.indexOf(acting);
  const round = Number(safeCombat.round ?? 1);
  const turnIndex = Number(safeCombat.turn ?? 0);
  const ownRound = turnIndex >= index ? round : round - 1;
  return {
    encounter: safeCombat.id ?? 'combat',
    round,
    turn: turnIndex,
    actorUUID,
    trackActions: Boolean(safeCombat.trackActions ?? false),
    globalEpoch: `${safeCombat.id ?? 'combat'}:${round}:${turnIndex}`,
    ownEpoch: `${safeCombat.id ?? 'combat'}:${matches[0].id ?? index}:${ownRound}`,
    ownRound,
    isOwnTurn: (safeCombat.combatant?.id ?? turns[turnIndex]?.id) === acting.id,
    legendaryWindow: safeCombat.getFlag?.('oprpg-native', 'endTurnWindow') ?? null
  };
}

function ensureSystemParent(actor) {
  if (actor?.system && typeof actor.system === 'object' && !actor.system.parent) {
    try {
      Object.defineProperty(actor.system, 'parent', {value: actor, configurable: true, enumerable: false, writable: true});
    } catch {
      // Frozen system object in test; ignore.
    }
  }
}

export function classifyActivation(activation, {actionable = true} = {}) {
  if (!actionable) return null;
  const normalized = String(activation ?? '').trim().toLowerCase();
  if (!normalized || normalized === 'passive') return null;
  if (normalized === 'action') return 'action';
  if (normalized === 'bonus') return 'bonus';
  if (normalized === 'reaction') return 'reaction';
  if (normalized === 'powerful') return 'powerful';
  if (['other', 'special', 'free', 'none', 'noaction', 'no-action', 'legendary'].includes(normalized)) return 'special';
  return 'special';
}

function isWeaponAvailableForHud(item, {includeUnequippedWeapons = false} = {}) {
  const eq = item?.system?.equipment;
  if (!eq) return true;
  if (Number.isFinite(eq.quantity) && eq.quantity <= 0) return false;
  if (includeUnequippedWeapons) return true;
  if (eq.equipped === undefined && item?.flags?.['oprpg-native']?.wieldedCount === undefined) return true;
  return equippedCount(item) > 0 || Boolean(eq.equipped);
}

function resolveSafeItemActivity(item, variantId = null, rawActivity = null, rawResolution = null) {
  if (item?.actor?.system) {
    try {
      return activityFor(item, variantId);
    } catch {
      // Fallback for partial mock items or custom `system.activities` entries.
    }
  }
  const variant = variantId ? (item?.system?.variants ?? []).find(v => v?.id === variantId) : null;
  return {
    id: variantId ?? 'primary',
    name: variant ? `${item.name} — ${variant.name}` : item?.name ?? 'Atividade',
    activity: {...(item?.system?.activity ?? {}), ...(variant?.activity ?? {}), ...(rawActivity ?? {})},
    resolution: {...(item?.system?.resolution ?? {}), ...(variant?.resolution ?? {}), ...(rawResolution ?? {})},
    attackBreakdown: null,
    damageBreakdown: null
  };
}

function safeActivityCost(item, activity, actor) {
  const fallback = Math.max(0, Math.trunc(Number(activity?.powerCost ?? 0) || 0));
  if (!actor?.system || !activity || activity.activation === 'passive') return fallback;
  try {
    return activityCost(item, activity, actor.system, [...(actor.items ?? [])]).cost;
  } catch {
    return fallback;
  }
}

function safeUseStatus(item, actor) {
  try {
    const status = featureUseStatus(item, actor);
    if (status?.limited) {
      return {
        limited: true,
        value: status.value,
        max: status.max,
        depleted: Boolean(status.depleted || status.value <= 0),
        label: status.label ?? `${status.value}/${status.max}`
      };
    }
  } catch {
    // Fall back to direct item.system.uses check.
  }
  const max = Math.max(0, Math.trunc(Number(item?.system?.uses?.max ?? 0) || 0));
  if (max <= 0) return {limited: false, value: null, max: null, depleted: false, label: ''};
  const value = Math.min(max, Math.max(0, Math.trunc(Number(item?.system?.uses?.value ?? max) || 0)));
  return {limited: true, value, max, depleted: value <= 0, label: `${value}/${max}`};
}

function normalizeCustomActivitiesCollection(activitiesField) {
  if (!activitiesField) return [];
  if (activitiesField instanceof Map) return [...activitiesField.entries()].map(([k, v]) => ({key: k, ...(v ?? {})}));
  if (Array.isArray(activitiesField)) return activitiesField.filter(Boolean).map((v, i) => ({key: v.id ?? `act-${i}`, ...v}));
  if (typeof activitiesField === 'object') return Object.entries(activitiesField).map(([k, v]) => ({key: v?.id ?? k, ...(v ?? {})}));
  return [];
}

function hasActionableSpecialMechanic(boundItem, actor, activity, resolution) {
  if (!boundItem) return false;
  if (boundItem.type === 'legendary' || boundItem.type === 'dial' || activity?.activation === 'legendary') return true;
  if (boundItem.type !== 'feature' && boundItem.type !== 'training') return true;

  const uses = safeUseStatus(boundItem, actor);
  if (uses?.limited || Number(boundItem.system?.uses?.max ?? 0) > 0 || limitedFeatureSpec(boundItem)) return true;
  if (Number(activity?.powerCost ?? 0) > 0) return true;

  const hasDamage = Boolean(String(activity?.damageFormula ?? '').trim());
  if (hasDamage) return true;
  if (resolution?.kind === 'save' && Boolean(resolution?.saveAttribute || resolution?.saveDC)) return true;
  if (resolution?.kind === 'healing') return true;
  if (resolution?.kind === 'attack' && resolution?.attackBonus !== null && resolution?.attackBonus !== undefined && resolution?.attackBonus !== '') return true;

  const mMeta = masteryMetadata(boundItem);
  if (mMeta?.action && mMeta.action !== 'passive') return true;
  return false;
}

export function extractItemHudActivities(item, {actor = item?.actor, includeUnequippedWeapons = false} = {}) {
  if (!item || !item.type) return [];
  if (['species', 'style', 'background', 'profession'].includes(item.type)) return [];

  const boundItem = item.actor ? item : (actor ? Object.assign(Object.create(item), item, {actor}) : item);

  // Unlearned trainings are not actionable yet.
  if (boundItem.type === 'training') {
    const state = boundItem.system?.training?.state;
    if (state && state !== 'learned') return [];
  }

  // Progression choice-receipt placeholders without identifier or mechanics are never HUD buttons.
  if (boundItem.type === 'feature' && !boundItem.system?.identifier && boundItem.getFlag?.('oprpg-native', 'grantReceipt') && !boundItem.system?.activity?.damageFormula && !(boundItem.system?.uses?.max > 0)) {
    return [];
  }

  if (boundItem.type === 'weapon' && !isWeaponAvailableForHud(boundItem, {includeUnequippedWeapons})) {
    return [];
  }

  // Haki talents: expand learned controls when available, else fallback to item.system.activity.
  if (boundItem.type === 'hakiTalent') {
    const learnedList = actor?.system?.haki?.learned;
    const isLearned = Array.isArray(learnedList)
      ? (learnedList.includes(boundItem.uuid) || (learnedList.length === 0 && (boundItem.system?.hakiTalent?.rank ?? 0) > 0))
      : true;
    if (!isLearned) return [];
    try {
      const controls = hakiControls(boundItem);
      const actionableControls = controls.filter(ctrl => ctrl.kind !== 'reference' && ctrl.action !== 'Passivo');
      if (actionableControls.length) {
        return actionableControls.map(ctrl => {
          const mappedAct = {'Ação': 'action', 'Ação bônus': 'bonus', 'Reação': 'reaction', 'Ação poderosa': 'powerful'}[ctrl.action] ?? 'other';
          const category = classifyActivation(mappedAct, {actionable: true});
          return {
            entryType: 'haki',
            category,
            item: boundItem,
            itemId: boundItem.id,
            itemUuid: boundItem.uuid ?? null,
            hakiKey: ctrl.key,
            variantId: null,
            activityId: ctrl.key,
            name: actionableControls.length > 1 ? ctrl.label : boundItem.name,
            activation: mappedAct,
            cost: ctrl.pp ?? 0,
            active: Boolean(ctrl.active),
            toggle: Boolean(ctrl.kind === 'toggle'),
            uses: ctrl.uses > 0 ? {limited: true, value: ctrl.remaining, max: ctrl.uses, depleted: ctrl.remaining <= 0 && !ctrl.active, label: `${ctrl.remaining}/${ctrl.uses}`} : {limited: false, value: null, max: null, depleted: false, label: ''},
            detail: ctrl.detail ?? '',
            activity: {activation: mappedAct, powerCost: ctrl.pp ?? 0, range: ''},
            resolution: {kind: 'utility'}
          };
        }).filter(e => Boolean(e.category));
      }
      if (controls.length > 0) return [];
    } catch {
      // Custom/synthetic hakiTalent in tests falls through to generic activity handling.
    }
  }

  // Fruit preset document (`type === 'fruit'`) is represented via subsystem control unless it explicitly defines an active activity.
  if (boundItem.type === 'fruit' && !boundItem.system?.activity && !boundItem.system?.activities) {
    return [];
  }

  // Equipment (`ContentData`): Dials, explicit custom activity/activities, or consumables.
  if (boundItem.type === 'equipment') {
    const qty = Number(boundItem.system?.equipment?.quantity ?? 1);
    if (Number.isFinite(qty) && qty <= 0) return [];
    const dialModel = boundItem.system?.dial?.model;
    if (dialModel && !boundItem.system?.activity && !boundItem.system?.activities) {
      const act = 'other';
      return [{
        entryType: 'dial',
        category: 'special',
        item: boundItem,
        itemId: boundItem.id,
        itemUuid: boundItem.uuid ?? null,
        variantId: null,
        activityId: 'dial',
        name: boundItem.name,
        activation: act,
        activity: {activation: act, powerCost: 0, damageFormula: boundItem.system?.dial?.damageFormula ?? '', range: ''},
        resolution: {kind: boundItem.system?.dial?.damageFormula ? 'attack' : 'utility', damageType: boundItem.system?.dial?.damageType ?? 'bludgeoning'}
      }];
    }
    if (!boundItem.system?.activity && !boundItem.system?.activities) {
      if (boundItem.system?.equipment?.consumable) {
        return [{
          entryType: 'consumable',
          category: 'action',
          item: boundItem,
          itemId: boundItem.id,
          itemUuid: boundItem.uuid ?? null,
          variantId: null,
          activityId: 'consume',
          name: boundItem.name,
          activation: 'action',
          activity: {activation: 'action', powerCost: 0, range: 'Pessoal / Toque'},
          resolution: {kind: 'utility'}
        }];
      }
      return [];
    }
  }

  // Check custom `item.system.activities` collection if provided on item.
  const customActivities = normalizeCustomActivitiesCollection(boundItem.system?.activities);
  if (customActivities.length > 0) {
    const valid = customActivities.map((actEntry, idx) => {
      const actObj = actEntry.activity && typeof actEntry.activity === 'object' ? actEntry.activity : actEntry;
      const resObj = actEntry.resolution && typeof actEntry.resolution === 'object' ? actEntry.resolution : (boundItem.system?.resolution ?? {kind: 'utility'});
      const rawAct = typeof actObj.activation === 'object' ? actObj.activation?.type : actObj.activation;
      const category = classifyActivation(rawAct, {actionable: true});
      if (!category) return null;
      const variantId = actEntry.variantId !== undefined ? actEntry.variantId : (idx === 0 && (actEntry.id === 'primary' || actEntry.key === 'primary') ? null : (actEntry.id ?? actEntry.key));
      const resolved = resolveSafeItemActivity(boundItem, null, {...actObj, activation: rawAct}, resObj);
      return {
        entryType: 'item',
        category,
        item: boundItem,
        itemId: boundItem.id,
        itemUuid: boundItem.uuid ?? null,
        variantId,
        activityId: String(actEntry.id ?? actEntry.key ?? idx),
        subName: actEntry.name ?? '',
        isPrimary: idx === 0 && variantId === null,
        activation: String(rawAct ?? 'other'),
        activity: resolved.activity,
        resolution: resolved.resolution,
        attackBreakdown: resolved.attackBreakdown,
        damageBreakdown: resolved.damageBreakdown
      };
    }).filter(Boolean);
    return valid.map(entry => ({
      ...entry,
      name: valid.length > 1 && entry.subName ? `${boundItem.name} · ${entry.subName}` : (entry.subName && entry.subName !== boundItem.name && !entry.isPrimary ? `${boundItem.name} · ${entry.subName}` : boundItem.name)
    }));
  }

  // Standard `item.system.activity` + `item.system.variants`.
  const primary = boundItem.system?.activity;
  const variants = (boundItem.system?.variants ?? []).filter(Boolean);
  if (!primary && !variants.length) return [];

  // Determine effective activation overrides from OP-RPG rule specs (limited features, basic abilities, trainings, legendary).
  let overridePrimaryActivation = null;
  if (boundItem.type === 'legendary' && (!primary?.activation || primary.activation === 'passive')) {
    overridePrimaryActivation = 'legendary';
  } else if (boundItem.type === 'feature' && boundItem.system?.tags?.includes('basic-ability')) {
    const id = boundItem.system?.identifier;
    if (BASIC_BONUS_IDS.has(id)) overridePrimaryActivation = 'bonus';
    else if (BASIC_ACTIVE.has(id) && (!primary?.activation || primary.activation === 'passive') && hasActionableSpecialMechanic(boundItem, actor, primary, boundItem.system?.resolution)) {
      overridePrimaryActivation = 'other';
    }
  } else if (boundItem.type === 'feature') {
    const limSpec = limitedFeatureSpec(boundItem);
    if (limSpec?.activation && (!primary?.activation || primary.activation === 'passive')) {
      overridePrimaryActivation = limSpec.activation;
    } else {
      const mMeta = masteryMetadata(boundItem);
      if (mMeta?.action && mMeta.action !== 'passive' && (!primary?.activation || primary.activation === 'passive')) {
        overridePrimaryActivation = mMeta.action;
      }
    }
  } else if (boundItem.type === 'training' && isManagedTrainingFeature(boundItem)) {
    if (!primary?.activation || primary.activation === 'passive') {
      overridePrimaryActivation = configureTrainingCatalog(boundItem)?.system?.activity?.activation ?? 'other';
    }
  }

  const rawCandidates = [];
  if (primary) {
    const resolved = resolveSafeItemActivity(boundItem, null);
    const effectiveActivation = overridePrimaryActivation ?? resolved.activity?.activation ?? primary.activation;
    const category = classifyActivation(effectiveActivation, {actionable: true});
    const skipPassiveSpecial = (boundItem.type === 'feature' || boundItem.type === 'training')
      && category === 'special'
      && !hasActionableSpecialMechanic(boundItem, actor, {...resolved.activity, activation: effectiveActivation}, resolved.resolution);
    if (category && !skipPassiveSpecial) {
      rawCandidates.push({
        entryType: 'item',
        category,
        item: boundItem,
        itemId: boundItem.id,
        itemUuid: boundItem.uuid ?? null,
        variantId: null,
        activityId: 'primary',
        subName: '',
        isPrimary: true,
        activation: effectiveActivation,
        activity: {...resolved.activity, activation: effectiveActivation},
        resolution: resolved.resolution,
        attackBreakdown: resolved.attackBreakdown,
        damageBreakdown: resolved.damageBreakdown
      });
    }
  }

  for (const variant of variants) {
    const resolved = resolveSafeItemActivity(boundItem, variant.id);
    const effectiveActivation = resolved.activity?.activation ?? variant.activity?.activation;
    const category = classifyActivation(effectiveActivation, {actionable: true});
    if (!category) continue;
    if ((boundItem.type === 'feature' || boundItem.type === 'training')
      && category === 'special'
      && !hasActionableSpecialMechanic(boundItem, actor, resolved.activity, resolved.resolution)) {
      continue;
    }
    rawCandidates.push({
      entryType: 'item',
      category,
      item: boundItem,
      itemId: boundItem.id,
      itemUuid: boundItem.uuid ?? null,
      variantId: variant.id,
      activityId: variant.id,
      subName: variant.name || 'Alternativa',
      isPrimary: false,
      activation: effectiveActivation,
      activity: resolved.activity,
      resolution: resolved.resolution,
      attackBreakdown: resolved.attackBreakdown,
      damageBreakdown: resolved.damageBreakdown
    });
  }

  return rawCandidates.map(entry => ({
    ...entry,
    name: !entry.isPrimary ? `${boundItem.name} · ${entry.subName}` : boundItem.name
  }));
}

export function buildActionEconomySummary(actor, {combat = null, context = null, combatState = null, trackActions = null} = {}) {
  ensureSystemParent(actor);
  const resolvedCombat = combat ?? globalThis.game?.combat ?? null;
  const ctx = context ?? safeCombatContext(resolvedCombat, actor);
  const rawState = combatState ?? actor?.system?.combat?.state ?? {};
  const epochMatches = ctx ? rawState.ownEpoch === ctx.ownEpoch : true;
  const effectiveState = epochMatches
    ? {...rawState}
    : {
      ...rawState,
      ownEpoch: ctx?.ownEpoch ?? null,
      actionUsed: false,
      powerfulUsed: false,
      bonusUsed: false,
      reactionUsed: false,
      attacksRemaining: 0,
      specialAttacks: 0,
      movementSpent: 0,
      dashes: 0,
      dodging: false,
      readyTrigger: ''
    };

  const techniques=techniqueRules(actor);
  const attacksPerAction = Math.max(1, Math.trunc(Number(actor?.system?.combat?.attacksPerAction ?? 1) || 1))+techniques.reduce((n,r)=>n+(r.extraAttacks??0),0);
  const actionUsed = Boolean(effectiveState.actionUsed);
  const bonusUsed = Boolean(effectiveState.bonusUsed);
  const powerfulUsed = Boolean(effectiveState.powerfulUsed);
  const reactionBlocked = techniques.some(r=>r.noReaction||r.blockReaction)||Boolean(effectiveState.basicNoReactions || effectiveState.hakiNoReactions);
  const reactionUsed = Boolean(effectiveState.reactionUsed || reactionBlocked);
  const attacksRemaining = actionUsed ? Math.max(0, Math.trunc(Number(effectiveState.attacksRemaining ?? 0) || 0)) + Number(comfortCredit(actor,ctx,'attack')) : attacksPerAction;
  const specialAttacks = Math.max(0, Math.trunc(Number(effectiveState.specialAttacks ?? 0) || 0));
  const authorityLimited = Boolean(hakiEffect(actor, 'authority-limited'));
  const enforceBudget = Boolean(trackActions !== null ? trackActions : (ctx ? (ctx.trackActions || resolvedCombat?.started) : false));

  return {
    inCombat: Boolean(ctx),
    isOwnTurn: Boolean(ctx?.isOwnTurn),
    round: ctx?.round ?? null,
    turn: ctx?.turn ?? null,
    ownEpoch: ctx?.ownEpoch ?? (rawState.ownEpoch ?? null),
    globalEpoch: ctx?.globalEpoch ?? null,
    enforceBudget,
    authorityLimited,
    attacksPerAction,
    attacksRemaining,
    specialAttacks,
    dodging: Boolean(effectiveState.dodging),
    readyTrigger: String(effectiveState.readyTrigger ?? ''),
    slots: {
      action: {total: 1, remaining: actionUsed ? 0 : 1, used: actionUsed, weaponAttacksRemaining: attacksRemaining + specialAttacks},
      bonus: {total: 1, remaining: bonusUsed ? 0 : 1, used: bonusUsed},
      reaction: {total: 1, remaining: reactionUsed ? 0 : 1, used: reactionUsed, blocked: reactionBlocked},
      powerful: {total: 1, remaining: powerfulUsed ? 0 : 1, used: powerfulUsed},
      special: {
        total: actor?.type === 'npc' && (actor?.system?.legendaryActions?.max ?? 0) > 0 ? actor.system.legendaryActions.max : null,
        remaining: actor?.type === 'npc' && (actor?.system?.legendaryActions?.max ?? 0) > 0 ? (actor.system.legendaryActions.value ?? 0) : null,
        used: false
      }
    },
    state: effectiveState,
    context: ctx
  };
}

function evaluateEntryAvailability(rawEntry, actor, economy) {
  const {item, activity, resolution} = rawEntry;
  const category = rawEntry.category;
  const powerPool = Number(actor?.system?.power?.value ?? 0);
  const powerMax = Number(actor?.system?.power?.max ?? 0);
  const hasPowerPool = actor?.system?.power !== undefined;

  const cost = rawEntry.cost !== undefined ? rawEntry.cost : safeActivityCost(item, activity, actor);
  const uses = rawEntry.uses ?? safeUseStatus(item, actor);
  let ammoDepleted = false;
  let ammoLabel = '';

  if (item?.type === 'weapon' && actor) {
    try {
      const props = weaponProperties(item);
      const needsAmmo = Boolean(props.ammunition || activity?.ammunitionItem || (activity?.ammunitionCost ?? 0) > 0);
      if (needsAmmo) {
        const ammo = resolveAmmunitionItem(actor, activity, item);
        const reqCost = Math.max(1, Number(activity?.ammunitionCost ?? 1) || 1);
        const qty = Number(ammo?.system?.equipment?.quantity ?? 0);
        if (!ammo || qty < reqCost) {
          ammoDepleted = true;
          ammoLabel = ammo ? `${qty}/${reqCost} mun.` : 'Sem munição';
        } else {
          ammoLabel = `${qty} mun.`;
        }
      }
    } catch {
      // Ignore ammo check on partial mock items.
    }
  }

  let budgetUsed = false;
  let budgetReason = '';
  if (economy.inCombat && economy.enforceBudget && !(resolution?.ignoreBudget && activity?.activation !== 'legendary')) {
    try {
      activationPlan(economy.state, {
        context: economy.context,
        category: item?.type ?? 'common',
        activation: activity?.activation ?? category,
        attacksPerAction: economy.attacksPerAction,
        ignoreBudget: Boolean(resolution?.ignoreBudget),
        countsAsTechnique: resolution?.countsAsTechnique !== false,
        legendaryCost: Number(resolution?.legendaryCost ?? 1) || 1,
        legendaryValue: Number(actor?.system?.legendaryActions?.value ?? 0) || 0,
        legendaryMax: Number(actor?.system?.legendaryActions?.max ?? 0) || 0,
        authorityLimited: economy.authorityLimited
      });
    } catch (err) {
      budgetUsed = true;
      budgetReason = err.message;
    }

    if (!budgetUsed) {
      if (category === 'action') {
        if (item?.type === 'weapon') {
          if (economy.slots.action.used && economy.attacksRemaining <= 0 && economy.specialAttacks <= 0) {
            budgetUsed = true;
            budgetReason = 'Ação e ataques do turno já utilizados.';
          }
        } else if (economy.slots.action.used) {
          budgetUsed = true;
          budgetReason = 'Ação do turno já utilizada.';
        }
      } else if (category === 'bonus' && economy.slots.bonus.used) {
        budgetUsed = true;
        budgetReason = 'Ação Bônus do turno já utilizada.';
      } else if (category === 'powerful' && economy.slots.powerful.used) {
        budgetUsed = true;
        budgetReason = 'Ação Poderosa do turno já utilizada.';
      } else if (category === 'reaction' && economy.slots.reaction.used) {
        budgetUsed = true;
        budgetReason = economy.slots.reaction.blocked ? 'Reações bloqueadas por efeito ativo.' : 'Reação já utilizada.';
      }
    }
  } else if (activity?.activation === 'legendary') {
    const legCost = Math.max(1, Number(resolution?.legendaryCost ?? 1) || 1);
    const legVal = Number(actor?.system?.legendaryActions?.value ?? 0) || 0;
    if (legVal < legCost) {
      budgetUsed = true;
      budgetReason = `Ações lendárias insuficientes (${legVal}/${legCost}).`;
    }
  }

  // OP-RPG allows Overload on techniques when PP === 0, so only block PP when insufficient (or non-technique / insufficient pool).
  const canOverload = item?.type === 'technique' && hasPowerPool && powerMax > 0 && powerPool === 0 && cost > 0;
  const insufficientPP = hasPowerPool && cost > 0 && powerPool < cost && !canOverload && !rawEntry.active;

  const depleted = Boolean(uses.depleted || ammoDepleted);
  let disabledReason = '';
  if (uses.depleted) disabledReason = `Sem usos disponíveis (${uses.label}).`;
  else if (ammoDepleted) disabledReason = ammoLabel === 'Sem munição' ? 'Sem munição equipada.' : `Munição insuficiente (${ammoLabel}).`;
  else if (insufficientPP) disabledReason = `PP insuficientes (${powerPool}/${cost} PP).`;
  else if (budgetUsed) disabledReason = budgetReason || 'Ação indisponível neste turno.';

  const available = !depleted && !insufficientPP && !budgetUsed;

  const dmgFormula = String(activity?.damageFormula ?? '').trim();
  const dmgTypeLabel = resolution?.kind === 'healing'
    ? (resolution.healingType === 'temporary' ? 'PVT' : 'PV')
    : (DAMAGE_TYPES[resolution?.damageType] ?? '');
  const damageLabel = dmgFormula ? `${dmgFormula}${dmgTypeLabel ? ` ${dmgTypeLabel}` : ''}` : '';
  const hasRealAttack = resolution?.kind === 'attack'
    && (item?.type === 'weapon' || item?.type === 'technique' || Boolean(dmgFormula) || (resolution?.attackBonus !== null && resolution?.attackBonus !== undefined && resolution?.attackBonus !== ''));
  const rollLabel = hasRealAttack
    ? (rawEntry.attackBreakdown?.total !== undefined ? `${signedNumber(rawEntry.attackBreakdown.total)} acerto` : 'Jogada de ataque')
    : (resolution?.kind === 'save' && (resolution?.saveDC || resolution?.saveAttribute))
      ? `CD ${resolution.saveDC ?? '—'} · ${ATTRIBUTES[resolution.saveAttribute] ?? 'Salvaguarda'}`
      : '';
  const activationLabel = ACTIVATIONS[activity?.activation] ?? HUD_CATEGORIES[category]?.label ?? 'Especial';
  const costLabel = cost > 0 ? `${cost} PP${canOverload ? ' (Sobrecarga)' : ''}` : '';
  const typeLabel = CATEGORIES[item?.type] ?? 'Ação';
  const subtitle = item?.type === 'technique' && item?.system?.grade
    ? `${typeLabel} · ${item.system.grade}º Grau`
    : typeLabel;
  const img = item ? (item.img || safeArtwork(item)) : 'icons/svg/dice-target.svg';

  return {
    id: `${rawEntry.entryType}:${rawEntry.itemId}:${rawEntry.activityId}`,
    kind: rawEntry.entryType,
    category,
    itemId: rawEntry.itemId,
    itemUuid: rawEntry.itemUuid,
    itemType: item?.type ?? null,
    variantId: rawEntry.variantId ?? null,
    activityId: rawEntry.activityId,
    hakiKey: rawEntry.hakiKey ?? null,
    name: rawEntry.name,
    img,
    activation: activity?.activation ?? category,
    activationLabel,
    cost,
    costLabel,
    overload: canOverload,
    uses,
    ammoLabel,
    range: activity?.range ?? '',
    damageFormula: dmgFormula,
    damageType: resolution?.damageType ?? null,
    damageLabel,
    resolutionKind: resolution?.kind ?? 'utility',
    rollLabel,
    active: Boolean(rawEntry.active),
    toggle: Boolean(rawEntry.toggle),
    available,
    used: budgetUsed,
    depleted,
    insufficientPP,
    disabledReason,
    badges: [
      costLabel,
      uses.limited ? uses.label : '',
      ammoLabel,
      rawEntry.active ? 'Ativo' : ''
    ].filter(Boolean),
    tooltip: {
      title: rawEntry.name,
      subtitle,
      activationLabel,
      costLabel,
      usesLabel: uses.limited ? `${uses.label} usos` : '',
      rangeLabel: activity?.range ?? '',
      damageLabel,
      rollLabel,
      requirements: activity?.requirements || item?.system?.prerequisite || '',
      description: rawEntry.detail || plainTextFromHTML(item?.system?.description ?? ''),
      descriptionHTML: String(item?.system?.description ?? '')
    }
  };
}

function safeArtwork(item) {
  try {
    return contentArtwork(item);
  } catch {
    return item?.img || 'icons/svg/item-bag.svg';
  }
}

function buildCommonActionEntries(actor, economy) {
  if (!actor || actor.type === 'ship') return [];
  const items = [...(actor.items ?? [])];
  const entries = [];

  for (const [actionKey, label] of Object.entries(COMMON_ACTIONS)) {
    const isRelease = actionKey === 'release';
    const baseCategory = isRelease ? 'reaction' : 'action';
    const slot = economy.slots[baseCategory];
    const noReadyForRelease = isRelease && !economy.readyTrigger && !actor.getFlag?.('oprpg-native', 'lifecycle')?.concentration?.prepared;
    const budgetUsed = Boolean(economy.inCombat && economy.enforceBudget && slot?.used);
    const available = !budgetUsed && !noReadyForRelease;
    const disabledReason = noReadyForRelease
      ? 'Nenhuma ação preparada aguardando gatilho.'
      : budgetUsed
        ? `${HUD_CATEGORIES[baseCategory].label} já utilizada neste turno.`
        : '';

    entries.push({
      id: `common:${actionKey}:base`,
      kind: 'common',
      actionKey,
      useBonus: false,
      category: baseCategory,
      name: label,
      icon: COMMON_ACTION_ICONS[actionKey] ?? 'fa-solid fa-bolt',
      img: null,
      activation: baseCategory,
      activationLabel: HUD_CATEGORIES[baseCategory].label,
      cost: 0,
      costLabel: '',
      uses: {limited: false, value: null, max: null, depleted: false, label: ''},
      available,
      used: budgetUsed,
      depleted: false,
      disabledReason,
      active: actionKey === 'dodge' && economy.dodging,
      badges: actionKey === 'dodge' && economy.dodging ? ['Ativo'] : [],
      tooltip: {
        title: label,
        subtitle: 'Ação Comum de Combate',
        activationLabel: HUD_CATEGORIES[baseCategory].label,
        costLabel: '',
        usesLabel: '',
        rangeLabel: '',
        damageLabel: '',
        rollLabel: '',
        requirements: '',
        description: COMMON_ACTION_HINTS[actionKey] ?? '',
        descriptionHTML: `<p>${COMMON_ACTION_HINTS[actionKey] ?? ''}</p>`
      }
    });

    if (!isRelease && actor.system) {
      let grantedBonus = false;
      try {
        grantedBonus = commonActionActivation(actor.system, items, actionKey) === 'bonus';
      } catch {
        grantedBonus = false;
      }
      if (grantedBonus) {
        const bonusUsed = Boolean(economy.inCombat && economy.enforceBudget && economy.slots.bonus.used);
        entries.push({
          id: `common:${actionKey}:bonus`,
          kind: 'common',
          actionKey,
          useBonus: true,
          category: 'bonus',
          name: `${label} (Bônus)`,
          icon: COMMON_ACTION_ICONS[actionKey] ?? 'fa-solid fa-bolt',
          img: null,
          activation: 'bonus',
          activationLabel: HUD_CATEGORIES.bonus.label,
          cost: 0,
          costLabel: '',
          uses: {limited: false, value: null, max: null, depleted: false, label: ''},
          available: !bonusUsed,
          used: bonusUsed,
          depleted: false,
          disabledReason: bonusUsed ? 'Ação Bônus já utilizada neste turno.' : '',
          active: false,
          badges: ['Estilo / Característica'],
          tooltip: {
            title: `${label} · Ação Bônus`,
            subtitle: 'Ação Comum Aprimorada',
            activationLabel: HUD_CATEGORIES.bonus.label,
            costLabel: '',
            usesLabel: '',
            rangeLabel: '',
            damageLabel: '',
            rollLabel: '',
            requirements: '',
            description: COMMON_ACTION_HINTS[actionKey] ?? '',
            descriptionHTML: `<p>${COMMON_ACTION_HINTS[actionKey] ?? ''}</p>`
          }
        });
      }
    }
  }
  return entries;
}

function buildSubsystemSpecialEntries(actor) {
  if (!actor?.system || actor.type === 'ship') return [];
  const entries = [];
  const sys = actor.system;
  const items = [...(actor.items ?? [])];

  const pushSub = (subsystem, name, icon, description) => {
    entries.push({
      id: `subsystem:${subsystem}`,
      kind: 'subsystem',
      subsystem,
      category: 'special',
      name,
      icon,
      img: null,
      activation: 'other',
      activationLabel: 'Painel Tático',
      cost: 0,
      costLabel: '',
      uses: {limited: false, value: null, max: null, depleted: false, label: ''},
      available: true,
      used: false,
      depleted: false,
      disabledReason: '',
      active: false,
      badges: ['Painel'],
      tooltip: {
        title: name,
        subtitle: 'Controle Especial do Personagem',
        activationLabel: 'Especial',
        costLabel: '',
        usesLabel: '',
        rangeLabel: '',
        damageLabel: '',
        rollLabel: '',
        requirements: '',
        description,
        descriptionHTML: `<p>${description}</p>`
      }
    });
  };

  if ((sys.haki?.spent ?? 0) > 0 || (sys.haki?.learned?.length ?? 0) > 0 || items.some(i => i.type === 'hakiTalent')) {
    pushSub('haki', 'Controles de Haki', 'fa-solid fa-fire', 'Gerenciar talentos ativos, Escudo de Armamento e reservas de Haki.');
  }
  if ((sys.fruit?.category && sys.fruit.category !== 'none') || items.some(i => i.type === 'fruit' || i.system?.activity?.costFamily === 'fruit')) {
    pushSub('fruit', sys.fruit?.name?.trim() || 'Akuma no Mi', 'fa-solid fa-apple-whole', 'Alternar formas Zoan, Points, Despertar e recursos da Akuma no Mi.');
  }
  if (rokushikiLevel(sys) > 0) pushSub('rokushiki', 'Táticas · Rokushiki', 'fa-solid fa-hand-fist', '6 Habilidades, Resposta Perfeita, Aprendizado Rápido e Pontos de Rokushiki.');
  if (swordsmanLevel(sys) > 0) pushSub('swordsman', 'Táticas · Espadachim', 'fa-solid fa-khanda', 'Empunhadura de espadas, posturas, manobras e auras.');
  if (guerrilheiroLevel(sys) > 0) pushSub('guerrilheiro', 'Táticas · Guerrilheiro', 'fa-solid fa-crosshairs', 'Aptidão ativa, armas empunhadas, Pontos de Ordem e apoio.');
  if (atiradorLevel(sys) > 0) pushSub('atirador', 'Táticas · Atirador', 'fa-solid fa-bullseye', 'Caminho do Atirador, Munição, Alvo Travado e Rei Atirador');
  if (aventureiroLevel(sys) > 0) pushSub('aventureiro', 'Táticas · Aventureiro', 'fa-solid fa-hat-cowboy', 'Dados de Aventura, Wha-Pah, Domador e reações');
  if (brutamontesLevel(sys) > 0) pushSub('brutamontes', 'Táticas · Brutamontes', 'fa-solid fa-skull', 'Demônio Incarnado, Sede de Sangue, 8 Trigramas e Aposta Certa');
  if (espadachimLevel(sys) > 0) pushSub('espadachim', 'Táticas · Espadachim', 'fa-solid fa-khanda', 'Posturas, manobras, Empunhadura, Auras Bestiais e Aura Demoníaca');
  if (lutadorLevel(sys) > 0) pushSub('lutador', 'Táticas · Lutador', 'fa-solid fa-hand-fist', 'Combatente Selvagem, Feitos, Posições e Dados Brutais');
  if (ninjaLevel(sys) > 0) pushSub('ninja', 'Táticas · Ninja', 'fa-solid fa-user-ninja', 'Pontos Ninja, Ninjutsus, Estado Sombrio e Nindos');
  if (okamaLevel(sys) > 0) pushSub('okama', 'Táticas · Okama Kenpo', 'fa-solid fa-masks-theater', 'Proteger um Amigo, Makeup Armor, Golpes Sensíveis e Pontos Okama');
  if (samuraiLevel(sys) > 0) pushSub('samurai', 'Táticas · Samurai', 'fa-solid fa-sword', 'Estilo Ryu, Juramento, Concentração Total, Armadura Samurai e Sunacchi');
  if (blacklegLevel(sys) > 0) pushSub('blackleg', 'Táticas · Black Leg', 'fa-solid fa-shoe-prints', 'Diable/Ifrit Jambe, sequência de chutes e recursos.');
  if (cyborgLevel(sys) > 0) pushSub('cyborg', 'Táticas · Ciborgue', 'fa-solid fa-gears', 'Combustível, protocolos, modificações e tecnologias.');
  if (karateLevel(sys) > 0) pushSub('karate', 'Táticas · Karatê Homem-Peixe', 'fa-solid fa-water', 'Agarres, Bênção do Mar e técnicas aquáticas.');

  return entries;
}

export function classifyActorHudActions(actor, {
  combat = null,
  context = null,
  combatState = null,
  includeCommonActions = true,
  includeSubsystems = true,
  includeUnequippedWeapons = false,
  trackActions = null
} = {}) {
  ensureSystemParent(actor);
  const economy = buildActionEconomySummary(actor, {combat, context, combatState, trackActions});
  const buckets = {action: [], bonus: [], reaction: [], powerful: [], special: []};

  for (const item of actor?.items ?? []) {
    const extracted = extractItemHudActivities(item, {actor, includeUnequippedWeapons});
    for (const rawEntry of extracted) {
      const evaluated = evaluateEntryAvailability(rawEntry, actor, economy);
      if (buckets[evaluated.category]) buckets[evaluated.category].push(evaluated);
    }
  }

  if (includeCommonActions) {
    for (const commonEntry of buildCommonActionEntries(actor, economy)) {
      buckets[commonEntry.category]?.push(commonEntry);
    }
  }

  if (includeSubsystems) {
    for (const subEntry of buildSubsystemSpecialEntries(actor)) {
      buckets.special.push(subEntry);
    }
  }

  const byCategory = {};
  const categories = HUD_CATEGORY_ORDER.map(catId => {
    const meta = HUD_CATEGORIES[catId];
    const items = buckets[catId];
    const itemEntries = items.filter(e => e.kind !== 'common' && e.kind !== 'subsystem');
    const commonEntries = items.filter(e => e.kind === 'common');
    const subsystemEntries = items.filter(e => e.kind === 'subsystem');
    const slot = economy.slots[catId];
    const categoryData = {
      ...meta,
      slot,
      items,
      itemEntries,
      commonEntries,
      subsystemEntries,
      count: items.length,
      availableCount: items.filter(e => e.available).length
    };
    byCategory[catId] = categoryData;
    return categoryData;
  });

  return {
    categories,
    byCategory,
    flatEntries: categories.flatMap(c => c.items),
    economy
  };
}

export function buildMovementSummary(actor, combatState = null, sceneGrid = null, {combat = null, context = null, mode = 'distance', maxVisualSegments = 24} = {}) {
  ensureSystemParent(actor);
  const metersPerSquare = resolveGridMetersPerSquare(sceneGrid);
  const resolvedCombat = combat ?? globalThis.game?.combat ?? null;
  const ctx = context !== null ? context : safeCombatContext(resolvedCombat, actor);

  let speeds;
  try {
    if (actor?.system?.movement && actor?.system?.vitality) {
      speeds = movementSpeeds(actor.system, [...(actor.items ?? [])], actor.statuses);
    }
  } catch {
    speeds = null;
  }
  if (!speeds) {
    const fallbackModes = actor?.system?.movementModes ?? {};
    const dist = Number(fallbackModes.distance ?? actor?.system?.effectiveMovement ?? actor?.system?.movement?.distance ?? 9) || 0;
    speeds = {
      distance: dist,
      swimming: Number(fallbackModes.swimming ?? actor?.system?.movement?.swimming ?? 0) || 0,
      climbing: Number(fallbackModes.climbing ?? actor?.system?.movement?.climbing ?? 0) || 0,
      flying: Number(fallbackModes.flying ?? actor?.system?.movement?.flying ?? 0) || 0
    };
  }
  if (hakiEffect(actor, 'movement-zero') || hakiEffect(actor, 'authority-limited')) {
    speeds = {distance: 0, swimming: 0, climbing: 0, flying: 0};
  }

  const rawState = combatState ?? actor?.system?.combat?.state ?? {};
  const normalizedState = {...rawState, ownEpoch: rawState.ownEpoch ?? null};
  const selectedMode = Object.hasOwn(speeds, mode) ? mode : 'distance';
  const counter = movementCounter(normalizedState, {context: ctx, speeds, mode: selectedMode});

  const baseMeters = round2(counter.speed);
  const dashCount = Math.max(0, Math.trunc(Number(counter.dashes ?? 0) || 0));
  const extraDashMeters = round2(baseMeters * dashCount);
  const maxMeters = round2(counter.maximum);
  const spentMeters = round2(counter.spent);
  const remainingMeters = round2(counter.remaining);

  const baseSquares = metersToSquares(baseMeters, metersPerSquare);
  const dashSquares = metersToSquares(extraDashMeters, metersPerSquare);
  const maxSquares = metersToSquares(maxMeters, metersPerSquare);
  const spentSquares = metersToSquares(spentMeters, metersPerSquare);
  const remainingSquares = metersToSquares(remainingMeters, metersPerSquare);
  const baseRemainingSquares = round2(Math.max(0, baseSquares - spentSquares));
  const dashRemainingSquares = round2(Math.max(0, remainingSquares - baseRemainingSquares));
  const exceeded = Boolean(counter.exceeded);
  const exceededSquares = exceeded ? round2(Math.max(0, spentSquares - maxSquares)) : 0;

  const rawTotalSlots = Math.max(0, Math.ceil(Math.max(maxSquares, spentSquares)));
  const slotStep = rawTotalSlots > maxVisualSegments ? Math.ceil(rawTotalSlots / maxVisualSegments) : 1;
  const visualCount = slotStep > 1 ? Math.ceil(rawTotalSlots / slotStep) : rawTotalSlots;

  const segments = Array.from({length: visualCount}, (_, idx) => {
    const startSq = idx * slotStep;
    const endSq = Math.min(Math.max(maxSquares, spentSquares), (idx + 1) * slotStep);
    const span = Math.max(0.01, endSq - startSq);
    const spentInSlot = Math.min(span, Math.max(0, spentSquares - startSq));
    const spentRatio = round2(spentInSlot / span);
    const origin = startSq < baseSquares ? 'base' : startSq < maxSquares ? 'dash' : 'exceeded';

    let state = origin;
    let colorRole = origin === 'base' ? 'cyan' : origin === 'dash' ? 'amber' : 'danger';
    if (origin === 'exceeded') {
      state = 'exceeded';
      colorRole = 'danger';
    } else if (spentRatio >= 1) {
      state = 'spent';
      colorRole = 'spent';
    } else if (spentRatio > 0) {
      state = 'partial';
    }

    return {
      index: idx,
      squareNumber: idx + 1,
      startSquare: round2(startSq),
      endSquare: round2(endSq),
      origin,
      state,
      colorRole,
      spentRatio,
      remainingRatio: round2(1 - spentRatio)
    };
  });

  const modes = Object.fromEntries(Object.entries(speeds).map(([k, m]) => [k, {
    meters: round2(m),
    squares: metersToSquares(m, metersPerSquare),
    label: `${formatSquaresNumber(metersToSquares(m, metersPerSquare))} qds (${round2(m)} m)`
  }]));

  return {
    mode: selectedMode,
    metersPerSquare,
    ownEpoch: ctx?.ownEpoch ?? normalizedState.ownEpoch,
    epochResetApplied: normalizedState.ownEpoch !== (ctx?.ownEpoch ?? null),
    dashCount,
    baseMeters,
    extraDashMeters,
    maxMeters,
    spentMeters,
    remainingMeters,
    baseSquares,
    dashSquares,
    maxSquares,
    spentSquares,
    remainingSquares,
    baseRemainingSquares,
    dashRemainingSquares,
    exceeded,
    exceededSquares,
    label: `${formatSquaresNumber(remainingSquares)} / ${formatSquaresNumber(maxSquares)} qds`,
    spentLabel: `${formatSquaresNumber(spentSquares)} / ${formatSquaresNumber(maxSquares)} qds`,
    metersLabel: `${remainingMeters} / ${maxMeters} m`,
    segments,
    modes,
    planPreview(distanceMeters, extra = {}) {
      return movementPlan(normalizedState, {context: ctx, speeds, mode: selectedMode, distance: distanceMeters, ...extra});
    },
    counterPlan(amountMeters, extra = {}) {
      return movementCounterPlan(normalizedState, {context: ctx, speeds, mode: selectedMode, amount: amountMeters, ...extra});
    }
  };
}

export function buildPortraitSummary(actor) {
  ensureSystemParent(actor);
  const sys = actor?.system ?? {};
  const isShip = actor?.type === 'ship';
  const vitVal = Number(sys.vitality?.virtualValue ?? sys.vitality?.value ?? 0) || 0;
  const vitMax = Math.max(0, Number(sys.vitality?.max ?? 0) || 0);
  const vitTemp = Math.max(0, Number(sys.vitality?.temporary ?? 0) || 0);
  const vitNeg = Math.max(0, Number(sys.vitality?.negative ?? 0) || 0);
  const powVal = Math.max(0, Number(sys.power?.value ?? 0) || 0);
  const powMax = Math.max(0, Number(sys.power?.max ?? 0) || 0);

  let numbers = null;
  if (!isShip && sys.attributes) {
    try {
      numbers = actorNumbers(sys, actor?.type ?? 'character');
    } catch {
      numbers = null;
    }
  }

  const initVal = numbers?.initiative ?? 0;
  const portraitImg = sys.appearance?.portraitMode === 'token'
    ? (actor?.token?.texture?.src ?? actor?.prototypeToken?.texture?.src ?? actor?.img)
    : actor?.img;

  const activeConditionIds = isShip
    ? []
    : [...conditionSet(actor?.statuses ?? [], {...(sys.vitality ?? {}), dead: Boolean(sys.vitalityState?.dead)})];

  const conditions = activeConditionIds.map(id => ({
    id,
    label: CONDITIONS[id] ?? id,
    icon: conditionIcon(id)
  }));

  const styles = sys.progression?.styles ?? [];
  const styleLabel = styles.length
    ? styles.map(s => `${s.name} ${s.levels}`).join(' / ')
    : (sys.identity?.combatStyle?.trim() || (actor?.type === 'npc' ? `ND ${sys.challenge ?? '0'}` : ''));

  return {
    actorId: actor?.id ?? null,
    actorUuid: actor?.uuid ?? null,
    name: actor?.name ?? 'Personagem',
    type: actor?.type ?? 'character',
    isShip,
    img: portraitImg || 'icons/svg/mystery-man.svg',
    level: Number(sys.progression?.level ?? 1) || 1,
    styleLabel,
    vitality: {
      value: vitVal,
      max: vitMax,
      temporary: vitTemp,
      negative: vitNeg,
      dead: Boolean(sys.vitalityState?.dead),
      percent: vitMax > 0 ? Math.max(0, Math.min(100, Math.round((vitVal / vitMax) * 100))) : 0
    },
    power: {
      value: powVal,
      max: powMax,
      percent: powMax > 0 ? Math.max(0, Math.min(100, Math.round((powVal / powMax) * 100))) : 0
    },
    defense: {
      rating: Number(sys.defense?.rating ?? 10) || 10,
      breakdown: sys.defense?.breakdown ?? null
    },
    initiative: {
      value: initVal,
      signed: signedNumber(initVal)
    },
    haki: {
      stage: sys.haki?.stage ?? 'Latente',
      shield: Math.max(0, Number(sys.haki?.shield ?? 0) || 0),
      shieldMax: Math.max(0, Number(sys.haki?.shieldMax ?? 0) || 0),
      shieldActive: Boolean(sys.haki?.active?.includes?.('endurecimento-defensivo')),
      active: [...(sys.haki?.active ?? [])]
    },
    exhaustion: {
      value: Math.max(0, Number(sys.exhaustion ?? 0) || 0),
      effective: isShip ? 0 : Math.max(0, Number(swordsmanExhaustion(sys)) || 0)
    },
    hitDice: {
      available: Math.max(0, Number(sys.hitDice?.available ?? 0) || 0),
      max: Math.max(0, Number(sys.hitDice?.max ?? 0) || 0),
      faces: Number(sys.hitDice?.faces ?? 8) || 8
    },
    legendaryActions: actor?.type === 'npc' && (sys.legendaryActions?.max ?? 0) > 0
      ? {value: sys.legendaryActions.value ?? 0, max: sys.legendaryActions.max}
      : null,
    conditions
  };
}

export function buildStatsDrawer(actor) {
  ensureSystemParent(actor);
  const sys = actor?.system ?? {};
  if (!actor || actor.type === 'ship') {
    return {attributes: [], saves: [], skills: [], skillGroups: []};
  }

  let numbers;
  try {
    numbers = actorNumbers(sys, actor.type ?? 'character');
  } catch {
    const level = Math.max(1, Math.min(20, Number(sys.progression?.level ?? 1) || 1));
    const prof = Number(sys.proficiency?.bonus ?? proficiencyBonus(level)) || 2;
    const attrs = Object.fromEntries(HUD_ATTRIBUTE_ORDER.map(id => {
      const base = Number(sys.attributes?.[id]?.base ?? 10) || 10;
      const mod = Number.isFinite(sys.attributes?.[id]?.modifier) ? sys.attributes[id].modifier : attributeModifier(base);
      return [id, {base, modifier: mod, testModifier: mod, label: ATTRIBUTES[id], saveTotal: mod, signedModifier: signedNumber(mod), saveProficient: Boolean(sys.attributes?.[id]?.saveProficient)}];
    }));
    numbers = {attributes: attrs, proficiency: prof, exhaustion: Number(sys.exhaustion ?? 0) || 0, initiative: attrs.dexterity.modifier};
  }

  const attributes = HUD_ATTRIBUTE_ORDER.map(id => {
    const a = numbers.attributes[id];
    const mod = a.testModifier ?? a.modifier ?? 0;
    return {
      id,
      label: ATTRIBUTES[id],
      abbreviation: ATTRIBUTE_ABBREVIATIONS[id],
      base: a.base,
      modifier: mod,
      signedModifier: signedNumber(mod),
      saveTotal: a.saveTotal ?? mod,
      signedSave: signedNumber(a.saveTotal ?? mod),
      saveProficient: Boolean(a.saveProficient)
    };
  });

  const saves = attributes.map(a => ({
    id: a.id,
    label: a.label,
    abbreviation: a.abbreviation,
    total: a.saveTotal,
    signed: a.signedSave,
    proficient: a.saveProficient
  }));

  const rawSkills = Object.entries(SKILLS).map(([id, cfg]) => {
    const source = sys.skills?.[id] ?? {};
    const attrKey = skillAttribute(id, source);
    const attr = numbers.attributes[attrKey];
    const halfProficient = Boolean(source.halfProficient || (!source.proficient && hasLearnedTraining(actor, 'versatilidade-humana')));
    let total = source.total;
    if (!Number.isFinite(total)) {
      try {
        total = skillCheck({
          attributeValue: attr?.base ?? 10,
          proficiency: numbers.proficiency,
          proficient: Boolean(source.proficient),
          multiplier: [0.5, 1, 1.5, 2].includes(source.multiplier) ? source.multiplier : 1,
          bonus: Number(source.bonus ?? 0) || 0,
          exhaustion: Math.min(6, Math.max(0, numbers.exhaustion))
        }).bonus + (halfProficient ? Math.floor(numbers.proficiency / 2) : 0);
      } catch {
        total = (attr?.modifier ?? 0) + (halfProficient ? Math.floor(numbers.proficiency / 2) : 0);
      }
    }
    const passiveBonus = Number(source.passiveBonus ?? 0) || 0;
    return {
      id,
      label: cfg.label,
      attribute: attrKey,
      attributeAbbreviation: ATTRIBUTE_ABBREVIATIONS[attrKey],
      proficient: Boolean(source.proficient),
      halfProficient,
      multiplier: Number(source.effectiveMultiplier ?? source.multiplier ?? 1) || 1,
      total,
      signed: signedNumber(total),
      passive: Number.isFinite(source.passive) ? source.passive : 10 + total + passiveBonus
    };
  });

  const skills = [...rawSkills].sort((a, b) => ptCollator.compare(a.label, b.label));
  const skillGroups = ['strength', 'dexterity', 'constitution', 'wisdom', 'will', 'presence'].map(attrId => ({
    attribute: attrId,
    label: ATTRIBUTES[attrId],
    abbreviation: ATTRIBUTE_ABBREVIATIONS[attrId],
    skills: rawSkills.filter(s => s.attribute === attrId).sort((a, b) => ptCollator.compare(a.label, b.label))
  })).filter(group => group.skills.length > 0);

  return {
    proficiencyBonus: numbers.proficiency,
    attributes,
    saves,
    skills,
    skillGroups
  };
}

export function buildCombatHudData(actor, {
  combat = null,
  sceneGrid = null,
  combatState = null,
  includeCommonActions = true,
  includeSubsystems = true,
  includeUnequippedWeapons = false,
  trackActions = null
} = {}) {
  if (!actor) {
    return {
      supported: false,
      isShip: false,
      actorId: null,
      actorUuid: null,
      isOwner: false,
      inCombat: false,
      isOwnTurn: false,
      canEndTurn: false,
      economy: null,
      movement: null,
      portrait: null,
      drawer: null,
      categories: [],
      byCategory: {}
    };
  }

  ensureSystemParent(actor);
  const isShip = actor.type === 'ship';
  const resolvedCombat = combat ?? globalThis.game?.combat ?? null;
  const ctx = isShip ? null : safeCombatContext(resolvedCombat, actor);

  if (isShip) {
    return {
      supported: false,
      isShip: true,
      actorId: actor.id ?? null,
      actorUuid: actor.uuid ?? null,
      isOwner: Boolean(actor.isOwner),
      inCombat: false,
      isOwnTurn: false,
      canEndTurn: false,
      economy: null,
      movement: null,
      portrait: buildPortraitSummary(actor),
      drawer: buildStatsDrawer(actor),
      categories: [],
      byCategory: {}
    };
  }

  const classified = classifyActorHudActions(actor, {
    combat: resolvedCombat,
    context: ctx,
    combatState,
    includeCommonActions,
    includeSubsystems,
    includeUnequippedWeapons,
    trackActions
  });

  const movement = buildMovementSummary(actor, combatState, sceneGrid, {
    combat: resolvedCombat,
    context: ctx
  });

  const portrait = buildPortraitSummary(actor);
  const drawer = buildStatsDrawer(actor);
  const isOwner = Boolean(actor.isOwner ?? true);
  const canEndTurn = Boolean(isOwner && classified.economy.inCombat && classified.economy.isOwnTurn);

  return {
    supported: true,
    isShip: false,
    actorId: actor.id ?? null,
    actorUuid: actor.uuid ?? null,
    isOwner,
    inCombat: classified.economy.inCombat,
    isOwnTurn: classified.economy.isOwnTurn,
    canEndTurn,
    economy: classified.economy,
    movement,
    portrait,
    drawer,
    categories: classified.categories,
    byCategory: classified.byCategory
  };
}
