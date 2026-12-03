# Brandbook — ObraTrack

> **Manual Oficial de Identidade Visual e Verbal** · Revisão 2.0  
> O caderno de obra de quem está construindo a própria casa
>
> A revisão 2.0 troca a direção "prancha técnica" por "caderno de obra". Símbolo e cores de base continuam; tipografia, voz e composição mudaram. As regras de interface estão em [`DESIGN.md`](../DESIGN.md).

---

## 1. Essência e Posicionamento da Marca

### Propósito
Transformar o acompanhamento de uma construção residencial — historicamente disperso entre planilhas, recibos soltos e mensagens de WhatsApp — em um **caderno técnico de alta precisão**, legível sob o sol do canteiro e confiável no fechamento orçamentário.

### Posicionamento
O **ObraTrack** é para o dono da obra, não para a construtora. Ele fala como alguém de confiança que acompanha a construção junto: diz primeiro como a obra está e depois mostra os números que provam.

### Pilares de Personalidade
| Pilar | O que significa na prática |
| :--- | :--- |
| **Clareza** | Cada tela começa com uma frase que resume a situação. Número sem contexto não entra. |
| **Precisão** | Centavos exatos, algarismos alinhados em coluna e nenhum status ambíguo. |
| **Prontidão de Campo** | Alto contraste, leitura no celular sob sol e registro em poucos toques. |
| **Proximidade** | Linguagem do dia a dia, pessoas e fotos em primeiro plano, sem jargão e sem marketing. |

--- | :--- |
| **Precisão** | Números alinhados em coluna (`tabular-nums`), centavos exatos e zero ambiguidade de status. |
| **Estrutura** | Grades organizadas, divisórias finas de `1px` e hierarquia clara entre etapa, gasto e entrega. |
| **Prontidão de Campo** | Alto contraste em Light Mode, leitura instantânea no celular e registro em poucos toques. |
| **Sobriedade** | Sem ornamentos gratuitos, sem promessas de marketing vazias e sem poluição cromática. |

---

## 2. Sistema de Marca e Logotipo

### Conceito do Símbolo
O símbolo do **ObraTrack** é construído sobre um **grid modular `64×64`** (múltiplos de 4 unidades) e une dois elementos diretos do domínio da construção civil:

1. **Estrutura Arquitetônica (Empena + Pilares em `#F7F6F2`):** traços retos com terminações quadradas (`linecap="square"`, `linejoin="miter"`) que remetem imediatamente a uma planta técnica / elevação residencial.
2. **Escala Segmentada de Avanço (3 blocos em `#EA580C` e `#52525B`):** posicionada na fundação do símbolo, traduz o *"Track"* — medição contínua de orçamento e progresso físico por etapa.

### Versões Oficiais (Assets Vetoriais em `public/brand/`)

| Versão | Arquivo | Aplicação Recomendada |
| :--- | :--- | :--- |
| **Principal (Horizontal Clara)** | [`public/brand/obratrack-logo-horizontal.svg`](../public/brand/obratrack-logo-horizontal.svg) | Documentos, apresentações, cabeçalhos claros (`#F7F6F2` ou `#FFFFFF`) e README. |
| **Invertida (Horizontal Escura)** | [`public/brand/obratrack-logo-horizontal-dark.svg`](../public/brand/obratrack-logo-horizontal-dark.svg) | Fundos escuros (`#18181B`), slides escuros e banners de portfólio. |
| **Símbolo Isolado (Mark)** | [`public/brand/obratrack-mark.svg`](../public/brand/obratrack-mark.svg) | Sidebar recolhida, avatar de redes/GitHub, cabeçalho mobile e favicon. |
| **Monocromática (1 Cor)** | [`public/brand/obratrack-logo-monochrome.svg`](../public/brand/obratrack-logo-monochrome.svg) | Impressão P&B, carimbos, relatórios em PDF e marca d'água. |
| **Ícones PWA (512×512)** | [`public/icons/icon.svg`](../public/icons/icon.svg) / [`icon-maskable.svg`](../public/icons/icon-maskable.svg) | Tela inicial de Android e iOS (PWA instalável) e ícone de aba do navegador. |

