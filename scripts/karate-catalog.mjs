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
    "img": "icons/magic/water/projectile-water-wave-teal.webp",
    "system": {
      "identifier": "uchimizu",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Juntando a água presente na atmosfera, você dispara uma lança de água como um projétil de alta velocidade em uma jogada de ataque (Técnicas) à distância. Se a lança atingir a criatura, ela deve ser bem-sucedida em uma Salvaguarda de Constituição ou receberá a condição “Sangramento”.</p><p><strong>&lt;Gyojin Jujutsu – Yabusame&gt;</strong> No 6º nível, você pode usar esta Técnica como uma de 3º Grau, seu dano aumenta para 6d6 de dano Perfurante, o alcance se torna um Cone de 18 metros e custa 5 PP. Concentrando água em todo o braço, você lança dezenas de gotas d'água como projéteis em alta velocidade. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>1º Grau · 2 Pontos de Poder · Duração Instantâneo · Alcance Até 9 metros, Linha · Requisito Ação Poderosa · Dano 2d10 de dano Perfurante · Ataque Combinado Impossível.</p>",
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
        "requirements": "Ação Poderosa",
        "duration": "Instantânea",
        "concentration": false,
        "area": {
          "shape": "none"
        }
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
            "requirements": "Exige nível 6 de Carateca · Ação Poderosa",
            "duration": "Instantânea",
            "concentration": false
          },
          "resolution": {
            "kind": "save",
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
    "img": "icons/magic/water/water-drop-swirl-blue.webp",
    "system": {
      "identifier": "shizurase",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Ao ver um inimigo, dentro do alcance dessa técnica, prestes a realizar uma jogada de ataque (comum ou Técnicas), você rapidamente concentra e dispara um pequeno jato d’água contra a criatura, impondo desvantagem na jogada de ataque dele. Caso o ataque ainda acerte, o dano causado é reduzido em 2 dados (Técnicas) ou 10 pontos de dano (comum).</p><p>Técnica Auxiliar · 2 Pontos de Poder · Duração Instantâneo · Alcance Até 21 metros, Linha · Requisito Reação.</p>",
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
        "requirements": "Reação",
        "duration": "Instantânea",
        "concentration": false,
        "area": {
          "shape": "none"
        }
      },
      "rulesReviewed": true,
      "resolution": {
        "kind": "utility",
        "addAttributeToDamage": false,
        "countsAsTechnique": true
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
      "description": "<p>Uma jogada de ataque (Técnicas) corpo a corpo com um chute giratório, feito com toda a força do corpo, contra uma criatura. O impacto empurra a criatura, com categoria de tamanho Grande ou menor, para um espaço desocupado a até 6 metros de distância dela, caso ela não passe em uma Salvaguarda de Força. Durante o empurrão, se a criatura bater em um objeto ou estrutura com mais de 1,5 metro de raio, ela receberá 2d8 de dano extra.</p><p>2º Grau · 4 Pontos de Poder · Duração Instantâneo · Alcance Toque · Requisito Ação Poderosa · Dano 3d10 de dano Contundente · Ataque Combinado Possível.</p>",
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
        "requirements": "Ação Poderosa",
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
    "img": "icons/magic/water/projectile-water-rings.webp",
    "system": {
      "identifier": "samegawara-seiken",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Você realiza uma jogada de ataque (Técnicas) corpo a corpo com um soco que libera uma onda de choque através do oponente. Se o ataque for bem-sucedido, você pode atingir um inimigo adicional que esteja na mesma linha de direção do golpe, a até 9 metros de distância. Esse inimigo deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>3º Grau · 6 Pontos de Poder · Duração Instantâneo · Alcance Toque · Requisito Ação Poderosa · Dano 6d8 de dano Verdadeiro · Ataque Combinado Possível.</p>",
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
        "requirements": "Ação Poderosa",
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
      "variants": [
        {
          "id": "onda",
          "name": "Onda de choque · alvo adicional em linha · 0 PP",
          "activity": {
            "attribute": "strength",
            "activation": "other",
            "proficient": true,
            "powerCost": 0,
            "damageFormula": "6d8",
            "range": "Outro inimigo em linha a até 9 m",
            "requirements": "Após acertar Samegawara Seiken (sem ação ou PP adicional)",
            "duration": "Instantânea",
            "concentration": false,
            "area": {
              "shape": "none"
            }
          },
          "resolution": {
            "kind": "save",
            "saveAttribute": "dexterity",
            "onSave": "half",
            "damageType": "true",
            "addAttributeToDamage": false,
            "countsAsTechnique": false,
            "ignoreBudget": true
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
    "id": "auxiliary-gyojin-karate-giganteum-carateca-homem-peixe",
    "name": "Gyojin Karate - Giganteum",
    "type": "auxiliary",
    "img": "icons/magic/water/water-elemental-blue-teeth.webp",
    "system": {
      "identifier": "gyojin-karate-giganteum",
      "origin": "official",
      "contentVersion": "2.1-carateca-1",
      "source": "OP RPG — Jogador 2.1, p.64",
      "description": "<p>Por um curto período, você amplifica sua capacidade de vibrar as moléculas de água que emanam pelo seu corpo. Enquanto esta Técnica durar, você recebe as seguintes características: Suas jogadas de ataque (comum) corpo a corpo desarmado causam o dobro de dano em estruturas; Criaturas recebem desvantagem em Salvaguardas contra as Técnicas deste Estilo de Combate; Todo o dano causado a você recebe uma redução de 5 pontos.</p><p>Técnica Auxiliar · 9 Pontos de Poder · Duração Até 1 minuto, Concentração · Alcance Pessoal · Requisito Ação Bônus.</p>",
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
        "requirements": "Ação Bônus",
        "duration": "1 minuto",
        "concentration": true
      },
      "rulesReviewed": true,
      "resolution": {
        "kind": "utility",
        "addAttributeToDamage": false,
        "countsAsTechnique": true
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
      "description": "<p>Você executa uma jogada de ataque (Técnicas) corpo a corpo contra uma criatura de categoria Grande ou menor. Se o ataque for bem-sucedido, a criatura deve realizar uma Salvaguarda de Força. Em caso de falha, ela sofre o dano da Técnica e a condição “Agarrado”. Enquanto a criatura estiver agarrada, ela sofre o dano da Técnica ao final de cada um dos seus turnos, e você terá vantagem em suas jogadas de ataque (comum ou Técnicas) contra ela. O alvo agarrado pode repetir a Salvaguarda ao final de cada um dos turnos dele, encerrando a condição em caso de sucesso.</p><p>4º Grau · 8 Pontos de Poder · Duração Até 1 minuto · Alcance Toque · Requisito Ação Poderosa · Dano 3d6 de dano Contundente · Ataque Combinado Impossível.</p>",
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
        "requirements": "Ação Poderosa",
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
      "description": "<p>Você manipula a água próxima e cria uma corrente poderosa ao seu redor, liberando-a com grande velocidade e pressão em uma jogada de ataque (Técnicas) à distância. Esta onda se transforma em uma lâmina afiada que corta tudo em sua trajetória. O dano causado por essa Técnica é dobrado contra estruturas e possui uma margem de acerto crítico de 18-20. Esta Técnica só pode ser usada estando a 1,5 metro de grandes fontes de água.</p><p>5º Grau · 10 Pontos de Poder · Duração Instantâneo · Alcance Até 33 metros, Linha · Requisito 3.000 litros de água, Ação Poderosa · Dano 10d10 de dano Cortante · Ataque Combinado Possível.</p>",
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
        "requirements": "3.000 litros de água, Ação Poderosa",
        "duration": "Instantânea",
        "concentration": false,
        "area": {
          "shape": "none"
        }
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
      "source": "OP RPG — Jogador 2.1, p.65",
      "description": "<p>Você começa a nadar em alta velocidade em círculos, aumentando gradativamente sua própria velocidade a cada volta e criando um redemoinho na superfície da água que cobre uma área de até 30 metros de raio. Durante a Técnica, você ficará “Incapacitado” (não impede a concentração dessa Técnica) e não poderá se mover livremente até que ela termine ou seja desfeita (nenhuma ação necessária). Navios na área do redemoinho devem fazer um Teste de Desastre Natural CD 16 para não ficarem presos até o término da Técnica. Criaturas na área devem fazer uma Salvaguarda de Força, repetindo o teste no início de cada turno para evitar ficarem presas novamente caso sejam bem-sucedidas no teste inicial. Enquanto a Técnica durar, você fica vulnerável a ataques direcionados à área do redemoinho. No entanto, sua Classe de Resistência aumenta em +6, e você recebe vantagem em todas as Salvaguardas.</p><p>Técnica Auxiliar · 8 Pontos de Poder · Duração Até 10 minutos, Concentração · Alcance Até 30 metros de raio e 30 metros de altura, Cilindro · Requisito Estar em alto-mar ou uma grande área fluvial, Ação Bônus.</p>",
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
        "requirements": "Estar em alto-mar ou uma grande área fluvial, Ação Bônus",
        "duration": "10 minutos",
        "concentration": true
      },
      "rulesReviewed": true,
      "resolution": {
        "kind": "utility",
        "addAttributeToDamage": false,
        "countsAsTechnique": true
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
      "description": "<p>Concentrando a água da atmosfera em seu punho, você realiza uma jogada de ataque (Técnicas) corpo a corpo brutal que faz com que a água atravesse o corpo do oponente, estremecendo-o internamente. A criatura atingida deve ser bem-sucedida em uma Salvaguarda de Constituição ou receberá a condição “Letárgico”, por até 1 minuto. O alvo letárgico pode repetir a Salvaguarda ao fim de cada um de seus turnos, terminando a condição em si mesmo com um sucesso.</p><p>6º Grau · 12 Pontos de Poder · Duração Instantâneo · Alcance Toque · Requisito Ação Poderosa · Dano 9d10 de dano Contundente · Ataque Combinado Impossível.</p>",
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
        "requirements": "Ação Poderosa",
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
      "description": "<p>Uma Técnica secreta do Caratê Homem-Peixe que traz à tona uma única jogada de ataque (Técnicas) corpo a corpo, carregada de puro poder bruto e intenção assassina. Essa jogada de ataque possui uma margem de acerto crítico de 18-20.</p><p><strong>Alternativamente:</strong> Você pode escolher causar 8d10 de dano com esta Técnica. Se o alvo escolhido tiver 100 Pontos de Vida ou menos, ele morre instantaneamente, em vez de receber o dano.</p><p>7º Grau · 14 Pontos de Poder · Duração Instantâneo · Alcance Toque · Requisito Ação Poderosa · Dano 14d10 de dano Verdadeiro · Ataque Combinado Impossível.</p>",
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
        "requirements": "Ação Poderosa",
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
            "requirements": "Ação Poderosa · alvo com 100 PV ou menos morre instantaneamente",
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
