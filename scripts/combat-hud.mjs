import {
  HUD_CATEGORY_ORDER,
  HUD_CATEGORIES,
  buildCombatHudData,
  computeTokenStepDistanceMeters,
  formatSquaresNumber,
  safeCombatContext,
  squaresToMeters
} from './combat-hud-data.mjs';
import {issueSheetDialogSession, issueSheetRollToken} from './chat-auth.mjs';
import {nativePrompt, promptRollMode, resolveRollShortcut, searchText} from './dialog-ui.mjs';
import {DIRECT_ACTIVITY_TYPES, activityUseDialog} from './activity-use-ui.mjs';
import {executeItemFromHotbar} from './hotbar.mjs';
import {performCommonAction, trackMovement} from './action-services.mjs';
import {actorCommand} from './services.mjs';
import {movementCounterPlan, movementSpeeds} from './mechanics.mjs';
import {hakiControls, useHakiTalent} from './haki-use.mjs';
import {needsConfirmation} from './haki-controls-rules.mjs';
import {openHakiControls} from './haki-panel.mjs';
import {consumeEquipment} from './inventory.mjs';
import {longRestDialog, shortRestDialog} from './classic-dialogs.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {SKILLS} from './engine.mjs';

const MODULE_NS = 'oprpg-native';
const HUD_APP_ID = 'oprpg-combat-hud';
const RENDER_DEBOUNCE_MS = 40;

const HAKI_PANEL_ONLY_KEYS = new Set([
  'ver-o-futuro',
  'vidente',
  'clarividencia',
  'clarividencia:isencao',
  'previsao-sobrenatural',
  'ataque-infuso',
  'chama-do-armamento',
  'superacao-majestosa',
  'antecipar-movimentos',
  'presenca-esmagadora:dados',
  'emissao-defensiva',
  'autoridade-do-rei',
  'soberania-do-rei',
  'emissao-de-autoridade'
]);

const priorTokenPositions = new WeakMap();
const handledClickEvents = new WeakSet();

let hudInstance = null;
let hooksRegistered = false;
let settingsRegistered = false;

const esc = value => globalThis.foundry?.utils?.escapeHTML?.(String(value ?? ''))
  ?? String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

