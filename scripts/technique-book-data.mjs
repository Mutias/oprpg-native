// Player-supplied Jogador 2.1 and Estilos Exclusivos 2.1; reviewed text/configuration.
const bookTechniques = {
  "technique-death-blossom-atirador-duelista": {
    "description": "<div class=\"op-book-text\"><p>Você executa disparos contra as criaturas ao seu redor, escolhendo quais delas estão dentro do alcance da Técnica. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza, com desvantagem. Sofrendo todo o dano se falhar ou metade desse da no se obtiver sucesso. &lt;Gun Powder Party &gt; No 6º nível , você pode usar esta Técnica como uma de 3º Grau , seu dano aumenta para 6d6 de dano Contundente ou Perfurante e custa 5 PP.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Arma, Esfera Requisito Arma Favorita, 8 Munições (Qualquer), Ação Poderosa Dano 2d6 de dano Contundente ou Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Arma, Esfera",
      "requirements": "Arma Favorita, 8 Munições (Qualquer), Ação Poderosa",
      "powerCost": 2,
      "damageFormula": "2d6",
      "activation": "powerful",
      "concentration": false,
      "ammunitionCost": 8
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half",
      "saveDisadvantage": true
    },
    "page": 45,
    "variants": [
      {
        "id": "gun-powder-party",
        "name": "Gun Powder Party · nível 6",
        "activity": {
          "activation": "powerful",
          "attribute": "dexterity",
          "proficient": true,
          "powerCost": 5,
          "damageFormula": "6d6",
          "range": "Arma, Esfera",
          "duration": "Instantâneo",
          "requirements": "Arma Favorita, 8 Munições (Qualquer), Ação Poderosa",
          "concentration": false
        },
        "resolution": {
          "kind": "save",
          "saveAttribute": "dexterity",
          "damageType": "bludgeoning",
          "onSave": "half",
          "addAttributeToAttack": true,
          "saveDisadvantage": true
        }
      }
    ]
  },
  "auxiliary-ultimo-recurso-atirador-duelista": {
    "description": "<div class=\"op-book-text\"><p>Mesmo que uma arma não tenha munição, ela ainda pode ser um recurso para você. Sempre que desejar, você pode arremessar uma arma contra uma criatura que esteja dentro do alcance da Técnica. Faça uma jogada de ataque (Técnicas), que não causa dano. A criatura atingida deve ser bem -sucedida em uma Salvaguarda de Constituição, com desvantagem, ou receberá a condição “Incapacitado” até o final do próximo turno dela.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 9 metros, Linha Requisito 1 arma, Ação Bônus</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 9 metros, Linha",
      "requirements": "1 arma, Ação Bônus",
      "powerCost": 2,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution",
      "saveDisadvantage": true,
      "secondaryStatus": "incapacitated",
      "secondaryStatusNextTurn": true
    },
    "page": 46
  },
  "technique-covering-atirador-duelista": {
    "description": "<div class=\"op-book-text\"><p>Você executa disparos cadenciados, fazendo uma jogada de ataque (Técnicas) à distância contra uma criatura. Se a criatura for atingida, a próxima jogada de ataque (comum ou Técnicas) que ela realizar receberá desvantagem até o final do próximo turno dela.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Arma, Linha Requisito Arma Favorita, 6 Munições (Qualquer), Ação Poderosa Dano 4d10 de dano Contundente ou Perfurante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Arma, Linha",
      "requirements": "Arma Favorita, 6 Munições (Qualquer), Ação Poderosa",
      "powerCost": 4,
      "damageFormula": "4d10",
      "activation": "powerful",
      "concentration": false,
      "ammunitionCost": 6
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 45
  },
  "technique-quick-fire-atirador-duelista": {
    "description": "<div class=\"op-book-text\"><p>Ao ser o alvo da jogada de ataque (comum), você pode realizar uma jogada de ataque (Técnicas) à distância em resposta. A criatura atingida deve ser bem-sucedida em uma Salvaguarda de Constituição ou encerrará seu turno imediatamente após sofrer o dano.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Arma, Linha Requisito Arma Favorita, 1 Munição (Perfurante), Reação Dano 2d10 de dano Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Arma, Linha",
      "requirements": "Arma Favorita, 1 Munição (Perfurante), Reação",
      "powerCost": 6,
      "damageFormula": "2d10",
      "activation": "reaction",
      "concentration": false,
      "ammunitionCost": 1
    },
    "resolution": {
      "damageType": "piercing",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution"
    },
    "page": 45
  },
  "auxiliary-defesa-improvisada-atirador-duelista": {
    "description": "<div class=\"op-book-text\"><p>Quando for atingido por uma jogada de ataque (comum ou Técnicas), você pode se defender com suas pistolas e reduzir o dano em 6d8. Você pode gastar 1 Ponto de Poder para adicionar 2d8 à redução de dano, até um total de 20d8.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Pessoal Requisito Pistola, Reação</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Pessoal",
      "requirements": "Pistola, Reação",
      "powerCost": 2,
      "activation": "reaction",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 46
  },
  "technique-death-shower-atirador-duelista": {
    "description": "<div class=\"op-book-text\"><p>Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza, com desvantagem. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. A criatura que não passar na primeira Salvaguarda de Destreza deve ser bem -sucedida em uma nova Salvaguarda de Constituição ou receberá a condição “Sangramento”.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Arma, Cone Requisito Arma Favorita, 12 Munições (Perfurante), Ação Poderosa Dano 8d6 de dano Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Arma, Cone",
      "requirements": "Arma Favorita, 12 Munições (Perfurante), Ação Poderosa",
      "powerCost": 8,
      "damageFormula": "8d6",
      "activation": "powerful",
      "concentration": false,
      "ammunitionCost": 12
    },
    "resolution": {
      "damageType": "piercing",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half",
      "saveDisadvantage": true,
      "secondarySaveAttribute": "constitution",
      "secondaryOnFailure": true,
      "secondaryStatus": "bleeding"
    },
    "page": 45
  },
  "technique-stunning-shot-atirador-duelista": {
    "description": "<div class=\"op-book-text\"><p>Você realiza uma jogada de ataque (Técnicas) à distância com disparos seguidos, acertando pontos fracos do corpo de uma criat ura e atrapalhando seus movimentos. A criatura atingida deve ser bem-sucedida em uma Salvaguarda de Constituição ou receberá a condição “Atordoado”, até o final do próximo turno da criatura.</p><p>10 Pontos de Poder Duração Instantâneo Alcance Arma, Linha Requisito Arma Favorita, 2 Munições (Esférica), Ação Poderosa Dano 6d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Arma, Linha",
      "requirements": "Arma Favorita, 2 Munições (Esférica), Ação Poderosa",
      "powerCost": 10,
      "damageFormula": "6d10",
      "activation": "powerful",
      "concentration": false,
      "ammunitionCost": 2
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution"
    },
    "page": 46
  },
  "auxiliary-acerto-debilitante-atirador-duelista": {
    "description": "<div class=\"op-book-text\"><p>Aprimorando sua percepção e precisão, você se prepara para atingir pontos vulneráveis do alvo. A próxima jogada de ataque (comum) à distância que acertar, dentro da duração da Técnica, impõe um efeito debilitante à criatura atingida. A criatura deve realizar uma Salvaguarda de Constituição com desvantagem. Em caso de falha, por 1 minuto, ela sofre os seguintes efeitos: Não pode realizar ações bônus nem reações; Seu deslocamento total é reduzido à metade; Em cada turno, deve escolher entre usar ação ou ação poderosa, não podendo utilizar ambas no mesmo turno. Ao final de cada um dos turnos dela, a criatura afetada pode repetir a Salvaguarda de Constituição, ainda com desvantagem, encerrando o efeito em caso de sucesso.</p><p>10 Pontos de Poder Duração Até o final do seu próximo turno Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até o final do seu próximo turno",
      "range": "Pessoal",
      "requirements": "Ação Bônus",
      "powerCost": 10,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "save",
      "saveAttribute": "constitution",
      "onSave": "none",
      "saveDisadvantage": true
    },
    "page": 46
  },
  "technique-quick-draw-atirador-duelista": {
    "description": "<div class=\"op-book-text\"><p>Enquanto a Técnica durar, no início do turno de cada criatura que você possa ver dentro do alcance da Técnica, você pode real izar uma jogada de ataque (Técnicas) à distância contra ela. Nos ataques bem -sucedidos, você causa dano e escolhe um dos seguintes efeitos contra a criatura: Reduzir o movimento da criatura a 0, até o final do turno dela; Causar 2d10 de dano Contundente ou Perfurante adicional; Impedir a criatura de realizar sua ação naquele turno.</p><p>12 Pontos de Poder Duração Até 1 minuto Alcance Até 15 metros, Esfera Requisito Arma Favorita, Ação Bônus Dano 2d10 de dano Contundente ou Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Até 1 minuto",
      "range": "Até 15 metros, Esfera",
      "requirements": "Arma Favorita, Ação Bônus",
      "powerCost": 12,
      "damageFormula": "2d10",
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 46
  },
  "technique-execucao-atirador-duelista": {
    "description": "<div class=\"op-book-text\"><p>Você analisa eficientemente um alvo, aproveitando -se de seus ferimentos ou brechas para realizar um disparo letal. Faça uma jogada de ataque à distância (Técnicas) contra uma criatura que você possa ver e que esteja dentro do alcance da Técnica. Se o alvo escolhido tiver 150 Pontos de Vida ou menos, antes de descontar o dano, ele morre instantaneamente, em vez de receber o dano.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Arma, Linha Requisito Arma Favorita, 1 Munição (Qualquer), Ação Poderosa Dano 11d10 de dano Contundente ou Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Arma, Linha",
      "requirements": "Arma Favorita, 1 Munição (Qualquer), Ação Poderosa",
      "powerCost": 14,
      "damageFormula": "11d10",
      "activation": "powerful",
      "concentration": false,
      "ammunitionCost": 1
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 46
  },
  "technique-tiro-de-advertencia-atirador-sniper": {
    "description": "<div class=\"op-book-text\"><p>Ao realizar um disparo incrivelmente rápido e que quase raspa no inimigo, você consegue assustá -lo e causar um impacto psicológico com uma jogada de ataque (Técnicas) à distância. A criatura alvo desta Técnica deve fazer uma Salvaguarda de Vontade. Se falhar, ela deve escolher entre se mover ou realizar uma ação e não poderá usar reação ou ação bônus até o final do próximo turno dela.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Arma, Linha Requisito Arma Favorita, 1 Munição (Qualquer), Ação Poderosa Dano 2d10 de dano Psíquico Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Arma, Linha",
      "requirements": "Arma Favorita, 1 Munição (Qualquer), Ação Poderosa",
      "powerCost": 2,
      "damageFormula": "2d10",
      "activation": "powerful",
      "concentration": false,
      "ammunitionCost": 1
    },
    "resolution": {
      "damageType": "psychic",
      "kind": "attack",
      "saveAttribute": "will",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "will"
    },
    "page": 47
  },
  "auxiliary-saida-forcada-atirador-sniper": {
    "description": "<div class=\"op-book-text\"><p>No momento em que se vê cercado por inimigos, você pode girar o seu mosquete, acertando todas as criaturas ao seu redor. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza para não receber a condição “Caído” e perder a sua reação durante essa rodada.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 1,5 metro, Esfera Requisito Mosquete (ou algo semelhante), Reação</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 1,5 metro, Esfera",
      "requirements": "Mosquete (ou algo semelhante), Reação",
      "powerCost": 2,
      "activation": "reaction",
      "concentration": false
    },
    "resolution": {
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "none",
      "status": "prone"
    },
    "page": 48
  },
  "technique-tiro-certeiro-atirador-sniper": {
    "description": "<div class=\"op-book-text\"><p>Com uma jogada de ataque (Técnicas) à distância, você é capaz de realizar um disparo perfeito em uma criatura que possa ver e que esteja dentro do alcance da Técnica. Esse disparo acerta automaticamente.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Arma, Linha Requisito Mosquete, 1 Munição (Qualquer), Ação Poderosa Dano 3d10 de dano Contundente ou Perfurante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Arma, Linha",
      "requirements": "Mosquete, 1 Munição (Qualquer), Ação Poderosa",
      "powerCost": 4,
      "damageFormula": "3d10",
      "activation": "powerful",
      "concentration": false,
      "ammunitionCost": 1
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 47
  },
  "technique-mira-cruel-atirador-sniper": {
    "description": "<div class=\"op-book-text\"><p>Ao realizar uma jogada de ataque (Técnicas) à distância mirando nas articulações de uma criatura, você tenta incapacitar seu alvo. A criatura atingida tem seu movimento reduzido pela metade e deve ser bem -sucedida em uma Salvaguarda de Constituição ou receberá a condição “Impedido” até o final do próximo turno.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Arma, Linha Requisito Mosquete, 1 Munição (Perfurante), Ação Poderosa Dano 5d10 de dano Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Arma, Linha",
      "requirements": "Mosquete, 1 Munição (Perfurante), Ação Poderosa",
      "powerCost": 6,
      "damageFormula": "5d10",
      "activation": "powerful",
      "concentration": false,
      "ammunitionCost": 1
    },
    "resolution": {
      "damageType": "piercing",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution",
      "secondaryStatus": "restrained",
      "secondaryStatusNextTurn": true
    },
    "page": 47
  },
  "auxiliary-manobra-evasiva-atirador-sniper": {
    "description": "<div class=\"op-book-text\"><p>Quando for alvo de uma jogada de ataque (comum ou Técnicas), você pode rapidamente se afastar, percorrendo até 9 metros. Esse deslocamento não provoca reações de nenhum tipo, mesmo aquelas que normalmente ignorariam esse tipo de característica, como “Ataque de Oportunidade Superior”. Além disso, você recebe um bônus de +3 na sua CR até o início do seu próximo turno.</p><p>6 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Reação</p></div>",
    "activity": {
      "duration": "Até o início do seu próximo turno",
      "range": "Pessoal",
      "requirements": "Reação",
      "powerCost": 6,
      "activation": "reaction",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 48
  },
  "technique-overwatch-atirador-sniper": {
    "description": "<div class=\"op-book-text\"><p>Você pode marcar uma esfera de até 3 metros de raio em um ponto de origem escolhido dentro do alcance da Técnica. Sempre que uma criatura realizar uma ação durante a duração da Técnica, antes que ela a complete, você pode fazer uma jogada de ataque (comum) contra ela. Você pode usar uma ação bônus para mover o centro da esfera por até 6 metros. Cada criatura atingida deve ser bem-sucedida em uma Salvaguarda de Constituição ou encerrará seu turno prematuramente, logo após sofrer o dano. Se você realizar qualquer atividade diferente de uma jogada de ataque (comum) ou a ação bônus para mover o centro da esfera, a Técnica é encerrada automaticamente.</p><p>8 Pontos de Poder Duração Até 1 minuto, Concentração Alcance Arma, Linha Requisito Mosquete, 1 Munição qualquer para cada ataque, Ação Poderosa Dano Nenhum Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Até 1 minuto, Concentração",
      "range": "Arma, Linha",
      "requirements": "Mosquete, 1 Munição qualquer para cada ataque, Ação Poderosa",
      "powerCost": 8,
      "activation": "powerful",
      "concentration": true,
      "ammunitionCost": 1
    },
    "resolution": {
      "kind": "utility",
      "saveAttribute": "constitution"
    },
    "page": 47
  },
  "technique-shooting-stars-atirador-sniper": {
    "description": "<div class=\"op-book-text\"><p>Você realiza uma série de disparos contra todos os seus inimigos. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>10 Pontos de Poder Duração Instantâneo Alcance Até 18 metros, Cone Requisito Mosquete, 20 Munições (Qualquer), Ação Poderosa Dano 10d6 de dano Contundente ou Perfurante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 18 metros, Cone",
      "requirements": "Mosquete, 20 Munições (Qualquer), Ação Poderosa",
      "powerCost": 10,
      "damageFormula": "10d6",
      "activation": "powerful",
      "concentration": false,
      "ammunitionCost": 20
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half"
    },
    "page": 48
  },
  "auxiliary-ruptura-atirador-sniper": {
    "description": "<div class=\"op-book-text\"><p>Você consegue identificar o momento perfeito de distração do inimigo para atingir um ponto vital. A próxima jogada de ataque (comum) à distância que acertar dentro da duração da Técnica causa danos internos severos. Por até 1 minuto, caso a criatura se mova voluntariamente, ela sofre 8d10 de dano Verdadeiro ao final de seu turno. A criatura tem plena consciência das consequências de se mover nessas condições. Ela não sofre esse dano caso seja movida ou empurrada por terceiros. O tratamento adequado exige uma ação e um Teste de Atributo de Sabedoria (Medicina) CD 20. Em caso de sucesso, o efeito é encerrado.</p><p>10 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até o início do seu próximo turno",
      "range": "Pessoal",
      "requirements": "Ação Bônus",
      "powerCost": 10,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 48
  },
  "technique-zona-do-atirador-atirador-sniper": {
    "description": "<div class=\"op-book-text\"><p>Você dispara rapidamente uma jogada de ataque (Técnicas) à distância certeira contra uma criatura. Ao acertar esta Técnica, você recebe vantagem em jogadas de ataque (comum) e ganha 60 Pontos de Vida temporários, enquanto a Técnica durar.</p><p>12 Pontos de Poder Duração Até 1 minuto Alcance Arma, Linha Requisito Mosquete, 10 Munições (Perfurante), Ação Poderosa Dano 5d10 de dano Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Até 1 minuto",
      "range": "Arma, Linha",
      "requirements": "Mosquete, 10 Munições (Perfurante), Ação Poderosa",
      "powerCost": 12,
      "damageFormula": "5d10",
      "activation": "powerful",
      "concentration": false,
      "ammunitionCost": 10
    },
    "resolution": {
      "damageType": "piercing",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 48
  },
  "technique-headshot-atirador-sniper": {
    "description": "<div class=\"op-book-text\"><p>Ao usar esta Técnica contra uma criatura que tenha pelo menos uma cabeça e obtiver um acerto crítico natural, você atravessa a cabeça da criatura, que morre se não puder sobreviver sem ela. Caso a criatura não tenha ou não precise de uma cabeça, tenha Ações Lendárias ou o Narrador decida que não pode ser afetada por essa característica, em vez de morrer, ela sofre 6d10 de dano Perfurante extra, após a determinação do dano do acerto crítico. Essa Técnica não surte efeito caso a criatura escolhida não possa sofrer danos, como, por exemplo, se ela tiver Invulnerabilidade a dano Perfurante.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Arma, Linha Requisito Mosquete, 1 Munição (Perfurante), Ação Poderosa Dano 12d10 de dano Perfurante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Arma, Linha",
      "requirements": "Mosquete, 1 Munição (Perfurante), Ação Poderosa",
      "powerCost": 14,
      "damageFormula": "12d10",
      "activation": "powerful",
      "concentration": false,
      "ammunitionCost": 1
    },
    "resolution": {
      "damageType": "piercing",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 48
  },
  "technique-whiplash-aventureiro": {
    "description": "<div class=\"op-book-text\"><p>Você executa uma série de ataques com o seu chicote. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. A criatura que não passar na primeira Salvaguarda de Destreza deve ser bem -sucedida em uma nova Salvaguarda de Constituição ou terá metade do seu deslocamento reduzido, até o fim do próximo turno da criatura. Alternativamente: Você pode focar o golpe em uma única criatura, fazendo uma jogada de ataque (Técnicas) corpo a corpo (até 6 metros em linha) que causa 2d10 de dano Cortante. A criatura atingida deve ser bem-sucedida em uma Salvaguarda de Constituição ou terá metade do seu deslocamento reduzido, até o fim do próximo turno da criatura.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 12 metros, Cone Requisito Chicote, Ação Poderosa Dano 2d6 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 12 metros, Cone",
      "requirements": "Chicote, Ação Poderosa",
      "powerCost": 2,
      "damageFormula": "2d6",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half",
      "secondarySaveAttribute": "constitution",
      "secondaryOnFailure": true
    },
    "page": 53
  },
  "auxiliary-fire-lash-aventureiro": {
    "description": "<div class=\"op-book-text\"><p>Usando as chamas do ambiente ou um pequeno isqueiro para espalhar o fogo pelo seu chicote, você adiciona 5 dados de dano de Fogo à sua próxima Técnica de Combate que tenha duração “Instantâneo”. A quantidade de dados adicionados é limitada ao grau da Técnica (uma Técnica de 1º Grau só pode ter o au mento de 1 dado extra, por exemplo). Para cada dado que não puder ser adicionado devido a esse limite, reduza o custo em PP dessa Técnica em 1.</p><p>5 Pontos de Poder Duração Até o final do seu turno Alcance Pessoal Requisito Ignição, Ação Bônus</p></div>",
    "activity": {
      "duration": "Até o final do seu turno",
      "range": "Pessoal",
      "requirements": "Ignição, Ação Bônus",
      "powerCost": 5,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 54
  },
  "technique-power-pistol-aventureiro": {
    "description": "<div class=\"op-book-text\"><p>Você faz um disparo com sua pistola que atravessa todos os inimigos pelo caminho. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza, com desvantagem. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Até 9 metros de comprimento e 1,5 metro de largura, Linha Requisito Pistola, Ação Poderosa Dano 4d8 de dano Perfurante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 9 metros de comprimento e 1,5 metro de largura, Linha",
      "requirements": "Pistola, Ação Poderosa",
      "powerCost": 4,
      "damageFormula": "4d8",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "piercing",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half",
      "saveDisadvantage": true
    },
    "page": 53
  },
  "technique-sonic-boom-aventureiro": {
    "description": "<div class=\"op-book-text\"><p>Com o estalar do seu chicote, você cria uma poderosa onda sonora que explode em um ponto de origem escolhido dentro do limite do alcance da Técnica, liberando um estouro de 6 metros de raio. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Até 21 metros, Linha Requisito Chicote, Ação Poderosa Dano 6d6 de dano Trovejante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 21 metros, Linha",
      "requirements": "Chicote, Ação Poderosa",
      "powerCost": 6,
      "damageFormula": "6d6",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "thunder",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half"
    },
    "page": 53
  },
  "auxiliary-prison-whip-aventureiro": {
    "description": "<div class=\"op-book-text\"><p>Escolha uma criatura, que você possa ver dentro do alcance da Técnica, para tentar imobilizar com seu chicote. A criatura alvo desta Técnica deve ser bem-sucedida em uma Salvaguarda de Destreza para não receber a condição “Paralisado”, enquanto a Técnica durar. A criatura afetada por essa Técnica pode fazer uma Salvaguarda de Força, ao final de cada um dos seus turnos, para tentar encerrar sobre si a condição.</p><p>6 Pontos de Poder Duração Até 1 minuto, Concentração Alcance Até 6 metros, Linha Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até 1 minuto, Concentração",
      "range": "Até 6 metros, Linha",
      "requirements": "Ação Bônus",
      "powerCost": 6,
      "activation": "bonus",
      "concentration": true
    },
    "resolution": {
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "none"
    },
    "page": 54
  },
  "technique-power-whip-aventureiro": {
    "description": "<div class=\"op-book-text\"><p>Você aplica grande força em uma chicoteada única, contra um alvo, em uma jogada de ataque (Técnicas) corpo a corpo. O impacto empurra a criatura Grande ou menor para um espaço desocupado a até 6 metros de distância dela, caso ela não passe em uma Salvaguarda de Força. Durante o empurrão, se a criatura bater em um objeto ou estrutura com mais de 1,5 metro de raio, ela receberá 2d8 de dano extra.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Até 6 metros, Linha Requisito Chicote, Ação Poderosa Dano 8d10 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 6 metros, Linha",
      "requirements": "Chicote, Ação Poderosa",
      "powerCost": 8,
      "damageFormula": "8d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "attack",
      "saveAttribute": "strength",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "strength"
    },
    "page": 53
  },
  "technique-laco-de-dominacao-aventureiro": {
    "description": "<div class=\"op-book-text\"><p>Você envolve uma criatura com seu chicote, apertando seu corpo com força. O alvo dessa Técnica deve ser bem-sucedido em uma Salvaguarda de Força para evitar a condição “ Incapacitado” enquanto a Técnica durar. A criatura alvo desta Técnica pode repetir a Salvaguarda de Força, com desvantagem, ao final de cada um dos seus turnos, para tentar encerrar a condição. No momento em que a Técnica é aplicada, a criatura sofre 3d8 de dano Contundente. Enquanto estiver incapacitada, ela sofrerá o dano especificado na Técnica no início de cada um dos seus turnos. Além disso, estando sob o efeito dessa Técnica, a criatura não poderá se mover para longe de você.</p><p>10 Pontos de Poder Duração Até 1 minuto Alcance Até 6 metros, Linha Requisito Chicote, Ação Poderosa Dano 2d8 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Até 1 minuto",
      "range": "Até 6 metros, Linha",
      "requirements": "Chicote, Ação Poderosa",
      "powerCost": 10,
      "damageFormula": "2d8",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "save",
      "saveAttribute": "strength",
      "onSave": "none",
      "saveDisadvantage": true
    },
    "page": 53
  },
  "auxiliary-nebula-storm-aventureiro": {
    "description": "<div class=\"op-book-text\"><p>Você mantém o seu chicote em movimento constante ao seu redor. Facilitando seus movimentos ofensivos e aumentando sua capacidade defensiva. Enquanto a Técnica durar, você recebe as seguintes características: Qualquer jogada de ataque (comum) à distância com objetos, armas e projéteis físicos (como pedras e munições) são defletidos imediatamente antes de te acertar e não causam danos em você; Sua Classe de Resistência aumenta em +2; Em cada um dos seus turnos, você recebe 2 jogadas de ataque (comum) adicionais.</p><p>10 Pontos de Poder Duração Até 1 minuto Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até 1 minuto",
      "range": "Pessoal",
      "requirements": "Ação Bônus",
      "powerCost": 10,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 54
  },
  "technique-circulo-da-morte-aventureiro": {
    "description": "<div class=\"op-book-text\"><p>Você começa a desferir uma série de ataques que formam um círculo mortal. Qualquer criatura que esteja dentro do espaço da Técnica (ou que inicie seu turno dentro dela) deve ser bem -sucedida em uma Salvaguarda de Constituição ou receberá a condição “ Impedido” até o final do próximo turno dela. Uma criatura deve realizar uma Salvaguarda de Destreza na primeira vez que entrar no círculo ou que o círculo entrar no espaço dela, incluindo no momento em que ele surgir, e sempre que iniciar seu turno dentro do círculo. Em caso de falha, a cr iatura sofre todo o dano da Técnica ou, em caso de sucesso, metade desse dano.</p><p>12 Pontos de Poder Duração Até 1 minuto, Concentração Alcance Até 9 metros de raio, Emanação Requisito Chicote, Ação Poderosa Dano 6d6 de dano Cortante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Até 1 minuto, Concentração",
      "range": "Até 9 metros de raio, Emanação",
      "requirements": "Chicote, Ação Poderosa",
      "powerCost": 12,
      "damageFormula": "6d6",
      "activation": "powerful",
      "concentration": true
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half",
      "secondarySaveAttribute": "constitution",
      "secondaryStatus": "restrained",
      "secondaryStatusNextTurn": true
    },
    "page": 54
  },
  "technique-pain-whip-aventureiro": {
    "description": "<div class=\"op-book-text\"><p>Uma chicoteada feita com toda a sua força. Ao ser acertado, o alvo desta Técnica deve ser bem -sucedido em uma Salvaguarda de Constituição ou não poderá realizar mais de uma jogada de ataque (comum), usar reações e ações bônus até o final do próximo turno dele. Além disso, no próximo turno dele, ele deve escolher entre se mover, realizar uma ação ou realizar uma ação poderosa; ele pode fazer apenas uma das três coisas.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Até 6 metros, Linha Requisito Chicote, Ação Poderosa Dano 14d10 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 6 metros, Linha",
      "requirements": "Chicote, Ação Poderosa",
      "powerCost": 14,
      "damageFormula": "14d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution"
    },
    "page": 54
  },
  "technique-nari-kabura-brutamontes": {
    "description": "<div class=\"op-book-text\"><p>Você executa um golpe poderoso e preciso que transforma o próprio ar, rochas ou destroços em um projétil, lançado contra uma criatura em uma jogada de ataque (Técnicas) à distância com margem de acerto crítico 19-20. &lt;Kongo Kabura&gt; No 6º nível, você pode usar essa Técnica como uma Técnica de 3º Grau, seu dano aumenta para 5d10 de dano Contundente, o alcance se torna 21 metros em Linha e custa 6 PP. A margem de acerto crítico muda para 18-20.</p><p>2 Pontos de Poder Duração Instantâneo Alcance 9 metros, Linha Requisito Arma Favorita, Ação Poderosa Dano 2d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "9 metros, Linha",
      "requirements": "Arma Favorita, Ação Poderosa",
      "powerCost": 2,
      "damageFormula": "2d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true,
      "criticalThreshold": 19
    },
    "page": 59,
    "variants": [
      {
        "id": "kongo-kabura",
        "name": "Kongo Kabura · nível 6",
        "activity": {
          "activation": "powerful",
          "attribute": "strength",
          "proficient": true,
          "powerCost": 6,
          "damageFormula": "5d10",
          "range": "Até 21 metros, Linha",
          "duration": "Instantâneo",
          "requirements": "Arma Favorita, Ação Poderosa",
          "concentration": false
        },
        "resolution": {
          "kind": "attack",
          "saveAttribute": "constitution",
          "damageType": "bludgeoning",
          "onSave": "none",
          "addAttributeToAttack": true,
          "criticalThreshold": 18
        }
      }
    ]
  },
  "auxiliary-shinsoku-hakujaku-brutamontes": {
    "description": "<div class=\"op-book-text\"><p>Você se move rapidamente, com passos firmes, aumentando seu deslocamento normal em 6 metros. Além disso, o seu deslocamento não poderá ser reduzido.</p><p>2 Pontos de Poder Duração Até o final do seu turno Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até o final do seu turno",
      "range": "Pessoal",
      "requirements": "Ação Bônus",
      "powerCost": 2,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 60
  },
  "technique-kosanze-ragnaraku-brutamontes": {
    "description": "<div class=\"op-book-text\"><p>Você pula na direção de uma criatura e desce um golpe em uma criatura com grande brutalidade. A criatura atingida deve ser bem- sucedida em uma Salvaguarda de Força ou receberá a condição “Caído”. Alternativamente: Você pode mirar o golpe no chão e desencadear uma onda de choque que atinge seus inimigos. Toda criatura dentro da área de um cone de 15 metros deve fazer uma Salvaguarda de Destreza. Sofrendo 4d6 de dano Trovejante se falhar ou metade desse dano se obtiver sucesso. Toda criatura afetada deve ser bem-sucedida em uma Salvaguarda de Destreza ou receberá a condição “Caído”.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Arma Favorita, Ação Poderosa Dano 4d10 de dano Contundente ou Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Arma Favorita, Ação Poderosa",
      "powerCost": 4,
      "damageFormula": "4d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "strength",
      "onSave": "none",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "strength",
      "secondaryStatus": "prone"
    },
    "page": 59,
    "variants": [
      {
        "id": "cone",
        "name": "Golpe no chão · cone",
        "activity": {
          "activation": "powerful",
          "attribute": "strength",
          "proficient": true,
          "powerCost": 4,
          "damageFormula": "4d6",
          "range": "Até 15 metros, Cone",
          "duration": "Instantâneo",
          "requirements": "Arma Favorita, Ação Poderosa",
          "concentration": false
        },
        "resolution": {
          "kind": "save",
          "saveAttribute": "dexterity",
          "damageType": "thunder",
          "onSave": "half"
        }
      }
    ]
  },
  "technique-mahoroba-brutamontes": {
    "description": "<div class=\"op-book-text\"><p>Você realiza um golpe com grande força contra uma criatura em uma jogada de ataque (Técnicas) corpo a corpo. O impacto empurra a criatura, com categoria de tamanho Grande ou menor, para um espaço desocupado a até 6 metros de distância dela, caso ela não passe em uma Salvaguarda de Força. Durante o empurrão, se a criatura bater em um objeto ou estrutura com mais de 1,5 metro de raio, ela receberá 2d8 de dano extra.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Arma Favorita, Ação Poderosa Dano 5d10 de dano Contundente ou Perfurante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Arma Favorita, Ação Poderosa",
      "powerCost": 6,
      "damageFormula": "5d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "strength",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "strength"
    },
    "page": 59
  },
  "auxiliary-yamantaka-brutamontes": {
    "description": "<div class=\"op-book-text\"><p>Ao ser alvo de uma jogada de ataque (comum ou Técnicas), ou de uma Salvaguarda de Força ou Destreza, você pode usar sua fúria para proteger o corpo e criar uma reserva de redução de dano igual a 10d8. Sempre que sofrer dano, reduza-o usando essa reserva, diminuindo dela uma quantidade igual ao dano evitado. Você pode gastar 1 Ponto de Poder para adicionar 2d8 a essa reserva, até o limite máximo de 20d8.</p><p>4 Pontos de Poder Duração Até o final do seu próximo turno Alcance Pessoal Requisito Reação</p></div>",
    "activity": {
      "duration": "Até o final do seu próximo turno",
      "range": "Pessoal",
      "requirements": "Reação",
      "powerCost": 4,
      "activation": "reaction",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 60
  },
  "technique-raimei-hakke-brutamontes": {
    "description": "<div class=\"op-book-text\"><p>Você usa um golpe extremamente feroz que atinge uma criatura com uma jogada de ataque (Técnicas) corpo a corpo com grande violência. Caso a jogada de ataque desta Técnica seja um acerto crítico, quando estiver determinando o dano extra da Técnica, adicione mais 4 dados de dano.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Arma Favorita, Ação Poderosa Dano 8d10 de dano Contundente ou Perfurante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Arma Favorita, Ação Poderosa",
      "powerCost": 8,
      "damageFormula": "8d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 59
  },
  "technique-gundari-ryuseigun-brutamontes": {
    "description": "<div class=\"op-book-text\"><p>Você realiza uma série de ataques rápidos, com uma jogada de ataque (Técnicas) corpo a corpo, contra uma criatura. Ao ser acertado, o alvo desta Técnica deve ser bem -sucedido em uma Salvaguarda de Constituição ou não poderá realizar reações até o final do próximo turno dele. Além disso, no próximo turno dele, ele deve escolher entre se mover, realizar uma ação ou realizar uma ação bônus; ele pode fazer apenas uma das três coisas.</p><p>10 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Arma Favorita, Ação Poderosa Dano 10d10 de dano Contundente ou Perfurante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Arma Favorita, Ação Poderosa",
      "powerCost": 10,
      "damageFormula": "10d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution"
    },
    "page": 60
  },
  "auxiliary-oni-no-youna-brutamontes": {
    "description": "<div class=\"op-book-text\"><p>Você se coloca em um transe de fúria que só pode ser saciado com violência, recebendo as seguintes características: Você recebe os bônus da tabela “Movimentos Caóticos” da característica “8 Trigramas”, ao mesmo tempo (com exceção do “Modo Depressivo”, “Modo Ladrão” e “Modo Lúcido”); Você recebe todos os aprimoramentos da característica “6 Caminhos da Destruição”; Você se torna incapaz de usar Técnicas; Você ataca indiscriminadamente aliados e inimigos, priorizando as criaturas mais próximas (à escolha do Narrador); Esta Técnica é encerrada se você não realizar uma jogada de ataque (comum) ou não for atacado até o final do seu turno.</p><p>10 Pontos de Poder Duração Até 1 minuto Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até 1 minuto",
      "range": "Pessoal",
      "requirements": "Ação Bônus",
      "powerCost": 10,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 60
  },
  "technique-horai-hakke-brutamontes": {
    "description": "<div class=\"op-book-text\"><p>Você usa um golpe extremamente feroz, para atingir uma criatura com uma jogada de ataque (Técnicas) corpo a corpo, causando um impacto tão poderoso que pode desligar momentaneamente a consciência do alvo. A criatura atingida deve ser bem -sucedida em uma Salvaguarda de Constituição ou receberá a condição “Atordoado”, até o final do próximo turno dela.</p><p>12 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Arma Favorita, Ação Poderosa Dano 9d10 de dano Contundente ou Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Arma Favorita, Ação Poderosa",
      "powerCost": 12,
      "damageFormula": "9d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution",
      "secondaryStatus": "stunned",
      "secondaryStatusNextTurn": true
    },
    "page": 60
  },
  "technique-hakai-brutamontes": {
    "description": "<div class=\"op-book-text\"><p>Com o balançar do seu ataque, você lança uma onda de destruição em massa contra todos os seus inimigos. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucess o. A área afetada por essa Técnica se torna um terreno difícil e o dano em estruturas é dobrado.</p><p>14 Pontos de Poder Duração Instantâneo Alcance 30 metros, Cone Requisito Arma Favorita, Ação Poderosa Dano 14d6 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "30 metros, Cone",
      "requirements": "Arma Favorita, Ação Poderosa",
      "powerCost": 14,
      "damageFormula": "14d6",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "none"
    },
    "page": 60
  },
  "technique-ittoryu-baki-espadachim": {
    "description": "<div class=\"op-book-text\"><p>Você lança, em uma jogada de ataque (Técnicas) à distância, um projétil crescente de ar contra uma criatura a sua escolha. A próxima jogada de ataque (comum) contra essa criatura terá vantagem. &lt;Yakkodori&gt; No 6º nível, você pode usar esta Técnica como uma de 3º Grau, seu dano aumenta para 6d10 de dano Cortante, o alcance muda para 21 metros em Linha e custa 5 PP.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 9 metros, Linha Requisito 1 Arma Cortante, Ação Poderosa Dano 2d10 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 9 metros, Linha",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 2,
      "damageFormula": "2d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 77,
    "variants": [
      {
        "id": "yakkodori",
        "name": "Yakkodori · nível 6",
        "activity": {
          "activation": "powerful",
          "attribute": "strength",
          "proficient": true,
          "powerCost": 5,
          "damageFormula": "6d10",
          "range": "Até 21 metros, Linha",
          "duration": "Instantâneo",
          "requirements": "1 Arma Cortante, Ação Poderosa",
          "concentration": false
        },
        "resolution": {
          "kind": "attack",
          "saveAttribute": "constitution",
          "damageType": "slashing",
          "onSave": "none",
          "addAttributeToAttack": true
        }
      }
    ]
  },
  "auxiliary-kiri-shigure-espadachim": {
    "description": "<div class=\"op-book-text\"><p>Ao realizar uma Salvaguarda de Força ou Destreza, você pode executar um corte que reduz 2d8 do dano causado a você e a todas as criaturas em um cone de até 12 metros atrás de você. Caso o ataque seja totalmente reduzido, ele é refletido em um cone de 6 metros na sua frente. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza, sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. Você pode gastar 1 Ponto de Poder para adicionar 1d8 à redução de dano, até um total de 10d8. Alternativamente: Ao ser alvo de uma jogada de ataque (comum ou Técnicas) à distância, você pode reduzir o ataque conforme as regras estabelecidas, defletindo e causando danos apenas à criatura atacante, desde que você consiga vê -la e ela esteja a até 9 metros de você.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Reação, 1 Arma Cortante</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Reação, 1 Arma Cortante",
      "powerCost": 2,
      "activation": "reaction",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 78
  },
  "technique-trueno-bastardo-espadachim": {
    "description": "<div class=\"op-book-text\"><p>Um corte implacável contra uma criatura com uma jogada de ataque (Técnicas) corpo a corpo. A criatura atingida deve ser bem-sucedida em uma Salvaguarda de Constituição ou receberá a condição “Sangramento”. Alternativamente: Você pode lançar um corte voador contra seus inimigos. Toda criatura dentro da área de um cone de 15 metros deve fazer uma Salvaguarda de Destreza, com desvantagem. Sofrendo 4d6 de dano Cortante se falhar ou metade desse dano se obtiver sucesso.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 4d10 de dano Cortante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 4,
      "damageFormula": "4d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution",
      "secondaryStatus": "bleeding"
    },
    "page": 77
  },
  "technique-ittoryu-iai-shishi-sonson-espadachim": {
    "description": "<div class=\"op-book-text\"><p>Um corte em alta velocidade, onde a criatura atingida com uma jogada de ataque (Técnicas) corpo a corpo só sente o golpe quando você já embainhou a arma novamente. Ao realizar esta Técnica, você recebe 3 metros de deslocamento normal. &lt;Shi Shishi Sonson &gt; No 12º nível , você pode usar esta Técnica como uma de 5º Grau , seu dano aumenta para 10d10 de dano Cortante, o aumento de deslocamento muda para 6 metros e custa 10 PP.</p><p>6 Pontos de Poder Duração Até o final do seu turno Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 6d10 de dano Cortante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Até o final do seu turno",
      "range": "Toque",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 6,
      "damageFormula": "6d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 77,
    "variants": [
      {
        "id": "shi-shishi-sonson",
        "name": "Shi Shishi Sonson · nível 12",
        "activity": {
          "activation": "powerful",
          "attribute": "strength",
          "proficient": true,
          "powerCost": 10,
          "damageFormula": "10d10",
          "range": "Toque",
          "duration": "Até o final do seu turno",
          "requirements": "1 Arma Cortante, Ação Poderosa",
          "concentration": false
        },
        "resolution": {
          "kind": "attack",
          "saveAttribute": "constitution",
          "damageType": "slashing",
          "onSave": "none",
          "addAttributeToAttack": true
        }
      }
    ]
  },
  "auxiliary-clear-lance-espadachim": {
    "description": "<div class=\"op-book-text\"><p>Usando o impulso do golpe com sua espada, você se lança em qualquer direção, até um local desocupado à sua escolha, dentro do alcance da Técnica. Esse movimento não provoca reações de nenhum tipo, mesmo aquelas que ignoram esse tipo de característica, como “Ataque de Oportunidade Superior”. Logo após usar essa característica, a próxima jogada de ataque (comum) que você fizer antes do final do seu turno terá vantagem. Alternativamente: Você pode receber apenas o deslocamento dessa Técnica, gastando 2 PP.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Até 21 metros, Linha Requisito Ação Bônus, 1 Arma Cortante</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 21 metros, Linha",
      "requirements": "Ação Bônus, 1 Arma Cortante",
      "powerCost": 6,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 78
  },
  "technique-ittoryu-sanjuroku-36-pound-hou-espadachim": {
    "description": "<div class=\"op-book-text\"><p>Este ataque usa o próprio ar para aumentar a distância do alcance, realizando um balanço circular criando um projétil em espiral. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. &lt;Sanbyakurokuju (360) Pound Ho&gt; No 16º nível, você pode usar esta Técnica como uma de 6º Grau, seu dano aumenta para 12d6 de dano Cortante, o alcance se torna 33 metros em Cone e custa 9 PP.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Até 27 metros, Cone Requisito 1 Arma Cortante, Ação Poderosa Dano 8d6 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 27 metros, Cone",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 6,
      "damageFormula": "8d6",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half"
    },
    "page": 78,
    "variants": [
      {
        "id": "360-pound-hou",
        "name": "360 Pound Ho · nível 16",
        "activity": {
          "activation": "powerful",
          "attribute": "strength",
          "proficient": true,
          "powerCost": 9,
          "damageFormula": "12d6",
          "range": "Até 33 metros, Cone",
          "duration": "Instantâneo",
          "requirements": "1 Arma Cortante, Ação Poderosa",
          "concentration": false
        },
        "resolution": {
          "kind": "save",
          "saveAttribute": "dexterity",
          "damageType": "slashing",
          "onSave": "half",
          "addAttributeToAttack": true
        }
      }
    ]
  },
  "technique-biken-blue-bird-espadachim": {
    "description": "<div class=\"op-book-text\"><p>Uma única estocada rápida e precisa, em uma jogada de ataque (Técnicas) corpo a corpo com arma. Alternativamente: Você pode decidir usar esta Técnica com sua reação ao ser alvo de uma jogada de ataque (comum ou Técnicas) ou Salvaguardas de Força ou Destreza. Fazendo com que o ataque seja executado com velocidade, mas seja interrompido na metade, criando uma barreira de ar à sua frente e protegendo de qualquer dano você e a área de um Cone de 6 metros, atrás de você.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 10d10 de dano Perfurante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 8,
      "damageFormula": "10d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "piercing",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 78
  },
  "auxiliary-kiai-no-tate-espadachim": {
    "description": "<div class=\"op-book-text\"><p>Ao ser alvo de uma jogada de ataque (comum ou Técnicas) ou Salvaguarda para reduzir ou não sofrer dano, você eleva o seu espírito ao máximo e consegue resistir a qualquer dor. Diante disso, até o final do seu turno, qualquer dano causado a você não consegue diminuir os seus Pontos de Vida para menos de 1 ponto.</p><p>10 Pontos de Poder Duração Até o final do seu turno Alcance Pessoal Requisito Reação</p></div>",
    "activity": {
      "duration": "Até o final do seu turno",
      "range": "Pessoal",
      "requirements": "Reação",
      "powerCost": 10,
      "activation": "reaction",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 78
  },
  "technique-ittoryu-dai-shinkan-espadachim": {
    "description": "<div class=\"op-book-text\"><p>Uma jogada de ataque (Técnicas) corpo a corpo com um corte executado com tanta pressão que desestabiliza o equilíbrio do alvo . A criatura atingida deve ser bem -sucedida em uma Salvaguarda de Constituição ou receberá a condição “ Atordoado”, até o final do próximo turno da criatura.</p><p>12 Pontos de Poder Duração Instantâneo Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 9d10 de dano Cortante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 12,
      "damageFormula": "9d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution"
    },
    "page": 78
  },
  "technique-kamusari-espadachim": {
    "description": "<div class=\"op-book-text\"><p>Um corte feito com toda a força do espadachim, em uma jogada de ataque (Técnicas) corpo a corpo. O impacto empurra a criatura, com categoria de tamanho Grande ou menor, para um espaço desocupado a até 9 metros de distância dela, caso ela não passe em uma Salvaguarda de Força. Durante o empurrão, se a criatura bater em um objeto ou estrutura com mais de 1,5 metro de raio, ela receberá 3d8 de dano extra.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 14d10 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 14,
      "damageFormula": "14d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "attack",
      "saveAttribute": "strength",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "strength"
    },
    "page": 78
  },
  "technique-overthrow-lutador": {
    "description": "<div class=\"op-book-text\"><p>Realizando uma jogada de ataque (Técnicas) corpo a corpo, você desfere um golpe que joga uma criatura, com categoria de tamanho Grande ou menor, com toda a força contra o chão. A criatura atingida deve ser bem -sucedida em uma Salvaguarda de Constituição ou receberá a condição “Caído”.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 2d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 2,
      "damageFormula": "2d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution",
      "secondaryStatus": "prone"
    },
    "page": 88
  },
  "auxiliary-hard-block-lutador": {
    "description": "<div class=\"op-book-text\"><p>Ao ser alvo de uma jogada de ataque (comum ou Técnicas), ou de uma Salvaguarda de Força ou Destreza, você pode usar sua reagir rapidamente para proteger o corpo e criar uma reserva de redução de dano igual a 6d8. Sempre que sofrer dano, reduza- o usando essa reserva, diminuindo dela uma quantidade igual ao dano evitado. Você pode gastar 1 Ponto de Poder para adicionar 2d8 a essa reserva, até o limite máximo de 20d8.</p><p>2 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Reação</p></div>",
    "activity": {
      "duration": "Até o início do seu próximo turno",
      "range": "Pessoal",
      "requirements": "Reação",
      "powerCost": 2,
      "activation": "reaction",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 89
  },
  "technique-power-shoot-lutador": {
    "description": "<div class=\"op-book-text\"><p>Você realiza uma jogada de ataque (Técnicas) corpo a corpo com um chute poderoso, ao acertar o inimigo. O impacto empurra a criatura, com categoria de tamanho Grande ou menor, para um espaço desocupado a até 6 metros de distância dela, caso ela não passe em u ma Salvaguarda de Força. Durante o empurrão, se a criatura bater em um objeto ou estrutura com mais de 1,5 metro de raio, ela receberá 2d8 de dano extra.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 3d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 4,
      "damageFormula": "3d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "strength",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "strength"
    },
    "page": 88
  },
  "technique-kick-course-lutador": {
    "description": "<div class=\"op-book-text\"><p>Você realiza uma jogada de ataque (Técnicas) corpo a corpo que lança o inimigo para uma distância de até 15 metros de altura. A criatura se mantém no alto até o final do próximo turno dela, entrando em queda livre no início do turno seguinte dela. Alternativamente: Você pode lançar uma criatura voluntária, de tamanho Médio ou menor, por até 30 metros em qualquer direção, sem causar qualquer dano a ela diretamente (danos de queda, por exemplo, são aplicados normalmente).</p><p>6 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 5d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 6,
      "damageFormula": "5d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 88
  },
  "auxiliary-rage-uppercut-lutador": {
    "description": "<div class=\"op-book-text\"><p>Ao ser alvo de uma jogada de ataque (comum) corpo a corpo de uma criatura, você pode usar sua reação para desferir um soco ascendente contra ela, realizando uma jogada de ataque (Técnicas) corpo a corpo contra sua cabeça ou corpo. Em caso de acerto, a criatura sofre 3d10 de dano Contundente e fica desestabilizada. Ela deve ser bem -sucedida em uma Salvaguarda de Constituição ou receberá a condição “Atordoado” até o final do próximo turno dela.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Reação</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Reação",
      "powerCost": 6,
      "activation": "reaction",
      "concentration": false,
      "damageFormula": "3d10"
    },
    "resolution": {
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "damageType": "bludgeoning",
      "secondarySaveAttribute": "constitution",
      "secondaryStatus": "stunned",
      "secondaryStatusNextTurn": true
    },
    "page": 89
  },
  "technique-kick-overdrive-lutador": {
    "description": "<div class=\"op-book-text\"><p>Com uma jogada de ataque (Técnicas) corpo a corpo você desfere inúmeros golpes. A criatura atingida deve ser bem -sucedida em uma Salvaguarda de Constituição ou perderá metade do deslocamento total, até o final do próximo turno dela. Se o resultado do tes te for menor que 8 + seu modificador de Força o efeito durará até que o alvo termine um descanso longo.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 8d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 8,
      "damageFormula": "8d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution"
    },
    "page": 89
  },
  "technique-rotary-pain-lutador": {
    "description": "<div class=\"op-book-text\"><p>Com uma jogada de ataque (Técnicas) corpo a corpo você agarra um objeto ou criatura Média por um dos membros e gira seu corpo , acertando outras criaturas, objetos, chão, etc. Toda criatura a até 1,5 metro de você deve fazer uma Salvaguarda de Destreza. Sofrendo metade do dano se falhar ou nenhum dano se for bem-sucedida.</p><p>10 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 10d8 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 10,
      "damageFormula": "10d8",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "kind": "attack",
      "damageType": "bludgeoning",
      "addAttributeToAttack": true
    },
    "page": 89,
    "variants": [
      {
        "id": "area",
        "name": "Rotary Pain · criaturas ao redor",
        "activity": {
          "activation": "other",
          "attribute": "strength",
          "proficient": true,
          "powerCost": 0,
          "damageFormula": "floor(10d8 / 2)",
          "range": "Até 1,5 metro, Emanação",
          "duration": "Instantâneo",
          "requirements": "Ação Poderosa"
        },
        "resolution": {
          "kind": "save",
          "saveAttribute": "dexterity",
          "onSave": "none",
          "damageType": "bludgeoning"
        }
      }
    ]
  },
  "auxiliary-dempsey-roll-lutador": {
    "description": "<div class=\"op-book-text\"><p>Você assume uma postura que garante a união perfeita de esquivas e golpes. Enquanto a Técnica durar, todas as suas jogadas de ataque (comum) corpo a corpo desarmado recebem vantagem e todas as jogadas de ataque (comum) corpo a corpo contra você recebem desvantagem. Além disso, enquanto essa Técnica durar, você pode usar uma ação bônus para receber duas jogadas de ataque (comum) adicionais, quando usar a ação “Atacar”.</p><p>10 Pontos de Poder Duração Até 1 minuto Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até 1 minuto",
      "range": "Pessoal",
      "requirements": "Ação Bônus",
      "powerCost": 10,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 89
  },
  "technique-tekken-lutador": {
    "description": "<div class=\"op-book-text\"><p>Você realiza uma jogada de ataque (Técnicas) corpo a corpo rápido e preciso, sem chance de errar, contra uma criatura que recebe a condição “Atordoado”, até o final do próximo turno da criatura, sem a necessidade de uma Salvaguarda.</p><p>12 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 9d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 12,
      "damageFormula": "9d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true,
      "autoHit": true,
      "status": "stunned",
      "statusNextTurn": true
    },
    "page": 89
  },
  "technique-berserker-barrage-lutador": {
    "description": "<div class=\"op-book-text\"><p>Com uma jogada de ataque (Técnicas) corpo a corpo contra uma criatura, você libera uma longa sequência de golpes poderosos com toda a sua força, excedendo os limites de dano causado por Técnicas comuns. Alternativamente: Quando você cair a 0 Pontos de Vida, caso não morra e não esteja com a condição “Incapacitado”, você pode usar sua reação para realizar esta Técnica sem utilizar Pontos de Poder (o dano se tornará 10d10), antes de receber a condição “Inconsciente”. Após usar esta característica, você não poderá usá- la novamente até o término de um descanso longo. Além disso, após concluir o primeiro descanso longo, você recebe 2 Níveis de Exaustão.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 17d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 14,
      "damageFormula": "17d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 89
  },
  "technique-ninpo-raisen-no-jutsu-ninja": {
    "description": "<div class=\"op-book-text\"><p>Usando sua arte ninja, você libera uma corrente elétrica que atravessa seus inimigos. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. &lt;Ninpo – Raikiri Rendan&gt; No 6º nível, você pode usar esta Técnica como uma de 3º Grau, seu dano aumenta para 6d8 de dano Elétrico e custa 5 PP.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 9 metros de comprimento e 1,5 metro de largura, Linha Requisito Ação Poderosa Dano 2d8 de dano Elétrico Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 9 metros de comprimento e 1,5 metro de largura, Linha",
      "requirements": "Ação Poderosa",
      "powerCost": 2,
      "damageFormula": "2d8",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "lightning",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half"
    },
    "page": 94,
    "variants": [
      {
        "id": "raikiri-rendan",
        "name": "Raikiri Rendan · nível 6",
        "activity": {
          "activation": "powerful",
          "attribute": "dexterity",
          "proficient": true,
          "duration": "Instantâneo",
          "range": "Até 9 metros de comprimento e 1,5 metro de largura, Linha",
          "requirements": "Ação Poderosa",
          "powerCost": 5,
          "damageFormula": "6d8",
          "concentration": false
        },
        "resolution": {
          "damageType": "lightning",
          "kind": "save",
          "saveAttribute": "dexterity",
          "onSave": "half"
        }
      }
    ]
  },
  "auxiliary-ninpo-kawarimi-no-jutsu-ninja": {
    "description": "<div class=\"op-book-text\"><p>Antes de sofrer danos, você se transporta para um local que você possa ver dentro do alcance e troca de lugar com um único objeto inanimado, que não esteja preso ou amarrado, que você possa ver no alcance. O objeto alvo deve ser capaz de caber inteiro dentro do mesmo local que você estava ocupando. Junto a isso, você deve jogar um d10 para determinar o quanto de dano foi transferido ao objeto que lhe substituiu. Tendo os seguintes resultados, de acordo com o valor do resultado do dado: 1 - 5: Você sofre metade do dano + 1d10 (arredondado para baixo e não pode ser maior que o dano original). 6 - 8: Você sofre metade do dano (arredondado para baixo). 9 - 10: Você não sofre dano nenhum.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 6 metros de raio, Esfera Requisito Reação</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 6 metros de raio, Esfera",
      "requirements": "Reação",
      "powerCost": 2,
      "activation": "reaction",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 95
  },
  "technique-ninpo-ryuka-no-jutsu-ninja": {
    "description": "<div class=\"op-book-text\"><p>Usando sua arte ninja, você pode cuspir uma gigantesca bola de fogo. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>3 Pontos de Poder Duração Instantâneo Alcance Até 15 metros, Cone Requisito Ação Poderosa Dano 4d6 de dano de Fogo Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 15 metros, Cone",
      "requirements": "Ação Poderosa",
      "powerCost": 3,
      "damageFormula": "4d6",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half"
    },
    "page": 94
  },
  "technique-hana-shuriken-ninja": {
    "description": "<div class=\"op-book-text\"><p>Utilizando todo o seu foco nos ataques, você lança 6 shuriken, com o máximo de eficiência, potencializando o dano e sem chanc e de errar, forçando os projéteis a fazerem curvas até chegarem ao alvo. As shuriken atingem criaturas à sua escolha, que você possa ver e que estejam dentro do alcance. Todos os projéteis atingem simultaneamente e você pode direcion á-los para atingir uma única criatura ou várias (modificadores possíveis para a Técnica são aplicados apenas em um dos ataques).</p><p>6 Pontos de Poder Duração Instantâneo Alcance Até 21 metros, Linha Requisito 6 shuriken, Ação Poderosa Dano 1d6 de dano Perfurante (cada shuriken) Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 21 metros, Linha",
      "requirements": "6 shuriken, Ação Poderosa",
      "powerCost": 6,
      "damageFormula": "1d6",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "piercing",
      "kind": "attack",
      "addAttributeToAttack": true,
      "autoHit": true
    },
    "page": 94
  },
  "auxiliary-ninpo-enton-no-jutsu-ninja": {
    "description": "<div class=\"op-book-text\"><p>Usando uma forma de distração, como uma bomba de fumaça, você recebe a condição “Invisível”, enquanto a Técnica durar. Qualquer coisa que você esteja vestindo ou objetos pequenos que esteja carregando ficam invisíveis enquanto estiver na sua posse. A Técnica termina caso você ataque ou use outra Técnica qualquer.</p><p>7 Pontos de Poder Duração Até 1 minuto, Concentração Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até 1 minuto, Concentração",
      "range": "Pessoal",
      "requirements": "Ação Bônus",
      "powerCost": 7,
      "activation": "bonus",
      "concentration": true
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 95
  },
  "technique-ninpo-kazekiri-no-jutsu-ninja": {
    "description": "<div class=\"op-book-text\"><p>Usando sua arte ninja, você libera poderosos ventos cortantes contra uma criatura, em uma jogada de ataque (Técnicas) à distâ ncia.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Até 27 metros, Linha Requisito Ação Poderosa Dano 8d10 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 27 metros, Linha",
      "requirements": "Ação Poderosa",
      "powerCost": 6,
      "damageFormula": "8d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 94
  },
  "technique-ninpo-goukakyuu-no-jutsu-ninja": {
    "description": "<div class=\"op-book-text\"><p>Usando sua arte ninja, você libera uma bola de fogo persistente que explode em um ponto de origem escolhido dentro do limite do alcance da Técnica, mantendo um fogo de 9 metros de raio. Uma criatura deve realizar uma Salvaguarda de Destreza na primeira vez que ela entrar no fogo ou que o fogo entrar no espaço dela, incluindo quando o fogo apareceu, e a cada vez que ela iniciar o turno dentro do fogo, todos esses testes sendo feitos com desvantagem. Uma criatura sofre todo o dano se falhar, ou metade desse dano se o btiver sucesso.</p><p>8 Pontos de Poder Duração Até 1 minuto Alcance Até 33 metros, Linha Requisito Ação Poderosa Dano 5d6 de dano de Fogo Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Até 1 minuto",
      "range": "Até 33 metros, Linha",
      "requirements": "Ação Poderosa",
      "powerCost": 8,
      "damageFormula": "5d6",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half"
    },
    "page": 94
  },
  "auxiliary-ninpo-bunshin-no-jutsu-ninja": {
    "description": "<div class=\"op-book-text\"><p>Dez duplicatas ilusórias de você aparecem em lugares à sua escolha dentro do alcance da Técnica. Enquanto a Técnica durar, os clones se movem com você e copiam as suas ações, trocando de posição, tornando impossível rastrear qual imagem é real. Você pode dissipar os clones sem usar uma ação. Cada vez que uma criatura mirar você com uma jogada de ataque (comum ou Técnicas) enquanto a Técnica durar, role um d20 para determinar se o atacante, em vez de você, mira uma das suas duplicatas. Se você tiver dez clones, você deve rolar um resultado 6 ou maior para mudar o alvo do ataque para um clone. Com nove duplicatas, você deve rolar um 7 ou maior. Com oito duplicatas, você deve rolar um 8 ou maior e assim por diante. A CR de uma duplicata é igual a 10 + seu modificador de Destreza. Se um ataque atingir uma duplicata, ela é destruída. Uma duplicata só pode ser destruída por um ataque que a atinja fisicamente. Ela ignora todos os outros danos e outros tipos de efeitos. A Técnica acaba quando todos os clones forem destruídos. Uma criatura não pode ser afetada por essa Técnica se não puder enxergar, se ela contar com outros sentidos além da visão, como percepção às cegas, ou se ela puder perceber ilusões como falsas.</p><p>9 Pontos de Poder Duração Até 2 minutos Alcance Até 6 metros de raio, Esfera Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até 2 minutos",
      "range": "Até 6 metros de raio, Esfera",
      "requirements": "Ação Bônus",
      "powerCost": 9,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 95
  },
  "technique-ninpo-kintama-tsubushi-ninja": {
    "description": "<div class=\"op-book-text\"><p>Você analisa e ataca o local mais sensível e vulnerável de um inimigo, arremessando uma esfera de metal, uma pedra ou qualquer objeto similar, dentro do alcance da Técnica. O alvo escolhido recebe o dano e a condição “Atordoado” automaticamente, sem a necessidade de uma jogada de ataque ou uma Salvaguarda. O alvo atordoado deve realizar uma Salvaguarda de Constituição no final de cada um dos turnos dele, enquanto a Técnica durar. Se obtiver sucesso na Salvaguarda, o efeito de atordoamento termina.</p><p>12 Pontos de Poder Duração Até 1 minuto Alcance Até 39 metros, Linha Requisito Ação Poderosa Dano 6d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Até 1 minuto",
      "range": "Até 39 metros, Linha",
      "requirements": "Ação Poderosa",
      "powerCost": 12,
      "damageFormula": "6d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "autoHit": true
    },
    "page": 95
  },
  "technique-ninpo-kanashibari-no-jutsu-ninja": {
    "description": "<div class=\"op-book-text\"><p>Usando sua arte ninja, você escolhe uma criatura que você possa ver e que esteja dentro do alcance, para impor a condição “Paralisado”, sem que ela faça uma Salvaguarda, enquanto a Técnica durar. Ao final de cada um dos seus turnos, você deve ser bem-sucedido em uma Salvaguarda de Vontade CD 8, para manter esta Técnica. Essa CD aumenta em +1 para cada 10 PV que a criatura afetada perdeu, desde o início dessa Técnica. Enquanto a Técnica durar, você também estará com a condição “ Paralisado” (não impede a concentração dessa Técnica) e pode encerrá-la a qualquer momento, sem precisar gastar uma ação.</p><p>14 Pontos de Poder Duração Especial, Concentração Alcance Até 9 metros, Linha Requisito Ação Poderosa Dano Nenhum Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Especial, Concentração",
      "range": "Até 9 metros, Linha",
      "requirements": "Ação Poderosa",
      "powerCost": 14,
      "activation": "powerful",
      "concentration": true
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 95
  },
  "technique-death-wink-okama-kenpo": {
    "description": "<div class=\"op-book-text\"><p>Piscando os olhos, cria uma rajada de ar similar a um soco, executando uma poderosa jogada de ataque (Técnicas) à distância. Essa jogada de ataque não recebe desvantagem em alvos que estejam a 1,5 metro de você. &lt;Galaxy Wink&gt; No 6º nível, você pode usar esta Técnica como uma de 3º Grau, seu dano aumenta para 6d6 de dano Contundente, o alcance se torna um Cone de 18 metros e custa 5 PP. Você desfere várias piscadas com os olhos, criando rajadas de ar em direção aos inimigos, como se fosse uma metralhadora. Toda criatura, à sua escolha, dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 9 metros, Linha Requisito Ação Poderosa Dano 2d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 9 metros, Linha",
      "requirements": "Ação Poderosa",
      "powerCost": 2,
      "damageFormula": "2d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 99,
    "variants": [
      {
        "id": "galaxy-wink",
        "name": "Galaxy Wink · nível 6",
        "activity": {
          "activation": "powerful",
          "attribute": "strength",
          "proficient": true,
          "powerCost": 5,
          "damageFormula": "6d6",
          "range": "Até 18 metros, Cone",
          "duration": "Instantâneo",
          "requirements": "Ação Poderosa",
          "concentration": false
        },
        "resolution": {
          "kind": "save",
          "saveAttribute": "dexterity",
          "damageType": "bludgeoning",
          "onSave": "half",
          "addAttributeToAttack": true
        }
      }
    ]
  },
  "auxiliary-rolling-aesthe-okama-kenpo": {
    "description": "<div class=\"op-book-text\"><p>Você pode usar uma reação para se jogar no chão, rolando graciosamente em desespero. Quando você for alvo de um efeito que exige uma Salvaguarda de Destreza para sofrer metade do dano, você não sofre dano algum se passar, e somente metade do dano se falhar.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Pessoal Requisito Reação</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Pessoal",
      "requirements": "Reação",
      "powerCost": 2,
      "activation": "reaction",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 100
  },
  "technique-ballet-chop-okama-kenpo": {
    "description": "<div class=\"op-book-text\"><p>Um golpe rápido que atinge o inimigo nos olhos com uma jogada de ataque (Técnicas) corpo a corpo na forma de um tapa, em partes sensíveis do rosto. O alvo atingido receberá desvantagem na próxima Salvaguarda que fizer até o final do seu próximo turno.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 4d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 4,
      "damageFormula": "4d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 99
  },
  "technique-bombardier-okama-kenpo": {
    "description": "<div class=\"op-book-text\"><p>Uma série de ataques rápidos em uma jogada de ataque (Técnicas) corpo a corpo com uma margem de acerto crítico 19-20. &lt;Bombardier Arabesque&gt; No 12º nível, você pode usar esta Técnica como uma de 5º Grau, seu dano aumenta para 9d10 de dano Contundente, a margem de acerto crítico muda para 18-20 e custa 10 PP.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 6d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 6,
      "damageFormula": "6d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "addAttributeToAttack": true,
      "criticalThreshold": 19
    },
    "page": 99,
    "variants": [
      {
        "id": "bombardier-arabesque",
        "name": "Bombardier Arabesque · nível 12",
        "activity": {
          "activation": "powerful",
          "attribute": "strength",
          "proficient": true,
          "powerCost": 10,
          "damageFormula": "9d10",
          "range": "Toque",
          "duration": "Instantâneo",
          "requirements": "Ação Poderosa",
          "concentration": false
        },
        "resolution": {
          "kind": "attack",
          "saveAttribute": "constitution",
          "damageType": "bludgeoning",
          "onSave": "none",
          "addAttributeToAttack": true,
          "criticalThreshold": 18
        }
      }
    ]
  },
  "auxiliary-conforto-okama-kenpo": {
    "description": "<div class=\"op-book-text\"><p>Você consegue motivar uma criatura, fazendo seu deslocamento aumentar em 6 metros, aumentar +1 de bônus na CR, ter vantagem em Salvaguardas de Destreza e ganhar uma ação adicional em cada um dos turnos dele. A ação pode ser usada apenas para realizar as ações de “Atacar” (um ataque, apenas), “Disparada”, “Esconder” ou “Usar um Objeto”. Quando a Técnica acabar, o alvo não poderá se mover ou realizar ações até depois do seu próximo turno, à medida que uma onda de letargia toma conta dele.</p><p>9 Pontos de Poder Duração Até 1 minuto Alcance Toque Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até 1 minuto",
      "range": "Toque",
      "requirements": "Ação Bônus",
      "powerCost": 9,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 100
  },
  "technique-keri-pointe-okama-kenpo": {
    "description": "<div class=\"op-book-text\"><p>Você salta ao ar e chuta o inimigo realizando uma jogada de ataque (Técnicas) corpo a corpo com ambos os pés. O impacto empur ra a criatura, com categoria de tamanho Grande ou menor, para um espaço desocupado a até 9 metros de distância dela, caso ela não passe em uma Salvaguarda de Força. Durante o empurrão, se a criatura bater em um objeto ou estrutura com mais de 1,5 metro de raio, ela receberá 3d8 de dano extra.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 7d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 8,
      "damageFormula": "7d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "strength",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "strength"
    },
    "page": 99
  },
  "technique-grand-fouette-ano-natsu-no-hi-no-memoir-okama-kenpo": {
    "description": "<div class=\"op-book-text\"><p>Depois de girar o corpo, você executa uma jogada de ataque (Técnicas) corpo a corpo contra uma criatura. Se o alvo escolhido estiver com 100 Pontos de Vida ou menos, ele receberá a condição “ Estremecido”, por até 1 minuto. Do contrário, essa Técnica não produz esse efeito. O alvo estremecido deve realizar uma Salvaguarda de Constituição no final de cada um dos turnos dele. Se obtiver sucesso na Salvaguarda, o efeito termina.</p><p>10 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 8d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 10,
      "damageFormula": "8d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution"
    },
    "page": 100
  },
  "auxiliary-furia-okama-okama-kenpo": {
    "description": "<div class=\"op-book-text\"><p>Você encara um inimigo, que já tenha ferido você ou uma criatura aliada. A criatura alvo deve ser bem -sucedida em uma Salvaguarda de Vontade ou será afetada por esta Técnica enquanto ela durar. O deslocamento do alvo afetado é reduzido pela metade, ele sofre -2 de penalidade na Classe de Resistência, -5 nas Salvaguardas de Destreza e não pode usar reações. No turno dele, ele pode usar ou uma ação ou uma ação bônus, mas não ambas. Independentemente das habilidades da criatura, ela não poderá realizar mais de uma jogada de ataque (comum) corpo a corpo ou à distância durante o turno dela. A criatura perde todos os seus Pontos de Vida temporários e fica impossibilitada de recuperar Pontos de Vida, até a Técnica acabar.</p><p>10 Pontos de Poder Duração Até 1 minuto Alcance Até 9 metros, Linha Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até 1 minuto",
      "range": "Até 9 metros, Linha",
      "requirements": "Ação Bônus",
      "powerCost": 10,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "save",
      "saveAttribute": "will",
      "onSave": "none"
    },
    "page": 100
  },
  "technique-ohikae-na-fouette-okama-kenpo": {
    "description": "<div class=\"op-book-text\"><p>Realizando uma cambalhota para trás no ar, para conseguir desferir uma jogada de ataque (Técnicas) corpo a corpo com um poder oso chute em uma criatura. O alvo deste ataque deve fazer uma Salvaguarda de Constituição, recebendo a condição “Atordoado” até o final do seu próximo turno, se falhar.</p><p>12 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 9d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 12,
      "damageFormula": "9d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution",
      "secondaryStatus": "stunned",
      "secondaryStatusNextTurn": true
    },
    "page": 100
  },
  "technique-newkama-kenpo-ogi-mudade-shori-ken-okama-kenpo": {
    "description": "<div class=\"op-book-text\"><p>Você apunhala as suas mãos rapidamente em seu oponente, com uma força sobre -humana, em várias partes de sua cabeça em uma jogada de ataque (Técnicas) corpo a corpo. Ao ser acertado, o alvo desta Técnica deve passar em uma Salvaguarda de Constituição ou receberá a condição “Atordoado” até o final do próximo turno dele. Caso seja bem-sucedido, ele deve escolher entre se mover, realizar uma ação, ou realizar uma ação bônus; ele pode fazer apenas uma das três coisas, até o final do próximo turno dele.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 10d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Poderosa",
      "powerCost": 14,
      "damageFormula": "10d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "constitution",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "constitution",
      "secondaryStatus": "stunned",
      "secondaryStatusNextTurn": true
    },
    "page": 100
  },
  "technique-kiri-zutsumi-samurai": {
    "description": "<div class=\"op-book-text\"><p>Você dispara um corte voador contra uma criatura, em uma jogada de ataque (Técnicas) à distância. A próxima jogada de ataque da criatura atingida receberá desvantagem. &lt;Fuujin&gt; No 6º nível, você pode usar esta Técnica como uma de 3º Grau, seu dano aumenta para 6d10 de dano Cortante, o alcance muda para 15 metros em Linha e custa 5 PP.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 9 metros, Linha Requisito 1 Arma Cortante, Ação Poderosa Dano 2d10 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 9 metros, Linha",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 2,
      "damageFormula": "2d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 111,
    "variants": [
      {
        "id": "fuujin",
        "name": "Fuujin · nível 6",
        "activity": {
          "activation": "powerful",
          "attribute": "strength",
          "proficient": true,
          "powerCost": 5,
          "damageFormula": "6d10",
          "range": "Até 15 metros, Linha",
          "duration": "Instantâneo",
          "requirements": "1 Arma Cortante, Ação Poderosa",
          "concentration": false
        },
        "resolution": {
          "kind": "attack",
          "saveAttribute": "constitution",
          "damageType": "slashing",
          "onSave": "none",
          "addAttributeToAttack": true
        }
      }
    ]
  },
  "auxiliary-kiri-shigure-samurai": {
    "description": "<div class=\"op-book-text\"><p>Ao realizar uma Salvaguarda de Força ou Destreza, você pode executar um corte que reduz 2d8 do dano causado a você e a todas as criaturas em um cone de até 12 metros atrás de você. Caso o ataque seja totalmente reduzido, ele é refletido em um cone de 6 metros na sua frente. Toda criatur a dentro da área da Técnica deve fazer uma Salvaguarda de Destreza, sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. Você pode gastar 1 Ponto de Poder para adicionar 1d8 à redução de dano, até um total de 10d8. Alternativamente: Ao ser alvo de uma jogada de ataque (comum ou Técnicas) à distância, você pode reduzir o ataque conforme as regras estabelecidas, defletindo e causando danos apenas à criatura atacante, desde que você consiga vê -la e ela esteja a até 9 metros de você.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Reação, 1 Arma Cortante</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Reação, 1 Arma Cortante",
      "powerCost": 2,
      "activation": "reaction",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 112
  },
  "technique-zansetsu-gama-samurai": {
    "description": "<div class=\"op-book-text\"><p>Com o balançar da sua arma, você libera vários cortes, no formato de foices circulares, na direção dos seus inimigos. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>3 Pontos de Poder Duração Instantâneo Alcance Até 15 metros, Cone Requisito 1 Arma Cortante, Ação Poderosa Dano 4d6 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 15 metros, Cone",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 3,
      "damageFormula": "4d6",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half"
    },
    "page": 111
  },
  "technique-gun-modoki-samurai": {
    "description": "<div class=\"op-book-text\"><p>Com uma grande força concentrada nas pernas, você se lança contra uma criatura com sua lâmina projetada para frente, fazendo um golpe poderoso com uma jogada de ataque (Técnicas) corpo a corpo. A criatura atingida deve ser bem-sucedida em uma Salvaguarda de Força ou receberá a condição “Caído”.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 6d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 6,
      "damageFormula": "6d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "bludgeoning",
      "kind": "attack",
      "saveAttribute": "strength",
      "addAttributeToAttack": true,
      "secondarySaveAttribute": "strength",
      "secondaryStatus": "prone"
    },
    "page": 111
  },
  "auxiliary-engetsu-samurai": {
    "description": "<div class=\"op-book-text\"><p>Você assume uma postura que facilita seus ataques e realiza 2 jogadas de ataque (comum) rápidas contra uma criatura inimiga, em conjunto com sua ação “Atacar”. Alternativamente: Você pode gastar apenas 1 PP para usar essa Técnica como reação e fazer uma Salvaguarda de Força ou Destreza com vantagem.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "Ação Bônus",
      "powerCost": 4,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 112
  },
  "technique-amano-gawa-samurai": {
    "description": "<div class=\"op-book-text\"><p>Você realiza um poderoso golpe circular que atinge todos a sua volta. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Até 9 metros de raio, Esfera Requisito 1 Arma Cortante, Ação Poderosa Dano 8d6 de dano Cortante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Até 9 metros de raio, Esfera",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 6,
      "damageFormula": "8d6",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half"
    },
    "page": 112
  },
  "technique-togen-shirataki-samurai": {
    "description": "<div class=\"op-book-text\"><p>Usando grande força em seus braços, você libera uma onda cortante com grande alcance, fazendo uma jogada de ataque (Técnicas) à distância contra uma criatura.</p><p>8 Pontos de Poder Duração Instantâneo Alcance 33 metros, Linha Requisito 2 Armas Cortantes, Ação Poderosa Dano 10d10 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "33 metros, Linha",
      "requirements": "2 Armas Cortantes, Ação Poderosa",
      "powerCost": 8,
      "damageFormula": "10d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "attack",
      "addAttributeToAttack": true
    },
    "page": 112
  },
  "auxiliary-mangetsu-samurai": {
    "description": "<div class=\"op-book-text\"><p>Você pode usar sua própria força de vontade e orgulho para reduzir o impacto da fadiga e ferimentos do seu corpo, recebendo 2d10 Pontos de Vida temporários, enquanto a Técnica durar. Você pode gastar 1 Ponto de Poder para adicionar 1d10 PV temporários, até um total de 7d10. Alternativamente: Você pode gastar 5 PP para reduzir 1 Nível de Exaustão do seu corpo.</p><p>5 Pontos de Poder Duração Até 1 minuto Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {
      "duration": "Até 1 minuto",
      "range": "Pessoal",
      "requirements": "Ação Bônus",
      "powerCost": 5,
      "activation": "bonus",
      "concentration": false
    },
    "resolution": {
      "kind": "utility"
    },
    "page": 112
  },
  "technique-dohatsu-kohai-samurai": {
    "description": "<div class=\"op-book-text\"><p>Usando um rápido saque da sua espada, você libera cortes de espadas perfurantes ao seu redor. Toda criatura que esteja a até 1,5 metro de você deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>9 Pontos de Poder Duração Instantâneo Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 12d8 de dano Perfurante Ataque Combinado Possível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 9,
      "damageFormula": "12d8",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "piercing",
      "kind": "save",
      "saveAttribute": "dexterity",
      "onSave": "half"
    },
    "page": 112
  },
  "technique-togen-totsuka-samurai": {
    "description": "<div class=\"op-book-text\"><p>A Técnica mais poderosa de um dos maiores samurais da história. Você desfere um corte no formato de um “X” com uma jogada de ataque (Técnicas) corpo a corpo em uma criatura. A criatura atingida recebe a condição “ Sangramento”, sem necessidade de uma Salvaguarda e sofrendo o dano desse sangramento em dobro.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 13d10 de dano Cortante Ataque Combinado Impossível</p></div>",
    "activity": {
      "duration": "Instantâneo",
      "range": "Toque",
      "requirements": "1 Arma Cortante, Ação Poderosa",
      "powerCost": 14,
      "damageFormula": "13d10",
      "activation": "powerful",
      "concentration": false
    },
    "resolution": {
      "damageType": "slashing",
      "kind": "attack",
      "addAttributeToAttack": true,
      "status": "bleeding"
    },
    "page": 112
  },
  "technique-uchimizu-carateca-homem-peixe": {
    "description": "<div class=\"op-book-text\"><p>Juntando a água presente na atmosfera, você dispara uma lança de água como um projétil de alta velocidade em uma jogada de ataque (Técnicas) à distância. Se a lança atingir a criatura, ela deve ser bem -sucedida em uma Salvaguarda de Constituição ou receberá a condição “Sangramento”. &lt;Gyojin Jujutsu – Yabusame&gt; No 6º nível, você pode usar esta Técnica como uma de 3º Grau, seu dano aumenta para 6d6 de dano Perfurante, o alcance se torna um Cone de 18 metros e custa 5 PP. Concentrando água em todo o braço, você lança dezenas de gotas d&#x27;água como projéteis em alta velocidade. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 9 metros, Linha Requisito Ação Poderosa Dano 2d10 de dano Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 64
  },
  "auxiliary-shizurase-carateca-homem-peixe": {
    "description": "<div class=\"op-book-text\"><p>Ao ver um inimigo, dentro do alcance dessa técnica, prestes a realizar uma jogada de ataque (comum ou Técnicas), você rapidamente concentra e dispara um pequeno jato d’água contra a criatura, impondo desvantagem na jogada de ataque dele. Caso o ataque ainda acerte, o dano causado é reduzido em 2 dados (Técnicas) ou 10 pontos de dano (comum).</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 21 metros, Linha Requisito Reação</p></div>",
    "activity": {},
    "resolution": {},
    "page": 65
  },
  "technique-mawashigeri-carateca-homem-peixe": {
    "description": "<div class=\"op-book-text\"><p>Uma jogada de ataque (Técnicas) corpo a corpo com um chute giratório, feito com toda a força do corpo, contra uma criatura. O impacto empurra a criatura, com categoria de tamanho Grande ou menor, para um espaço desocupado a até 6 metros de distância dela, caso ela não passe em uma Salvaguarda de Força. Durante o empurrão, se a criatura bater em um objeto ou estrutura com mais de 1,5 metro de raio, ela receberá 2d8 de dano extra.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 3d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "strength"
    },
    "page": 64
  },
  "technique-samegawara-seiken-carateca-homem-peixe": {
    "description": "<div class=\"op-book-text\"><p>Você realiza uma jogada de ataque (Técnicas) corpo a corpo com um soco que libera uma onda de choque através do oponente. Se o ataque for bem -sucedido, você pode atingir um inimigo adicional que esteja na mesma linha de direção do golpe, a até 9 metros de distância. Esse inimigo deve fazer uma Salvaguarda de Destreza. Sofrend o todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 6d8 de dano Verdadeiro Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 64
  },
  "auxiliary-gyojin-karate-giganteum-carateca-homem-peixe": {
    "description": "<div class=\"op-book-text\"><p>Por um curto período, você amplifica sua capacidade de vibrar as moléculas de água que emanam pelo seu corpo. Enquanto esta Técnica durar, você recebe as seguintes características: Suas jogadas de ataque (comum) corpo a corpo desarmado causam o dobro de dano em estruturas; Criaturas recebem desvantagem em Salvaguardas contra as Técnicas deste Estilo de Combate; Todo o dano causado a você recebe uma redução de 5 pontos.</p><p>9 Pontos de Poder Duração Até 1 minuto, Concentração Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {},
    "page": 65
  },
  "technique-soshark-carateca-homem-peixe": {
    "description": "<div class=\"op-book-text\"><p>Você executa uma jogada de ataque (Técnicas) corpo a corpo contra uma criatura de categoria Grande ou menor. Se o ataque for bem - sucedido, a criatura deve realizar uma Salvaguarda de Força. Em caso de falha, ela sofre o dano da Técnica e a condição “Agarrado”. Enquanto a criatura estiver agarrada, ela sofre o dano da Técnica ao final de cada um dos seus turnos, e você terá vantagem em suas jogadas de ataque (comum ou Técnicas) contra ela. O alvo agarrado pode repetir a Salvaguarda ao final de cada um dos turnos dele, encerrando a condição em caso de sucesso.</p><p>8 Pontos de Poder Duração Até 1 minuto Alcance Toque Requisito Ação Poderosa Dano 3d6 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "strength"
    },
    "page": 65
  },
  "technique-yarinami-carateca-homem-peixe": {
    "description": "<div class=\"op-book-text\"><p>Você manipula a água próxima e cria uma corrente poderosa ao seu redor, liberando-a com grande velocidade e pressão em uma jogada de ataque (Técnicas) à distância. Esta onda se transforma em uma lâmina afiada que corta tudo em sua trajetória. O dano causado por essa Técnica é dobrado contra estruturas e possui uma margem de acerto crítico de 18-20. Esta Técnica só pode ser usada estando a 1,5 metro de grandes fontes de água.</p><p>10 Pontos de Poder Duração Instantâneo Alcance Até 33 metros, Linha Requisito 3.000 litros de água, Ação Poderosa Dano 10d10 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 65
  },
  "auxiliary-dai-uzu-carateca-homem-peixe": {
    "description": "<div class=\"op-book-text\"><p>Você começa a nadar em alta velocidade em círculos, aumentando gradativamente sua própria velocidade a cada volta e criando um redemoinho na superfície da água que cobre uma área de até 30 metros de raio. Durante a Técnica, você ficará “Incapacitado” (não impede a concentração dessa Técnica) e não poderá se mover livremente até que ela termine ou seja desfeita (nenhuma ação necessária). Navios na área do redemoinho devem fazer um Teste de Desastre Natural CD 16 para não ficarem presos até o término da Técnica. Criaturas na área devem fazer uma Salvaguarda de Força, repetindo o teste no início de cada turno para evitar ficarem presas novamente caso sejam bem-sucedidas no teste inicial. Enquanto a Técnica durar, você fica vulnerável a ataques direcionados à área do redemoinho. No entanto, sua Classe de Resistência aumenta em +6, e você recebe vantagem em todas as Salvaguardas.</p><p>8 Pontos de Poder Duração Até 10 minutos, Concentração Alcance Até 30 metros de raio e 30 metros de altura, Cilindro Requisito Estar em alto-mar ou uma grande área fluvial, Ação Bônus</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "strength"
    },
    "page": 65
  },
  "technique-gyojin-karate-ogi-buraikan-carateca-homem-peixe": {
    "description": "<div class=\"op-book-text\"><p>Concentrando a água da atmosfera em seu punho, você realiza uma jogada de ataque (Técnicas) corpo a corpo brutal que faz com que a água atravesse o corpo do oponente, estremecendo-o internamente. A criatura atingida deve ser bem-sucedida em uma Salvaguarda de Constituição ou receberá a condição “Letárgico”, por até 1 minuto. O alvo letárgico pode repetir a Salvaguarda ao fim de cada um de seus turnos, terminando a condição em si mesmo com um sucesso.</p><p>12 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 9d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 65
  },
  "technique-gyojin-karate-ogi-onigawara-seiken-carateca-homem-peixe": {
    "description": "<div class=\"op-book-text\"><p>Uma Técnica secreta do Caratê Homem-Peixe que traz à tona uma única jogada de ataque (Técnicas) corpo a corpo, carregada de puro poder bruto e intenção assassina. Essa jogada de ataque possui uma margem de acerto crítico de 18-20. Alternativamente: Você pode escolher causar 8d10 de dano com esta Técnica. Se o alvo escolhido tiver 100 Pontos de Vida ou menos, ele morre instantaneamente, em vez de receber o dano.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 14d10 de dano Verdadeiro Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 65
  },
  "technique-kick-shot-black-leg": {
    "description": "<div class=\"op-book-text\"><p>Um chute rápido contra uma criatura, com uma jogada de ataque (Técnica) corpo a corpo desarmado. A criatura atingida deve ser bem- sucedida em uma Salvaguarda de Constituição ou receberá desvantagem na sua próxima jogada de ataque (comum ou Técnicas). &lt;Kick Strike&gt; No 6º nível, você pode usar esta técnica como uma de 3º Grau, seu dano aumenta para 6d10 de dano Contundente e custa 5 PP.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 2d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 7
  },
  "technique-party-table-kick-course-black-leg": {
    "description": "<div class=\"op-book-text\"><p>Com suas mãos no chão, você gira o corpo e desfere chutes contra todos os inimigos ao seu redor. Toda a criatura dentro da área da técnica deve fazer uma Salvaguarda de Destreza, sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>3 Pontos de Poder Duração Instantâneo Alcance Até 1,5 metros, Esfera Requisito Ação Poderosa Dano 4d8 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 7
  },
  "technique-frites-assorties-black-leg": {
    "description": "<div class=\"op-book-text\"><p>Você desfere 3 chutes rápidos que provocam uma forte rajada de vento contra seus inimigos. Toda a criatura dentro da área da técnica deve fazer uma Salvaguarda de Destreza, sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>5 Pontos de Poder Duração Instantâneo Alcance Até 18 metros, Cone Requisito Ação Poderosa Dano 6d6 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 7
  },
  "technique-concasse-black-leg": {
    "description": "<div class=\"op-book-text\"><p>Você salta e gira no ar várias vezes para realizar um chute implacável com uma jogada de ataque (Técnicas) corpo a corpo desarmado contra uma criatura. A criatura atingida deve ser bem -sucedida em uma Salvaguarda de Constituição ou receberá a condição “Atordoado”, até o final do próximo turno da criatura.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 4d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 7
  },
  "technique-extra-hachis-black-leg": {
    "description": "<div class=\"op-book-text\"><p>Você realiza uma jogada de ataque (Técnicas) corpo a corpo desarmado que consiste em uma série de chutes intermináveis, contra uma criatura, que deve fazer uma Salvaguarda de Destreza, sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 10d8 de dano Contundente Ataque Combinado Possível</p></div><p>Decisão da mesa: somente salvaguarda de Destreza, para metade no sucesso; não exige jogada de ataque.</p>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 8
  },
  "technique-ondo-rare-strike-black-leg": {
    "description": "<div class=\"op-book-text\"><p>Você desaparece ao se mover em alta velocidade, executando golpes contra todos os inimigos à sua frente. Ao término da Técnica, escolha qualquer espaço desocupado dentro da área para permanecer. Todas as criaturas dentro da área da Técnica devem realizar uma Salvaguarda de Destreza. Em caso de falha, sofrem todo o dano da Técnica ou, em caso de sucesso, metade desse dano.</p><p>9 Pontos de Poder Duração Instantâneo Alcance Até 27 metros, Cone Requisito Ação Poderosa Dano 12d6 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 8
  },
  "technique-beef-burst-black-leg": {
    "description": "<div class=\"op-book-text\"><p>Você executa uma jogada de ataque (Técnicas) corpo a corpo desarmado obliteradora contra uma criatura. Ao acertar o alvo, verifique seus Pontos de Vida antes de aplicar o dano desta Técnica. Se ele estiver com 150 Pontos de Vida ou menos nesse momento, tamb ém será arremessado por quilômetros ao céu, para uma distância fora da vista.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 14d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 8
  },
  "auxiliary-anti-manner-kick-course-black-leg": {
    "description": "<div class=\"op-book-text\"><p>Ao executar uma jogada de ataque (comum ou Técnicas) corpo a corpo desarmado você aumenta seu impacto, empurrando a criatura, com categoria de tamanho Grande ou menor, para um espaço desocupado a até 9 metros de distância dela, caso ela não passe em uma Salvaguarda de Força. Durante o empurrão, se a criatura bater em um objeto ou estrutura com mais de 1,5 metro de raio, ela receberá 3d8 de dano Contundente.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "strength"
    },
    "page": 8
  },
  "auxiliary-parry-shot-black-leg": {
    "description": "<div class=\"op-book-text\"><p>Ao receber uma jogada de ataque (comum ou Técnicas) ou tiver que fazer uma Salvaguarda de Força ou Destreza, você pode usar sua força e reflexo para proteger o seu corpo e reduzir 8d8 do dano. Caso esta Técnica reduza a 0 o dano que você sofreria, você pode realizar imediatamente uma jogada de ataque (comum) corpo a corpo desarmado contra a criatura responsável pelo ataque ou efeito, desde que ela esteja ao seu alcance. Você pode gastar 1 Ponto de Poder para adicionar 2d8 à redução de dano, até um total de 20d8.</p><p>3 Pontos de Poder Duração Instantâneo Alcance Pessoal Requisito Reação</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "strength"
    },
    "page": 8
  },
  "auxiliary-strike-black-leg": {
    "description": "<div class=\"op-book-text\"><p>Ao executar uma técnica que possua o tipo de dano ‘‘Contundente’’, você pode intensificar a força do golpe e aumentar seu poder em 5 dados de dano.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {},
    "page": 8
  },
  "technique-genkotsu-meteor-guerrilheiro": {
    "description": "<div class=\"op-book-text\"><p>Você pode lançar, em uma jogada de ataque (Técnicas) à distância, objetos do tamanho de uma bola de canhão ou pedras em direção a uma criatura, fazendo -os viajar em alta velocidade e cobrir grandes distâncias. Se o objeto tiver seu próprio valor de dano, o dano resultante prevalecerá sendo o maior entre o dano causado pelo ataque e o dano do objeto. &lt;Ryusei Ken&gt; No 6º nível , você pode usar essa Técnica como uma Técnica de 3º Grau , seu dano aumenta para 6d10 de dano Contundente, o alcance se torna 27 metros em Linha e custa 5 PP.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 15 metros, Linha Requisito 1 Bola de canhão, pedra ou objeto similar, Ação Poderosa Dano 2d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 83
  },
  "auxiliary-conselho-precioso-guerrilheiro": {
    "description": "<div class=\"op-book-text\"><p>Utilizando seus conhecimentos aguçados de batalha, você pode rapidamente formular uma estratégia para si mesmo ou aconselhar uma criatura que esteja te ouvindo e dentro do alcance da Técnica. A criatura afetada recebe 1d4, que pode ser utilizado para aumentar sua Classe de Resistência ou o valor de uma jogada de ataque (comum), conforme o resultado do dado.</p><p>2 Ponto de Poder Duração Até o final do seu turno ou o final do próximo turno de outra criatura Alcance Até 21 metros de você Requisito Ação Bônus ou Reação</p></div>",
    "activity": {},
    "resolution": {},
    "page": 84
  },
  "technique-great-impact-guerrilheiro": {
    "description": "<div class=\"op-book-text\"><p>Você executa um golpe certeiro com uma jogada de ataque (Técnicas) devastadora contra uma criatura. O impacto empurra a criat ura, com categoria de tamanho Grande ou menor, para um espaço desocupado a até 6 metros de distância dela, caso ela não passe em uma Salvaguarda de Força. Durante o empurrão, se a criatura bater em um objeto ou estrutura com mais de 1,5 metro de raio, ela receberá 2d8 de dano extra.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 3d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "strength"
    },
    "page": 83
  },
  "technique-galaxy-divide-guerrilheiro": {
    "description": "<div class=\"op-book-text\"><p>Um golpe no chão que gera uma onda de choque de grande impacto. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. A área afetada por esta Técnica se torna um terreno difícil e o dano em estruturas é dobrado. Ao realizar esta Técnica, você pode gastar 1 Ponto de Poder para adicionar 1d6 de dano, até um dano máximo total de 6d6.</p><p>1 Ponto de Poder Duração Instantâneo Alcance Até 6 metros de raio, Esfera Requisito Ação Poderosa Dano 1d6 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 83
  },
  "auxiliary-seiretsu-guerrilheiro": {
    "description": "<div class=\"op-book-text\"><p>Usando sua mente treinada e atingindo grande calma e concentração, você consegue entrar em um estado de puro foco, recebendo as seguintes características, enquanto a Técnica durar: Vantagem em suas jogadas de ataque (comum); Vantagem em Testes de Atributo em que você seja proficiente.</p><p>4 Pontos de Poder Duração Até 1 minuto Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {},
    "page": 84
  },
  "technique-killer-bowling-guerrilheiro": {
    "description": "<div class=\"op-book-text\"><p>Você consegue lançar, em uma jogada de ataque (Técnicas) à distância, objetos de tamanho médio, como uma pessoa, desde que a criatura esteja sob a condição “ Agarrado”, ou até mesmo arrancar um pedaço do chão e lançá- lo em direção a uma criatura, em alta velocidade e percorrendo grandes distâncias. Se o objeto tiver seu próprio valor de dano, o dano resultante prevalecerá sendo o maior entre o dano causado pelo ataque e o dano do objeto. Alternativamente: Você pode arremessar uma criatura voluntária ou um objeto de tamanho Médio (ou menor) para um local que esteja a até 120 metros de distância e que você possa ver. O dano causado à criatura ou ao objeto, dependendo de onde e como cair ou se ninguém o apanhar, será determinado pelo Narrador.</p><p>7 Pontos de Poder Duração Instantâneo Alcance Até 27 metros, Linha Requisito 1 criatura agarrada, pedra grande ou objeto similar, Ação Poderosa Dano 8d10 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 83
  },
  "technique-blue-hole-guerrilheiro": {
    "description": "<div class=\"op-book-text\"><p>Você pode agarrar uma criatura de tamanho Grande ou menor com uma jogada de ataque (Técnicas) corpo a corpo e lançá -la ao chão com força. Caso ela atinja uma superfície sólida capaz de ser deformada pelo impacto, uma cratera de 3 metros de raio (quando houver) é gerada no local. A criatura atingida sofre o dano da Técnica e fica fora de combate (condição “ Paralisado”) até o final do 3º turno dela, permanecendo inalcançável por qualquer efeito de outras criaturas até emergir da cratera.</p><p>10 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Estar em terra firme, Ação Poderosa Dano 10d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 84
  },
  "auxiliary-comando-guerrilheiro": {
    "description": "<div class=\"op-book-text\"><p>Você pode emitir um comando que auxilie um grupo de 2 a 5 criaturas (incluindo você ou não) que você possa ver, que estejam te ouvindo e que estejam dentro do alcance da Técnica, a realizar uma tarefa enquanto a Técnica durar ou até que a tarefa esteja completada. Enquanto a Técnica estiver ativa, cada criatura afetada recebe 6d6, que podem ser usados um de cada vez para as seguintes finalidades: Aumentar a CR da criatura afetada, conforme o resultado do dado, ao ser alvo de uma jogada de ataque (comum ou Técnicas); Aumentar o valor de um Teste de Atributo, conforme o resultado do dado, ao tentar realizar uma tarefa relacionada ao comando; Aumentar o valor de uma Salvaguarda, conforme o valor do resultado do dado.</p><p>10 Pontos de Poder Duração Até 1 minuto Alcance Até 21 metros de você Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {},
    "page": 84
  },
  "technique-infinitum-explosion-guerrilheiro": {
    "description": "<div class=\"op-book-text\"><p>Uma jogada de ataque (Técnicas) corpo a corpo poderosa contra uma criatura, a pressão criada pelos golpes cria uma onda de ch oque que atinge uma esfera de 10,5 metros de raio. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo 5d6 de dano Contundente se falhar ou metade desse dano se obtiver sucesso.</p><p>12 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 9d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 84
  },
  "technique-galaxy-impact-guerrilheiro": {
    "description": "<div class=\"op-book-text\"><p>Você executa um único soco, com capacidade de distorcer o ar e causar uma explosão inigualável. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. A área afetad a por essa Técnica se torna um terreno difícil e o dano em estruturas é dobrado. Alternativamente: Você pode focar o impacto em uma única criatura, fazendo uma jogada de ataque (Técnicas) corpo a corpo que causa 14d10 de dano Contundente. A criatura atingida recebe a condição “Estremecido”, até o final do próximo turno dela.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Até 30 metros, Cone Requisito Ação Poderosa Dano 14d6 de dano Contundente Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 84
  },
  "technique-buster-gun-ciborgue": {
    "description": "<div class=\"op-book-text\"><p>Ao apontar uma parte específica do corpo para essa função, você dispara um feixe de laser em uma jogada de ataque (Técnicas) à distância contra um alvo. &lt;X Buster Gun&gt; No 6º nível, você pode usar esta Técnica como uma de 3º Grau, seu dano aumenta para 6d10 de dano de Energia, o alcance muda para 21 metros em Linha e custa 5 PP.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 15 metros, Linha Requisito Ação Poderosa Dano 2d10 de dano de Energia Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 70
  },
  "auxiliary-escudo-metalico-ciborgue": {
    "description": "<div class=\"op-book-text\"><p>Ao ser alvo de uma jogada de ataque (comum ou Técnicas), você pode usar sua reação para que a parte escolhida do seu corpo com esta modificação se torne um escudo de metal e aumente sua CR em +2, até o início do seu próximo turno.</p><p>2 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Reação</p></div>",
    "activity": {},
    "resolution": {},
    "page": 71
  },
  "technique-metralhadora-portatil-ciborgue": {
    "description": "<div class=\"op-book-text\"><p>Apontando uma parte escolhida do corpo para possuir essa função, você libera uma grande sequência de tiros contra seus inimig os. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. Alternativamente: Você pode focar os tiros em uma única criatura, fazendo uma jogada de ataque (Técnicas) à distância (21 metros em linha) que causa 4d10 de dano Contundente ou Perfurante.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Até 18 metros, Cone Requisito 8 Munições (Qualquer), Ação Poderosa Dano 4d6 de dano Contundente ou Perfurante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 70
  },
  "technique-lanca-chamas-ciborgue": {
    "description": "<div class=\"op-book-text\"><p>Apontando uma parte escolhida do corpo para possuir essa função, você libera uma rajada de fogo contra seus inimigos. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. A criatura que não passar na primeira Salvaguarda de Destreza deve ser bem -sucedida em uma nova Salvaguarda de Constituição ou receberá a condição “Queimado”.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Até 18 metros, Cone Requisito Ação Poderosa Dano 6d6 de dano de Fogo Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 70
  },
  "auxiliary-canhao-de-vento-ciborgue": {
    "description": "<div class=\"op-book-text\"><p>Apontando uma parte escolhida do corpo para possuir essa função, libera uma rajada de vento comprimido. Escolha uma criatura, que você possa tocar e realize uma jogada de ataque (Técnicas) corpo a corpo contra ela. O impacto empurra a criatura, com categoria de tamanho Grande ou menor, para um espaço desocupado a até 12 metros de distância dela, caso ela não passe em uma Salvaguarda de Força. Durante o empurrão, se a criatura bater em um objeto ou estrutura com mais de 1,5 metro de raio, ela receberá 4d8 de dano extra. Caso a criatura não esteja em alcance corpo a corpo e a até 6 metros de distância, você pode realizar uma jogada de ataque (Técnicas) à distância, se acertar, ela será empurrada para um espaço desocupado a até 12 metros de você, caso falhe em uma Salvaguarda de Força, sem sofrer qualquer dano. Alternativamente: Você pode gastar 2 Pontos de Poder e escolher se lançar usando esta Técnica. Ao se lançar, você percorre 12 metros em linha reta para a direção desejada.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "strength"
    },
    "page": 71
  },
  "technique-soco-foguete-ciborgue": {
    "description": "<div class=\"op-book-text\"><p>Com um mecanismo instalado no seu braço, você realiza uma jogada de ataque (Técnicas) à distância que projeta seu punho em al ta velocidade na direção de uma criatura. O punho, conectado ao braço por uma corrente metálica com alcance máximo de 33 metros, pode prender o alvo atingido, impondo a condição “Agarrado”. Como uma ação bônus, você pode forçar uma criatura agarrada a realizar uma Salvaguarda de Força; caso ela falhe, será puxada para até 1,5 metro de você.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Até 33 metros, Linha Requisito Ação Poderosa Dano 8d10 de dano Contundente Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "strength"
    },
    "page": 71
  },
  "technique-rocket-launcher-ciborgue": {
    "description": "<div class=\"op-book-text\"><p>Apontando uma parte escolhida do corpo para essa função, você dispara 3 mísseis, que podem ser direcionados a alvos diferente s que estejam ao alcance da Técnica e que você possa ver. Esses mísseis acertam automaticamente seus alvos (modificadores possíveis para a Técnica são aplicados apenas em um dos ataques).</p><p>10 Pontos de Poder Duração Instantâneo Alcance Até 33 metros, Linha Requisito Ação Poderosa Dano 1d10 de dano Contundente + 2d6 de dano de Fogo (cada míssil) Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 71
  },
  "auxiliary-hard-armor-ciborgue": {
    "description": "<div class=\"op-book-text\"><p>Você fica completamente envolvido por uma armadura, durante o tempo da duração da Técnica e aprimora suas modificações, recebendo as seguintes características: Sua Classe de Resistência muda para 25; A Técnica “Laser Beam” passa a custar 10 Pontos de Poder; A forma alternativa da Técnica “Canhão de Vento” passa a não custar PP; Suas jogadas de ataque (comum) corpo a corpo desarmado aumentam para 2d12.</p><p>10 Pontos de Poder Duração Até 1 minuto Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {},
    "page": 71
  },
  "technique-laser-beam-ciborgue": {
    "description": "<div class=\"op-book-text\"><p>Apontando uma parte escolhida do corpo para essa função, você concentra uma grande quantidade de energia e libera um poderoso laser. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. O laser termina e explode em um ponto à sua escolha dentro da área. Todos que estiverem a até 18 metros do ponto da explosão devem fazer uma Salvaguarda de Destreza. Sofrendo 6d6 de dano de Fogo se falhar ou metade desse dano se obtiver suce sso.</p><p>12 Pontos de Poder Duração Instantâneo Alcance Até 39 metros de comprimento e 1,5 metro de largura, Linha Requisito Ação Poderosa Dano 9d8 de dano de Energia Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 71
  },
  "technique-ultra-cannon-ciborgue": {
    "description": "<div class=\"op-book-text\"><p>Apontando uma parte escolhida do corpo para possuir essa função, você libera uma explosão trovejante nos seus inimigos. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Constituição. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. A criatura que não passar no primeiro Teste deve ser bem-sucedida em uma nova Salvaguarda de Constituição ou receberá a condição “Atordoado”, até o final do próximo turno da criatura.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Até 30 metros, Cone Requisito Ação Poderosa Dano 11d6 de dano Trovejante Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 71
  },
  "technique-ittoryu-baki-espadachim-careca": {
    "description": "<div class=\"op-book-text\"><p>Você lança, em uma jogada de ataque (Técnicas) à distância, um projétil crescente de ar contra uma criatura a sua escolha. A próxima jogada de ataque (comum) contra essa criatura terá vantagem. &lt;Yakkodori&gt; No 6º nível, você pode usar esta Técnica como uma de 3º Grau, seu dano aumenta para 6d10 de dano Cortante, o alcance muda para 21 metros em Linha e custa 5 PP.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 9 metros, Linha Requisito 1 Arma Cortante, Ação Poderosa Dano 2d10 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 77
  },
  "auxiliary-kiri-shigure-espadachim-careca": {
    "description": "<div class=\"op-book-text\"><p>Ao realizar uma Salvaguarda de Força ou Destreza, você pode executar um corte que reduz 2d8 do dano causado a você e a todas as criaturas em um cone de até 12 metros atrás de você. Caso o ataque seja totalmente reduzido, ele é refletido em um cone de 6 metros na sua frente. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza, sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. Você pode gastar 1 Ponto de Poder para adicionar 1d8 à redução de dano, até um total de 10d8. Alternativamente: Ao ser alvo de uma jogada de ataque (comum ou Técnicas) à distância, você pode reduzir o ataque conforme as regras estabelecidas, defletindo e causando danos apenas à criatura atacante, desde que você consiga vê -la e ela esteja a até 9 metros de você.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Reação, 1 Arma Cortante</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "strength"
    },
    "page": 78
  },
  "technique-trueno-bastardo-espadachim-careca": {
    "description": "<div class=\"op-book-text\"><p>Um corte implacável contra uma criatura com uma jogada de ataque (Técnicas) corpo a corpo. A criatura atingida deve ser bem-sucedida em uma Salvaguarda de Constituição ou receberá a condição “Sangramento”. Alternativamente: Você pode lançar um corte voador contra seus inimigos. Toda criatura dentro da área de um cone de 15 metros deve fazer uma Salvaguarda de Destreza, com desvantagem. Sofrendo 4d6 de dano Cortante se falhar ou metade desse dano se obtiver sucesso.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 4d10 de dano Cortante Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 77
  },
  "technique-ittoryu-iai-shishi-sonson-espadachim-careca": {
    "description": "<div class=\"op-book-text\"><p>Um corte em alta velocidade, onde a criatura atingida com uma jogada de ataque (Técnicas) corpo a corpo só sente o golpe quando você já embainhou a arma novamente. Ao realizar esta Técnica, você recebe 3 metros de deslocamento normal. &lt;Shi Shishi Sonson &gt; No 12º nível , você pode usar esta Técnica como uma de 5º Grau , seu dano aumenta para 10d10 de dano Cortante, o aumento de deslocamento muda para 6 metros e custa 10 PP.</p><p>6 Pontos de Poder Duração Até o final do seu turno Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 6d10 de dano Cortante Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 77
  },
  "auxiliary-clear-lance-espadachim-careca": {
    "description": "<div class=\"op-book-text\"><p>Usando o impulso do golpe com sua espada, você se lança em qualquer direção, até um local desocupado à sua escolha, dentro do alcance da Técnica. Esse movimento não provoca reações de nenhum tipo, mesmo aquelas que ignoram esse tipo de característica, como “Ataque de Oportunidade Superior”. Logo após usar essa característica, a próxima jogada de ataque (comum) que você fizer antes do final do seu turno terá vantagem. Alternativamente: Você pode receber apenas o deslocamento dessa Técnica, gastando 2 PP.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Até 21 metros, Linha Requisito Ação Bônus, 1 Arma Cortante</p></div>",
    "activity": {},
    "resolution": {},
    "page": 78
  },
  "technique-ittoryu-sanjuroku-36-pound-hou-espadachim-careca": {
    "description": "<div class=\"op-book-text\"><p>Este ataque usa o próprio ar para aumentar a distância do alcance, realizando um balanço circular criando um projétil em espiral. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. &lt;Sanbyakurokuju (360) Pound Ho&gt; No 16º nível, você pode usar esta Técnica como uma de 6º Grau, seu dano aumenta para 12d6 de dano Cortante, o alcance se torna 33 metros em Cone e custa 9 PP.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Até 27 metros, Cone Requisito 1 Arma Cortante, Ação Poderosa Dano 8d6 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 78
  },
  "technique-biken-blue-bird-espadachim-careca": {
    "description": "<div class=\"op-book-text\"><p>Uma única estocada rápida e precisa, em uma jogada de ataque (Técnicas) corpo a corpo com arma. Alternativamente: Você pode decidir usar esta Técnica com sua reação ao ser alvo de uma jogada de ataque (comum ou Técnicas) ou Salvaguardas de Força ou Destreza. Fazendo com que o ataque seja executado com velocidade, mas seja interrompido na metade, criando uma barreira de ar à sua frente e protegendo de qualquer dano você e a área de um Cone de 6 metros, atrás de você.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 10d10 de dano Perfurante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 78
  },
  "auxiliary-kiai-no-tate-espadachim-careca": {
    "description": "<div class=\"op-book-text\"><p>Ao ser alvo de uma jogada de ataque (comum ou Técnicas) ou Salvaguarda para reduzir ou não sofrer dano, você eleva o seu espírito ao máximo e consegue resistir a qualquer dor. Diante disso, até o final do seu turno, qualquer dano causado a você não consegue diminuir os seus Pontos de Vida para menos de 1 ponto.</p><p>10 Pontos de Poder Duração Até o final do seu turno Alcance Pessoal Requisito Reação</p></div>",
    "activity": {},
    "resolution": {},
    "page": 78
  },
  "technique-ittoryu-dai-shinkan-espadachim-careca": {
    "description": "<div class=\"op-book-text\"><p>Uma jogada de ataque (Técnicas) corpo a corpo com um corte executado com tanta pressão que desestabiliza o equilíbrio do alvo . A criatura atingida deve ser bem -sucedida em uma Salvaguarda de Constituição ou receberá a condição “ Atordoado”, até o final do próximo turno da criatura.</p><p>12 Pontos de Poder Duração Instantâneo Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 9d10 de dano Cortante Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 78
  },
  "technique-kamusari-espadachim-careca": {
    "description": "<div class=\"op-book-text\"><p>Um corte feito com toda a força do espadachim, em uma jogada de ataque (Técnicas) corpo a corpo. O impacto empurra a criatura, com categoria de tamanho Grande ou menor, para um espaço desocupado a até 9 metros de distância dela, caso ela não passe em uma Salvaguarda de Força. Durante o empurrão, se a criatura bater em um objeto ou estrutura com mais de 1,5 metro de raio, ela receberá 3d8 de dano extra.</p><p>14 Pontos de Poder Duração Instantâneo Alcance Toque Requisito 1 Arma Cortante, Ação Poderosa Dano 14d10 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "strength"
    },
    "page": 78
  },
  "technique-tobu-shigan-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>Um “Shigan” aprimorado, que libera uma rajada de ar ao estalar os dedos, executa uma jogada de ataque (Técnicas) à distância contra um adversário.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Até 15 metros, Linha Requisito Ação Poderosa Dano 2d10 de dano Perfurante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 105
  },
  "auxiliary-zanshin-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>Você se move e deixa uma imagem residual sua em um local que você tenha acabado de sair (ou um local que tenha passado dentro do seu turno) que se mantém visível, enquanto a Técnica durar ou até que alguém encoste nela. Uma criatura, que desconfie da imagem, pode perceber à distância que é uma miragem, passando em um Teste de Atributo de Vontade (Percepção) CD 15.</p><p>2 Pontos de Poder Duração Especial (até 10 minutos) Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {},
    "page": 106
  },
  "technique-rankyaku-hakurai-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>Você libera um grande corte, contido em uma linha reta. Toda criatura dentro da área da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso.</p><p>3 Pontos de Poder Duração Instantâneo Alcance Até 9 metros de comprimento e 1,5 metro de largura, Linha Requisito Ação Poderosa Dano 4d8 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 105
  },
  "technique-shigan-oren-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>Vários “Shigan” em uma jogada de ataque (Técnicas) corpo a corpo contra um inimigo. Ao ser acertado, o alvo desta Técnica deve ser bem-sucedido em uma Salvaguarda de Constituição ou não poderá realizar reações até o final do próximo turno dele. Além disso, no próximo turno dele, ele deve escolher entre se mover, realizar uma ação, ou uma ação bônus; ele pode fazer apenas uma das três coisas. &lt;Shigan: Madara&gt; No 12º nível , você pode usar esta Técnica como uma de 5º Grau , seu dano aumenta para 10d10 de dano Perfurante e custa 10 PP.</p><p>6 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 5d10 de dano Perfurante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 105
  },
  "auxiliary-kamisori-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>União do “Soru” com o “Geppo” que aumenta em 6 metros ao seu deslocamento normal e garante deslocamento de voo igual ao seu deslocamento total. O usuário permanece no ar até o início do seu próximo turno. O deslocamento feito usando esta habilidade não sofre reações como a característica “Ataque de Oportunidade” e a próxima jogada de ataque (comum) que você fizer recebe vantagem.</p><p>4 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {},
    "page": 106
  },
  "technique-rankyaku-amanedachi-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>Girando o corpo algumas vezes o usuário se torna capaz de criar um único “Rankyaku” que cobre uma grande área, tendo você com o ponto de origem. Toda criatura dentro do alcance da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. O dano causado por esta Técnica é dobrado em estruturas.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Até 7,5 metros de raio, Emanação Requisito Ação Poderosa Dano 8d6 de dano Cortante Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 106
  },
  "technique-rokushiki-ogi-rokuogan-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>Somente aqueles que têm o domínio do Rokushiki podem usar esta sétima habilidade. O usuário coloca seus punhos na frente do a lvo e lança uma onda de choque devastadora, com uma jogada de ataque (Técnicas) corpo a corpo.</p><p>8 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 10d10 de dano Trovejante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {},
    "page": 106
  },
  "auxiliary-tekkai-utsugi-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>Ao receber uma jogada de ataque (comum ou Técnicas) corpo a corpo, você enrijece os músculos com extrema força, não sofre qualquer dano do ataque e causa à criatura que o realizou uma quantidade de dano igual à que seria causada a você, além de 2d8 de dano Contundente extra. Em seguida, o turno da criatura é encerrado.</p><p>10 Pontos de Poder Duração Instantâneo Alcance Pessoal Requisito Reação</p></div>",
    "activity": {},
    "resolution": {},
    "page": 106
  },
  "technique-shugan-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>Forma ofensiva definitiva do “Shigan”, na qual você atinge o corpo de uma criatura com uma jogada de ataque (Técnicas) corpo a corpo utilizando a mão inteira. Ao final de cada um dos turnos da criatura atingida, ela deve ser bem -sucedida em uma Salvaguarda de Constituição ou sofrerá 6d8 de dano Verdadeiro. Alternativamente, ela pode usar uma ação durante o próprio turno para conter o sangramento do ferimento e evitar esse dano ao final daquele turno. Esse efeito dura por 1 minuto ou até que a criatura seja devidamente tratada por um médico, que deve usar uma ação e ser bem-sucedido em um Teste de Atributo de Sabedoria CD 18.</p><p>12 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 4d10 de dano Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 106
  },
  "technique-rokushiki-ogi-sai-dai-rin-rokuogan-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>O aprimoramento final da Técnica suprema do Rokushiki, fazendo com que libere uma onda de choque poderosa contra seus inimigos. Toda criatura dentro do alcance da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. O dano causado por esta Técnica é dobrado em estruturas.</p><p>13 Pontos de Poder Duração Instantâneo Alcance Até 30 metros, Cone Requisito Ação Poderosa Dano 14d6 de dano Verdadeiro Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 106
  },
  "auxiliary-soru-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>O usuário aumenta explosivamente sua velocidade ao dar uma investida. Você adiciona 6 metros ao seu deslocamento normal, até o início do seu próximo turno. O deslocamento feito usando esta habilidade não sofre reações como a característica “Ataque de Oportunidade” e a próxima jogada de ataque (comum) que você fizer recebe vantagem.</p><p>2 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {},
    "page": 102
  },
  "technique-shigan-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>O usuário aplica uma grande força em seu dedo em uma jogada de ataque (Técnicas) corpo a corpo, de modo que o seu impacto em alta velocidade contra o corpo de uma criatura cause um dano semelhante ao do tiro de uma pistola. A criatura atingida deve fazer uma Salvaguarda de Constituição, caso falhe ela recebe a condição “Sangramento”.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 2d10 de dano Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 102
  },
  "auxiliary-tekkai-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>O usuário enrijece os músculos do corpo por um curto período de tempo. Quando o “Tekkai” for usado, o usuário terá seu deslocamento reduzido a 0, até o final do seu próximo turno. Você consegue endurecer o seu corpo para se proteger de danos Contundentes, Cortantes ou Perfurantes com 6d10 Pontos de Vida Temporários, que são reduzidos a cada ataque. A proteção acaba quando os danos ultrapassarem o resultado dos dados ou no início do seu próximo turno.</p><p>2 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Reação</p></div>",
    "activity": {},
    "resolution": {},
    "page": 102
  },
  "technique-rankyaku-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>O usuário chuta o ar que forma uma lâmina de ar que corta tudo que atinge. Toda criatura dentro do alcance da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. O dano causado por esta Técnica é dobrado em estruturas.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Até 15 metros, Cone Requisito Ação Poderosa Dano 3d6 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 102
  },
  "auxiliary-kamie-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>Esta Técnica consiste em relaxar completamente o corpo, tornando-o leve e flexível, o que permite ao usuário escapar com agilidade dos golpes inimigos. Usando uma reação, até o início do seu próximo turno, sempre que for alvo de uma jogada de ataque (comum), você pode rolar 1d20 e adicionar seu Bônus de Proficiência ao resultado. Se o valor final for maior do que o número rolado no dado do ataque contra você, o golpe é esquivado com sucesso, e você não sofre nenhum dano. Caso você sofra qualquer dano, a Técnica se encerra imediatamente.</p><p>4 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Reação</p></div>",
    "activity": {},
    "resolution": {},
    "page": 102
  },
  "auxiliary-geppo-rokushiki": {
    "description": "<div class=\"op-book-text\"><p>Essa Técnica permite que o usuário salte no próprio ar, ganhando deslocamento de voo igual ao seu deslocamento normal, até o início do seu próximo turno, podendo cruzar grandes distâncias sem nunca tocar o chão, ou fazer ataques rápidos e aéreos. Ao receber dano, o usuário deve fazer uma Salvaguarda de Constituição CD 17 subtraído pelo seu modificador de Constituição, para não cair.</p><p>2 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 102
  },
  "auxiliary-geppo-black-leg": {
    "description": "<div class=\"op-book-text\"><p>Essa Técnica permite que o usuário salte no próprio ar, ganhando deslocamento de voo igual ao seu deslocamento normal, até o início do seu próximo turno, podendo cruzar grandes distâncias sem nunca tocar o chão, ou fazer ataques rápidos e aéreos. Ao receber dano, o usuário deve fazer uma Salvaguarda de Constituição CD 17 subtraído pelo seu modificador de Constituição, para não cair.</p><p>2 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 102
  },
  "auxiliary-guerrilheiro-soru": {
    "description": "<div class=\"op-book-text\"><p>O usuário aumenta explosivamente sua velocidade ao dar uma investida. Você adiciona 6 metros ao seu deslocamento normal, até o início do seu próximo turno. O deslocamento feito usando esta habilidade não sofre reações como a característica “Ataque de Oportunidade” e a próxima jogada de ataque (comum) que você fizer recebe vantagem.</p><p>2 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {},
    "page": 102
  },
  "auxiliary-guerrilheiro-geppo": {
    "description": "<div class=\"op-book-text\"><p>Essa Técnica permite que o usuário salte no próprio ar, ganhando deslocamento de voo igual ao seu deslocamento normal, até o início do seu próximo turno, podendo cruzar grandes distâncias sem nunca tocar o chão, ou fazer ataques rápidos e aéreos. Ao receber dano, o usuário deve fazer uma Salvaguarda de Constituição CD 17 subtraído pelo seu modificador de Constituição, para não cair.</p><p>2 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Ação Bônus</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 102
  },
  "technique-guerrilheiro-shigan": {
    "description": "<div class=\"op-book-text\"><p>O usuário aplica uma grande força em seu dedo em uma jogada de ataque (Técnicas) corpo a corpo, de modo que o seu impacto em alta velocidade contra o corpo de uma criatura cause um dano semelhante ao do tiro de uma pistola. A criatura atingida deve fazer uma Salvaguarda de Constituição, caso falhe ela recebe a condição “Sangramento”.</p><p>2 Pontos de Poder Duração Instantâneo Alcance Toque Requisito Ação Poderosa Dano 2d10 de dano Perfurante Ataque Combinado Impossível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "constitution"
    },
    "page": 102
  },
  "technique-guerrilheiro-rankyaku": {
    "description": "<div class=\"op-book-text\"><p>O usuário chuta o ar que forma uma lâmina de ar que corta tudo que atinge. Toda criatura dentro do alcance da Técnica deve fazer uma Salvaguarda de Destreza. Sofrendo todo o dano se falhar ou metade desse dano se obtiver sucesso. O dano causado por esta Técnica é dobrado em estruturas.</p><p>4 Pontos de Poder Duração Instantâneo Alcance Até 15 metros, Cone Requisito Ação Poderosa Dano 3d6 de dano Cortante Ataque Combinado Possível</p></div>",
    "activity": {},
    "resolution": {
      "saveAttribute": "dexterity"
    },
    "page": 102
  },
  "auxiliary-guerrilheiro-tekkai": {
    "description": "<div class=\"op-book-text\"><p>O usuário enrijece os músculos do corpo por um curto período de tempo. Quando o “Tekkai” for usado, o usuário terá seu deslocamento reduzido a 0, até o final do seu próximo turno. Você consegue endurecer o seu corpo para se proteger de danos Contundentes, Cortantes ou Perfurantes com 6d10 Pontos de Vida Temporários, que são reduzidos a cada ataque. A proteção acaba quando os danos ultrapassarem o resultado dos dados ou no início do seu próximo turno.</p><p>2 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Reação</p></div>",
    "activity": {},
    "resolution": {},
    "page": 102
  },
  "auxiliary-guerrilheiro-kamie": {
    "description": "<div class=\"op-book-text\"><p>Esta Técnica consiste em relaxar completamente o corpo, tornando-o leve e flexível, o que permite ao usuário escapar com agilidade dos golpes inimigos. Usando uma reação, até o início do seu próximo turno, sempre que for alvo de uma jogada de ataque (comum), você pode rolar 1d20 e adicionar seu Bônus de Proficiência ao resultado. Se o valor final for maior do que o número rolado no dado do ataque contra você, o golpe é esquivado com sucesso, e você não sofre nenhum dano. Caso você sofra qualquer dano, a Técnica se encerra imediatamente.</p><p>4 Pontos de Poder Duração Até o início do seu próximo turno Alcance Pessoal Requisito Reação</p></div>",
    "activity": {},
    "resolution": {},
    "page": 102
  }
};

