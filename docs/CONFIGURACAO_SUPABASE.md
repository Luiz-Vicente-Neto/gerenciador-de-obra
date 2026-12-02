# Guia de Configuração do Supabase

Este guia mostra como conectar o **ObraTrack** ao seu próprio projeto gratuito no [Supabase](https://supabase.com) em poucos minutos.

> **Observação:** Você não precisa concluir este passo para testar o aplicativo localmente — sem as variáveis de ambiente configuradas, o ObraTrack inicia automaticamente com o **Modo Demonstração** habilitado.

---

## Passo 1 — Criar o projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie uma conta gratuita.
2. Clique em **New project**.
3. Escolha um nome (ex.: `obratrack-producao`), defina uma senha forte para o banco e selecione a região mais próxima (ex.: **South America — São Paulo**).
4. Aguarde a inicialização do banco de dados (~2 minutos).

---

## Passo 2 — Executar as migrações SQL

Execute os scripts na ordem abaixo no **SQL Editor** do Supabase (clicando em **New query → Run** para cada um):

1. [`supabase/migrations/20261202_0001_schema_inicial.sql`](../supabase/migrations/20261202_0001_schema_inicial.sql)
2. [`supabase/migrations/20261202_0002_materiais_cotacoes.sql`](../supabase/migrations/20261202_0002_materiais_cotacoes.sql)
3. [`supabase/migrations/20261202_0003_diario_e_compartilhamento.sql`](../supabase/migrations/20261202_0003_diario_e_compartilhamento.sql)

Os scripts criarão automaticamente:
- Todas as tabelas do banco (`projects`, `project_members`, `project_invites`, `phases`, `suppliers`, `expenses`, `expense_installments`, `materials`, `material_quotes`, `daily_logs`);
- Triggers de `updated_at`, vínculo automático do proprietário e função RPC `accept_my_project_invites()` para aceite automático de convites;
- Políticas de **Row Level Security (RLS)** para proteção dos dados;
- Os buckets privados **`receipts`** (notas fiscais/recibos) e **`obra-photos`** (fotos da evolução da obra) no Storage (até 10 MB por arquivo).

---

## Passo 3 — Configurar variáveis de ambiente

1. No painel do Supabase, vá em **Project Settings → API**.
2. Copie a **Project URL** e a **anon / public key**.
3. Na raiz deste repositório, copie `.env.example` para `.env.local`:

```bash
cp .env.example .env.local
```

4. Preencha `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon-publica
```

5. Reinicie o servidor de desenvolvimento (`npm run dev`).

---

## Passo 4 — Autenticação (Opcional)

Por padrão, o Supabase exige confirmação de e-mail ao cadastrar uma conta nova. Para uso pessoal mais ágil durante os testes:
- Vá em **Authentication → Providers → Email**.
- Se desejar entrar imediatamente após o cadastro sem esperar e-mail, desative temporariamente **Confirm email**.

---

## Passo 5 — Deploy na Vercel (para instalar no celular)

1. Suba o repositório para o seu GitHub.
2. Acesse [vercel.com](https://vercel.com), clique em **Add New Project** e importe o repositório.
3. Em **Environment Variables**, adicione `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Clique em **Deploy**.
5. Abra a URL gerada no navegador do celular e toque em **"Adicionar à tela inicial"** (Android/Chrome ou iOS/Safari) para usar como aplicativo instalado (PWA).