### Área de Proteção e Tamanhos Mínimos
- **Área de respiro (`clear space`):** manter no mínimo **`0,25×` da altura do símbolo** livre de qualquer texto, borda ou ícone ao redor da marca.
- **Tamanho mínimo digital:**
  - Símbolo isolado: **`24px × 24px`** (favicon suportado até `16px × 16px`).
  - Lockup horizontal completo: **`140px`** de largura mínima (abaixo disso, usar apenas o símbolo isolado).
- **Tamanho mínimo impresso:** `12 mm` para o símbolo e `35 mm` para a assinatura horizontal.

### Usos Proibidos
- **Não** aplicar gradientes, sombras projetadas (`drop-shadow`) ou efeito neon sobre o símbolo.
- **Não** alterar o raio de canto do contêiner para círculo completo (`border-radius: 50%`).
- **Não** distorcer proporções, inclinar o logotipo ou trocar a cor `#EA580C` por roxo, azul ou verde.
- **Não** posicionar a versão clara sobre fotografias sem contraste adequado ou sobre fundos saturados.

---

## 3. Paleta Cromática Oficial (Regra 60-30-10)

A paleta foi calibrada para **Light Mode de alto contraste**, reduzindo a fadiga visual em ambientes externos (canteiro de obras) e relatórios longos.

### Cores Estruturais
| Nome | Papel | HEX | RGB | Uso Principal |
| :--- | :--- | :--- | :--- | :--- |
| **Papel Técnico** | Base (60%) | `#F7F6F2` | `247, 246, 242` | Fundo principal da aplicação e superfícies de canvas. |
| **Branco Prancha** | Superfície (30%) | `#FFFFFF` | `255, 255, 255` | Blocos principais, tabelas, formulários e modais. |
| **Cimento Claro** | Secundária | `#EFECE6` | `239, 236, 230` | Sidebar desktop, barra mobile e segmentos inativos. |
| **Linha de Cota** | Divisória | `#E4E2DD` | `228, 226, 221` | Bordas `1px solid`, linhas de tabela e separadores internos. |
| **Grafite Profundo** | Texto Primário | `#18181B` | `24, 24, 27` | Títulos, valores principais, botões secundários escuros e contêiner do símbolo. |
| **Cinza Técnico** | Texto Secundário | `#52525B` | `82, 82, 91` | Rótulos, cabeçalhos de tabela, metadados e descrições auxiliares. |
| **Laranja de Obra** | Destaque (preenchimento) | `#EA580C` | `234, 88, 12` | Barras em andamento e valores "a pagar". Nunca sob texto branco. |
| **Laranja Forte** | Ação primária e links | `#C2410C` | `194, 65, 12` | Botão principal único por tela e links de texto (branco sobre ele passa em AA). |

### Cores Semânticas (Exclusivas para Status e Alertas)
| Estado | Texto / Traço | Fundo Suave | Aplicação |
| :--- | :--- | :--- | :--- |
| **Concluído / Pago / Economia** | `#15803D` | `#DCFCE7` | Etapas concluídas, parcelas quitadas, menor cotação e avanço físico. |
| **Atenção / Em Andamento / A Pagar** | `#B45309` | `#FEF3C7` | Etapas em execução, vencimentos próximos (≤ 7 dias) e pendências abertas. |
| **Crítico / Estouro / Atraso** | `#B91C1C` | `#FEE2E2` | Estouro de orçamento por etapa, parcelas vencidas e ações destrutivas. |

> **Contraste WCAG:** `#18181B` sobre `#F7F6F2` atinge **16,1:1 (AAA)**; `#52525B` sobre `#FFFFFF` atinge **7,4:1 (AAA)**; `#FFFFFF` sobre `#EA580C` atinge **3,6:1** (uso restrito a texto bold/semi-bold de botões e ícones).

---

## 4. Tipografia e Hierarquia

| Família | Pesos | Papel | Regras de Uso |
| :--- | :--- | :--- | :--- |
| **`Bricolage Grotesque`** | `500`, `600` | Títulos de tela e de seção, valores de destaque | `letter-spacing: -0.02em`; `text-wrap: balance` em títulos longos. |
| **`Instrument Sans`** | `400`, `500`, `600` | Texto, rótulos, botões, tabelas e números | Números sempre com `font-variant-numeric: tabular-nums`. |

