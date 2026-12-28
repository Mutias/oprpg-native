/**
 * Pure OP-RPG Chapter 4 (Profissões) & Chapter 14 (Cômodos × Profissões) data and helpers.
 * Free of Foundry DOM/global mutations so it runs cleanly in both Foundry VTT and Node tests.
 */

export const DAMAGE_STEPS = Object.freeze(['1', '1d4', '1d6', '1d8', '1d10', '1d12', '2d6', '3d6']);
export const SIZE_STEPS = Object.freeze(['tiny', 'small', 'medium', 'large', 'huge', 'colossal']);
export const SIZE_LABELS = Object.freeze({
  tiny: 'Miúdo',
  small: 'Pequeno',
  medium: 'Médio',
  large: 'Grande',
  huge: 'Enorme',
  colossal: 'Colossal'
});

const attrMod = score => Math.floor((Number(score ?? 10) - 10) / 2);

export function stepWeaponDamageFormula(formula, steps = 1) {
  const raw = String(formula ?? '1d4').trim();
  const match = raw.match(/^(1d4|1d6|1d8|1d10|1d12|2d6|3d6|1)\b(.*)$/i);
  if (!match) return raw;
  const die = match[1].toLowerCase();
  const idx = DAMAGE_STEPS.indexOf(die);
  if (idx < 0) return raw;
  const nextIdx = Math.max(0, Math.min(DAMAGE_STEPS.length - 1, idx + Math.trunc(Number(steps) || 0)));
  return DAMAGE_STEPS[nextIdx] + match[2];
}

// ============================================================================
// ADESTRADOR (p.135)
// ============================================================================
export const BONDED_ANIMALS = Object.freeze({
  'aguia-falcao': Object.freeze({ id: 'aguia-falcao', name: 'Águia / Falcão', str: 16, dex: 20, con: 10, size: 'small', speed: 6, fly: 12, swim: 6 }),
  'crocodilo-leao-lobo-macaco': Object.freeze({ id: 'crocodilo-leao-lobo-macaco', name: 'Crocodilo / Leão / Lobo / Macaco', str: 20, dex: 14, con: 12, size: 'medium', speed: 9, fly: 0, swim: 9 }),
  'cachorro-cobra-gato-raposa': Object.freeze({ id: 'cachorro-cobra-gato-raposa', name: 'Cachorro / Cobra / Gato / Raposa', str: 12, dex: 20, con: 14, size: 'small', speed: 12, fly: 0, swim: 9 }),
  'cavalo': Object.freeze({ id: 'cavalo', name: 'Cavalo', str: 16, dex: 10, con: 20, size: 'large', speed: 12, fly: 0, swim: 3 }),
  'coruja-pombo-morcego': Object.freeze({ id: 'coruja-pombo-morcego', name: 'Coruja / Pombo / Morcego', str: 10, dex: 20, con: 16, size: 'tiny', speed: 9, fly: 9, swim: 6 }),
  'gorila-panda-touro-urso': Object.freeze({ id: 'gorila-panda-touro-urso', name: 'Gorila / Panda / Touro / Urso', str: 20, dex: 10, con: 16, size: 'large', speed: 7.5, fly: 0, swim: 7.5 })
});

export const ANIMAL_TRAININGS = Object.freeze([
  Object.freeze({ id: 'poder-bruto', name: 'Poder Bruto', summary: 'Aumenta o dano do ataque em 1 passo (até 2d6).' }),
  Object.freeze({ id: 'super-nutricao', name: 'Super Nutrição', summary: 'Aumenta 1 categoria de tamanho (até Enorme).' }),
  Object.freeze({ id: 'treino-velocidade', name: 'Treino de Velocidade', summary: '+3 m terrestre/nado (até 18 m) ou +1,5 m voo (até 15 m).' }),
  Object.freeze({ id: 'melhorar-potencial', name: 'Melhorar Potencial', summary: 'Recebe 2 Traços Comuns ou 1 Traço Específico de Zoan.' })
]);