function getSetting(key, fallback) {
  try {
    if (globalThis.game?.settings?.settings?.has?.(`${MODULE_NS}.${key}`) || typeof globalThis.game?.settings?.get === 'function') {
      const value = globalThis.game.settings.get(MODULE_NS, key);
      return value === undefined ? fallback : value;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

async function setSetting(key, value) {
  try {
    if (typeof globalThis.game?.settings?.set === 'function') {
      return await globalThis.game.settings.set(MODULE_NS, key, value);
    }
  } catch {
    return value;
  }
  return value;
}

function notifyError(error) {
  const message = error?.message || String(error ?? 'Operação não concluída.');
  globalThis.ui?.notifications?.error?.(message);
  console.error('OP RPG · Combat HUD', error);
}

class FallbackApplicationV2 {
  constructor(options = {}) {
    this.options = {...(this.constructor.DEFAULT_OPTIONS ?? {}), ...options};
    this.id = this.options.id ?? HUD_APP_ID;
    this.element = null;
    this.rendered = false;
  }

  async _prepareContext(_options = {}) {
    return {};
  }

  async render(options = {}) {
    const context = await this._prepareContext(options);
    const html = await this._renderHTML(context, options);
    if (!this.element && typeof globalThis.document?.createElement === 'function') {
      const tag = this.options.tag || 'aside';
      const el = globalThis.document.createElement(tag);
      el.id = this.id;
      for (const cls of this.options.classes ?? []) el.classList.add(cls);
      globalThis.document.body?.appendChild?.(el);
      this.element = el;
    }
    if (this.element) {
      this._replaceHTML(html, this.element, options);
    }
    this.rendered = true;
    await this._onRender?.(context, options);
    return this;
  }

  async close(_options = {}) {
    this.element?.remove?.();
    this.element = null;
    this.rendered = false;
    return this;
  }
}

const BaseApplicationV2 = globalThis.foundry?.applications?.api?.ApplicationV2 ?? FallbackApplicationV2;

function resolveControlledTokenCandidate() {
  const controlled = globalThis.canvas?.tokens?.controlled ?? [];
  for (const token of controlled) {
    const actor = token?.actor ?? token?.document?.actor ?? null;
    if (!actor || actor.type === 'ship') continue;
    const canView = Boolean(
      actor.isOwner
      || globalThis.game?.user?.isGM
      || actor.testUserPermission?.(globalThis.game?.user, 'OBSERVER')
    );
    if (canView) {
      return {
        actor,
        tokenDoc: token.document ?? token
      };
    }
  }
  return null;
}

export function resolveHudTarget({combat = globalThis.game?.combat ?? null, allowCharacterFallback = false} = {}) {
  const controlled = resolveControlledTokenCandidate();
  if (controlled) return controlled;

  if (combat?.started) {
    const activeTurn = combat.combatant ?? null;
    if (activeTurn?.actor && activeTurn.actor.type !== 'ship' && activeTurn.actor.isOwner) {
      return {actor: activeTurn.actor, tokenDoc: activeTurn.token ?? null};
    }
    const userChar = globalThis.game?.user?.character ?? null;
    if (userChar && userChar.type !== 'ship') {
      const match = [...(combat.combatants ?? [])].find(c => c.actor?.uuid === userChar.uuid || c.actor?.id === userChar.id);
      if (match?.actor?.isOwner) {
        return {actor: match.actor, tokenDoc: match.token ?? null};
      }
    }
    if (!globalThis.game?.user?.isGM) {
      const owned = [...(combat.combatants ?? [])].find(c => c.actor && c.actor.type !== 'ship' && c.actor.isOwner);
      if (owned) return {actor: owned.actor, tokenDoc: owned.token ?? null};
    }
  }

  if (allowCharacterFallback) {
    const char = globalThis.game?.user?.character ?? null;
    if (char && char.type !== 'ship' && char.isOwner) {
      const sceneToken = [...(globalThis.canvas?.tokens?.placeables ?? [])]
        .find(t => t?.actor?.uuid === char.uuid || t?.actor?.id === char.id);
      return {actor: char, tokenDoc: sceneToken?.document ?? null};
    }
  }

  return null;
}

async function applyActorMovementTrack(actor, moveOptions, combat = globalThis.game?.combat ?? null) {
  if (combat && combat === globalThis.game?.combat && typeof combat.getFlag === 'function') {
    return trackMovement(actor, moveOptions);
  }
  const ctx = safeCombatContext(combat, actor);
  return actorCommand(actor, async () => {
    const speeds = movementSpeeds(actor.system, [...(actor.items ?? [])], actor.statuses);
    const plan = movementCounterPlan(actor.system.combat.state ?? {}, {
      ...moveOptions,
      context: ctx,
      speeds
    });
    await actor.update({'system.combat.state': plan.state});
    return plan;
  });
}

export async function handleHudTokenMovement(tokenDoc, changes, options = {}, userId = null, explicitPrior = null) {
  if (!tokenDoc || !changes || (changes.x === undefined && changes.y === undefined)) return null;
  if (options?.teleport || options?._opSkipHudMovement) {
    priorTokenPositions.delete(tokenDoc);
    return null;
  }

  const currentUserId = globalThis.game?.user?.id ?? null;
  if (userId && currentUserId && userId !== currentUserId) {
    priorTokenPositions.delete(tokenDoc);
    return null;
  }

  const actor = tokenDoc.actor ?? null;
  if (!actor || actor.type === 'ship' || !actor.isOwner) {
    priorTokenPositions.delete(tokenDoc);
    return null;
  }

  const combat = options?.combat ?? globalThis.game?.combat ?? null;
  const ctx = safeCombatContext(combat, actor);
  if (!ctx) {
    priorTokenPositions.delete(tokenDoc);
    return null;
  }

  const prior = explicitPrior ?? options?._opHudPriorPos ?? priorTokenPositions.get(tokenDoc) ?? null;
  priorTokenPositions.delete(tokenDoc);

  const originSnap = prior
    ? {x: Number(prior.x ?? 0), y: Number(prior.y ?? 0), parent: tokenDoc.parent}
    : tokenDoc;
  const targetChanges = {
    x: changes.x !== undefined ? changes.x : tokenDoc.x,
    y: changes.y !== undefined ? changes.y : tokenDoc.y
  };
  const sceneGrid = tokenDoc.parent?.grid ?? globalThis.canvas?.scene?.grid ?? null;
  const meters = computeTokenStepDistanceMeters(originSnap, targetChanges, sceneGrid);
  if (!(meters > 0)) return null;

  try {
    return await applyActorMovementTrack(actor, {amount: meters}, combat);
  } catch (error) {
    globalThis.ui?.notifications?.warn?.(error.message || String(error));
    return null;
  }
}

function renderJollyRogerSVG({compact = false} = {}) {
  return `<svg class="op-hud-svg op-hud-jolly-svg ${compact ? 'is-compact' : ''}" viewBox="0 0 64 56" aria-hidden="true">
    ${compact ? '<path d="M18 14 C34 10, 50 18, 60 28 C48 27, 36 33, 24 34 Z" fill="#8b1b18" stroke="#3c0b09" stroke-width="1.5"/>' : ''}
    <line x1="16" y1="53" x2="7" y2="7" stroke="#5c391b" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="7" cy="6" r="3" fill="#e5be5c" stroke="#5a3d12" stroke-width="1.2"/>
    <path d="M10 10 C24 5, 39 10, 50 7 C47 16, 49 23, 52 31 C39 32, 26 27, 13 31 Z" fill="#171920" stroke="#363944" stroke-width="1.4"/>
    <g transform="translate(31 19) rotate(-8)">
      <line x1="-10" y1="7" x2="10" y2="-3" stroke="#f2ead9" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="-10" y1="-3" x2="10" y2="7" stroke="#f2ead9" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="0" cy="-1" r="6" fill="#f7f0e2" stroke="#221912" stroke-width="1"/>
      <rect x="-4" y="3" width="8" height="3.5" rx="1.2" fill="#f7f0e2" stroke="#221912" stroke-width="0.9"/>
      <circle cx="-2.2" cy="-1" r="1.4" fill="#171920"/>
      <circle cx="2.2" cy="-1" r="1.4" fill="#171920"/>
      <path d="M-9 -4 Q0 -6 9 -4" fill="none" stroke="#e4b740" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-6 -4 C-5 -10, 5 -10, 6 -4 Z" fill="#e4b740" stroke="#7d5813" stroke-width="0.9"/>
      <path d="M-6 -4.5 Q0 -5.5 6 -4.5" fill="none" stroke="#b9221d" stroke-width="1.7"/>
    </g>
  </svg>`;
}

function renderHelmSVG() {
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315].map(deg => `
    <g transform="rotate(${deg} 32 32)">
      <line x1="32" y1="24" x2="32" y2="4" stroke="#d5a244" stroke-width="3" stroke-linecap="round"/>
      <circle cx="32" cy="3.5" r="2.1" fill="#f3d47d" stroke="#6d4b12" stroke-width="0.9"/>
    </g>`).join('');
  return `<svg class="op-hud-svg op-hud-helm-svg" viewBox="0 0 64 64" aria-hidden="true">
    ${spokes}
    <circle cx="32" cy="32" r="20" fill="none" stroke="#9e6d24" stroke-width="5"/>
    <circle cx="32" cy="32" r="20" fill="none" stroke="#f0c869" stroke-width="1.8"/>
    <circle cx="32" cy="32" r="8" fill="#5b3919" stroke="#f0c869" stroke-width="2"/>
    <circle cx="32" cy="32" r="3" fill="#f5da88"/>
  </svg>`;
}

function renderAnchorSVG() {
  return `<svg class="op-hud-svg op-hud-anchor-svg" viewBox="0 0 40 44" aria-hidden="true">
    <circle cx="20" cy="6.5" r="4" fill="none" stroke="#f0c869" stroke-width="2.4"/>
    <line x1="20" y1="10.5" x2="20" y2="36" stroke="#e4b653" stroke-width="3.2" stroke-linecap="round"/>
    <line x1="12" y1="16" x2="28" y2="16" stroke="#f0c869" stroke-width="3" stroke-linecap="round"/>
    <path d="M7 27 C8 36, 15 39, 20 39 C25 39, 32 36, 33 27" fill="none" stroke="#e4b653" stroke-width="3.2" stroke-linecap="round"/>
    <polygon points="5,28 9,23 11,29" fill="#f5da88" stroke="#6c4913" stroke-width="0.8"/>
    <polygon points="35,28 31,23 29,29" fill="#f5da88" stroke="#6c4913" stroke-width="0.8"/>
  </svg>`;
}

function renderEntryButtonHTML(entry, {isOwner = false, compact = false} = {}) {
  const classes = [
    'op-hud-action-btn',
    `op-hud-action-btn--${entry.kind}`,
    compact ? 'op-hud-action-btn--compact' : '',
    entry.active ? 'is-active' : '',
    entry.used ? 'is-used' : '',
    entry.depleted ? 'is-depleted' : '',
    !entry.available ? 'is-unavailable' : '',
    entry.insufficientPP ? 'is-low-pp' : ''
  ].filter(Boolean).join(' ');

  const badges = [];
  if (entry.overload) {
    badges.push(`<span class="op-hud-badge op-hud-badge--overload" title="Sobrecarga">SOB</span>`);
  } else if (entry.cost > 0) {
    badges.push(`<span class="op-hud-badge op-hud-badge--cost">${esc(entry.cost)} PP</span>`);
  }
  if (entry.uses?.limited) {
    badges.push(`<span class="op-hud-badge op-hud-badge--uses">${esc(entry.uses.label)}</span>`);
  } else if (entry.ammoLabel) {
    badges.push(`<span class="op-hud-badge op-hud-badge--ammo">${esc(entry.ammoLabel)}</span>`);
  }
  if (entry.active) {
    badges.push(`<span class="op-hud-badge op-hud-badge--active" aria-hidden="true">Ativo</span>`);
  }

  const artHTML = entry.img && !compact
    ? `<img class="op-hud-btn-img" src="${esc(entry.img)}" alt="" loading="lazy">`
    : `<i class="${esc(entry.icon || 'fa-solid fa-bolt')} op-hud-btn-icon" aria-hidden="true"></i>`;

  const subMeta = !compact ? (entry.rollLabel || entry.damageLabel || '') : '';

  return `<button type="button"
    class="${classes}"
    data-action="executeEntry"
    data-entry-id="${esc(entry.id)}"
    data-entry-kind="${esc(entry.kind)}"
    data-hud-category="${esc(entry.category)}"
    data-item-id="${esc(entry.itemId ?? '')}"
    data-variant-id="${esc(entry.variantId ?? '')}"
    data-action-key="${esc(entry.actionKey ?? '')}"
    data-available="${String(Boolean(entry.available))}"
    aria-label="${esc(entry.name)}"
    ${entry.toggle ? `aria-pressed="${String(Boolean(entry.active))}"` : ''}
    ${!isOwner ? 'disabled' : ''}>
    <span class="op-hud-btn-art">${artHTML}</span>
    <span class="op-hud-btn-caption">
      <span class="op-hud-btn-top">
        <span class="op-hud-btn-name">${esc(entry.name)}</span>
        ${badges.length ? `<span class="op-hud-btn-badges">${badges.join('')}</span>` : ''}
      </span>
      ${subMeta ? `<span class="op-hud-btn-meta">${esc(subMeta)}</span>` : ''}
    </span>
  </button>`;
}

function renderCategorySectionHTML(cat, hudData, {commonCollapsed = false} = {}) {
  const {isOwner, economy} = hudData;
  const primaryEntries = [...(cat.itemEntries ?? []), ...(cat.subsystemEntries ?? [])];
  const allCommonEntries = cat.commonEntries ?? [];
  const releaseEntry = cat.id === 'reaction' ? allCommonEntries.find(e => e.actionKey === 'release') : null;
  const commonEntries = releaseEntry ? allCommonEntries.filter(e => e.actionKey !== 'release') : allCommonEntries;
  const hasPrimary = primaryEntries.length > 0;
  const hasCommon = commonEntries.length > 0;
  const showCommonExpanded = hasCommon && (!commonCollapsed || !hasPrimary);

  let headerMetaHTML = '';
  if (cat.id === 'special') {
    headerMetaHTML = `<span class="op-hud-special-count" title="Recursos e passivas acionáveis">${esc(cat.availableCount)}</span>`;
  } else if (Number.isFinite(cat.slot?.total)) {
    const pips = [];
    for (let i = 0; i < cat.slot.total; i++) {
      const avail = i < cat.slot.remaining;
      pips.push(`<span class="op-hud-pip ${avail ? 'is-available' : 'is-spent'}" aria-hidden="true"></span>`);
    }
    headerMetaHTML = `<span class="op-hud-slot-indicator" title="${esc(cat.slot.remaining)}/${esc(cat.slot.total)} disponível">${pips.join('')}</span>`;
  }

  const extraAttacks = cat.id === 'action' && economy.attacksPerAction > 1
    ? `<span class="op-hud-attacks-pill" title="Ataques por ação">Atq ${esc(economy.attacksRemaining)}/${esc(economy.attacksPerAction)}</span>`
    : '';

  const commonToggleHTML = hasCommon && hasPrimary
    ? `<button type="button" class="op-hud-common-toggle ${showCommonExpanded ? 'is-expanded' : ''}" data-action="toggleCommonGroup" data-category="${esc(cat.id)}" aria-expanded="${String(showCommonExpanded)}" title="Alternar ações comuns de ${esc(cat.label)}">
        <span>Comuns (${esc(commonEntries.length)})</span>
      </button>`
    : '';

  const subbarHTML = (commonToggleHTML || extraAttacks)
    ? `<div class="op-hud-cat-subbar">${commonToggleHTML}${extraAttacks}</div>`
    : '';

  const emptyHTML = !hasPrimary && !hasCommon && !releaseEntry
    ? `<div class="op-hud-category-empty"><span>Nenhuma ação</span></div>`
    : '';

  const releaseHTML = releaseEntry
    ? `<button type="button" class="op-hud-release-btn ${releaseEntry.available ? 'is-ready' : 'is-unavailable'}" data-action="executeEntry" data-entry-id="${esc(releaseEntry.id)}" data-entry-kind="common" data-hud-category="reaction" data-action-key="release" data-available="${String(Boolean(releaseEntry.available))}" ${!isOwner ? 'disabled' : ''}>
        <i class="fa-solid fa-bolt" aria-hidden="true"></i>
        <span>Executar ação preparada</span>
      </button>`
    : '';

  return `<section class="op-hud-category op-hud-category--${esc(cat.id)} ${cat.slot?.available === false ? 'is-slot-spent' : ''} ${cat.count === 0 ? 'is-empty' : ''}"
    data-hud-category="${esc(cat.id)}"
    data-slot-available="${String(Boolean(cat.slot?.available ?? true))}"
    aria-label="${esc(cat.label)}">
    <header class="op-hud-category-header">
      <div class="op-hud-category-title">
        <i class="${esc(cat.icon)}" aria-hidden="true"></i>
        <span>${esc(cat.label)}</span>
      </div>
      ${headerMetaHTML}
    </header>
    ${subbarHTML}
    <div class="op-hud-category-body">
      ${hasPrimary ? `<div class="op-hud-entries op-hud-entries--items">${primaryEntries.map(entry => renderEntryButtonHTML(entry, {isOwner, compact: false})).join('')}</div>` : ''}
      ${hasCommon ? `<div class="op-hud-entries op-hud-entries--common ${showCommonExpanded ? 'is-expanded' : 'is-collapsed'}" data-common-group="${esc(cat.id)}" ${showCommonExpanded ? '' : 'hidden'}>${commonEntries.map(entry => renderEntryButtonHTML(entry, {isOwner, compact: true})).join('')}</div>` : ''}
      ${emptyHTML}
    </div>
    ${releaseHTML}
  </section>`;
}

const HUD_SIZE_PRESETS = Object.freeze({
  compact: {label: 'Compacto', hint: 'Lateral esquerda · formato enxuto'},
  medium: {label: 'Médio', hint: 'Ao lado do Ping/FPS até a lixeira'},
  large: {label: 'Grande', hint: 'Do Latency até antes do chat'}
});

function renderSizeMenuHTML(currentSize = 'medium', open = false) {
  const buttons = Object.entries(HUD_SIZE_PRESETS).map(([key, cfg]) => {
    const active = key === currentSize;
    return `<button type="button" class="op-hud-size-option ${active ? 'is-active' : ''}" data-action="setHudSize" data-hud-size="${esc(key)}" role="menuitemradio" aria-checked="${String(active)}">
      <span class="op-hud-size-check"><i class="fa-solid ${active ? 'fa-check' : 'fa-up-right-and-down-left-from-center'}" aria-hidden="true"></i></span>
      <span class="op-hud-size-copy">
        <strong>${esc(cfg.label)}</strong>
        <small>${esc(cfg.hint)}</small>
      </span>
    </button>`;
  }).join('');
  return `<div class="op-hud-size-menu op-hud-panel ${open ? 'is-open' : ''}" data-hud-size-menu role="menu" aria-label="Tamanho da HUD" ${open ? '' : 'hidden'}>
    <header class="op-hud-size-menu-header">
      <i class="fa-solid fa-sliders" aria-hidden="true"></i>
      <span>Tamanho da HUD</span>
    </header>
    <div class="op-hud-size-options">${buttons}</div>
  </div>`;
}

function renderDrawerHTML(drawer, {isOwner = false, drawerOpen = false, drawerTab = 'attributes', skillFilter = ''} = {}) {
  const normalizedFilter = searchText(skillFilter).trim();

  const attributesHTML = (drawer.attributes ?? []).map(attr => `
    <button type="button" class="op-hud-stat-row" data-action="rollAttribute" data-attribute="${esc(attr.id)}" data-save="false" ${!isOwner ? 'disabled' : ''} title="Rolar teste de ${esc(attr.label)} (Shift: Vantagem · Alt: Desvantagem · Ctrl: Normal)">
      <span class="op-hud-stat-abbr">${esc(attr.abbreviation)}</span>
      <span class="op-hud-stat-name">${esc(attr.label)} <small>(${esc(attr.base)})</small></span>
      <strong class="op-hud-stat-mod">${esc(attr.signedModifier)}</strong>
    </button>
  `).join('');

  const savesHTML = (drawer.saves ?? []).map(save => `
    <button type="button" class="op-hud-stat-row ${save.proficient ? 'is-proficient' : ''}" data-action="rollAttribute" data-attribute="${esc(save.id)}" data-save="true" ${!isOwner ? 'disabled' : ''} title="Rolar salvaguarda de ${esc(save.label)}">
      <span class="op-hud-prof-dot ${save.proficient ? 'is-filled' : ''}" aria-hidden="true"></span>
      <span class="op-hud-stat-name">${esc(save.label)}</span>
      <strong class="op-hud-stat-mod">${esc(save.signed ?? save.signedTotal ?? '+0')}</strong>
    </button>
  `).join('');

  const groups = drawer.skillGroups?.length
    ? drawer.skillGroups
    : [{attribute: 'all', abbreviation: 'PER', label: 'Perícias', skills: drawer.skills ?? []}];
  let anyVisibleSkill = false;

  const skillGroupsHTML = groups.map(group => {
    let groupVisibleCount = 0;
    const rowsHTML = (group.skills ?? []).map(skill => {
      const abbr = skill.attributeAbbreviation ?? skill.attributeAbbr ?? group.abbreviation ?? '';
      const modText = skill.signed ?? skill.signedTotal ?? '+0';
      const searchStr = searchText(`${skill.label} ${abbr} ${group.label}`);
      const matches = !normalizedFilter || searchStr.includes(normalizedFilter);
      if (matches) {
        groupVisibleCount++;
        anyVisibleSkill = true;
      }
      return `<button type="button" class="op-hud-stat-row op-hud-skill-row ${skill.proficient ? 'is-proficient' : skill.halfProficient ? 'is-half' : ''}" data-action="rollSkill" data-skill="${esc(skill.id)}" data-skill-search="${esc(searchStr)}" ${matches ? '' : 'hidden'} ${!isOwner ? 'disabled' : ''} title="Rolar ${esc(skill.label)} (${esc(abbr)})${skill.halfProficient ? ' · Meia proficiência' : ''} · Passiva ${esc(skill.passive)}">
        <span class="op-hud-prof-dot ${skill.proficient ? 'is-filled' : skill.halfProficient ? 'is-half' : ''}" aria-hidden="true"></span>
        <span class="op-hud-stat-name">${esc(skill.label)}</span>
        <span class="op-hud-skill-passive" title="Passiva">P${esc(skill.passive)}</span>
        <strong class="op-hud-stat-mod">${esc(modText)}</strong>
      </button>`;
    }).join('');
    if (!rowsHTML) return '';
    return `<section class="op-hud-skill-group" data-skill-group="${esc(group.attribute)}" ${groupVisibleCount > 0 ? '' : 'hidden'}>
      <header class="op-hud-skill-group-header">
        <span class="op-hud-skill-group-abbr">${esc(group.abbreviation)}</span>
        <strong>${esc(group.label)}</strong>
      </header>
      <div class="op-hud-skill-group-rows">${rowsHTML}</div>
    </section>`;
  }).join('');

  return `<section class="op-hud-drawer op-hud-panel ${drawerOpen ? 'is-open' : ''}" data-drawer-open="${String(Boolean(drawerOpen))}" aria-label="Atributos, Resistências e Perícias" ${drawerOpen ? '' : 'hidden'}>
    <header class="op-hud-drawer-header">
      <div class="op-hud-drawer-tabs" role="tablist">
        <button type="button" role="tab" class="op-hud-drawer-tab ${drawerTab === 'attributes' ? 'is-active' : ''}" aria-selected="${String(drawerTab === 'attributes')}" data-action="selectDrawerTab" data-drawer-tab="attributes">Atributos</button>
        <button type="button" role="tab" class="op-hud-drawer-tab ${drawerTab === 'saves' ? 'is-active' : ''}" aria-selected="${String(drawerTab === 'saves')}" data-action="selectDrawerTab" data-drawer-tab="saves">Resistências</button>
        <button type="button" role="tab" class="op-hud-drawer-tab ${drawerTab === 'skills' ? 'is-active' : ''}" aria-selected="${String(drawerTab === 'skills')}" data-action="selectDrawerTab" data-drawer-tab="skills">Perícias</button>
      </div>
      <span class="op-hud-prof-badge" title="Bônus de Proficiência">Prof +${esc(drawer.proficiencyBonus ?? 2)}</span>
      <button type="button" class="op-hud-icon-btn" data-action="toggleDrawer" aria-label="Fechar painel lateral" title="Fechar painel lateral">
        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
      </button>
    </header>
    <div class="op-hud-drawer-body">
      <div class="op-hud-drawer-pane" data-drawer-pane="attributes" ${drawerTab === 'attributes' ? '' : 'hidden'}>${attributesHTML}</div>
      <div class="op-hud-drawer-pane" data-drawer-pane="saves" ${drawerTab === 'saves' ? '' : 'hidden'}>${savesHTML}</div>
      <div class="op-hud-drawer-pane op-hud-drawer-pane--skills" data-drawer-pane="skills" ${drawerTab === 'skills' ? '' : 'hidden'}>
        <div class="op-hud-skill-filter" role="search">
          <i class="fa-solid fa-magnifying-glass op-hud-skill-search-icon" aria-hidden="true"></i>
          <input type="search" data-hud-skill-search value="${esc(skillFilter)}" placeholder="Buscar perícia ou atributo..." aria-label="Buscar perícia">
          <button type="button" class="op-hud-skill-clear" data-action="clearSkillFilter" title="Limpar busca" aria-label="Limpar busca" ${skillFilter ? '' : 'hidden'}>
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>
        <div class="op-hud-skill-list">${skillGroupsHTML}</div>
        <p class="op-hud-skill-empty" data-hud-skill-empty ${anyVisibleSkill ? 'hidden' : ''}>Nenhuma perícia encontrada.</p>
      </div>
    </div>
  </section>`;
}

function renderMovementColumnHTML(movement, {inCombat = false, isOwner = false} = {}) {
  const modeIcons = {
    distance: 'fa-solid fa-shoe-prints',
    swimming: 'fa-solid fa-person-swimming',
    flying: 'fa-solid fa-feather-pointed',
    climbing: 'fa-solid fa-mountain'
  };
  const modeLabels = {
    distance: 'Terrestre',
    swimming: 'Natação',
    flying: 'Voo',
    climbing: 'Escalada'
  };
  const modeIcon = modeIcons[movement.mode] ?? modeIcons.distance;
  const modeLabel = modeLabels[movement.mode] ?? 'Movimento';

  const segmentsHTML = (movement.segments ?? []).map(seg => `
    <span class="op-hud-move-segment op-hud-move-segment--${esc(seg.colorRole)}"
      data-segment-index="${esc(seg.index)}"
      data-segment-state="${esc(seg.state)}"
      data-color-role="${esc(seg.colorRole)}"
      data-origin="${esc(seg.origin)}"
      style="--op-seg-fill:${Math.round((seg.remainingRatio ?? 0) * 100)}%"
      title="Quadrado ${esc(seg.squareNumber)} (${esc(seg.origin === 'dash' ? 'Disparada/Extra' : seg.origin === 'exceeded' ? 'Excedente' : 'Base')})"></span>
  `).join('');

  const availableModes = Object.entries(movement.modes ?? {}).filter(([, val]) => Number(val) > 0);
  const canSwitchMode = isOwner && inCombat && availableModes.length > 1;

  return `<aside class="op-hud-movement ${movement.exceeded ? 'is-exceeded' : ''}"
    aria-label="Movimento do turno"
    data-movement-mode="${esc(movement.mode)}"
    data-remaining-squares="${esc(movement.remainingSquares)}"
    data-spent-squares="${esc(movement.spentSquares)}"
    data-max-squares="${esc(movement.maxSquares)}">
    <button type="button"
      class="op-hud-move-mode"
      data-action="cycleMovementMode"
      ${canSwitchMode ? '' : 'disabled'}
      title="${esc(modeLabel)} · ${esc(movement.label)} (${esc(movement.metersLabel)} · ${esc(movement.spentLabel)})">
      <i class="${esc(modeIcon)}" aria-hidden="true"></i>
      <strong class="op-hud-move-remaining">${esc(formatSquaresNumber(movement.remainingSquares))}</strong>
      <small>qds</small>
    </button>
    <div class="op-hud-move-track" role="img" aria-label="${esc(movement.label)} (${esc(movement.spentLabel)})">
      ${segmentsHTML || '<span class="op-hud-move-segment op-hud-move-segment--spent" data-segment-state="spent" data-color-role="spent"></span>'}
    </div>
    <footer class="op-hud-move-footer">
      <span class="op-hud-move-fraction" title="${esc(movement.spentLabel)} · ${esc(movement.metersLabel)}">${esc(formatSquaresNumber(movement.remainingSquares))}/${esc(formatSquaresNumber(movement.maxSquares))}</span>
      ${inCombat && isOwner ? `<div class="op-hud-move-controls">
        <button type="button" class="op-hud-mini-btn" data-action="stepMovement" data-delta="-1" title="Devolver 1 quadrado (−${esc(movement.metersPerSquare)} m)" aria-label="Devolver 1 quadrado">−</button>
        <button type="button" class="op-hud-mini-btn" data-action="stepMovement" data-delta="1" title="Gastar 1 quadrado (+${esc(movement.metersPerSquare)} m)" aria-label="Gastar 1 quadrado">+</button>
        <button type="button" class="op-hud-mini-btn" data-action="resetMovement" title="Zerar movimento gasto no turno" aria-label="Zerar movimento"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i></button>
      </div>` : ''}
    </footer>
  </aside>`;
}

function renderPortraitPanelHTML(hudData) {
  const {portrait, economy, isOwner} = hudData;
  const {vitality, power, defense, initiative, haki, exhaustion, conditions} = portrait;

  const statusChips = [];
  if (economy.dodging) {
    statusChips.push(`<span class="op-hud-condition-chip is-buff" title="Esquivando neste turno"><i class="fa-solid fa-shield-cat" aria-hidden="true"></i></span>`);
  }
  if (economy.readyTrigger) {
    statusChips.push(`<span class="op-hud-condition-chip is-ready" title="Preparado: ${esc(economy.readyTrigger)}"><i class="fa-solid fa-hourglass-half" aria-hidden="true"></i></span>`);
  }
  for (const cond of conditions ?? []) {
    statusChips.push(`<span class="op-hud-condition-chip" title="${esc(cond.label)}">${cond.icon ? `<img src="${esc(cond.icon)}" alt="${esc(cond.label)}">` : `<i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>`}</span>`);
  }

  const subPills = [];
  if (haki?.shieldMax > 0) {
    subPills.push(`<span class="op-hud-subpill ${haki.shieldActive ? 'is-active' : ''}" title="Escudo de Haki">PE ${esc(haki.shield)}/${esc(haki.shieldMax)}</span>`);
  }
  if (exhaustion?.effective > 0) {
    subPills.push(`<span class="op-hud-subpill is-warn" title="Nível de Exaustão">Exa ${esc(exhaustion.effective)}</span>`);
  }
  if (portrait.legendaryActions) {
    subPills.push(`<span class="op-hud-subpill is-legendary" title="Ações Lendárias">Lend ${esc(portrait.legendaryActions.value)}/${esc(portrait.legendaryActions.max)}</span>`);
  }

  const tempTag = vitality.temporary > 0 ? ` <em class="op-hud-temp-hp">+${esc(vitality.temporary)}</em>` : '';
  const hpStateLabel = vitality.dead ? 'MORTO' : `${vitality.value}/${vitality.max}`;

  return `<section class="op-hud-portrait-card ${vitality.dead ? 'is-dead' : ''}" aria-label="${esc(portrait.name)}">
    <div class="op-hud-portrait-frame" data-action="openSheetOnDblClick">
      <img class="op-hud-portrait-img" src="${esc(portrait.img)}" alt="${esc(portrait.name)}">
      <div class="op-hud-portrait-badges">
        <span class="op-hud-cr-badge" title="Classe de Reação (Defesa)${defense.breakdown?.summary ? `: ${defense.breakdown.summary}` : ''}">
          <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
          <strong>${esc(defense.rating)}</strong>
        </span>
        <button type="button" class="op-hud-init-btn" data-action="rollInitiative" ${!isOwner ? 'disabled' : ''} title="Rolar Iniciativa (${esc(initiative.signed)})">
          <i class="fa-solid fa-bolt" aria-hidden="true"></i>
          <span>${esc(initiative.signed)}</span>
        </button>
      </div>
      ${statusChips.length ? `<div class="op-hud-conditions">${statusChips.join('')}</div>` : ''}
    </div>

    <div class="op-hud-identity-ribbon">
      <strong class="op-hud-actor-name">${esc(portrait.name)}</strong>
      <span class="op-hud-actor-meta">${esc(portrait.styleLabel ? `${portrait.styleLabel} · Nv. ${portrait.level}` : `Nível ${portrait.level}`)}</span>
    </div>

    <div class="op-hud-resources">
      <div class="op-hud-bar op-hud-bar--hp" style="--op-bar-fill:${esc(vitality.percent)}%" title="Vitalidade (PV)">
        <span class="op-hud-bar-fill" aria-hidden="true"></span>
        <span class="op-hud-bar-label"><i class="fa-solid fa-heart" aria-hidden="true"></i> PV</span>
        <strong class="op-hud-bar-value">${esc(hpStateLabel)}${tempTag}</strong>
      </div>
      <div class="op-hud-bar op-hud-bar--pp" style="--op-bar-fill:${esc(power.percent)}%" title="Pontos de Poder (PP)">
        <span class="op-hud-bar-fill" aria-hidden="true"></span>
        <span class="op-hud-bar-label"><i class="fa-solid fa-bolt" aria-hidden="true"></i> PP</span>
        <strong class="op-hud-bar-value">${esc(power.value)}/${esc(power.max)}</strong>
      </div>
      ${subPills.length ? `<div class="op-hud-subresources">${subPills.join('')}</div>` : ''}
    </div>
  </section>`;
}

function renderMinimizedBarHTML(hudData, {collapsed = true, drawerOpen = false, drawerTab = 'attributes', sizeMenuOpen = false} = {}) {
  const {portrait, movement, isOwner} = hudData;
  const {vitality, power, defense, initiative} = portrait;
  const tempTag = vitality.temporary > 0 ? ` <em class="op-hud-temp-hp">+${esc(vitality.temporary)}</em>` : '';
  const hpText = vitality.dead ? 'MORTO' : `${vitality.value} / ${vitality.max}`;

  const horizontalSegs = (movement.segments ?? []).map(seg => `
    <span class="op-hud-move-segment op-hud-move-segment--horiz op-hud-move-segment--${esc(seg.colorRole)}"
      data-segment-index="${esc(seg.index)}"
      data-segment-state="${esc(seg.state)}"
      data-color-role="${esc(seg.colorRole)}"
      data-origin="${esc(seg.origin)}"
      style="--op-seg-fill:${Math.round((seg.remainingRatio ?? 0) * 100)}%"
      title="Quadrado ${esc(seg.squareNumber)}"></span>
  `).join('');

  return `<div class="op-hud-minimized-bar op-hud-panel ${vitality.dead ? 'is-dead' : ''}" ${collapsed ? '' : 'hidden'}>
    <div class="op-hud-mini-medallion" data-action="openSheetOnDblClick" title="${esc(portrait.name)} · Clique duas vezes para abrir ficha">
      <div class="op-hud-mini-flag">${renderJollyRogerSVG({compact: true})}</div>
      <div class="op-hud-mini-helm-ring">
        <img class="op-hud-mini-avatar" src="${esc(portrait.img)}" alt="${esc(portrait.name)}">
      </div>
      <div class="op-hud-mini-anchor">${renderAnchorSVG()}</div>
    </div>

    <div class="op-hud-mini-vitals">
      <div class="op-hud-mini-nameplate">
        <strong class="op-hud-mini-name">${esc(portrait.name)}</strong>
      </div>
      <div class="op-hud-mini-bars">
        <div class="op-hud-bar op-hud-bar--hp op-hud-bar--mini" style="--op-bar-fill:${esc(vitality.percent)}%" title="Vitalidade (PV)">
          <span class="op-hud-bar-fill" aria-hidden="true"></span>
          <span class="op-hud-bar-label"><i class="fa-solid fa-heart" aria-hidden="true"></i> PV</span>
          <strong class="op-hud-bar-value">${esc(hpText)}${tempTag}</strong>
        </div>
        <div class="op-hud-bar op-hud-bar--pp op-hud-bar--mini" style="--op-bar-fill:${esc(power.percent)}%" title="Pontos de Poder (PP)">
          <span class="op-hud-bar-fill" aria-hidden="true"></span>
          <span class="op-hud-bar-label"><i class="fa-solid fa-bolt" aria-hidden="true"></i> PP</span>
          <strong class="op-hud-bar-value">${esc(power.value)} / ${esc(power.max)}</strong>
        </div>
      </div>
      <div class="op-hud-mini-def">
        <span class="op-hud-cr-badge op-hud-cr-badge--mini" title="Classe de Reação (Defesa)${defense.breakdown?.summary ? `: ${defense.breakdown.summary}` : ''}">
          <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
          <strong>${esc(defense.rating)}</strong>
        </span>
        <button type="button" class="op-hud-init-btn op-hud-init-btn--mini" data-action="rollInitiative" ${!isOwner ? 'disabled' : ''} title="Rolar Iniciativa (${esc(initiative.signed)})">
          <i class="fa-solid fa-bolt" aria-hidden="true"></i>
          <span>${esc(initiative.signed)}</span>
        </button>
      </div>
    </div>

    <div class="op-hud-mini-controls">
      <div class="op-hud-mini-tabs">
        <button type="button" class="op-hud-mini-tab ${drawerOpen && drawerTab === 'attributes' ? 'is-active' : ''}" data-action="openDrawerTab" data-drawer-tab="attributes" title="Atributos">
          <i class="fa-solid fa-dumbbell" aria-hidden="true"></i>
          <span>Atributos</span>
        </button>
        <button type="button" class="op-hud-mini-tab ${drawerOpen && drawerTab === 'saves' ? 'is-active' : ''}" data-action="openDrawerTab" data-drawer-tab="saves" title="Resistências">
          <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
          <span>Resistências</span>
        </button>
        <button type="button" class="op-hud-mini-tab ${drawerOpen && drawerTab === 'skills' ? 'is-active' : ''}" data-action="openDrawerTab" data-drawer-tab="skills" title="Perícias">
          <i class="fa-solid fa-compass" aria-hidden="true"></i>
          <span>Perícias</span>
        </button>
      </div>
      <div class="op-hud-mini-quick">
        <button type="button" class="op-hud-mini-tile" data-action="openSheet" title="Abrir ficha completa" aria-label="Abrir ficha">
          <i class="fa-solid fa-book-open" aria-hidden="true"></i>
        </button>
        <button type="button" class="op-hud-mini-tile" data-action="shortRest" ${!isOwner ? 'disabled' : ''} title="Descanso curto" aria-label="Descanso curto">
          <i class="fa-solid fa-mug-hot" aria-hidden="true"></i>
        </button>
        <button type="button" class="op-hud-mini-tile" data-action="longRest" ${!isOwner ? 'disabled' : ''} title="Descanso longo" aria-label="Descanso longo">
          <i class="fa-solid fa-bed" aria-hidden="true"></i>
        </button>
        <button type="button" class="op-hud-mini-tile op-hud-mini-tile--gear ${sizeMenuOpen ? 'is-active' : ''}" data-action="toggleSizeMenu" aria-expanded="${String(Boolean(sizeMenuOpen))}" title="Configurar tamanho da HUD" aria-label="Tamanho da HUD">
          <i class="fa-solid fa-gear" aria-hidden="true"></i>
        </button>
        <button type="button" class="op-hud-mini-tile op-hud-mini-tile--expand" data-action="toggleCollapse" title="Expandir HUD (Shift+A)" aria-label="Expandir HUD">
          <i class="fa-solid fa-minus" aria-hidden="true"></i>
        </button>
        <button type="button" class="op-hud-mini-tile op-hud-mini-tile--close" data-action="hideHud" title="Ocultar HUD" aria-label="Ocultar HUD">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
    </div>

    <div class="op-hud-mini-movement ${movement.exceeded ? 'is-exceeded' : ''}">
      <button type="button" class="op-hud-mini-move-plaque" data-action="cycleMovementMode" ${hudData.inCombat && isOwner ? '' : 'disabled'} title="${esc(movement.label)} · ${esc(movement.metersLabel)}">
        <i class="fa-solid fa-person-running" aria-hidden="true"></i>
        <span>Deslocamento</span>
      </button>
      <div class="op-hud-mini-move-track" role="img" aria-label="${esc(movement.label)} (${esc(movement.spentLabel)})">
        ${horizontalSegs || '<span class="op-hud-move-segment op-hud-move-segment--horiz op-hud-move-segment--spent" data-segment-state="spent"></span>'}
      </div>
      <span class="op-hud-mini-move-readout">${esc(formatSquaresNumber(movement.remainingSquares))} / ${esc(formatSquaresNumber(movement.maxSquares))} qds</span>
    </div>

    <div class="op-hud-mini-helm-accent">${renderHelmSVG()}</div>
  </div>`;
}

function renderTooltipInnerHTML(entry) {
  const tip = entry?.tooltip ?? {};
  const metaPills = [
    tip.activation ? `<span class="op-hud-tip-pill">${esc(tip.activation)}</span>` : '',
    tip.cost ? `<span class="op-hud-tip-pill op-hud-tip-pill--cost">${esc(tip.cost)}</span>` : '',
    tip.uses ? `<span class="op-hud-tip-pill">${esc(tip.uses)}</span>` : '',
    tip.ammo ? `<span class="op-hud-tip-pill">${esc(tip.ammo)}</span>` : ''
  ].filter(Boolean).join('');

  const statRows = [
    tip.range ? `<div><span>Alcance</span><strong>${esc(tip.range)}</strong></div>` : '',
    tip.roll ? `<div><span>Jogada</span><strong>${esc(tip.roll)}</strong></div>` : '',
    tip.damage ? `<div><span>Dano/Efeito</span><strong>${esc(tip.damage)}</strong></div>` : ''
  ].filter(Boolean).join('');

  return `<header class="op-hud-tooltip-header">
    <div>
      <strong class="op-hud-tooltip-title">${esc(tip.title || entry?.name || '')}</strong>
      ${tip.subtitle ? `<span class="op-hud-tooltip-subtitle">${esc(tip.subtitle)}</span>` : ''}
    </div>
    ${metaPills ? `<div class="op-hud-tooltip-pills">${metaPills}</div>` : ''}
  </header>
  ${statRows ? `<div class="op-hud-tooltip-stats">${statRows}</div>` : ''}
  ${!entry?.available && entry?.disabledReason ? `<p class="op-hud-tooltip-warn"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> ${esc(entry.disabledReason)}</p>` : ''}
  ${tip.requirements ? `<p class="op-hud-tooltip-req"><strong>Requisito:</strong> ${esc(tip.requirements)}</p>` : ''}
  ${tip.description ? `<p class="op-hud-tooltip-desc">${esc(tip.description)}</p>` : ''}
  <footer class="op-hud-tooltip-footer">
    <span>Clique: executar${entry?.itemId ? ' · Botão direito: ficha do item' : ''}</span>
  </footer>`;
}

export class OPRPGCombatHud extends BaseApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: HUD_APP_ID,
    tag: 'aside',
    classes: ['oprpg-native', 'op-combat-hud'],
    window: {
      frame: false,
      positioned: false
    },
    actions: {
      executeEntry: function(event, target) {
        handledClickEvents.add(event);
        return this._onExecuteEntryClick(event, target);
      },
      toggleDrawer: function(event) {
        handledClickEvents.add(event);
        return this.toggleDrawer();
      },
      selectDrawerTab: function(event, target) {
        handledClickEvents.add(event);
        return this.selectDrawerTab(target?.dataset?.drawerTab || 'attributes');
      },
      openDrawerTab: function(event, target) {
        handledClickEvents.add(event);
        return this.openDrawerTab(target?.dataset?.drawerTab || 'attributes');
      },
      toggleCommonGroup: function(event, target) {
        handledClickEvents.add(event);
        return this.toggleCommonGroup(target?.dataset?.category || 'action');
      },
      rollInitiative: function(event) {
        handledClickEvents.add(event);
        return this.rollInitiative({event});
      },
      rollAttribute: function(event, target) {
        handledClickEvents.add(event);
        return this.rollAttribute(target?.dataset?.attribute, {
          save: target?.dataset?.save === 'true',
          event
        });
      },
      rollSkill: function(event, target) {
        handledClickEvents.add(event);
        return this.rollSkill(target?.dataset?.skill, {event});
      },
      openSheet: function(event) {
        handledClickEvents.add(event);
        return this.openActorSheet();
      },
      shortRest: function(event) {
        handledClickEvents.add(event);
        return this.openShortRest();
      },
      longRest: function(event) {
        handledClickEvents.add(event);
        return this.openLongRest();
      },
      stepMovement: function(event, target) {
        handledClickEvents.add(event);
        return this.stepMovement(Number(target?.dataset?.delta ?? 1));
      },
      resetMovement: function(event) {
        handledClickEvents.add(event);
        return this.resetMovement();
      },
      cycleMovementMode: function(event) {
        handledClickEvents.add(event);
        return this.cycleMovementMode();
      },
      endTurn: function(event) {
        handledClickEvents.add(event);
        return this.endTurn();
      },
      toggleCollapse: function(event) {
        handledClickEvents.add(event);
        return this.toggleCollapse();
      },
      toggleSizeMenu: function(event) {
        handledClickEvents.add(event);
        return this.toggleSizeMenu();
      },
      setHudSize: function(event, target) {
        handledClickEvents.add(event);
        return this.setHudSize(target?.dataset?.hudSize || 'medium');
      },
      clearSkillFilter: function(event) {
        handledClickEvents.add(event);
        return this.clearSkillFilter();
      },
      hideHud: function(event) {
        handledClickEvents.add(event);
        return this.hide();
      }
    }
  };

  constructor(options = {}) {
    super(options);
    this.actor = null;
    this.tokenDoc = null;
    this.hudData = null;
    this.entryIndex = new Map();
    this.drawerOpen = false;
    this.drawerTab = 'attributes';
    this.sizeMenuOpen = false;
    this.skillFilter = '';
    this.collapsedCommonGroups = new Set(['action']);
    this._collapsed = true;
    this.manualHidden = false;
    this.manualPinned = false;
    this._executing = false;
    this._debounceTimer = null;
    this._resizeBound = false;
  }

  get collapsed() {
    return this._collapsed;
  }

  get hudSize() {
    const raw = getSetting('combatHudSize', 'medium');
    return Object.hasOwn(HUD_SIZE_PRESETS, raw) ? raw : 'medium';
  }

  get scale() {
    const raw = Number(getSetting('combatHudScale', 1));
    return Number.isFinite(raw) ? Math.min(1.25, Math.max(0.75, raw)) : 1;
  }

  bindActor(actor, tokenDoc = null) {
    const changed = this.actor?.uuid !== actor?.uuid || this.actor?.id !== actor?.id;
    this.actor = actor && actor.type !== 'ship' ? actor : null;
    this.tokenDoc = this.actor ? tokenDoc : null;
    if (changed) {
      this.skillFilter = '';
    }
    return this;
  }

  requestRefresh({immediate = false} = {}) {
    if (this._debounceTimer) {
      clearTimeout(this._debounceTimer);
      this._debounceTimer = null;
    }
    if (immediate) {
      return this.syncWithCanvas();
    }
    this._debounceTimer = setTimeout(() => {
      this._debounceTimer = null;
      void this.syncWithCanvas();
    }, RENDER_DEBOUNCE_MS);
    return null;
  }

  async syncWithCanvas({allowCharacterFallback = false} = {}) {
    if (!getSetting('combatHudEnabled', true) || this.manualHidden) {
      if (this.rendered) await this.close();
      return null;
    }

    const combat = globalThis.game?.combat ?? null;
    if (getSetting('combatHudOnlyInCombat', false) && !combat?.started) {
      if (this.rendered) await this.close();
      return null;
    }

    const resolved = resolveHudTarget({
      combat,
      allowCharacterFallback: allowCharacterFallback || this.manualPinned
    });

    if (!resolved?.actor) {
      this.actor = null;
      this.tokenDoc = null;
      if (this.rendered) await this.close();
      return null;
    }

    this.bindActor(resolved.actor, resolved.tokenDoc);
    return this.render({force: true});
  }

  async _prepareContext(options = {}) {
    const base = (await super._prepareContext?.(options)) ?? {};
    const combat = globalThis.game?.combat ?? null;
    const sceneGrid = this.tokenDoc?.parent?.grid ?? globalThis.canvas?.scene?.grid ?? null;
    const hudData = buildCombatHudData(this.actor, {
      combat,
      sceneGrid,
      includeCommonActions: true,
      includeSubsystems: true,
      includeUnequippedWeapons: false
    });

    this.hudData = hudData;
    this.entryIndex.clear();
    for (const cat of hudData.categories ?? []) {
      for (const entry of cat.items ?? []) {
        this.entryIndex.set(entry.id, entry);
      }
    }

    return {
      ...base,
      hudData,
      collapsed: this.collapsed,
      hudSize: this.hudSize,
      sizeMenuOpen: this.sizeMenuOpen,
      scale: this.scale,
      drawerOpen: this.drawerOpen,
      drawerTab: this.drawerTab,
      skillFilter: this.skillFilter
    };
  }

  async _renderHTML(context, _options = {}) {
    const {hudData, collapsed, hudSize = 'medium', sizeMenuOpen = false, scale, drawerOpen, drawerTab, skillFilter} = context;
    if (!hudData?.supported) {
      return `<div class="op-hud-shell is-hidden" hidden></div>`;
    }

    const minimizedBarHTML = renderMinimizedBarHTML(hudData, {collapsed, drawerOpen, drawerTab, sizeMenuOpen});
    const categoriesHTML = HUD_CATEGORY_ORDER.map(catId => {
      const cat = hudData.byCategory?.[catId] ?? {id: catId, ...HUD_CATEGORIES[catId], items: [], itemEntries: [], commonEntries: [], subsystemEntries: [], count: 0, availableCount: 0, slot: {available: true}};
      return renderCategorySectionHTML(cat, hudData, {
        commonCollapsed: this.collapsedCommonGroups.has(catId)
      });
    }).join('');

    const turnBadgeHTML = hudData.inCombat
      ? `<div class="op-hud-top-turn ${hudData.isOwnTurn ? 'is-own-turn' : ''}">
          <span class="op-hud-top-round" title="${hudData.isOwnTurn ? 'Seu Turno' : 'Em Combate'}">R${esc(hudData.economy.round || 1)}${hudData.isOwnTurn ? ' · Turno' : ''}</span>
          <button type="button"
            class="op-hud-end-turn-btn"
            data-action="endTurn"
            ${hudData.canEndTurn ? '' : 'disabled'}
            title="${hudData.canEndTurn ? 'Encerrar turno atual' : 'Disponível apenas no seu turno'}">
            <i class="fa-solid fa-hourglass-end" aria-hidden="true"></i>
            <span>Passar Turno</span>
          </button>
        </div>`
      : '';

    const topBarHTML = `<header class="op-hud-top-bar" role="toolbar" aria-label="Atalhos da ficha e descanso">
      <div class="op-hud-top-nav">
        <button type="button" class="op-hud-top-pill ${drawerOpen && drawerTab === 'attributes' ? 'is-active' : ''}" data-action="openDrawerTab" data-drawer-tab="attributes" title="Atributos">
          <i class="fa-solid fa-dumbbell" aria-hidden="true"></i>
          <span>Atributos</span>
        </button>
        <button type="button" class="op-hud-top-pill ${drawerOpen && drawerTab === 'saves' ? 'is-active' : ''}" data-action="openDrawerTab" data-drawer-tab="saves" title="Resistências">
          <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
          <span>Resistências</span>
        </button>
        <button type="button" class="op-hud-top-pill ${drawerOpen && drawerTab === 'skills' ? 'is-active' : ''}" data-action="openDrawerTab" data-drawer-tab="skills" title="Perícias">
          <i class="fa-solid fa-compass" aria-hidden="true"></i>
          <span>Perícias</span>
        </button>
        <button type="button" class="op-hud-top-pill" data-action="openSheet" title="Abrir ficha completa">
          <i class="fa-solid fa-scroll" aria-hidden="true"></i>
          <span>Abrir ficha</span>
        </button>
        <button type="button" class="op-hud-top-pill" data-action="shortRest" ${!hudData.isOwner ? 'disabled' : ''} title="Descanso curto">
          <i class="fa-solid fa-mug-hot" aria-hidden="true"></i>
          <span>Descanso curto</span>
        </button>
        <button type="button" class="op-hud-top-pill" data-action="longRest" ${!hudData.isOwner ? 'disabled' : ''} title="Descanso longo">
          <i class="fa-solid fa-bed" aria-hidden="true"></i>
          <span>Descanso longo</span>
        </button>
      </div>
      <div class="op-hud-top-controls">
        ${turnBadgeHTML}
        <button type="button" class="op-hud-win-btn op-hud-gear-btn ${sizeMenuOpen ? 'is-active' : ''}" data-action="toggleSizeMenu" aria-expanded="${String(Boolean(sizeMenuOpen))}" title="Configurar tamanho da HUD" aria-label="Tamanho da HUD">
          <i class="fa-solid fa-gear" aria-hidden="true"></i>
        </button>
        <button type="button" class="op-hud-win-btn" data-action="toggleCollapse" title="Minimizar HUD (Shift+A)" aria-label="Minimizar HUD">
          <i class="fa-solid fa-minus" aria-hidden="true"></i>
        </button>
        <button type="button" class="op-hud-win-btn op-hud-win-btn--close" data-action="hideHud" title="Ocultar HUD" aria-label="Ocultar HUD">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
    </header>`;

    return `<div class="op-hud-shell ${collapsed ? 'is-collapsed' : 'is-expanded'} ${hudData.inCombat ? 'is-in-combat' : ''} ${hudData.isOwnTurn ? 'is-own-turn' : ''}"
      data-hud-collapsed="${String(Boolean(collapsed))}"
      data-hud-size="${esc(hudSize)}"
      data-in-combat="${String(Boolean(hudData.inCombat))}"
      data-own-turn="${String(Boolean(hudData.isOwnTurn))}"
      style="--op-hud-scale:${esc(scale)}">
      <div class="op-hud-floating-layer">
        ${renderDrawerHTML(hudData.drawer, {isOwner: hudData.isOwner, drawerOpen, drawerTab, skillFilter})}
        ${renderSizeMenuHTML(hudSize, sizeMenuOpen)}
      </div>
      ${minimizedBarHTML}
      <div class="op-hud-dock" ${collapsed ? 'hidden' : ''}>
        <div class="op-hud-dock-frame op-hud-panel">
          <div class="op-hud-dock-jolly">${renderJollyRogerSVG({compact: false})}</div>
          <div class="op-hud-dock-helm">${renderHelmSVG()}</div>
          ${topBarHTML}
          <div class="op-hud-dock-body">
            ${renderPortraitPanelHTML(hudData)}
            ${renderMovementColumnHTML(hudData.movement, {inCombat: hudData.inCombat, isOwner: hudData.isOwner})}
            <div class="op-hud-categories" role="toolbar" aria-label="Ações de combate">
              ${categoriesHTML}
            </div>
          </div>
        </div>
      </div>
      <div class="op-hud-tooltip" role="tooltip" data-hud-tooltip hidden></div>
    </div>`;
  }

  syncSafeBounds() {
    const root = this.element;
    if (!root?.style || typeof globalThis.window === 'undefined') return;
    const vw = Number(globalThis.window.innerWidth || 1280);
    const vh = Number(globalThis.window.innerHeight || 720);
    const playersEl = globalThis.document?.getElementById?.('players');
    const latencyEl = globalThis.document?.getElementById?.('latency');
    const hotbarEl = globalThis.document?.getElementById?.('hotbar');
    const chatMsgEl = globalThis.document?.getElementById?.('chat-message');
    const sidebarEl = globalThis.document?.getElementById?.('sidebar');

    const playersRect = playersEl?.getBoundingClientRect?.() ?? null;
    const latencyRect = latencyEl?.getBoundingClientRect?.() ?? null;
    const hotbarRect = hotbarEl?.getBoundingClientRect?.() ?? null;
    const chatMsgRect = chatMsgEl?.getBoundingClientRect?.() ?? null;
    const sidebarRect = sidebarEl?.getBoundingClientRect?.() ?? null;

    const isRectVisible = rect => Boolean(rect && rect.width > 0 && (rect.height === undefined || rect.height > 0));
    const rightCandidates = [
      isRectVisible(sidebarRect) ? Math.ceil(vw - sidebarRect.left + 8) : 0,
      isRectVisible(chatMsgRect) ? Math.ceil(vw - chatMsgRect.left + 16) : 0
    ].filter(v => v > 0);
    const rightBeforeChat = rightCandidates.length ? Math.max(...rightCandidates) : (vw < 900 ? 12 : 330);

    const hasPlayers = Boolean(playersRect && playersRect.width > 0 && playersRect.right < vw * 0.5);
    const besidePlayersLeft = hasPlayers ? Math.max(228, Math.ceil(playersRect.right + (this.collapsed ? 18 : 12))) : 232;
    const hudSize = this.hudSize;

    let leftSafe = besidePlayersLeft;
    let rightSafe = rightBeforeChat;
    let bottomSafe = 10;
    let dockWidth = '100%';
    let fitScale = 1;

    if (this.collapsed) {
      if (hasPlayers && vw < 1120 && playersRect.top > 180) {
        leftSafe = vw < 760 ? 16 : 68;
        bottomSafe = Math.max(54, Math.ceil(vh - playersRect.top + 10));
      }
      const avail = Math.max(320, vw - leftSafe - rightSafe);
      fitScale = avail < 680 ? Math.max(0.68, avail / 680) : 1;
    } else if (hudSize === 'compact') {
      if (hasPlayers && vw < 1020 && playersRect.top > 180) {
        leftSafe = vw < 760 ? 12 : 68;
        bottomSafe = Math.max(54, Math.ceil(vh - playersRect.top + 10));
      }
      const avail = Math.max(320, vw - leftSafe - rightSafe);
      if (avail < 640) {
        fitScale = Math.max(0.75, avail / 640);
        dockWidth = '640px';
      } else {
        fitScale = 1;
        dockWidth = `min(820px, ${avail}px)`;
      }
    } else if (hudSize === 'medium') {
      if (hasPlayers && vw < 1020 && playersRect.top > 180) {
        leftSafe = vw < 760 ? 12 : 68;
        bottomSafe = Math.max(54, Math.ceil(vh - playersRect.top + 10));
      }
      const trashEdgeRight = hotbarRect && hotbarRect.right > leftSafe + 420
        ? Math.ceil(vw - hotbarRect.right)
        : Math.round(vw * 0.27);
      rightSafe = Math.max(rightBeforeChat, trashEdgeRight);
      const avail = Math.max(320, vw - leftSafe - rightSafe);
      if (avail < 640) {
        fitScale = Math.max(0.75, avail / 640);
        dockWidth = '640px';
      } else {
        fitScale = 1;
        dockWidth = `${avail}px`;
      }
    } else {
      leftSafe = latencyRect && latencyRect.left > 0
        ? Math.max(12, Math.floor(latencyRect.left))
        : (hasPlayers && playersRect.left >= 0 ? Math.floor(playersRect.left + 8) : 24);
      rightSafe = rightBeforeChat;
      bottomSafe = hasPlayers && playersRect.top > 120
        ? Math.max(70, Math.ceil(vh - playersRect.top + 8))
        : 74;
      const avail = Math.max(320, vw - leftSafe - rightSafe);
      if (avail < 640) {
        fitScale = Math.max(0.75, avail / 640);
        dockWidth = '640px';
      } else {
        fitScale = 1;
        dockWidth = `${avail}px`;
      }
    }

    root.style.setProperty('--op-hud-left', `${leftSafe}px`);
    root.style.setProperty('--op-hud-right', `${rightSafe}px`);
    root.style.setProperty('--op-hud-bottom', `${bottomSafe}px`);
    root.style.setProperty('--op-hud-dock-width', dockWidth);
    root.style.setProperty('--op-hud-fit-scale', fitScale.toFixed(3));
  }

  _replaceHTML(result, content, _options = {}) {
    if (!content) return;
    if (typeof result === 'string') {
      content.innerHTML = result;
    } else if (result && typeof content.replaceChildren === 'function') {
      content.replaceChildren(result);
    }
  }

  async _onRender(context, options = {}) {
    await super._onRender?.(context, options);
    const root = this.element;
    if (!root?.querySelector) return;

    // Sync Foundry theme class onto frame-less root if body/#interface uses theme-light/theme-dark.
    const themedHost = globalThis.document?.getElementById?.('interface') ?? globalThis.document?.body ?? null;
    if (themedHost?.classList) {
      root.classList.toggle('theme-light', themedHost.classList.contains('theme-light'));
      root.classList.toggle('theme-dark', themedHost.classList.contains('theme-dark') || !themedHost.classList.contains('theme-light'));
    }

    this.syncSafeBounds();
    if (!this._resizeBound && typeof globalThis.window?.addEventListener === 'function') {
      this._resizeBound = true;
      globalThis.window.addEventListener('resize', () => this.syncSafeBounds());
    }

    if (root.dataset?.opHudListeners !== '1') {
      if (root.dataset) root.dataset.opHudListeners = '1';

      root.addEventListener('click', event => {
        if (handledClickEvents.has(event)) return;
        const btn = event.target?.closest?.('[data-action]');
        if (!btn || btn.disabled) return;
        const action = btn.dataset?.action;
        const handler = this.constructor.DEFAULT_OPTIONS?.actions?.[action];
        if (typeof handler === 'function') {
          event.preventDefault();
          handledClickEvents.add(event);
          void handler.call(this, event, btn);
        }
      });

      root.addEventListener('dblclick', event => {
        if (event.target?.closest?.('[data-action="openSheetOnDblClick"]') && !event.target?.closest?.('button')) {
          void this.openActorSheet();
        }
      });

      root.addEventListener('contextmenu', event => {
        const btn = event.target?.closest?.('.op-hud-action-btn[data-entry-id]');
        if (!btn) return;
        const entry = this.entryIndex.get(btn.dataset.entryId);
        if (!entry?.itemId || !this.actor) return;
        event.preventDefault();
        event.stopPropagation();
        void this._onEntryContextMenu(entry, event);
      });

      root.addEventListener('pointerover', event => {
        const btn = event.target?.closest?.('.op-hud-action-btn[data-entry-id]');
        if (btn) this.showTooltipForButton(btn);
      });

      root.addEventListener('pointerout', event => {
        const fromBtn = event.target?.closest?.('.op-hud-action-btn[data-entry-id]');
        if (!fromBtn) return;
        const toBtn = event.relatedTarget?.closest?.('.op-hud-action-btn[data-entry-id]');
        if (toBtn !== fromBtn) this.hideTooltip();
      });

      root.addEventListener('focusin', event => {
        const btn = event.target?.closest?.('.op-hud-action-btn[data-entry-id]');
        if (btn) this.showTooltipForButton(btn);
      });

      root.addEventListener('focusout', event => {
        if (event.target?.closest?.('.op-hud-action-btn[data-entry-id]')) {
          this.hideTooltip();
        }
      });

      root.addEventListener('input', event => {
        const searchInput = event.target?.closest?.('[data-hud-skill-search]');
        if (!searchInput) return;
        this.skillFilter = searchInput.value ?? '';
        const query = searchText(this.skillFilter).trim();
        let anyVisible = false;
        for (const row of root.querySelectorAll('[data-skill-search]')) {
          const match = !query || String(row.dataset.skillSearch ?? '').includes(query);
          row.hidden = !match;
          if (match) anyVisible = true;
        }
        for (const group of root.querySelectorAll('[data-skill-group]')) {
          const hasVisible = [...group.querySelectorAll('[data-skill-search]')].some(r => !r.hidden);
          group.hidden = !hasVisible;
        }
        const emptyMsg = root.querySelector('[data-hud-skill-empty]');
        if (emptyMsg) emptyMsg.hidden = anyVisible;
        const clearBtn = root.querySelector('[data-action="clearSkillFilter"]');
        if (clearBtn) clearBtn.hidden = !this.skillFilter;
      });
    }
  }

  showTooltipForButton(button) {
    const root = this.element;
    const tooltipEl = root?.querySelector?.('[data-hud-tooltip]');
    if (!tooltipEl || !button) return;
    const entry = this.entryIndex.get(button.dataset?.entryId);
    if (!entry) return;

    tooltipEl.innerHTML = renderTooltipInnerHTML(entry);
    tooltipEl.hidden = false;

    if (typeof button.getBoundingClientRect === 'function') {
      const btnRect = button.getBoundingClientRect();
      const tipRect = tooltipEl.getBoundingClientRect?.() ?? {width: 300, height: 140};
      const viewportW = Number(globalThis.window?.innerWidth ?? 1280);
      const width = tipRect.width || 300;
      const height = tipRect.height || 140;
      const left = Math.max(12, Math.min(viewportW - width - 12, btnRect.left + (btnRect.width / 2) - (width / 2)));
      const top = Math.max(12, btnRect.top - height - 10);
      tooltipEl.style.left = `${Math.round(left)}px`;
      tooltipEl.style.top = `${Math.round(top)}px`;
    }
  }

  hideTooltip() {
    const tooltipEl = this.element?.querySelector?.('[data-hud-tooltip]');
    if (tooltipEl) tooltipEl.hidden = true;
  }

  async _onExecuteEntryClick(event, target) {
    const entryId = target?.dataset?.entryId;
    const entry = this.entryIndex.get(entryId);
    if (!entry) return null;
    return this.executeEntry(entry, {event});
  }

  async _onEntryContextMenu(entry, event) {
    const item = this.actor?.items?.get?.(entry.itemId);
    if (!item) return null;
    if (event?.shiftKey && this.actor?.isOwner && DIRECT_ACTIVITY_TYPES.has(item.type)) {
      const validVariant = entry.variantId && item.system?.variants?.some?.(v => v.id === entry.variantId)
        ? entry.variantId
        : null;
      return activityUseDialog(item, {
        configure: true,
        variantId: validVariant,
        sheetToken: issueSheetRollToken()
      });
    }
    return item.sheet?.render?.({force: true}) ?? null;
  }

  async executeEntry(entryOrId, {event = null} = {}) {
    if (this._executing) return null;
    const entry = typeof entryOrId === 'string' ? this.entryIndex.get(entryOrId) : entryOrId;
    if (!entry || !this.actor) return null;
    if (!this.actor.isOwner) {
      notifyError(new Error('Você não tem permissão para acionar este ator.'));
      return null;
    }

    this._executing = true;
    this.hideTooltip();
    try {
      if (entry.kind === 'common') {
        let trigger = '';
        if (entry.actionKey === 'ready') {
          const input = await nativePrompt({
            classes: ['oprpg-native', 'op-dialog', 'op-flow'],
            window: {title: 'Preparar Ação'},
            position: {width: 440},
            content: '<fieldset class="op-choice"><legend>Gatilho e resposta preparada</legend><label>Descreva o gatilho perceptível<input name="trigger" type="text" required placeholder="Ex.: Quando o inimigo entrar no meu alcance..."></label></fieldset>',
            validate: val => {
              if (!String(val ?? '').trim()) throw new Error('Informe o gatilho perceptível da ação preparada.');
            },
            ok: {
              label: 'Preparar',
              callback: (_e, _b, app) => app.element.querySelector('[name="trigger"]')?.value?.trim() ?? ''
            }
          });
          if (!input) return null;
          trigger = input;
        }
        return await performCommonAction(this.actor, {
          action: entry.actionKey,
          useBonus: Boolean(entry.useBonus),
          trigger
        });
      }

      if (entry.kind === 'subsystem') {
        return await this.openSubsystemPanel(entry.subsystem);
      }

      const item = this.actor.items?.get?.(entry.itemId);
      if (!item) throw new Error('Item não encontrado na ficha do ator.');

      if (entry.kind === 'dial') {
        const {openRulePanel} = await import('./rule-panel.mjs');
        return await openRulePanel(this.actor, {
          selectedOperation: 'dial',
          dialItemId: item.id,
          sheetSession: issueSheetDialogSession()
        });
      }

      if (entry.kind === 'consumable') {
        return await consumeEquipment(this.actor, item);
      }

      if (entry.kind === 'haki') {
        const key = entry.hakiKey || item.system?.identifier;
        const controls = hakiControls(item);
        const control = controls.find(c => c.key === key) ?? controls[0];
        const needsPanel = !control
          || HAKI_PANEL_ONLY_KEYS.has(control.key)
          || control.key?.startsWith?.('escudo-de-vontade')
          || Boolean(control.actions?.length)
          || control.action === 'Ação bônus ou reação'
          || needsConfirmation(control, control.active);
        if (needsPanel) {
          return openHakiControls(this.actor);
        }
        return await useHakiTalent(item, {
          key: control.key,
          requestId: globalThis.foundry.utils.randomID()
        });
      }

      // Official item / weapon / technique / auxiliary / feature / training execution pipeline:
      const hasKnownVariant = Boolean(entry.variantId && item.system?.variants?.some?.(v => v.id === entry.variantId));
      const variantOption = hasKnownVariant
        ? {variantId: entry.variantId}
        : (entry.variantId === null ? {variantId: null} : {});

      const result = await executeItemFromHotbar(item, {
        ...(event ? {event} : {}),
        ...variantOption,
        requestId: globalThis.foundry.utils.randomID(),
        sheetToken: issueSheetRollToken()
      });
      if (result?.deliveryError) {
        globalThis.ui?.notifications?.warn?.('Recursos confirmados, mas o cartão falhou. Não repita o uso.');
      }
      return result;
    } catch (error) {
      notifyError(error);
      return null;
    } finally {
      this._executing = false;
    }
  }

  async openSubsystemPanel(subsystem) {
    if (!this.actor) return null;
    const sheetSession = issueSheetDialogSession();
    switch (subsystem) {
      case 'haki':
        return openHakiControls(this.actor);
      case 'swordsman': {
        const {swordsmanDialog} = await import('./swordsman-ui.mjs');
        return swordsmanDialog(this.actor, {sheetSession});
      }
      case 'rokushiki': {
        const {rokushikiDialog} = await import('./rokushiki-ui.mjs');
        return rokushikiDialog(this.actor, {sheetSession});
      }
      case 'guerrilheiro': {
        const {guerrilheiroDialog} = await import('./guerrilheiro-ui.mjs');
        return guerrilheiroDialog(this.actor);
      }
      case 'atirador': {
        const {atiradorDialog} = await import('./atirador-ui.mjs');
        return atiradorDialog(this.actor);
      }
      case 'aventureiro': {
        const {aventureiroDialog} = await import('./aventureiro-ui.mjs');
        return aventureiroDialog(this.actor);
      }
      case 'brutamontes': {
        const {brutamontesDialog} = await import('./brutamontes-ui.mjs');
        return brutamontesDialog(this.actor);
      }
      case 'espadachim': {
        const {espadachimDialog} = await import('./espadachim-ui.mjs');
        return espadachimDialog(this.actor);
      }
      case 'lutador': {
        const {lutadorDialog} = await import('./lutador-ui.mjs');
        return lutadorDialog(this.actor);
      }
      case 'ninja': {
        const {ninjaDialog} = await import('./ninja-ui.mjs');
        return ninjaDialog(this.actor);
      }
      case 'okama': {
        const {okamaDialog} = await import('./okama-ui.mjs');
        return okamaDialog(this.actor);
      }
      case 'samurai': {
        const {samuraiDialog} = await import('./samurai-ui.mjs');
        return samuraiDialog(this.actor);
      }
      case 'blackleg': {
        const {blacklegDialog} = await import('./blackleg-ui.mjs');
        return blacklegDialog(this.actor, {sheetSession});
      }
      case 'cyborg': {
        const {cyborgDialog} = await import('./cyborg-ui.mjs');
        return cyborgDialog(this.actor);
      }
      case 'karate': {
        const {karateDialog} = await import('./karate-ui.mjs');
        return karateDialog(this.actor, {sheetSession});
      }
      case 'fruit': {
        const sheet = this.actor.sheet;
        if (sheet) {
          sheet.activeTab = 'fruit';
          return sheet.render({force: true});
        }
        return null;
      }
      default:
        return this.openActorSheet();
    }
  }

  async rollInitiative({event = null} = {}) {
    if (!this.actor?.isOwner) return null;
    try {
      const mode = resolveRollShortcut(event)
        ?? await promptRollMode({title: 'Iniciativa', subtitle: 'Escolha como realizar esta jogada.'});
      if (!mode) return null;
      return await this.actor.rollSheetInitiative({
        advantage: mode.advantage,
        disadvantage: mode.disadvantage,
        sheetToken: issueSheetRollToken()
      });
    } catch (error) {
      notifyError(error);
      return null;
    }
  }

  async rollAttribute(attributeId, {save = false, event = null} = {}) {
    if (!this.actor?.isOwner || !attributeId) return null;
    try {
      const label = ATTRIBUTES[attributeId] ?? attributeId;
      const choice = resolveRollShortcut(event)
        ?? await promptRollMode({
          title: `${save ? 'Salvaguarda' : 'Teste'} de ${label}`,
          subtitle: 'Escolha como realizar esta jogada.'
        });
      if (!choice) return null;
      return await this.actor.rollAttribute(attributeId, {
        save: Boolean(save),
        advantage: choice.advantage,
        disadvantage: choice.disadvantage,
        sheetToken: issueSheetRollToken()
      });
    } catch (error) {
      notifyError(error);
      return null;
    }
  }

  async rollSkill(skillId, {event = null} = {}) {
    if (!this.actor?.isOwner || !skillId) return null;
    try {
      const label = SKILLS[skillId]?.label ?? skillId;
      const choice = resolveRollShortcut(event)
        ?? await promptRollMode({
          title: label,
          subtitle: 'Escolha como realizar esta jogada de perícia.'
        });
      if (!choice) return null;
      return await this.actor.rollSkill(skillId, {
        advantage: choice.advantage,
        disadvantage: choice.disadvantage,
        sheetToken: issueSheetRollToken()
      });
    } catch (error) {
      notifyError(error);
      return null;
    }
  }

  async stepMovement(deltaSquares = 1) {
    if (!this.actor?.isOwner || !this.hudData?.inCombat) return null;
    try {
      const scale = this.hudData.movement?.metersPerSquare || 1.5;
      if (deltaSquares > 0) {
        return await applyActorMovementTrack(this.actor, {
          amount: squaresToMeters(deltaSquares, scale)
        });
      }
      const nextMeters = Math.max(0, (this.hudData.movement?.spentMeters ?? 0) + squaresToMeters(deltaSquares, scale));
      return await applyActorMovementTrack(this.actor, {
        amount: nextMeters,
        replace: true
      });
    } catch (error) {
      notifyError(error);
      return null;
    }
  }

  async resetMovement() {
    if (!this.actor?.isOwner || !this.hudData?.inCombat) return null;
    try {
      return await applyActorMovementTrack(this.actor, {amount: 0, replace: true});
    } catch (error) {
      notifyError(error);
      return null;
    }
  }

  async cycleMovementMode() {
    if (!this.actor?.isOwner || !this.hudData?.inCombat) return null;
    const modes = Object.entries(this.hudData.movement?.modes ?? {})
      .filter(([, speed]) => Number(speed) > 0)
      .map(([mode]) => mode);
    if (modes.length < 2) return null;
    const currentIdx = modes.indexOf(this.hudData.movement?.mode ?? 'distance');
    const nextMode = modes[(currentIdx + 1) % modes.length];
    try {
      return await applyActorMovementTrack(this.actor, {mode: nextMode, amount: 0});
    } catch (error) {
      notifyError(error);
      return null;
    }
  }

  async endTurn() {
    const combat = globalThis.game?.combat ?? null;
    if (!combat?.started || !this.hudData?.canEndTurn) return null;
    try {
      return await combat.nextTurn();
    } catch (error) {
      notifyError(error);
      return null;
    }
  }

  openActorSheet() {
    return this.actor?.sheet?.render?.({force: true}) ?? null;
  }

  async openShortRest() {
    if (!this.actor?.isOwner) return null;
    try {
      return await shortRestDialog(this.actor, {sheetSession: issueSheetDialogSession()});
    } catch (error) {
      notifyError(error);
      return null;
    }
  }

  async openLongRest() {
    if (!this.actor?.isOwner) return null;
    try {
      return await longRestDialog(this.actor);
    } catch (error) {
      notifyError(error);
      return null;
    }
  }

  toggleDrawer() {
    this.drawerOpen = !this.drawerOpen;
    if (this.rendered) return this.render({force: false});
    return null;
  }

  selectDrawerTab(tab) {
    if (!['attributes', 'saves', 'skills'].includes(tab)) return null;
    this.drawerTab = tab;
    this.drawerOpen = true;
    if (this.rendered) return this.render({force: false});
    return null;
  }

  openDrawerTab(tab) {
    if (!['attributes', 'saves', 'skills'].includes(tab)) return null;
    if (this.drawerOpen && this.drawerTab === tab) {
      this.drawerOpen = false;
    } else {
      this.drawerTab = tab;
      this.drawerOpen = true;
    }
    if (this.rendered) return this.render({force: false});
    return null;
  }

  toggleCommonGroup(categoryId) {
    if (this.collapsedCommonGroups.has(categoryId)) {
      this.collapsedCommonGroups.delete(categoryId);
    } else {
      this.collapsedCommonGroups.add(categoryId);
    }
    if (this.rendered) return this.render({force: false});
    return null;
  }

  async toggleCollapse() {
    this._collapsed = !this._collapsed;
    this.sizeMenuOpen = false;
    await setSetting('combatHudCollapsed', this._collapsed);
    if (this.rendered) return this.render({force: false});
    return null;
  }

  toggleSizeMenu() {
    this.sizeMenuOpen = !this.sizeMenuOpen;
    if (this.rendered) return this.render({force: false});
    return null;
  }

  async setHudSize(size) {
    if (!Object.hasOwn(HUD_SIZE_PRESETS, size)) return null;
    this.sizeMenuOpen = false;
    await setSetting('combatHudSize', size);
    if (this.rendered) return this.render({force: false});
    return null;
  }

  clearSkillFilter() {
    this.skillFilter = '';
    if (this.rendered) return this.render({force: false});
    return null;
  }

  async hide() {
    this.manualHidden = true;
    this.manualPinned = false;
    if (this.rendered) await this.close();
    return null;
  }

  async show({pin = false} = {}) {
    this.manualHidden = false;
    if (pin) this.manualPinned = true;
    return this.syncWithCanvas({allowCharacterFallback: true});
  }
}