// "Linha" nas tabelas também indica a distância de um alvo único. Nesses
// casos não deve acionar seleção de todos os tokens ao longo do caminho.
const singleTarget = {area:{shape:'none'}};
export const TECHNIQUE_AUDIT_CORRECTIONS = {
  'technique-death-blossom-atirador-duelista':{
    variants:{'gun-powder-party':{activity:{ammunitionCost:8},resolution:{saveDisadvantage:true}}}
  },
  'auxiliary-ultimo-recurso-atirador-duelista':{activity:singleTarget},
  'technique-covering-atirador-duelista':{activity:singleTarget},
  'technique-quick-fire-atirador-duelista':{activity:singleTarget},
  'technique-stunning-shot-atirador-duelista':{activity:singleTarget},
  'technique-execucao-atirador-duelista':{activity:singleTarget},
  'technique-tiro-de-advertencia-atirador-sniper':{activity:singleTarget},
  'technique-tiro-certeiro-atirador-sniper':{activity:singleTarget,resolution:{autoHit:true}},
  'technique-mira-cruel-atirador-sniper':{activity:singleTarget},
  'technique-zona-do-atirador-atirador-sniper':{activity:singleTarget},
  'technique-headshot-atirador-sniper':{activity:singleTarget},
  'technique-whiplash-aventureiro':{
    variants:{'golpe-focado':{
      name:'Golpe focado · alvo único',
      activity:{...singleTarget,range:'Até 6 metros',damageFormula:'2d10'},
      resolution:{kind:'attack',damageType:'slashing',addAttributeToAttack:true,secondarySaveAttribute:'constitution'}
    }}
  },
  'technique-sonic-boom-aventureiro':{activity:{area:{shape:'circle',distance:6}}},
  'auxiliary-prison-whip-aventureiro':{activity:singleTarget},
  'technique-power-whip-aventureiro':{activity:singleTarget},
  'technique-laco-de-dominacao-aventureiro':{activity:singleTarget,resolution:{saveDisadvantage:false}},
  'technique-pain-whip-aventureiro':{activity:singleTarget},
  'technique-nari-kabura-brutamontes':{activity:singleTarget,variants:{'kongo-kabura':{activity:singleTarget}}},
  'technique-hakai-brutamontes':{resolution:{onSave:'half'}},
  'technique-ittoryu-baki-espadachim':{activity:singleTarget,variants:{yakkodori:{activity:singleTarget}}},
  'technique-hana-shuriken-ninja':{activity:singleTarget},
  'technique-ninpo-ryuka-no-jutsu-ninja':{resolution:{damageType:'fire'}},
  'technique-ninpo-kazekiri-no-jutsu-ninja':{activity:singleTarget},
  'technique-ninpo-goukakyuu-no-jutsu-ninja':{
    activity:{area:{shape:'circle',distance:9}},
    resolution:{damageType:'fire',saveDisadvantage:true}
  },
  'technique-ninpo-kintama-tsubushi-ninja':{activity:singleTarget},
  'technique-death-wink-okama-kenpo':{activity:singleTarget},
  'auxiliary-furia-okama-okama-kenpo':{activity:singleTarget},
  'technique-kiri-zutsumi-samurai':{activity:singleTarget,variants:{fuujin:{activity:singleTarget}}},
  'technique-togen-shirataki-samurai':{activity:singleTarget}
};

export const TECHNIQUE_BOOK_DATA = Object.fromEntries(Object.entries(bookTechniques).map(([id,source])=>{
  const corrected=TECHNIQUE_AUDIT_CORRECTIONS[id];
  if(!corrected)return [id,source];
  const activity={...source.activity,...corrected.activity};
  const resolution={...source.resolution,...corrected.resolution};
  const result={...source,activity,resolution};
  if(corrected.variants){
    const variants=new Map((source.variants??[]).map(variant=>[variant.id,variant]));
    for(const [variantId,changes] of Object.entries(corrected.variants)){
      const existing=variants.get(variantId);
      if(!existing&&!changes.name)continue;
      const variant=existing??{id:variantId,activity};
      variants.set(variantId,{
        ...variant,
        ...changes,
        activity:{...variant.activity,...changes.activity},
        resolution:{...variant.resolution,...changes.resolution}
      });
    }
    result.variants=[...variants.values()];
  }
  return [id,result];
}));