export function computeCompanionStats(owner, companionState = {}) {
  const archetype = BONDED_ANIMALS[companionState.archetype] ?? BONDED_ANIMALS['cachorro-cobra-gato-raposa'];
  const trainings = Array.isArray(companionState.trainings) ? companionState.trainings.slice(0, 6) : [];
  const level = Math.max(1, Number(owner?.system?.progression?.level ?? 1));
  const prof = Math.max(0, Number(owner?.system?.proficiency?.bonus ?? 2));
  const ownerHP = Math.max(0, Number(owner?.system?.vitality?.max ?? 0));
  const ownerCR = Math.max(10, Number(owner?.system?.defense?.rating ?? 10));
  const primaryAttr = ['strength', 'dexterity', 'constitution', 'wisdom', 'presence', 'will'].includes(companionState.primaryAttribute)
    ? companionState.primaryAttribute
    : 'wisdom';
  const ownerPrimaryMod = attrMod(owner?.system?.attributes?.[primaryAttr]?.value ?? 10);

  let powerSteps = 0;
  let sizeSteps = 0;
  let landBonus = 0;
  let flyBonus = 0;
  let traitsCount = 0;
  for (const t of trainings) {
    const id = typeof t === 'string' ? t : t?.id;
    const mode = typeof t === 'object' ? t?.mode : null;
    if (id === 'poder-bruto') powerSteps++;
    else if (id === 'super-nutricao') sizeSteps++;
    else if (id === 'treino-velocidade') {
      if (mode === 'fly' && archetype.fly > 0) flyBonus += 1.5;
      else landBonus += 3;
    } else if (id === 'melhorar-potencial') traitsCount++;
  }

  const baseSizeIdx = Math.max(0, SIZE_STEPS.indexOf(archetype.size));
  const finalSize = SIZE_STEPS[Math.min(SIZE_STEPS.indexOf('huge'), baseSizeIdx + sizeSteps)];
  const damageDie = DAMAGE_STEPS[Math.min(DAMAGE_STEPS.indexOf('2d6'), DAMAGE_STEPS.indexOf('1d4') + powerSteps)];
  const speed = Math.min(18, archetype.speed + landBonus);
  const swim = Math.min(18, archetype.swim + landBonus);
  const fly = archetype.fly > 0 ? Math.min(15, archetype.fly + flyBonus) : 0;

  return {
    archetype,
    name: String(companionState.name || archetype.name),
    trainings,
    maxTrainingsAllowed: Math.min(6, Math.floor(level / 2) * 2),
    hpMax: Math.floor(ownerHP / 2),
    cr: ownerCR,
    size: finalSize,
    sizeLabel: SIZE_LABELS[finalSize] ?? finalSize,
    speed,
    swim,
    fly,
    proficiencyBonus: prof,
    primaryAttribute: primaryAttr,
    attackBonus: ownerPrimaryMod + prof,
    damageDie,
    damageBonus: ownerPrimaryMod,
    damageFormula: `${damageDie}${ownerPrimaryMod >= 0 ? ` + ${ownerPrimaryMod}` : ` - ${Math.abs(ownerPrimaryMod)}`}`,
    damageType: ['piercing', 'slashing', 'bludgeoning'].includes(companionState.damageType) ? companionState.damageType : 'slashing',
    traitsCount,
    attributes: {
      strength: { value: archetype.str, mod: attrMod(archetype.str), save: attrMod(archetype.str) + prof },
      dexterity: { value: archetype.dex, mod: attrMod(archetype.dex), save: attrMod(archetype.dex) + prof },
      constitution: { value: archetype.con, mod: attrMod(archetype.con), save: attrMod(archetype.con) + prof },
      wisdom: { value: Number(owner?.system?.attributes?.wisdom?.value ?? 10) },
      will: { value: Number(owner?.system?.attributes?.will?.value ?? 10) },
      presence: { value: Number(owner?.system?.attributes?.presence?.value ?? 10) }
    }
  };
}

export function buildCompanionNpcData(owner, companionState = {}) {
  const stats = computeCompanionStats(owner, companionState);
  return {
    name: stats.name,
    type: 'npc',
    img: 'icons/creatures/mammals/wolf-howl-moon-black.webp',
    system: {
      description: `<p>Animal Vinculado de <strong>${owner?.name ?? 'Adestrador'}</strong> (${stats.archetype.name}). Age na iniciativa do adestrador; recupera todos os PV no descanso longo.</p>`,
      vitality: { value: stats.hpMax, max: stats.hpMax, temporary: 0 },
      defense: { rating: stats.cr },
      movement: { distance: stats.speed, swim: stats.swim, fly: stats.fly },
      proficiency: { bonus: stats.proficiencyBonus },
      attributes: {
        strength: { value: stats.attributes.strength.value },
        dexterity: { value: stats.attributes.dexterity.value },
        constitution: { value: stats.attributes.constitution.value },
        wisdom: { value: stats.attributes.wisdom.value },
        will: { value: stats.attributes.will.value },
        presence: { value: stats.attributes.presence.value }
      },
      size: stats.size
    },
    flags: {
      'oprpg-native': {
        bondedCompanion: { ownerUuid: owner?.uuid ?? '', archetype: stats.archetype.id, damageFormula: stats.damageFormula, damageType: stats.damageType }
      }
    }
  };
}

