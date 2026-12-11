// Catálogo completo de itens oficiais do OP RPG — Guia do Narrador 2.0 (pp. 83–100, 119–120).
// Exportado separadamente do CATALOG principal para manter compatibilidade com os testes das tabelas do Jogador 2.1.

function poisonItem(id, name, delivery, price, img, summary) {
  return {
    id: `narrator-poison-${id}`,
    name,
    type: 'equipment',
    img,
    system: {
      identifier: `veneno-${id}`,
      origin: 'official',
      contentVersion: 'gn-2.0',
      source: 'OP RPG — Guia do Narrador 2.0, pp. 83–84',
      rulesReviewed: true,
      tags: ['narrator', 'poison', `delivery:${delivery.toLowerCase()}`],
      description: `<p><strong>Tipo:</strong> ${delivery} · <strong>Preço por dose:</strong> ${new Intl.NumberFormat('pt-BR').format(price)} ฿.</p><p>${summary}</p>`,
      equipment: { quantity: 1, weight: 0.1, price, equipped: false, consumable: true }
    }
  };
}

function popGreenItem(id, name, trigger, img, summary) {
  return {
    id: `narrator-pop-${id}`,
    name: `Pop Green · ${name}`,
    type: 'equipment',
    img,
    system: {
      identifier: `pop-green-${id}`,
      origin: 'official',
      contentVersion: 'gn-2.0',
      source: 'OP RPG — Guia do Narrador 2.0, pp. 89–90',
      rulesReviewed: true,
      tags: ['narrator', 'pop-green'],
      description: `<p><strong>Ativação:</strong> ${trigger}</p><p><strong>Planta:</strong> ${summary}</p><p><em>Requer o treinamento “Entusiasta de Plantas” ou a profissão “Botânico” para cultivo e uso efetivo em combate.</em></p>`,
      equipment: { quantity: 1, weight: 0.1, price: 0, equipped: false, consumable: true }
    }
  };
}

function engineeredWeapon(id, name, img, price, categoryTag, properties, activity, resolution, description, weaponExtras = {}) {
  return {
    id: `narrator-eng-${id}`,
    name,
    type: 'weapon',
    img,
    system: {
      identifier: `eng-${id}`,
      origin: 'official',
      contentVersion: 'gn-2.0',
      source: 'OP RPG — Guia do Narrador 2.0, pp. 92–94',
      rulesReviewed: true,
      tags: ['narrator', 'engineered', categoryTag].filter(Boolean),
      description,
      equipment: { quantity: 1, weight: 2, price, equipped: false, consumable: false },
      activity: {
        activation: 'action',
        attribute: 'strength',
        proficiencyMode: 'style',
        damageFormula: '',
        ammunitionCost: 0,
        range: '',
        ...activity
      },
      resolution: {
        kind: 'attack',
        addAttributeToAttack: true,
        addAttributeToDamage: true,
        damageType: 'bludgeoning',
        ...resolution
      },
      weapon: {
        expertise: '',
        reload: false,
        normalRange: 0,
        maximumRange: 0,
        rangeUnit: 'm',
        properties,
        ...weaponExtras
      }
    }
  };
}

function engineeredEquipment(id, name, img, price, description, { consumable = false, weight = 2 } = {}) {
  return {
    id: `narrator-eng-${id}`,
    name,
    type: 'equipment',
    img,
    system: {
      identifier: `eng-${id}`,
      origin: 'official',
      contentVersion: 'gn-2.0',
      source: 'OP RPG — Guia do Narrador 2.0, pp. 92–97',
      rulesReviewed: true,
      tags: ['narrator', 'engineered'],
      description,
      equipment: { quantity: 1, weight, price, equipped: false, consumable }
    }
  };
}

function raidSuitVariant(id, name, img, description) {
  return {
    id: `narrator-raid-${id}`,
    name,
    type: 'equipment',
    img,
    system: {
      identifier: `raid-suit-${id}`,
      origin: 'official',
      contentVersion: 'gn-2.0',
      source: 'OP RPG — Guia do Narrador 2.0, pp. 94–97',
      rulesReviewed: true,
      levelRequirement: 11,
      tags: ['narrator', 'engineered', 'raid-suit'],
      description,
      equipment: { quantity: 1, weight: 1, price: 0, equipped: false, consumable: false }
    }
  };
}

function specialWeapon(id, name, img, damageFormula, properties, description, extraTags = []) {
  return {
    id: `narrator-special-${id}`,
    name,
    type: 'weapon',
    img,
    system: {
      identifier: id,
      origin: 'official',
      contentVersion: 'gn-2.0',
      source: 'OP RPG — Guia do Narrador 2.0, pp. 98–99',
      rulesReviewed: true,
      tags: ['narrator', 'special', 'weaponCategory:armas-cortantes', ...extraTags],
      description,
      equipment: { quantity: 1, weight: 1.5, price: 0, equipped: false, consumable: false },
      activity: {
        activation: 'action',
        attribute: 'strength',
        proficiencyMode: 'style',
        damageFormula,
        ammunitionCost: 0,
        range: 'Corpo a corpo (1,5 m)'
      },
      resolution: {
        kind: 'attack',
        addAttributeToAttack: true,
        addAttributeToDamage: true,
        damageType: 'slashing'
      },
      weapon: {
        expertise: '',
        reload: false,
        normalRange: 1.5,
        maximumRange: 1.5,
        rangeUnit: 'm',
        properties
      }
    }
  };
}