Não há fonte monoespaçada nem rótulos em maiúsculas com tracking.

### Escala Tipográfica
- **Título de tela:** `30px` (celular) a `46px` (desktop) · `600` · `-0.025em`
- **Título de seção:** `19px`–`22px` · `600`
- **Valor de destaque:** `24px` (`Bricolage Grotesque`) · `600`
- **Corpo:** `15px` · `400/500`
- **Rótulo e legenda:** `13px`–`14px` · `400`, caixa normal

--- | :--- | :--- | :--- |
| **`Plus Jakarta Sans`** | `400`, `500`, `600`, `700` | Títulos, navegação, rótulos e corpo | Títulos sempre com `letter-spacing: -0.02em`. Nunca substituir por `Inter`. |
| **`JetBrains Mono`** | `400`, `500`, `600`, `700` | Valores (`R$`), datas, metragens (`m²`, `m³`), percentuais e códigos (`01`, `1/3`) | Sempre com `font-variant-numeric: tabular-nums` e alinhamento à direita em colunas. |

### Escala Tipográfica
- **H1 (Título de Tela):** `24px` (`1.5rem`) · Bold `700` · `-0.02em`
- **H2 (Seção / Bloco):** `14px`–`16px` · SemiBold `600` · `-0.02em`
- **Valor KPI Principal:** `24px` (`JetBrains Mono`) · Bold `700` · `tabular-nums`
- **Rótulo de KPI / Cabeçalho de Tabela:** `10px` (`JetBrains Mono`) · SemiBold `600` · `UPPERCASE` · `+0.05em`
- **Corpo / Célula de Tabela:** `12px`–`14px` · Regular/Medium `400/500`

---

## 5. Linguagem Gráfica e Iconografia

- **Geometria:** cantos técnicos moderados (`6px` / `rounded-md` em controles e `8px` / `rounded-lg` em contêineres principais). Proibido uso de `rounded-2xl`, pílulas excessivas ou `backdrop-blur`.
- **Hierarquia sem sombras e sem cartões:** seções separadas por espaço e por uma linha no topo; itens de lista separados por `1px`.
- **Iconografia:** exclusivamente **Lucide Icons** em estilo linear com **`strokeWidth={1.75}`**. Ícones decorativos (estrelas, foguetes, lâmpadas) são proibidos.
- **Visualização de dados:** a régua da obra (etapas em sequência, largura proporcional ao orçamento) e barras empilhadas simples. Sem gráficos 3D ou decorativos.

---

## 6. Tom de Voz e Microcopy

O ObraTrack fala como **alguém de confiança que acompanha a obra com você**: direto, concreto e sem adjetivos promocionais.

| Evite | Use |
| :--- | :--- |
| *"Gerencie sua obra com inteligência!"* | *"Quase metade da casa está de pé."* |
| *"Estouro de orçamento em 1 etapa"* | *"Fundação está R$ 1.700 acima do previsto."* |
| *"Dar baixa"* | *"Já paguei"* |
| *"Efetivo: 5"* | *"5 pessoas na obra"* |
| *"Nenhum registro encontrado."* | *"O diário começa na sua próxima ida à obra."* |

--- | :--- |
| *"Gerencie sua obra com inteligência!"* | *"Orçamento, etapas físicas, insumos e diário da construção."* |
| *"Parabéns! Tudo incrível por aqui!"* | *"Nenhuma parcela em aberto no momento."* |
| *"Oops! Algo passou do limite."* | *"Estouro de orçamento em 1 etapa: Fundação (+R$ 1.700,00)."* |
| *"Explore seus insights financeiros"* | *"Fluxo de Caixa Mensal — Pago vs. A Vencer"* |

---

## 7. Prancha Visual e Aplicações

![Prancha Oficial de Identidade Visual — ObraTrack](./brand/brandbook-showcase.jpg)

A prancha visual de apresentação da marca está salva em [`docs/brand/brandbook-showcase.jpg`](./brand/brandbook-showcase.jpg) e os ativos vetoriais prontos para produção ficam centralizados em [`public/brand/`](../public/brand/) e no componente React [`src/components/brand/ObraTrackLogo.tsx`](../src/components/brand/ObraTrackLogo.tsx).
