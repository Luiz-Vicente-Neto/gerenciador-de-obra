# DESIGN.md — ObraTrack

## 1. Conceito

**Caderno de obra.** O ObraTrack é usado por quem está construindo a própria casa, não por uma construtora. A interface conversa com essa pessoa: primeiro diz como a obra está, depois mostra os números que provam.

- **Frase antes de número.** Toda tela começa dizendo o que está acontecendo ("Quase metade da casa está de pé. O dinheiro anda um pouco à frente da obra."). Indicadores vêm depois, como evidência.
- **O que pede ação sobe.** Contas da semana, pendências da última visita e a próxima compra aparecem no Início, com o botão para resolver ali mesmo.
- **Pessoas e fotos fazem parte do produto.** Diário, fotos e quem estava na obra não são telas secundárias.
- **Modo claro, alto contraste.** O app é lido no celular, no canteiro, sob sol.

## 2. Cores

| Papel | HEX | Uso |
| :--- | :--- | :--- |
| Papel | `#F7F6F2` | Fundo de tudo. Não há sidebar ou barra em outro tom. |
| Tinta | `#1C1B19` | Títulos, valores, item ativo do menu, etapas concluídas. |
| Texto corrido | `#3F3C37` | Parágrafos e frases de apoio. |
| Texto secundário | `#57534E` | Rótulos, datas, legendas. Menor contraste permitido para texto. |
| Linha | `#DEDAD0` | Divisórias de `1px` entre itens de lista. |
| Borda de campo | `#BDB8AC` | Contorno de inputs e botões não selecionados. |
| Trilho | `#E2DED3` | Parte vazia de barras e fundo de foto ainda não carregada. |
| Laranja de obra | `#EA580C` | Só em preenchimento: barras em andamento e "a pagar". |
| Laranja forte | `#C2410C` | Botão principal e links (texto branco passa em 4,5:1). Hover `#9A3412`. |
| Atraso / estouro | `#B91C1C` | Conta vencida, etapa acima do previsto, erro. |

Regras:

- Texto branco **nunca** sobre `#EA580C` (3,6:1). Botões usam `#C2410C`.
- Uma ação principal em laranja por tela. O resto é contorno em tinta ou link.
- Verde e âmbar semânticos continuam existindo nos selos das telas de lista (`Badge`), mas o Início comunica estado com frase e cor de texto, não com faixa colorida.

## 3. Tipografia

| Família | Papel |
| :--- | :--- |
| **Bricolage Grotesque** (variável) | `h1`, `h2`, valores de destaque e datas de visita. Classe `font-display`. |
| **Instrument Sans** (variável) | Todo o resto: texto, rótulos, botões, tabelas e números. |

- Números usam a fonte do texto com `font-variant-numeric: tabular-nums` (já aplicado no `body`). Não há fonte monoespaçada.
- Rótulos em caixa normal. **Sem maiúsculas com tracking** em rótulo de KPI ou cabeçalho de tabela.
- Texto base de `15px`. Nada abaixo de `12px`; `13px` só para legenda.
- Título de tela: `30px` no celular, até `46px` no desktop, peso 600, `letter-spacing: -0.025em`, `text-wrap: balance`.
- Título de seção: `19px`/`22px`, peso 600.

## 4. Layout e componentes

- **Seções, não cartões.** Blocos são separados por espaço e por uma linha no topo (`2px` em tinta para o bloco em destaque, `1px` para os demais). Evitar caixa branca com borda em volta de cada assunto.
- **Listas com divisória.** Contas, cotações e meses são linhas separadas por `1px`, com o valor alinhado à direita.
- **Régua da obra.** As etapas aparecem em sequência numa única barra; a largura de cada uma é o peso dela no orçamento. Concluída em tinta, em andamento em laranja até o percentual, não iniciada em trilho.
- **Cantos** de `6px` em botões e campos, `3–4px` em barras e fotos. Sem pílulas.
- **Alvos de toque** de no mínimo `44px` no celular.
- **Navegação.** Desktop: menu lateral só com texto (Início, Gastos, Etapas, Compras, Diário, Pessoas, Ajustes). Celular: barra inferior com Início, Gastos, **Lançar** (centro, laranja), Diário e Mais.
- **Formulário de gasto** começa pelo valor, grande. Etapas em andamento viram atalhos, e o aviso de estouro aparece antes de salvar.
- **Ícones** Lucide, `strokeWidth={1.75}`, só onde ajudam a reconhecer uma ação (câmera, lixeira, mais). Não decorar rótulos de menu com ícone.

## 5. Voz

O app fala como alguém de confiança que acompanha a obra com você: direto, concreto, sem jargão de engenharia e sem empolgação de marketing.

| Em vez de | Escreva |
| :--- | :--- |
| Dashboard | Início |
| Novo Lançamento Financeiro | Novo gasto |
| Dar baixa | Já paguei |
| Efetivo | Pessoas na obra |
| Execução financeira: 53,3% | 53% do orçamento já comprometido |
| Estouro de orçamento em 1 etapa | Fundação está R$ 1.700 acima do previsto |
| Nenhum registro encontrado | O diário começa na sua próxima ida à obra. |

- Datas por extenso quando são de leitura ("Terça, 1º de dezembro", "Vence segunda, 7/12").
- Valores redondos sem centavos ("R$ 170.580"); centavos só quando existem.
- Todo estado vazio diz o que fazer em seguida.

## 6. Não fazer

- Gradientes, glassmorphism, sombras decorativas, emoji.
- Fileira de cartões de KPI no topo da tela.
- Rótulos em monoespaçada maiúscula.
- Faixas de alerta coloridas para o que cabe em uma frase.
- Texto genérico que serviria para qualquer produto.

## 7. Onde está no código

- Tokens e fontes: [`src/app/globals.css`](./src/app/globals.css) e [`src/app/layout.tsx`](./src/app/layout.tsx).
- Frases geradas a partir dos dados (título do Início, vencimentos, "de cada R$ 10"): [`src/lib/domain/overview.ts`](./src/lib/domain/overview.ts), com testes.
- Telas já no novo padrão: Início, navegação, formulário de gasto e Diário. Gastos, Etapas, Compras, Pessoas, Ajustes e a tela de entrada herdaram fontes, cores de botão e rótulos, mas ainda usam o layout de tabelas e cartões anterior.
