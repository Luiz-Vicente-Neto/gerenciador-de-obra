-- ============================================================================
-- ObraTrack — Migração 0003: Diário de Obra, Galeria de Fotos e Convites
-- ============================================================================
-- Inclui:
--   1. Colunas extras em public.daily_logs (título, equipe em obra e pendências)
--   2. Tabela public.project_invites com RLS e função de aceite automático
--   3. Bucket privado obra-photos no Supabase Storage para fotos da evolução
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. EXTENSÃO DO DIÁRIO DE OBRA
-- ----------------------------------------------------------------------------

ALTER TABLE public.daily_logs
  ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT 'Registro diário',
  ADD COLUMN IF NOT EXISTS workers_count INTEGER NOT NULL DEFAULT 0 CHECK (workers_count >= 0),
  ADD COLUMN IF NOT EXISTS pending_issues JSONB NOT NULL DEFAULT '[]'::jsonb;

-- ----------------------------------------------------------------------------
-- 2. CONVITES COLABORATIVOS POR E-MAIL
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.project_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (position('@' in email) > 1),
  role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('editor', 'viewer')),
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aceito')),
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, email)
);

COMMENT ON TABLE public.project_invites IS 'Convites pendentes por e-mail para compartilhar acesso à obra com família ou equipe técnica.';

CREATE INDEX IF NOT EXISTS idx_project_invites_project ON public.project_invites(project_id);
CREATE INDEX IF NOT EXISTS idx_project_invites_email ON public.project_invites(lower(email));

ALTER TABLE public.project_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros visualizam convites da obra"
  ON public.project_invites FOR SELECT
  USING (
    public.is_project_member(project_id)
    OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

CREATE POLICY "Proprietário gerencia convites da obra"
  ON public.project_invites FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_invites.project_id AND p.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_invites.project_id AND p.owner_id = auth.uid()
    )
  );

-- Permite que um usuário autenticado aceite automaticamente convites destinados ao seu e-mail
CREATE OR REPLACE FUNCTION public.accept_my_project_invites()
RETURNS INTEGER AS $$
DECLARE
  v_email TEXT;
  v_count INTEGER := 0;
BEGIN
  v_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  IF v_email = '' OR auth.uid() IS NULL THEN
    RETURN 0;
  END IF;

  INSERT INTO public.project_members (project_id, user_id, role)
  SELECT pi.project_id, auth.uid(), pi.role
  FROM public.project_invites pi
  WHERE lower(pi.email) = v_email
    AND pi.status = 'pendente'
  ON CONFLICT (project_id, user_id) DO NOTHING;

  UPDATE public.project_invites
  SET status = 'aceito'
  WHERE lower(email) = v_email
    AND status = 'pendente';

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ----------------------------------------------------------------------------
-- 3. STORAGE PRIVADO PARA FOTOS DA EVOLUÇÃO DA OBRA
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'obra-photos',
  'obra-photos',
  false,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Membros visualizam fotos da obra"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'obra-photos'
    AND public.is_project_member((storage.foldername(name))[1]::uuid)
  );

CREATE POLICY "Editores enviam fotos da obra"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'obra-photos'
    AND public.can_edit_project((storage.foldername(name))[1]::uuid)
  );

CREATE POLICY "Editores removem fotos da obra"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'obra-photos'
    AND public.can_edit_project((storage.foldername(name))[1]::uuid)
  );
