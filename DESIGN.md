---
name: One Piece RPG — Grand Line
description: Diário de Bordo náutico em pergaminho, azul-marinho profundo e dourado para fichas interativas no Foundry VTT V14.
colors:
  navy: "#10253B"
  navy-deep: "#081523"
  navy-mid: "#163656"
  navy-header: "#133658"
  navy-surface: "#0D2640"
  navy-overlay: "rgba(8, 21, 35, 0.86)"
  navy-scrim: "rgba(10, 26, 44, 0.72)"
  ocean: "#1D456B"
  parchment: "#F3DCAC"
  parchment-light: "#FCECC9"
  parchment-warm: "#E2BE7E"
  parchment-paper: "#FFF8EA"
  parchment-card: "#FFF3D6"
  parchment-hover: "#DCC49A"
  parchment-border: "#A58554"
  gold: "#E4AF44"
  gold-bright: "#FFE49E"
  gold-highlight: "#FFD978"
  gold-deep: "#9C6D1E"
  gold-dark: "#6F4B10"
  pirate-red: "#B42929"
  pirate-red-bright: "#C73535"
  pirate-red-deep: "#7B1B1B"
  crimson-soft: "#F6D8D4"
  crimson-text: "#FFF7E8"
  pv-bar: "#EE5858"
  pp-bar: "#5EC6FF"
  leather: "#49321F"
  turquoise: "#45B4C2"
  ink: "#1D150D"
  ink-muted: "#4A3422"
  light-text: "#F7ECD6"
  light-muted: "#C4D4E0"
  nightchild-bg: "#261F3D"
  nightchild-border: "#8B7CC2"
  nightchild-text: "#ECE7FF"
  pe-bg: "#14364E"
  pe-text: "#DFF2FF"
  pv-bar-start: "#A91E1E"
  pv-bar-end: "#F23D3D"
  pp-bar-start: "#156EB0"
  pp-bar-end: "#38C2FF"
  teal-bg: "#235962"
  teal-hover: "#2C6F7A"
  teal-text: "#F4FDFF"
  teal-border: "#9EE8F0"
  teal-glow: "#B4ECF2"
  reaction-bg: "#1B425B"
  reaction-text: "#E3F4FF"
  muted-slate: "#9FB0BA"
  locked-bg: "#3A2F22"
  origin-border: "#8A6C9E"
  origin-bg: "#EDE6F6"
  origin-text: "#2C203D"
  gold-ink: "#79501E"
  gold-ink-deep: "#6B4416"
  gold-muted: "#A5855C"
  parchment-bronze: "#D7B473"
  black: "#000000"
  white: "#FFFFFF"
  ink-shadow: "#060E17"
typography:
  display:
    fontFamily: "OPSlab, Georgia, serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "normal"
  wanted:
    fontFamily: "OPSheetTitle, OPSlab, Georgia, serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "0.02em"
  title:
    fontFamily: "OPSlab, Georgia, serif"
    fontSize: "13.5px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "normal"
  body:
    fontFamily: "OPRoboto, system-ui, -apple-system, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "normal"
  label:
    fontFamily: "OPRoboto, system-ui, -apple-system, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0.03em"
rounded:
  sm: "4px"
  md: "6px"
  lg: "7px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "9px"
  xl: "12px"
components:
  button-primary:
    backgroundColor: "{colors.pirate-red}"
    textColor: "{colors.crimson-text}"
    rounded: "{rounded.sm}"
    padding: "4px 10px"
  button-secondary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.light-text}"
    rounded: "{rounded.sm}"
    padding: "4px 9px"
  card-parchment:
    backgroundColor: "{colors.parchment-light}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "9px"
  panel-header:
    backgroundColor: "{colors.navy-surface}"
    textColor: "{colors.parchment-card}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
  status-condition:
    backgroundColor: "{colors.pirate-red-deep}"
    textColor: "{colors.crimson-text}"
    rounded: "{rounded.sm}"
    padding: "3px 8px"
  input-paper:
    backgroundColor: "{colors.parchment-paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "4px 8px"
---