function siegeWeapon(id, name, img, sizeLabel, cr, hp, rangeLabel, normalRange, maximumRange, combatRange, fixedAttackBonus, damageFormula, damageType, description, activation = 'action') {
  return {
    id: `narrator-siege-${id}`,
    name,
    type: 'weapon',
    img,
    system: {
      identifier: `siege-${id}`,
      origin: 'official',
      contentVersion: 'gn-2.0',
      source: 'OP RPG — Guia do Narrador 2.0, pp. 119–120',
      rulesReviewed: true,
      tags: ['narrator', 'siege'],
      description: `<p><strong>${sizeLabel}</strong> · <strong>CR:</strong> ${cr} · <strong>PV:</strong> ${hp} · <strong>Invulnerabilidade:</strong> Veneno e Psíquico.</p><p>${description}</p>`,
      equipment: { quantity: 1, weight: 0, price: 0, equipped: false, consumable: false },
      activity: {
        activation,
        attribute: 'strength',
        proficiencyMode: 'manual',
        attackBonus: fixedAttackBonus,
        damageFormula,
        ammunitionCost: 0,
        range: rangeLabel
      },
      resolution: {
        kind: damageFormula ? (fixedAttackBonus === null ? 'save' : 'attack') : 'utility',
        addAttributeToAttack: false,
        addAttributeToDamage: false,
        damageType,
        saveAttribute: 'dexterity',
        saveDC: 15,
        onSave: 'half'
      },
      weapon: {
        expertise: '',
        combatRange,
        reload: false,
        normalRange,
        maximumRange,
        rangeUnit: 'm',
        properties: ['Arma de Cerco', sizeLabel]
      }
    }
  };
}