export function getCombatHud() {
  if (!hudInstance) {
    hudInstance = new OPRPGCombatHud();
  }
  return hudInstance;
}

export async function toggleCombatHud() {
  const hud = getCombatHud();
  if (!getSetting('combatHudEnabled', true)) {
    await setSetting('combatHudEnabled', true);
    return hud.show({pin: true});
  }
  if (hud.rendered && !hud.collapsed) {
    return hud.toggleCollapse();
  }
  if (hud.rendered && hud.collapsed) {
    hud._collapsed = false;
    await setSetting('combatHudCollapsed', false);
    return hud.render({force: false});
  }
  return hud.show({pin: true});
}

export function refreshCombatHud({immediate = false} = {}) {
  return getCombatHud().requestRefresh({immediate});
}

function isRelevantActorDocument(doc, hud) {
  if (!hud?.actor || !doc) return false;
  const targetUuid = hud.actor.uuid;
  const targetId = hud.actor.id;
  return (
    doc.uuid === targetUuid
    || doc.id === targetId
    || doc.parent?.uuid === targetUuid
    || doc.parent?.id === targetId
    || doc.parent?.actor?.uuid === targetUuid
    || doc.actor?.uuid === targetUuid
  );
}

function registerCombatHudSettings() {
  if (settingsRegistered || typeof globalThis.game?.settings?.register !== 'function') return;
  settingsRegistered = true;

  globalThis.game.settings.register(MODULE_NS, 'combatHudEnabled', {
    name: 'Ativar HUD de Combate (Argon)',
    hint: 'Exibe a HUD tática nativa estilo Argon ao selecionar um token próprio/aliado ou em combate.',
    scope: 'client',
    config: true,
    type: Boolean,
    default: true,
    onChange: () => { void getCombatHud().syncWithCanvas(); }
  });

  globalThis.game.settings.register(MODULE_NS, 'combatHudOnlyInCombat', {
    name: 'HUD de Combate somente em encontro ativo',
    hint: 'Exibe a HUD apenas quando houver um combate iniciado na cena.',
    scope: 'client',
    config: true,
    type: Boolean,
    default: false,
    onChange: () => { void getCombatHud().syncWithCanvas(); }
  });

  globalThis.game.settings.register(MODULE_NS, 'combatHudScale', {
    name: 'Escala da HUD de Combate',
    hint: 'Ajusta a escala visual da HUD na tela (0.75 a 1.25).',
    scope: 'client',
    config: true,
    type: Number,
    range: {min: 0.75, max: 1.25, step: 0.05},
    default: 1,
    onChange: () => {
      const hud = getCombatHud();
      if (hud.rendered) void hud.render({force: false});
    }
  });

  globalThis.game.settings.register(MODULE_NS, 'combatHudSize', {
    name: 'Tamanho da HUD de Combate',
    hint: 'Define a largura e o porte da HUD expandida (Compacto, Médio ou Grande).',
    scope: 'client',
    config: true,
    type: String,
    choices: {
      compact: 'Compacto',
      medium: 'Médio',
      large: 'Grande'
    },
    default: 'medium',
    onChange: () => {
      const hud = getCombatHud();
      if (hud.rendered) void hud.render({force: false});
    }
  });

  globalThis.game.settings.register(MODULE_NS, 'combatHudCollapsed', {
    name: 'HUD de Combate minimizada',
    scope: 'client',
    config: false,
    type: Boolean,
    default: true
  });
}

