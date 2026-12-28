/**
 * Pure Chapter 13 (Tripulação) & Chapter 14 (Cômodos e Motores) logic for OP-RPG Ships.
 * Deliberately free of Foundry document globals so it runs cleanly in both Foundry VTT and Node tests.
 */
import { shipRoomProfessionBonus } from './profession-automation.mjs';
export { shipRoomProfessionBonus };

export function findActorShip(actor, actors = globalThis.game?.actors) {
  if (!actor?.uuid || !actors) return null;
  const list = Array.isArray(actors) ? actors : [...actors];
  return list.find(s => s?.type === 'ship' && (
    ['captainUUID', 'helmsmanUUID', 'carpenterUUID', 'engineerUUID', 'navigatorUUID'].some(k => s.system?.naval?.[k] === actor.uuid) ||
    (Array.isArray(s.system?.crew?.roster) && s.system.crew.roster.some(m => m?.actorUuid === actor.uuid))
  )) ?? null;
}

export const SHIP_STRUCTURE_LIMITS = Object.freeze({
  small: Object.freeze({
    key: 'small',
    label: 'Pequeno',
    sizeIndex: 0,
    minMasts: 1,
    maxMasts: 1,
    weightDeceleration: 2,
    decks: 1,
    maxRooms: 4,
    baseMaxCrew: 20,
    maxCannons: 3,
    baseHP: 150,
    navMin: 1,
    navNec: 2,
    cleanMin: 1,
    cleanNec: 2,
    watchMin: 2,
    watchNec: 4
  }),
  medium: Object.freeze({
    key: 'medium',
    label: 'Médio',
    sizeIndex: 1,
    minMasts: 1,
    maxMasts: 2,
    weightDeceleration: 10,
    decks: 2,
    maxRooms: 10,
    baseMaxCrew: 50,
    maxCannons: 10,
    baseHP: 300,
    navMin: 2,
    navNec: 3,
    cleanMin: 2,
    cleanNec: 3,
    watchMin: 2,
    watchNec: 4
  }),
  large: Object.freeze({
    key: 'large',
    label: 'Grande',
    sizeIndex: 2,
    minMasts: 2,
    maxMasts: 2,
    weightDeceleration: 20,
    decks: 3,
    maxRooms: 26,
    baseMaxCrew: 130,
    maxCannons: 15,
    baseHP: 500,
    navMin: 3,
    navNec: 5,
    cleanMin: 4,
    cleanNec: 6,
    watchMin: 5,
    watchNec: 7
  }),
  huge: Object.freeze({
    key: 'huge',
    label: 'Enorme',
    sizeIndex: 3,
    minMasts: 2,
    maxMasts: 3,
    weightDeceleration: 30,
    decks: 4,
    maxRooms: 48,
    baseMaxCrew: 240,
    maxCannons: 25,
    baseHP: 750,
    navMin: 7,
    navNec: 10,
    cleanMin: 15,
    cleanNec: 20,
    watchMin: 5,
    watchNec: 7
  }),
  colossal: Object.freeze({
    key: 'colossal',
    label: 'Colossal',
    sizeIndex: 4,
    minMasts: 3,
    maxMasts: 3,
    weightDeceleration: 40,
    decks: 5,
    maxRooms: 90,
    baseMaxCrew: 450,
    maxCannons: 45,
    baseHP: 1000,
    navMin: 12,
    navNec: 15,
    cleanMin: 30,
    cleanNec: 50,
    watchMin: 7,
    watchNec: 10
  })
});

export const SUBMARINE_WEIGHT_DECELERATION = Object.freeze({
  surface: 22,
  submerged: 2
});

export const SUBMARINE_STATS = Object.freeze({
  small: Object.freeze({
    steel: Object.freeze({ cr: 19, br: 16, hp: 400 }),
    tempered: Object.freeze({ cr: 20, br: 20, hp: 400 })
  }),
  medium: Object.freeze({
    steel: Object.freeze({ cr: 19, br: 16, hp: 600 }),
    tempered: Object.freeze({ cr: 20, br: 20, hp: 600 })
  })
});

export const CREW_ROLE_GROUPS = Object.freeze([
  { id: 'command', label: 'Comando', icon: 'fa-solid fa-crown', summary: 'Máximo 1 função de comando por tripulante.' },
  { id: 'combat', label: 'Combate', icon: 'fa-solid fa-crosshairs', summary: 'Tripulantes com menos de 3 funções entram automaticamente como combatentes.' },
  { id: 'maintenance', label: 'Manutenção e Operação', icon: 'fa-solid fa-compass', summary: 'Funções essenciais de navegação, vigilância, limpeza, alimentação e canhões.' }
]);

export const CREW_ROLES = Object.freeze([
  { id: 'captain', group: 'command', name: 'Capitão', summary: 'Líder supremo da tripulação. Concede Peso do Mundo e Ordem do Capitão (p.298).' },
  { id: 'firstMate', group: 'command', name: 'Imediato', summary: 'Segundo em comando; pode usar Peso do Mundo quando o capitão estiver ausente/inconsciente.' },
  { id: 'commander', group: 'command', name: 'Comandante', summary: 'Lidera divisões específicas sem sobrepor o capitão ou imediato.' },
  { id: 'gunner', group: 'combat', name: 'Artilheiro', summary: 'Opera os canhões (mínimo 1 por canhão ativo para poder atacar).' },
  { id: 'combatant', group: 'combat', name: 'Combatente', summary: 'Batalhas diretas; preenchido automaticamente com quem tem < 3 funções.' },
  { id: 'masterAtArms', group: 'combat', name: 'Homem das Armas', summary: 'Atirador principal dos canhões: adiciona +3 nas jogadas de ataque dos canhões do navio.' },
  { id: 'navigation', group: 'maintenance', name: 'Navegação', summary: 'Velas, âncoras, cordas e leme. Exige tripulantes com no máximo 2 funções (salvo Tempo Livre).' },
  { id: 'cook', group: 'maintenance', name: 'Cozinheiro', summary: 'Alimenta até 50 tripulantes (requer o cômodo Cozinha ativo).' },
  { id: 'assistantCook', group: 'maintenance', name: 'Cozinheiro Ajudante', summary: 'Alimenta +25 tripulantes adicionais (requer o cômodo Cozinha ativo).' },
  { id: 'deckhand', group: 'maintenance', name: 'Criado-de-Bordo', summary: 'Organização e limpeza do navio (setor Limpeza).' },
  { id: 'mechanic', group: 'maintenance', name: 'Mecânico', summary: 'Mantém mecanismos, engrenagens e o motor do navio.' },
  { id: 'boatswain', group: 'maintenance', name: 'Mestre do Navio', summary: 'Gerencia e fiscaliza tarefas específicas (limpeza, cozinha, velas, cordas).' },
  { id: 'monitor', group: 'maintenance', name: 'Monitor', summary: 'Coordena a vigilância 24h a bordo (conta para o setor Vigilância).' },
  { id: 'powderMonkey', group: 'maintenance', name: 'Rapaz da Pólvora', summary: 'Abastece os canhões com pólvora/munição (necessário 1 distinto do Artilheiro por canhão).' },
  { id: 'lookout', group: 'maintenance', name: 'Sentinela', summary: 'Vigília nas casas de vigilância dos mastros (conta para o setor Vigilância).' }
]);