export const NARRATOR_ITEMS_CATALOG = [
  // =========================================================================
  // 15 VENENOS OFICIAIS (Guia do Narrador 2.0, pp. 83–84)
  // =========================================================================
  poisonItem('essencia-de-eter', 'Essência de Éter', 'Inalação', 300000, 'icons/skills/toxins/bottle-open-vapors-pink.webp',
    'Uma criatura sujeita a esse veneno deve ser bem-sucedida em uma Salvaguarda de Constituição CD 15 ou ficará envenenada por 8 horas (inconsciente). Acorda se sofrer dano ou se outra criatura usar uma ação para sacudi-la.'),
  poisonItem('lagrimas-da-meia-noite', 'Lágrimas da Meia-Noite', 'Ingestão', 1400000, 'icons/skills/toxins/poison-bottle-open-fire-purple.webp',
    'A criatura não sofre nenhum efeito até chegar à meia-noite. Se não tiver sido neutralizado antes disso, realiza uma Salvaguarda de Constituição CD 17, sofrendo 31 (9d6) de dano de Veneno em falha, ou metade em sucesso.'),
  poisonItem('malicia', 'Malícia', 'Inalação', 250000, 'icons/skills/toxins/cauldron-bubbles-overflow-green.webp',
    'Uma criatura sujeita a esse veneno deve ser bem-sucedida em uma Salvaguarda de Constituição CD 15 ou ficará envenenada por 1 hora e cega enquanto durar o efeito.'),
  poisonItem('oleo-de-sapo', 'Óleo de Sapo', 'Contato', 400000, 'icons/skills/toxins/poison-bottle-corked-fire-green.webp',
    'Uma criatura sujeita a esse veneno deve ser bem-sucedida em uma Salvaguarda de Constituição CD 13 ou ficará envenenada por 24 horas e inconsciente. Acorda se sofrer qualquer dano.'),
  poisonItem('sangue-de-assassino', 'Sangue de Assassino', 'Ingestão', 150000, 'icons/skills/toxins/poison-bottle-open-blood-red.webp',
    'Salvaguarda de Constituição CD 10: se falhar, sofre 6 (1d12) de dano de Veneno e fica envenenada por 24 horas; com sucesso, sofre metade do dano e não fica envenenada.'),
  poisonItem('serum-da-verdade', 'Sérum da Verdade', 'Ingestão', 150000, 'icons/consumables/potions/bottle-conical-corked-blue.webp',
    'Salvaguarda de Constituição CD 11 ou fica envenenada por 1 hora, incapaz de contar uma mentira intencionalmente.'),
  poisonItem('tintura-palida', 'Tintura Pálida', 'Ingestão', 250000, 'icons/consumables/potions/bottle-conical-corked-yellow.webp',
    'Salvaguarda de Constituição CD 16 ou sofre 3 (1d6) de dano de Veneno e fica envenenada. Repete a salvaguarda a cada 24 horas (sofrendo 1d6 se falhar). Enquanto durar, o dano causado não pode ser curado; termina após 7 sucessos.'),
  poisonItem('torpor', 'Torpor', 'Ingestão', 600000, 'icons/consumables/potions/bottle-conical-corked-cyan.webp',
    'Salvaguarda de Constituição CD 15 ou fica envenenada e incapacitada por 4d6 horas.'),
  poisonItem('vapores-causticantes', 'Vapores Causticantes', 'Inalação', 500000, 'icons/skills/toxins/cauldron-bubbles-overflow-green.webp',
    'Salvaguarda de Constituição CD 13 ou sofre 10 (3d6) de dano de Veneno e repete a salvaguarda no início de cada turno (3 [1d6] de dano por falha). Termina após 3 sucessos.'),
  poisonItem('veneno-de-basilisco', 'Veneno de Basilisco', 'Ferimento', 1600000, 'icons/skills/toxins/symbol-poison-drop-skull-green.webp',
    'Extraído de um Basilisco morto ou incapacitado. Salvaguarda de Constituição CD 19: sofre 42 (12d6) de dano de Veneno em falha, ou metade em sucesso.'),
  poisonItem('veneno-imperial', 'Veneno Imperial', 'Ferimento', 1200000, 'icons/skills/toxins/poison-skull-herbs-bottle-pink.webp',
    'Extraído de um Escorpião Imperial Gigante morto ou incapacitado. Salvaguarda de Constituição CD 15: sofre 24 (7d6) de dano de Veneno em falha, ou metade em sucesso.'),
  poisonItem('veneno-de-serpente', 'Veneno de Serpente', 'Ferimento', 200000, 'icons/skills/toxins/cup-glass-poisoned-held.webp',
    'Extraído de uma Cobra Bélica morta ou incapacitada. Salvaguarda de Constituição CD 11: sofre 10 (3d6) de dano de Veneno em falha, ou metade em sucesso.'),
  poisonItem('veneno-do-subterraneo', 'Veneno do Subterrâneo', 'Ferimento', 200000, 'icons/skills/toxins/poison-bottle-corked-fire-green.webp',
    'Feito com cogumelos distantes da luz solar. Salvaguarda de Constituição CD 13 ou fica envenenada por 1 hora; se falhar por 5 ou mais, também fica inconsciente até sofrer dano ou ser sacudida com uma ação.'),
  poisonItem('veneno-paralisante', 'Veneno Paralisante', 'Contato', 300000, 'icons/skills/toxins/symbol-poison-drop-skull-green.webp',
    'Salvaguarda de Constituição CD 13 ou fica envenenada e paralisada por 1 minuto. Pode repetir a salvaguarda ao final de cada turno para encerrar o efeito.'),
  poisonItem('veneno-rosa', 'Veneno Rosa', 'Ingestão', 1600000, 'icons/consumables/potions/bottle-corked-red.webp',
    'Extraído da pele de um Peixe-Pedra Blindado morto ou incapacitado. Salvaguarda de Constituição CD 16 ou fica envenenada por 24 horas (inconsciente), devendo realizar uma Salvaguarda CD 8 a cada hora para não morrer (+1 na CD por sucesso).'),

  // =========================================================================
  // DIAL ADICIONAL DO GUIA DO NARRADOR (p. 86)
  // =========================================================================
  {
    id: 'narrator-dial-spark',
    name: 'Spark Dial (Faísca)',
    type: 'equipment',
    img: 'icons/magic/lightning/bolt-blue.webp',
    system: {
      identifier: 'dial-spark',
      origin: 'official',
      contentVersion: 'gn-2.0',
      source: 'OP RPG — Guia do Narrador 2.0, p. 86',
      rulesReviewed: true,
      tags: ['narrator', 'dial'],
      description: '<p><strong>Preço:</strong> Ɇ 520.000.000 (52.000 ฿).</p><p>Absorve e libera eletricidade em sua superfície. Pode ser usado para eletrocutar ou alimentar aparelhos eletrônicos.</p><p><strong>Absorção Rápida (Preparar):</strong> redireciona até 12 de dano Elétrico recebido para carregar totalmente o dial.</p><p><strong>Liberação:</strong> ataque corpo a corpo com arma causando <strong>2d6 de dano Elétrico</strong>.</p>',
      equipment: { quantity: 1, weight: 0.5, price: 52000, equipped: false, consumable: false },
      dial: { model: 'spark' }
    }
  },

  // =========================================================================
  // 16 POP GREENS (Guia do Narrador 2.0, pp. 89–90)
  // =========================================================================
  popGreenItem('bagworm', 'Bagworm', 'Ao entrar em contato com o objeto, a semente estoura e o envolve.', 'icons/commodities/materials/plant-seed-pod.webp',
    'Envolve um objeto Pequeno ou menor; ao ser disparada após envolver o objeto, o alcance muda para até 2 km e o objeto chega intacto.'),
  popGreenItem('baku-bokkuri', 'Baku Bokkuri', 'Ao sofrer um forte impacto, a semente estoura.', 'icons/weapons/thrown/bomb-fuse-red-black.webp',
    'Pinhas explodem em uma esfera de 12 metros de raio. Criaturas na área realizam Salvaguarda de Destreza (CD das Técnicas) sofrendo <strong>9d6 de dano de Fogo</strong> em falha, ou metade em sucesso.'),
  popGreenItem('boaty-banana', 'Boaty Banana', 'Ao entrar em contato com a água, a semente estoura e cresce.', 'icons/tools/nautical/steering-wheel-blue.webp',
    'Surge uma planta em formato de bote (3 m × 1,5 m) com 40 PV e CR 12, comportando até 4 passageiros Médios.'),
  popGreenItem('devil', 'Devil', 'Ao entrar em contato com o solo, a semente estoura e cresce.', 'icons/consumables/plants/thorned-curled-vine-green.webp',
    'Invoca uma Planta Carnívora Diabólica que ataca indiscriminadamente qualquer criatura que se aproxime.'),
  popGreenItem('dokuro-bakuhatsu-so', 'Dokuro Bakuhatsu So', 'Ao sofrer um forte impacto, a semente estoura.', 'icons/skills/toxins/poison-skull-herbs-bottle-pink.webp',
    'Explosão em esfera de 9 metros de raio formando caveira de fumaça vermelha. Salvaguarda de Destreza (CD das Técnicas): <strong>3d6 de Fogo + 3d6 de Veneno</strong> em falha, ou metade em sucesso.'),
  popGreenItem('hanabibana', 'Hanabibana', 'Ao sofrer um forte impacto, a semente estoura.', 'icons/magic/fire/barrier-shield-explosion-yellow.webp',
    'Escolha uma criatura dentro do alcance da arma: Salvaguarda de Destreza (CD das Técnicas) sofrendo <strong>12d8 de dano de Fogo</strong> em falha, ou metade em sucesso.'),
  popGreenItem('humandrake', 'Humandrake', 'Ao entrar em contato com o solo, a semente estoura e enterra várias plantas pequenas.', 'icons/consumables/plants/fern-broad-leaves-green.webp',
    'Cilindro de 6 m de raio × 30 m de altura por 5 minutos: criaturas Grandes ou menores devem passar em Salvaguarda de Destreza (CD das Técnicas) ou ficam <strong>Impedidas</strong> (Salvaguarda de Força ao final do turno para encerrar).'),
  popGreenItem('impact-wolf', 'Impact Wolf', 'Ao ser arremessada no ar, forma um lobo de grama que se desfaz após atacar.', 'icons/magic/sonic/explosion-impact-shock-wave.webp',
    'Alcance em linha reta de até 15 m, criando onda de choque de 1,5 m de raio. Salvaguarda de Destreza (CD das Técnicas): <strong>10d8 de dano Contundente</strong> em falha, ou metade em sucesso.'),
  popGreenItem('nemuri-so', 'Nemuri So', 'Ao sofrer um forte impacto, a semente estoura e cresce.', 'icons/consumables/plants/leaf-pink.webp',
    'Esfera de 3 m de raio por 1 hora: ao iniciar o turno na área, Salvaguarda de Constituição (CD das Técnicas) ou cai inconsciente (em sucesso, fica Sonolento até o fim do próximo turno).'),
  popGreenItem('platanus-shuriken', 'Platanus Shuriken', 'Ao ser arremessada no ar, transforma-se em 3 plantas afiadas.', 'icons/weapons/thrown/throwing-star-tri-steel.webp',
    'Planta em forma de estrela que, em uma jogada de ataque (comum) à distância com arma, causa <strong>3d12 de dano Cortante</strong>.'),
  popGreenItem('rafflesia', 'Rafflesia', 'Ao sofrer um forte impacto, a semente estoura e cresce.', 'icons/consumables/plants/aloe-succulent-green-purple.webp',
    'Esfera de 6 m de raio exalando mau cheiro por até 1 hora. Ao iniciar o turno na área, Salvaguarda de Constituição (CD das Técnicas) para não sofrer a condição <strong>Sufocado</strong>.'),
  popGreenItem('sargasso', 'Sargasso', 'Ao sofrer um forte impacto, a semente estoura e cresce.', 'icons/consumables/plants/kelp-fern-glowing-green.webp',
    'Algas gigantes crescem em esfera de 30 m agarrando criaturas Enormes ou menores. Salvaguarda de Destreza (CD das Técnicas) para não sofrer a condição <strong>Agarrado</strong>.'),
  popGreenItem('sprinkler', 'Sprinkler', 'Ao sofrer um forte impacto, a semente estoura e cresce.', 'icons/magic/water/bubbles-air-water-blue.webp',
    'Uma flor média esguicha água em área de 9 metros ao redor por até 1 minuto.'),
  popGreenItem('take-java-rin', 'Take Java-Rin', 'Ao entrar em contato com o solo, a semente estoura e cresce.', 'icons/weapons/polearms/spear-simple-stone-green.webp',
    'Lanças de bambu surgem em cilindro de 6 m de raio × 3 m de altura. Salvaguarda de Destreza (CD das Técnicas): <strong>10d6 de dano Perfurante</strong> em falha, ou metade em sucesso.'),
  popGreenItem('trampolia', 'Trampolia', 'Ao entrar em contato com o solo, a semente estoura e cresce.', 'icons/consumables/plants/lily-pad-leaf-stem.webp',
    'Planta oval de 3 m de raio por até 3 dias: anula dano de queda sobre ela e aumenta a altura de saltos em 12 metros.'),
  popGreenItem('uchiwa-so', 'Uchiwa So', 'Ao entrar em contato com o solo, a semente estoura e cresce.', 'icons/consumables/plants/herb-tied-bundle-green.webp',
    'Surgem 4 abanadores de grama resistentes o suficiente para servirem como remos.'),

  // =========================================================================
  // EQUIPAMENTOS ENGENHADOS & RAID SUITS (Guia do Narrador 2.0, pp. 92–97)
  // =========================================================================
  engineeredWeapon('burn-blade', 'Burn Blade', 'icons/weapons/swords/sword-runed-glowing.webp', 150000, 'weaponCategory:armas-cortantes',
    ['Arma cortante (katana)', 'Não executa Técnicas cortantes', '1 Flame Dial'],
    { attribute: 'dexterity', damageFormula: '3d6', range: 'Corpo a corpo (1,5 m)' },
    { kind: 'attack', damageType: 'fire' },
    '<p><strong>Componentes:</strong> Metal e peças (150.000 ฿) + 1 Flame Dial · <strong>Categoria:</strong> Arma cortante (katana).</p><p>Empunhadura com Flame Dial que projeta uma lâmina incandescente de <strong>3d6 de dano de Fogo</strong>. Não pode ser usada em Técnicas que exijam armas cortantes.</p>',
    { combatRange: 'melee', normalRange: 1.5, maximumRange: 1.5 }),

  engineeredWeapon('burn-bazooka', 'Burn Bazooka', 'icons/weapons/guns/launcher-rocket-bazooka.webp', 500000, 'weaponCategory:armas-especiais',
    ['Arma especial (bazuca)', 'Ação bônus para sacar/guardar', '2 Breath Dial + 1 Flame Dial'],
    { attribute: 'dexterity', damageFormula: '6d10', range: 'Linha 12 m × 1,5 m' },
    { kind: 'save', addAttributeToAttack: false, addAttributeToDamage: false, damageType: 'fire', saveAttribute: 'dexterity', onSave: 'none' },
    '<p><strong>Componentes:</strong> Metal e peças (500.000 ฿) + 2 Breath Dial + 1 Flame Dial · <strong>Categoria:</strong> Arma especial (bazuca).</p><p>Disparo especial 1×/rodada (3 disparos antes de recarregar o Breath Dial com gás inflamável): linha de 12 m × 1,5 m, Salvaguarda de Destreza sofrendo <strong>6d10 de dano de Fogo</strong> ou nenhum dano em sucesso.</p>',
    { combatRange: 'ranged', normalRange: 12, maximumRange: 12 }),

  engineeredWeapon('clima-tact', 'Clima-Tact (Engenhado)', 'icons/weapons/staves/staff-blue-jewel.webp', 90000, 'weaponCategory:armas-especiais',
    ['Arma especial (bastão)', 'Ação bônus: bolhas 6/9 m', 'Heat + Breath + Spark + Cool Dial'],
    { attribute: 'dexterity', damageFormula: '1d6', range: 'Corpo a corpo (1,5 m) / Bolhas 6–9 m' },
    { kind: 'attack', damageType: 'bludgeoning' },
    '<p><strong>Componentes:</strong> Metal e peças (90.000 ฿) + 1 Heat Dial + 1 Breath Dial + 1 Spark Dial + 1 Cool Dial · <strong>Categoria:</strong> Arma especial (bastão).</p><p>Dano corpo a corpo: <strong>1d6 Contundente</strong>. Com ação bônus, dispara bolhas (6/9 m) causando 1d6 Elétrico, Frio ou Fogo.</p>',
    { combatRange: 'ranged', normalRange: 6, maximumRange: 9 }),

  engineeredWeapon('perfect-clima-tact', 'Perfect Clima-Tact', 'icons/weapons/staves/staff-crescent-purple.webp', 180000, 'weaponCategory:armas-especiais',
    ['Arma especial (bastão)', 'Ação bônus: bolhas 12/18 m', 'Heat + Breath + Spark + Cool Dial'],
    { attribute: 'dexterity', damageFormula: '1d8', range: 'Corpo a corpo (1,5 m) / Bolhas 12–18 m' },
    { kind: 'attack', damageType: 'bludgeoning' },
    '<p><strong>Componentes:</strong> Metal e peças (180.000 ฿) + 1 Heat Dial + 1 Breath Dial + 1 Spark Dial + 1 Cool Dial · <strong>Categoria:</strong> Arma especial (bastão).</p><p>Dano corpo a corpo: <strong>1d8 Contundente</strong>. Com ação bônus, dispara bolhas (12/18 m) causando 1d8 Elétrico, Frio ou Fogo.</p>',
    { combatRange: 'ranged', normalRange: 12, maximumRange: 18 }),

  engineeredWeapon('sorcery-clima-tact', 'Sorcery Clima-Tact', 'icons/weapons/staves/staff-orante-gold.webp', 300000, 'weaponCategory:armas-especiais',
    ['Arma especial (bastão)', 'Retrátil (15 cm–1,5 m)', 'Flame + Jet + Thunder + Frozen Dial'],
    { attribute: 'dexterity', damageFormula: '1d10', range: 'Corpo a corpo (1,5 m) / Bolhas 15–21 m' },
    { kind: 'attack', damageType: 'bludgeoning' },
    '<p><strong>Componentes:</strong> Metal e peças (300.000 ฿) + 1 Flame Dial + 1 Jet Dial + 1 Thunder Dial + 1 Frozen Dial · <strong>Categoria:</strong> Arma especial (bastão).</p><p>Dano corpo a corpo: <strong>1d10 Contundente</strong>. Com ação bônus, dispara bolhas (15/21 m) causando 1d10 Elétrico, Frio ou Fogo.</p>',
    { combatRange: 'ranged', normalRange: 15, maximumRange: 21 }),

  engineeredWeapon('cool-shooter', 'Cool Shooter', 'icons/weapons/guns/gun-heavy-energy-blue.webp', 450000, 'weaponCategory:armas-de-fogo',
    ['Arma de fogo (bazuca)', '5 cargas (recarga 1 h)', 'Water + Cool + 2 Frozen Dial'],
    { attribute: 'dexterity', damageFormula: '2d8', range: 'Distância' },
    { kind: 'attack', damageType: 'cold' },
    '<p><strong>Componentes:</strong> Metal (450.000 ฿) + 1 Water Dial + 1 Cool Dial + 2 Frozen Dial · <strong>Categoria:</strong> Arma de fogo (bazuca).</p><p>Dispara projéteis congelantes causando <strong>2d8 de dano de Frio</strong> (até 5 cargas). Ao acertar, Salvaguarda de Constituição (CD das Técnicas) ou sofre efeito aleatório de 1d6 na tabela Cool Effects (2d6 Frio extra, redução de movimento, congelar arma ou Atordoado).</p>',
    { combatRange: 'ranged' }),

  engineeredWeapon('cutter-shell', 'Cutter Shell', 'icons/equipment/shield/heater-steel-crystal-red.webp', 250000, 'weaponCategory:armas-especiais',
    ['Arma especial (escudo)', '+2 CR', 'Contra-ataque 3d10 Cortante (CD 17)', '2 Axe Dial'],
    { activation: 'reaction', attribute: 'dexterity', damageFormula: '3d10', range: 'Corpo a corpo (1,5 m)' },
    { kind: 'save', addAttributeToAttack: false, addAttributeToDamage: false, damageType: 'slashing', saveAttribute: 'dexterity', saveDC: 17, onSave: 'none' },
    '<p><strong>Componentes:</strong> Metal e peças (250.000 ฿) + 2 Axe Dial · <strong>Categoria:</strong> Arma especial (escudo).</p><p>Escudo metálico que concede <strong>+2 na CR</strong>. 1×/rodada, quando um inimigo erra um ataque corpo a corpo contra você, dispara lâminas de ar: Salvaguarda de Destreza CD 17 ou sofre <strong>3d10 de dano Cortante</strong>.</p>',
    { combatRange: 'melee', normalRange: 1.5, maximumRange: 1.5 }),

  engineeredWeapon('eisen-whip', 'Eisen Whip', 'icons/weapons/misc/whip-red-yellow.webp', 180000, 'weaponCategory:armas-cortantes',
    ['Arma cortante (nodachi)', 'Extensão até 15 m (ação bônus)', '+2d6 se >3 m', 'Parede 90 PV'],
    { attribute: 'strength', damageFormula: '1d10', range: '1,5–15 m' },
    { kind: 'attack', damageType: 'slashing' },
    '<p><strong>Componentes:</strong> Metal e peças (180.000 ฿) + 1 Eisen Dial · <strong>Categoria:</strong> Arma cortante (nodachi).</p><p>Lâmina de nuvem de ferro causando <strong>1d10 Cortante</strong>. Ação bônus estende até 15 m (+2d6 adicionais acima de 3 m) ou, com Reação, vira parede de 5×5×1 m (90 PV).</p>',
    { combatRange: 'melee', normalRange: 1.5, maximumRange: 15 }),

  engineeredWeapon('flash-gun', 'Flash Gun', 'icons/weapons/guns/pistol-energy-blast.webp', 150000, 'weaponCategory:armas-de-fogo',
    ['Arma de fogo (pistola)', 'Vantagem contra alvos que dependem da visão', '1 Flash Dial'],
    { attribute: 'dexterity', damageFormula: '1d6', range: '12/36 m' },
    { kind: 'attack', damageType: 'piercing' },
    '<p><strong>Componentes:</strong> Metal e peças (150.000 ฿) + 1 Flash Dial · <strong>Categoria:</strong> Arma de fogo (pistola).</p><p>Pistola de cano duplo que emite clarão ao disparar, concedendo vantagem em todos os ataques contra criaturas que dependam da visão para enxergar.</p>',
    { combatRange: 'ranged', normalRange: 12, maximumRange: 36 }),

  engineeredWeapon('heat-javelin', 'Heat Javelin', 'icons/weapons/polearms/spear-flared-gold.webp', 120000, 'weaponCategory:armas-especiais',
    ['Arma especial (lança)', 'Incendiar 2d6 Fogo por turno', '1 Heat Dial'],
    { attribute: 'strength', damageFormula: '1d8 + 2d6', range: 'Corpo a corpo / Arremesso' },
    { kind: 'attack', damageType: 'piercing' },
    '<p><strong>Componentes:</strong> Metal e peças (120.000 ฿) + 1 Heat Dial · <strong>Categoria:</strong> Arma especial (lança).</p><p>Causa <strong>1d8 Perfurante + 2d6 Fogo</strong>. A criatura atingida sofre 2d6 de dano de Fogo ao final de cada turno até gastar uma ação para apagar as chamas.</p>',
    { combatRange: 'melee', normalRange: 1.5, maximumRange: 6 }),

  engineeredEquipment('jet-board', 'Jet Board', 'icons/magic/movement/trail-streak-impact-blue.webp', 80000,
    '<p><strong>Componentes:</strong> Metal e peças (80.000 ฿) + 1 Jet Dial · <strong>Categoria:</strong> Equipamento.</p><p>Prancha propulsada por Jet Dial que suporta até duas criaturas Médias em superfícies lisas e águas, substituindo o deslocamento normal por <strong>18 metros</strong>.</p>',
    { weight: 5 }),

  engineeredWeapon('jet-gauntlet', 'Jet Gauntlet', 'icons/weapons/fist/claw-tech-spike-red.webp', 80000, 'weaponCategory:armas-marciais',
    ['Arma marcial (luva de espinhos)', '1×/rodada substitui dano por 2d10 Contundente', '1 Jet Dial'],
    { attribute: 'strength', damageFormula: '2d10', range: 'Corpo a corpo (1,5 m)' },
    { kind: 'attack', damageType: 'bludgeoning' },
    '<p><strong>Componentes:</strong> Metal e peças (80.000 ฿) + 1 Jet Dial · <strong>Categoria:</strong> Arma marcial (luva de espinhos).</p><p>Uma vez por rodada, acelera o soco substituindo o dano normal do ataque corpo a corpo por <strong>2d10 de dano Contundente</strong>.</p>',
    { combatRange: 'melee', normalRange: 1.5, maximumRange: 1.5 }),

  engineeredEquipment('jet-ski', 'Jet Ski (Botas)', 'icons/equipment/feet/boots-armored-steel.webp', 47000,
    '<p><strong>Componentes:</strong> Metal e peças (47.000 ฿) + 2 Jet Dial · <strong>Categoria:</strong> Equipamento.</p><p>Par de calçados equipados com Jet Dials. Substitui o movimento normal por <strong>18 metros</strong> e concede <strong>9 metros de deslocamento de escalada</strong> por 1 minuto (1 minuto para recarregar após o uso).</p>',
    { weight: 3 }),

  engineeredWeapon('kabuto', 'Kabuto', 'icons/weapons/bows/shortbow-recurve-red.webp', 70000, 'weaponCategory:armas-de-fogo',
    ['Arma de fogo (arco)', 'Alcance 150/250 m', 'Suporte para Dials', '1 Breath Dial'],
    { attribute: 'dexterity', damageFormula: '1d6', range: '150/250 m' },
    { kind: 'attack', damageType: 'bludgeoning' },
    '<p><strong>Componentes:</strong> Metal e peças (70.000 ฿) + 1 Breath Dial · <strong>Categoria:</strong> Arma de fogo (arco).</p><p>Estilingue longo com 5 elásticos e Breath Dial acoplado: alcance normal até <strong>150 metros</strong> (250 metros com desvantagem) e suporte para acoplar outros Dials.</p>',
    { combatRange: 'ranged', normalRange: 150, maximumRange: 250 }),

  engineeredEquipment('milky-arrow', 'Milky Arrow (Flecha)', 'icons/weapons/ammunition/arrow-broadhead-white.webp', 3000,
    '<p><strong>Componentes:</strong> Metal e peças (3.000 ฿) + 1 Milky Dial · <strong>Categoria:</strong> Munição (flecha).</p><p>Ao ser disparada, cria um caminho de nuvens de até 50 m de comprimento por 3 m de largura (com propriedades de rios e mares) suspenso no ar por 10 minutos.</p>',
    { consumable: true, weight: 0.5 }),

  raidSuitVariant('base', 'Raid Suit (Traje Base)', 'icons/equipment/chest/suit-armored-chest-plated.webp',
    '<p><strong>Requisito:</strong> Nível 11+. Vestido com <strong>Ação Bônus</strong> a partir do cilindro (20 Pontos de Tecnologia).</p><ul><li><strong>Capa de Aço (Reação):</strong> protege 2 criaturas Médias ou 1 Grande a 1,5 m contra projéteis pequenos.</li><li><strong>Botas de Rejeição:</strong> imune a dano de queda; Reação move metade do deslocamento ao fim do turno de um inimigo.</li><li><strong>Roupa Protetora:</strong> <strong>CR 20</strong> e invulnerabilidade a dano Contundente/Perfurante de projéteis pequenos à distância.</li><li><strong>Óculos de Visão Noturna:</strong> visão no escuro 18 m e ignora clima que afete visão/audição.</li><li><strong>Manopla de Poder:</strong> desarmado vira <strong>1d8</strong> e adiciona <strong>+2d12</strong> (3×/descanso longo).</li><li><strong>Técnicas comuns (2 PT cada, Ação Bônus):</strong> <em>Stealth</em> (+6 m, sem Ataque de Oportunidade, vantagem no ataque) e <em>Wind Step</em> (voo igual ao deslocamento até o próximo turno).</li></ul>'),

  raidSuitVariant('poison-pink', 'Raid Suit · Poison Pink', 'icons/equipment/chest/vest-powered-tactical.webp',
    '<p>Inclui todos os benefícios do <strong>Raid Suit</strong> mais:</p><ul><li>Invulnerabilidade a dano e condições de <strong>Veneno</strong>.</li><li><strong>Manopla de Poder:</strong> +2d12 de dano de <strong>Veneno</strong>.</li><li><strong>Poison Sting (2º Grau · 4 PT):</strong> 15 m Linha, Ação Poderosa, ataque (Técnicas) causando 3d10 Veneno + Envenenado por 1 min.</li><li><strong>Pink Hornet (4º Grau · 6 PT):</strong> até 27 m, esfera de 6 m, 4d6 Veneno + escuridão densa (Salvaguarda de Constituição).</li></ul>'),

  raidSuitVariant('sparking-red', 'Raid Suit · Sparking Red', 'icons/equipment/chest/vest-plated-red.webp',
    '<p>Inclui todos os benefícios do <strong>Raid Suit</strong> mais:</p><ul><li>Invulnerabilidade a dano de <strong>Fogo</strong> e condições de Fogo/Calor.</li><li><strong>Manopla de Poder:</strong> +2d12 de dano de <strong>Fogo</strong>.</li><li><strong>Sparking Figure (2º Grau · 4 PT):</strong> Toque, Ação Poderosa, ataque (Técnicas) causando 4d10 Fogo.</li><li><strong>Sparking Valkyrie (4º Grau · 8 PT):</strong> Cone até 21 m (4d6 Fogo, Salvaguarda de Destreza) + círculo de calor de 7,5 m (2d6 Fogo).</li></ul>'),

  raidSuitVariant('dengeki-blue', 'Raid Suit · Dengeki Blue', 'icons/equipment/chest/coat-leather-blue.webp',
    '<p>Inclui todos os benefícios do <strong>Raid Suit</strong> mais:</p><ul><li>Invulnerabilidade a dano <strong>Elétrico</strong> e suas condições.</li><li><strong>Manopla de Poder:</strong> +2d12 de dano <strong>Elétrico</strong>.</li><li><strong>Electric Cloth (2º Grau · 4 PT):</strong> 1 min Concentração, +1d6 Elétrico em ataques e 1d6 Elétrico reativo em atacantes a menos de 3 m.</li><li><strong>Lightspeed Blade: Henry Blazer (4º Grau · 8 PT):</strong> Cone até 21 m, 8d6 Elétrico (Salvaguarda de Destreza).</li></ul>'),

  raidSuitVariant('stealth-black', 'Raid Suit · Stealth Black', 'icons/equipment/chest/jacket-motorcycle-leather-black.webp',
    '<p>Inclui todos os benefícios do <strong>Raid Suit</strong> mais:</p><ul><li>Vantagem em todos os testes de <strong>Furtividade</strong> e deslocamento normal de <strong>15 metros</strong>.</li><li><strong>Manopla de Poder:</strong> +2d12 de dano <strong>Contundente</strong>.</li><li><strong>Sneak Attack (2º Grau · 4 PT):</strong> Toque, Ação Poderosa, crítico 19–20, 4d10 Contundente.</li><li><strong>Greater Stealth (4º Grau · 6 PT):</strong> invisibilidade por 1 minuto (Concentração).</li></ul>'),

  raidSuitVariant('winch-green', 'Raid Suit · Winch Green', 'icons/equipment/chest/vest-tactical-camo.webp',
    '<p>Inclui todos os benefícios do <strong>Raid Suit</strong> mais:</p><ul><li>Resistência a dano <strong>Contundente, Cortante e Perfurante</strong> e invulnerabilidade a <strong>Atordoado</strong>.</li><li><strong>Manopla de Poder:</strong> +2d12 Contundente que não pode ser reduzido nem transferido para PV Temporários.</li><li><strong>Green Hammer (2º Grau · 4 PT):</strong> Reação, Toque, 1d10 Contundente + Salvaguarda de Constituição para Incapacitado.</li><li><strong>Winch Danton (4º Grau · 8 PT):</strong> Linha 27 m, Ação, 5d10 Contundente (metade em área de 6 m via Salvaguarda de Destreza).</li></ul>'),

  // =========================================================================
  // MEITO, KOKUTO, YOTO & SMILE (Guia do Narrador 2.0, pp. 98–100)
  // =========================================================================
  specialWeapon('meito-wazamono', 'Meito · Wazamono', 'icons/weapons/swords/sword-katana-tan.webp', '1d6',
    ['Meito', 'Wazamono', 'Mínimo 1d6 Cortante'],
    '<p><strong>Qualidade Wazamono:</strong> a arma causa no mínimo <strong>1d6 de dano Cortante</strong>. Ao executar uma Técnica que exija armas cortantes, você pode rolar <strong>1 dado adicional</strong> (dobrado em críticos) até o teto máximo de dano possível da Técnica.</p>',
    ['meito']),

  specialWeapon('meito-ryo-wazamono', 'Meito · Ryo Wazamono', 'icons/weapons/swords/sword-guard-gold-red.webp', '1d8',
    ['Meito', 'Ryo Wazamono (50)', '+1 acerto', 'Mínimo 1d8 Cortante'],
    '<p><strong>Qualidade Ryo Wazamono (50 espadas):</strong> dano mínimo <strong>1d8 Cortante</strong>; recebe <strong>+1 nas jogadas de ataque (comum) corpo a corpo</strong> (prevalece o maior); ao executar Técnicas com arma cortante, rola <strong>2 dados adicionais</strong> até o máximo possível da Técnica.</p>',
    ['meito']),

  specialWeapon('meito-o-wazamono', 'Meito · Ô Wazamono', 'icons/weapons/swords/greatsword-guard-gold.webp', '1d10',
    ['Meito', 'Ô Wazamono (21)', '+2 acerto', 'Crítico 19–20', 'Mínimo 1d10 Cortante'],
    '<p><strong>Qualidade Ô Wazamono (21 espadas):</strong> dano mínimo <strong>1d10 Cortante</strong>; <strong>+2 no ataque comum corpo a corpo</strong>; margem de <strong>crítico 19–20</strong>; ao executar Técnicas com arma cortante, rola <strong>3 dados adicionais</strong> até o máximo possível da Técnica.</p>',
    ['meito']),

  specialWeapon('meito-saijo-o-wazamono', 'Meito · Saijo Ô Wazamono', 'icons/weapons/swords/greatsword-crossguard-embossed-gold.webp', '1d12',
    ['Meito', 'Saijo Ô Wazamono (12)', '+3 acerto', 'Crítico 18–20', 'Mínimo 1d12 Cortante'],
    '<p><strong>Qualidade Saijo Ô Wazamono (12 espadas supremas):</strong> dano mínimo <strong>1d12 Cortante</strong>; <strong>+3 no ataque comum corpo a corpo</strong>; margem de <strong>crítico 18–20</strong>; até 3×/descanso longo pode rolar o dano de uma Técnica duas vezes e escolher o maior; rola <strong>4 dados adicionais</strong> até o máximo possível da Técnica.</p>',
    ['meito']),

  specialWeapon('kokuto-lamina-negra', 'Espada Kokuto (Lâmina Negra)', 'icons/weapons/swords/sword-katana-purple.webp', '1d10',
    ['Meito', 'Kokuto', 'Amplia alcances e impõe desvantagem em salvaguardas'],
    '<p><strong>Espada Kokuto:</strong> ao executar Técnicas cortantes que exijam salvaguarda, as criaturas sofrem <strong>desvantagem</strong>. Técnicas em <em>Linha</em> passam a ter alcance mínimo de 15 m (+9 m se já >=15 m); <em>Cone</em> mínimo de 9 m (+6 m se >=9 m); <em>Esfera/Cilindro</em> mínimo de 6 m (+3 m se >=6 m).</p>',
    ['meito', 'kokuto']),

  specialWeapon('arma-yoto-amaldicoada', 'Arma Yoto (Amaldiçoada)', 'icons/weapons/swords/greatsword-evil-green.webp', '1d8',
    ['Meito', 'Yoto', 'Amaldiçoada'],
    '<p><strong>Arma Yoto:</strong> toda Yoto pertence às Meito e carrega uma maldição até o usuário superar sua provação. Maldições conhecidas: <em>Ataque Amaldiçoado</em> (1×/dia erro crítico), <em>Aura Amaldiçoada</em> (desvantagem no 1º ataque contra cada alvo), <em>Azar Mortal</em> (1×/dia recebe acerto crítico), <em>Devoradora Espiritual</em> (exige Armamento Perito) ou <em>Sede de Sangue</em> (1d12 Psíquico se embainhar sem sangue fresco).</p>',
    ['meito', 'yoto']),

  {
    id: 'narrator-smile-fruit',
    name: 'Fruta SMILE (Zoan Artificial)',
    type: 'equipment',
    img: 'icons/consumables/fruit/apple-ripe-red.webp',
    system: {
      identifier: 'fruta-smile',
      origin: 'official',
      contentVersion: 'gn-2.0',
      source: 'OP RPG — Guia do Narrador 2.0, p. 100',
      rulesReviewed: true,
      tags: ['narrator', 'smile'],
      description: '<p><strong>Fruta Artificial (10% de chance — 1d10, sucesso apenas no 10):</strong></p><p><strong>Falha (1–9):</strong> incapaz de expressar tristeza ou dor (sempre rindo) e recebe todas as fraquezas de usuário de Akuma no Mi.</p><p><strong>Sucesso (10):</strong> +2 em Força, Destreza ou Constituição (máx. 20), 1 Traço Comum e 1 Traço Específico de Zoan ligados ao animal permanente, além das fraquezas de usuário.</p>',
      equipment: { quantity: 1, weight: 0.5, price: 0, equipped: false, consumable: true }
    }
  },

  // =========================================================================
  // 7 ARMAS DE CERCO (Guia do Narrador 2.0, pp. 119–120)
  // =========================================================================
  siegeWeapon('ariete', 'Aríete (Arma de Cerco)', 'icons/weapons/clubs/club-heavy-barbed-brown.webp',
    'Objeto Grande', 15, 100, '1,5 m', 1.5, 1.5, 'melee', 8, '3d10', 'bludgeoning',
    'Operado por ao menos 4 criaturas Médias sob cobertura total superior. <strong>Batida:</strong> +8 para atingir, alcance 1,5 m, <strong>16 (3d10) Contundente</strong>.'),

  siegeWeapon('balestra', 'Balestra (Arma de Cerco)', 'icons/weapons/artillery/ballista-wood-green.webp',
    'Objeto Grande', 15, 50, '36/144 m', 36, 144, 'ranged', 6, '3d10', 'piercing',
    '1 ação para carregar, 1 ação para mirar e 1 ação para disparar. <strong>Seta:</strong> +6 para atingir, 36/144 m, <strong>16 (3d10) Perfurante</strong>.'),

  siegeWeapon('caldeirao-suspenso', 'Caldeirão Suspenso (Arma de Cerco)', 'icons/tools/cooking/cauldron-empty.webp',
    'Objeto Grande', 19, 20, 'Área 3 m² abaixo', 3, 3, 'melee', null, '3d6', 'fire',
    '3 ações para encher e 1 ação para virar. <strong>Óleo Fervente:</strong> área de 3 m², Salvaguarda de Destreza CD 15, <strong>10 (3d6) de dano de Fogo</strong> em falha ou metade em sucesso.'),

  siegeWeapon('canhao-de-cerco', 'Canhão de Cerco', 'icons/weapons/artillery/cannon-simple.webp',
    'Objeto Grande', 19, 75, '180/720 m', 180, 720, 'ranged', 6, '8d10', 'bludgeoning',
    '1 ação para carregar, 1 ação para mirar e 1 ação para disparar. <strong>Bola de Canhão:</strong> +6 para atingir, 180/720 m, <strong>44 (8d10) Contundente</strong>.'),

  siegeWeapon('manganela', 'Manganela (Arma de Cerco)', 'icons/weapons/artillery/catapult-simple.webp',
    'Objeto Grande', 15, 100, '60/240 m (mín. 18 m)', 60, 240, 'ranged', 5, '5d10', 'bludgeoning',
    'Catapulta de arco elevado (2 ações carregar, 2 mirar, 1 disparar). Não atinge alvos a menos de 18 m. <strong>Bola de Canhão/Pedra:</strong> +5 para atingir, <strong>27 (5d10) Contundente</strong>.'),

  siegeWeapon('torre-de-cerco', 'Torre de Cerco', 'icons/environment/settlement/castle-gatehouse.webp',
    'Objeto Imenso', 15, 200, 'Alcance de muralhas até 12 m', 0, 0, 'melee', 0, '', 'bludgeoning',
    'Estrutura móvel de assalto: concede cobertura total a ocupantes no interior e permite alcançar o topo de muralhas de até 12 metros de altura.', 'passive'),

  siegeWeapon('trabuco', 'Trabuco (Arma de Cerco)', 'icons/weapons/artillery/trebuchet-simple.webp',
    'Objeto Enorme', 15, 150, '90/360 m (mín. 18 m)', 90, 360, 'ranged', 5, '8d10', 'bludgeoning',
    'Catapulta pesada de contrapeso (2 ações carregar, 2 mirar, 1 disparar). Não atinge alvos a menos de 18 m. <strong>Pedra de Trabuco:</strong> +5 para atingir, <strong>44 (8d10) Contundente</strong>.')
];
