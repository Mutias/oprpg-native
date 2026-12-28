# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Jogadores de One Piece RPG (OP-RPG)** operando fichas de personagem, técnicas, Haki, Akuma no Mi, profissões, treinamentos e inventário durante sessões online no Foundry VTT V14.
- **Narrador (Mestre)** gerenciando NPCs, embarcações, bestiário, autorizações de Haki/Rei, concessões extras (PA/PT) e desbloqueios permanentes (ex.: Akuma no Mi).

## Product Purpose

Fornecer o sistema nativo completo de **One Piece RPG (`oprpg-native`)** para **Foundry VTT V14** em português (`pt-BR`), automatizando criação e evolução de personagens, estilos de combate, árvore de Haki, maestrias, Akuma no Mi, singularidades/defeitos, profissões, treinamentos, combate naval e rolagens integradas com cards de chat.

O sucesso significa permitir que jogadores e Narrador ajam rapidamente durante a sessão sem perder rastreabilidade de regras, origens de bônus, custos de PP/PA/PT ou histórico de progressão.

## Positioning

Diferente de fichas genéricas ou planilhas manuais, o `oprpg-native` implementa diretamente as regras oficiais do OP-RPG e as decisões confirmadas da mesa em documentos nativos do Foundry VTT V14, oferecendo **duas fichas de personagem selecionáveis**:
- **`GrandLineActorSheet`** (padrão — *Diário de Bordo · Grand Line*)
- **`ReferenceActorSheet`** (alternativa — *Ficha Clássica de Referência*)

## Operating Context

- Executado dentro do **Foundry VTT V14** (mínimo `14`, verificado em `14.367`, máximo `14`), com janelas redimensionáveis concorrendo por espaço com o canvas de jogo e o chat lateral.
- Grid padrão de `1.5m`, iniciativa `1d20 + @initiative`, barra de token vinculada a `vitality` (PV) e `power` (PP).
- Quatro compêndios empacotados: `personagem-e-progressao`, `tecnicas-haki-e-frutas`, `equipamentos-e-armas` e `manual-dos-inimigos` (este visível apenas ao Mestre).
- Fluxos críticos: consulta e uso rápido no Resumo, evolução/reversão de nível com rastreio de recibos, árvore de Haki com separação de PA livres vs. exclusivos, gestão de Akuma no Mi (escolha permanente com exceção de Filho da Noite), e operações de combate/embarcação.

## Capabilities and Constraints

- **Idioma:** interface, rótulos, mensagens e documentação exclusivamente em `pt-BR`.
- **Isolamento de fichas:** estilos da ficha Grand Line permanecem estritamente escopados a `.op-grandline`, sem interferir na Ficha 1 (`.op-reference`) nem em janelas nativas do Foundry.
- **Preservação de dados e contratos:** nenhuma mudança visual pode remover itens, escolhas, custos, recibos de progressão, atributos permanentes ou histórico armazenado em atores e itens.
- **Qualidade de imagens:** nunca reduzir a resolução nativa ou a qualidade de imagens enviadas pelo usuário (conversão de formato permitida apenas preservando 100% da resolução e alta qualidade WebP).
- **Caminhos relativos:** assets em CSS/templates devem funcionar mesmo quando o Foundry opera atrás de um `routePrefix`.
- **Compatibilidade:** sem `socket: true`, sem dependências externas em tempo de execução no cliente.

## Brand Commitments

- Nome do sistema: **One Piece RPG (`oprpg-native`)** — versão atual `1.3.1`.
- Identidade visual fixada pelo usuário para a ficha padrão: *Diário de Bordo · Grand Line* (cartaz de procurado `PROCURADO`, nuvens e Jolly Roger no cabeçalho, corda náutica dourada, Brasão Imperial para atributos/salvaguardas e pergaminho quente sobre mapa marinho).
- Regras confirmadas em `oprpg-native/design/estudo-fichas/GUIA.md` prevalecem sobre sugestões genéricas.

## Evidence on Hand

- Manifesto do sistema: `oprpg-native/oprpg-native/system.json`
- Guia permanente de design e decisões da mesa: `oprpg-native/design/estudo-fichas/GUIA.md`
- Ficha padrão Grand Line: `oprpg-native/oprpg-native/scripts/grandline-sheet.mjs`, `oprpg-native/oprpg-native/templates/grandline/*.hbs`, `oprpg-native/oprpg-native/styles/grandline-sheet.css`
- Contexto compartilhado e Ficha 1: `oprpg-native/oprpg-native/scripts/presentation/reference-sheet.mjs`, `oprpg-native/oprpg-native/styles/reference-sheet.css`
- Suítes automatizadas de validação: `oprpg-native/validation/check-*.{cjs,mjs}`
- Grafo arquitetural: `.cartographer/manifest.json`
- **Ausências declaradas:** não há métricas públicas de usuários externos, depoimentos ou site comercial; este produto é um sistema de mesa para Foundry VTT.

## Product Principles

1. **Mostrar o personagem atual.** Melhorias substitutivas atualizam o benefício vigente; histórico e fórmulas detalhadas permanecem sob consulta sem disputar atenção com o valor ativo.
2. **Agrupar pelo benefício reconhecido pelo jogador.** Habilidades com sub-partes aparecem juntas; frases ou modificadores internos não viram cartões isolados.
3. **Distinguir operacional de referência.** Resumo orienta a ação; Características explica benefícios; Efeitos expõe controles ativos; o editor configura regras.
4. **Preservar orientação e estado.** Trocar abas, expandir detalhes ou gastar recursos preserva posição de rolagem, seleções abertas e foco de teclado.
5. **Simplificar sem perder capacidade.** Reutilizar documentos, ações e contratos nativos do Foundry VTT antes de introduzir abstrações novas.

## Accessibility & Inclusion

- Meta técnica: **WCAG AA** em contraste (`≥ 4.5:1` para texto normal, `≥ 3:1` para texto grande), semântica HTML/ARIA correta (`<main>` único, hierarquia `<h1>`–`<h4>`, padrão WAI-ARIA `tablist`/`tab`/`tabpanel`, disclosures baseados em `<button aria-expanded>`), navegação por teclado (setas em tablists, `Escape` em popovers, anéis de foco visíveis sem recorte), `prefers-reduced-motion: reduce` completo e alvos de toque `≥ 44×44px` sob `@media (pointer: coarse)`.
- Tooltips de cálculo usam `data-tooltip` (acessível em foco e hover) em vez de depender exclusivamente de `title`.