// ============================================================================
// ARQUEÓLOGO (pp.136–137)
// ============================================================================
export const TREASURE_SUBTABLES = Object.freeze({
  dial: Object.freeze(['Breath Dial', 'Flame Dial', 'Jet Dial', 'Heat Dial', 'Water Dial', 'Cool Dial', 'Eisen Dial', 'Flash Dial', 'Reject Dial', '2× Thunder Dial']),
  meito: Object.freeze(['Wazamono', 'Wazamono', 'Wazamono', 'Wazamono', 'Wazamono', 'Ryo Wazamono', 'Ryo Wazamono', 'Ô Wazamono', 'Ô Wazamono', 'Saijo Ô Wazamono']),
  gadget: Object.freeze(['Burn Bazooka', 'Burn Blade', 'Cool Shooter', 'Cutter Shell', 'Eisen Whip', 'Flash Gun', 'Heat Javelin', 'Jet Ski', 'Jet Gauntlet', 'Kabuto']),
  fruit: Object.freeze(['Categoria C', 'Categoria C', 'Categoria C', 'Categoria C', 'Categoria C', 'Categoria B', 'Categoria B', 'Categoria A', 'Categoria A', 'Categoria S'])
});

export function rollLostTreasure(level = 1, rollDieFn = faces => 1 + Math.floor(Math.random() * faces)) {
  const safeLevel = Math.max(1, Math.trunc(Number(level) || 1));
  const mainRoll = rollDieFn(8);
  if ([1, 3, 5, 7].includes(mainRoll)) {
    const berries = safeLevel * 500_000_000;
    return { mainRoll, kind: 'wealth', label: 'Joias e Ouro', berries, subRolls: [], items: [`${berries.toLocaleString('pt-BR')} ฿`], testandoASorte: false };
  }
  if (mainRoll === 2) {
    const r1 = rollDieFn(10), r2 = rollDieFn(10);
    const i1 = TREASURE_SUBTABLES.dial[r1 - 1], i2 = TREASURE_SUBTABLES.dial[r2 - 1];
    return { mainRoll, kind: 'dial', label: 'Dial (recebe ambos)', berries: 0, subRolls: [r1, r2], items: [i1, i2], testandoASorte: false };
  }
  const map = { 4: ['meito', 'Arma Meito'], 6: ['gadget', 'Equipamento Engenhado'], 8: ['fruit', 'Akuma no Mi'] };
  const [kind, label] = map[mainRoll] ?? ['meito', 'Arma Meito'];
  const r1 = rollDieFn(10), r2 = rollDieFn(10);
  const table = TREASURE_SUBTABLES[kind];
  return {
    mainRoll,
    kind,
    label,
    berries: 0,
    subRolls: [r1, r2],
    items: [table[r1 - 1], table[r2 - 1]],
    testandoASorte: true
  };
}

// ============================================================================
// BOTÂNICO (p.138)
// ============================================================================
export const GEOMANCER_COMPOUNDS = Object.freeze([
  Object.freeze({ id: 'pasta-curativa', terrain: 'Florestas Verdes', name: 'Pasta Curativa', healFormula: '2 * @nivel', summary: 'Ação bônus: recupera PV igual a 2 × Nível do botânico.' }),
  Object.freeze({ id: 'incenso-do-predador', terrain: 'Cavernas', name: 'Incenso do Predador', summary: 'Afasta animais em raio de 1 km por 10 horas.' }),
  Object.freeze({ id: 'pedra-fumaca', terrain: 'Montanhas', name: 'Pedra-Fumaça', summary: 'Esfera de 6 m de fumaça que bloqueia visão por 10 min.' }),
  Object.freeze({ id: 'liquido-aromatico', terrain: 'Pântanos', name: 'Líquido Aromático', summary: 'Atrai animais por 10 horas.' }),
  Object.freeze({ id: 'areia-refrescante', terrain: 'Desertos', name: 'Areia Refrescante', summary: 'Anula efeitos de calor extremo por 10 h (até 4 criaturas).' }),
  Object.freeze({ id: 'essencia-do-calor', terrain: 'Tundra', name: 'Essência do Calor', summary: 'Anula efeitos de frio extremo por 10 h (até 4 criaturas).' }),
  Object.freeze({ id: 'resina-obsidiana', terrain: 'Áreas Vulcânicas', name: 'Resina Obsidiana', summary: 'Barreira rochosa de 1,5 × 3 m por 1 hora.' })
]);