# Design System: One Piece RPG — Grand Line

## Overview

**Creative North Star: "Diário de Bordo · Grand Line"**

A interface da ficha padrão do `oprpg-native` traduz a atmosfera tátil de uma carta náutica de bordo estendida sobre o convés noturno: painéis de pergaminho quente com tinta escura para leitura intensa e cálculos operacionais, emoldurados por azul-marinho profundo, corda náutica dourada e acentos vermelho-pirata reservados para ações primárias e sinais vitais.

O sistema prioriza **operação rápida em mesa (Modo Operate)**: dados numéricos tabulares, leitura de alto contraste garantida por superfícies confiáveis (e não por sombras pesadas sobre letras), e compatibilidade rigorosa com janelas redimensionáveis do Foundry VTT V14. A identidade heráldica e náutica vive em pontos focais precisos — o Cartaz `PROCURADO`, o cabeçalho de nuvens com Jolly Roger e os seis escudos do Brasão Imperial — mantendo o restante da ficha denso, claro e previsível.

**Key Characteristics:**
- Contraste binário claro: superfícies de leitura em pergaminho quente com tinta sépia-escura sobre moldura azul-marinho profunda.
- Ornamento concentrado e autêntico (corda dourada modular, timão nos cabeçalhos, cartaz 3-slice, escudos heráldicos SVG isolados por instância).
- Numerais tabulares (`tabular-nums`) em todos os modificadores, perícias, PV/PP, custos e recompensas.
- Isolamento estrito sob `.oprpg-native.op-grandline` para coexistir com a ficha clássica (`.op-reference`).
- Responsividade guiada por `@container gl-sheet`, não apenas pela largura da viewport do navegador.

## Colors

A paleta equilibra o calor legível do papel náutico com o peso estrutural do oceano noturno e a sinalização metálica do latão dourado.

### Primary
- **Ouro de Latão** (`#E4AF44` — `gold`): bordas principais de painéis, moldura da janela, indicadores de foco secundários e destaques de hierarquia.
- **Ouro Brilhante** (`#FFE49E` — `gold-bright`) e **Ouro de Realce** (`#FFD978` — `gold-highlight`): ícones do cabeçalho, rótulos sobre azul-marinho, marcador de condição e destaque de salvaguarda proficiente.
- **Ouro Profundo / Escuro** (`#9C6D1E` / `#6F4B10`): gradientes de estados abertos e contornos internos metálicos.

### Secondary
- **Vermelho Pirata** (`#B42929` — `pirate-red`), **Vermelho Vivo** (`#C73535`) e **Vermelho Profundo** (`#7B1B1B`): ações primárias (`Usar`, `Evoluir`, `Adicionar`), barra de exaustão selecionada, selos de condição ativa e alertas de uso esgotado.
- **Azul Turquesa de Foco** (`#45B4C2` — `turquoise`): anel de foco `:focus-visible` de alta visibilidade em controles escuros e claros.
- **Sinais Vitais e Especiais**: barra de PV (`#EE5858`), barra de PP (`#5EC6FF`) e trio de identidade *Filho da Noite* (`#261F3D` / `#8B7CC2` / `#ECE7FF`).

### Neutral
- **Azul-Marinho Profundo / Base / Médio / Cabeçalho / Superfície** (`#081523`, `#10253B`, `#163656`, `#133658`, `#0D2640`, `#1D456B`): fundos estruturais, sidebar, cabeçalhos de painel e barras de seção.
- **Véus Translúcidos** (`navy-overlay` e `navy-scrim`): superfícies de leitura confiáveis para cabeçalhos e filtros posicionados sobre o mapa marinho de fundo.
- **Pergaminho Claro / Base / Quente / Papel / Card** (`#FCECC9`, `#F3DCAC`, `#E2BE7E`, `#FFF8EA`, `#FFF3D6`): superfícies de leitura unificadas em **todas** as abas de conteúdo — Resumo, Características, Técnicas, Inventário, Biografia, Efeitos, Akuma no Mi, Profissões, Treinamentos e Singularidades & Defeitos.
- **Tinta Escura / Muted e Couro** (`#1D150D`, `#4A3422`, `#49321F`): texto primário, metadados e rótulos sobre pergaminho.
- **Texto Claro / Muted** (`#F7ECD6`, `#C4D4E0`): texto primário e secundário sobre azul-marinho.

