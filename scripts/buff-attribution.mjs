import {ATTRIBUTES} from './rules.mjs';
import {DAMAGE_TYPES,SKILLS} from './engine.mjs';
import {activeItemRules,RULE_KINDS} from './item-rules.mjs';
import {effectAttackBonusEntries} from './damage-formula.mjs';
import {basicDifficulty,basicAbility} from './basic-rules.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
import {
 SWORDSMAN,
 POSTURES,
 swordsmanLevel,
 swordsmanState,
 swordsmanPrimary,
 swordsmanExhaustion,
 swordsmanWielded,
 swordsmanPosture,
 swordsmanDefense,
 swordsmanGrip,
 swordsmanAura,
 swordsmanBullHP,
 swordsmanStolenPP,
 swordsmanEffect,
 swordsmanEffectActive,
 swordsmanKokuto,
 cuttingWeapon,
 swordTechnique,
 stolenSwordTechnique
} from './swordsman-rules.mjs';
import {
 GUERRILHEIRO,
 PO_ID,
 guerrilheiroLevel,
 guerrilheiroState,
 activeAptitude,
 poMaximum
} from './guerrilheiro-rules.mjs';
import {
 CYBORG,
 cyborgLevel,
 cyborgState,
 cyborgModification,
 cyborgGiga,
 cyborgEffect,
 cyborgCorporal,
 cyborgAssimilated
} from './cyborg-rules.mjs';
import {
 BLACKLEG,
 blacklegLevel,
 blacklegKick,
 blacklegMartial,
 blacklegEffect
} from './blackleg-rules.mjs';
import {
 ROKUSHIKI,
 rokushikiLevel,
 rokushikiSpecializations,
 rokushikiEffect
} from './rokushiki-rules.mjs';
import {
 KARATE,
 TRAITS as KARATE_TRAITS,
 karateLevel,
 karateTrait,
 karateEffect
} from './karate-rules.mjs';
import {hakiRank,hakiEnabled,hakiParameter,hakiEffect} from './haki-rules.mjs';
import {masteryTrait} from './mastery-rules.mjs';
import {equippedWeapons} from './equipment-state.mjs';
import {ATIRADOR,atiradorHasGunFuDefense} from './atirador-rules.mjs';
import {AVENTUREIRO} from './aventureiro-rules.mjs';
import {BRUTAMONTES,brutamontesLevel,brutamontesState,brutamontesDemonMax,brutamontesVitalityBonus} from './brutamontes-rules.mjs';
import {ESPADACHIM,ESPADACHIM_POSTURES,espadachimLevel,espadachimState,espadachimActivePostures,espadachimVitalityBonus,espadachimStolenPP} from './espadachim-rules.mjs';
import {LUTADOR,LUTADOR_POSITIONS,lutadorLevel,lutadorActivePositions} from './lutador-rules.mjs';
import {NINJA,ninjaLevel,ninjaState,ninjaVitalityBonus} from './ninja-rules.mjs';
import {OKAMA,OKAMA_RESOURCES,okamaLevel,okamaState} from './okama-rules.mjs';
import {SAMURAI,SAMURAI_RYU,samuraiLevel,samuraiState,samuraiVitalityBonus} from './samurai-rules.mjs';
import {classParameter} from './class-effects.mjs';

const signed = value => `${value >= 0 ? '+' : '−'}${Math.abs(Number(value) || 0)}`;

const POSTURE_LABELS = Object.freeze({
 ittoryu: 'Ittoryu (1 espada)',
 nitoryu: 'Nitoryu (2 espadas)',
 santoryu: 'Santoryu (3 espadas)',
 yontoryu: 'Yontoryu (4 espadas)',
 rokutoryu: 'Rokutoryu (6 espadas)',
 hattoryu: 'Hattoryu (8 espadas)',
 kyutoryu: 'Kyutoryu (9 espadas)'
});

const APTITUDE_LABELS = Object.freeze({
 arqueiro: 'Arqueiro',
 ardiloso: 'Ardiloso',
 atirador: 'Atirador',
 barbaro: 'Bárbaro',
 espadachim: 'Espadachim',
 lanceiro: 'Lanceiro',
 pugilista: 'Pugilista',
 suprema: 'Aptidão Suprema'
});