export function resinBubbleMaxHP(target) {
  if (!target) return 50;
  if (target.type === 'ship') {
    const size = target.system?.naval?.size ?? 'small';
    return ['huge', 'colossal'].includes(size) ? 300 : 150;
  }
  const size = target.system?.size ?? 'medium';
  return ['huge', 'colossal', 'gargantuan'].includes(size) ? 100 : 50;
}

// ============================================================================
// CIENTISTA (pp.141–142)
// ============================================================================
export const SCIENTIST_LASER_TECHNIQUE = Object.freeze({
  name: 'Raio Laser',
  type: 'technique',
  img: 'icons/magic/light/beam-rays-orange-large.webp',
  system: {
    identifier: 'cientista-raio-laser',
    origin: 'official',
    contentVersion: '2.1',
    source: 'OP RPG — Jogador 2.1, p.142',
    description: '<p>Ciborguização do Cientista: dispara um raio de energia em linha de 18 m × 1,5 m. Criaturas na área realizam Salvaguarda de Destreza; sofrem <strong>6d6 de dano de Energia</strong> em falha, ou metade no sucesso.</p>',
    technique: { grade: 3, cost: 5 },
    activity: { activation: 'powerful', range: 'Linha 18 m × 1,5 m', damageFormula: '6d6', saveAttribute: 'dexterity', saveHalf: true },
    resolution: { kind: 'save', damageType: 'energy' }
  }
});

// ============================================================================
// ENGENHEIRO (p.146)
// ============================================================================
export const ENGINEER_ROBOT_DATA = Object.freeze({
  name: 'Robô do Engenheiro',
  type: 'npc',
  img: 'icons/creatures/magical/construct-iron-stomper-yellow.webp',
  system: {
    description: '<p><strong>Absorção de Eletricidade:</strong> recupera PV igual a qualquer dano Elétrico sofrido.<br><strong>Natureza Robótica:</strong> não precisa respirar, comer, beber ou dormir.<br><strong>Ataques Múltiplos:</strong> 2× Ataque Desarmado (+9, 2d12+5 Contundente).<br><strong>Soco Biônico (4º Grau | 7 PP | Recarga 5–6):</strong> +9, 1,5 m, 9d10 Contundente.</p>',
    progression: { level: 10 },
    npc: { cr: 10, xp: 10000 },
    vitality: { value: 651, max: 651, temporary: 0 },
    power: { value: 40, max: 40 },
    defense: { rating: 18 },
    proficiency: { bonus: 4 },
    movement: { distance: 12, swim: 12 },
    size: 'large',
    attributes: {
      strength: { value: 20 },
      dexterity: { value: 19 },
      constitution: { value: 19 },
      wisdom: { value: 10 },
      presence: { value: 10 },
      will: { value: 10 }
    }
  },
  items: [
    {
      name: 'Ataque Desarmado (Robô)',
      type: 'weapon',
      img: 'icons/skills/melee/unarmed-punch-fist.webp',
      system: {
        description: '<p>Ataques Múltiplos: duas vezes por turno. Acerto +9, alcance 1,5 m.</p>',
        weapon: { category: 'unarmed', attribute: 'strength', damageFormula: '2d12 + 5', damageType: 'bludgeoning' },
        activity: { activation: 'action', range: '1,5 m', damageFormula: '2d12 + 5' },
        resolution: { kind: 'attack', damageType: 'bludgeoning' }
      }
    },
    {
      name: 'Soco Biônico',
      type: 'technique',
      img: 'icons/skills/melee/unarmed-punch-fist-yellow-red.webp',
      system: {
        description: '<p>Técnica de Combate · 4º Grau · Recarga 5–6. Acerto +9, alcance 1,5 m, 9d10 de dano Contundente.</p>',
        technique: { grade: 4, cost: 7 },
        activity: { activation: 'powerful', range: '1,5 m', damageFormula: '9d10' },
        resolution: { kind: 'attack', damageType: 'bludgeoning' }
      }
    }
  ],
  flags: { 'oprpg-native': { engineerRobot: true, damageImmunities: ['psychic', 'poison'], conditionImmunities: ['frightened', 'drunk', 'charmed', 'poisoned', 'exhaustion', 'paralyzed', 'burned', 'bleeding', 'drowsy'], senses: 'Visão no Escuro 18 m' } }
});