function registerCombatHudKeybindings() {
  if (typeof globalThis.game?.keybindings?.register !== 'function') return;
  globalThis.game.keybindings.register(MODULE_NS, 'toggleCombatHud', {
    name: 'Alternar HUD de Combate (Argon)',
    hint: 'Abre, minimiza ou restaura a HUD tática do token controlado.',
    editable: [{key: 'KeyA', modifiers: ['Shift']}],
    onDown: () => {
      void toggleCombatHud();
      return true;
    },
    precedence: globalThis.CONST?.KEYBINDING_PRECEDENCE?.NORMAL ?? 1
  });
}

function injectSceneControlButton(controls) {
  if (!controls) return;
  const toolConfig = {
    name: 'oprpgCombatHud',
    title: 'Alternar HUD de Combate (Shift+A)',
    icon: 'fa-solid fa-swords',
    order: 99,
    button: true,
    visible: true,
    onChange: () => { void toggleCombatHud(); },
    onClick: () => { void toggleCombatHud(); }
  };

  // Foundry V13/V14 object map shape (`controls.tokens.tools`)
  const tokenGroup = controls.tokens ?? controls.token ?? null;
  if (tokenGroup?.tools && !Array.isArray(tokenGroup.tools) && typeof tokenGroup.tools === 'object') {
    tokenGroup.tools.oprpgCombatHud = toolConfig;
    return;
  }

  // Fallback array shape for legacy/test mocks
  if (Array.isArray(controls)) {
    const group = controls.find(c => c?.name === 'token' || c?.name === 'tokens');
    if (group && Array.isArray(group.tools) && !group.tools.some(t => t?.name === 'oprpgCombatHud')) {
      group.tools.push(toolConfig);
    }
  }
}