### Named Rules
**The Reading Surface Rule.** Todo texto sobre o mapa marinho deve repousar sobre uma superfície de leitura sólida ou véu `navy-overlay` (contraste AA/AAA), nunca depender de `text-shadow` de 9 camadas para legibilidade. O contorno preto (`--gl-text-outline`) fica restrito ao título sobre nuvens no cabeçalho da janela, à aba dourada selecionada e a rótulos sobre artes de banner.

**The Token-Only Palette Rule.** Cores de superfícies, textos, bordas e estados devem consumir `--sheet-*`; a folha Grand Line mantém **zero** hexes literais fora do bloco de tokens.

## Typography

**Display Font:** `OPSlab` (fallback `Georgia, serif`)
**Body Font:** `OPRoboto` (fallback `system-ui, -apple-system, sans-serif`)
**Wanted/Emblem Font:** `OPSheetTitle` (fallback `OPSlab, Georgia, serif`)

**Character:** A combinação une a autoridade editorial de uma serifada robusta (`OPSlab`) nos títulos de painel, atributos e nomes de seção à clareza compacta e geométrica de `OPRoboto` em listas densas de perícias, cards e controles operacionais.

### Hierarchy
- **Wanted / Cartaz** (`800`, `14.5px–22px`, `1.1–1.12`, caixa alta, tracking `0.02em`): título `PROCURADO` e nome do personagem no cartaz.
- **Headline** (`700`, `20px–22px`, `1.2`, `OPSlab`): títulos principais das sub-abas (Efeitos, Profissões, Treinamentos, Singularidades e Defeitos).
- **Title** (`700`, `13.5px`, `1.2`, `OPSlab`): cabeçalhos de painel, seções de características, cabeçalhos de Akuma no Mi e cards de estilo.
- **Body** (`400–600`, `13px`, `1.4–1.55`, `OPRoboto`): textos de regra, descrições e notas (leitura confortável com `max-width: 70–75ch` nos leitores longos).
- **Label / Metadata** (`700`, `10.5px–12px`, `1.25`, `OPRoboto`): pílulas de categoria, tags de tempo/alcance, cabeçalhos da tabela de técnicas e valores de recursos.

### Named Rules
**The Tabular Numerals Rule.** Todo controle numérico, modificador, salvaguarda, perícia, custo em PP/PA/PT e recompensa usa `font-variant-numeric: tabular-nums` para evitar saltos horizontais durante edições ou rolagens.

**The Single H1 Rule.** Cada ficha possui exatamente um `<h1>` identificando o personagem (visível no modo leitura, `.sr-only` quando o campo de nome está editável). Títulos de seção usam `<h2>`, subseções `<h3>` e cards internos `<h4>` — nunca pular níveis ou inverter ordem (`h3` → `h2`).

## Layout

A ficha Grand Line organiza-se em casca flex vertical com cabeçalho global fixo (`window-header` com nuvens + barra `.op-gl-top` de navegação com divisor de corda náutica), seguida por `.op-gl-shell` (sidebar do Cartaz `PROCURADO` na aba Resumo + coluna principal `<main class="op-gl-main">`).

- **Contêiner responsivo (`container-name: gl-sheet`):**
  - `≤ 1120px`: navegação principal compacta (`padding: 0 6px`, `11.5px`).
  - `≤ 980px`: vitais empilham métricas em linha própria; abas secundárias migram automaticamente para o menu `Mais`; Resumo colapsa em 1 coluna; tabela de técnicas vira cards com `data-label`.
  - `≤ 860px`: Brasão Imperial reorganiza de 6 para 3 colunas; grids duplos de Características, Combate, Biografia, Akuma no Mi, Profissões, Singularidades e Treinamentos colapsam para 1 coluna.
  - `≤ 700px`: sidebar deixa de ser coluna fixa e rola em fluxo único com o conteúdo principal.
