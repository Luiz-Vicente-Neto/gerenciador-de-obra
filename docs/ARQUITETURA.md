# Arquitetura do ObraTrack

Este documento descreve as decisões técnicas, a modelagem de dados e os princípios arquiteturais adotados no **ObraTrack**.

---

## 1. Visão Geral

O **ObraTrack** foi projetado como um **Progressive Web App (PWA)** *mobile-first* voltado para quem acompanha a construção da própria casa no dia a dia. A prioridade arquitetural é reduzir o atrito no canteiro de obras (registrar um gasto com foto do recibo em segundos) mantendo consistência financeira e relatórios completos no desktop.

```mermaid
flowchart TB
    subgraph Cliente ["Navegador / Celular (PWA)"]
        UI["Next.js App Router + React + Tailwind"]
        SW["Service Worker (Cache estático)"]
        Repo["Camada de Repositório (ObraRepository)"]
        Demo["Adaptador Local / Demonstração (localStorage)"]
        SupaClient["Adaptador Supabase (Browser Client)"]
    end

    subgraph Nuvem ["Supabase Cloud"]
        Auth["Supabase Auth (JWT)"]
        PG["PostgreSQL + Row Level Security"]
        Storage["Supabase Storage (Buckets privados receipts e obra-photos)"]
    end

    UI --> Repo
    UI --> SW
    Repo -->|Sem credenciais ou Modo Demo| Demo
    Repo -->|Credenciais configuradas| SupaClient
    SupaClient --> Auth
    SupaClient --> PG
    SupaClient --> Storage
```

---

## 2. Decisões Arquiteturais (ADRs Resumidas)

### ADR-01 — PWA em Next.js em vez de aplicativo nativo
- **Contexto:** O uso acontece tanto no celular (no canteiro) quanto no computador (planejamento de orçamento e exportação de planilhas), sem necessidade de taxas ou publicação em lojas de apps.
- **Decisão:** Next.js App Router + TypeScript + Web App Manifest + Service Worker.
- **Benefício:** Base única de código, deploy contínuo gratuito na Vercel e instalação direta na tela inicial do Android e iOS.

### ADR-02 — Padrão de Repositório com Adaptador Híbrido (Supabase + Modo Demonstração)
- **Contexto:** Além de uso real em produção com banco relacional na nuvem, o projeto também serve como peça de portfólio no GitHub. Visitantes e recrutadores precisam explorar todas as funcionalidades sem precisar criar credenciais externas.
- **Decisão:** Abstrair o acesso a dados por meio da interface `ObraRepository` (`src/lib/repository/types.ts`), com duas implementações intercambiáveis:
  1. `SupabaseObraRepository` — produção, persistência real no PostgreSQL com RLS e Storage privado.
  2. `LocalObraRepository` — modo demonstração e desenvolvimento offline, pré-populado com dados realistas de uma obra residencial em andamento.
- **Benefício:** Zero acoplamento da interface com o provedor de banco e experiência imediata de demonstração.

### ADR-03 — Segurança Multiusuário com Row Level Security (RLS)
- **Contexto:** Uma obra pode ser compartilhada entre proprietário, cônjuge, arquiteto ou mestre de obras.
- **Decisão:** Todas as tabelas possuem RLS habilitado e utilizam funções auxiliares `SECURITY DEFINER` (`is_project_member` e `can_edit_project`) vinculadas à tabela `project_members` com papéis `owner`, `editor` e `viewer`.
- **Benefício:** Isolamento rigoroso dos dados diretamente no banco de dados, prevenindo vazamento mesmo em chamadas diretas à API do Supabase.

### ADR-04 — Fluxo de Caixa por Parcelas Desacoplado
- **Contexto:** Na construção civil, compras de materiais e serviços de empreitada frequentemente são pagos em parcelas ou medições futuras.
- **Decisão:** Separar `expenses` (fato gerador do gasto) de `expense_installments` (vencimentos e baixas individuais).
- **Benefício:** Permite calcular com precisão o **Total Orçado**, **Total Pago (realizado no caixa)**, **A Pagar (comprometido futuro)** e alertas de **Próximos Vencimentos**.

---

## 3. Modelo Entidade-Relacionamento

```mermaid
erDiagram
    PROJECTS ||--o{ PROJECT_MEMBERS : "possui"
    PROJECTS ||--o{ PROJECT_INVITES : "convida"
    PROJECTS ||--o{ PHASES : "organiza"
    PROJECTS ||--o{ SUPPLIERS : "cadastra"
    PROJECTS ||--o{ EXPENSES : "registra"
    PROJECTS ||--o{ MATERIALS : "planeja"
    PROJECTS ||--o{ DAILY_LOGS : "documenta"
    PHASES ||--o{ EXPENSES : "categoriza"
    SUPPLIERS ||--o{ EXPENSES : "fornece"
    EXPENSES ||--o{ EXPENSE_INSTALLMENTS : "parcela"
    MATERIALS ||--o{ MATERIAL_QUOTES : "compara"
    SUPPLIERS ||--o{ MATERIAL_QUOTES : "cotado_em"
```

---

## 4. Organização de Diretórios

```text
├── docs/                           # Documentação técnica e guias de setup
├── public/                         # Manifesto PWA, Service Worker e ícones
├── supabase/
│   └── migrations/                 # Scripts SQL versionados (tabelas, triggers, RLS, storage)
└── src/
    ├── app/                        # Rotas Next.js (App Router) e layout global
    ├── components/
    │   ├── auth/                   # Tela de login, cadastro e acesso ao modo demo
    │   ├── dashboard/              # Cards KPI, gráficos Recharts e alertas de vencimento
    │   ├── diary/                  # Diário de obra, checklist de pendências e galeria com lightbox
    │   ├── expenses/               # Extrato, filtros, modal de lançamento rápido e recibo
    │   ├── materials/              # Lista de materiais, comparativo de cotações e conversão em gasto
    │   ├── phases/                 # Gestão de etapas da obra, orçamento e progresso
    │   ├── projects/               # Cadastro e seleção de obras
    │   ├── settings/               # Configurações da obra e modo de armazenamento
    │   ├── suppliers/              # Agenda de fornecedores/mão de obra (WhatsApp e PIX)
    │   └── ui/                     # Componentes reutilizáveis (botões, cards, badges, modais)
    ├── lib/
    │   ├── domain/                 # Regras puras (cálculos financeiros, parcelas, CSV, templates)
    │   ├── repository/             # Interface + implementações Supabase e Local (Demo)
    │   └── supabase/               # Cliente browser configurado via @supabase/ssr
    └── types/                      # Contratos TypeScript de domínio
```