export function attackRollBreakdown(actor, item, activity, resolution, options = {}) {
 if (!actor || !activity || !resolution) return {kind: resolution?.kind ?? 'utility', total: 0, entries: [], notes: [], surfaceNotes: [], summary: ''};
 const entries = [];
 const notes = [];
 const surfaceNotes = [];
 const add = (label, value, category = 'buff') => {
  const numeric = Number(value) || 0;
  if (!numeric && category !== 'base') return;
  entries.push({label, value: numeric, formatted: signed(numeric), category});
 };

 if (resolution.kind === 'save') {
  const prof = actor.system?.proficiency?.bonus ?? 0;
  const attrKey = activity.attribute || 'strength';
  const attrLabel = ATTRIBUTES[attrKey] ?? attrKey;
  const mod = actor.system?.attributes?.[attrKey]?.modifier ?? 0;
  const ineffable = resolution.basicDifficultyApplied ?? basicDifficulty(actor);
  const totalDC = resolution.saveDC ?? (8 + prof + mod + ineffable);
  const baseDC = totalDC - (resolution.basicDifficultyApplied ? ineffable : 0);
  const standardBase = 8 + prof + mod;
  if (baseDC === standardBase) {
   entries.push({label: 'Base', value: 8, formatted: '8', category: 'base'});
   add('Proficiência', prof, 'base');
   add(attrLabel, mod, 'base');
  } else {
   entries.push({label: 'CD base da atividade', value: baseDC, formatted: String(baseDC), category: 'base'});
  }
  if (ineffable) add('Dificuldade Inefável · Habilidade Básica', ineffable, 'buff');
  if (resolution.saveDisadvantage) {
   if (swordsmanEffect(actor, 'demon') && swordTechnique(item, activity)) notes.push('Aura Demoníaca · Espadachim (salvaguarda com desvantagem)');
   else if (swordsmanKokuto(actor) && swordTechnique(item, activity)) notes.push('Kokuto · Espada Lendária (salvaguarda com desvantagem)');
   else if (item?.system?.identifier === 'shigan' && rokushikiSpecializations(actor?.system).includes('shigan')) notes.push('Shigan Especializado · Rokushiki (salvaguarda com desvantagem)');
   else if (karateEffect(actor, 'giganteum')) notes.push('Giganteum · Carateca (salvaguarda com desvantagem)');
   else notes.push('Alvo faz salvaguarda com desvantagem');
   surfaceNotes.push('Salvaguarda com desvantagem');
  }
  const total = baseDC + ineffable;
  const saveAttrLabel = ATTRIBUTES[resolution.saveAttribute] ?? resolution.saveAttribute ?? '';
  const summary = entries.map(entry => `${entry.label} ${entry.category === 'base' && entry.label === 'Base' ? entry.value : entry.formatted}`).join(' · ');
  return {kind: 'save', total, saveAttribute: saveAttrLabel, entries, notes, surfaceNotes, summary};
 }

 if (resolution.kind !== 'attack') return {kind: resolution.kind, total: 0, entries, notes, surfaceNotes: [], summary: ''};

 if (resolution.attackBonus !== null && resolution.attackBonus !== undefined) {
  add('Bônus fixo da atividade', Number(resolution.attackBonus), 'base');
 } else {
  if (resolution.addAttributeToAttack !== false) {
   const attrKey = activity.attribute || 'strength';
   add(ATTRIBUTES[attrKey] ?? attrKey, actor.system?.attributes?.[attrKey]?.modifier ?? 0, 'base');
  }
  if (activity.proficient) add('Proficiência', actor.system?.proficiency?.bonus ?? 0, 'base');
 }

 if (Array.isArray(resolution.swordsmanAttackSources) && resolution.swordsmanAttackSources.length) {
  for (const source of resolution.swordsmanAttackSources) add(source.label, source.value, 'style');
 } else if (resolution.swordsmanAttackBonus) {
  add('Espadachim Revisado', resolution.swordsmanAttackBonus, 'style');
 }

 if (Array.isArray(resolution.guerrilheiroAttackSources) && resolution.guerrilheiroAttackSources.length) {
  for (const source of resolution.guerrilheiroAttackSources) add(source.label, source.value, 'style');
 } else if (resolution.guerrilheiroAttackBonus) {
  add('Guerrilheiro', resolution.guerrilheiroAttackBonus, 'style');
 }

 if (resolution.cyborgAttackBonus) add('Ciborgue', resolution.cyborgAttackBonus, 'style');

 if (Array.isArray(resolution.atiradorAttackSources) && resolution.atiradorAttackSources.length) {
  for (const source of resolution.atiradorAttackSources) add(source.label, source.value, 'style');
 } else if (resolution.atiradorAttackBonus) {
  add('Atirador', resolution.atiradorAttackBonus, 'style');
 }

 if (resolution.brutamontesAttackBonus) add('Brutamontes · 6 Caminhos', resolution.brutamontesAttackBonus, 'style');
 if (resolution.espadachimAttackBonus) add('Espadachim', resolution.espadachimAttackBonus, 'style');
 if (resolution.ninjaAttackBonus) add('Ninja · Estado Sombrio', resolution.ninjaAttackBonus, 'style');
 if (resolution.samuraiAttackBonus) add('Samurai · Punição', resolution.samuraiAttackBonus, 'style');

 const rules = activeItemRules(actor.system, [...(actor.items ?? [])]).filter(
  rule => rule.kind === 'attackBonus' && (!rule.key || rule.key === 'all' || rule.key === item?.type || rule.key === item?.system?.identifier)
 );
 for (const rule of rules) add(rule.source || 'Regra ativa', rule.value, 'rule');

 const warriorBonus = item?.type === 'weapon' && !weaponProperties(item).ranged && !options.throwing && [...(actor.items ?? [])].some(entry => entry.system?.identifier === 'guerreiro-nato' && entry.system?.training?.state === 'learned') ? 1 : 0;
 if (warriorBonus) add('Guerreiro Nato · Treinamento', warriorBonus, 'basic');

 if (options.kickerBonus) add('Kicker · Black Leg', options.kickerBonus, 'style');
 if (options.pactPenalty) add('Pacto Sagrado · Black Leg', options.pactPenalty, 'style');
 if (options.expertiseAttack) add('Expertise · Black Leg', options.expertiseAttack, 'style');

 for (const effectEntry of effectAttackBonusEntries(actor, item)) {
  add(`${effectEntry.label} · Efeito`, effectEntry.value, 'effect');
 }

 if (options.attackModifier) add('Modificador da jogada', options.attackModifier, 'situational');

 const exhaustion = swordsmanExhaustion(actor.system);
 if (exhaustion) add(`Exaustão (nível ${actor.system?.exhaustion ?? exhaustion})`, -2 * exhaustion, 'penalty');

 if (options.leaderAura) add('Aura de Líder · Comandante', options.leaderAura, 'profession');

 const threshold = Number(resolution.criticalThreshold ?? 20);
 if (threshold < 20) {
  if (swordsmanLevel(actor.system) >= 3 && cuttingWeapon(item) && swordsmanWielded(actor).some(entry => entry.item.id === item.id)) {
   notes.push(`Crítico ${threshold}–20 (Empunhadura · Espadachim)`);
  } else if (guerrilheiroLevel(actor.system) >= 7 && item?.type === 'weapon') {
   notes.push(`Crítico ${threshold}–20 (Mestre das Armas · Guerrilheiro)`);
  } else if (resolution.atiradorMasterwork) {
   notes.push(`Crítico ${threshold}–20 (Rei Atirador · Arma Modificada)`);
  } else if (resolution.aventureiroExcitingCrit) {
   notes.push(`Crítico ${threshold}–20 (Ataque Empolgante · Aventureiro)`);
  } else if (resolution.brutamontesCritMargin) {
   notes.push(`Crítico ${threshold}–20 (8 Trigramas · Modo Sanguinário)`);
  } else if (resolution.espadachimCritMargin) {
   notes.push(`Crítico ${threshold}–20 (Empunhadura · Espadachim)`);
  } else if (resolution.samuraiCritMargin) {
   notes.push(`Crítico ${threshold}–20 (Armamento Samurai)`);
  } else {
   notes.push(`Crítico ${threshold}–20`);
  }
 }
 if (resolution.swordsmanCriticalFormula) {
  notes.push(`+${resolution.swordsmanCriticalFormula} após o crítico (Empunhadura · Espadachim)`);
  surfaceNotes.push(`+${resolution.swordsmanCriticalFormula} no crítico`);
 }
 if (resolution.guerrilheiroTripleCritical) {
  notes.push('Crítico triplo (Tiro Certeiro · Arqueiro)');
  surfaceNotes.push('Crítico triplo');
 }
 if (resolution.guerrilheiroMissDamage) {
  notes.push(`Dano ao errar: ${resolution.guerrilheiroMissDamage} (Golpe Inevitável · Guerrilheiro)`);
  surfaceNotes.push(`Dano ao errar: ${resolution.guerrilheiroMissDamage}`);
 }
 if (resolution.cyborgMissDamage) {
  notes.push(`Dano ao errar: ${resolution.cyborgMissDamage} (Mira Cibernética · Ciborgue)`);
  surfaceNotes.push(`Dano ao errar: ${resolution.cyborgMissDamage}`);
 }
 if (resolution.swordsmanAdvantage) notes.push('Vantagem no acerto (Aura Demoníaca · Espadachim)');
 if (resolution.bypassTemporaryHP && swordsmanPosture(actor, 'kyutoryu')) {
  notes.push('Kyutoryu (ignora PV temporários, resistências, imunidades e reduções)');
  surfaceNotes.push('Ignora PV temp., resist., imun. e reduções');
 }
 if (resolution.ignoreNonHakiResistance) {
  notes.push(cyborgAssimilated(item) ? 'Ignora resistência não-Haki (Arma Assimilada)' : 'Ignora resistência não-Haki');
  surfaceNotes.push('Ignora resist. não-Haki');
 } else if (Array.isArray(resolution.ignoreResistanceTypes) && resolution.ignoreResistanceTypes.length) {
  const types = resolution.ignoreResistanceTypes.map(t => DAMAGE_TYPES[t] ?? t).join('/');
  notes.push(`Ignora resistência a ${types}${swordsmanGrip(actor, item, 'gentle') ? ' (Lâmina Gentil)' : ''}`);
  surfaceNotes.push(`Ignora resist. a ${types}`);
 }
 if (Array.isArray(resolution.ignoreImmunityTypes) && resolution.ignoreImmunityTypes.length) {
  const types = resolution.ignoreImmunityTypes.map(t => DAMAGE_TYPES[t] ?? t).join('/');
  notes.push(`Ignora imunidade a ${types}${swordsmanAura(actor, 'caranguejo') ? ' (Aura do Caranguejo)' : ''}`);
  surfaceNotes.push(`Ignora imunidade a ${types}`);
 }

 if (Array.isArray(resolution.atiradorNotes) && resolution.atiradorNotes.length) {
  for (const note of resolution.atiradorNotes) {
   notes.push(note);
   surfaceNotes.push(note);
  }
 }

 if (Array.isArray(resolution.aventureiroNotes) && resolution.aventureiroNotes.length) {
  for (const note of resolution.aventureiroNotes) {
   notes.push(note);
   surfaceNotes.push(note);
  }
 }

 if (Array.isArray(resolution.brutamontesNotes) && resolution.brutamontesNotes.length) {
  for (const note of resolution.brutamontesNotes) {
   notes.push(note);
   surfaceNotes.push(note);
  }
 }
 for (const key of ['espadachimNotes', 'lutadorNotes', 'ninjaNotes', 'okamaNotes', 'samuraiNotes', 'npcHakiNotes']) {
  if (Array.isArray(resolution[key]) && resolution[key].length) {
   for (const note of resolution[key]) {
    notes.push(note);
    surfaceNotes.push(note);
   }
  }
 }

 const total = entries.reduce((sum, entry) => sum + entry.value, 0);
 const summary = entries.map(entry => `${entry.label} ${entry.formatted}`).join(' · ');
 return {kind: 'attack', total, entries, notes, surfaceNotes, summary};
}

