# DESIGN.md — Gerenciador de Obras

## 1. Conceito & Direção Visual
- **Estilo:** Minimalismo Técnico / Arquitetônico (inspirado em plantas baixas, pranchas de engenharia e softwares operacionais como Linear).
- **Personalidade:** Sólido, preciso, direto ao ponto e de leitura instantânea. Sem ornamentos gratuitos.
- **Modo Principal:** Light Mode de alto contraste (ideal para leitura em ambiente externo/canteiro e relatórios), com superfícies neutras quentes que lembram papel técnico/concreto claro.

## 2. Paleta de Cores (Regra 60-30-10)
- **Fundo Principal (60%):** `#F7F6F2` (Off-white concreto/papel técnico — evita o branco estéril `#FFFFFF` e cansa menos a vista).
- **Superfícies & Cards (30%):** `#FFFFFF` com borda sólida `1px solid #E4E2DD` (sem sombras pesadas).
- **Superfície Secundária / Sidebar:** `#EFECE6` (Areia/cimento claro).
- **Texto Principal:** `#18181B` (Grafite profundo).
- **Texto Secundário / Labels:** `#52525B` (Cinza técnico).
- **Cor de Destaque / Primária (10%):** `#D97706` ou `#EA580C` (Âmbar/Terracota de sinalização — remete a engenharia/construção sem ser berrante).
- **Cores Semânticas (Status de Obra):**
  - *Concluído / No prazo:* `#15803D` (Verde floresta sóbrio) com fundo `#DCFCE7`.
  - *Em andamento / Atenção:* `#B45309` (Âmbar escuro) com fundo `#FEF3C7`.
  - *Atrasado / Crítico / Estouro de orçamento:* `#B91C1C` (Vermelho tijolo) com fundo `#FEE2E2`.

## 3. Tipografia & Hierarquia
- **Títulos e Cabeçalhos:** `Plus Jakarta Sans` ou `Space Grotesk` (weight 600/700, tracking `-0.02em`).
- **Corpo e Interface:** `Plus Jakarta Sans` ou `Geist` (weight 400/500).
- **Dados Financeiros, Metragens, Datas e Códigos:** `JetBrains Mono` ou `Geist Mono` com `tabular-nums` (números alinhados em coluna para orçamentos, medições e porcentagens).

## 4. Geometria, Espaçamento & Componentes
- **Bordas:** Cantos levemente marcados (`rounded-md` / `6px` a `8px` no máximo). Evitar cards super arredondados (`rounded-2xl` ou pílulas).
- **Divisões:** Priorizar linhas divisórias finas (`1px`) e grids estruturados (estilo planilha limpa / prancha técnica) em vez de vários cards flutuantes com sombra.
- **Densidade:** Equilibrada — mostrar o essencial de cada etapa/lançamento sem esconder dados críticos atrás de vários cliques, mas mantendo respiro (`16px` a `24px` de padding interno).
- **Componentes-chave do domínio:**
  - Barras de progresso segmentadas (Orçado vs. Realizado).
  - Timeline/Cronograma físico por etapas (Fundação, Alvenaria, Elétrica, Acabamento).
  - Tabelas limpas com filtros rápidos e cabeçalho fixo para insumos, fornecedores e diário de obra.

## 5. Regras Negativas (PROIBIDO — Anti-AI Slop)
- PROIBIDO usar gradientes roxo/azul, efeitos neon ou glassmorphism (`backdrop-blur`).
- PROIBIDO usar a fonte `Inter` padrão.
- PROIBIDO usar ícones decorativos genéricos (estrelinhas ✨, foguetes, lâmpadas) ou ilustrações 3D de stock. Use apenas ícones técnicos lineares e consistentes (ex: `Lucide Icons` com `strokeWidth={1.75}`).
- PROIBIDO criar dashboards com 6 cards coloridos iguais no topo. Use no máximo 3 ou 4 KPIs essenciais com tipografia monoespaçada para valores.
- PROIBIDO textos genéricos de marketing dentro do sistema ("Gerencie suas obras com inteligência"). Use linguagem objetiva de canteiro e gestão ("Etapas em execução", "Saldo disponível", "Último lançamento").
