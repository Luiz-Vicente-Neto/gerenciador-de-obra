-- ============================================================================
-- ObraTrack — Migração Inicial do Banco de Dados (PostgreSQL / Supabase)
-- ============================================================================
-- Inclui:
--   1. Tabelas principais (obras, membros, fases, fornecedores, despesas,
--      parcelas, materiais e diário de obra)
--   2. Índices de performance e triggers de auditoria (updated_at / owner)
--   3. Row Level Security (RLS) multiusuário por obra
--   4. Bucket privado de Storage para notas fiscais e recibos
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABELAS
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  address TEXT,
  total_budget NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_budget >= 0),
  start_date DATE,
  target_end_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.projects IS 'Obras residenciais gerenciadas pelo usuário.';

CREATE TABLE IF NOT EXISTS public.project_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('owner', 'editor', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, user_id)
);

COMMENT ON TABLE public.project_members IS 'Controle de acesso e compartilhamento da obra entre proprietário, família e equipe.';

CREATE TABLE IF NOT EXISTS public.phases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  planned_budget NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (planned_budget >= 0),
  progress_pct INTEGER NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  status TEXT NOT NULL DEFAULT 'nao_iniciada' CHECK (status IN ('nao_iniciada', 'em_andamento', 'concluida')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.phases IS 'Etapas físicas da construção (Fundação, Alvenaria, Elétrica, Acabamento, etc.).';

CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  category TEXT NOT NULL DEFAULT 'material' CHECK (category IN ('material', 'mao_de_obra', 'servico')),
  phone TEXT,
  pix_key TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.suppliers IS 'Fornecedores de materiais, depósitos e prestadores de mão de obra.';

CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  phase_id UUID REFERENCES public.phases(id) ON DELETE SET NULL,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 2),
  category TEXT NOT NULL DEFAULT 'material' CHECK (category IN ('material', 'mao_de_obra', 'taxas_projeto', 'equipamento', 'outros')),
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount > 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL DEFAULT 'pix' CHECK (payment_method IN ('pix', 'cartao', 'boleto', 'dinheiro', 'transferencia')),
  status TEXT NOT NULL DEFAULT 'pago' CHECK (status IN ('pago', 'pendente', 'parcial')),
  receipt_url TEXT,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.expenses IS 'Lançamentos financeiros da obra com vínculo opcional a fase, fornecedor e comprovante.';

CREATE TABLE IF NOT EXISTS public.expense_installments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
  installment_number INTEGER NOT NULL CHECK (installment_number >= 1),
  total_installments INTEGER NOT NULL DEFAULT 1 CHECK (total_installments >= 1),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  due_date DATE NOT NULL,
  paid_at DATE,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pago', 'pendente')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.expense_installments IS 'Parcelamento e fluxo de caixa futuro das despesas.';

