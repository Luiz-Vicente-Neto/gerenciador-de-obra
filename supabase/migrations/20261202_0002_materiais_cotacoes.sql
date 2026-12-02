-- ============================================================================
-- ObraTrack — Migração 0002: Cotações de Materiais e Vínculo Financeiro
-- ============================================================================
-- Estende a tabela public.materials e cria public.material_quotes para
-- comparação de preços entre fornecedores (preço unitário + frete) e
-- conversão direta de material comprado em lançamento financeiro.
-- ============================================================================

ALTER TABLE public.materials
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS linked_expense_id UUID REFERENCES public.expenses(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.material_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id UUID NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  supplier_name TEXT NOT NULL CHECK (char_length(trim(supplier_name)) >= 2),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  notes TEXT,
  is_selected BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.material_quotes IS 'Cotações de fornecedores vinculadas a itens da lista de materiais.';

CREATE INDEX IF NOT EXISTS idx_material_quotes_material ON public.material_quotes(material_id);
CREATE INDEX IF NOT EXISTS idx_materials_linked_expense ON public.materials(linked_expense_id);

ALTER TABLE public.material_quotes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros visualizam cotações de materiais"
  ON public.material_quotes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.materials m
      WHERE m.id = material_quotes.material_id
        AND public.is_project_member(m.project_id)
    )
  );

CREATE POLICY "Editores gerenciam cotações de materiais"
  ON public.material_quotes FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.materials m
      WHERE m.id = material_quotes.material_id
        AND public.can_edit_project(m.project_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.materials m
      WHERE m.id = material_quotes.material_id
        AND public.can_edit_project(m.project_id)
    )
  );