export function damageRollBreakdown(actor, item, selected, options = {}) {
 const activity = selected?.activity;
 const resolution = selected?.resolution;
 if (!actor || !activity?.damageFormula || !resolution || resolution.kind === 'utility') {
  return {entries: [], notes: [], baseLabel: '', summary: ''};
 }
 const entries = [];
 const notes = [];
 const attrKey = activity.attribute || 'strength';
 const attrLabel = ATTRIBUTES[attrKey] ?? attrKey;
 const peritoMod = !selected.damageOnly && !resolution.addAttributeToDamage && resolution.basicDamageModifier !== undefined
  ? Number(resolution.basicDamageModifier) || 0
  : 0;
 const attrMod = selected.damageModifier !== undefined
  ? Number(selected.damageModifier) || 0
  : (!selected.damageOnly && resolution.addAttributeToDamage ? (actor.system?.attributes?.[attrKey]?.modifier ?? 0) : peritoMod);
 const baseModifiers = [];

 if (resolution.swordsmanGentleUpgrade) baseModifiers.push('Empunhadura · Lâmina Gentil (1d10 Cortante)');
 if (resolution.swordsmanBoostedSource) baseModifiers.push(resolution.swordsmanBoostedSource);
 if (['technique', 'auxiliary'].includes(item?.type) && basicAbility(actor, 'perito-em-tecnicas')) {
  if ((actor.system?.progression?.level ?? 0) >= 10 && /^\d+d\d+$/.test(activity.damageFormula ?? '')) baseModifiers.push('Perito em Técnicas (dado elevado)');
  if (peritoMod) baseModifiers.push(`Perito em Técnicas (${attrLabel} ${signed(peritoMod)})`);
 }
 if (resolution.hakiOriginalType && resolution.damageType === 'true') baseModifiers.push('Destruição Interna · Haki (Dano Verdadeiro)');
 if (options.extraDice > 0) baseModifiers.push(`Roubar Técnicas (+${options.extraDice}d)`);
 if (options.strikeDice > 0) baseModifiers.push(`Strike · Black Leg (+${options.strikeDice}d)`);
 if (blacklegKick(item) && blacklegMartial(actor.system)) baseModifiers.push('Pernas Marciais · Black Leg');
 if (item?.type === 'technique' && activity.range !== 'Toque' && karateTrait(actor, 'ultramarine')) baseModifiers.push('Ultramarine · Carateca (+2 dados)');
 if (item?.system?.identifier === 'shigan' && rokushikiSpecializations(actor?.system).includes('shigan')) baseModifiers.push('Shigan Especializado · Rokushiki (5d10)');
 if (cyborgCorporal(item)) {
  if (cyborgEffect(actor, 'armor') || cyborgState(actor).virtual?.mode === 'pilot') baseModifiers.push('Hard Armor · Ciborgue (2d12)');
  else if (cyborgModification(actor, 'strong-hammer')) baseModifiers.push('Strong Hammer · Ciborgue');
 }
 if (cyborgAssimilated(item)) baseModifiers.push('Arma Assimilada · Ciborgue (2d6)');

 const baseFormulaDisplay = `${activity.damageFormula}${attrMod ? ` ${attrMod >= 0 ? '+' : '−'} ${Math.abs(attrMod)} (${attrLabel})` : ''}`;
 const baseOriginParts = [
  item?.name || 'Base',
  ...(attrMod ? [`${attrLabel} (${signed(attrMod)})`] : []),
  ...baseModifiers
 ];
 const baseLabel = baseOriginParts.join(' + ');
 const damageTypeLabel = resolution.kind === 'healing' ? (resolution.healingType === 'temporary' ? 'Cura (PVT)' : 'Cura (PV)') : (DAMAGE_TYPES[resolution.damageType] ?? resolution.damageType ?? '');

 entries.push({
  label: baseLabel,
  shortLabel: baseModifiers.length ? `${item?.name || 'Base'} (${baseModifiers.join(' · ')})` : (attrMod ? `${item?.name || 'Base'} + ${attrLabel} (${signed(attrMod)})` : (item?.name || 'Base')),
  formula: baseFormulaDisplay,
  type: damageTypeLabel,
  baseName: item?.name || 'Base',
  baseDiceFormula: activity.damageFormula,
  attrLabel: attrMod ? (peritoMod ? `Perito em Técnicas (${attrLabel})` : attrLabel) : '',
  attrMod,
  baseModifiers: [...baseModifiers],
  isBase: true
 });

 for (const extra of selected?.extraDamageComponents ?? []) {
  if (!extra?.formula || extra.formula === '0') continue;
  const label = extra.label || 'Bônus de dano';
  const type = DAMAGE_TYPES[extra.type ?? resolution.damageType] ?? extra.type ?? damageTypeLabel;
  entries.push({
   label,
   shortLabel: label,
   formula: String(extra.formula),
   type,
   excludeFromCritical: Boolean(extra.excludeFromCritical),
   isBase: false
  });
 }

 if (resolution.swordsmanObjectDice) notes.push(`Cortar Objeto · Consciência Expandida (dados dobrados vs. ${resolution.swordsmanObjectMaterial})`);
 if (resolution.swordsmanMaximize) notes.push('Aura do Dragão · Espadachim (dados maximizados)');
 if (resolution.swordsmanMinimumHalf) notes.push('Aura do Gorila · Espadachim (piso de metade do dano nos dados)');
 if (resolution.swordsmanPsychic) notes.push(`Aura do Leão · Espadachim (dano convertido em Psíquico · ${resolution.swordsmanPsychic === 'all' ? 'total' : 'parcial'})`);
 if (resolution.atiradorBulletCount) notes.push('Contagem de Balas (dados de dano dobrados)');
 if (Array.isArray(resolution.atiradorNotes)) {
  for (const note of resolution.atiradorNotes) notes.push(note);
 }
 if (Array.isArray(resolution.aventureiroNotes)) {
  for (const note of resolution.aventureiroNotes) notes.push(note);
 }
 if (Array.isArray(resolution.brutamontesNotes)) {
  for (const note of resolution.brutamontesNotes) notes.push(note);
 }
 for (const key of ['espadachimNotes', 'lutadorNotes', 'ninjaNotes', 'okamaNotes', 'samuraiNotes', 'npcHakiNotes']) {
  if (Array.isArray(resolution[key])) {
   for (const note of resolution[key]) notes.push(note);
  }
 }

 const buffLabels = [
  ...(attrMod && !peritoMod ? [`${attrLabel} ${signed(attrMod)}`] : []),
  ...baseModifiers,
  ...entries.filter(entry => !entry.isBase).map(entry => `${entry.label} (+${entry.formula}${entry.type ? ` ${entry.type}` : ''})`)
 ];
 const summary = buffLabels.join(' · ');
 return {entries, notes, baseLabel, summary};
}