// ============================================================================
// ESPIÃO (p.147)
// ============================================================================
export const SPY_GADGET_FUNCTIONS = Object.freeze([
  Object.freeze({ id: 'alterador-de-voz', name: 'Alterador de Voz', summary: 'Imita a voz de qualquer criatura ouvida nas últimas 24 h.' }),
  Object.freeze({ id: 'comunicacao', name: 'Aparelho de Comunicação', summary: 'Comunica com qualquer Den-Den Mushi a até 5 km.' }),
  Object.freeze({ id: 'asa-delta-oculta', name: 'Asa Delta Oculta', summary: 'Permite planar e executar quedas controladas.' }),
  Object.freeze({ id: 'chave-mestra', name: 'Chave Mestra', summary: 'Abre qualquer fechadura após 1 minuto em contato.' }),
  Object.freeze({ id: 'escuta-direcional', name: 'Escuta Direcional', summary: 'Capta sons a até 30 m, mesmo através de paredes.' }),
  Object.freeze({ id: 'gancho-portatil', name: 'Gancho Portátil', summary: 'Dispara gancho até 15 m e recolhe puxando o espião.' }),
  Object.freeze({ id: 'microcamera', name: 'Microcâmera', summary: 'Grava 1 h de áudio/vídeo ou 20 fotos de alta precisão.' }),
  Object.freeze({ id: 'mini-radar', name: 'Mini Radar', summary: 'Exibe movimento em raio de 6 m.' })
]);

// ============================================================================
// FARMACÊUTICO (p.148)
// ============================================================================
export const SPECIAL_DRUGS = Object.freeze([
  Object.freeze({ id: 'rompante-lunar', name: 'Rompante Lunar', cost: 250_000, days: 7, quantity: 1, summary: 'Mink entra em Sulong por 1 min; depois 2 níveis de Exaustão por 2 h.' }),
  Object.freeze({ id: 'remedio-milagroso-mink', name: 'Remédio Milagroso da Tribo Mink', cost: 500_000, days: 12, quantity: 1, summary: 'Recupera todos PV/PP por 5 min; depois 0 PV/PP e Salv. CON CD 17 ou morre.' }),
  Object.freeze({ id: 'rumble-ball', name: 'Rumble Ball', cost: 100_000, days: 5, quantity: 3, summary: 'Zoan: Controle Corporal + 2 Points por 1 min (3 doses = despertar 5 min).' }),
  Object.freeze({ id: 'energy-steroids', name: 'Energy Steroids', cost: 1_000_000, days: 7, quantity: 1, summary: 'Recupera 10×Nv PV e 1×Nv PP; +1d6 dano; 1d8 (≤4: −1 CON/1 mês; 1: −2 CON perm.).' }),
  Object.freeze({ id: 'antidoto-universal', name: 'Antídoto Universal', cost: 300_000, days: 0, timeLabel: '1 hora', quantity: 1, summary: 'Neutraliza o veneno amostrado no próximo descanso longo de 36 h.' })
]);

// ============================================================================
// FERREIRO (p.149)
// ============================================================================
export const FORGE_POINT_UPGRADES = Object.freeze([
  Object.freeze({ id: 'wazamono', name: 'Wazamono (Meito)', pf: 2, kind: 'meito', summary: 'Gradação Meito · 2 PF (atribui maldição Yoto).' }),
  Object.freeze({ id: 'ryo-wazamono', name: 'Ryo Wazamono (Meito)', pf: 4, kind: 'meito', summary: 'Gradação Meito · 4 PF.' }),
  Object.freeze({ id: 'o-wazamono', name: 'Ô Wazamono (Meito)', pf: 6, kind: 'meito', summary: 'Gradação Meito · 6 PF.' }),
  Object.freeze({ id: 'saijo-o-wazamono', name: 'Saijo Ô Wazamono (Meito)', pf: 10, kind: 'meito', summary: 'Gradação Meito · 10 PF.' }),
  Object.freeze({ id: 'expertise', name: 'Expertise (1 PF)', pf: 1, kind: 'upgrade', summary: 'Altera a expertise da arma (máx. 1 por este método).' }),
  Object.freeze({ id: 'supremacia', name: 'Supremacia (2 PF)', pf: 2, kind: 'upgrade', summary: 'Concede expertise adicional (máx. 2 por este método).' }),
  Object.freeze({ id: 'densidade', name: 'Densidade (1 PF)', pf: 1, kind: 'upgrade', summary: 'Ignora resistência a Contundente, Cortante ou Perfurante.' }),
  Object.freeze({ id: 'dureza', name: 'Dureza (1 PF)', pf: 1, kind: 'upgrade', summary: 'Indestrutível e nunca perde o fio.' }),
  Object.freeze({ id: 'balanco', name: 'Balanço (2 PF)', pf: 2, kind: 'upgrade', summary: 'Ignora invulnerabilidade a um tipo físico já com Densidade.' }),
  Object.freeze({ id: 'fio', name: 'Fio (2 PF)', pf: 2, kind: 'upgrade', summary: 'Aumenta o dado de dano em 1 passo (até 3d6).' })
]);

