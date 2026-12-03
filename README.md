<p align="left">
  <img src="./public/brand/obratrack-logo-horizontal.svg" alt="ObraTrack — Gestão Técnica de Obra" height="52" />
</p>

# ObraTrack — Gerenciador de Obra Residencial (PWA)

![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Mobile_First-C2410C?style=flat-square)

Aplicativo **PWA (Progressive Web App)** desenvolvido para gerenciar construções e reformas residenciais de forma prática — pensado para registrar gastos e fotografar notas fiscais direto no canteiro de obras pelo celular e acompanhar orçamento, parcelas e evolução das fases pelo computador.

> **Testável sem cadastro:** o projeto inclui um **Modo Demonstração** completo (com dados realistas de uma casa em construção) que funciona localmente sem exigir configuração prévia do Supabase.

---

## Funcionalidades

- **Dashboard Financeiro da Obra**
  - Indicadores em tempo real: **Orçamento Total**, **Total Pago**, **A Pagar (Comprometido)** e **Saldo Disponível**.
  - Comparativo visual entre **% do orçamento consumido** e **% de avanço físico** da obra.
  - Gráficos interativos (*Previsto vs. Realizado por Fase* e *Distribuição por Categoria*).
  - Projeção de **Fluxo de Caixa Mensal** (pago vs. a vencer mês a mês) e painel de **Próximos Vencimentos**.
- **Lançamento, Edição e Comprovantes**
  - Criação e **edição completa de lançamentos** com recálculo proporcional de parcelas e substituição/remoção de comprovantes.
  - Suporte a pagamento à vista (**Pago**), **Pendente** ou **Parcelado** (ajuste de centavos na última parcela).
  - **Compressão automática de fotos no navegador** antes do upload (câmera do celular, imagem ou PDF) com visualização em modal.
- **Extrato Financeiro & Exportação**
  - Busca por texto e filtros combinados por **Fase**, **Categoria** e **Status**.
  - Baixa rápida de parcelas com 1 clique.
  - Exportação do extrato filtrado para **CSV (compatível com Excel)**.
- **Gestão de Fases da Obra**
  - Criação automática com **template residencial de 10 etapas** (do projeto ao acabamento), totalmente editável.
  - Controle de orçamento previsto por etapa, cálculo automático do valor realizado, alerta de estouro de orçamento e ajuste rápido de progresso (`0%` a `100%`).
- **Materiais e Comparativo de Cotações**
  - Lista de compras organizada por fase e status (*A comprar*, *Cotado*, *Comprado* e *Entregue*).
  - Comparativo de propostas de fornecedores considerando preço unitário + frete, destacando o **menor preço** e calculando a **economia acumulada**.
  - Botão **Lançar gasto** que converte a compra direto em lançamento financeiro pré-preenchido e vincula ao material.
- **Fornecedores e Mão de Obra**
  - Agenda de depósitos, pedreiros, eletricistas e prestadores com atalho direto para **WhatsApp**, cópia em 1 clique da **chave PIX** e total gasto consolidado por parceiro.
- **Diário de Obra e Galeria de Fotos**
  - Linha do tempo com data, clima, número de trabalhadores, anotações da visita e **checklist interativo de pendências**.
  - Upload múltiplo de fotos (armazenadas no bucket privado `obra-photos`) com **Galeria de Evolução** filtrável por fase e visualização em lightbox.
- **Segurança & Compartilhamento Colaborativo**
  - Convite por e-mail com controle de papéis (**Proprietário**, **Editor** e **Visualizador**), aceite automático via função RPC no Supabase e isolamento garantido por **Row Level Security (RLS)**.

---

## Stack Tecnológica

- **Framework:** [Next.js 15 (App Router)](https://nextjs.org/) + [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Estilização:** [Tailwind CSS v4](https://tailwindcss.com/) + [Lucide Icons](https://lucide.dev/)
- **Gráficos:** [Recharts](https://recharts.org/)
- **Validação & Formulários:** [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/)
- **Backend / Banco / Auth / Storage:** [Supabase](https://supabase.com/) (PostgreSQL + RLS + Storage)
- **Testes Unitários:** [Vitest](https://vitest.dev/)

---

## Como Executar Localmente

### Pré-requisitos
- Node.js 20+ e npm

### 1. Clonar e instalar dependências

```bash
git clone https://github.com/SEU-USUARIO/gerenciador-obra.git
cd gerenciador-obra
npm install
```

### 2. Rodar em Modo Demonstração (sem precisar de banco)

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) e clique em **"Explorar Modo Demonstração"**.

### 3. Conectar ao Supabase (uso real em produção)

Siga o passo a passo completo em [`docs/CONFIGURACAO_SUPABASE.md`](./docs/CONFIGURACAO_SUPABASE.md) para executar a migração SQL e preencher seu arquivo `.env.local` a partir do `.env.example`.

---

## Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor de desenvolvimento com Turbopack |
| `npm run build` | Gera o build de produção otimizado |
| `npm run start` | Executa o build de produção localmente |
| `npm run lint` | Executa análise estática com ESLint |
| `npm run typecheck` | Valida tipagem estrita do TypeScript (`tsc --noEmit`) |
| `npm test` | Executa a suíte de testes unitários com Vitest |

---

## Documentação Adicional

- [Brandbook Oficial — Identidade Visual e Verbal (`docs/BRANDBOOK.md`)](./docs/BRANDBOOK.md)
- [Diretrizes Visuais e Sistema de Design (`DESIGN.md`)](./DESIGN.md)
- [Arquitetura e Decisões Técnicas (`docs/ARQUITETURA.md`)](./docs/ARQUITETURA.md)
- [Guia de Configuração do Supabase e Deploy (`docs/CONFIGURACAO_SUPABASE.md`)](./docs/CONFIGURACAO_SUPABASE.md)
- [Migração SQL Inicial (`supabase/migrations/20261202_0001_schema_inicial.sql`)](./supabase/migrations/20261202_0001_schema_inicial.sql)
- [Migração SQL 0002 — Cotações de Materiais (`supabase/migrations/20261202_0002_materiais_cotacoes.sql`)](./supabase/migrations/20261202_0002_materiais_cotacoes.sql)
- [Migração SQL 0003 — Diário de Obra, Fotos e Convites (`supabase/migrations/20261202_0003_diario_e_compartilhamento.sql`)](./supabase/migrations/20261202_0003_diario_e_compartilhamento.sql)

---

## Roadmap

- [x] **Etapa 1:** Setup Next.js + TypeScript + Tailwind + PWA + Migração SQL com RLS
- [x] **Etapa 2 (MVP):** Dashboard Financeiro, Fases da Obra, Lançamento Rápido, Parcelamento, Comprovantes, Filtros e Exportação CSV
- [x] **Etapa 3:** Cadastro de Fornecedores/Profissionais (WhatsApp e chave PIX) e Lista de Materiais com cotações e conversão automática em gasto
- [x] **Etapa 4:** Diário de Obra com galeria fotográfica por fase, checklist de pendências e compartilhamento colaborativo de membros

---

## Qualidade, CI e Licença

- **Integração Contínua:** workflow configurado em [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) executando `typecheck`, `lint`, `test` e `build` automaticamente a cada `push` ou `pull_request`.
- **Licença:** distribuído sob a licença [MIT](./LICENSE).