- **Ritmo espacial:** `--gl-gap: 8px` entre painéis, `--gl-pad: 9px` interno padrão, respiro vertical compacto em listas operacionais.
- **Alturas fluidas:** listas longas usam `calc(100cqh - ...)` ou `flex: 1; min-height: 0` (evitando `vh` rígido dentro de janelas curtas do Foundry).
- **Overlays:** popovers de ação (`.op-gl-combat-menu`, `.op-gl-add-popover`) posicionam-se via `position: fixed` ancorados ao disparador e fecham em `Escape`, clique externo, scroll ou `resize`, impedindo corte por ancestrais com `overflow`.

## Elevation & Depth

A profundidade combina **camadas tonais** (mapa marinho escurecido → painéis azul-marinho → cartões de pergaminho claro) com **contornos metálicos finos** (`1px–2px` em dourado `gold` / `gold-soft`) e sombras discretas para elementos flutuantes ou sobrepostos.

### Shadow Vocabulary
- **Leve (`--sheet-shadow-sm`)** (`0 2px 6px rgba(0, 0, 0, 0.35)`): cartões da barra lateral e elementos levemente destacados sobre o mapa.
- **Média (`--sheet-shadow-md`)** (`0 6px 16px rgba(0, 0, 0, 0.45)`): barras flutuantes e painéis com maior destaque.
- **Alta (`--sheet-shadow-lg`)** (`0 10px 24px rgba(0, 0, 0, 0.55)`): menus suspensos e popovers ancorados (`Mais`, `Controles de combate`, `Adicionar`).

### Named Rules
**The Flat-Status Rule.** Elementos informativos não clicáveis (como selos de Condições ativas) são planos com borda fina e ponto indicador dourado; texturas tridimensionais de botão ficam reservadas exclusivamente para controles clicáveis.

## Shapes

- **Cantos contidos:** controles, inputs e pílulas de tag usam `4px` (`sm`); painéis principais e seções usam `6px` (`md`); cartões do Brasão Imperial e do estilo na sidebar usam `7px` (`lg`).
- **Pílulas (`999px`):** exclusivamente para contadores compactos (steppers de uso, badges de uso, switch Personagem/Token, pílulas de valor numérico nos atributos).
- **Geometria de assinatura:** Cartaz `PROCURADO` com borda rasgada em 3 fatias (`border-image` com `cartaz_procurado.webp`), divisor horizontal de corda modular (`corda_reta_modular.webp`) e escudos heráldicos SVG em arco apontado no Brasão Imperial (com IDs de gradiente escopados por `sheetUid`).

## Components

### Buttons
- **Shape:** cantos levemente arredondados (`4px`).
- **Primary (`.op-gl-btn-primary`, `.op-gl-use-btn`):** fundo Vermelho Pirata (`#B42929`), texto claro (`#FFF7E8`), borda dourada (`#E4AF44`), `min-height: 28px`, `padding: 4px 10px`.
- **Secondary (`.op-gl-btn`):** fundo azul-marinho (`#10253B`), texto claro (`#F7ECD6`), borda `gold-soft`.
- **Icon / Toolbar (`.op-gl-icon-btn`, `.op-gl-prof-edit`, `.op-gl-skill-gear`):** mínimo `24×24px` no desktop e `44×44px` sob `@media (pointer: coarse)`.
- **Hover / Focus:** foco `:focus-visible` em turquesa (`2px solid #45B4C2`, `outline-offset: 2px`; `-3px` inset em contêineres com `overflow: hidden`).
- **Reduced motion:** transições de cor/escala e o sheen metálico dos escudos desativam-se sob `prefers-reduced-motion: reduce`, mantendo feedback visual estático.

### Status Pills & Chips
- **Condições ativas:** etiqueta plana vermelho-profundo (`#7B1B1B`), borda `#B42929`, texto `#FFF7E8`, ponto indicador de `5px` em `#FFE49E` (`cursor: default` — nunca usa textura de botão).
- **Tags de categoria / dano:** selo compacto de `4px` sobre pergaminho com alto contraste (`leather` para categoria, tinta escura translúcida para acerto/dano).