export const SHIP_ROLE_FEATURES = Object.freeze([
  {
    id: 'feature-peso-do-mundo-capitao',
    name: 'Peso do Mundo (Capitão)',
    type: 'feature',
    img: 'systems/oprpg-native/ui/naval/peso-do-mundo.webp',
    system: {
      identifier: 'peso-do-mundo-capitao',
      origin: 'official',
      contentVersion: '2.1',
      source: 'OP RPG — Jogador 2.1, p.298',
      rulesReviewed: true,
      tags: ['ship-role', 'ship-role:captain'],
      description: '<section class="op-rule-summary" aria-label="Características principais"><dl class="op-rule-facts"><div><dt>Função do Navio</dt><dd>Capitão</dd></div><div><dt>Usos</dt><dd>3 por descanso longo</dd></div><div><dt>Ativação</dt><dd>Ao falhar em jogada de ataque, Teste de Atributo ou Salvaguarda</dd></div></dl><div class="op-rule-body"><p>O capitão pode repetir qualquer jogada de ataque (comum ou Técnicas), Teste de Atributo ou Salvaguarda em que tenha falhado, devendo utilizar o segundo resultado, desde que haja ao menos um membro da tripulação próximo ou que a ação esteja diretamente relacionada ao bem-estar do grupo.</p><p>Essa característica pode ser usada até <strong>3 vezes</strong>, e você recupera todos os seus usos ao término de um <strong>descanso longo</strong>.</p></div></section>',
      activity: {
        activation: 'other',
        range: 'Grupo próximo / tripulação',
        targetLabel: 'Própria jogada com falha',
        duration: 'Instantâneo'
      },
      resolution: {
        kind: 'utility',
        countsAsTechnique: false
      },
      uses: {
        value: 3,
        max: 3,
        recovery: 'long'
      }
    }
  },
  {
    id: 'feature-peso-do-mundo-imediato',
    name: 'Peso do Mundo (Imediato)',
    type: 'feature',
    img: 'systems/oprpg-native/ui/naval/peso-do-mundo.webp',
    system: {
      identifier: 'peso-do-mundo-imediato',
      origin: 'official',
      contentVersion: '2.1',
      source: 'OP RPG — Jogador 2.1, p.298',
      rulesReviewed: true,
      tags: ['ship-role', 'ship-role:firstMate'],
      description: '<section class="op-rule-summary" aria-label="Características principais"><dl class="op-rule-facts"><div><dt>Função do Navio</dt><dd>Imediato</dd></div><div><dt>Usos</dt><dd>1 por descanso longo</dd></div><div><dt>Requisito</dt><dd>Capitão inconsciente ou ausente</dd></div></dl><div class="op-rule-body"><p>Se o capitão estiver inconsciente ou ausente, o imediato pode utilizar a habilidade <strong>Peso do Mundo</strong> para repetir qualquer jogada de ataque (comum ou Técnicas), Teste de Atributo ou Salvaguarda em que tenha falhado, devendo utilizar o segundo resultado, desde que haja ao menos um membro da tripulação próximo ou que a ação esteja diretamente relacionada ao bem-estar do grupo.</p><p>Essa característica não pode ser usada novamente até que o imediato complete um <strong>descanso longo</strong>.</p></div></section>',
      activity: {
        activation: 'other',
        range: 'Grupo próximo / tripulação',
        targetLabel: 'Própria jogada com falha (capitão ausente/inconsciente)',
        duration: 'Instantâneo',
        requirements: 'Capitão inconsciente ou ausente'
      },
      resolution: {
        kind: 'utility',
        countsAsTechnique: false
      },
      uses: {
        value: 1,
        max: 1,
        recovery: 'long'
      }
    }
  },
  {
    id: 'feature-ordem-do-capitao',
    name: 'Ordem do Capitão',
    type: 'feature',
    img: 'systems/oprpg-native/ui/naval/ordem-do-capitao.webp',
    system: {
      identifier: 'ordem-do-capitao',
      origin: 'official',
      contentVersion: '2.1',
      source: 'OP RPG — Jogador 2.1, p.298',
      rulesReviewed: true,
      tags: ['ship-role', 'ship-role:captain'],
      description: '<section class="op-rule-summary" aria-label="Características principais"><dl class="op-rule-facts"><div><dt>Função do Navio</dt><dd>Capitão</dd></div><div><dt>Ativação</dt><dd>Sem necessidade de ação</dd></div><div><dt>Duração</dt><dd>1 minuto</dd></div><div><dt>Recarga</dt><dd>1d8 descansos longos</dd></div></dl><div class="op-rule-body"><p>O capitão pode ordenar que um ou mais tripulantes que consigam ouvi-lo cumpram uma instrução específica, sem precisar usar qualquer ação.</p><p>Durante <strong>1 minuto</strong>, todas as criaturas afetadas recebem <strong>vantagem</strong> em jogadas de ataque (comum), Testes de Atributo e Salvaguardas diretamente relacionados ao cumprimento dessa ordem.</p><p>Essa característica pode ser usada novamente após <strong>1d8 descansos longos</strong>.</p></div></section>',
      activity: {
        activation: 'other',
        range: 'Tripulantes que consigam ouvir',
        targetLabel: 'Um ou mais tripulantes',
        duration: '1 minuto'
      },
      resolution: {
        kind: 'utility',
        countsAsTechnique: false
      },
      uses: {
        value: 1,
        max: 1,
        recovery: 'interval',
        intervalFormula: '1d8',
        intervalUnit: 'days'
      }
    }
  }
]);

const ROLE_BY_ID = new Map(CREW_ROLES.map(role => [role.id, role]));
const COMMAND_ROLE_IDS = new Set(['captain', 'firstMate', 'commander']);

