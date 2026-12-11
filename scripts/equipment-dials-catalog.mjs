// Catálogo completo dos 20 Dials oficiais + 20 equipamentos essenciais do livro (todos revisados).
function dialEntry(model,name,price,weight,summary,img){
  return {
    id:`catalog-dial-${model}`,
    name,
    type:'equipment',
    img,
    system:{
      identifier:`dial-${model}`,
      origin:'official',
      contentVersion:'2.1',
      source:'OP RPG — Guia do Narrador · Dials',
      rulesReviewed:true,
      description:`<p><strong>${name}</strong> (modelo <code>${model}</code>). ${summary}</p><p>Use o botão <strong>Operar Dial</strong> na ficha para absorver, preparar absorção rápida, sincronizar ou liberar sua energia.</p>`,
      tags:['dial'],
      equipment:{quantity:1,weight,price,equipped:false,consumable:false},
      dial:{model}
    }
  };
}

function gearEntry(id,identifier,name,img,price,weight,description,{consumable=false,rules=[]}={}){
  return {
    id:`catalog-eq-${id}`,
    name,
    type:'equipment',
    img,
    system:{
      identifier,
      origin:'official',
      contentVersion:'2.1',
      source:'OP RPG — Jogador 2.1 · Equipamentos',
      rulesReviewed:true,
      description:`<p>${description}</p>`,
      tags:['gear'],
      equipment:{quantity:1,weight,price,equipped:false,consumable},
      ...(rules.length?{rules}:{})
    }
  };
}