export function forgeRankBonus(rank) {
  return ({ professional: 0, specialist: 2, master: 4, grandMaster: 6 })[rank] ?? 0;
}

// ============================================================================
// INVENTOR (p.151)
// ============================================================================
export const INVENTOR_GADGETS = Object.freeze([
  Object.freeze({ id: 'cool-shooter', name: 'Cool Shooter', cd: 18, cost: 450_000, time: '2 dias', dials: 'Water, Cool, 2× Frozen', advanced: false }),
  Object.freeze({ id: 'clima-tact', name: 'Clima-Tact', cd: 14, cost: 90_000, time: '5 dias', dials: 'Heat, Breath, Spark, Cool', advanced: false }),
  Object.freeze({ id: 'perfect-clima-tact', name: 'Perfect Clima-Tact', cd: 15, cost: 180_000, time: '10 dias', dials: 'Heat, Breath, Spark, Cool', advanced: false }),
  Object.freeze({ id: 'sorcery-clima-tact', name: 'Sorcery Clima-Tact', cd: 18, cost: 300_000, time: '15 dias', dials: 'Flame, Jet, Thunder, Frozen', advanced: false }),
  Object.freeze({ id: 'burn-bazooka', name: 'Burn Bazooka', cd: 17, cost: 500_000, time: '2 dias', dials: '2× Breath, Flame', advanced: false }),
  Object.freeze({ id: 'eisen-whip', name: 'Eisen Whip', cd: 16, cost: 180_000, time: '2 dias', dials: 'Eisen', advanced: false }),
  Object.freeze({ id: 'burn-blade', name: 'Burn Blade', cd: 17, cost: 150_000, time: '8 horas', dials: 'Flame', advanced: false }),
  Object.freeze({ id: 'flash-gun', name: 'Flash Gun', cd: 17, cost: 150_000, time: '8 horas', dials: 'Flash', advanced: false }),
  Object.freeze({ id: 'jet-board-gauntlet', name: 'Jet Board / Jet Gauntlet', cd: 17, cost: 80_000, time: '8 horas', dials: 'Jet', advanced: false }),
  Object.freeze({ id: 'heat-javelin', name: 'Heat Javelin', cd: 17, cost: 120_000, time: '2 dias', dials: 'Heat', advanced: false }),
  Object.freeze({ id: 'kabuto', name: 'Kabuto', cd: 15, cost: 70_000, time: '3 dias', dials: 'Breath', advanced: false }),
  Object.freeze({ id: 'jet-ski', name: 'Jet Ski', cd: 16, cost: 47_000, time: '8 horas', dials: '2× Jet', advanced: false }),
  Object.freeze({ id: 'cutter-shell', name: 'Cutter Shell', cd: 17, cost: 250_000, time: '1 dia', dials: '2× Axe', advanced: false }),
  Object.freeze({ id: 'milky-arrow', name: 'Milky Arrow', cd: 15, cost: 3_000, time: '30 min', dials: 'Milk', advanced: false }),
  Object.freeze({ id: 'bubble-gun', name: 'Bubble Gun', cd: 18, cost: 6_000_000, time: '3 dias', dials: 'Avançada (Kairoseki)', advanced: true }),
  Object.freeze({ id: 'bubble-shield', name: 'Bubble Shield', cd: 18, cost: 3_500_000, time: '5 dias', dials: 'Avançada (Kairoseki)', advanced: true }),
  Object.freeze({ id: 'gp-flower', name: 'GP Flower', cd: 18, cost: 250_000, time: '1 dia', dials: 'Avançada', advanced: true }),
  Object.freeze({ id: 'disparador-pop-green', name: 'Disparador de Pop Green', cd: 18, cost: 90_000, time: '1 dia', dials: 'Avançada', advanced: true })
]);