export const OFFICIAL_SHIP_ROOMS = Object.freeze([
  {
    identifier: 'aposento-do-capitao',
    name: 'Aposento do Capitão',
    category: 'Comando',
    slots: 1,
    countsTowardLimit: true,
    cost: 150000,
    buildDays: 1,
    weeklyUpkeep: 10000,
    description: 'Cômodo exclusivo do capitão utilizado tanto para descanso quanto para discussões dos assuntos mais importantes para a tripulação.',
    benefit: 'Testes de Atributo e Salvaguardas de Presença do capitão têm vantagem neste cômodo. Ao concluir um descanso longo aqui, o capitão recebe 1 sucesso automático até o próximo descanso longo.'
  },
  {
    identifier: 'biblioteca',
    name: 'Biblioteca',
    category: 'Pesquisa e Estudo',
    slots: 1,
    countsTowardLimit: true,
    cost: 200000,
    buildDays: 3,
    weeklyUpkeep: 25000,
    description: 'Cômodo do navio destinado a organizar livros, cartas, jornais e mapas.',
    benefit: 'Cartas e mapas levam metade do tempo para serem confeccionados. Arqueólogos, caçadores de recompensas e navegadores recebem +5 em Testes de Atributo de Sabedoria realizados aqui após pesquisa.'
  },
  {
    identifier: 'cela',
    name: 'Cela',
    category: 'Segurança',
    slots: 1,
    countsTowardLimit: true,
    cost: 220000,
    buildDays: 1,
    weeklyUpkeep: 5000,
    description: 'Cômodo de detenção com alto grau de segurança, comportando até 5 criaturas Médias ou 2 Grandes.',
    benefit: 'Em tentativa de fuga, o prisioneiro precisa superar um Teste de Destreza (Furtividade) CD 25 para não alertar todo o navio.'
  },
  {
    identifier: 'cozinha',
    name: 'Cozinha',
    category: 'Alimentação',
    slots: 1,
    countsTowardLimit: true,
    cost: 300000,
    buildDays: 3,
    weeklyUpkeep: 25000,
    description: 'Cômodo obrigatório para o preparo dos alimentos, podendo também servir como refeitório.',
    benefit: 'Habilita o preparo de refeições a bordo e aumenta em +5 a capacidade máxima de tripulantes do navio.'
  },
  {
    identifier: 'despensa',
    name: 'Despensa',
    category: 'Alimentação',
    slots: 1,
    countsTowardLimit: true,
    cost: 150000,
    buildDays: 1,
    weeklyUpkeep: 10000,
    description: 'Cômodo limpo e protegido da umidade para armazenamento e conservação de mantimentos.',
    benefit: 'Alimentos armazenados duram o dobro do tempo antes de estragar. O cozinheiro e seus ajudantes podem alimentar até +20 tripulantes além da capacidade máxima.'
  },
  {
    identifier: 'dormitorio',
    name: 'Dormitório',
    category: 'Acomodações',
    slots: 1,
    countsTowardLimit: true,
    cost: 100000,
    buildDays: 2,
    weeklyUpkeep: 10000,
    description: 'Cômodo silencioso com camas confortáveis para até 5 tripulantes (acima de 5 ninguém se beneficia do descanso longo).',
    benefit: 'Qualquer criatura que repousar aqui reduz em 1 hora o tempo necessário para concluir um descanso longo.'
  },
  {
    identifier: 'enfermaria',
    name: 'Enfermaria',
    category: 'Saúde',
    slots: 1,
    countsTowardLimit: true,
    cost: 350000,
    buildDays: 3,
    weeklyUpkeep: 40000,
    description: 'Cômodo higienizado e equipado para procedimentos médicos a bordo.',
    benefit: 'Testes de Sabedoria de um médico para tratar feridas e Salvaguardas de Constituição de pacientes dentro da enfermaria recebem +5.'
  },
  {
    identifier: 'gerador-de-energia',
    name: 'Gerador de Energia',
    category: 'Propulsão e Tecnologia',
    slots: 2,
    countsTowardLimit: true,
    cost: 700000000,
    buildDays: 15,
    weeklyUpkeep: 200000,
    description: 'Sala de máquinas complexa construída por engenheiros (mínimo 2 cômodos; limite de 1 por embarcação).',
    benefit: 'Comporta e recarrega 3 baterias grandes após 1 dia de viagem.'
  },
  {
    identifier: 'laboratorio',
    name: 'Laboratório',
    category: 'Pesquisa e Estudo',
    slots: 1,
    countsTowardLimit: true,
    cost: 400000,
    buildDays: 4,
    weeklyUpkeep: 35000,
    description: 'Cômodo de pesquisa e armazenagem voltado para experimentos e análises científicas.',
    benefit: 'Testes de Sabedoria realizados aqui por botânicos, cientistas, engenheiros, farmacêuticos, inventores e médicos recebem +5.'
  },
  {
    identifier: 'quarto-de-vigilancia',
    name: 'Quarto de Vigilância',
    category: 'Vigilância',
    slots: 1,
    countsTowardLimit: false,
    cost: 250000,
    buildDays: 9,
    weeklyUpkeep: 5000,
    description: 'Posto elevado junto ao topo de um mastro múltiplo; não consome o limite máximo de cômodos do navio.',
    benefit: 'Reduz para 2 o efetivo necessário de Vigilância, independentemente do tamanho da embarcação (exige mastro múltiplo).'
  },
  {
    identifier: 'refeitorio',
    name: 'Refeitório',
    category: 'Alimentação',
    slots: 1,
    countsTowardLimit: true,
    cost: 200000,
    buildDays: 2,
    weeklyUpkeep: 10000,
    description: 'Espaço dedicado à distribuição e consumo organizado das refeições.',
    benefit: 'O cozinheiro e seus ajudantes podem alimentar até +20 tripulantes além da capacidade máxima do navio.'
  },
  {
    identifier: 'sala-das-maquinas',
    name: 'Sala das Máquinas',
    category: 'Propulsão e Tecnologia',
    slots: 3,
    countsTowardLimit: true,
    cost: 500000,
    buildDays: 6,
    weeklyUpkeep: 20000,
    description: 'Cômodo estrutural construído por engenheiros (mínimo 3 cômodos; 6 cômodos permitem velocidade de 16 nós com combustão em navios Colossais).',
    benefit: 'Obrigatório para instalação e operação de motores a vapor, combustão e demais motores embarcados.'
  },
  {
    identifier: 'sala-de-ferramentas',
    name: 'Sala de Ferramentas',
    category: 'Oficina',
    slots: 1,
    countsTowardLimit: true,
    cost: 200000,
    buildDays: 2,
    weeklyUpkeep: 15000,
    description: 'Oficina para armazenamento e uso de ferramentas de carpintaria, mecânica e invenção.',
    benefit: 'Testes de Atributo de Sabedoria e Destreza feitos por carpinteiros e engenheiros dentro deste espaço recebem +5.'
  },
  {
    identifier: 'sala-de-treinamento',
    name: 'Sala de Treinamento',
    category: 'Treinamento',
    slots: 3,
    countsTowardLimit: true,
    cost: 450000,
    buildDays: 3,
    weeklyUpkeep: 30000,
    description: 'Cômodo amplo e resistente para exercícios (mínimo 3 cômodos; comporta 1 tripulante em treino por vez).',
    benefit: 'Tripulantes aumentam seu Nível de Desafio em +1 e cada 1 dia de treino aqui equivale a 2 dias de treinamento (Capítulo 5).'
  },
  {
    identifier: 'sala-do-tesouro',
    name: 'Sala do Tesouro',
    category: 'Segurança',
    slots: 1,
    countsTowardLimit: true,
    cost: 600000,
    buildDays: 4,
    weeklyUpkeep: 10000,
    description: 'Cofre reforçado do navio para tesouros e objetos de alto valor.',
    benefit: 'Só pode ser aberta com duas chaves distintas (geralmente capitão e imediato); qualquer outro meio aciona mecanismo de proteção.'
  }
]);