export const EQUIPMENT_DIALS_CATALOG=[
  // 20 Dials oficiais (1 para cada chave de DIALS em dials.mjs)
  dialEntry('ball','Ball Dial (Nuvem Esférica)',60000,0.5,'Armazena Nuvem de Ferro moldada em esfera explosiva de 6 m (3d6 Contundente, salvaguarda).','icons/magic/air/fog-gas-smoke-dense-gray.webp'),
  dialEntry('breath','Breath Dial (Sopro)',40000,0.5,'Armazena e libera fluxos de ar e vento por até 1 minuto em área de 9 m.','icons/magic/air/air-wave-gust-blue.webp'),
  dialEntry('cool','Cool Dial (Frio)',120000,0.5,'Absorve calor/frio rápido (até 12 de dano) e dispara rajada corpo a corpo de 2d6 Frio.','icons/magic/water/ice-crystal-white.webp'),
  dialEntry('flash','Flash Dial (Clarão)',75000,0.5,'Armazena luz intensa e a libera em clarão de 3 m; falha em Constituição deixa Cego.','icons/magic/light/beam-explosion-orange.webp'),
  dialEntry('flavor','Flavor Dial (Aroma)',45000,0.5,'Armazena odores, gases e fumaças por 30 s em área de 9 m (útil com compostos inflamáveis).','icons/magic/air/fog-gas-smoke-swirling-green.webp'),
  dialEntry('heat','Heat Dial (Calor)',120000,0.5,'Absorve impacto térmico (até 12 de dano rápido) e ataca em corpo a corpo com 2d6 Fogo.','icons/magic/fire/beam-jet-stream-embers.webp'),
  dialEntry('lamp','Lamp Dial (Luminária)',30000,0.5,'Armazena iluminação contínua por até 6 horas em área de 9 m.','icons/magic/light/beam-rays-orange-small.webp'),
  dialEntry('milk','Milk Dial (Leite)',90000,0.5,'Cria nuvens lácteas espessas de cobertura em alcance de 18 m.','icons/magic/air/fog-gas-smoke-dense-white.webp'),
  dialEntry('tone','Tone Dial (Som / Gravação)',50000,0.5,'Grava e reproduz áudios, vozes ou sons contínuos até ser apagado.','icons/magic/sonic/projectile-sound-rings-wave.webp'),
  dialEntry('vision','Vision Dial (Visão / Imagem)',70000,0.5,'Captura e projeta imagens estáticas ou em movimento contínuo.','icons/magic/perception/orb-crystal-ball-scrying-blue.webp'),
  dialEntry('water','Water Dial (Água)',85000,0.5,'Absorve água e dispara jato em 12 m (1d6 Contundente + salvaguarda Força para Derrubado).','icons/magic/water/elemental-water.webp'),
  dialEntry('axe','Axe Dial (Lâmina de Vento)',250000,0.5,'Dispara corte de ar comprimido de 6 m causando 2d10 Cortante (dano de cerco contra estruturas).','icons/magic/air/air-burst-spiral-blue-gray.webp'),
  dialEntry('flame','Flame Dial (Chama)',280000,0.5,'Absorve até 20 de dano rápido e lança jato de 6 m com 2d10 Fogo (pode causar Queimado).','icons/magic/fire/blast-jet-stream-embers-orange.webp'),
  dialEntry('frozen','Frozen Dial (Congelamento)',280000,0.5,'Absorve até 20 de dano rápido e lança jato de 6 m com 2d10 Frio (pode causar Letárgico).','icons/magic/water/heart-ice-freeze.webp'),
  dialEntry('impact','Impact Dial (Impacto)',450000,0.5,'Absorve até 100 de dano Contundente (inclusive absorção rápida por reação) e libera no golpe, causando o mesmo valor ao usuário.','icons/magic/sonic/explosion-impact-shock-wave.webp'),
  dialEntry('jet','Jet Dial (Propulsão)',350000,0.5,'Libera rajada cinética supersônica corpo a corpo (2d10 Contundente) ou impulso extremo de deslocamento.','icons/magic/movement/acceleration-speed-tech-blue.webp'),
  dialEntry('thunder','Thunder Dial (Trovão)',320000,0.5,'Absorve até 20 de dano rápido e dispara 2d10 Elétrico a 6 m (pode causar Paralisado).','icons/magic/lightning/bolt-forked-blue-yellow.webp'),
  dialEntry('control','Control Dial (Controle Remoto)',500000,0.5,'Sincroniza com outros Dials para acionamento remoto a até 120 m usando Ação + Bônus.','icons/commodities/biological/shell-conch-gray.webp'),
  dialEntry('eisen','Eisen Dial (Nuvem de Ferro)',360000,0.5,'Manifesta ou recolhe parede de nuvem metálica (90 PV, 5×5×1 m) ou ataque de 1d10 Contundente a 9 m.','icons/magic/defensive/armor-shield-barrier-steel.webp'),
  dialEntry('reject','Reject Dial (Rejeição)',1500000,0.5,'Dial raríssimo: absorve até 500 de dano Contundente e devolve o DOBRO ao alvo e a si mesmo.','icons/magic/unholy/strike-body-explode-disintegrate.webp'),

  // 20 Equipamentos essenciais do livro
  gearEntry('log-pose','log-pose','Log Pose','icons/tools/navigation/compass-brass-blue-red.webp',100000,0.2,'Bússola magnética indispensável para navegar pelas ilhas da Grand Line gravando campos magnéticos.'),
  gearEntry('eternal-pose','eternal-pose','Eternal Pose','icons/tools/navigation/compass-chain-blue.webp',250000,0.2,'Bússola magnética permanentemente travada na assinatura magnética de uma ilha específica.'),
  gearEntry('vivre-card','vivre-card','Vivre Card','icons/sundries/documents/paper-plain-white.webp',150000,0.05,'Papel de unhas que aponta sempre para a pessoa ligada a ele e queima caso sua vitalidade caia.'),
  gearEntry('den-den-mushi','den-den-mushi','Den Den Mushi','icons/creatures/invertebrates/snail-spiral-green.webp',80000,1.5,'Caracol transmissor para chamadas de longa distância através dos mares.'),
  gearEntry('baby-den-den','baby-den-den-mushi','Baby Den Den Mushi','icons/creatures/invertebrates/snail-movement-tan.webp',120000,0.5,'Versão portátil de pulso para comunicação de curto e médio alcance.'),
  gearEntry('algemas-kairoseki','algemas-de-kairoseki','Algemas de Kairoseki','icons/sundries/survival/cuffs-shackles-steel.webp',800000,2,'Algemas com pedra do mar que aplicam a condição Enfraquecido em usuários de Akuma no Mi ao contato.'),
  gearEntry('rede-kairoseki','rede-de-kairoseki','Rede de Kairoseki','icons/tools/fishing/net-simple-tan.webp',1200000,5,'Rede trançada com fios de Kairoseki para conter usuários de Akuma no Mi à distância.'),
  gearEntry('clima-tact','clima-tact','Clima-Tact','icons/weapons/staves/staff-blue-jewel.webp',300000,1.5,'Bastão meteorológico articulado capaz de gerar bolhas de calor, frio e carga elétrica (2d6 Elétrico em 9 m; requer Arte do Tempo para domínio completo).'),
  gearEntry('pop-green','semente-pop-green','Sementes Pop Green (Aljava)','icons/commodities/materials/plant-seed-pod.webp',50000,1,'Sementes botânicas agressivas de reação instantânea (2d6 Contundente em 18 m) que germinam plantas, armadilhas ou impactos.',{consumable:true}),
  gearEntry('antidoto-universal','antidoto-universal','Antídoto Universal','icons/consumables/potions/bottle-conical-corked-green.webp',25000,0.2,'Soro alquímico que neutraliza venenos comuns e auxilia a recuperação em combate.',{consumable:true}),
  gearEntry('kit-arrombamento','kit-de-arrombamento','Kit de Arrombamento','icons/tools/hand/lockpicks-steel-grey.webp',45000,1.5,'Conjunto de gazuas, limas e chaves de tensão para destrancar fechaduras com Prestidigitação.'),
  gearEntry('luneta-nautica','luneta-nautica','Luneta Náutica','icons/tools/navigation/spyglass-telescope-brass.webp',35000,0.5,'Telescópio dobrável de longo alcance para observação marítima e reconhecimento de navios.'),
  gearEntry('corda-canhamo','corda-de-canhamo','Corda de Cânhamo (15 m)','icons/sundries/survival/rope-coiled-tan.webp',10000,3,'Corda naval trançada resistente para escalada, amarrações e abordagens.'),
  gearEntry('gancho-abordagem','gancho-de-abordagem','Gancho de Abordagem','icons/sundries/survival/climbing-anchor-steel-grey.webp',25000,2,'Arpéu de ferro forjado usado para ancorar em cascos inimigos ou escalar muralhas.'),
  gearEntry('bussola-maritima','bussola-maritima','Bússola Marítima Padrão','icons/tools/navigation/compass-worn-copper.webp',15000,0.3,'Bússola convencional para navegação segura nos quatro Blues.'),
  gearEntry('racoes-viagem','racoes-de-viagem','Rações de Viagem (1 dia)','icons/consumables/food/ration-canned-fish.webp',2000,1,'Provisões conservadas para manter a tripulação alimentada em travessias longas.',{consumable:true}),
  gearEntry('bandagem-medicinal','bandagem-medicinal','Bandagem Medicinal','icons/tools/medical/bandage-rough.webp',15000,0.3,'Bandagem tratada com ervas para estancar sangramentos e restaurar 2d4 + 2 PV.',{consumable:true}),
  gearEntry('lampiao-naval','lampiao-naval','Lampião Naval à Prova de Vento','icons/sundries/lights/lantern-iron-lit-yellow.webp',12000,1,'Ilumina área de 9 m (penumbra até 18 m) protegido contra maresia e rajadas.'),
  gearEntry('barraca-campanha','barraca-de-campanha','Barraca de Campanha','icons/sundries/survival/shelter-tent-small.webp',30000,4,'Abrigo compacto de lona impermeável para duas pessoas em ilhas selvagens.'),
  gearEntry('traje-mergulho','traje-de-mergulho','Traje e Escafandro de Mergulho','icons/tools/nautical/diving-helmet.webp',250000,12,'Equipamento subaquático pressurizado com suprimento de ar limitado para explorações profundas.')
];