// ============================================================================
// CRAFTED ITEM BUILDER (Cientista / Botânico / Farmacêutico / Inventor)
// ============================================================================
export function buildCraftedItemData(kind, options = {}) {
  const qty = Math.max(1, Math.trunc(Number(options.quantity ?? 1)) || 1);
  const name = String(options.name ?? '').trim();
  const base = (identifier, label, description, price = 0, img = 'icons/sundries/misc/flask-potion-green.webp') => ({
    name: name || label,
    type: 'equipment',
    img,
    system: {
      identifier,
      origin: 'official',
      contentVersion: '2.1',
      description,
      equipment: { quantity: qty, price, weight: 0.5, consumable: Boolean(options.consumable ?? true) }
    },
    flags: { 'oprpg-native': { craftedKind: kind, ...(options.flags ?? {}) } }
  });
  switch (kind) {
    case 'vivre-card': return base('vivre-card', `Vivre Card${options.targetName ? ` · ${options.targetName}` : ''}`, '<p>À prova d’água e de fogo. Cada fragmento aponta para o dono e reflete sua força vital.</p>', 0, 'icons/sundries/documents/document-official-capital.webp');
    case 'geomancer': return base(`geomancer-${options.compoundId ?? 'composto'}`, options.compoundName || 'Composto Geomante', `<p>${options.summary || 'Composto natural de uso único (ação bônus).'}</p>`, 0, 'icons/consumables/potions/bottle-corked-green.webp');
    case 'green-blood': return base('green-blood', 'Green Blood', '<p>Reproduz o Fator de Linhagem de uma Paramecia analisada.</p>', 200_000_000, 'icons/consumables/potions/vial-cork-green.webp');
    case 'akuma-artificial': return base('akuma-no-mi-artificial', 'Akuma no Mi Artificial', '<p>Fruto artificial (SMILE ou síntese científica).</p>', 2_500_000_000, 'icons/consumables/fruit/apple-red.webp');
    case 'raid-suit': return base('raid-suit', 'Raid Suit', '<p>Traje de combate tecnológico construído pelo Cientista.</p>', 1_000_000_000, 'icons/equipment/chest/breastplate-collared-steel.webp');
    case 'drug': return base(`drug-${options.drugId ?? 'especial'}`, options.drugName || 'Droga Especial', `<p>${options.summary || 'Substância criada pelo Farmacêutico.'}</p>`, Number(options.price ?? 0), 'icons/consumables/potions/potion-flask-corked-red.webp');
    case 'disease-cure': return base('cura-de-doenca', name || 'Cura / Vacina', `<p>${options.summary || 'Neutraliza ou interrompe o agente infeccioso analisado.'}</p>`, 0, 'icons/consumables/potions/bottle-round-corked-blue.webp');
    case 'ammo-1d12': return { ...base('municao-ferreiro-1d12', name || 'Munição 1d12 (Ferreiro)', '<p>Munição forjada que causa 1d12 de dano Contundente ou Perfurante.</p>', 0, 'icons/weapons/ammunition/bullets-lead.webp'), system: { ...base('municao-ferreiro-1d12', '', '').system, ammunitionDamage: '1d12' } };
    case 'sea-map': return base('mapa-maritimo', name || 'Mapa Marítimo', `<p>${options.summary || 'Carta náutica elaborada pelo Navegador.'}</p>`, 0, 'icons/sundries/documents/document-map-compass.webp');
    case 'inventor-gadget': return base(`gadget-${options.gadgetId ?? 'dial'}`, name || 'Engenhoca', `<p>${options.summary || 'Engenhoca construída pelo Inventor.'}</p>`, Number(options.price ?? 0), 'icons/tools/scribal/magnifying-glass.webp');
    default: return base(`crafted-${kind}`, name || 'Item Criado', `<p>${options.summary || 'Item fabricado por profissão.'}</p>`, Number(options.price ?? 0));
  }
}