export function effectSourceInfo(actor, effect) {
 const flags = effect?.flags?.['oprpg-native'] ?? {};
 const sw = flags.swordsman;
 if (sw) {
  const level = swordsmanLevel(actor?.system);
  const state = swordsmanState(actor);
  const details = {
   demon: `Aura Demoníaca: +${level ? classParameter(actor, SWORDSMAN, 'aura-demoniaca', 'damage', '1d10') : '1d10'} de dano nos ataques com espada, vantagem nas técnicas cortantes/perfurantes (alvo tem desvantagem na salvaguarda)${state.demonicPosture ? ` e postura ilusória ${POSTURE_LABELS[state.demonicPosture] ?? state.demonicPosture}` : ''}`,
   rhino: 'Aura do Rinoceronte · Fôlego Imparável: ignora penalidades de exaustão até o nível 5 por 5 minutos',
   feint: 'Movimento Enganador: ataques comuns contra você têm desvantagem até o início do próximo turno',
   provoked: 'Golpe Provocativo: ataques comuns contra outros alvos têm desvantagem',
   'no-bonus-reaction': 'Nunca Recuar: alvo sem ações bônus e reações até o fim do turno',
   cling: 'Rokutoryu: fixado em superfície vertical ou teto (concentração)',
   rupture: 'Ruptura da Guarda · Aura Demoníaca: −2 na CR do alvo',
   shield: `Kiri Shigure / Escudo de Lâminas: redução compartilhada de dano (${sw.reduction ?? 'ativa'})`,
   clear: 'Clareza de Lâmina: vantagem nas jogadas de ataque com arma cortante',
   kiai: 'Kiai: permanece com 1 PV ao sofrer dano que o reduziria a 0 PV',
   sonson: `Shi Shishi Sonson: efeito pós-técnica ativo (${sw.meters ?? 3} m)`,
   baki: 'Ittoryu Baki: vantagem nos ataques com arma contra este alvo',
   'tiger-stop': 'Caçada Selvagem · Aura do Tigre: deslocamento reduzido a zero até o fim do turno'
  };
  const categories = {
   demon: 'Espadachim Revisado · Aura Demoníaca',
   rhino: 'Espadachim Revisado · Aura do Rinoceronte',
   rupture: 'Espadachim Revisado · Aura Demoníaca',
   'tiger-stop': 'Espadachim Revisado · Aura do Tigre',
   feint: 'Espadachim Revisado · Manobra',
   provoked: 'Espadachim Revisado · Manobra',
   'no-bonus-reaction': 'Espadachim Revisado · Manobra',
   cling: 'Espadachim Revisado · Postura (Rokutoryu)',
   shield: 'Espadachim Revisado · Técnica Auxiliar',
   clear: 'Espadachim Revisado · Técnica',
   kiai: 'Espadachim Revisado · Técnica',
   sonson: 'Espadachim Revisado · Técnica',
   baki: 'Espadachim Revisado · Técnica'
  };
  return {
   sourceCategory: categories[sw.kind] ?? 'Espadachim Revisado',
   styleKey: SWORDSMAN,
   buffSummary: details[sw.kind] ?? effect.name ?? 'Efeito de Espadachim Revisado ativo'
  };
 }

 const ka = flags.karate;
 if (ka) {
  const details = {
   kaikyo: 'Ativa todas as características aquáticas de Filho do Mar, Mizugokoro e Gentileza do Mar fora da água',
   shield: 'Escudo Marítimo: resistência a dano Contundente, Cortante e Perfurante',
   waves: 'Manipulação das Ondas: deslocamento aquático e terrestre aprimorado',
   blessing: 'Bênção do Mar: ação adicional para ataques de Carateca',
   ultramarine: 'Ultramarine: +2 dados de dano nas técnicas de Carateca à distância',
   atmosphere: 'Escudo Atmosférico: reduz dano sofrido usando a umidade ao redor',
   kindness: 'Gentileza do Mar: reduz o custo em PP das técnicas de Carateca em 1 PP por grau',
   giganteum: 'Gyojin Karate Giganteum: reduz dano sofrido em 5 e impõe desvantagem nas salvaguardas contra suas técnicas',
   'dai-uzu': 'Dai Uzu: vulnerabilidade a dano de área no redemoinho',
   hinowara: 'Hinowara: alvo agarrado por Jujutsu Homem-Peixe',
   soshark: 'Soshark: vantagem para o Carateca atacar o alvo agarrado'
  };
  return {
   sourceCategory: 'Carateca Homem-Peixe',
   styleKey: KARATE,
   buffSummary: details[ka.kind] ?? KARATE_TRAITS[ka.kind]?.name ?? 'Efeito de Carateca ativo'
  };
 }

 const bl = flags.blackleg;
 if (bl) {
  const level = blacklegLevel(actor?.system);
  const fireDie = bl.ifrit ? 12 : level >= 11 ? 8 : level >= 7 ? 6 : 4;
  const details = {
   diable: bl.ifrit
    ? `Ifrit Jambe: +1d${fireDie} + 5 de Fogo em chutes, dados extras de Fogo em técnicas, resistência a Fogo e ignora resistência a Fogo`
    : `Diable Jambe: +1d${fireDie} de Fogo em chutes, dados extras de Fogo em técnicas e resistência a Fogo`,
   enfer: 'Enfer: imune a dano até o início do turno',
   geppo: 'Geppo: voo ativo (exige salvaguarda de Constituição ao sofrer dano)',
   'shoot-pending': 'Extra Haché / Shoot pendente para execução no turno',
   'shoot-block': `Restrição de ação após técnica (${bl.block || 'ação'})`,
   'pact-charm': '+10 em Atuação e Persuasão do Black Leg contra este alvo (Pacto Sagrado)',
   'pact-memory': '−5 nas jogadas de ataque contra o alvo protegido pelo Pacto Sagrado'
  };
  return {
   sourceCategory: bl.kind === 'diable' ? `Black Leg · ${bl.ifrit ? 'Ifrit Jambe' : 'Diable Jambe'}` : 'Black Leg',
   styleKey: BLACKLEG,
   buffSummary: details[bl.kind] ?? 'Efeito de Black Leg ativo'
  };
 }

 const gu = flags.guerrilheiro;
 if (gu) {
  const details = {
   super: 'Super Soldado: +5 em todos os testes de atributo e salvaguardas, ignora terreno difícil e exaustão',
   seiretsu: 'Seiretsu: vantagem em todas as perícias nas quais é proficiente',
   geppo: 'Geppo: voo ativo',
   'potential-damage': 'Potencializador: +1d8 de dano adicional do mesmo tipo ao sofrer dano',
   'potential-incoming': 'Potencializador: ataques com arma contra este alvo têm vantagem',
   'potential-outgoing': 'Potencializador: ataques com arma têm desvantagem'
  };
  return {
   sourceCategory: 'Guerrilheiro · Característica',
   styleKey: GUERRILHEIRO,
   buffSummary: details[gu.kind] ?? 'Efeito de Guerrilheiro ativo'
  };
 }

 const cy = flags.cyborg;
 if (cy) {
  const details = {
   giga: 'Giga Arm: +1 na CR, proficiência ×1,5 em testes e salvaguardas de Força e 2 ataques por ação (nível 7+)',
   shield: 'Escudo Metálico: +2 na CR',
   legs: `Pernas Adaptáveis (${cy.mode === 'tank' ? 'Modo Tanque: 12 m e ignora terreno difícil' : 'Modo Veloz: 12 m'})`,
   overclock: 'Overclock: +1d6 Elétrico nos ataques com arma e deslocamento mínimo de 15 m',
   'overclock-mark': 'Marca de Overclock: desvantagem ao atacar outro alvo com arma',
   armor: 'Hard Armor: ataque corporal 2d12, Laser Beam por 10 PP e técnicas de propulsão por 0 PP'
  };
  return {
   sourceCategory: 'Ciborgue · Tecnologia',
   styleKey: CYBORG,
   buffSummary: details[cy.kind] ?? 'Tecnologia Ciborgue ativa'
  };
 }

 const at = flags.atirador;
 if (at) {
  const details = {
   adrenalina: 'Carga de Adrenalina: +3 na Classe de Resistência',
   'alvo-travado': 'Alvo Travado: vantagem em ataques à distância contra o alvo marcado',
   'alvo-na-mira': 'Alvo na Mira: alcance normal dobrado neste turno',
   'manobra-evasiva': 'Manobra Evasiva: +3 na CR',
   'defesa-improvisada': 'Defesa Improvisada: +2 na CR',
   'zona-do-atirador': 'Zona do Atirador: vantagem em ataques à distância'
  };
  return {
   sourceCategory: 'Atirador',
   styleKey: ATIRADOR,
   buffSummary: details[at.kind] ?? 'Característica de Atirador ativa'
  };
 }

 const av = flags.aventureiro;
 if (av) {
  const details = {
   'domador-coragem': `Domador da Coragem: inimigos a até 9 m sofrem −${av.penalty ?? 0} em jogadas de ataque`,
   move: `Dados de Aventura: +${av.meters ?? 3} m no deslocamento até o final do turno`,
   defense: `Dados de Aventura: +${av.bonus ?? 1} na CR até o início do próximo turno`
  };
  return {
   sourceCategory: 'Aventureiro',
   styleKey: AVENTUREIRO,
   buffSummary: details[av.kind] ?? 'Benefício de Aventureiro ativo'
  };
 }

 const br = flags.brutamontes;
 if (br) {
  const details = {
   trigrams: `8 Trigramas (${br.modeId ?? 'ativo'})${br.enhanced ? ' + 6 Caminhos da Destruição' : ''}`,
   unstoppable: 'Besta Imparável: deslocamento dobrado e +30 PV temporários',
   roar: 'Rugido Furioso: inimigos a até 9 m causam −5 de dano Contundente/Cortante/Perfurante'
  };
  return {
   sourceCategory: 'Brutamontes',
   styleKey: BRUTAMONTES,
   buffSummary: details[br.kind] ?? 'Benefício de Brutamontes ativo'
  };
 }

 const es = flags.espadachim;
 if (es) {
  return {
   sourceCategory: 'Espadachim',
   styleKey: ESPADACHIM,
   buffSummary: es.kind === 'demon' ? 'Aura Demoníaca: ataques com vantagem, salvaguardas com desvantagem e dano Verdadeiro' : 'Benefício de Espadachim ativo'
  };
 }

 const nj = flags.ninja;
 if (nj) {
  const details = {
   shadow: 'Estado Sombrio: +1d6 Psíquico no dano (e bônus de Nindo ativo)',
   katon: 'Ninjutsu Katon: causa 2d6 Fogo em atacantes corpo a corpo',
   raiton: 'Ninjutsu Raiton: +2d6 Elétrico no próximo ataque',
   furtividade: 'Furtividade Suprema: vantagem e dobra proficiência em Furtividade',
   movimentacao: 'Movimentação Rápida: deslocamento 18 m'
  };
  return {
   sourceCategory: 'Ninja',
   styleKey: NINJA,
   buffSummary: details[nj.kind] ?? 'Arte Ninja ativa'
  };
 }

 const ok = flags.okama;
 if (ok) {
  return {
   sourceCategory: 'Okama Kenpo',
   styleKey: OKAMA,
   buffSummary: ok.kind === 'friends-defense' ? 'The Power of Friendship: +3 na CR de você e aliados a até 6 m' : 'Benefício Okama ativo'
  };
 }

 const sm = flags.samurai;
 if (sm) {
  const details = {
   concentration: 'Concentração Total: mínimo 10 no d20 (1 min)',
   sunacchi: 'Sunacchi: Concentração Total, Fúria Indomável, +2 ataques e 2× atributo no dano',
   proudGuard: 'Guarda Orgulhosa: +1 na CR (máx. 25)',
   reckless: 'Descuidado · Ronin: vantagem em ataques corpo a corpo',
   punishment: 'Punição · Shogun: −5 no acerto e +10 de dano'
  };
  return {
   sourceCategory: 'Samurai',
   styleKey: SAMURAI,
   buffSummary: details[sm.kind] ?? 'Benefício de Samurai ativo'
  };
 }

 const rk = flags.rokushiki;
 if (rk) {
  const skillsLabel = (rk.skills ?? []).map(k => SKILLS[k]?.label ?? k).join(', ');
  const details = {
   tekkai: 'Tekkai: PV temporários contra dano físico e redução ativa; com Tekkai Kenpo soma Constituição ao dano corporal',
   kami: 'Kami-e: esquiva aprimorada ativa',
   learning: `Aprendizado Rápido: proficiência temporária em ${skillsLabel || 'perícia escolhida'}`,
   analysis: 'Análise Aprofundada: alvo analisado tem desvantagem em ataques com arma contra você',
   rankyaku: 'Rankyaku preparado',
   geppo: 'Geppo ativo no turno'
  };
  return {
   sourceCategory: 'Rokushiki · Técnica',
   styleKey: ROKUSHIKI,
   buffSummary: details[rk.kind] ?? 'Técnica Rokushiki ativa'
  };
 }

 const hk = flags.haki;
 if (hk) {
  const details = {
   'corpo-armadurado': 'Corpo Armadurado: +2 em todas as salvaguardas e escudo estendido contra todos os tipos de dano',
   'antevisao': 'Antevisão: bônus na CR enquanto mantém concentração',
   'soberania-do-rei': 'Soberania do Rei: aura de Haki do Rei ativa',
   barrier: 'Barreira de Emissão: anula o próximo dano sofrido',
   'defesa-suprema': 'Defesa Suprema: anula efeitos que ignoram resistência ou imunidade',
   'fruit-half': 'Reduz à metade o próximo dano de técnica de Akuma no Mi',
   'royal-wound': `Ferida de Vontade do Rei: −${hk.lost ?? 0} PV máximos recuperáveis`
  };
  return {
   sourceCategory: 'Haki',
   styleKey: 'haki',
   buffSummary: details[hk.kind] ?? 'Efeito de Haki ativo'
  };
 }

 const ba = flags.basic;
 if (ba) {
  const details = {
   'no-reaction': 'Sem reações até o início do próximo turno',
   'mente-e-corpo': 'Mente e Corpo: ignora penalidades de exaustão até o nível 5',
   'unstoppable': 'Força Imparável ativa'
  };
  return {
   sourceCategory: 'Habilidade Básica',
   styleKey: 'basic',
   buffSummary: details[ba.kind] ?? 'Efeito de Habilidade Básica'
  };
 }

 const ma = flags.mastery;
 if (ma) {
  const details = {
   furia: 'Resistência a todos os danos (exceto Psíquico/Verdadeiro), sucesso automático em FOR/DES/CON e imunidade a condições/bloqueios (exceto Enfraquecido e Inconsciente)',
   'corpo-forjado-ignicao': 'Deslocamento mín. 15 m, +1 ataque na ação Atacar, vantagem no 1º ataque comum e dano de Fogo ignora resistências/PV temporários',
   'corpo-forjado-labareda': 'Invulnerável (exceto Trovejante/Psíquico/Verdadeiro), resistente (exceto Verdadeiro), máx. 1 ataque comum/turno e deslocamento máx. 6 m',
   'focus-fire': 'Ataques à distância com arco acertam automaticamente dentro do alcance máximo',
   'kiryu-kirikugi': `Power Up ativo · buffer de ${ma.remaining ?? 0} dano, dados extras em técnicas instantâneas e desvantagem contra técnicas de fruta`,
   hashogeki: `Hashogeki: CR definida em ${ma.defense ?? 30} (−1 ao final de cada turno)`,
   'seja-como-a-agua': 'Imune a todo dano (inclusive Verdadeiro), recupera +2 PP por dano evitado; ataques impedidos',
   'dominio-dos-cem-punhos': 'Posição punitiva: realiza ataques de resposta 1d12+6 Contundente contra cada ataque recebido',
   'percepcao-verdadeira': 'Percepção às cegas 15 m, proficiência em Haki, sucesso automático em audição e imunidade a Surpreso/Cego',
   'true-guard': '+3 na CR até o início do próximo turno',
   'aura-abissal': 'Presença Esmagadora ampliada (6d6 Psíquico, 9 m) + Soberania do Rei com desvantagem',
   'estado-infernal': 'Ataques comuns causam dano Verdadeiro (erro vira acerto com −5) e técnicas instantâneas ganham +grau dados Verdadeiros',
   'lanca-e-escudo': 'Corpo de Ferro: resistência a todos os danos (exceto Psíquico/Verdadeiro) e dano Contundente irredutível / ignora PV temporários',
   pandemonium: 'Ataques corpo a corpo viram Contundente com propriedades de Verdadeiro (ignora reduções, resistências, imunidades e PV temporários)',
   'amado-pela-lua': 'Forma Sulong forçada (5 min): deslocamento ×2, voo e Electro 1d10',
   nakama: 'PV não podem ser reduzidos abaixo de 1 enquanto um tripulante estiver em risco',
   bravery: 'Forçar Bravura ativo: +2 PB em acertos críticos (máx. 12 PB)',
   'bravery-action': ma.action === 'powerful' ? 'Ação poderosa adicional (Técnica Auxiliar ou até 3º grau)' : 'Ação comum adicional preparada (Forçar Bravura)',
   'killer-instinct-rush': '+6 m de deslocamento em direção ao alvo ferido',
   'corte-suave': `Corte Suave: dano Cortante crescente no fim do turno (etapa ${ma.steps ?? 1}${ma.critical ? ' · dobrado por crítico' : ''})`,
   'twist-bleeding': `Sangramento especial: ${ma.formula ?? '7d10'} de dano e CDs ${ma.dc ?? 21}`,
   'dragon-grip': `Impedido de usar reações e ações bônus (Salvaguarda de CON CD ${ma.dc ?? 21})`,
   'harite-lock': 'Impedido de usar ações poderosas até o final do próximo turno',
   'eclipse-next-save': 'Desvantagem na próxima Salvaguarda',
   'voltage-mark': `Voltagem Máxima: sofre ${ma.formula ?? '5d6'} Elétrico ao falhar (1×/rodada)`,
   'davy-cost': 'Redução de PV máximos até o próximo descanso (Devoto de Davy Jones)'
  };
  const summary = details[ma.kind]
   ?? (ma.kind?.startsWith('prepared:') ? `Preparado para o próximo ataque/técnica elegível (${effect.name})` : (effect.description || effect.name || 'Efeito de Maestria ativo'));
  return {
   sourceCategory: 'Maestria',
   styleKey: 'mastery',
   buffSummary: summary
  };
 }

 const pr = flags.profession;
 if (pr) {
  return {
   sourceCategory: 'Profissão',
   styleKey: 'profession',
   buffSummary: pr.summary || effect.description || effect.name || 'Benefício de Profissão ativo'
  };
 }

 const auto = flags.classAutomation;
 if (auto) {
  const rules = (auto.rules ?? []).filter(r => Number.isFinite(r.amount));
  const ruleText = rules.map(rule => {
   const label = RULE_KINDS[rule.kind] ?? rule.kind;
   const target = rule.key ? ` (${ATTRIBUTES[rule.key] ?? SKILLS[rule.key]?.label ?? rule.key})` : '';
   return `${label}${target}: ${signed(rule.amount)}`;
  }).join(' · ');
  const styleNames = {
   [SWORDSMAN]: 'Espadachim Revisado',
   [KARATE]: 'Carateca Homem-Peixe',
   [BLACKLEG]: 'Black Leg',
   [GUERRILHEIRO]: 'Guerrilheiro',
   [CYBORG]: 'Ciborgue',
   [ROKUSHIKI]: 'Rokushiki',
   haki: 'Haki',
   fruit: 'Akuma no Mi',
   mastery: 'Maestria',
   'basic-ability': 'Habilidade Básica'
  };
  const cat = styleNames[auto.style] ? `${styleNames[auto.style]} · Automação` : 'Automação de Característica';
  return {
   sourceCategory: cat,
   styleKey: auto.style ?? '',
   buffSummary: ruleText || 'Parâmetros de característica configurados'
  };
 }

 const changes = [...(effect?.system?.changes ?? effect?.changes ?? [])];
 if (changes.length) {
  const changeLabels = {
   'system.combat.attackBonus': 'Acerto geral',
   'system.combat.weaponAttackBonus': 'Acerto com arma',
   'system.combat.techniqueAttackBonus': 'Acerto com técnica',
   'system.combat.damageBonus': 'Dano geral',
   'system.combat.weaponDamageBonus': 'Dano com arma',
   'system.combat.techniqueDamageBonus': 'Dano com técnica',
   'system.defense.rating': 'Classe de Reação (CR)',
   'system.movement.distance': 'Deslocamento',
   'system.vitality.max': 'PV máximos',
   'system.power.maxOverride': 'PP máximos'
  };
  const parts = changes.map(change => {
   const key = String(change.key ?? '');
   const label = changeLabels[key] ?? (key.startsWith('flags.oprpg-native.parameters.') ? `Parâmetro (${key.split('.').at(-1)})` : key);
   const val = Number(change.value);
   return `${label}: ${Number.isFinite(val) ? signed(val) : change.value}`;
  });
  return {
   sourceCategory: effect?.parent?.type === 'item' ? `Item · ${effect.parent.name}` : 'Efeito Personalizado',
   styleKey: 'custom',
   buffSummary: parts.join(' · ')
  };
 }

 if (effect?.statuses?.size || effect?.flags?.core?.statusId) {
  return {
   sourceCategory: 'Condição',
   styleKey: 'condition',
   buffSummary: effect.description || 'Condição ativa no personagem'
  };
 }

 return {
  sourceCategory: 'Efeito Ativo',
  styleKey: 'custom',
  buffSummary: effect?.description || 'Efeito ativo no personagem'
 };
}