CREATE TABLE IF NOT EXISTS public.materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  phase_id UUID REFERENCES public.phases(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  quantity NUMERIC(12, 3) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit TEXT NOT NULL DEFAULT 'un',
  estimated_unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (estimated_unit_price >= 0),
  status TEXT NOT NULL DEFAULT 'a_comprar' CHECK (status IN ('a_comprar', 'cotado', 'comprado', 'entregue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.materials IS 'Lista de compras e controle de materiais planejados por fase (Etapa 3).';

CREATE TABLE IF NOT EXISTS public.daily_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  phase_id UUID REFERENCES public.phases(id) ON DELETE SET NULL,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  weather TEXT,
  summary TEXT NOT NULL,
  photo_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.daily_logs IS 'Diário de obra com observações e registro fotográfico (Etapa 4).';

-- ----------------------------------------------------------------------------
-- 2. ÍNDICES DE PERFORMANCE
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_project_members_user ON public.project_members(user_id);
CREATE INDEX IF NOT EXISTS idx_phases_project_order ON public.phases(project_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_expenses_project_date ON public.expenses(project_id, expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_phase ON public.expenses(phase_id);
CREATE INDEX IF NOT EXISTS idx_installments_expense ON public.expense_installments(expense_id);
CREATE INDEX IF NOT EXISTS idx_installments_due_status ON public.expense_installments(due_date, status);
CREATE INDEX IF NOT EXISTS idx_materials_project ON public.materials(project_id);
CREATE INDEX IF NOT EXISTS idx_daily_logs_project_date ON public.daily_logs(project_id, log_date DESC);

-- ----------------------------------------------------------------------------
-- 3. FUNÇÕES AUXILIARES E TRIGGERS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_phases_updated_at ON public.phases;
CREATE TRIGGER trg_phases_updated_at
  BEFORE UPDATE ON public.phases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_expenses_updated_at ON public.expenses;
CREATE TRIGGER trg_expenses_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_materials_updated_at ON public.materials;
CREATE TRIGGER trg_materials_updated_at
  BEFORE UPDATE ON public.materials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Garante que o criador da obra entre automaticamente como owner em project_members
CREATE OR REPLACE FUNCTION public.handle_new_project_member()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.project_members (project_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner')
  ON CONFLICT (project_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_projects_add_owner ON public.projects;
CREATE TRIGGER trg_projects_add_owner
  AFTER INSERT ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_project_member();

-- Helpers de autorização para evitar recursão nas políticas RLS
CREATE OR REPLACE FUNCTION public.is_project_member(p_project_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.project_members pm
    WHERE pm.project_id = p_project_id
      AND pm.user_id = auth.uid()
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.can_edit_project(p_project_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.project_members pm
    WHERE pm.project_id = p_project_id
      AND pm.user_id = auth.uid()
      AND pm.role IN ('owner', 'editor')
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_logs ENABLE ROW LEVEL SECURITY;

-- Projects
CREATE POLICY "Membros visualizam suas obras"
  ON public.projects FOR SELECT
  USING (public.is_project_member(id) OR owner_id = auth.uid());

CREATE POLICY "Usuários autenticados criam obras"
  ON public.projects FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Editores atualizam obras"
  ON public.projects FOR UPDATE
  USING (public.can_edit_project(id));

CREATE POLICY "Proprietário remove obra"
  ON public.projects FOR DELETE
  USING (auth.uid() = owner_id);

-- Project Members
CREATE POLICY "Membros visualizam equipe da obra"
  ON public.project_members FOR SELECT
  USING (public.is_project_member(project_id));

CREATE POLICY "Proprietário gerencia membros"
  ON public.project_members FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_members.project_id AND p.owner_id = auth.uid()
    )
  );

-- Phases
CREATE POLICY "Membros visualizam fases"
  ON public.phases FOR SELECT
  USING (public.is_project_member(project_id));

CREATE POLICY "Editores gerenciam fases"
  ON public.phases FOR ALL
  USING (public.can_edit_project(project_id))
  WITH CHECK (public.can_edit_project(project_id));

-- Suppliers
CREATE POLICY "Membros visualizam fornecedores"
  ON public.suppliers FOR SELECT
  USING (public.is_project_member(project_id));

CREATE POLICY "Editores gerenciam fornecedores"
  ON public.suppliers FOR ALL
  USING (public.can_edit_project(project_id))
  WITH CHECK (public.can_edit_project(project_id));

-- Expenses
CREATE POLICY "Membros visualizam despesas"
  ON public.expenses FOR SELECT
  USING (public.is_project_member(project_id));

CREATE POLICY "Editores gerenciam despesas"
  ON public.expenses FOR ALL
  USING (public.can_edit_project(project_id))
  WITH CHECK (public.can_edit_project(project_id));

-- Expense Installments
CREATE POLICY "Membros visualizam parcelas"
  ON public.expense_installments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.expenses e
      WHERE e.id = expense_installments.expense_id
        AND public.is_project_member(e.project_id)
    )
  );

CREATE POLICY "Editores gerenciam parcelas"
  ON public.expense_installments FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.expenses e
      WHERE e.id = expense_installments.expense_id
        AND public.can_edit_project(e.project_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.expenses e
      WHERE e.id = expense_installments.expense_id
        AND public.can_edit_project(e.project_id)
    )
  );

-- Materials
CREATE POLICY "Membros visualizam materiais"
  ON public.materials FOR SELECT
  USING (public.is_project_member(project_id));

CREATE POLICY "Editores gerenciam materiais"
  ON public.materials FOR ALL
  USING (public.can_edit_project(project_id))
  WITH CHECK (public.can_edit_project(project_id));

-- Daily Logs
CREATE POLICY "Membros visualizam diário"
  ON public.daily_logs FOR SELECT
  USING (public.is_project_member(project_id));

CREATE POLICY "Editores gerenciam diário"
  ON public.daily_logs FOR ALL
  USING (public.can_edit_project(project_id))
  WITH CHECK (public.can_edit_project(project_id));

-- ----------------------------------------------------------------------------
-- 5. STORAGE PARA COMPROVANTES E NOTAS FISCAIS
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'receipts',
  'receipts',
  false,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Membros leem comprovantes da obra"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'receipts'
    AND public.is_project_member((storage.foldername(name))[1]::uuid)
  );

CREATE POLICY "Editores enviam comprovantes da obra"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'receipts'
    AND public.can_edit_project((storage.foldername(name))[1]::uuid)
  );

CREATE POLICY "Editores removem comprovantes da obra"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'receipts'
    AND public.can_edit_project((storage.foldername(name))[1]::uuid)
  );