// ============================================================================
// MÚSICO (p.155)
// ============================================================================
export const MUSIC_SONGS = Object.freeze({
  'musica-da-paz': Object.freeze({ id: 'musica-da-paz', name: 'Música da Paz', duration: '1 minuto', effect: 'Suprime hostilidade ou torna alvo indiferente.' }),
  'musica-da-seducao': Object.freeze({ id: 'musica-da-seducao', name: 'Música da Sedução', duration: '1 hora', condition: 'charmed', effect: 'Humanoide fica Enfeitiçado (vantagem em combate).' }),
  'musica-do-heroi': Object.freeze({ id: 'musica-do-heroi', name: 'Música do Herói', duration: '1 minuto', immuneCondition: 'frightened', effect: 'Aliado voluntário fica imune a Amedrontado.' }),
  'musica-de-ninar': Object.freeze({ id: 'musica-de-ninar', name: 'Música de Ninar', duration: 'Até despertar/dano', pool: '30d10', condition: 'unconscious', effect: 'Reserva de 30d10 PV em ordem crescente.' }),
  'musica-da-distracao': Object.freeze({ id: 'musica-da-distracao', name: 'Música da Distração', duration: '1 minuto', effect: 'Desvantagem em Percepção além do músico.' }),
  'musica-da-danca-irresistivel': Object.freeze({ id: 'musica-da-danca-irresistivel', name: 'Música da Dança Irresistível', duration: '1 minuto', effect: 'Força movimento provocando ataques de oportunidade.' }),
  'musica-do-desrespeito': Object.freeze({ id: 'musica-do-desrespeito', name: 'Música do Desrespeito', duration: 'Instantâneo', condition: 'enraged', effect: '1 criatura: falha recebe Enfurecido.' })
});

export function resolveLullabyTargets(targets = [], pool = 0) {
  let remaining = Math.max(0, Math.trunc(Number(pool) || 0));
  const sorted = [...targets]
    .map(t => ({ actor: t, hp: Math.max(0, Math.trunc(Number(t?.system?.vitality?.value ?? 0))) }))
    .sort((a, b) => a.hp - b.hp);
  const affected = [];
  const unaffected = [];
  let stopped = false;
  for (const entry of sorted) {
    if (!stopped && entry.hp <= remaining) {
      remaining -= entry.hp;
      affected.push(entry);
    } else {
      stopped = true;
      unaffected.push(entry);
    }
  }
  return { affected, unaffected, remaining };
}

// ============================================================================
// CÔMODOS DO NAVIO × PROFISSÕES (Cap. 14)
// ============================================================================
export const SHIP_ROOM_PROFESSION_BONUSES = Object.freeze({
  biblioteca: Object.freeze({ label: 'Biblioteca', professions: ['arqueologo', 'cacador-de-recompensas', 'navegador'], attributes: ['wisdom'], bonus: 5, halvesMapTime: true }),
  enfermaria: Object.freeze({ label: 'Enfermaria', professions: ['medico'], attributes: ['wisdom'], bonus: 5, patientConSaveBonus: 5 }),
  laboratorio: Object.freeze({ label: 'Laboratório', professions: ['botanico', 'cientista', 'engenheiro', 'farmaceutico', 'inventor', 'medico'], attributes: ['wisdom'], bonus: 5 }),
  'sala-de-ferramentas': Object.freeze({ label: 'Sala de Ferramentas', professions: ['carpinteiro', 'engenheiro'], attributes: ['wisdom', 'dexterity'], bonus: 5 })
});

export function shipRoomProfessionBonus(shipOrSystem, professionId, attribute = 'wisdom') {
  const system = shipOrSystem?.type === 'ship' || ('system' in (shipOrSystem ?? {}) && 'name' in (shipOrSystem ?? {}))
    ? shipOrSystem.system
    : (shipOrSystem ?? {});
  const rooms = Array.isArray(system.structure?.roomList) ? system.structure.roomList : [];
  let bonus = 0;
  let halvesMapTime = false;
  const matchedRooms = [];
  for (const room of rooms) {
    if (room?.upkeepPaid === false) continue;
    const rule = SHIP_ROOM_PROFESSION_BONUSES[room?.identifier];
    if (!rule || !rule.professions.includes(professionId)) continue;
    if (rule.halvesMapTime) halvesMapTime = true;
    if (rule.attributes.includes(attribute)) {
      bonus = Math.max(bonus, rule.bonus);
      matchedRooms.push(rule.label);
    }
  }
  return { bonus, halvesMapTime, rooms: [...new Set(matchedRooms)] };
}