function injectTokenHudButton(tokenHud, html) {
  const actor = tokenHud?.object?.actor ?? tokenHud?.actor ?? null;
  if (!actor || actor.type === 'ship') return;
  const root = html?.querySelector ? html : (html?.[0]?.querySelector ? html[0] : tokenHud?.element);
  if (!root?.querySelector || root.querySelector('[data-op-token-hud-toggle]')) return;

  const col = root.querySelector('.col.left') ?? root.querySelector('.col') ?? root;
  const doc = root.ownerDocument ?? globalThis.document;
  if (!doc?.createElement) return;

  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.className = 'control-icon op-token-hud-btn';
  btn.dataset.opTokenHudToggle = '1';
  btn.title = 'HUD de Combate (Shift+A)';
  btn.setAttribute('aria-label', 'HUD de Combate');
  btn.innerHTML = '<i class="fa-solid fa-swords" aria-hidden="true"></i>';
  btn.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    const hud = getCombatHud();
    hud.manualHidden = false;
    hud.bindActor(actor, tokenHud?.object?.document ?? null);
    void hud.render({force: true});
  });
  col.appendChild(btn);
}

export function registerCombatHud() {
  registerCombatHudSettings();
  registerCombatHudKeybindings();

  if (hooksRegistered || typeof globalThis.Hooks?.on !== 'function') return;
  hooksRegistered = true;

  globalThis.Hooks.on('canvasReady', () => {
    const hud = getCombatHud();
    hud.manualHidden = false;
    hud.requestRefresh();
  });

  globalThis.Hooks.on('controlToken', (_token, controlled) => {
    const hud = getCombatHud();
    if (controlled) hud.manualHidden = false;
    hud.requestRefresh();
  });

  for (const hookName of [
    'updateActor',
    'createItem',
    'updateItem',
    'deleteItem',
    'createActiveEffect',
    'updateActiveEffect',
    'deleteActiveEffect'
  ]) {
    globalThis.Hooks.on(hookName, doc => {
      const hud = getCombatHud();
      if (isRelevantActorDocument(doc, hud)) hud.requestRefresh();
    });
  }

  for (const combatHook of ['updateCombat', 'combatTurn', 'combatRound', 'createCombatant', 'deleteCombatant']) {
    globalThis.Hooks.on(combatHook, () => {
      const hud = getCombatHud();
      if (globalThis.game?.combat?.started) hud.manualHidden = false;
      hud.requestRefresh();
    });
  }

  globalThis.Hooks.on('deleteCombat', () => {
    getCombatHud().requestRefresh();
  });

  globalThis.Hooks.on('preUpdateToken', (tokenDoc, changes, options) => {
    if (!tokenDoc || !changes || (changes.x === undefined && changes.y === undefined)) return;
    const snap = {x: Number(tokenDoc.x ?? 0), y: Number(tokenDoc.y ?? 0)};
    priorTokenPositions.set(tokenDoc, snap);
    if (options && typeof options === 'object') {
      options._opHudPriorPos = snap;
    }
  });

  globalThis.Hooks.on('updateToken', (tokenDoc, changes, options, userId) => {
    void handleHudTokenMovement(tokenDoc, changes, options, userId).finally(() => {
      const hud = getCombatHud();
      if (isRelevantActorDocument(tokenDoc, hud) || tokenDoc?.id === hud.tokenDoc?.id) {
        hud.requestRefresh();
      }
    });
  });

  globalThis.Hooks.on('getSceneControlButtons', controls => {
    injectSceneControlButton(controls);
  });

  globalThis.Hooks.on('renderTokenHUD', (tokenHud, html) => {
    injectTokenHudButton(tokenHud, html);
  });

  const scheduleBoundsSync = () => {
    const hud = getCombatHud();
    hud.syncSafeBounds();
    if (typeof globalThis.setTimeout === 'function') {
      globalThis.setTimeout(() => hud.syncSafeBounds(), 60);
    }
  };
  globalThis.Hooks.on('collapseSidebar', scheduleBoundsSync);
  globalThis.Hooks.on('changeSidebarTab', scheduleBoundsSync);
}