export function activeCharacterBuffs(actor) {
 if (!actor?.system) return [];
 const buffs = [];

 // 1. Active Effects on Actor
 for (const effect of [...(actor.effects ?? [])]) {
  if (effect.disabled || effect.isSuppressed) continue;
  const sw = effect.flags?.['oprpg-native']?.swordsman;
  if (sw && !swordsmanEffectActive(actor, effect)) continue;
  const info = effectSourceInfo(actor, effect);
  buffs.push({
   id: `effect:${effect.id}`,
   effectId: effect.id,
   name: effect.name,
   sourceCategory: info.sourceCategory,
   buffSummary: info.buffSummary,
   isEffect: true
  });
 }

 // 2. Espadachim Revisado active state buffs (Posturas, Empunhadura, Auras aprendidas, Kokuto, Preparo, Apogeu)
 const swLevel = swordsmanLevel(actor.system);
 if (swLevel) {
  const swState = swordsmanState(actor);
  const wielded = swordsmanWielded(actor);
  const wieldedCount = wielded.reduce((sum, entry) => sum + entry.count, 0);
  const activePostures = Object.keys(POSTURES).filter(id => swordsmanPosture(actor, id));

  for (const id of activePostures) {
   const item = [...(actor.items ?? [])].find(entry => entry.system?.identifier === id);
   const postureDetails = {
    ittoryu: `+${classParameter(actor, SWORDSMAN, 'ittoryu', 'attack', 2)} no acerto e +${classParameter(actor, SWORDSMAN, 'ittoryu', 'damage', 3)} no dano Cortante com arma cortante empunhada`,
    nitoryu: 'Permite Cortes Cruzados (dano em criaturas a até 1,5 m do alvo original)',
    santoryu: `+${swordsmanDefense(actor)} na CR (${swState.nearbyHostiles ?? 0} hostil(is) a até 3 m)`,
    yontoryu: 'Permite Corte Voador (mover 3 m após acertar sem provocar ataque de oportunidade do alvo)',
    rokutoryu: 'Permite Movimento Afiado (mover 3 m após Atacar) e fixar-se em superfície vertical',
    hattoryu: `Permite Manto de Lâminas (1d${swLevel >= 17 ? 12 : swLevel >= 13 ? 10 : swLevel >= 9 ? 8 : swLevel >= 5 ? 6 : 4} Cortante em atacante a até 1,5 m)`,
    kyutoryu: 'Ataques com arma cortante ignoram PV temporários, resistências, imunidades e reduções'
   };
   buffs.push({
    id: `swordsman:posture:${id}`,
    name: `${item?.name ?? POSTURE_LABELS[id] ?? id} (${wieldedCount} empunhada(s))`,
    sourceCategory: 'Espadachim Revisado · Postura',
    buffSummary: postureDetails[id] ?? 'Postura ativa com as armas empunhadas',
    isEffect: false
   });
  }

  if (swLevel >= 3 && wielded.length) {
   const hasStrong = wielded.some(entry => swordsmanGrip(actor, entry.item, 'strong'));
   const hasGentle = wielded.some(entry => swordsmanGrip(actor, entry.item, 'gentle'));
   const critThreshold = swLevel >= 18 ? 17 : swLevel >= 15 ? 18 : 19;
   const critExtraDice = swLevel >= 18 ? 3 : swLevel >= 15 ? 2 : 1;
   if (hasStrong) {
    const strongDmg = classParameter(actor, SWORDSMAN, 'empunhadura', 'strong', Math.min(5, Math.floor(swLevel / 2)));
    buffs.push({
     id: 'swordsman:grip:strong',
     name: 'Empunhadura · Lâmina Forte',
     sourceCategory: 'Espadachim Revisado · Empunhadura',
     buffSummary: `+${strongDmg} no dano com espada · +6 m de alcance em áreas de técnicas · Crítico ${critThreshold}–20 (+${critExtraDice}d após o crítico) · Habilita Ímpeto`,
     isEffect: false
    });
   }
   if (hasGentle) {
    const gentleDie = classParameter(actor, SWORDSMAN, 'empunhadura', 'gentleDie', 10);
    buffs.push({
     id: 'swordsman:grip:gentle',
     name: 'Empunhadura · Lâmina Gentil',
     sourceCategory: 'Espadachim Revisado · Empunhadura',
     buffSummary: `Eleva dado base menor para 1d${gentleDie} Cortante · Ignora resistência a Cortante e Perfurante · Crítico ${critThreshold}–20 (+${critExtraDice}d após o crítico) · Habilita Rapidez`,
     isEffect: false
    });
   }
  }

  const passiveAuras = [
   ['touro', 'Aura do Touro', () => `+${swordsmanBullHP(actor)} PV máximos`],
   ['gaviao', 'Aura do Gavião', () => `+${classParameter(actor, SWORDSMAN, 'aura-gaviao', 'attack', 3)} no acerto de técnicas de ataque com arma cortante`],
   ['gorila', 'Aura do Gorila', () => 'Piso de metade do dano nos dados de técnicas com arma cortante'],
   ['caranguejo', 'Aura do Caranguejo', () => 'Ignora imunidade a dano Cortante em ataques e técnicas com espada'],
   ['corvo', 'Aura do Corvo', () => '+1 ataque na ação Atacar no seu turno com arma cortante']
  ];
  for (const [id, label, describe] of passiveAuras) {
   if (swordsmanAura(actor, id)) {
    buffs.push({
     id: `swordsman:aura:${id}`,
     name: label,
     sourceCategory: 'Espadachim Revisado · Aura',
     buffSummary: describe(),
     isEffect: false
    });
   }
  }

  const kokutoSword = swordsmanKokuto(actor);
  if (kokutoSword) {
   buffs.push({
    id: 'swordsman:kokuto',
    name: `Kokuto (Espada Lendária) · ${kokutoSword.name}`,
    sourceCategory: 'Espadachim Revisado · Kokuto',
    buffSummary: 'Amplia alcance de técnicas, impõe desvantagem em salvaguardas (metade), reduz custo de técnicas grau 6+ e habilita Corte Negro como bônus',
    isEffect: false
   });
  }

  const preparedIds = swState.preparedTechniques ?? [];
  const preparedNames = preparedIds.map(id => [...(actor.items ?? [])].find(item => item.id === id)?.name).filter(Boolean);
  if (preparedNames.length) {
   buffs.push({
    id: 'swordsman:prepared',
    name: `Técnicas Preparadas (${preparedNames.length})`,
    sourceCategory: 'Espadachim Revisado · Roubar Técnicas',
    buffSummary: `+1 dado de dano e −1 PP de custo: ${preparedNames.join(', ')}`,
    isEffect: false
   });
  }

  const stolenPP = swordsmanStolenPP(actor);
  if (stolenPP > 0) {
   buffs.push({
    id: 'swordsman:stolen-pp',
    name: 'Acervo de Técnicas Roubadas',
    sourceCategory: 'Espadachim Revisado · Roubar Técnicas',
    buffSummary: `+${stolenPP} PP máximos, +1 dado de dano e −1 PP de custo nas técnicas roubadas`,
    isEffect: false
   });
  }

  if (swLevel >= 15) {
   buffs.push({
    id: 'swordsman:apogee',
    name: 'Apogeu do Espadachim',
    sourceCategory: 'Espadachim Revisado · Apogeu',
    buffSummary: 'Técnicas com arma cortante de grau 1 custam 0 PP; grau 2–5 custam metade do PP e têm alcance dobrado',
    isEffect: false
   });
  }
 }

 // 3. Guerrilheiro active state buffs (Aptidão, Pontos de Ordem, Passo Seguro, Lunático)
 const guLevel = guerrilheiroLevel(actor.system);
 if (guLevel) {
  const guState = guerrilheiroState(actor);
  const aptEffects = activeAptitude(actor);
  if (guState.aptitude && aptEffects.length) {
   const aptLabel = APTITUDE_LABELS[guState.aptitude] ?? guState.aptitude;
   buffs.push({
    id: `guerrilheiro:aptitude:${guState.aptitude}`,
    name: `Aptidão Ativa · ${aptLabel}`,
    sourceCategory: 'Guerrilheiro · Aptidão',
    buffSummary: `Efeitos ativos com a arma equipada: ${aptEffects.join(', ')}`,
    isEffect: false
   });
  }
  const po = Math.min(poMaximum(actor.system), actor.system.resources?.find(r => r.id === PO_ID)?.value ?? 0);
  if (po > 0) {
   buffs.push({
    id: 'guerrilheiro:po',
    name: `Pontos de Ordem (${po} PO)`,
    sourceCategory: 'Guerrilheiro · Mestre das Armas',
    buffSummary: `+${po} no acerto e +${po} no dano com armas (+${po} dado(s) em técnicas de Guerrilheiro)`,
    isEffect: false
   });
  }
  if (guState.safeStep && aptEffects.includes('seguro')) {
   buffs.push({
    id: 'guerrilheiro:safestep',
    name: 'Passo Seguro · Atirador',
    sourceCategory: 'Guerrilheiro · Aptidão',
    buffSummary: '+2 no acerto à distância e +1 na CR',
    isEffect: false
   });
  }
  if (guState.reckless && aptEffects.includes('lunatico')) {
   buffs.push({
    id: 'guerrilheiro:reckless',
    name: 'Lunático · Bárbaro',
    sourceCategory: 'Guerrilheiro · Aptidão',
    buffSummary: '−5 no acerto e +10 no dano corpo a corpo',
    isEffect: false
   });
  }
 }

 // 4. Ciborgue active protocols & Pele de Aço
 const cyLevel = cyborgLevel(actor.system);
 if (cyLevel) {
  const protocols = cyborgState(actor).protocols ?? [];
  if (cyLevel >= 15 && protocols.includes('offensive')) {
   const atk = classParameter(actor, CYBORG, 'protocolo-de-combate-avancado', 'attack', 3);
   const dmg = classParameter(actor, CYBORG, 'protocolo-de-combate-avancado', 'damage', 5);
   buffs.push({
    id: 'cyborg:protocol:offensive',
    name: 'Protocolo de Combate Avançado · Ofensivo',
    sourceCategory: 'Ciborgue · Protocolo',
    buffSummary: `+${atk} no acerto e +${dmg} no dano com armas e técnicas`,
    isEffect: false
   });
  }
  if (cyLevel >= 15 && protocols.includes('defensive')) {
   const red = classParameter(actor, CYBORG, 'protocolo-de-combate-avancado', 'reduction', cyLevel);
   buffs.push({
    id: 'cyborg:protocol:defensive',
    name: 'Protocolo de Combate Avançado · Defensivo',
    sourceCategory: 'Ciborgue · Protocolo',
    buffSummary: `Reduz dano sofrido em ${red}`,
    isEffect: false
   });
  }
  if (cyborgModification(actor, 'pele-de-aco')) {
   const cr = classParameter(actor, CYBORG, 'cyborg-mod-pele-de-aco', 'defense', cyLevel >= 13 ? 21 : cyLevel >= 6 ? 19 : 17);
   buffs.push({
    id: 'cyborg:pele-de-aco',
    name: 'Modificação · Pele de Aço',
    sourceCategory: 'Ciborgue · Modificação',
    buffSummary: `CR base fixa em ${cr}`,
    isEffect: false
   });
  }
 }

 // 5. Carateca Homem-Peixe active traits (when submerged or Kaikyo is active)
 const kaLevel = karateLevel(actor.system);
 if (kaLevel) {
  for (const [key, meta] of Object.entries(KARATE_TRAITS)) {
   if (karateTrait(actor, key)) {
    const info = effectSourceInfo(actor, {flags: {'oprpg-native': {karate: {kind: key}}}});
    buffs.push({
     id: `karate:trait:${key}`,
     name: `Traço Aquático · ${meta.name}`,
     sourceCategory: 'Carateca Homem-Peixe · Traço',
     buffSummary: info.buffSummary,
     isEffect: false
    });
   }
  }
 }

 // 6. Brutamontes passive state buffs
 const brLevel = brutamontesLevel(actor.system);
 if (brLevel) {
  const brState = brutamontesState(actor);
  const stacks = Math.min(brutamontesDemonMax(brLevel), Math.max(0, Math.trunc(Number(brState.demonStacks) || 0)));
  if (stacks > 0) {
   buffs.push({
    id: 'brutamontes:demon',
    name: 'Demônio Incarnado',
    sourceCategory: 'Brutamontes',
    buffSummary: `+${stacks} de dano extra com arma favorita`,
    isEffect: false
   });
  }
  const hpBonus = brutamontesVitalityBonus(actor.system);
  if (hpBonus > 0) {
   buffs.push({
    id: 'brutamontes:corpo-criatura',
    name: 'Corpo de Criatura',
    sourceCategory: 'Brutamontes',
    buffSummary: `+${hpBonus} PV máximos permanentes e 3 reações/descanso para reduzir dano a 0`,
    isEffect: false
   });
  }
 }

 // 6b. Espadachim, Lutador, Ninja, Okama Kenpo, Samurai passive state buffs
 if (espadachimLevel(actor.system)) {
  for (const id of espadachimActivePostures(actor)) {
   buffs.push({
    id: `espadachim:posture:${id}`,
    name: `Postura · ${ESPADACHIM_POSTURES[id]?.label ?? id}`,
    sourceCategory: 'Espadachim',
    buffSummary: 'Postura de Espadachim ativa com as lâminas empunhadas',
    isEffect: false
   });
  }
  const esHp = espadachimVitalityBonus(actor.system);
  if (esHp > 0) buffs.push({id:'espadachim:touro',name:'Aura do Touro',sourceCategory:'Espadachim',buffSummary:`+${esHp} PV máximos permanentes`,isEffect:false});
  const esPp = espadachimStolenPP(actor.system);
  if (esPp > 0) buffs.push({id:'espadachim:roubar-tecnicas',name:'Roubar Técnicas',sourceCategory:'Espadachim',buffSummary:`+${esPp} PP máximos acumulados`,isEffect:false});
 }

 if (lutadorLevel(actor.system)) {
  for (const pid of lutadorActivePositions(actor)) {
   const pos = LUTADOR_POSITIONS.find(p => p.id === pid);
   buffs.push({
    id: `lutador:position:${pid}`,
    name: `Posição · ${pos?.name ?? pid}`,
    sourceCategory: 'Lutador',
    buffSummary: pos?.summary ?? 'Posição de Lutador ativa',
    isEffect: false
   });
  }
 }

 const njLv = ninjaLevel(actor.system);
 if (njLv) {
  const njState = ninjaState(actor);
  if (njState.shadowState) {
   buffs.push({id:'ninja:shadow',name:'Estado Sombrio',sourceCategory:'Ninja',buffSummary:'+1d6 Psíquico em ataques comuns e bônus de Nindo ativo',isEffect:false});
  }
  const njHp = ninjaVitalityBonus(actor.system);
  if (njHp > 0) {
   buffs.push({id:'ninja:honrado',name:'Nindo Honrado',sourceCategory:'Ninja',buffSummary:`+${njHp} PV máximos permanentes`,isEffect:false});
  }
 }

 const okLv = okamaLevel(actor.system);
 if (okLv) {
  const pts = (actor.system.resources ?? []).find(r => r.id === OKAMA_RESOURCES.points)?.value ?? 0;
  if (pts > 0) buffs.push({id:'okama:points',name:'Pontos Okama',sourceCategory:'Okama Kenpo',buffSummary:`${pts} Ponto(s) Okama disponíveis para reforço`,isEffect:false});
  const makeup = (actor.system.resources ?? []).find(r => r.id === OKAMA_RESOURCES.makeup);
  if ((makeup?.value ?? 0) > 0) buffs.push({id:'okama:makeup',name:'Makeup Armor',sourceCategory:'Okama Kenpo',buffSummary:`${makeup.value}/${makeup.max} PV de proteção ativa`,isEffect:false});
 }

 const smLv = samuraiLevel(actor.system);
 if (smLv) {
  const smState = samuraiState(actor);
  if (smState.ryu && smState.ryuActive && SAMURAI_RYU[smState.ryu]) {
   buffs.push({id:'samurai:ryu',name:`Estilo Ryu · ${SAMURAI_RYU[smState.ryu].name}`,sourceCategory:'Samurai',buffSummary:SAMURAI_RYU[smState.ryu].summary,isEffect:false});
  }
  const smHp = samuraiVitalityBonus(actor.system);
  if (smHp > 0) {
   buffs.push({id:'samurai:armor-alt',name:'Armadura Samurai (Alternativo)',sourceCategory:'Samurai',buffSummary:`+${smHp} PV máximos permanentes`,isEffect:false});
  }
 }

 // 7. Haki active state buffs
 const activeHaki = actor.system.haki?.active ?? [];
 if (hakiEnabled(actor, 'previsao')) {
  const bonus = hakiParameter(actor, 'previsao', 'attack', hakiRank(actor, 'previsao'));
  if (bonus) {
   buffs.push({
    id: 'haki:previsao',
    name: 'Haki da Observação · Previsão',
    sourceCategory: 'Haki · Observação',
    buffSummary: `+${bonus} em todas as jogadas de ataque com armas e técnicas`,
    isEffect: false
   });
  }
 }
 if (activeHaki.includes('endurecimento-ofensivo') && hakiRank(actor, 'endurecimento-ofensivo')) {
  const rank = hakiRank(actor, 'endurecimento-ofensivo');
  const armored = hakiRank(actor, 'corpo-armadurado') >= 3 && activeHaki.includes('corpo-armadurado') && hakiEffect(actor, 'corpo-armadurado');
  const formula = hakiParameter(actor, 'endurecimento-ofensivo', `${armored ? 'armored' : 'damage'}${rank}`, armored ? ['1d4', '1d6', '1d8'][rank - 1] : ['1', '1d4', '1d6'][rank - 1]);
  buffs.push({
   id: 'haki:endurecimento-ofensivo',
   name: 'Haki do Armamento · Endurecimento Ofensivo',
   sourceCategory: 'Haki · Armamento',
   buffSummary: `+${formula} de dano nos ataques com armas e técnicas`,
   isEffect: false
  });
 }
 if (activeHaki.includes('chama-do-armamento') && hakiRank(actor, 'chama-do-armamento') >= 3) {
  buffs.push({
   id: 'haki:chama-do-armamento',
   name: 'Haki do Armamento · Chama do Armamento',
   sourceCategory: 'Haki · Armamento',
   buffSummary: 'Adiciona dados extras iguais ao grau nas técnicas com dano',
   isEffect: false
  });
 }

 if (atiradorHasGunFuDefense(actor) && !basicAbility(actor, 'corpo-de-guerreiro')) {
  buffs.push({
   id: 'atirador:gun-fu-corpo-guerreiro',
   name: 'Gun-Fu · Corpo de Guerreiro (Defesa Aprimorada)',
   sourceCategory: 'Atirador · Duelista',
   buffSummary: 'CR = 10 + Destreza (mín. 1) + Constituição (máx. ⌊nível/2⌋) sem armadura enquanto empunha arma favorita',
   isEffect: false
  });
 }

 // 8. Aptidão Sensorial passive auras for non-Swordsman characters & passive Mastery traits
 if (!swLevel && masteryTrait(actor, 'aptidao-sensorial')) {
  const nonSwAuras = [
   ['touro', 'Aura do Touro', () => `+${swordsmanBullHP(actor)} PV máximos`],
   ['gaviao', 'Aura do Gavião', () => `+${classParameter(actor, SWORDSMAN, 'aura-gaviao', 'attack', 3)} no acerto de técnicas de ataque com arma cortante`],
   ['gorila', 'Aura do Gorila', () => 'Piso de metade do dano nos dados de técnicas com arma cortante'],
   ['caranguejo', 'Aura do Caranguejo', () => 'Ignora imunidade a dano Cortante em ataques e técnicas com espada'],
   ['corvo', 'Aura do Corvo', () => '+1 ataque na ação Atacar no seu turno com arma cortante']
  ];
  for (const [id, label, describe] of nonSwAuras) {
   if (swordsmanAura(actor, id)) buffs.push({id:`mastery:aura:${id}`,name:label,sourceCategory:'Maestria · Aptidão Sensorial',buffSummary:describe(),isEffect:false});
  }
 }
 const equippedScythe = equippedWeapons(actor).some(e => e.item.type === 'weapon' && /foice/i.test(e.item.system.identifier + ' ' + e.item.name));
 const passiveMasteries = [
  ['danca-dos-8-impactos', 'Dança dos 8 Impactos', 'Impacto Puro (1d12 Verdadeiro corpo a corpo), resist. Contundente, imune a Trovejante/Atordoado/Estremecido e 2× em estruturas'],
  ['lanca-e-escudo', 'Lança e Escudo', '+10×Prof PV máx. e ataque desarmado 1d12'],
  ['voltagem-maxima', 'Voltagem Máxima', 'Dano Elétrico ignora resist./PV temp., metade em imunidade, piso de metade dos dados e marca de retaliação 5d6'],
  ['eclipse', 'Eclipse · Ambição Gotejante', '+Vontade no dano corpo a corpo (comum ou Técnicas)'],
  ['wire-fu', 'Wire Fu', 'Deslocamento 18 m, voo 12 m e imunidade a dano de queda (com >50% PV)'],
  ['olhar-perfurante', 'Olhar Perfurante', 'Hostis a até 6 m não podem usar reações (com >50% PV e 0 exaustão)'],
  ['jigoku-dohyo', 'Jigoku Dohyo', 'Ataques corpo a corpo a ≤3 m têm desvantagem; dano de fora de 3 m reduzido em 15 (mín. 1)'],
  ['oni-muso', 'Oni Muso', 'Vantagem contra movimento forçado, Atordoado e Caído']
 ];
 for (const [id, label, summary] of passiveMasteries) {
  if (masteryTrait(actor, id)) buffs.push({id:`mastery:passive:${id}`,name:label,sourceCategory:'Maestria · Passivo',buffSummary:summary,isEffect:false});
 }
 if (equippedScythe && masteryTrait(actor, 'ceifeiro-macabro')) buffs.push({id:'mastery:passive:ceifeiro-macabro',name:'Ceifeiro Macabro',sourceCategory:'Maestria · Passivo',buffSummary:'+2 CR com foice equipada e 2d6 Cortante em atacantes a ≤3 m',isEffect:false});
 if (equippedScythe && masteryTrait(actor, 'killer-instinct')) buffs.push({id:'mastery:passive:killer-instinct',name:'Killer Instinct',sourceCategory:'Maestria · Passivo',buffSummary:'+1 dado contra alvo <50% PV e localização exata a até 60 m com foice equipada',isEffect:false});

 return buffs;
}
