// Livro do Jogador 2.1, pp.161–169.
export const INDIVIDUALITY_CATALOG = [
  {
    "id": "personalization-amante",
    "name": "Amante",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "amante",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.162",
      "description": "<p>Você mantém um relacionamento amoroso com uma figura importante da sociedade. Por meio dessa relação, você pode recorrer a essa pessoa para obter informações ou pequenos favores, sempre com a aprovação do Narrador. Esses auxílios não são imediatos e podem levar 3d6 dias para chegar.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": "favor"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Amante · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "amante",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-ambiente-familiar",
    "name": "Ambiente Familiar",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "ambiente-familiar",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.162",
      "description": "<p>Criado em um ambiente específico, você encontra conforto e liberdade nas lembranças desse lugar. Sempre que estiver imerso nesse tipo de cenário, suas habilidades tendem a se sobressair. Escolha um ambiente que mais ressoe com seu passado — como dunas, montanhas, neve, selva, campo ou mar. Quando estiver nesse ambiente, você pode refazer qualquer rolagem do d20, escolhendo qual dos resultados utilizar. Essa característica pode ser usada até 3 vezes, e todos os usos são recuperados ao final de um descanso longo.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": [],
      "uses": {
        "value": 3,
        "max": 3,
        "recovery": "long"
      }
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": "reroll"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Ambiente Familiar · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "ambiente-familiar",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-armadura-de-musculos",
    "name": "Armadura De Músculos",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "armadura-de-musculos",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.162",
      "description": "<p>Você treina seu corpo diariamente e está mais do que preparado para suportar golpes intensos. Podendo substituir o modificador de Destreza adicionado à sua CR pelo modificador de Força. Características que permitam utilizar outro modificador para a CR, como “Defesa Aprimorada”, caso nenhum deles seja o modificador de Força, você pode optar por substituí-lo pelo modificador de Força.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Armadura De Músculos · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "armadura-de-musculos",
              "parameters": [],
              "rules": [
                {
                  "kind": "defenseAttributeReplacement",
                  "key": "dexterity",
                  "amount": 0,
                  "scale": "fixed",
                  "condition": {}
                }
              ]
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-beleza-natural",
    "name": "Beleza Natural",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "beleza-natural",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.162",
      "description": "<p>O personagem nasceu com uma beleza exuberante. Mesmo sem qualquer preparo, ele já é bonito o suficiente para chamar atenção e conquistar admiradores. O preconceito severo é reduzido para medíocre e o medíocre para débil. Não é possível reduzir o preconceito débil com essa individualidade.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Beleza Natural · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "beleza-natural",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-bom-senso",
    "name": "Bom Senso",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "bom-senso",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.162",
      "description": "<p>Pessoas podem ter atitudes estúpidas, mas você não é uma delas. Todas as vezes que o personagem for fazer alguma coisa obviamente idiota, o Narrador pode dizer que ele pretende fazer uma burrice, evitando um desfecho desagradável.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Bom Senso · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "bom-senso",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-chefe",
    "name": "Chefe",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "chefe",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.162",
      "description": "<p>Você impõe respeito naturalmente — seja por já ter feito parte de uma organização criminosa respeitada, como a máfia, por aparentar grande força ou simplesmente por manter uma postura firme e inabalável. Uma vez por dia, desde que esteja fora de um encontro de combate, você pode tentar usar esta característica ao causar dano pela primeira vez a uma única criatura. Esse dano não pode ser causado por meio de uma Técnica. Faça um Teste de Atributo de Presença (Intimidação) CD 16. Independentemente do resultado do teste, você não poderá tentar usar esta característica novamente até o término de um descanso longo. Em caso de sucesso, o dano não desencadeia uma retaliação hostil nem inicia um combate, e você recebe vantagem em Testes de Atributo de Presença contra essa criatura até o final do dia.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": [],
      "uses": {
        "value": 1,
        "max": 1,
        "recovery": "long"
      }
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": "chief"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Chefe · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "chefe",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-corpo-fechado",
    "name": "Corpo Fechado",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "corpo-fechado",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.162",
      "description": "<p>Sua pele parece de aço e, por mais que esteja ferido, raramente você demonstra sinais de lesões e cortes, sendo difícil até mesmo sangrar quando cortado. Quando fizer Salvaguardas contra as condições “Sangramento” e “Queimado”, você pode tornar uma falha em um sucesso. Essa característica pode ser usada uma quantidade de vezes igual ao seu Bônus de Proficiência e você recupera todos os seus usos ao término de um descanso longo.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": [],
      "uses": {
        "value": 2,
        "max": 2,
        "recovery": "long"
      }
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": "save-success"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Corpo Fechado · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "corpo-fechado",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-corpo-vigoroso",
    "name": "Corpo Vigoroso",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "corpo-vigoroso",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.162",
      "description": "<p>Você nasceu com um corpo muito saudável. Suas feridas se curam mais rapidamente, e você é capaz de suportar uma quantidade incrível de esforço. Sempre que passar de nível e rolar seu Dado de Vida para aumentar seu valor máximo de Pontos de Vida, role-o novamente e escolha o maior dos dois resultados. Ao terminar um descanso curto, você recebe 1 Dado de Vida adicional para ser utilizado. Caso não possua mais Dados de Vida disponíveis, você recupera pelo menos 1 Dado de Vida ao concluir o descanso curto.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Corpo Vigoroso · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "corpo-vigoroso",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-determinacao",
    "name": "Determinação",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "determinacao",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.162",
      "description": "<p>Você é movido por uma vontade inabalável de alcançar seus sonhos. Seus objetivos podem mudar ao longo da história, mas nada é capaz de quebrar sua fé ou desanimá-lo de seguir em frente. Esta característica concede 10 Pontos de Determinação, que podem ser gastos para aumentar o valor final de Testes de Atributo ou Salvaguardas diretamente relacionados às suas ambições (acordados previamente com o Narrador). Cada ponto gasto adiciona +1 ao resultado do teste. Os pontos gastos são perdidos e recuperados apenas ao término de um descanso longo.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": [],
      "uses": {
        "value": 10,
        "max": 10,
        "recovery": "long"
      }
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": "determination"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Determinação · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "determinacao",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-disciplinado",
    "name": "Disciplinado",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "disciplinado",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.162",
      "description": "<p>Dia após dia, você se dedica incansavelmente aos seus treinamentos, buscando aperfeiçoamento físico e mental. Seu comprometimento é evidenciado pela rotina rigorosa, destacando-se pela determinação em alcançar a excelência. O treino transcende a prática, tornando-se uma paixão e estilo de vida. A cada nível par de personagem, você recebe 1 Ponto de Treinamento.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Disciplinado · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "disciplinado",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-equilibrio-perfeito",
    "name": "Equilíbrio Perfeito",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "equilibrio-perfeito",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.162",
      "description": "<p>O personagem é capaz de se manter em pé mesmo sob tremores intensos ou em superfícies extremamente estreitas, como cordas esticadas, saliências, mastros, galhos de árvores ou estruturas instáveis semelhantes. Além disso, sempre que realizar uma Salvaguarda para evitar ser derrubado ou perder o equilíbrio, você faz o teste com vantagem.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Equilíbrio Perfeito · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "equilibrio-perfeito",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-forasteiro",
    "name": "Forasteiro",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "forasteiro",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.163",
      "description": "<p>Você veio de um local conhecido por poucos, mesmo se fosse das ilhas do céu, seria de um local oculto para seus habitantes, com suas próprias culturas e heranças. Dessa forma, você traz consigo itens misteriosos. Escolha entre uma “Planta Mãe”, um conjunto de dials aleatórios (3 dials cotidianos, 2 dials bélicos e 1 dial restrito), ou um “Clima-Tact”. Todos os itens presentes no Capítulo 2 do Guia do Narrador.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Forasteiro · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "forasteiro",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-indomavel",
    "name": "Indomável",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "indomavel",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.163",
      "description": "<p>O personagem possui uma reação quase bestial sempre que alguém tenta subjugá-lo, seja por meio de correntes, agarrões, algemas ou habilidades especiais. Sempre que estiver restrito de qualquer forma, você dobra o seu modificador de Força nos Testes de Atributo para se libertar. Além disso, enquanto estiver agarrado, você causa 1 dado de dano adicional em jogadas de ataque (comum).</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Indomável · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "indomavel",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-instintos-animais",
    "name": "Instintos Animais",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "instintos-animais",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.163",
      "description": "<p>Talvez você tenha crescido em uma cultura tribal, vivido entre animais, enfrentado inúmeras feras ao longo da vida ou simplesmente nascido assim. O fato é que seus instintos de sobrevivência são extremamente aguçados, fazendo com que você se comporte, em muitos aspectos, como um animal atento ao ambiente. Sempre que uma criatura considerada inimiga estiver dentro do seu campo de visão, você pode realizar um Teste de Atributo de Vontade (Intuição) CD 15 para avaliar se ela representa uma ameaça significativa. Além disso, sempre que uma criatura tiver a intenção de atacá-lo e estiver a até 18 metros de distância, você percebe essa hostilidade instintivamente e consegue identificar a localização da criatura.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Instintos Animais · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "instintos-animais",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-integrante-fantasma",
    "name": "Integrante Fantasma",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "integrante-fantasma",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.163",
      "description": "<p>Você tem uma presença sutil e calma, sempre surpreendendo os outros com sua personalidade quase fantasmagórica, tornando-se praticamente invisível em situações sociais. Desde que não esteja interagindo diretamente com alguma situação ou participando de um combate, você pode se inserir em qualquer interação que esteja acontecendo a até 1 km da sua última localização, como se estivesse presente desde o início. Essa interação deve envolver, originalmente, os outros jogadores da mesa, e você pode se inserir nela mesmo que o Narrador não estivesse ciente previamente de sua presença.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Integrante Fantasma · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "integrante-fantasma",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-ma-fama",
    "name": "Má Fama",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "ma-fama",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.163",
      "description": "<p>Você possui uma infâmia notória. Seja por falhas em missões cruciais, derrotas públicas, ou por ser um ex-criminoso em processo de reabilitação. Sua reputação é marcada por uma falta de confiança generalizada, com suspeitas consideráveis sobre suas ações, quer sejam merecidas ou não. Você pode definir uma alcunha inicial para o seu personagem (com aprovação do Narrador) e, mesmo quando derrotado, seus inimigos evitam tirar sua vida, seja por conta de estarem procurando por você no submundo ou para reivindicar alguma recompensa.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Má Fama · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "ma-fama",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-metabolismo-anormal",
    "name": "Metabolismo Anormal",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "metabolismo-anormal",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.163",
      "description": "<p>Você possui um estômago monstruoso, que parece não ter fundo, a ponto de sua barriga poder chegar a até duas vezes o tamanho normal. Além disso, ao consumir grandes quantidades de comida, você pode optar por passar 1 minuto sob a condição “Paralisado” para digerir completamente os alimentos. Ao final desse processo, seu corpo retorna ao estado normal e você recupera 1 PV para cada refeição ingerida. Recomenda-se que cada refeição possua propriedades equivalentes a uma refeição aristocrática, conforme descrito no Capítulo 8, considerando peso e valor.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": "meal"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Metabolismo Anormal · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "metabolismo-anormal",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-rotina-tranquila",
    "name": "Rotina Tranquila",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "rotina-tranquila",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.163",
      "description": "<p>Você se sente mais confortável quando segue hábitos simples e previsíveis, como acordar cedo, organizar seus pertences ou realizar pequenas tarefas diárias sempre da mesma forma. Essa constância te acalma e ajuda a manter o foco. Sempre que iniciar um dia após um descanso longo completo, você pode escolher uma única jogada de d20 feita fora de combate para rolar duas vezes e escolher o melhor resultado. Essa jogada deve representar uma ação rotineira ou cotidiana (como construir algo, navegar, negociar compras, investigar locais e etc.). Essa característica não pode ser usada em situações de urgência, perseguições, combates ou eventos claramente caóticos, a critério do Narrador.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": [],
      "uses": {
        "value": 1,
        "max": 1,
        "recovery": "long"
      }
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": "routine"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Rotina Tranquila · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "rotina-tranquila",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-sono-seguro",
    "name": "Sono Seguro",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "sono-seguro",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.163",
      "description": "<p>Você é capaz de descansar sem jamais baixar completamente a guarda. Mesmo nos estados mais profundos de sono, seus sentidos permanecem parcialmente atentos, permitindo perceber conversas, aproximações suspeitas ou ataques iminentes — e reagir a tempo. Para todos os efeitos de regras, enquanto estiver dormindo, você é considerado consciente. Você pode escolher acordar a qualquer momento e pode realizar Testes de Atributo e Salvaguardas normalmente.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Sono Seguro · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "sono-seguro",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-tesouro-precioso",
    "name": "Tesouro Precioso",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "tesouro-precioso",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.163",
      "description": "<p>Você possui um objeto, à sua escolha, que precisa proteger a qualquer custo. Para você, ele representa algo tão valioso quanto a própria vida. Pode ser um chapéu confiado por seu salvador, a espada de uma amiga falecida ou um mapa de um tesouro submerso. O objeto não pode ter grande valor monetário e deve ser aprovado pelo Narrador. Enquanto estiver carregando seu tesouro, ao falhar em uma Salvaguarda, você pode optar por receber ou aumentar 1 Nível de Exaustão e transformar a falha em um sucesso. Essa capacidade é recuperada ao término de um descanso longo. Caso veja seu tesouro sendo danificado, você deve realizar uma Salvaguarda de Vontade CD 18. Em caso de falha, você recebe a condição “Atordoado” até o final do seu próximo turno. Se o seu tesouro for destruído ou desaparecer, você recebe a condição “Letárgico” por 2d6 meses. Essa penalidade é considerada um Defeito Suave.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:soft"
      ],
      "rules": [],
      "uses": {
        "value": 1,
        "max": 1,
        "recovery": "long"
      }
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "soft",
          "slots": 1,
          "action": "treasure"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Tesouro Precioso · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "tesouro-precioso",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-alter-ego-heroico",
    "name": "Álter Ego Heroico",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "alter-ego-heroico",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.164",
      "description": "<p>Você possui uma identidade secreta, à sua escolha, que pode ser invocada sempre que estiver em perigo, desde que tenha seus trajes de herói em mãos. Enquanto estiver vestido como herói, deve proteger sua verdadeira identidade de todos. Durante até 5 minutos, enquanto estiver vestido de herói, você recebe vantagem em jogadas para determinar sua iniciativa. Caso seja o último na ordem de iniciativa, passa automaticamente a ser o primeiro. Além disso, ignora quaisquer efeitos negativos dos seus defeitos. Essa característica não poderá ser usada novamente até o término de um descanso longo.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:medium"
      ],
      "rules": [],
      "uses": {
        "value": 1,
        "max": 1,
        "recovery": "long"
      }
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "medium",
          "slots": 3,
          "action": "hero"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Álter Ego Heroico · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "alter-ego-heroico",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-aparencia-inofensiva",
    "name": "Aparência Inofensiva",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "aparencia-inofensiva",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.164",
      "description": "<p>Por algum motivo você não parece perigoso, talvez seja muito pequeno, pareça fraco ou velho (você escolhe o motivo). Fazendo com que seja mais fácil pegar oponentes desprevenidos. O truque não funciona com ninguém que já tenha visto você lutar, e também não engana duas vezes a mesma pessoa. Você recebe +5 para acertar alguém que não desconfie de você, usando esta individualidade. Consegue diminuir o preconceito em 1 nível. Porém, você recebe -5 em Testes de Atributo de Presença (Intimidação).</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "medium",
          "slots": 3,
          "action": "harmless"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Aparência Inofensiva · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "aparencia-inofensiva",
              "parameters": [],
              "rules": [
                {
                  "kind": "skill",
                  "key": "intimidation",
                  "amount": -5,
                  "scale": "fixed",
                  "condition": {}
                }
              ]
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-ator",
    "name": "Ator",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "ator",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.164",
      "description": "<p>Você é a personificação de qualquer papel que decidir assumir, demonstrando extrema confiança e domínio em sua interpretação. Ao realizar um Teste de Atributo de Presença (Atuação), você obtém sucesso automático no primeiro teste. No segundo teste, você realiza a rolagem com vantagem e, no terceiro teste, recebe um bônus adicional de +2. Essa característica se aplica individualmente a cada criatura. Após utilizar os três benefícios contra uma mesma pessoa, a característica só poderá ser utilizada novamente contra ela após um intervalo de 24 horas.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "medium",
          "slots": 3,
          "action": "actor"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Ator · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "ator",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-aura-assassina",
    "name": "Aura Assassina",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "aura-assassina",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.164",
      "description": "<p>Você emana uma presença intimidadora, que não está relacionada à sua aparência física, seja por ter enfrentado inúmeras situações mortais ou por guardar uma intensa fúria dentro de si. Enquanto estiver com todos os seus Pontos de Vida, a primeira jogada de ataque (comum) realizada contra você durante um encontro de combate é feita com desvantagem.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "medium",
          "slots": 3,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Aura Assassina · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "aura-assassina",
              "parameters": [],
              "rules": [
                {
                  "kind": "incomingCommonDisadvantage",
                  "key": "",
                  "amount": 1,
                  "scale": "fixed",
                  "condition": {}
                }
              ]
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-estudioso",
    "name": "Estudioso",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "estudioso",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.164",
      "description": "<p>Desde a infância, você nutriu uma profunda admiração pelo caminho acadêmico, dedicando considerável parte do seu tempo aos estudos formais. Você recebe o dobro do seu Bônus de Proficiência em uma perícia em que você já seja proficiente. Escolha entre “História”, “Investigação”, “Medicina”, “Natureza” ou “Sobrevivência”.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "medium",
          "slots": 3,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Estudioso · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "estudioso",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-fisico-perfeito",
    "name": "Físico Perfeito",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "fisico-perfeito",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.164",
      "description": "<p>Seu corpo está sempre bem cuidado e tem a capacidade assustadora de se recuperar de ferimentos e esforços mais leves em poucos minutos. O descanso curto, para você, tem uma duração mínima de 15 minutos.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "medium",
          "slots": 3,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Físico Perfeito · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "fisico-perfeito",
              "parameters": [],
              "rules": [
                {
                  "kind": "shortRestMinutes",
                  "key": "",
                  "amount": 15,
                  "scale": "fixed",
                  "condition": {}
                }
              ]
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-negativo",
    "name": "Negativo",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "negativo",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.164",
      "description": "<p>Você é naturalmente negativo, sempre pessimista e esperando o pior. Quando algo dá errado, você simplesmente aceita a situação. Por definição, nada que alguém faça ou diga, nem mesmo habilidades de Akuma no Mi, pode deixá-lo mais deprimido ou desmotivado, pois não há como ficar pior do que você já é. Você é imune às condições “Empoderado”, “Enfeitiçado”, “Enfurecido”, “Letárgico” e “Sonolento”.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "medium",
          "slots": 3,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Negativo · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "negativo",
              "parameters": [],
              "rules": [
                {
                  "kind": "conditionImmunity",
                  "key": "empowered",
                  "amount": 1,
                  "scale": "fixed",
                  "condition": {}
                },
                {
                  "kind": "conditionImmunity",
                  "key": "charmed",
                  "amount": 1,
                  "scale": "fixed",
                  "condition": {}
                },
                {
                  "kind": "conditionImmunity",
                  "key": "enraged",
                  "amount": 1,
                  "scale": "fixed",
                  "condition": {}
                },
                {
                  "kind": "conditionImmunity",
                  "key": "lethargic",
                  "amount": 1,
                  "scale": "fixed",
                  "condition": {}
                },
                {
                  "kind": "conditionImmunity",
                  "key": "sleepy",
                  "amount": 1,
                  "scale": "fixed",
                  "condition": {}
                }
              ]
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-vocacao",
    "name": "Vocação",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "vocacao",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.164",
      "description": "<p>Você sente que nasceu para realizar algo específico na vida. Isso pode estar diretamente ligado à sua profissão — como exercer a medicina ou a carpintaria — ou a uma atividade artística, intelectual ou pessoal, como pintar um quadro, compor uma música ou concluir uma grande obra (sempre com aprovação do Narrador). Ao concluir uma dessas tarefas significativas, você se sente plenamente realizado e pode escolher um dos benefícios abaixo: Recuperar 1 Nível de Exaustão; Recuperar Pontos de Vida em um valor igual a 3 vezes o seu nível de personagem; Recuperar Pontos de Poder em um valor igual ao seu nível de personagem. Os benefícios dessa característica só podem ser obtidos novamente após 7 dias.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "medium",
          "slots": 3,
          "action": "vocation"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Vocação · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "vocacao",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-ambicao-do-rei",
    "name": "Ambição Do Rei",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "ambicao-do-rei",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.165",
      "description": "<p>Você tem uma ambição grandiosa e inabalável, acompanhada de uma força de vontade que transcende limites. Em situações de grande estresse, você é capaz de manifestar uma aura misteriosa. Você se torna capaz de manifestar o Haki do Rei, no estágio “Inexperiente”, respeitando todas as regras do Capítulo 7. Essa individualidade só está disponível com a aprovação do Narrador.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "strong",
          "slots": 4,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Ambição Do Rei · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "ambicao-do-rei",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-grande-planejador",
    "name": "Grande Planejador",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "grande-planejador",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.165",
      "description": "<p>Você possui grande habilidade para arquitetar planos complexos e alcançar seus objetivos sem precisar se envolver diretamente. Sempre que tiver um objetivo claro e específico para provocar um evento — como a explosão de uma bomba em determinada ilha, um apagão elétrico em uma cidade, forçar o encontro de dois piratas inimigos poderosos, roubar a chuva de um país, entre outros — você pode apresentar o plano ao Narrador. O Narrador determinará a quantidade de semanas necessárias para que o plano seja executado. A cada semana, você deve dedicar 1 dia inteiro exclusivamente à coordenação do plano e gastar 1d10 × ฿ 200.000, representando custos com subornos, contratações, logística, informações e articulações nos bastidores. Caso o plano envolva um evento contínuo que precise ser mantido por várias semanas, esses custos e a dedicação semanal permanecem até que o evento seja encerrado ou interrompido. Mesmo sem se envolver diretamente, em planos particularmente complexos, o Narrador pode determinar que suas ações foram rastreadas ou que seus planos foram frustrados por fatores externos, como a intervenção de terceiros, mudanças climáticas, agentes políticos, traições internas ou até mesmo a própria má sorte.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "strong",
          "slots": 4,
          "action": "planner"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Grande Planejador · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "grande-planejador",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-haki-da-observacao-inato",
    "name": "Haki Da Observação Inato",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "haki-da-observacao-inato",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.165",
      "description": "<p>Você nasceu com grande talento para o Haki da Observação. Fora de batalha, você pode usar as características “Perceber Emoções”, “Perceber Presença” e “Perceber Desafio” do Haki da Observação. Ao escolher esta individualidade, o Haki da Observação será automaticamente seu Haki principal e ao adquirir controle sobre o Haki da Observação você recebe 5 Pontos de Ambição.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "strong",
          "slots": 4,
          "action": "innate"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Haki Da Observação Inato · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "haki-da-observacao-inato",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-pau-para-toda-obra",
    "name": "Pau-Para-Toda-Obra",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "pau-para-toda-obra",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.165",
      "description": "<p>Ao longo da sua vida, você se dedicou a aprender mais, transitando por diferentes áreas de conhecimento e desenvolvendo habilidades variadas. Essa característica permite que você crie seu personagem com duas profissões, em vez de apenas uma. Você recebe todos os benefícios iniciais de ambas, exceto as proficiências em perícias e ferramentas: só recebendo esses benefícios de apenas uma das profissões iniciais.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "strong",
          "slots": 4,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Pau-Para-Toda-Obra · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "pau-para-toda-obra",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-recuperacao-espantosa",
    "name": "Recuperação Espantosa",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "recuperacao-espantosa",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.165",
      "description": "<p>O personagem possui uma recuperação fora do normal, seja para dores ou para fadiga. Enquanto uma pessoa comum estaria de cama por dias, recuperando-se de uma batalha, você já está ativo e pronto para a próxima. O descanso longo, para você, tem uma duração mínima de 4 horas ou você pode optar por descansar 8 horas e recuperar 1 Nível de Exaustão adicional. Essa característica não acumula com outras que façam você recuperar Níveis de Exaustão, recuperando, no máximo, 1 Nível de Exaustão extra por descanso longo.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "strong",
          "slots": 4,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Recuperação Espantosa · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "recuperacao-espantosa",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-voz-de-todas-as-coisas",
    "name": "Voz De Todas As Coisas",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "voz-de-todas-as-coisas",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.165",
      "description": "<p>Você nasceu com um poder de características únicas e muito misterioso. Em algumas situações, você é capaz de ouvir a “voz” de qualquer ser vivo e até objetos inanimados. Esse poder não necessariamente permite que você consiga se comunicar com outros seres vivos. Ao ver um objeto misterioso, textos indecifráveis ou animais raros, o Narrador pode solicitar que você faça um Teste de Atributo de Vontade (Sobrenatural), com CD determinada por ele. Ao ser bem-sucedido, você ainda não será capaz de ler ou entender, mas você consegue receber os sentimentos que queriam ser passados.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "strong",
          "slots": 4,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Voz De Todas As Coisas · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "voz-de-todas-as-coisas",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-zona",
    "name": "Zona",
    "type": "personalization",
    "img": "icons/skills/social/diplomacy-handshake.webp",
    "system": {
      "identifier": "zona",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.165",
      "description": "<p>Ao obter um 20 natural em uma rolagem do d20, durante 1 minuto, você entra em um estado intenso de foco e empolgação que toma conta do seu ser, trazendo uma sensação de euforia absoluta. Enquanto estiver nesse estado, você ignora completamente os efeitos de Níveis de Exaustão e pode manter simultaneamente mais de uma característica que exija concentração, sem a necessidade de testes para mantê-las. Essa característica não poderá ser usada novamente até o término de um descanso longo.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "singularity:strong"
      ],
      "rules": [],
      "uses": {
        "value": 1,
        "max": 1,
        "recovery": "long"
      }
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "singularity",
          "tier": "strong",
          "slots": 4,
          "action": "zone"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Zona · benefícios",
        "img": "icons/skills/social/diplomacy-handshake.webp",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "singularity",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "zona",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-casamento-marcado",
    "name": "Casamento Marcado",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "casamento-marcado",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.166",
      "description": "<p>Você fez parte de uma família ou organização poderosa que sempre o tratou como alguém descartável. Como resultado, foi prometido como agrado, moeda de troca ou até mesmo oferecido como escravo, cônjuge político para unir famílias do submundo, fortalecer alianças ou ampliar o poder dessa organização. Para garantir que o acordo seja cumprido, seus antigos aliados usam seus contatos para intensificar a perseguição à sua tripulação: a Marinha aumenta a vigilância, grandes piratas são incentivados por recompensas. Enquanto você não se apresentar voluntariamente a essa organização, sempre que passar um dia viajando de navio ou ao adentrar uma nova ilha ou localidade, deve realizar um Teste de Atributo de Vontade (Sorte) CD 18. Em caso de falha, você encontra emissários hostis preparados para capturá-lo ou forçá-lo a cumprir o acordo.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": "marriage"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Casamento Marcado · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "casamento-marcado",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-chantagem",
    "name": "Chantagem",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "chantagem",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.166",
      "description": "<p>Alguém de grande influência tem um segredo seu, um objeto importante ou mantém como refém uma pessoa muito preciosa para você (deve ser previamente combinado com o Narrador). De tempos em tempos, emissários dessa pessoa surgem para instruí-lo a cumprir demandas, as quais podem acarretar sérios perigos ou entrar em conflito com seus princípios.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Chantagem · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "chantagem",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-churriado",
    "name": "Churriado",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "churriado",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.166",
      "description": "<p>Você tem muitos pontos positivos, mas a força física certamente não é uma delas, e por mais que você invista seu tempo em treinar seu corpo, o resultado vai acabar sendo só uma aparência melhor. Você tem desvantagem em qualquer Teste de Atributo ou Salvaguarda de Força.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Churriado · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "churriado",
              "parameters": [],
              "rules": [
                {
                  "kind": "attributeDisadvantage",
                  "key": "strength",
                  "amount": 1,
                  "scale": "fixed",
                  "condition": {}
                },
                {
                  "kind": "saveDisadvantage",
                  "key": "strength",
                  "amount": 1,
                  "scale": "fixed",
                  "condition": {}
                }
              ]
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-dupla-personalidade",
    "name": "Dupla Personalidade",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "dupla-personalidade",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.166",
      "description": "<p>Sua mente abriga duas personalidades distintas, com valores, comportamentos ou objetivos conflitantes. A troca entre elas pode ser sutil ou abrupta, mas nunca passa despercebida para quem convive com você por tempo suficiente. No início de cada dia, ou sempre que você falhar em uma Salvaguarda de Vontade CD 15 em uma situação de estresse intenso (humilhação, medo extremo, dor emocional, perigo iminente), o Narrador pode determinar qual personalidade assume o controle. Enquanto a personalidade secundária estiver ativa: O Narrador pode impor decisões, falas ou atitudes coerentes com essa personalidade; Você sofre desvantagem em todas as perícias que for proficiente; Você falha automaticamente em Salvaguardas de Sabedoria e Vontade (ignorando sucessos automáticos). A personalidade original retorna automaticamente após um descanso longo ou quando um evento marcante ocorre (definido pelo Narrador).</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": "personality"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Dupla Personalidade · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "dupla-personalidade",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-falta-de-higiene",
    "name": "Falta De Higiene",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "falta-de-higiene",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.166",
      "description": "<p>Você foge da água como se ela fosse um veneno. Sua aversão a banhos frequentes e à limpeza em geral afeta negativamente a forma como as pessoas o veem e interagem com você. Você falha automaticamente em Testes de Atributo de Presença (Persuasão), ignorando sucessos automáticos.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Falta De Higiene · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "falta-de-higiene",
              "parameters": [],
              "rules": [
                {
                  "kind": "skillFailure",
                  "key": "persuasion",
                  "amount": 1,
                  "scale": "fixed",
                  "condition": {}
                }
              ]
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-falta-de-sorte",
    "name": "Falta De Sorte",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "falta-de-sorte",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.166",
      "description": "<p>A vida parece sempre rir da sua cara, não importa o quanto você tente e se prepare, alguma coisa dará errado. Uma vez por dia, o Narrador pode transformar uma rolagem bem-sucedida em uma falha, essa rolagem pode ser sua ou de qualquer outro, desde que seja para atrapalhar sua vida.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": [],
      "uses": {
        "value": 1,
        "max": 1,
        "recovery": "day"
      }
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": "bad-luck"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Falta De Sorte · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "falta-de-sorte",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-hipocondriaco",
    "name": "Hipocondríaco",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "hipocondriaco",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.166",
      "description": "<p>Ao ouvir alguém mencionar uma doença desconhecida — mesmo que ela não exista — você entra em estado de alerta extremo. Caso falhe em uma Salvaguarda de Constituição CD 16, após o próximo descanso longo você passa a sentir sintomas psicossomáticos dessa doença por 1d4 dias.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": "hypochondria"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Hipocondríaco · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "hipocondriaco",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-medroso",
    "name": "Medroso",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "medroso",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.166",
      "description": "<p>O medo é seu companheiro constante, qualquer coisa possivelmente assustadora o impressiona e faz com que esbugalhe os olhos e grite, mesmo que você seja capaz de fazer o mesmo ou até superar ou que a criatura seja mais fraca que você. Você é sempre o último nas ordens de iniciativa. Caso alguma outra criatura tenha esta individualidade, o Narrador decide quem irá primeiro.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Medroso · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "medroso",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-monstruoso",
    "name": "Monstruoso",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "monstruoso",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.166",
      "description": "<p>Sua aparência é repulsiva, assustadora ou profundamente desconfortável para padrões sociais comuns. Circular livremente entre pessoas é sempre um risco. Você recebe 1 nível de Preconceito (ou aumenta em 1 nível, caso já possua). Essa monstruosidade pode ser parcialmente ocultada com roupas adequadas, capas ou máscaras, a critério do Narrador.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Monstruoso · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "monstruoso",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-mudo",
    "name": "Mudo",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "mudo",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.166",
      "description": "<p>Você é incapaz de produzir fala. Para se comunicar, precisa recorrer a gestos, escrita, linguagem de sinais ou outros meios alternativos. Você falha automaticamente em Testes de Atributo que dependam diretamente da fala (ignorando sucessos automáticos).</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Mudo · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "mudo",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-narcisista",
    "name": "Narcisista",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "narcisista",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.167",
      "description": "<p>Você ama a si mesmo e dedica grande atenção à própria aparência. Sua autoconfiança depende diretamente de se sentir belo, limpo e admirável. Sempre que estiver sujo, desalinhado ou com a aparência comprometida, todos os seus Testes de Atributo sofrem -3 de penalidade.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": "narcissist"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Narcisista · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "narcisista",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-orgulho-cego",
    "name": "Orgulho Cego",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "orgulho-cego",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.167",
      "description": "<p>Você é incapaz de ignorar provocações e insultos de qualquer tipo direcionados a você, seus companheiros ou entes queridos, independentemente do quão a situação seja inapropriada para isso. Você falha automaticamente em testes contra Provocação e não pode ser acalmado (ignorando sucessos automáticos).</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Orgulho Cego · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "orgulho-cego",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-rosto-debochado",
    "name": "Rosto Debochado",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "rosto-debochado",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.167",
      "description": "<p>Sua aparência inspira antipatia e transmite a impressão constante de deboche, como se você estivesse sempre zombando de todos ao seu redor. Sempre que um encontro se inicia e não houver diferença relevante para as criaturas inimigas na escolha de alvos, elas optarão por atacar você. Seu rosto também desperta irritação na Marinha, que se recusa a conceder grandes recompensas por seus feitos. Dessa forma, a cada atualização de recompensa, o valor do seu cartaz aumenta em, no máximo, 1.000 Bellys.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Rosto Debochado · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "rosto-debochado",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-sedutor-incorrigivel",
    "name": "Sedutor Incorrigível",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "sedutor-incorrigivel",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.167",
      "description": "<p>Você sente um impulso constante de tentar seduzir qualquer pessoa que se encaixe em seus critérios de interesse, mesmo em situações inadequadas. Enquanto estiver na presença direta de alguém por quem sente atração, você não pode manter concentração para sustentar Técnicas ou características.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": "seducer"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Sedutor Incorrigível · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "sedutor-incorrigivel",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-senso-de-direcao-ruim",
    "name": "Senso De Direção Ruim",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "senso-de-direcao-ruim",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.167",
      "description": "<p>Você é tão ruim com senso de direção que pode se perder em um corredor sem portas ou janelas e não importa se seus amigos estiverem de olho em você, no primeiro deslize, você pode sumir da vista deles, como mágica. Sempre que você não estiver em um encontro e se deslocar de um lugar para o outro, andando ou correndo, você deve jogar um d6. Em um resultado 3 ou menor, você se perde e pode parar a até 500 metros de distância do ponto de partida. Caso você esteja acompanhado, você pode jogar o d6 duas vezes e escolher o resultado.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": "direction"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Senso De Direção Ruim · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "senso-de-direcao-ruim",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-sinceridade-excessiva",
    "name": "Sinceridade Excessiva",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "sinceridade-excessiva",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.167",
      "description": "<p>Você é incapaz de mentir, seja por valores morais ou simplesmente dificuldade em ocultar a verdade. E por mais que você se esforce para contar uma mentira, sempre será óbvio que não se trata da verdade. Você falha automaticamente em Testes de Atributo de Presença (Enganação), ignorando sucessos automáticos.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Sinceridade Excessiva · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "sinceridade-excessiva",
              "parameters": [],
              "rules": [
                {
                  "kind": "skillFailure",
                  "key": "deception",
                  "amount": 1,
                  "scale": "fixed",
                  "condition": {}
                }
              ]
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-vicio",
    "name": "Vício",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "vicio",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.167",
      "description": "<p>Você é dependente de uma substância específica, como álcool, nicotina, açúcar, drogas, determinados alimentos ou compostos similares. Sempre que ficar sem consumir essa substância, os efeitos da abstinência se acumulam da seguinte forma: 1 Dia Sem Consumo: você recebe desvantagem nas jogadas para determinar a iniciativa. 2 Dias Sem Consumo: você não recebe nenhum benefício ao finalizar descansos curtos. A Partir do 3º Dia: para cada dia adicional sem consumir a substância, você perde 1 Ponto de Poder do seu valor máximo. Todos os efeitos negativos da abstinência, incluindo a redução dos Pontos de Poder máximos, são removidos após a conclusão de um descanso longo, desde que o vício tenha sido satisfeito antes desse descanso.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": "addiction"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Vício · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "vicio",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-voz-fina",
    "name": "Voz Fina",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "voz-fina",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.167",
      "description": "<p>Você possui uma voz tão fina que chega a ser engraçada, e não importa o quanto tente engrossar ou disfarçar. Também não importa o seu tamanho ou aparência; nada impede que quem ouça sua voz a ache engraçada. Você falha automaticamente em Testes de Atributo de Presença (Intimidação), ignorando sucessos automáticos.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Voz Fina · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "voz-fina",
              "parameters": [],
              "rules": [
                {
                  "kind": "skillFailure",
                  "key": "intimidation",
                  "amount": 1,
                  "scale": "fixed",
                  "condition": {}
                }
              ]
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-teimoso",
    "name": "Teimoso",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "teimoso",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.167",
      "description": "<p>Depois de tomar uma decisão ou concordar com um plano, você se apega a ele de forma absoluta. Mudar de ideia é visto como fraqueza. Sempre que você recuar ou alterar uma decisão previamente tomada, perde 1 ponto de atributo de Vontade. Cada ponto perdido é recuperado após 1d4 semanas.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": "stubborn"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Teimoso · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "teimoso",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-trapalhao",
    "name": "Trapalhão",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "trapalhao",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.167",
      "description": "<p>Sempre que você se move, sai esbarrando em tudo pela sua frente ou tropeça no nada, não consegue carregar qualquer coisa sem que tudo acabe no chão. Ao realizar uma falha crítica em uma jogada de ataque (comum), você não só erra o golpe como também desencadeia um dos seguintes efeitos, de acordo com o Narrador: Acerta a si mesmo ou um aliado próximo, causando até 5 pontos de dano na criatura; Deixa a arma cair no chão; Tropeça e recebe a condição “Caído”.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:soft"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "soft",
          "slots": 1,
          "action": "clumsy"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Trapalhão · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "trapalhao",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-coracao-mole",
    "name": "Coração Mole",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "coracao-mole",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.168",
      "description": "<p>Você não aguenta ver os outros sofrerem e evita qualquer situação que implique em causar dor física ou emocional em alguém que não mereça ou não possa se defender. Suas jogadas de ataque (comum ou Técnicas) ou qualquer jogada com a intenção de prejudicar a criaturas que possa te causar empatia recebem desvantagem.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "medium",
          "slots": 3,
          "action": "empathy"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Coração Mole · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "coracao-mole",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-dependente",
    "name": "Dependente",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "dependente",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.168",
      "description": "<p>Você se sente totalmente inseguro quando não tem seus companheiros para te ajudar ou proteger, pode ser por medo, insegurança ou por sempre querer se mostrar. Enquanto não estiver com nenhum companheiro ou criatura que esteja cooperando contigo, dentro do seu raio de visão, você recebe -2 em todas as suas jogadas com o d20.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "medium",
          "slots": 3,
          "action": "dependent"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Dependente · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "dependente",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-divida-de-jogo",
    "name": "Dívida De Jogo",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "divida-de-jogo",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.168",
      "description": "<p>Você deve uma quantia absurda de dinheiro a uma ou mais figuras extremamente poderosas e influentes. Trata-se de uma dívida tão elevada que talvez nunca consiga quitá-la. Além disso, qualquer tentativa de enganar ou despistar seus credores apenas aumenta a determinação deles em capturá-lo. Uma vez por semana, em um dia predefinido pelo Narrador, um emissário aparecerá para cobrar 10d10 milhões de Bellys. Caso o pagamento não seja realizado, no início do dia seguinte você deverá fazer uma Salvaguarda de Vontade com CD igual ao seu nível + o número de semanas em atraso. Se falhar, independentemente de onde esteja, você nunca estará verdadeiramente seguro: o personagem é considerado perdido, podendo morrer por envenenamento, sabotagem ou sequestro, a critério do Narrador.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "medium",
          "slots": 3,
          "action": "debt"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Dívida De Jogo · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "divida-de-jogo",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-ferida-fantasma",
    "name": "Ferida Fantasma",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "ferida-fantasma",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.168",
      "description": "<p>Você possui uma cicatriz, visível ou não, resultante de um acontecimento terrível no qual foi derrotado, perdeu pessoas queridas ou teve sua determinação quebrada (a ser definido em acordo com o Narrador). As dores desse grande ferimento retornam sempre que você enfrenta momentos decisivos. Nessas situações, o Narrador pode exigir uma Salvaguarda de Vontade CD 16 até 3 vezes entre descansos longos. Caso falhe, você não pode realizar ações nem ações poderosas até o início do seu próximo turno e sofre 10 pontos de dano Psíquico. Se estiver diante de quem lhe causou esse trauma ou de acontecimentos relacionados ao ocorrido, a Salvaguarda é realizada com desvantagem. Nessas circunstâncias, o Narrador pode dobrar a quantidade de Salvaguardas entre descansos longos.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "medium",
          "slots": 3,
          "action": "wound"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Ferida Fantasma · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "ferida-fantasma",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-ganancioso",
    "name": "Ganancioso",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "ganancioso",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.168",
      "description": "<p>Você realmente ama dinheiro, talvez, o motivo que lhe fez partir para se aventurar nos mares. Sempre que alguém falar de formas de ganhar quantidades consideráveis de dinheiro, por um pedido, uma missão ou revelando a localização de um tesouro escondido, você não consegue resistir, caso perca a oportunidade, você é acometido por uma grande depressão. Caso se recuse a ganhar, perca dinheiro ou chances de enriquecer, você recebe -2 em todas as suas jogadas de ataque (comum ou Técnicas), Testes de Atributo e Salvaguardas por até 1d6 dias.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "medium",
          "slots": 3,
          "action": "greedy"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Ganancioso · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "ganancioso",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-linhagem-demoniaca",
    "name": "Linhagem Demoníaca",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "linhagem-demoniaca",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.168",
      "description": "<p>Você é filho ou descendente de qualquer grau de uma figura, conhecida em todo o mundo, considerada execrável por uma grande parte da sociedade — talvez até pela maioria. Quando aqueles que odeiam essa pessoa descobrem sua relação com ela, acabam direcionando todo esse ódio para você. Você recebe preconceito severo de qualquer pessoa que odeie o seu antepassado.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "medium",
          "slots": 3,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Linhagem Demoníaca · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "linhagem-demoniaca",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-paranoico",
    "name": "Paranoico",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "paranoico",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.168",
      "description": "<p>Você não confia em ninguém, nem em seus amigos. Nunca pede e nem aceita nenhuma ajuda, nem mesmo o tratamento de seus ferimentos. Não consegue descansar ou dormir direito: mesmo que esteja em uma estalagem ou outro lugar que parece ser totalmente seguro. Você precisa de, no mínimo, 2 horas para se acalmar e achar que está tudo certo, para começar um descanso curto ou longo.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "medium",
          "slots": 3,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Paranoico · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "paranoico",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-preguicoso",
    "name": "Preguiçoso",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "preguicoso",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.168",
      "description": "<p>No início de cada dia, role 1d4. O resultado indica a quantidade máxima de tarefas que você consegue realizar sem sofrer penalidades. Após exceder esse limite, seus Pontos de Poder atuais são reduzidos à metade (arredondando para baixo). Esses são alguns exemplos de tarefas, mas o Narrador pode estipular outras: Desempenhar sua profissão durante o dia; Participar de um encontro de combate; Executar pedidos, ordens ou favores que não tenham partido de você. Essa penalidade só pode ocorrer uma vez por dia e é redefinida ao final de um descanso longo.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:medium"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "medium",
          "slots": 3,
          "action": "lazy"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Preguiçoso · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "preguicoso",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-consumidor-compulsivo",
    "name": "Consumidor Compulsivo",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "consumidor-compulsivo",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.169",
      "description": "<p>Você é impulsivo quando se trata de compras e gasta dinheiro de maneira descontrolada em itens que, muitas vezes, são inúteis ou prejudiciais. Sempre que entrar em uma loja ou mercado, você deve fazer uma Salvaguarda de Vontade CD 18 para evitar gastar 50% do dinheiro total que você possuir.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "strong",
          "slots": 4,
          "action": "shopping"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Consumidor Compulsivo · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "consumidor-compulsivo",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-doenca-terminal",
    "name": "Doença Terminal",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "doenca-terminal",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.169",
      "description": "<p>Você sofre de uma doença terrível e incurável, que consome lentamente sua vitalidade. No passado, você já foi muito mais forte do que é hoje, mas seu corpo está em constante declínio. Sempre que você cair a 0 Pontos de Vida, perde permanentemente 1 ponto do atributo Constituição. Caso esse atributo chegue a 0, o personagem morre.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "strong",
          "slots": 4,
          "action": "terminal"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Doença Terminal · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "doenca-terminal",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-ignorante",
    "name": "Ignorante",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "ignorante",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.169",
      "description": "<p>Você acredita que já detém praticamente todo o conhecimento necessário para alcançar seus objetivos, encarando novos aprendizados como perda de tempo. Devido a essa mentalidade inflexível, você não pode aprender nenhuma profissão além de uma única escolhida na criação do personagem, sob nenhuma circunstância, nem aumentar a graduação dessa profissão.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "strong",
          "slots": 4,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Ignorante · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "ignorante",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-mediocre",
    "name": "Medíocre",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "mediocre",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.169",
      "description": "<p>Seu personagem não se destaca em nada do que faz, vivendo constantemente à sombra da mediocridade e sendo incapaz de brilhar nos momentos mais decisivos. Você nunca recebe dados de dano adicionais, acerto automático ou quaisquer outros benefícios e características que seriam concedidos por acertos críticos naturais em jogadas com o d20.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "strong",
          "slots": 4,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Medíocre · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "mediocre",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-pacifista",
    "name": "Pacifista",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "pacifista",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.169",
      "description": "<p>Você adota uma postura pacifista em sua abordagem à vida, buscando solucionar conflitos por meio do diálogo e da compreensão. Evita o uso da violência sempre que possível, priorizando a paz e a harmonia em suas interações. Você só consegue executar ações que possam causar dano quando um aliado estiver com menos de 50% de Pontos de Vida ou alguma criatura não combatente estiver com risco de vida. Quando sozinho, você sempre se rende ou busca o caminho da não violência.</p>",
      "activity": {
        "activation": "passive"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "strong",
          "slots": 4,
          "action": ""
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Pacifista · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "pacifista",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-sonolencia",
    "name": "Sonolência",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "sonolencia",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.169",
      "description": "<p>Por algum motivo, você está sempre com sono, independentemente de ter dormido normalmente no dia anterior ou de ter acabado de acordar. No início de um encontro de combate, você deve rolar 1d6. Em um resultado igual ou inferior a 3, você passa a primeira rodada do combate com a condição “Inconsciente”. Fora de combate, o Narrador também pode solicitar essa rolagem a qualquer momento. Em caso de resultado igual ou inferior a 3, você recebe a condição “Inconsciente” até ser acordado ou até que se passem 10 minutos.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "strong",
          "slots": 4,
          "action": "sleepy"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Sonolência · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "sonolencia",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  },
  {
    "id": "personalization-trauma-profundo-fobia",
    "name": "Trauma Profundo/Fobia",
    "type": "personalization",
    "img": "icons/svg/skull.svg",
    "system": {
      "identifier": "trauma-profundo-fobia",
      "origin": "official",
      "source": "Livro do Jogador 2.1 p.169",
      "description": "<p>Em seu passado, você passou por uma situação traumática irreparável, como uma perda terrível, agressões sofridas ou qualquer outro evento profundamente negativo e marcante. Sempre que se deparar com uma situação semelhante ou com algum gatilho que traga essas memórias à tona, você é tomado por perturbações intensas que podem fragilizar seu espírito. Nessa situação, faça uma Salvaguarda de Vontade CD 17. Em caso de sucesso, você supera momentaneamente o trauma. Em caso de falha, todas as suas jogadas com d20 sofrem uma penalidade de -5 durante 1 minuto.</p>",
      "activity": {
        "activation": "other"
      },
      "resolution": {
        "kind": "utility"
      },
      "tags": [
        "individuality",
        "style:individuality",
        "flaw:strong"
      ],
      "rules": []
    },
    "flags": {
      "oprpg-native": {
        "individuality": {
          "kind": "flaw",
          "tier": "strong",
          "slots": 4,
          "action": "trauma"
        },
        "individualityReviewed": 1,
        "classEffectsVersion": 1
      }
    },
    "effects": [
      {
        "name": "Trauma Profundo/Fobia · benefícios",
        "img": "icons/svg/skull.svg",
        "transfer": true,
        "system": {
          "changes": []
        },
        "flags": {
          "oprpg-native": {
            "individuality": true,
            "individualityKind": "flaw",
            "classAutomation": {
              "version": 1,
              "style": "individuality",
              "identifier": "trauma-profundo-fobia",
              "parameters": [],
              "rules": []
            }
          }
        }
      }
    ]
  }
];