### Cards & Disclosures
- **Cards de Características / Combate (`.op-gl-item`, `.op-gl-bundle`):** fundo pergaminho claro (`#FCECC9`), borda `1px` sépia translúcida, padrão **WAI-ARIA Disclosure** com cabeçalho flexível separando `<button class="op-gl-disclosure-toggle" aria-expanded aria-controls>` do grupo irmão `.op-gl-row-right` (stepper e botões de ação). Nenhum controle interativo fica dentro de `<summary>`.
- **Painéis (`.op-gl-panel`):** cabeçalho azul-marinho (`navy-surface` → `ocean`), divisor dourado de `2px`, corpo de pergaminho.

### Inputs / Fields
- **Style:** fundo papel (`#FFF8EA`), texto tinta (`#1D150D`), borda fina sépia ou dourada, `4px` de raio, `color-scheme: light` em selects sobre pergaminho (`dark` em selects sobre azul-marinho).
- **Focus:** anel turquesa de `2px`.
- **Read-only / Derived:** campos derivados usam `data-derived="true"` e `disabled`.

### Navigation
- **Tabs principais (`.op-gl-nav`):** `role="tablist"` com botões `role="tab"`, `aria-selected`, `aria-controls` e `tabindex` rotativo (`0` na ativa, `-1` nas demais), navegáveis por `ArrowLeft`/`ArrowRight`/`Home`/`End`.
- **Estado ativo:** aba dourada visualmente pressionada com contorno de destaque e `aria-selected="true"`. Sob `prefers-reduced-motion: reduce`, `transform` é desativado mantendo contraste/borda de estado ativo.
- **Overflow:** abaixo de `980px`, abas secundárias passam ao menu `Mais`.

### Signature Component: Brasão Imperial (`imperial-attributes.hbs`)
- Seis cartões bipartidos (`1.08fr` pergaminho para teste de atributo + `1fr` azul-marinho com escudo SVG heráldico para salvaguarda).
- Gradientes SVG escopados por `sheetUid` para impedir colisão entre fichas abertas simultaneamente.
- Foco `:focus-visible` inset (`outline-offset: -3px` + `box-shadow: inset 0 0 0 2px #45B4C2`) para nunca ser recortado pelo `overflow: hidden` do cartão.

## Do's and Don'ts

### Do:
- **Do** escopar todo seletor de `grandline-sheet.css` a `.op-grandline` (validado por `check-grandline-sheet.cjs`).
- **Do** usar `var(--sheet-*)` para qualquer cor nova ou ajustada; em blocos compartilhados com a Ficha 1, fornecer fallback exato (`var(--sheet-gold, #d9a23d)`).
- **Do** preservar `data-tooltip` (acessível via teclado/foco) em fórmulas e detalhamentos de cálculo.
- **Do** garantir alvos de toque de pelo menos `44×44px` dentro de `@media (pointer: coarse)` e `≥ 24×24px` no desktop.
- **Do** manter `<button>`/`<input>` fora de `<summary>` e um único `<main>` por ficha.
- **Do** referenciar imagens em CSS com caminhos relativos (`../ui/...`) para suportar `routePrefix`.
- **Do** preservar 100% da resolução nativa das imagens enviadas pelo usuário.

### Don't:
- **Don't** aplicar `botao_vermelho.webp` ou aparência de botão clicável em etiquetas estáticas de status (como Condições).
- **Don't** propagar `--gl-text-outline` para textos pequenos sobre fundos sólidos que já atendem WCAG AAA.
- **Don't** usar `vh` rígido em painéis internos da ficha ou `ResizeObserver` síncrono competindo com `max-height` CSS na Grand Line.
- **Don't** aninhar `<main>` dentro de sub-abas ou pular níveis de heading (`h3` → `h2`).
- **Don't** introduzir `!important` fora de `[hidden]` sem eliminar antes a causa raiz de especificidade.
- **Don't** quebrar o visual aprovado (Cartaz `PROCURADO`, Brasão Imperial, contorno preto no `.window-title` sobre nuvens).
