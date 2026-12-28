# One Piece RPG — v1.4.0 (Foundry VTT V14)

Sistema completo e independente de **One Piece RPG** para **Foundry VTT V14** (`id: oprpg-native`, compatível e verificado na versão **`14.367`**). Construído sem dependências externas de outros sistemas, reunindo fichas de **Personagem** (**Grand Line** padrão e **Clássica**), **NPC/Ameaça** e **Navio**, **14 Estilos de Combate** (níveis 1–20), **20 Maestrias Oficiais** (60 traços), árvore interativa de **Haki** (40 talentos), subsistema completo de **Akuma no Mi** (21 Zoan Points), **Profissões automatizadas**, **Combate Naval em Sequência de Turnos**, **HUD de Combate Náutica**, **Chat Card Náutico** e compêndios organizados do **Livro do Jogador 2.1** e **Manual dos Inimigos**.

> **Resumo técnico da v1.4.0:** 852 arquivos · **132,32 MB** no total (`123,05 MB` em **515 imagens WebP** com 100% da resolução nativa original, **0 PNGs restantes** + `9,27 MB` em código, estilos, templates e compêndios) · `socket: false` · `lang: pt-BR`.

---

## Sumário

- [Visão Geral Completa dos Subsistemas](#visão-geral-completa-dos-subsistemas)
- [Instalação e Atualização no Foundry VTT](#instalação-e-atualização-no-foundry-vtt)
- [Importar Técnicas do Grand Line Ateliê](#importar-técnicas-do-grand-line-ateliê)
- [Novidades da Versão 1.4.0](#novidades-da-versão-140)
- [Documentação de Design e Produto](#documentação-de-design-e-produto)
- [Histórico de Versões Anteriores](#histórico-de-versões-anteriores)

---

## Visão Geral Completa dos Subsistemas

| Subsistema | Escopo | Destaques |
| --- | --- | --- |
| **Estilos de Combate** | **14 estilos** (níveis 1–20) | Atirador, Aventureiro, Black Leg, Brutamontes, Carateca Homem-Peixe, Ciborgue, Espadachim, Espadachim Revisado, Guerrilheiro, Lutador, Ninja, Okama Kenpo, Rokushiki e Samurai — **todos os 14 auditados** com painéis táticos, atribuição de buffs e banners em WebP. |
| **Maestrias Oficiais** | **20 Maestrias / 60 traços** | **100% auditadas e automatizadas** — incluindo as 4 Maestrias de Haki (*Ambição Suprema*, *Armamento Máximo*, *Imaculado*, *Profeta*) e as 16 Maestrias restantes (48 traços), com parâmetros editáveis, atribuição de PA e limpeza automática de efeitos/PVT. |
| **Árvore Interativa de Haki** | **40 talentos oficiais** | Ramos de **Armamento**, **Observação** e **Rei**, pré-requisitos fiéis ao livro, estágios em destaque (**Latente**, **Inexperiente**, **Treinado**, **Perito**), reserva comum, PA bônus exclusivos por fonte e trava de PA para traços adquiridos via talento de Haki. |
| **Akuma no Mi** | **Paramecia, Zoan e Logia** | Zoan Normal/Ancestral/Mítica, **21 Zoan Points** com requisito dinâmico pela fruta da ficha, editor de traços Zoan com busca, Despertar, troca de imagem nativa e **regra de escolha única permanente** (com exceção oficial para **Filho da Noite**). |
| **Profissões (Cap. 4)** | **Todas as profissões oficiais** | Automação completa (`scripts/profession-automation.mjs`) integrada às fichas de personagem e de embarcação, ferramentas detectadas automaticamente e bônus ativos para a tripulação. |
| **Combate Naval & Navios (Cap. 13)** | **Ficha de Embarcação completa** | Nova aba de **Combate em Sequência de Turnos**, gestão de tripulação vinculada, compartimentos, canhões (`Homem das Armas +3`, Bombardeio), funções (*Peso do Mundo*, *Ordem do Capitão*). |
| **Fichas de Personagem & NPC** | **2 layouts de PC + NPC reformulado** | **Diário de Bordo · Grand Line** (`GrandLineActorSheet`, padrão) e **Ficha Clássica** (`ReferenceActorSheet`), mais ficha de **NPC** com **Brasão Imperial**, `styles/npc-sheet.css`, edição de PV/PP máx., lazy rendering por aba, WAI-ARIA e contraste WCAG 2.1. |
| **Proficiências & Resistências** | **5 categorias editáveis** | Checklist integrada às regras reais: **Armas**, **Resistências**, **Imunidades** (dano + condições + Surpreso), **Ferramentas** e **Sentidos** (alcance em metros + sentidos aguçados), refletindo automações de Haki, Zoan, Estilo, Maestria e Ciborgue. |
| **HUD de Combate & Chat Card** | **Tática em tempo real** | Barra náutica (**Ação**, **Ação Bônus**, **Reação**, **Ação Poderosa**, **Especial**), contador de movimento em quadrados, rolagem Normal/Vantagem/Desvantagem no chat, cura diferenciando **PV vs. PVT** e aplicação direta de dano (`1× / ½ / ¼ → Total → Aplicar`). |
| **Painel de Comando de Itens** | **Técnicas, equipamentos e atividades** | Editor unificado para armas, equipamentos, técnicas e atividades (`styles/item-command-panel.css`), botão de iniciativa na barra superior + **Versatilidade Humana** e importador do **Grand Line Ateliê**. |
| **Progressão Guiada & Reversão** | **70 Singularidades, 54 Treinos, 20 Antecedentes** | Fluxo **Caderno Compacto** (**Evolução**, **Origens**, **Reversões**, **Histórico**), reversão segura de níveis de classe (com aviso de déficit de PA/PT) e reversão de itens de progressão. |
| **Compêndios Nativos** | **4 pacotes em pastas** | `personagem-e-progressao`, `tecnicas-haki-e-frutas`, `equipamentos-e-armas` e `manual-dos-inimigos` (**74 criaturas oficiais** com retrato/token e Haki de NPCs). |

---

## Instalação e Atualização no Foundry VTT

No Foundry VTT, vá em **Game Systems → Install System**, cole a URL do manifesto abaixo em **Manifest URL** e clique em **Install**:

```text
https://github.com/Mutias/oprpg-native/releases/latest/download/system.json
```

Sempre que uma nova release for publicada no GitHub, basta clicar em **Update** dentro do próprio Foundry VTT.

**Instalação manual:** extraia a pasta `oprpg-native` para `Data/systems/oprpg-native/` garantindo que `system.json` fique diretamente dentro dela (sem duplicar `oprpg-native/oprpg-native`).

---

## Importar Técnicas do Grand Line Ateliê

1. No Ateliê, baixe a técnica pelo botão **Arquivo Foundry**.
2. Na ficha do personagem, abra a aba **Técnicas** e clique em **Importar do Ateliê**.
3. Selecione o arquivo `.json`, confira os dados na prévia e confirme. A forma alternativa aparece como outra atividade do mesmo item.

A importação usa o atributo principal configurado na ficha para a jogada de ataque e para calcular a CD da técnica. Cada salvaguarda continua usando o atributo indicado no Ateliê, e a prévia sinaliza efeitos que exigem resolução manual pela mesa.

---

## Novidades da Versão 1.4.0

### 1. Auditoria Completa das 20 Maestrias Oficiais (60 Traços)

#### Maestrias de Haki (4 Maestrias / 12 Traços)
- **Atribuição explícita de PA por Maestria:** os Pontos de Ambição bônus concedidos por *Ambição Suprema* (`Voz Soberana`), *Armamento Máximo* (`All Might`), *Imaculado* (`Corpo Espirituoso`) e *Profeta* (`Mente Espirituosa`) passam a aparecer na ficha identificados pela sua Maestria de origem.
- **Trava `masteryNoPA`:** quando um traço dessas Maestrias é adquirido por meio de uma característica/talento de Haki (em vez do slot de nível 9/13/17), ele **não concede PA bônus** adicionais.
- **Automações conferidas:** *Liberação Magnífica*, *Emissão Deífica*, *Alcance Galático*, *Força Lendária*, *Energia Impetuosa*, *Estratégias do Imaculado*, *Batalha Premeditada* e *Visão Mística* validados por suíte dedicada (`check-haki-masteries.cjs`).

#### Demais Maestrias (16 Maestrias / 48 Traços — Lotes P0, P1 e P2)
- **Olhos de Gavião:**
  - **`Visão Perseguidora` (P0):** corrigida leitura do ND do NPC (`system.challenge` string, incluindo frações `"1/2"`, `"1/4"`) via `parseChallengeNumber`, restaurando o dreno extra de `⌊ND/2⌋` PP na primeira falha.
  - **`Finesse Suprema`:** preserva o atributo original da salvaguarda quando a Técnica já possui salvaguarda (usando Destreza apenas em ataques).
- **Kung Fu:**
  - **`Wire Fu` (P0):** adicionada **invulnerabilidade a dano de queda** (`fallingImmunity: 1`) em `services.mjs` e em **Proficiências e Resistências**.
  - **`Domínio dos Cem Punhos` (P0):** agora impõe limite real de ataques extras (`hundredAttacks` vs. `hundredUsed`), exibe o contador na aba de Maestrias, exige postura punitiva ativa para `reply` e zera `expertiseBonus`/auras externas em `masteryNativeOnly`.
- **Ryusoken:**
  - **`Destruição de Núcleo` (P0):** desconto de **50% nos PP** (`cost: 0.5`) aplicado em `activityCost`, dobra `activity.area.distance` e bloqueia seleção de criaturas não-estrutura.
  - **`Lança e Escudo` (P0):** eleva `combat.unarmedDamage` para `1d12` (suportando `weaponCategory:unarmed` e preservando `2d6`/`3d6`); **corrigido `Corpo de Ferro`** para não ignorar resistência nem resistência de escudo (mantendo apenas `bypassTemporaryHP` e `masteryUnreduced`).
  - **`Garra de Dragão`:** 1ª utilização da rodada não consome reação (`masteryDragonClawFree`), adicionada opção de contra-ataque `2d10` Contundente e removido `masteryCommon: true` para não somar bônus de dano no ataque defensivo sem dano.
- **Deus do Fogo:**
  - **`Corpo Forjado: Ignição` (P0):** agora concede **vantagem na 1ª jogada de ataque comum do turno**, garante ataque adicional apenas na ação `Atacar` e torna a conversão de Técnica para Fogo **opcional** (toggle `convert`).
  - **`Corpo Forjado: Labareda` (P0):** limita `attacksPerAction` e ataques comuns a **1/turno**, aplica teto de **6 m em todos os modos de deslocamento** (incluindo voo, natação, escalada e Disparada) e oculta/bloqueia o uso de `Heat` racial.
  - **`Fogo Inato`:** exige `amount >= 1` e impõe limite de 1× por turno.
- **Hasshoken:**
  - **`Dança dos 8 Impactos` (P0):** implementada **`Vibrações Destruidoras`** (2× em estruturas para danos `true`/`thunder`) e protegido **`Impacto Puro`** (`1d12` Verdadeiro) via `overrideFormula` em `weaponAttackSetup`.
  - **`Golpe Ressoante`:** modo alternativo (`+10` Trovejante + `Caído`) passa a ser mutuamente exclusivo com a aura de `5` Trovejante e não se perde ao errar (`keepOnMiss`).
  - **`Kiryu Kirikugi`:** usa `fruitActivity(item)` para detectar técnicas de fruta também por tag.
- **Bárbaro:**
  - **`Fúria` (P0):** integrada a `masteryStatuses`, sucesso automático em Salvaguardas de FOR/DES/CON e concentração em `documents.mjs`/`lifecycle.mjs`, imunidade a bloqueios (`harite-lock`, `dragon-grip`, `noryoku-lock`, `Olhar Perfurante`, `authorityLimited`) e proteção contra reduções de movimento.
  - **`Ira`:** adicionada a `keepOnMiss` (não desperdiça no erro), funciona em ataques de dano fixo (sem `&& faces`) e exige `Fúria` gasta/inativa para reativação.
  - **`Devorador de Montanhas`:** `Força Ecoante` valida duas armas Pesadas/Duas Mãos e `amount >= 2`; `Obliteração` também atualiza `activity.area.distance`.
- **Estilingueiro:**
  - **`Mira Elástica`:** calcula distância automaticamente via tokens no mapa (`masteryDistance`) e impõe limite de 1× por turno na conversão `6d4`.
  - **`Atirador Imprevisível`:** limite de 1× por turno.
  - **`Forçar Bravura`:** exige próprio turno, acerto prévio no encontro, efeito `bravery` ativo, limite de 1× por rodada e expiração no fim do próprio turno (`bravery-action` também funciona em `performCommonAction`).
- **Arqueiro:**
  - **`Focus Fire` e `Powershot`:** aplicados também a **Técnicas com arco** (`masteryBow`); `Powershot` rola direção aleatória (`1d8` rosa dos ventos) no empurrão e respeita limite de 1× por turno.
- **Lâmina Cega:**
  - **`Percepção Verdadeira`:** `guard` (`+3 CR`) exige `senses` ativo e arma cortante; sucesso automático em testes de audição (`usesHearing`) na ficha.
  - **`Aptidão Sensorial`:** botão **Usar auras escolhidas** e exposição das auras passivas para personagens sem níveis de Espadachim Revisado.
  - **`Corte Suave`:** reconhece críticos desferidos antes de marcar o alvo, herda `ignoreResistanceTypes: ['slashing']` de `Aptidão Sensorial` e evita bloqueio fora de combate.
- **Patife:**
  - **`Malandragem`:** captura falhas resolvidas posteriormente em `expandedMasteryTargetInside`, `end-turn` respeita `assertMasteryActivity` e limpeza seletiva de `prepared:*`.
  - **`Carta na Manga`:** aplica propriedade `Acuidade` (maior entre FOR/DES) e só converte o 3º ataque em crítico se acertar a CR.
  - **`Twist the Knife`:** efeito exibe `CD 21` no nome e `bleedingBeforeMovement` posta a rolagem `7d10 (CD 21)` no chat.
- **Rei do Inferno:**
  - **`Estado Infernal`:** badge no chat identifica claramente `Acertou (Ondas do Inferno · −5)` quando o ataque erra a CR e vira acerto reduzido.
  - **`Aura Abissal`:** exige talento `Presença Esmagadora` aprendido e ativo; painel de Haki atualiza dinamicamente o texto para **`6d6 Psíquico ... a 9 m (Aura Abissal)`**.
  - **`De Volta do Inferno`:** exige 0 PV/morto e não reduz PP se o personagem morreu com mais de 50% PP.
- **Retalhador:**
  - **`Killer Instinct`:** corrigido uso de `targetActor` no `+1` dado contra alvo ferido e adicionada opção toggle `move` (`+6 m` de deslocamento).
  - **`Balanço da Morte`:** adicionado template de **cone de 15 m** (`area: { shape: 'cone', distance: 15 }`).
- **Soberano:**
  - **`Devoto de Davy Jones`:** filtro estrito de mensagens no seletor (apenas testes de atributo, perícia, salvaguarda e concentração), suporte a tokens sintéticos, rolagem `2d10` Psíquico no chat e `bypassTemporaryHP: true`.
  - **`Eclipse`:** `eclipse-next-save` aplicado em rolagens pela ficha (`documents.mjs`) e limite de 1× por rodada por alvo em `Poder Estrondoso` com aviso de empurrão `3 m`.
- **Sulong:**
  - **`Voltagem Máxima` (P0):** ignora falhas de ataques de Técnica (apenas comuns/atributos/salvaguardas), funciona fora de combate e ganha botão **`Disparar 5d6 no alvo marcado (falha manual)`**.
  - **`Amado pela Lua`:** efeito limpo automaticamente caso `Sulong` encerre por exaustão 6.
- **Sumô:**
  - **`Oni Muso`:** vantagem passiva automática em salvaguardas contra `Atordoado`, `Caído` e empurrões/colisões.
  - **`Retsu Harite`:** item marcado com `unarmed: true` e `tags: ['unarmed']`, expira no fim do turno (`ownEpoch`) e notifica empurrão de `9 m`.
- **Capitão Implacável:** **`Nakama`** respeita o parâmetro editável `minimumHP`.
- **Infraestrutura transversal das Maestrias:**
  - **Expiração de PV Temporários (P0):** corrigida a ordem em `masteryTickInside` (deleta efeitos expirados antes de chamar `expandedMasteryTickInside`), zerando PVT de *Corpo Carregado*, *Oni Muso* e *Forçar Bravura* no mesmo tick.
  - **`unarmedAttack` integrado:** respeita `assertMasteryActivity`, `Labareda`, `Ignição`, `Jigoku Dohyo` e chama `expandedMasteryAfterUseInside`.
  - **UI, Proficiências, Buffs e OCR:** 9 textos OCR corrigidos em `mastery-expanded-text.mjs`; rótulos legíveis (`Lunariano`, `Mink`, `Ceifador`, `Leão da Lua`, `Kabuto`); imunidades de condição de *Dança dos 8 Impactos*, *Percepção Verdadeira* e *Fúria* + queda de *Wire Fu* exibidas em **Proficiências e Resistências**; resumos completos de todos os efeitos ativos e passivos de Maestria em `buff-attribution.mjs`.

### 2. Auditoria Completa de Técnicas dos 14 Estilos de Combate
- Finalizada a auditoria dos **7 estilos restantes**: **Aventureiro**, **Brutamontes**, **Espadachim**, **Lutador**, **Ninja**, **Okama Kenpo** e **Samurai** — somando-se aos 7 estilos auditados na v1.3.1 (**14/14 estilos revisados**).

### 3. Akuma no Mi — Escolha Única Permanente & Exceção Filho da Noite
- Selecionar uma **Akuma no Mi** específica passa a torná-la uma **escolha permanente única**, bloqueando troca ou adição de novas frutas na ficha.
- Exceção oficial preservada para personagens com a variação rara **Filho da Noite**, seguindo as regras próprias de múltiplas frutas.

### 4. Nova Aba de Combate Naval — Sequência de Turnos (`ship.hbs` / `naval.mjs`)
- Nova aba **Combate** na ficha de embarcação organizada em **Sequência de Turnos** para conduzir manobras, disparos, ações de tripulação e resolução de rodadas marítimas com clareza.

### 5. Automação Completa das Profissões & Integração com Embarcações
- Novo módulo [`scripts/profession-automation.mjs`](scripts/profession-automation.mjs) automatizando todas as profissões oficiais do Capítulo 4.
- Integração direta entre as profissões dos tripulantes vinculados e os bônus/operações da ficha do navio.

### 6. Auditorias Visuais & Acessibilidade (`Impeccable`) — Ficha Grand Line & Ficha de NPC
- **Ficha Grand Line:** polimentos completos de hierarquia, ritmo, estados, foco e responsividade, com registro formal em [`DESIGN.md`](DESIGN.md) e [`PRODUCT.md`](PRODUCT.md).
- **Ficha de NPC completamente reformulada (`styles/npc-sheet.css`):**
  - Atributos migrados para o **Brasão Imperial** compartilhado (`imperial-attributes.hbs`).
  - Edição direta de **PV Máx.** e **PP Máx.** no cabeçalho e modal `configureResources`.
  - Correção de checkboxes de perícias (`grantedProficiency` + `configureSkill`) e exibição correta de `Iniciativa +X`.
  - Acessibilidade **WAI-ARIA** completa (`<main>`, `<h1 class="sr-only">`, `tablist`/`tab`/`tabpanel` com navegação por setas), migração de `title=` para `data-tooltip=`, lazy rendering por aba e contraste **WCAG 2.1** (33/33 pares ≥ 5,99:1).
- **Fluxo de Cura (PV vs. PVT) & Edição de Itens:**
  - Cura agora rola dados corretamente e permite distinguir entre **PV** e **PVT** na ficha e no chat.
  - Novo **Painel de Comando** (`styles/item-command-panel.css`) para edição de técnicas, equipamentos e atividades em ambas as fichas.
  - Botão de **Iniciativa** integrado à barra superior com bônus de **Versatilidade Humana** (meia proficiência em perícias não proficientes) e melhoria na leitura dos nomes dos treinamentos.

### 7. Otimização Completa & 100% Imagens em WebP de Alta Qualidade
- Conversão integral dos assets `.png` restantes (artes de Haki, banners de classe, peças da ficha Grand Line, ícones fornecidos e marcas d'água) para **WebP em alta qualidade preservando 100% da resolução nativa original**.
- **0 arquivos PNG restantes** no sistema ativo (`123,05 MB` em 515 imagens WebP + `9,27 MB` de código/compêndios = **132,32 MB** no total).
- Compêndios compactados e otimizados (`equipamentos-e-armas`, `personagem-e-progressao`, `tecnicas-haki-e-frutas` e `manual-dos-inimigos`).

---

## Documentação de Design e Produto

- [`DESIGN.md`](DESIGN.md): sistema visual, tokens náuticos Grand Line, tipografia, superfícies em pergaminho e padrões de acessibilidade.
- [`PRODUCT.md`](PRODUCT.md): visão do produto, fluxos principais do usuário e organização funcional do sistema.

---

## Histórico de Versões Anteriores

## Novidades da versão 1.3.1 — Auditoria completa das Técnicas

- Correções em 22 técnicas e ampliação da automação em outras 37.
- Tekkai do Rokushiki e do Treinamento Secreto do Guerrilheiro concedem PVT na ficha.
- Auditoria de 164 técnicas e auxiliares em 268 atividades, com 536 execuções controladas no Foundry VTT V14.
- **Hotfix 1.3.1:** auditoria e correção de técnicas, regras de combate, automações de área/alvo, ícones exclusivos do Foundry e compêndio `tecnicas-haki-e-frutas` para **Espadachim Revisado**, **Black Leg**, **Rokushiki**, **Guerrilheiro**, **Carateca Homem-Peixe**, **Ciborgue** e **Atirador**.

## Novidades da Versão 1.3.0

### 1. Nova Ficha Padrão — Diário de Bordo · Grand Line (`GrandLineActorSheet`)
- **Definida como ficha padrão de personagens (`makeDefault: true`):** visual náutico completo em pergaminho, cartaz de **Procurado**, molduras e botões em resolução nativa (`ui/grandline/`). A **Ficha Clássica** (`ReferenceActorSheet`) permanece intacta como alternativa no seletor de fichas.
- **Progressão Guiada & Criação de Ficha:** fluxo completo começando em Singularidades e Defeitos (70 opções), Raças (com variações e mestiçagem), Antecedentes, Profissões (70 ícones), Maestrias, Treinamentos em Cartas (54 treinos) e botão de acesso rápido a **Progressão e Origens** em ambas as fichas.

### 2. Cards de Atributos & Salvaguardas "Brasão Imperial"
- **Novo design em SVG unificado** para as duas fichas (`Grand Line` e `Clássica`), com botões de salvaguarda amplos e destaque visual imediato para salvaguardas proficientes.

### 3. Novo Resumo & Seção Editável "Proficiências e Resistências"
- **Resumo reorganizado na Ficha 2:** removidos os blocos duplicados (**Técnicas**, **Equipamento** e faixa de **Haki** — todos acessíveis pelas abas superiores). **Perícias** ocupa a coluna esquerda inteira e **Proficiências & Origens** fica na coluna direita (sem a onda decorativa).
- **5 linhas integradas às regras reais e editáveis via checklist:**
  - **Armas:** categorias e grupos + **33 armas** do catálogo + campo personalizado, integradas ao bônus de proficiência nos ataques (`weaponProficient`).
  - **Resistências:** **12 tipos de dano** + fontes automáticas de Haki, Akuma no Mi, Estilo, Maestria e regras ativas.
  - **Imunidades:** **12 tipos de dano** + **23 condições** + **Surpreso**, com remoção e bloqueio automático de condições em combate.
  - **Ferramentas:** detecção automática das **20 ferramentas de profissão** do Livro do Jogador 2.1 + **10 kits comuns** + campo personalizado.
  - **Sentidos:** **7 sentidos com alcance em metros** (selecionável/digitável com sugestões rápidas de 1,5 m a 60 m) + **3 sentidos aguçados** + integração automática com Haki, Zoan, Maestria e Ciborgue (prevalece o maior alcance).

### 4. Configurações Avançadas de Perícias
- Modal **Configurar Perícia** reorganizado em duas abas (**Geral e Passiva** e **Atributo da Perícia**):
  - Permite **trocar o atributo** usado por qualquer perícia (entre os 6 atributos, incluindo **Constituição**), refletindo na ficha, nas rolagens, nos agrupamentos e na HUD de Combate.
  - Novo campo **Bônus na Perícia Passiva**, somado automaticamente ao valor passivo (`10 + total + bônus passivo`).

### 5. Combate Desarmado, Regras e Auditoria Visual
- **Tipo de arma Desarmado & item automático `Ataque Desarmado`:** concedido ao adquirir *Corpo de Guerreiro*, *Guerreiro Treinado* ou *Zoan Points*, integrado com **Armas Marciais** e **Quebrador de Regras**; removido o item legado *Corporal Rokushiki*.
- **Correções:** seleção de profissão inicial corrigida na criação de ficha e imagens das **Auras Bestiais** do Espadachim restauradas.
- **Auditoria de UX/UI e Acessibilidade:** melhorias de contraste, enquadramento dos banners de classe e revisão completa nas fichas de Personagem e NPC.

---

## Novidades da Versão 1.2.1

- **Nova Raça Valar (Homebrew):** 16 PV base, deslocamento 12 m / natação 6 m, 4 pontos de atributo distribuíveis (máx. +2 por atributo), teto 22 em Sabedoria (*Memória Eidética*) e badge `Homebrew` no seletor de raças.
- **Funções de Navio & Combate Naval (Cap. 13):** características **Peso do Mundo (Capitão)**, **Peso do Mundo (Imediato)** e **Ordem do Capitão** com ícones em resolução nativa (`ui/naval/`), sincronização automática na tripulação, pasta `Funções de Navio` no compêndio e correções de disparo de canhões (`Homem das Armas +3`, Bombardeio e Destreza automática do atirador).
- **Aba Profissões:** corrigido o vínculo de lazy loading (`[data-profession-catalog]`) em `scripts/legacy-layout.mjs` que impedia alternar para outras profissões além da primeira.

---

## Novidades da Versão 1.2.0

### 1. Janela "Progressão e origens" (Caderno Compacto) e Reversão de Itens/Níveis
- **Novo layout em abas segmentadas:** substitui a antiga lista com botões de rádio e botão *Continuar* por quatro abas diretas (**Evolução**, **Origens**, **Reversões** e **Histórico**) com ações em um clique e barra fixa de resumo (`Nível`, `PT`, estilo principal e pendências).
- **Reversão de Níveis de Classe:** permite desfazer o último nível aplicado tanto pela aba **Reversões** quanto pelo botão **Reverter nível** na aba **Características**, removendo características, PV, PA e PT recebidos no nível (com pop-up informando o déficit exato de PA/PT caso o personagem já tenha gasto pontos).
- **Reversão de Itens de Progressão:** nova opção integrada na aba **Reversões** para remover com segurança **Treinamentos** (devolvendo os PT gastos), **Singularidades e Defeitos**, **Raça**, **Antecedente** ou **Profissão**, exibindo o impacto antes da confirmação.

### 2. Auditoria do Sistema de Haki, PA Bônus Exclusivos e Nível em Destaque
- **PA Bônus Exclusivos por Haki em evidência:** as abas de **Armamento**, **Observação** e **Rei** exibem badges `+X PA exclusivos` quando há reservas vinculadas (**Aptidão de Haki**, **Maestrias**, **Herança Cultural Celestial** ou **Aura do Rei · Leão**).
- **Painel de saldo e faixa detalhada:** saldo exclusivo dedicado ao lado dos PA livres, listagem clara de cada fonte exclusiva e prévia no botão de compra mostrando que os PA exclusivos são consumidos primeiro e contam integralmente para alcançar os estágios **Treinado (21+ PA)** e **Perito (71+ PA)**.
- **Nível / Estágio de Haki destacado:** emblema de alta legibilidade (`Latente`, `Inexperiente`, `Treinado`, `Perito`) com barra de marcos e contador de quantos PA faltam para o próximo patamar.
- **Auditoria completa dos 3 Hakis:** correções no **Haki do Rei** (suscetibilidade de NPCs por estágio e condição `medo` de *Soberania do Rei*), **Haki do Armamento** (teto de **80 PE** no Escudo de Haki ao atingir grau máximo em *Endurecimento Defensivo* e *Armadura Suprema*), **Haki da Observação** (avisos padronizados no chat náutico) e enquadramento corrigido dos **40 ícones de Haki**.

### 3. Auditoria de Akuma no Mi (Livro 2.1) e 8 Novos Zoan Points
- **21 Zoan Points completos:** adicionados os **8 novos Points** do livro (**Battle**, **Corpse**, **Hungry**, **Walking Dead**, **Prehistoric**, **Immortal**, **Trunk** e **Tusk Point**), com efeitos, traços realçados e técnicas exclusivas de combate integrados à ficha.
- **Requisito dinâmico pela fruta da ficha:** técnicas de Point substituem automaticamente a fruta de referência do livro pelo nome real da Akuma no Mi cadastrada na ficha do personagem.

### 4. Importação do Grand Line Ateliê, Espadachim Revisado & Performance
- **Importador nativo do Grand Line Ateliê:** botão **Importar do Ateliê** na aba Técnicas com leitura completa de atividades, danos, salvaguardas e formas alternativas.
- **Espadachim Revisado & Potencializador:** retrato dedicado adicionado ao **Espadachim Revisado** na ficha; suporte a escolha de tipo de dano em **Potencializador** para técnicas com dano misto; suporte a fórmulas compostas em `swordsmanAddDice`.
- **Carregamento sob demanda (Lazy Loading) & Paridade:** textos extensos das regras oficiais passam a ser carregados somente quando abertos, acelerando o carregamento inicial no Foundry VTT, além de auditoria geral de integridade entre módulos, compêndios e templates.

---

## Novidades da Versão 1.1.2

- Revisão das técnicas dos estilos e do Manual dos Inimigos, com correções de dano, munição, alcance, salvaguardas e requisitos de nível. Alguns efeitos especiais ainda são resolvidos manualmente.
- Técnicas podem combinar ataque e salvaguarda. O cartão mostra o atributo e a CD e permite rolar pelo token controlado ou pela ficha vinculada ao perfil.
- Ataques em área abrem o posicionamento no grid antes do gasto. As salvaguardas consideram os tokens inteiramente dentro da área, com seleção de alvos quando a técnica permite.
- Os PA são cumulativos. O despertar prematuro concede 2 PA comuns e 2 da aptidão, com +2 PA comuns por nível até o 7º, +5 no 8º e +12 por nível a partir do 9º.
- Força Magnífica na opção Desarmado / Corporal soma um passo ao dano de armas marciais. Com dano desarmado base de 1d6, uma tonfa causa 1d10.
- Correções no destino do dano, cura e PV temporários pelo chat, na exibição da progressão do Espadachim e na preservação dos dados da tripulação.

## Novidades da Versão 1.1.0

- **Compendium Manual dos Inimigos & Ficha de NPC Simplificada:** 74 criaturas oficiais com retrato/token, Haki de NPCs, separação de Imunidades a Condições, layout de leitura rápida em pergaminho e ações/reações/lendárias revisadas.
- **Compendiums Organizados em Pastas:** `personagem-e-progressao`, `tecnicas-haki-e-frutas` e `equipamentos-e-armas` estruturados por categorias e graus (removidos os presets legados de Akuma no Mi).
- **Arte em Resolução Nativa & Ícones:** 40 ícones de Haki, 54 Treinos, 70 Profissões, 20 Antecedentes em resolução nativa WebP de alta qualidade e ícones temáticos do Foundry nas 164 técnicas.
- **HUD de Combate & Chat Card Náutico:** corrigido encolhimento ao alternar abas laterais, filtragem de passivos da aba Especial, Ações Comuns com regras do OP-RPG 2.1 no Chat Card Náutico oficial e eliminação das caixas pretas legadas.
- **Black Leg & Espadachim Revisado:** teto de `+4` no bônus de Kicker por deslocamento e substituição de *Equilíbrio do Espadachim* por *Corte de Contenção* (nível 6).

## Novidades da Versão 1.0.0

- **Todos os 14 Estilos de Combate completos (níveis 1–20):**
  - Finalizados e integrados na v1.0.0: **Atirador**, **Aventureiro**, **Brutamontes**, **Espadachim**, **Lutador**, **Ninja**, **Okama Kenpo** e **Samurai** (com automação de regras, painéis táticos, banners na ficha, atribuição de buffs e integração na HUD de Combate).
  - Estilos já existentes preservados: **Espadachim Revisado**, **Guerrilheiro**, **Ciborgue**, **Rokushiki**, **Black Leg** e **Carateca Homem-Peixe**.
- **HUD de Combate Náutica Nativa (estilo Argon):**
  - Dividida em **Ação**, **Ação Bônus**, **Reação**, **Ação Poderosa** e **Especial**, com integração direta aos itens e subsistemas da ficha.
  - Contador de deslocamento em quadrados vinculado ao movimento do turno.
  - Inicia minimizada por padrão, com 3 presets de tamanho (**Compacto**, **Médio** e **Grande**) no botão de engrenagem e busca de perícias agrupadas por atributo.
- **Chat Card Náutico Compacto:**
  - Seleção de **Normal / Vantagem / Desvantagem** diretamente no chat, com persistência pós-F5 e proteção anti-trapaça.
  - Layout compacto para dados de dano exibidos lado a lado sobre os ícones nativos do Foundry, com rerrolagem seletiva e adição de dados pelo botão **Opções**, além de aplicação direta (`1× / ½ / ¼ → Total → Aplicar`).
- **Aba de Akuma no Mi & Traços Zoan:**
  - Visual unificado ao estilo de pergaminho e moldura de bronze da ficha, troca da imagem da fruta via `FilePicker` nativo e seletor de traços Zoan com barra de pesquisa.
- **Regras do Livro do Jogador 2.1:**
  - Árvore de **Haki Aura** (Armamento, Observação e Rei com 40 talentos), **Maestrias**, **Singularidades e Defeitos**, **Treinos em Cartas**, **Navegação/Navios (Cap. 13)** e **Fichas de NPC/Ameaças**.

---

## Histórico de Versões Anteriores

### 0.8.0-alpha.22 — versão local experimental

0.8.0-alpha.22: atividades de área com salvaguarda abrem o posicionamento nativo no grid antes do uso. Somente tokens inteiramente contidos fazem o teste, automaticamente pelo mestre conectado, com resultados individuais no cartão. Controle Cirúrgico seleciona apenas tokens Hostis; limites de quantidade continuam com a mesa. Aplicar usa dano integral na falha e a consequência de sucesso configurada na técnica. Antevisão Sobrenatural pode ser ligada/desligada em Características, ao lado de Criação, e modifica somente testes de Destreza com metade no sucesso. Os testes e a aplicação são registrados por um GM para evitar repetição e alterações acidentais. Configure forma e medidas uma vez em Atividade → Ativação → Alvo; alcances escritos inequívocos são reconhecidos automaticamente.

0.8.0-alpha.21: cartões de atividade com dano rolado oferecem a faixa **1× / ½ / ¼ → Total → Aplicar** para os alvos marcados pela mira. O dano mantém seus tipos e passa pelas proteções e pela concentração existentes, respeitando as permissões dos alvos. Cada jogada aplica dano uma vez por personagem; a resolução detalhada continua em **Alvos**. Ataques mostram **Acertou/Errou** por alvo, sem exibir a CR. A indicação acompanha os alvos marcados; ao desmarcar, permanece o resultado registrado na jogada.

0.8.0-alpha.20: dano durante concentração gera um cartão privado aos donos da ficha e aos GMs, com botão para rolar Constituição. A CD é 10 ou metade do dano após reduções, arredondada para baixo, o maior; Concentração Inabalável limita a CD a 25 a partir do nível 10. PVT, Pontos de Escudo e PV Virtuais também acionam o pedido. O resultado é privado e o mesmo pedido não pode ser resolvido novamente.

0.8.0-alpha.19: painel compacto de Haki pelo botão de raio da ficha e por **Usar Haki** na árvore. As abas mostram somente talentos aprendidos, com confirmações antes dos consumos. Os modificadores editáveis ficam nos efeitos dos itens e aparecem nas fórmulas; o chat recebe a regra completa. Escudo, concentração, dados, usos e recuperações foram revisados. As partes que ainda exigem resolução da mesa estão detalhadas em `validation/haki-controls-alpha19/REVISAO-HAKI.md`, na pasta de desenvolvimento.

0.8.0-alpha.14: Singularidades e defeitos do Livro do Jogador 2.1, pp.161–169. Abra **Características → Singularidades e defeitos**: 70 opções, texto integral, busca e saldo de espaços. O Narrador pode escolher compensação por categoria ou Defeitos Variáveis; Clone dispõe de oito espaços e das dispensas previstas no livro. Os modificadores ficam em efeitos dos itens ou nos efeitos ativos da ficha. Usos, progressão e recuperação utilizam os serviços existentes.

Corpo Vigoroso: a primeira cura por DV do descanso curto rola um dado adicional gratuito, com Constituição somada uma vez; sem DV, recupera um dado. Zona permite múltiplas concentrações por um minuto; ao terminar, o dono escolhe qual manter. A janela de Concentração permite retomar essa escolha se for fechada. Decisões narrativas continuam com a mesa; não são exigidas confirmações de cena para usar as características.

Detalhes de automações e partes contextuais em SINGULARIDADES-DEFEITOS-0.8.0-alpha.14.md na pasta de desenvolvimento. Instalação local; nenhuma publicação remota.

0.8.0-alpha.13: 41 itens dos seis estilos implementados possuem efeitos de configuração com parâmetros editáveis. Abra **Efeitos → Editar** no item para alterar bônus e fórmulas; a aplicação continua respeitando a regra do estilo. Armas e técnicas mostram os bônus aplicáveis na prévia e na rolagem. Efeitos personalizados também podem conceder acerto. Tekkai Kenpo e Análise Aprofundada entram na prévia aplicável.

Na atividade, em **Ativação → Consumo → Reserva de usos**, configure quantidade por descanso, intervalo como 1d6 dias ou recarga por dado com margem **4+**, **5+** ou **6**. Intervalos usam o relógio do mundo; recarga ocorre no próprio turno ou pelo botão manual. Abrir o item não recupera usos.

Validação alpha.13: 15 suítes locais e 368 verificações nativas aprovadas. Fluxos próprios e partes manuais detalhados em relatorios/Automacoes fora dos efeitos.docx na pasta de desenvolvimento. Não foi repetido login separado de jogador comum nesta entrega.


0.8.0-alpha.12: Treinos em Cartas, com 54 opções oficiais, busca, filtros, escolhas e acompanhamento dos dias. A ficha mostra fórmulas e tipos de dano nas armas e técnicas. Características abrem o texto integral; clique com o botão direito e escolha **Exibir no chat** para compartilhar a descrição sem gastar recursos. Akuma no Mi reúne categoria, formas, traços, manifestações, auxiliares e técnicas por grau.

Validação: 14 suítes locais e 178 verificações no Foundry. A prévia de dano considera atributos e efeitos atuais; opções situacionais e alvos são resolvidos no uso. Recarregue a página do Foundry para carregar os arquivos instalados. Detalhes e limites em FICHA-CONTEUDO-0.8.0-alpha.12.md na pasta de desenvolvimento.


0.8.0-alpha.10: árvore de Haki Aura na ficha e na janela separada. Armamento vermelho com Luffy; Observação azul com Katakuri; Rei roxo com Shanks. Consulta lateral em janelas largas, busca que destaca os talentos, navegação por setas, fechamento com Escape e zoom preservado. Enquadrar mostra toda a árvore; arraste para navegar ampliado. Os requisitos, formas, PA e autorizações existentes continuam preservados.



0.8.0-alpha.9: Rokushiki do Livro do Jogador 2.1, pp.101–106. Progressão 1–20, seis habilidades fundamentais, sete técnicas de combate, três auxiliares e escolhas de Arma Viva e especializações. Abra **Táticas e recursos** em Características ou Combate. Configure Habilidades Dominadas, Técnica Assassina e a reserva de PV Temporários uma vez no item; use os cartões Clássicos para acerto, dano e resolução dos alvos.

Tekkai compartilha a reserva de PV Temporários: escolha manter ou substituir; sua reserva só absorve Contundente, Cortante e Perfurante. Tekkai Kenpo e Análise Aprofundada usam o tipo do ataque nos dados extras. Kamie compara com o d20 natural do atacante. Pontos de Rokushiki são concedidos ao executar técnicas e zeram no descanso longo. Gatilhos narrativos, alcance no mapa e sequências de ações ficam com a mesa. Detalhes e limites em ROKUSHIKI-0.8.0-alpha.9.md na pasta de desenvolvimento.

Sistema independente para Foundry 14.367. Esta versão foi instalada e validada localmente; não foi publicada no manifesto remoto.

0.8.0-alpha.8: Ciborgue com progressão 1–20, dez modificações escolhidas nos cinco primeiros níveis, duas tecnologias, sete técnicas e três auxiliares. Na aba Características/Combate, abra “Corpo, tecnologias e recursos”. O painel acompanha combustível do inventário, recursos, Giga-Arm, reparos, protocolos, Overclock e PV Virtuais separados. Hard Armor fixa a CR final em 25. O Piloto Automático usa 200 PVV, aceita cura nesses pontos e paga técnicas com PVV quando os PP estão zerados, além dos cinco PVV de cada técnica. PVV do nível 14 mantêm a cura adiada e não pagam PP.

Arma Assimilada e Análise Certa podem ser salvas uma vez nas opções do item. Rocket Launcher rola os três mísseis, preserva o dano físico e de Fogo, permite distribuir os alvos e cobra a técnica uma única vez; modificadores adicionais entram somente no primeiro míssil. Os menus longos agora começam pelo primeiro controle e permitem rolagem normal.

Validação alpha.8: 130 verificações nativas do Ciborgue e 323 regressões atuais, totalizando 453 verificações aprovadas. Fichas reais e relógio preservados. Os relatórios completos ficam na pasta de desenvolvimento `validation/cyborg-*-alpha8.json`. Posicionamento, projeções e efeitos narrativos são controlados pela mesa; Giga-Defense registra a reserva e a redução rolada de Dureza é aplicada manualmente ao dano recebido. A criação inicial do robô respeita as permissões nativas do Foundry. Decisão confirmada: a Metralhadora do Proto-Body consome uma carga compartilhada e oito munições, sem gastar PP e causando metade do dano.

## Entrega anterior — alpha.7

0.8.0-alpha.7: Guerrilheiro implementado com progressão 1–20, aptidões, Suprema por tipo de arma, Pontos de Ordem, técnicas e auxiliares. Na aba Características/Combate, use “Aptidões, ordens e apoio”; “Armas empunhadas” permite informar duas armas iguais na mesma pilha do inventário. Configure os efeitos de Especialista uma vez no padrão de cada técnica. Super Soldado fixa a CR final em 30. Na Suprema, Postura Defensiva exige duas armas do tipo escolhido; desarmado, concede +2 CR quando selecionada.

Validação nativa: 100 verificações do Guerrilheiro e 223 regressões da ficha, Black Leg e política de ações: 323 verificações no Foundry 14.367. Detalhes em GUERRILHEIRO-0.8.0-alpha.7.md e validation/guerrilheiro-*-alpha7.json na pasta de desenvolvimento. Fichas reais e relógio preservados; dados temporários removidos. Rolagens de dano maximizado agora são avaliadas uma única vez.

A ficha mantém a identidade de pergaminho, molduras e controles das referências. Esta revisão unifica o reconhecimento de armas equipadas entre inventário, editor, características e técnicas. Quantidades legadas são preservadas. O atributo da arma e das variantes respeita a configuração salva; o editor mostra valores base para não gravar benefícios derivados por engano.

O cartão Clássico reúne acerto e dano no chat. Configure a atividade uma vez no próprio item: Atividades → engrenagem. “Configurar uso padrão” salva empunhadura, arma da técnica e melhorias disponíveis por variante. “Usar” envia o cartão; o botão do cartão executa e cobra os recursos uma vez. Dano não cobra novamente. “Usar com opções” atende gatilhos e modificadores pontuais. Dano misto preserva os tipos, a resolução recebe os valores já rolados e cartões novos guardam o contexto da jogada. Rolagens secretas preservam controles privados para o autor e resultados secretos para o Narrador.

Os estilos existentes permanecem no projeto. O Black Leg foi retomado e seus fluxos avançados foram revisados. Reposicionamento no mapa, destruição de objetos e aparência/defeito de Parage continuam sob decisão da mesa. Gatilhos de ordens, posicionamento, Camuflagem, Sentido de Perigo, Golpe Tático, Extravagante e comparações de Tekkai/Kamie permanecem sob controle da mesa. Dados de apoio são rolados/consumidos pelo painel e adicionados à jogada ou CR pelo jogador. Em dano misto, o Narrador escolhe o tipo do d8 de Potencializador; dano de um tipo recebe o d8 automaticamente. Não há dependência de D&D.

Esta revisão também corrige recursos personalizados (recuperação parcial preservada ao editar outros campos, valores limitados ao máximo e remoção com confirmação), efeitos da ficha e dos itens (criar, editar, ativar, desativar e remover), supressão de efeitos ao guardar armas e retratos de tokens sintéticos. A prévia das técnicas recebe o perfil nativo e respeita a mesma exaustão da rolagem; salvar um novo padrão de uso remove opções antigas omitidas. Fichas e itens somente para leitura desabilitam controles de alteração.

Na auditoria anterior (alpha.3), também foram validados recursos, retratos, abertura dos editores e 21 fluxos com jogador comum, incluindo efeitos e chat público/secreto. Essa sessão de jogador não foi repetida nesta entrega. Não foi testada disputa simultânea de alterações sobre a mesma ficha entre vários clientes.

Decisões de mesa preservadas: Constituição contribui com no mínimo +1 nos PV de progressão; descanso longo recupera metade dos PP máximos se terminar exausto e recuperação completa se terminar sem exaustão. Fórmulas de efeitos/dano aceitam @for, @des, @con, @sab, @von, @pre, @nivel e @prof.

Instalação manual: Data/systems/oprpg-native/system.json. O ZIP contém uma única pasta oprpg-native; evite duplicar essa pasta. Para usar a cópia já instalada, recarregue a página do Foundry.

## Histórico anterior

As notas abaixo descrevem entregas anteriores e seus limites na ocasião.

## Correções de ficha — 0.5.1

- Retrato usa o campo de imagem nativo: marcar proficiências, Haki e outros campos não envia mais o HTML do botão para `img`. O botão de lápis abre o seletor de imagem do Foundry.
- Hover dos botões preserva imagens de fundo, incluindo as três faixas de Haki.
- Expansão e rolagem da lateral e de Organizar características e favoritos são preservadas ao atualizar a ficha.
- Cartões em pergaminho, texto escuro, controles contrastantes e fundo geral mais claro.
- Profissões, Efeitos, Criação e Treinamentos possuem retorno para Características e mantêm a seção principal selecionada.
- Itens ainda não conferidos mostram Revisar. A conferência apresenta fonte, descrição e configuração, permite abrir o editor e exige confirmação explícita antes de liberar o uso. Conferir não gasta recursos; o gasto só ocorre ao confirmar a tela Usar atividade. O cancelamento preserva os recursos.
- Corrigida a tentativa de fechar um menu de técnicas ainda não renderizado no Foundry 14.

A conferência do conteúdo das classes continua pendente. As técnicas herdadas não são aprovadas em lote por esta atualização. A conferência de cada item e de suas variantes é feita por quem controla a ficha.


## Árvore de Haki na ficha — 0.5.2

Na aba Haki, escolha Armamento, Observação ou Rei. A árvore segue os ramos e vínculos das páginas 235, 237 e 241 do Livro do Jogador 2.1. Selecione um talento para consultar sua regra, o custo em PA, as formas e os pré-requisitos. Aprender exige todos os talentos anteriores indicados, o estágio, saldo suficiente e as autorizações de despertar/Rei. Base, Dominada e Avançada são adquiridas em sequência.

A busca funciona no modo de consulta. Enquadrar mostra a árvore completa; + e − controlam o zoom. É possível arrastar o espaço vazio e navegar pelos talentos com as setas do teclado. Os atalhos do Resumo abrem o tipo correspondente dentro da aba. O controle do Narrador permite autorizar despertar/Rei e conceder PA; o saldo não é editado diretamente nessa aba.

Antecipar Movimentos, Antevisão Especial, Ímpeto Antecipado e Previsão Especial passam a exigir Perito, conforme p.240. A aquisição de talentos oficiais consulta os metadados conferidos do catálogo, inclusive para documentos antigos com requisitos desatualizados. O editor mostra essa configuração e mantém os campos de aquisição oficiais em leitura; versões Homebrew usam seus próprios requisitos. Nenhum talento ou gasto é aplicado automaticamente a personagens existentes.

A seção Usar talentos aprendidos e consultar itens preserva os controles de uso já existentes. Esta entrega prepara e valida a árvore e sua aquisição; não acrescenta automação completa de todos os efeitos de Haki em combate. As técnicas das classes continuam pendentes para sua etapa própria.


## Área de conteúdo ampliada — 0.5.3

Características, Técnicas, Haki, Inventário e Biografia usam toda a largura disponível, sem a lateral de identidade e sem o quadro superior de atributos, PV, PP, CR, proficiência e deslocamento. A árvore de Haki aproveita também o espaço vertical liberado. Os painéis do Resumo, Combate e Akuma no Mi conservam sua composição anterior. A alteração é de apresentação e não remove dados dos personagens.


## Enquadramento e subseções — 0.5.4

Efeitos, Profissões, Criação, Treinamentos e Akuma no Mi também usam o conteúdo inteiro, sem a lateral de identidade nem os indicadores gerais. Na árvore de Haki, foi retirado o texto de referência à página sob os tipos. As imagens preservam suas proporções e os três tipos continuam lado a lado em janelas menores.

O mapa utiliza toda a largura, centralizado, com enquadramento automático ao abrir, trocar de tipo e redimensionar. O zoom manual é preservado até clicar em Enquadrar ou trocar de tipo. A consulta de um talento aparece abaixo do mapa, acessível também por Detalhes do talento; nenhuma coluna vazia é reservada. Regras, PA e pré-requisitos permanecem nos serviços de aquisição.

## Maestrias · alpha.15

Abra Características → Maestrias para consultar e adquirir Ambição Suprema, Armamento Máximo, Imaculado e Profeta no Grimório. As características são itens separados com efeitos editáveis. Alcance Galático permite escolher cone, reforço por Dados de Poder ou impulso.