const ROOM_BY_ID = new Map(OFFICIAL_SHIP_ROOMS.map(room => [room.identifier, room]));

function makeEntryId(prefix = 'entry') {
  if (typeof globalThis.foundry?.utils?.randomID === 'function') return globalThis.foundry.utils.randomID();
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function hasActorProfession(actor, identifier) {
  return Boolean([...(actor?.items ?? [])].some(item =>
    item?.type === 'profession' &&
    item?.system?.identifier === identifier &&
    !item?.effects?.some(e => e?.flags?.['oprpg-native']?.classAutomation && (e.disabled || e.isSuppressed))
  ));
}

export function getActorProfessionLabel(actor) {
  const prof = [...(actor?.items ?? [])].find(item => item?.type === 'profession');
  return prof?.name ?? '';
}

function getShipSystem(shipOrSystem) {
  return shipOrSystem?.type === 'ship' || ('system' in (shipOrSystem ?? {}) && 'name' in (shipOrSystem ?? {}))
    ? shipOrSystem.system
    : shipOrSystem;
}

export function normalizeRosterEntry(raw = {}, actor = null) {
  const roles = [...new Set(Array.isArray(raw.roles) ? raw.roles.filter(r => ROLE_BY_ID.has(r)) : [])];
  const kind = raw.kind === 'actor' || raw.actorUuid ? 'actor' : 'generic';
  const count = kind === 'actor' ? 1 : Math.max(1, Math.trunc(Number(raw.count ?? 1)) || 1);
  const actorHasFreeTime = actor ? hasActorProfession(actor, 'sem-profissao') : false;
  const hasFreeTime = Boolean(raw.hasFreeTime || actorHasFreeTime);
  return {
    id: String(raw.id || makeEntryId('crew')),
    actorUuid: kind === 'actor' ? String(raw.actorUuid || '') : '',
    name: String(raw.name || actor?.name || 'Tripulante'),
    kind,
    count,
    roles,
    hasFreeTime,
    professionLabel: String(raw.professionLabel || getActorProfessionLabel(actor) || ''),
    dedicatedToEngine: Boolean(raw.dedicatedToEngine),
    notes: String(raw.notes || '')
  };
}

export function validateCrewMemberRoles(entry, actor = null) {
  const normalized = normalizeRosterEntry(entry, actor);
  const maxRoles = normalized.hasFreeTime ? 5 : 3;
  const roles = normalized.roles;
  const commandRoles = roles.filter(r => COMMAND_ROLE_IDS.has(r));
  const warnings = [];

  if (commandRoles.length > 1) {
    warnings.push('Máximo de 1 função de Comando por tripulante.');
  }
  if (roles.length > maxRoles) {
    warnings.push(`Excede o limite de ${maxRoles} funções (${normalized.hasFreeTime ? 'Tempo Livre' : 'padrão'}).`);
  }
  if (roles.includes('navigation') && !normalized.hasFreeTime && roles.length > 2) {
    warnings.push('Navegação exige no máximo 2 funções simultâneas (salvo Tempo Livre).');
  }
  if (roles.includes('gunner') && roles.includes('powderMonkey')) {
    warnings.push('Artilheiro e Rapaz da Pólvora não podem ser a mesma pessoa no mesmo canhão.');
  }

  return {
    roleCount: roles.length,
    maxRoles,
    commandCount: commandRoles.length,
    blocksTraining: !normalized.hasFreeTime && roles.length >= 2,
    blocksProfession: !normalized.hasFreeTime && roles.length >= 3,
    eligibleNavigation: !roles.includes('navigation') || normalized.hasFreeTime || roles.length <= 2,
    autoCombatant: !roles.includes('combatant') && roles.length < maxRoles,
    valid: warnings.length === 0,
    warnings
  };
}

export function normalizeShipRoom(raw = {}) {
  const template = raw.identifier ? ROOM_BY_ID.get(raw.identifier) : null;
  const official = raw.official !== undefined ? Boolean(raw.official) : Boolean(template);
  const identifier = String(raw.identifier || (official && template?.identifier) || 'custom-room');
  const slotsPerUnit = Math.max(1, Math.trunc(Number(raw.slots ?? template?.slots ?? 1)) || 1);
  const quantity = Math.max(1, Math.trunc(Number(raw.quantity ?? 1)) || 1);
  const countsTowardLimit = raw.countsTowardLimit !== undefined
    ? Boolean(raw.countsTowardLimit)
    : (template ? template.countsTowardLimit : true);

  return {
    id: String(raw.id || makeEntryId('room')),
    identifier,
    name: String(raw.name || template?.name || 'Cômodo Personalizado'),
    official,
    category: String(raw.category || template?.category || 'Personalizado'),
    slots: slotsPerUnit,
    countsTowardLimit,
    cost: Math.max(0, Number(raw.cost ?? template?.cost ?? 0) || 0),
    buildDays: Math.max(0, Number(raw.buildDays ?? template?.buildDays ?? 1) || 0),
    weeklyUpkeep: Math.max(0, Number(raw.weeklyUpkeep ?? template?.weeklyUpkeep ?? 0) || 0),
    upkeepPaid: raw.upkeepPaid === undefined ? true : Boolean(raw.upkeepPaid),
    quantity,
    description: String(raw.description ?? template?.description ?? ''),
    benefit: String(raw.benefit ?? template?.benefit ?? ''),
    notes: String(raw.notes ?? '')
  };
}

export function evaluateShipRooms(shipOrSystem) {
  const system = getShipSystem(shipOrSystem) ?? {};
  const sizeKey = SHIP_STRUCTURE_LIMITS[system.naval?.size] ? system.naval.size : 'small';
  const limits = SHIP_STRUCTURE_LIMITS[sizeKey];
  const rawList = Array.isArray(system.structure?.roomList) ? system.structure.roomList : [];
  const rooms = rawList.map(item => {
    const room = normalizeShipRoom(item);
    const totalSlots = room.countsTowardLimit ? room.slots * room.quantity : 0;
    const totalUpkeep = room.weeklyUpkeep * room.quantity;
    return {
      ...room,
      occupiedSlots: totalSlots,
      totalWeeklyUpkeep: totalUpkeep,
      active: room.upkeepPaid !== false,
      statusLabel: room.upkeepPaid !== false ? 'Ativo' : 'Suspenso (sem despesas)'
    };
  });

  const usedSlots = rooms.reduce((sum, r) => sum + r.occupiedSlots, 0);
  const maxSlots = Math.max(0, Number(system.structure?.rooms ?? 0) || limits.maxRooms);
  const totalWeeklyUpkeep = rooms.reduce((sum, r) => sum + r.totalWeeklyUpkeep, 0);
  const activeRooms = rooms.filter(r => r.active);
  const suspendedRooms = rooms.filter(r => !r.active);
  const hasActiveRoom = id => activeRooms.some(r => r.identifier === id);
  const activeRoomSlots = id => activeRooms
    .filter(r => r.identifier === id)
    .reduce((sum, r) => sum + r.slots * r.quantity, 0);

  const warnings = [];
  if (usedSlots > maxSlots) {
    warnings.push(`Espaço de cômodos excedido (${usedSlots}/${maxSlots} ocupados para navio ${limits.label}).`);
  }
  if (suspendedRooms.length > 0) {
    warnings.push(`${suspendedRooms.length} cômodo(s) com despesas semanais não pagas: benefícios suspensos (p.312).`);
  }
  const generators = rooms.filter(r => r.identifier === 'gerador-de-energia').reduce((sum, r) => sum + r.quantity, 0);
  if (generators > 1) {
    warnings.push('Um navio suporta apenas 1 Gerador de Energia abastecido pelo movimento do mar (p.312).');
  }

  const hasGeradorEnergia = hasActiveRoom('gerador-de-energia');
  const hasMotherFlame = hasActiveRoom('centelha-de-mother-flame');
  const dailyBatteryRecharge = hasMotherFlame ? 10 : hasGeradorEnergia ? 3 : 0;
  const hasBiblioteca = hasActiveRoom('biblioteca');
  const hasEnfermaria = hasActiveRoom('enfermaria');
  const hasLaboratorio = hasActiveRoom('laboratorio');
  const hasSalaFerramentas = hasActiveRoom('sala-de-ferramentas');
  const activeProfessionRooms = [
    ...(hasBiblioteca ? ['Biblioteca (+5 SAB · ½ tempo mapas)'] : []),
    ...(hasEnfermaria ? ['Enfermaria (+5 Médico / CON pacientes)'] : []),
    ...(hasLaboratorio ? ['Laboratório (+5 SAB ciência/ofício)'] : []),
    ...(hasSalaFerramentas ? ['Sala de Ferramentas (+5 SAB/DES)'] : [])
  ];

  return {
    sizeKey,
    limits,
    rooms,
    totalCount: rooms.reduce((sum, r) => sum + r.quantity, 0),
    usedSlots,
    maxSlots,
    remainingSlots: maxSlots - usedSlots,
    overLimit: usedSlots > maxSlots,
    totalWeeklyUpkeep,
    activeRooms,
    suspendedRooms,
    hasCozinha: hasActiveRoom('cozinha'),
    hasDespensa: hasActiveRoom('despensa'),
    hasRefeitorio: hasActiveRoom('refeitorio'),
    hasQuartoVigilancia: hasActiveRoom('quarto-de-vigilancia'),
    hasSalaDasMaquinas: activeRoomSlots('sala-das-maquinas') >= 3,
    salaDasMaquinasSlots: activeRoomSlots('sala-das-maquinas'),
    hasGeradorEnergia,
    hasMotherFlame,
    dailyBatteryRecharge,
    hasBiblioteca,
    hasEnfermaria,
    hasLaboratorio,
    hasSalaFerramentas,
    activeProfessionRooms,
    warnings
  };
}

function makeSectorResult(id, label, current, min, nec, { extra = '', exceptions = [], penaltyMin = '', penaltySkeleton = '', disabled = false } = {}) {
  let status = 'fulfilled';
  let statusLabel = 'Cumprido';
  let activePenalty = '';
  if (disabled) {
    status = 'inactive';
    statusLabel = 'Inativo';
  } else if (current < min) {
    status = 'below_min';
    statusLabel = 'Abaixo do Mínimo';
    activePenalty = penaltyMin;
  } else if (current < nec) {
    status = 'skeleton';
    statusLabel = 'Skeleton Crew';
    activePenalty = penaltySkeleton;
  }
  return {
    id,
    label,
    current,
    min,
    nec,
    extra,
    status,
    statusLabel,
    activePenalty,
    exceptions
  };
}

export function evaluateShipCrew(shipOrSystem, { resolveActor = null } = {}) {
  const system = getShipSystem(shipOrSystem) ?? {};
  const roomsSummary = evaluateShipRooms(system);
  const limits = roomsSummary.limits;
  const resolve = typeof resolveActor === 'function' ? resolveActor : () => null;

  const rawRoster = Array.isArray(system.crew?.roster) ? system.crew.roster : [];
  const members = rawRoster.map(raw => {
    const actor = raw.actorUuid ? resolve(raw.actorUuid) : null;
    const normalized = normalizeRosterEntry(raw, actor);
    const validation = validateCrewMemberRoles(normalized, actor);
    return {
      ...normalized,
      actor,
      validation,
      roleLabels: normalized.roles.map(r => ROLE_BY_ID.get(r)?.name ?? r)
    };
  });

  const rosterHeadcount = members.reduce((sum, m) => sum + m.count, 0);
  const legacyCurrent = Math.max(0, Number(system.crew?.current ?? 0) || 0);
  const totalAboard = members.length > 0 ? rosterHeadcount : legacyCurrent;
  const maxCrewCapacity = limits.baseMaxCrew + (roomsSummary.hasCozinha ? 5 : 0);

  const rolesMatrix = CREW_ROLES.map(role => ({ ...role, headcount: 0, members: [] }));
  const rolesById = new Map(rolesMatrix.map(role => [role.id, role]));
  for (const member of members) {
    for (const roleId of member.roles) {
      const role = rolesById.get(roleId);
      role.headcount += member.count;
      role.members.push(member);
    }
  }
  const countRole = roleId => rolesById.get(roleId).headcount;
  const countAnyRole = roleIds => members.reduce((sum, m) => sum + (roleIds.some(r => m.roles.includes(r)) ? m.count : 0), 0);
  const countEligibleNavigation = () => members.reduce((sum, m) => sum + (m.roles.includes('navigation') && m.validation.eligibleNavigation ? m.count : 0), 0);

  // Linked specialist resolution (either via roster or legacy fields)
  const helmsmanActor = resolve(system.naval?.helmsmanUUID)
    ?? members.find(m => m.roles.includes('navigation') && hasActorProfession(m.actor, 'timoneiro'))?.actor
    ?? null;
  const navigatorActor = resolve(system.naval?.navigatorUUID)
    ?? members.find(m => hasActorProfession(m.actor, 'navegador'))?.actor
    ?? null;
  const captainActor = resolve(system.naval?.captainUUID)
    ?? members.find(m => m.roles.includes('captain') && m.actor)?.actor
    ?? null;
  const carpenterActor = resolve(system.naval?.carpenterUUID)
    ?? members.find(m => hasActorProfession(m.actor, 'carpinteiro'))?.actor
    ?? null;
  const engineerActor = resolve(system.naval?.engineerUUID)
    ?? members.find(m => hasActorProfession(m.actor, 'engenheiro'))?.actor
    ?? null;
  const cookActor = members.find(m => hasActorProfession(m.actor, 'cozinheiro'))?.actor
    ?? members.find(m => m.roles.includes('cook') && m.actor)?.actor
    ?? null;
  const botanistActor = members.find(m => hasActorProfession(m.actor, 'botanico'))?.actor ?? null;
  const doctorActor = members.find(m => hasActorProfession(m.actor, 'medico'))?.actor ?? null;
  const scientistActor = members.find(m => hasActorProfession(m.actor, 'cientista'))?.actor ?? null;

  const hasHelmsmanTimoneiro = hasActorProfession(helmsmanActor, 'timoneiro') || Boolean(system.naval?.helmsmanActive);
  const hasFreeTimeException = members.some(m => m.hasFreeTime);
  const masterAtArmsCount = countRole('masterAtArms');
  const hasMasterAtArms = masterAtArmsCount > 0;
  const hasKlabautermann = Boolean(system.naval?.klabautermann);
  const hasNavigator = hasActorProfession(navigatorActor, 'navegador') || members.some(m => hasActorProfession(m.actor, 'navegador'));

  // 1. Navegação (Eficiência da Tripulação reduces both min and nec by 10, minimum 1)
  const navMin = hasHelmsmanTimoneiro ? Math.max(1, limits.navMin - 10) : limits.navMin;
  const navNec = hasHelmsmanTimoneiro ? Math.max(1, limits.navNec - 10) : limits.navNec;
  const navCount = members.length > 0 ? countEligibleNavigation() : legacyCurrent;
  const navExceptions = hasHelmsmanTimoneiro ? ['Eficiência da Tripulação (Timoneiro: −10, mín. 1)'] : [];
  const navigation = makeSectorResult(
    'navigation',
    'Navegação',
    navCount,
    navMin,
    navNec,
    {
      exceptions: navExceptions,
      penaltyMin: 'Sem o mínimo em Navegação: o navio não consegue navegar (p.300).',
      penaltySkeleton: 'Skeleton Crew em Navegação: testes com desvantagem e sem manobras navais (p.300).'
    }
  );

  // 2. Limpeza (Criado-de-Bordo)
  const cleanCount = countRole('deckhand');
  const cleaning = makeSectorResult(
    'cleaning',
    'Limpeza',
    cleanCount,
    limits.cleanMin,
    limits.cleanNec,
    {
      penaltyMin: 'Sem o mínimo em Limpeza: Salvaguarda de CON CD 18 a cada 4 dias (Doente) + terreno difícil (+1,5 m/1,5 m).',
      penaltySkeleton: 'Skeleton Crew em Limpeza: movimentar-se a bordo custa +1,5 m por 1,5 m percorrido.'
    }
  );

  // 3. Vigilância (Sentinela / Monitor + Quarto de Vigilância exception)
  const watchCount = countAnyRole(['lookout', 'monitor']);
  const watchMin = roomsSummary.hasQuartoVigilancia ? Math.min(limits.watchMin, 2) : limits.watchMin;
  const watchNec = roomsSummary.hasQuartoVigilancia ? 2 : limits.watchNec;
  const watchExceptions = roomsSummary.hasQuartoVigilancia ? ['Quarto de Vigilância ativo (reduz efetivo necessário para 2)'] : [];
  const watch = makeSectorResult(
    'watch',
    'Vigilância',
    watchCount,
    watchMin,
    watchNec,
    {
      exceptions: watchExceptions,
      penaltyMin: 'Sem o mínimo em Vigilância: risco de roubo total em infiltrações e ataques-surpresa frequentes.',
      penaltySkeleton: 'Skeleton Crew em Vigilância: ataques-surpresa ao falhar em Vontade (Percepção) CD 18 a cada 2 noites.'
    }
  );

  // 4. Artilharia (1 Artilheiro/canhão mín.; 1 Artilheiro + 1 Rapaz da Pólvora distintos por canhão nec.)
  const cannons = Array.isArray(system.naval?.cannons) ? system.naval.cannons : [];
  const activeCannons = cannons.filter(c => !c?.destroyed).length;
  let gOnly = 0;
  let pOnly = 0;
  let bothGP = 0;
  for (const m of members) {
    const hasG = m.roles.includes('gunner');
    const hasP = m.roles.includes('powderMonkey');
    if (hasG && hasP) bothGP += m.count;
    else if (hasG) gOnly += m.count;
    else if (hasP) pOnly += m.count;
  }
  const gunnersTotal = gOnly + bothGP;
  const powderTotal = pOnly + bothGP;
  const distinctArtilleryPairs = Math.min(gunnersTotal, powderTotal, Math.floor((gOnly + pOnly + bothGP) / 2));
  const artilleryExceptions = hasMasterAtArms ? [`Homem das Armas (${masterAtArmsCount}): +3 nos ataques de canhão`] : [];

  let artillery;
  if (activeCannons === 0) {
    artillery = makeSectorResult('artillery', 'Artilharia', gunnersTotal, 0, 0, {
      disabled: true,
      extra: 'Nenhum canhão ativo instalado.',
      exceptions: artilleryExceptions
    });
  } else if (gunnersTotal < activeCannons) {
    artillery = makeSectorResult('artillery', 'Artilharia', gunnersTotal, activeCannons, activeCannons, {
      extra: `${gunnersTotal} Artilheiro(s) · ${distinctArtilleryPairs} dupla(s) distintas para ${activeCannons} canhão(ões).`,
      exceptions: artilleryExceptions,
      penaltyMin: 'Sem o mínimo em Artilharia (1 Artilheiro por canhão ativo): canhões excedentes não podem atacar.'
    });
  } else if (distinctArtilleryPairs < activeCannons) {
    artillery = {
      id: 'artillery',
      label: 'Artilharia',
      current: distinctArtilleryPairs,
      min: activeCannons,
      nec: activeCannons,
      extra: `${gunnersTotal} Artilheiro(s), ${distinctArtilleryPairs}/${activeCannons} dupla(s) Artilheiro + Rapaz da Pólvora distintas.`,
      status: 'skeleton',
      statusLabel: 'Skeleton Crew',
      activePenalty: 'Sem Rapaz da Pólvora distinto para cada canhão: os canhões não podem atacar por 2 turnos seguidos (p.300).',
      exceptions: artilleryExceptions
    };
  } else {
    artillery = makeSectorResult('artillery', 'Artilharia', distinctArtilleryPairs, activeCannons, activeCannons, {
      extra: `${gunnersTotal} Artilheiro(s) e ${powderTotal} Rapaz(es) da Pólvora para ${activeCannons} canhão(ões).`,
      exceptions: artilleryExceptions
    });
  }

  // 5. Alimentação (Cozinha obrigatória + 50/Cozinheiro + 25/Ajudante + Despensa 20 + Refeitório 20)
  const cooks = countRole('cook');
  const assistantCooks = countRole('assistantCook');
  const despensaBonus = roomsSummary.hasDespensa ? 20 : 0;
  const refeitorioBonus = roomsSummary.hasRefeitorio ? 20 : 0;
  const feedingCapacity = roomsSummary.hasCozinha
    ? cooks * 50 + assistantCooks * 25 + despensaBonus + refeitorioBonus
    : 0;
  const feedingExceptions = [];
  if (roomsSummary.hasCozinha) feedingExceptions.push('Cozinha ativa (+5 capacidade máx.)');
  if (roomsSummary.hasDespensa) feedingExceptions.push('Despensa (+20 alimentados, dobra conservação)');
  if (roomsSummary.hasRefeitorio) feedingExceptions.push('Refeitório (+20 alimentados)');

  let feeding;
  if (totalAboard === 0) {
    feeding = makeSectorResult('feeding', 'Alimentação', feedingCapacity, 0, 0, {
      extra: roomsSummary.hasCozinha ? `Capacidade para ${feedingCapacity} tripulante(s).` : 'Sem Cozinha ativa.',
      exceptions: feedingExceptions
    });
  } else if (!roomsSummary.hasCozinha) {
    feeding = {
      id: 'feeding',
      label: 'Alimentação',
      current: 0,
      min: totalAboard,
      nec: totalAboard,
      extra: `Capacidade 0/${totalAboard}: falta o cômodo Cozinha ativo.`,
      status: 'below_min',
      statusLabel: 'Abaixo do Mínimo',
      activePenalty: 'Sem o cômodo Cozinha ativo: o preparo de alimentos é impossível e a tripulação sofrerá fome (Cap. 11/13).',
      exceptions: feedingExceptions
    };
  } else {
    feeding = makeSectorResult('feeding', 'Alimentação', feedingCapacity, totalAboard, totalAboard, {
      extra: `${cooks} Cozinheiro(s), ${assistantCooks} Ajudante(s) · alimenta ${feedingCapacity}/${totalAboard}.`,
      exceptions: feedingExceptions,
      penaltyMin: `Alimentação insuficiente (${feedingCapacity}/${totalAboard}): o excedente sofre consequências de fome (Cap. 11).`
    });
  }

  // 6. Motor (conditional on naval.engine !== 'none')
  const engineKey = system.naval?.engine || 'none';
  let engineSector = null;
  if (engineKey !== 'none') {
    const dedicatedCount = members.reduce((sum, m) => sum + (m.dedicatedToEngine || m.roles.includes('mechanic') ? m.count : 0), 0);
    const largeOrBigger = limits.sizeIndex >= 2;
    const needsSala = ['steam', 'combustion'].includes(engineKey);
    const requiredCrew = engineKey === 'manual' ? 10 : engineKey === 'steam' ? 3 : 0;
    const minReq = requiredCrew;
    const engineIssues = [];
    if (engineKey !== 'manual' && !largeOrBigger) engineIssues.push('Motor exige navio Grande ou maior (p.311).');
    if (needsSala && !roomsSummary.hasSalaDasMaquinas) engineIssues.push('Falta Sala das Máquinas ativa (mín. 3 cômodos).');
    if (dedicatedCount < minReq) engineIssues.push(`Exige ${minReq} tripulante(s) dedicado(s) (${dedicatedCount} alocado(s)).`);

    const engineLabelMap = {
      manual: 'Motor Manual (10 tripulantes)',
      steam: 'Motor a Vapor (Sala das Máquinas + 3 tripulantes)',
      combustion: 'Motor de Combustão (Sala das Máquinas, automático)',
      turbine: 'Turbina Submersa (Sala das Máquinas, 1 bateria grande)',
      jet: 'Propulsão a Jato (Sala das Máquinas, 2 baterias grandes)'
    };

    engineSector = {
      id: 'engine',
      label: 'Motor',
      current: dedicatedCount,
      min: minReq,
      nec: minReq,
      extra: engineLabelMap[engineKey] ?? engineKey,
      status: engineIssues.length > 0 ? 'below_min' : 'fulfilled',
      statusLabel: engineIssues.length > 0 ? 'Requisito Pendente' : 'Cumprido',
      activePenalty: engineIssues.join(' '),
      exceptions: engineKey === 'combustion' && limits.sizeIndex === 4 && roomsSummary.salaDasMaquinasSlots >= 6
        ? ['Sala das Máquinas dupla (6 cômodos): Combustão garante 16 nós ao Colossal']
        : []
    };
  }

  const sectors = [navigation, cleaning, watch, artillery, feeding, ...(engineSector ? [engineSector] : [])];

  let overallStatus = 'fulfilled';
  let overallLabel = 'Efetivo Cumprido';
  if (sectors.some(s => s.status === 'below_min')) {
    overallStatus = 'below_min';
    overallLabel = 'Abaixo do Mínimo';
  } else if (sectors.some(s => s.status === 'skeleton')) {
    overallStatus = 'skeleton';
    overallLabel = 'Skeleton Crew';
  }

  const penalties = sectors.map(s => s.activePenalty).filter(Boolean);
  if (totalAboard > maxCrewCapacity) {
    penalties.push(`Lotação acima da capacidade máxima (${totalAboard}/${maxCrewCapacity} tripulantes).`);
  }
  if (!hasNavigator) {
    penalties.push('Sem Navegador ativo: viagens marítimas exigem +1d4 meses extras e há falha automática contra Desastres Naturais (p.317).');
  }

  const exceptions = [
    { id: 'timoneiro', label: 'Eficiência da Tripulação (Timoneiro)', active: hasHelmsmanTimoneiro, effect: '−10 no mínimo e necessário de Navegação (mín. 1).' },
    { id: 'quarto-vigilancia', label: 'Quarto de Vigilância', active: roomsSummary.hasQuartoVigilancia, effect: 'Reduz Vigilância necessária para 2 tripulantes (0 slots).' },
    { id: 'tempo-livre', label: 'Sem Profissão — Tempo Livre', active: hasFreeTimeException, effect: 'Permite até 5 funções sem impedir treinamentos em viagem.' },
    { id: 'homem-das-armas', label: 'Homem das Armas', active: hasMasterAtArms, effect: '+3 nas jogadas de ataque com os canhões do navio.' },
    { id: 'cozinha', label: 'Cozinha / Despensa / Refeitório', active: roomsSummary.hasCozinha || roomsSummary.hasDespensa || roomsSummary.hasRefeitorio, effect: `Cozinha (+5 cap.), Despensa (+20 alim.), Refeitório (+20 alim.).` },
    { id: 'klabautermann', label: 'Klabautermann', active: hasKlabautermann, effect: `Auto-reparo ${(limits.sizeIndex + 1) * 50} PV/dia, +200/+300 PV extras e navegação de resgate.` }
  ];

  // Auto-combatant & member stats
  const combatantCount = members.reduce((sum, m) => {
    const isCombatant = m.roles.includes('combatant') || m.validation.autoCombatant;
    return sum + (isCombatant ? m.count : 0);
  }, 0);

  const validationWarnings = [
    ...members.flatMap(m => m.validation.warnings.map(w => `${m.name}: ${w}`)),
    ...roomsSummary.warnings
  ];

  return {
    sizeKey: limits.key,
    limits,
    members,
    totalAboard,
    maxCrewCapacity,
    overCapacity: totalAboard > maxCrewCapacity,
    combatantCount,
    hasHelmsmanTimoneiro,
    hasFreeTimeException,
    hasMasterAtArms,
    hasKlabautermann,
    hasNavigator,
    captainName: captainActor?.name || '',
    helmsmanName: helmsmanActor?.name || '',
    navigatorName: navigatorActor?.name || '',
    carpenterName: carpenterActor?.name || '',
    engineerName: engineerActor?.name || '',
    cookName: cookActor?.name || '',
    botanistName: botanistActor?.name || '',
    doctorName: doctorActor?.name || '',
    scientistName: scientistActor?.name || '',
    carpenterActor,
    engineerActor,
    cookActor,
    botanistActor,
    doctorActor,
    scientistActor,
    sectors,
    sectorMap: Object.fromEntries(sectors.map(s => [s.id, s])),
    overallStatus,
    overallLabel,
    penalties,
    exceptions,
    rolesMatrix,
    roomsSummary,
    validationWarnings
  };
}

export function assignCrewMember(system, memberData, actor = null) {
  const current = Array.isArray(system?.crew?.roster) ? system.crew.roster.map(r => normalizeRosterEntry(r)) : [];
  const next = normalizeRosterEntry(memberData, actor);
  const existingIdx = next.actorUuid
    ? current.findIndex(m => m.actorUuid && m.actorUuid === next.actorUuid)
    : -1;
  if (existingIdx >= 0) {
    const mergedRoles = [...new Set([...current[existingIdx].roles, ...next.roles])];
    current[existingIdx] = normalizeRosterEntry({ ...current[existingIdx], ...memberData, id: current[existingIdx].id, roles: mergedRoles }, actor);
  } else {
    current.push(next);
  }
  const headcount = current.reduce((sum, m) => sum + m.count, 0);
  return { roster: current, totalAboard: headcount, member: existingIdx >= 0 ? current[existingIdx] : next };
}

export function updateCrewMemberRoles(system, memberId, patch = {}, actor = null) {
  const current = Array.isArray(system?.crew?.roster) ? system.crew.roster.map(r => normalizeRosterEntry(r)) : [];
  const nextRoster = current.map(m => m.id === memberId ? normalizeRosterEntry({ ...m, ...patch, id: m.id }, actor) : m);
  const headcount = nextRoster.reduce((sum, m) => sum + m.count, 0);
  return { roster: nextRoster, totalAboard: headcount };
}

export function removeCrewMember(system, memberId) {
  const current = Array.isArray(system?.crew?.roster) ? system.crew.roster.map(r => normalizeRosterEntry(r)) : [];
  const nextRoster = current.filter(m => m.id !== memberId);
  const headcount = nextRoster.reduce((sum, m) => sum + m.count, 0);
  return { roster: nextRoster, totalAboard: headcount };
}

export function addOfficialRoom(system, identifier, overrides = {}) {
  const template = ROOM_BY_ID.get(identifier);
  if (!template) throw new Error(`Cômodo oficial desconhecido: ${identifier}`);
  const current = Array.isArray(system?.structure?.roomList) ? system.structure.roomList.map(r => normalizeShipRoom(r)) : [];
  const room = normalizeShipRoom({ ...template, ...overrides, official: true, identifier });
  return [...current, room];
}

export function addCustomRoom(system, customData = {}) {
  const name = String(customData.name || '').trim();
  if (!name) throw new Error('Informe o nome do cômodo personalizado.');
  const current = Array.isArray(system?.structure?.roomList) ? system.structure.roomList.map(r => normalizeShipRoom(r)) : [];
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'comodo';
  const room = normalizeShipRoom({
    ...customData,
    name,
    official: false,
    identifier: customData.identifier || `custom-${slug}`
  });
  return [...current, room];
}

export function updateShipRoom(system, roomId, patch = {}) {
  const current = Array.isArray(system?.structure?.roomList) ? system.structure.roomList.map(r => normalizeShipRoom(r)) : [];
  return current.map(r => r.id === roomId ? normalizeShipRoom({ ...r, ...patch, id: r.id }) : r);
}

export function removeShipRoom(system, roomId) {
  const current = Array.isArray(system?.structure?.roomList) ? system.structure.roomList.map(r => normalizeShipRoom(r)) : [];
  return current.filter(r => r.id !== roomId);
}
