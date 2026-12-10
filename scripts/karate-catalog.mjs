// Reviewed against Jogador 2.1, pp.61–65. Stable IDs preserve references.
export const KARATE_CATALOG = [
  {
    "id": "feature-seiken-carateca-homem-peixe-62",
    "name": "Seiken",
    "type": "feature",
    "img": "icons/magic/water/water-jet-wave-blue.webp",
    "system": {
      "identifier": "seiken",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.62",
      "description": "<p>Ataque comum desarmado em cone de 6 m; uma rolagem de ataque e dano para todos os alvos. Uma vez por turno, sem ter se movido no próprio turno; impede deslocamento até o fim dele. Usos iguais à Proficiência por descanso longo. Dano: 1d6 + Força; 2d6 no nível 3, 6d6 no 6, 9d6 no 9. Ignora resistências e invulnerabilidades. Alternativa: um alvo a 6 m, dados d10, um uso por descanso longo independente do cone.</p>",
      "activity": {
        "activation": "other"
      },
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "rulesReviewed": true,
      "levelRequirement": 1
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "feature-samehada-shotei-carateca-homem-peixe-62",
    "name": "Samehada Shotei",
    "type": "feature",
    "img": "icons/magic/water/water-hand.webp",
    "system": {
      "identifier": "samehada-shotei",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.62",
      "description": "<p>Reação a um ataque comum corpo a corpo que errou: redireciona a jogada original com +3 contra o atacante ou criatura a até 1,5 m dele. Dura até o início do próximo turno; continuações não gastam outra reação. Alvo atingido tem desvantagem no próximo ataque comum. Alternativa evita um ataque que acertou; primeira vez por atacante no encontro é gratuita, repetições custam 3 PP.</p>",
      "activity": {
        "activation": "other"
      },
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "rulesReviewed": true,
      "levelRequirement": 2
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "feature-jujutsu-homem-peixe-carateca-homem-peixe-62",
    "name": "Jujutsu Homem-Peixe",
    "type": "feature",
    "img": "icons/magic/water/water-hand.webp",
    "system": {
      "identifier": "jujutsu-homem-peixe",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.62",
      "description": "<p>Hikishio: ação bônus ou substitui redirecionamento de Samehada; toque, salvaguarda de Força, falha causa Caído e 1d10 + Força. Uzushio: mesma ativação, falha causa 1d6 + Força e empurra 3 m. Nageru: ação bônus, lança criatura voluntária ao toque para ponto visível a até 12 m. Hinowara: ação bônus, ataque comum ao toque contra Grande ou menor, agarra sem dano; arrastar causa 1d6 por 1,5 m percorrido e a redução do movimento por agarrar não pode ser ignorada.</p>",
      "activity": {
        "activation": "other"
      },
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "rulesReviewed": true,
      "levelRequirement": 3
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "feature-manipulacao-da-agua-carateca-homem-peixe-63",
    "name": "Manipulação Da Água",
    "type": "feature",
    "img": "icons/magic/water/water-drop-swirl-blue.webp",
    "system": {
      "identifier": "manipulacao-da-agua",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.63",
      "description": "<p>No início do encontro recebe 6 PC; máximo 5 + nível de Carateca. Cada movimento de Jujutsu executado gera 1 PC depois de sua execução, mesmo se falhar. PC desaparecem ao fim do encontro. Melhorias: até 3 PC em +1d10 por PC (Hikishio/Uzushio); até 3 PC em +1d6 e +3 m por PC (Uzushio); 1 PC por +1,5 m durante Hinowara; 1 PC para desvantagem nas salvaguardas de Jujutsu ou 3 PC para falha automática; 1 PC para vantagem em teste ou salvaguarda de Força. A partir dos níveis 6/14/15, 2 PC ativam um traço de Filho do Mar/Mizugokoro/Gentileza do Mar por 1 minuto. Decisão da mesa: ativar o traço não consome ação.</p>",
      "activity": {
        "activation": "other"
      },
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "rulesReviewed": true,
      "levelRequirement": 5
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "feature-filho-do-mar-carateca-homem-peixe-63",
    "name": "Filho Do Mar",
    "type": "feature",
    "img": "icons/magic/water/waves-water-blue.webp",
    "system": {
      "identifier": "filho-do-mar",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.63",
      "description": "<p>Totalmente submerso: Escudo Marítimo concede resistência a Contundente, Cortante e Perfurante. Manipulação das Ondas remove penalidades por não ser aquático, dá natação 15 m irredutível, movimento sem provocar reações e até 10 minutos sem respirar. Bênção do Mar: uma vez por descanso curto ou longo, no próprio turno ganha uma ação ou uma poderosa adicional; a poderosa só aceita auxiliares ou técnicas de combate de grau até 3 e ignora a limitação de uma técnica por turno. Em terra, ative um traço por 2 PC durante 1 minuto.</p>",
      "activity": {
        "activation": "other"
      },
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "rulesReviewed": true,
      "levelRequirement": 6
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "feature-ataque-extra-carateca-homem-peixe-63",
    "name": "Ataque Extra",
    "type": "feature",
    "img": "icons/magic/water/wave-water-explosion.webp",
    "system": {
      "identifier": "ataque-extra",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.63",
      "description": "<p>Ao usar a ação Atacar, pode executar dois ataques comuns a partir do 7º nível de Carateca.</p>",
      "activity": {
        "activation": "passive"
      },
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "rules": [
        {
          "id": "extra-attack",
          "kind": "attacks",
          "key": "",
          "amount": 2,
          "scale": "fixed"
        }
      ],
      "rulesReviewed": true,
      "levelRequirement": 7
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "feature-umidaiko-carateca-homem-peixe-63",
    "name": "Umidaiko",
    "type": "feature",
    "img": "icons/magic/water/wave-water-explosion.webp",
    "system": {
      "identifier": "umidaiko",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.63",
      "description": "<p>Ataques corpo a corpo desarmados ignoram resistências, invulnerabilidades, reduções, PV temporários e intangibilidade de Logia. Não causam dano de retaliação, salvo ataques realizados contra você. Ao acertar ataque comum desarmado, criaturas a até 1,5 m recebem apenas os dados básicos de dano desarmado, sem modificadores, adicionais ou crítico. Selecione e confirme separadamente os alvos próximos.</p>",
      "activity": {
        "activation": "passive"
      },
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "rulesReviewed": true,
      "levelRequirement": 10
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "feature-ataque-atordoante-carateca-homem-peixe-63",
    "name": "Ataque Atordoante",
    "type": "feature",
    "img": "icons/magic/water/water-jet-wave-blue.webp",
    "system": {
      "identifier": "ataque-atordoante",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.63",
      "description": "<p>Uma vez por turno, após acertar ataque comum desarmado: se foi crítico não custa PP; caso contrário custa 4 PP. Salvaguarda de Constituição; falha causa Atordoado até o fim do próximo turno do alvo. No nível 14, sucesso causa Estremecido pelo mesmo período.</p>",
      "activity": {
        "activation": "other"
      },
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "rulesReviewed": true,
      "levelRequirement": 11
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "feature-mizugokoro-carateca-homem-peixe-63",
    "name": "Mizugokoro",
    "type": "feature",
    "img": "icons/magic/water/wave-water-blue.webp",
    "system": {
      "identifier": "mizugokoro",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.63",
      "description": "<p>Totalmente submerso: Ultramarine adiciona 2 dados de dano às técnicas de combate do estilo cujo alcance não seja Toque. Escudo Atmosférico: reação e 2 PP para parar projéteis a até 15 m até o início do próximo turno. Em terra, 2 PC ativam um desses traços por 1 minuto.</p>",
      "activity": {
        "activation": "other"
      },
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "rulesReviewed": true,
      "levelRequirement": 14
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "style-carateca-homem-peixe",
    "name": "Carateca Homem-Peixe",
    "type": "style",
    "img": "icons/svg/sword.svg",
    "system": {
      "identifier": "carateca-homem-peixe",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.61",
      "description": "<p>Carateca Homem-Peixe: d12 de Vida; proficiência em Força e Constituição; escolha duas entre Acrobacia, Atletismo, Atuação e Intimidação. Qualquer espécie pode aprender com tutor ou mestre. Arma favorita: Tridente ou Corporal.</p>",
      "hitDie": 12,
      "primaryAttribute": "strength",
      "skillCount": 2,
      "skillProficiencies": [
        "acrobatics",
        "athletics",
        "performance",
        "intimidation"
      ],
      "saveProficiencies": [
        "strength",
        "constitution"
      ],
      "equipmentProficiencies": [
        "Armas Marciais",
        "Tridente"
      ],
      "advancements": [
        {
          "id": "innate",
          "label": "Habilidade Básica Inata",
          "kind": "trait",
          "options": [
            "Corpo de Guerreiro",
            "Aprimoramento de Atributo"
          ],
          "count": 1,
          "amount": 1,
          "level": 1,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false,
          "initialOnly": true
        },
        {
          "id": "feature-seiken",
          "label": "Característica: Seiken",
          "kind": "item",
          "options": [
            "catalog:feature-seiken-carateca-homem-peixe-62"
          ],
          "count": 1,
          "amount": 1,
          "level": 1,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false,
          "initialOnly": false
        },
        {
          "id": "feature-samehada-shotei",
          "label": "Característica: Samehada Shotei",
          "kind": "item",
          "options": [
            "catalog:feature-samehada-shotei-carateca-homem-peixe-62"
          ],
          "count": 1,
          "amount": 1,
          "level": 2,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false,
          "initialOnly": false
        },
        {
          "id": "feature-jujutsu-homem-peixe",
          "label": "Característica: Jujutsu Homem-Peixe",
          "kind": "item",
          "options": [
            "catalog:feature-jujutsu-homem-peixe-carateca-homem-peixe-62"
          ],
          "count": 1,
          "amount": 1,
          "level": 3,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false,
          "initialOnly": false
        },
        {
          "id": "feature-manipulacao-da-agua",
          "label": "Característica: Manipulação Da Água",
          "kind": "item",
          "options": [
            "catalog:feature-manipulacao-da-agua-carateca-homem-peixe-63"
          ],
          "count": 1,
          "amount": 1,
          "level": 5,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false,
          "initialOnly": false
        },
        {
          "id": "feature-filho-do-mar",
          "label": "Característica: Filho Do Mar",
          "kind": "item",
          "options": [
            "catalog:feature-filho-do-mar-carateca-homem-peixe-63"
          ],
          "count": 1,
          "amount": 1,
          "level": 6,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false,
          "initialOnly": false
        },
        {
          "id": "feature-ataque-extra",
          "label": "Característica: Ataque Extra",
          "kind": "item",
          "options": [
            "catalog:feature-ataque-extra-carateca-homem-peixe-63"
          ],
          "count": 1,
          "amount": 1,
          "level": 7,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false,
          "initialOnly": false
        },
        {
          "id": "feature-umidaiko",
          "label": "Característica: Umidaiko",
          "kind": "item",
          "options": [
            "catalog:feature-umidaiko-carateca-homem-peixe-63"
          ],
          "count": 1,
          "amount": 1,
          "level": 10,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false,
          "initialOnly": false
        },
        {
          "id": "feature-ataque-atordoante",
          "label": "Característica: Ataque Atordoante",
          "kind": "item",
          "options": [
            "catalog:feature-ataque-atordoante-carateca-homem-peixe-63"
          ],
          "count": 1,
          "amount": 1,
          "level": 11,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false,
          "initialOnly": false
        },
        {
          "id": "feature-mizugokoro",
          "label": "Característica: Mizugokoro",
          "kind": "item",
          "options": [
            "catalog:feature-mizugokoro-carateca-homem-peixe-63"
          ],
          "count": 1,
          "amount": 1,
          "level": 14,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false,
          "initialOnly": false
        },
        {
          "id": "ava-4",
          "label": "Aumento de atributo — estilo 4",
          "kind": "attribute",
          "options": [
            "strength",
            "dexterity",
            "constitution",
            "wisdom",
            "presence",
            "will"
          ],
          "count": 2,
          "amount": 1,
          "level": 4,
          "scope": "style",
          "cap": 20,
          "allowRepeat": true,
          "initialOnly": false
        },
        {
          "id": "ava-8",
          "label": "Aumento de atributo — estilo 8",
          "kind": "attribute",
          "options": [
            "strength",
            "dexterity",
            "constitution",
            "wisdom",
            "presence",
            "will"
          ],
          "count": 2,
          "amount": 1,
          "level": 8,
          "scope": "style",
          "cap": 20,
          "allowRepeat": true,
          "initialOnly": false
        },
        {
          "id": "ava-12",
          "label": "Aumento de atributo — estilo 12",
          "kind": "attribute",
          "options": [
            "strength",
            "dexterity",
            "constitution",
            "wisdom",
            "presence",
            "will"
          ],
          "count": 2,
          "amount": 1,
          "level": 12,
          "scope": "style",
          "cap": 22,
          "allowRepeat": true,
          "initialOnly": false
        },
        {
          "id": "ava-16",
          "label": "Aumento de atributo — estilo 16",
          "kind": "attribute",
          "options": [
            "strength",
            "dexterity",
            "constitution",
            "wisdom",
            "presence",
            "will"
          ],
          "count": 2,
          "amount": 1,
          "level": 16,
          "scope": "style",
          "cap": 24,
          "allowRepeat": true,
          "initialOnly": false
        },
        {
          "id": "ava-20",
          "label": "Aumento de atributo — estilo 20",
          "kind": "attribute",
          "options": [
            "strength",
            "dexterity",
            "constitution",
            "wisdom",
            "presence",
            "will"
          ],
          "count": 2,
          "amount": 1,
          "level": 20,
          "scope": "style",
          "cap": 24,
          "allowRepeat": true,
          "initialOnly": false
        },
        {
          "id": "feature-gentileza-do-mar",
          "label": "Gentileza do Mar",
          "kind": "item",
          "options": [
            "catalog:feature-gentileza-do-mar-carateca-homem-peixe-64"
          ],
          "count": 1,
          "amount": 1,
          "level": 15,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "feature-mestre-carateca",
          "label": "Mestre Carateca",
          "kind": "item",
          "options": [
            "catalog:feature-mestre-carateca-carateca-homem-peixe-64"
          ],
          "count": 1,
          "amount": 1,
          "level": 18,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "feature-kaikyo",
          "label": "Kaikyo",
          "kind": "item",
          "options": [
            "catalog:feature-kaikyo-carateca-homem-peixe-64"
          ],
          "count": 1,
          "amount": 1,
          "level": 19,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "mestre-limites",
          "label": "Mestre Carateca: dois limites de atributo passam a 30",
          "kind": "trait",
          "options": [
            "Limite 30: Força",
            "Limite 30: Destreza",
            "Limite 30: Constituição",
            "Limite 30: Sabedoria",
            "Limite 30: Vontade",
            "Limite 30: Presença"
          ],
          "count": 2,
          "amount": 1,
          "level": 18,
          "scope": "style",
          "cap": 30,
          "allowRepeat": false
        },
        {
          "id": "mestre-atributos",
          "label": "Mestre Carateca: distribua 6 pontos (máximo 24)",
          "kind": "attribute",
          "options": [
            "strength",
            "dexterity",
            "constitution",
            "wisdom",
            "will",
            "presence"
          ],
          "count": 6,
          "amount": 1,
          "level": 18,
          "scope": "style",
          "cap": 24,
          "allowRepeat": true
        },
        {
          "id": "karate-uchimizu",
          "label": "Uchimizu",
          "kind": "item",
          "options": [
            "catalog:technique-uchimizu-carateca-homem-peixe"
          ],
          "count": 1,
          "amount": 1,
          "level": 1,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "karate-shizurase",
          "label": "Shizurase",
          "kind": "item",
          "options": [
            "catalog:auxiliary-shizurase-carateca-homem-peixe"
          ],
          "count": 1,
          "amount": 1,
          "level": 1,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "karate-mawashigeri",
          "label": "Mawashigeri",
          "kind": "item",
          "options": [
            "catalog:technique-mawashigeri-carateca-homem-peixe"
          ],
          "count": 1,
          "amount": 1,
          "level": 3,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "karate-samegawara-seiken",
          "label": "Samegawara Seiken",
          "kind": "item",
          "options": [
            "catalog:technique-samegawara-seiken-carateca-homem-peixe"
          ],
          "count": 1,
          "amount": 1,
          "level": 6,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "karate-gyojin-karate-giganteum",
          "label": "Gyojin Karate - Giganteum",
          "kind": "item",
          "options": [
            "catalog:auxiliary-gyojin-karate-giganteum-carateca-homem-peixe"
          ],
          "count": 1,
          "amount": 1,
          "level": 6,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "karate-soshark",
          "label": "Soshark",
          "kind": "item",
          "options": [
            "catalog:technique-soshark-carateca-homem-peixe"
          ],
          "count": 1,
          "amount": 1,
          "level": 9,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "karate-yarinami",
          "label": "Yarinami",
          "kind": "item",
          "options": [
            "catalog:technique-yarinami-carateca-homem-peixe"
          ],
          "count": 1,
          "amount": 1,
          "level": 12,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "karate-dai-uzu",
          "label": "Dai Uzu",
          "kind": "item",
          "options": [
            "catalog:auxiliary-dai-uzu-carateca-homem-peixe"
          ],
          "count": 1,
          "amount": 1,
          "level": 12,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "karate-gyojin-karate-ogi-buraikan",
          "label": "Gyojin Karate Ogi – Buraikan",
          "kind": "item",
          "options": [
            "catalog:technique-gyojin-karate-ogi-buraikan-carateca-homem-peixe"
          ],
          "count": 1,
          "amount": 1,
          "level": 16,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        },
        {
          "id": "karate-gyojin-karate-ogi-onigawara-seiken",
          "label": "Gyojin Karate Ogi – Onigawara Seiken",
          "kind": "item",
          "options": [
            "catalog:technique-gyojin-karate-ogi-onigawara-seiken-carateca-homem-peixe"
          ],
          "count": 1,
          "amount": 1,
          "level": 20,
          "scope": "style",
          "cap": 20,
          "allowRepeat": false
        }
      ],
      "automationNotes": "Recursos, custos, progressão e benefícios condicionais automatizados. Confirme alcance, ambiente e gatilhos no uso.",
      "initialEquipmentNote": "Um tipo de arma marcial à sua escolha ou 40.000 Bellys; e 15d10 x 1000 Bellys",
      "rulesReviewed": true
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "technique-uchimizu-carateca-homem-peixe",
    "name": "Uchimizu",
    "type": "technique",
    "img": "icons/magic/water/water-jet-wave-blue.webp",
    "system": {
      "identifier": "uchimizu",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Constituição: Sangrando se falhar.</p>",
      "grade": 1,
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "levelRequirement": 1,
      "activity": {
        "attribute": "strength",
        "activation": "powerful",
        "proficient": true,
        "powerCost": 2,
        "damageFormula": "2d10",
        "range": "9 m em linha",
        "requirements": "Constituição: Sangrando se falhar.",
        "duration": "Instantânea",
        "concentration": false
      },
      "rulesReviewed": true,
      "resolution": {
        "kind": "attack",
        "addAttributeToAttack": true,
        "addAttributeToDamage": false,
        "damageType": "piercing",
        "countsAsTechnique": true,
        "criticalThreshold": 20
      },
      "variants": [
        {
          "id": "yabusame",
          "name": "Gyojin Jujutsu — Yabusame (nível 6)",
          "activity": {
            "attribute": "strength",
            "activation": "powerful",
            "proficient": true,
            "powerCost": 5,
            "damageFormula": "6d6",
            "range": "Cone de 18 m",
            "requirements": "Exige nível 6 de Carateca; Destreza reduz dano à metade.",
            "duration": "Instantânea",
            "concentration": false
          },
          "resolution": {
            "kind": "save",
            "addAttributeToAttack": true,
            "addAttributeToDamage": false,
            "damageType": "piercing",
            "countsAsTechnique": true,
            "criticalThreshold": 20,
            "saveAttribute": "dexterity",
            "onSave": "half"
          }
        }
      ]
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "auxiliary-shizurase-carateca-homem-peixe",
    "name": "Shizurase",
    "type": "auxiliary",
    "img": "icons/magic/water/water-jet-wave-blue.webp",
    "system": {
      "identifier": "shizurase",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Reação ao ver ataque: desvantagem. Se ainda acertar, reduz 2 dados de dano da técnica ou 10 de ataque comum.</p>",
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "levelRequirement": 1,
      "activity": {
        "attribute": "strength",
        "activation": "reaction",
        "proficient": true,
        "powerCost": 2,
        "damageFormula": "",
        "range": "21 m em linha",
        "requirements": "Reação ao ver ataque: desvantagem. Se ainda acertar, reduz 2 dados de dano da técnica ou 10 de ataque comum.",
        "duration": "Instantânea",
        "concentration": false
      },
      "rulesReviewed": true,
      "grade": 1,
      "resolution": {
        "kind": "utility",
        "addAttributeToAttack": true,
        "addAttributeToDamage": false,
        "damageType": "bludgeoning",
        "countsAsTechnique": true,
        "criticalThreshold": 20
      },
      "variants": []
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "technique-mawashigeri-carateca-homem-peixe",
    "name": "Mawashigeri",
    "type": "technique",
    "img": "icons/magic/water/wave-water-rolling-blue.webp",
    "system": {
      "identifier": "mawashigeri",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Grande ou menor: Força, falha empurra 6 m; colisão com objeto de raio maior que 1,5 m acrescenta 2d8.</p>",
      "grade": 2,
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "levelRequirement": 3,
      "activity": {
        "attribute": "strength",
        "activation": "powerful",
        "proficient": true,
        "powerCost": 4,
        "damageFormula": "3d10",
        "range": "Toque",
        "requirements": "Grande ou menor: Força, falha empurra 6 m; colisão com objeto de raio maior que 1,5 m acrescenta 2d8.",
        "duration": "Instantânea",
        "concentration": false
      },
      "rulesReviewed": true,
      "resolution": {
        "kind": "attack",
        "addAttributeToAttack": true,
        "addAttributeToDamage": false,
        "damageType": "bludgeoning",
        "countsAsTechnique": true,
        "criticalThreshold": 20
      },
      "variants": []
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "technique-samegawara-seiken-carateca-homem-peixe",
    "name": "Samegawara Seiken",
    "type": "technique",
    "img": "icons/magic/water/wave-water-explosion.webp",
    "system": {
      "identifier": "samegawara-seiken",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Após acertar, pode atingir outra criatura em linha de 9 m; Destreza reduz à metade.</p>",
      "grade": 3,
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "levelRequirement": 6,
      "activity": {
        "attribute": "strength",
        "activation": "powerful",
        "proficient": true,
        "powerCost": 6,
        "damageFormula": "6d8",
        "range": "Toque",
        "requirements": "Após acertar, pode atingir outra criatura em linha de 9 m; Destreza reduz à metade.",
        "duration": "Instantânea",
        "concentration": false
      },
      "rulesReviewed": true,
      "resolution": {
        "kind": "attack",
        "addAttributeToAttack": true,
        "addAttributeToDamage": false,
        "damageType": "true",
        "countsAsTechnique": true,
        "criticalThreshold": 20
      },
      "variants": []
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "auxiliary-gyojin-karate-giganteum-carateca-homem-peixe",
    "name": "Gyojin Karate - Giganteum",
    "type": "auxiliary",
    "img": "icons/magic/water/water-elemental-blue-teeth.webp",
    "system": {
      "identifier": "gyojin-karate-giganteum",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Concentração, 1 minuto: ataques comuns desarmados dobram dano em estruturas; alvos têm desvantagem nas salvaguardas de técnicas do estilo; dano recebido reduzido em 5.</p>",
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "levelRequirement": 6,
      "activity": {
        "attribute": "strength",
        "activation": "bonus",
        "proficient": true,
        "powerCost": 9,
        "damageFormula": "",
        "range": "Pessoal",
        "requirements": "Concentração, 1 minuto: ataques comuns desarmados dobram dano em estruturas; alvos têm desvantagem nas salvaguardas de técnicas do estilo; dano recebido reduzido em 5.",
        "duration": "1 minuto",
        "concentration": true
      },
      "rulesReviewed": true,
      "grade": 1,
      "resolution": {
        "kind": "utility",
        "addAttributeToAttack": true,
        "addAttributeToDamage": false,
        "damageType": "bludgeoning",
        "countsAsTechnique": true,
        "criticalThreshold": 20
      },
      "variants": []
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "technique-soshark-carateca-homem-peixe",
    "name": "Soshark",
    "type": "technique",
    "img": "icons/magic/water/water-hand.webp",
    "system": {
      "identifier": "soshark",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Grande ou menor. Após acertar: Força; sucesso evita dano e agarrão. Falha: Agarrado, dano ao fim dos turnos do alvo e vantagem para o usuário contra ele; repete Força ao fim do turno.</p>",
      "grade": 4,
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "levelRequirement": 9,
      "activity": {
        "attribute": "strength",
        "activation": "powerful",
        "proficient": true,
        "powerCost": 8,
        "damageFormula": "3d6",
        "range": "Toque",
        "requirements": "Grande ou menor. Após acertar: Força; sucesso evita dano e agarrão. Falha: Agarrado, dano ao fim dos turnos do alvo e vantagem para o usuário contra ele; repete Força ao fim do turno.",
        "duration": "Até 1 minuto",
        "concentration": false
      },
      "rulesReviewed": true,
      "resolution": {
        "kind": "attack",
        "addAttributeToAttack": true,
        "addAttributeToDamage": false,
        "damageType": "bludgeoning",
        "countsAsTechnique": true,
        "criticalThreshold": 20
      },
      "variants": []
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "technique-yarinami-carateca-homem-peixe",
    "name": "Yarinami",
    "type": "technique",
    "img": "icons/magic/water/wave-water-teal.webp",
    "system": {
      "identifier": "yarinami",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Exige 3.000 litros de água a até 1,5 m; crítico 18–20; dano dobrado contra estruturas.</p>",
      "grade": 5,
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "levelRequirement": 12,
      "activity": {
        "attribute": "strength",
        "activation": "powerful",
        "proficient": true,
        "powerCost": 10,
        "damageFormula": "10d10",
        "range": "33 m em linha",
        "requirements": "Exige 3.000 litros de água a até 1,5 m; crítico 18–20; dano dobrado contra estruturas.",
        "duration": "Instantânea",
        "concentration": false
      },
      "rulesReviewed": true,
      "resolution": {
        "kind": "attack",
        "addAttributeToAttack": true,
        "addAttributeToDamage": false,
        "damageType": "slashing",
        "countsAsTechnique": true,
        "criticalThreshold": 18
      },
      "variants": []
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "auxiliary-dai-uzu-carateca-homem-peixe",
    "name": "Dai Uzu",
    "type": "auxiliary",
    "img": "icons/magic/water/vortex-water-whirlpool.webp",
    "system": {
      "identifier": "dai-uzu",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Concentração, 10 minutos, alto-mar ou grande corpo fluvial. Usuário Incapacitado sem perder esta concentração, imóvel, vulnerável a áreas, +6 CR e vantagem em salvaguardas; pode encerrar sem ação. Navios enfrentam desastre natural CD 16; criaturas fazem Força ao início dos turnos para escapar.</p>",
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "levelRequirement": 12,
      "activity": {
        "attribute": "strength",
        "activation": "bonus",
        "proficient": true,
        "powerCost": 8,
        "damageFormula": "",
        "range": "Cilindro: raio e altura 30 m",
        "requirements": "Concentração, 10 minutos, alto-mar ou grande corpo fluvial. Usuário Incapacitado sem perder esta concentração, imóvel, vulnerável a áreas, +6 CR e vantagem em salvaguardas; pode encerrar sem ação. Navios enfrentam desastre natural CD 16; criaturas fazem Força ao início dos turnos para escapar.",
        "duration": "10 minutos",
        "concentration": true
      },
      "rulesReviewed": true,
      "grade": 1,
      "resolution": {
        "kind": "utility",
        "addAttributeToAttack": true,
        "addAttributeToDamage": false,
        "damageType": "bludgeoning",
        "countsAsTechnique": true,
        "criticalThreshold": 20
      },
      "variants": []
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "technique-gyojin-karate-ogi-buraikan-carateca-homem-peixe",
    "name": "Gyojin Karate Ogi – Buraikan",
    "type": "technique",
    "img": "icons/magic/water/wave-water-explosion.webp",
    "system": {
      "identifier": "gyojin-karate-ogi-buraikan",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Constituição: Letárgico por 1 minuto, repete no fim dos turnos.</p>",
      "grade": 6,
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "levelRequirement": 16,
      "activity": {
        "attribute": "strength",
        "activation": "powerful",
        "proficient": true,
        "powerCost": 12,
        "damageFormula": "9d10",
        "range": "Toque",
        "requirements": "Constituição: Letárgico por 1 minuto, repete no fim dos turnos.",
        "duration": "Instantânea",
        "concentration": false
      },
      "rulesReviewed": true,
      "resolution": {
        "kind": "attack",
        "addAttributeToAttack": true,
        "addAttributeToDamage": false,
        "damageType": "bludgeoning",
        "countsAsTechnique": true,
        "criticalThreshold": 20
      },
      "variants": []
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "technique-gyojin-karate-ogi-onigawara-seiken-carateca-homem-peixe",
    "name": "Gyojin Karate Ogi – Onigawara Seiken",
    "type": "technique",
    "img": "icons/magic/water/water-jet-wave-blue.webp",
    "system": {
      "identifier": "gyojin-karate-ogi-onigawara-seiken",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Crítico 18–20. Alternativa: 8d10; se o alvo escolhido tiver 100 PV ou menos, morte instantânea em vez de dano.</p>",
      "grade": 7,
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "levelRequirement": 20,
      "activity": {
        "attribute": "strength",
        "activation": "powerful",
        "proficient": true,
        "powerCost": 14,
        "damageFormula": "14d10",
        "range": "Toque",
        "requirements": "Crítico 18–20. Alternativa: 8d10; se o alvo escolhido tiver 100 PV ou menos, morte instantânea em vez de dano.",
        "duration": "Instantânea",
        "concentration": false
      },
      "rulesReviewed": true,
      "resolution": {
        "kind": "attack",
        "addAttributeToAttack": true,
        "addAttributeToDamage": false,
        "damageType": "true",
        "countsAsTechnique": true,
        "criticalThreshold": 18
      },
      "variants": [
        {
          "id": "execucao",
          "name": "Alvo com 100 PV ou menos",
          "activity": {
            "attribute": "strength",
            "activation": "powerful",
            "proficient": true,
            "powerCost": 14,
            "damageFormula": "8d10",
            "range": "Toque",
            "requirements": "Crítico 18–20. Alternativa: 8d10; se o alvo escolhido tiver 100 PV ou menos, morte instantânea em vez de dano.",
            "duration": "Instantânea",
            "concentration": false
          },
          "resolution": {
            "kind": "attack",
            "addAttributeToAttack": true,
            "addAttributeToDamage": false,
            "damageType": "true",
            "countsAsTechnique": true,
            "criticalThreshold": 18
          }
        }
      ]
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "feature-gentileza-do-mar-carateca-homem-peixe-64",
    "name": "Gentileza do Mar",
    "type": "feature",
    "img": "icons/magic/water/waves-water-blue.webp",
    "system": {
      "identifier": "gentileza-do-mar",
      "levelRequirement": 15,
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "uses": {
        "value": 0,
        "max": 0,
        "recovery": "none"
      },
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "rulesReviewed": true,
      "description": "<p>A partir do 15º nível, totalmente submerso, pode reduzir o custo em PP de técnica de combate pelo grau dela, mínimo 1 PP. Em terra, 2 PC ativam o benefício por 1 minuto.</p>"
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "feature-mestre-carateca-carateca-homem-peixe-64",
    "name": "Mestre Carateca",
    "type": "feature",
    "img": "icons/magic/water/water-hand.webp",
    "system": {
      "identifier": "mestre-carateca",
      "levelRequirement": 18,
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "uses": {
        "value": 0,
        "max": 0,
        "recovery": "none"
      },
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "rulesReviewed": true,
      "description": "<p>No 18º nível, distribua 6 pontos entre atributos, respeitando limite 24, e escolha dois atributos cujo limite passa a 30.</p>"
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  },
  {
    "id": "feature-kaikyo-carateca-homem-peixe-64",
    "name": "Kaikyo",
    "type": "feature",
    "img": "icons/magic/water/vortex-water-whirlpool-blue.webp",
    "system": {
      "identifier": "kaikyo",
      "levelRequirement": 19,
      "tags": [
        "style:carateca-homem-peixe"
      ],
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "uses": {
        "value": 0,
        "max": 0,
        "recovery": "none"
      },
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "rulesReviewed": true,
      "description": "<p>A partir do 19º nível, ação bônus, uma vez por descanso curto ou longo: recebe todos os benefícios do estilo que exigem estar submerso durante 5 minutos, inclusive fora da água, e recupera 40 PP sem ultrapassar seu máximo.</p>"
    },
    "flags": {
      "oprpg-native": {
        "karateReviewed": 1
      }
    }
  }
];
