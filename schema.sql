-- ============================================================================
-- PRO FINANCE — SUPABASE POSTGRESQL SCHEMA, RLS POLICIES, TRIGGERS & STORAGE
-- Projeto Supabase: gqzaguqknquypauocsog
-- Execute este script no SQL Editor do Supabase (é idempotente e seguro).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  orcamento NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (orcamento >= 0),
  moeda TEXT NOT NULL DEFAULT 'AOA',
  data_inicio DATE,
  data_fim DATE,
  estado TEXT NOT NULL DEFAULT 'Ativo' CHECK (estado IN ('Ativo', 'Concluído', 'Arquivado')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_user_id ON public.projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_estado ON public.projects(estado);

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('receita', 'despesa')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, nome, tipo)
);

CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories(user_id);

CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE RESTRICT,
  tipo TEXT NOT NULL CHECK (tipo IN ('receita', 'despesa')),
  descricao TEXT NOT NULL,
  valor NUMERIC(15, 2) NOT NULL CHECK (valor > 0),
  data DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_project_id ON public.transactions(project_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category_id ON public.transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_data ON public.transactions(data);

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  tipo TEXT NOT NULL,
  tamanho BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_user_id ON public.documents(user_id);
CREATE INDEX IF NOT EXISTS idx_documents_project_id ON public.documents(project_id);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Utilizadores veem o próprio perfil" ON public.profiles;
CREATE POLICY "Utilizadores veem o próprio perfil"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Utilizadores criam o próprio perfil" ON public.profiles;
CREATE POLICY "Utilizadores criam o próprio perfil"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Utilizadores atualizam o próprio perfil" ON public.profiles;
CREATE POLICY "Utilizadores atualizam o próprio perfil"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Utilizadores veem os próprios projetos" ON public.projects;
CREATE POLICY "Utilizadores veem os próprios projetos"
  ON public.projects FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores criam os próprios projetos" ON public.projects;
CREATE POLICY "Utilizadores criam os próprios projetos"
  ON public.projects FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores atualizam os próprios projetos" ON public.projects;
CREATE POLICY "Utilizadores atualizam os próprios projetos"
  ON public.projects FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores eliminam os próprios projetos" ON public.projects;
CREATE POLICY "Utilizadores eliminam os próprios projetos"
  ON public.projects FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores veem as próprias categorias" ON public.categories;
CREATE POLICY "Utilizadores veem as próprias categorias"
  ON public.categories FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores criam as próprias categorias" ON public.categories;
CREATE POLICY "Utilizadores criam as próprias categorias"
  ON public.categories FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores atualizam as próprias categorias" ON public.categories;
CREATE POLICY "Utilizadores atualizam as próprias categorias"
  ON public.categories FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores eliminam as próprias categorias" ON public.categories;
CREATE POLICY "Utilizadores eliminam as próprias categorias"
  ON public.categories FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores veem as próprias movimentações" ON public.transactions;
CREATE POLICY "Utilizadores veem as próprias movimentações"
  ON public.transactions FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores criam as próprias movimentações" ON public.transactions;
CREATE POLICY "Utilizadores criam as próprias movimentações"
  ON public.transactions FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id AND p.user_id = auth.uid()
    )
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Utilizadores atualizam as próprias movimentações" ON public.transactions;
CREATE POLICY "Utilizadores atualizam as próprias movimentações"
  ON public.transactions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id AND p.user_id = auth.uid()
    )
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Utilizadores eliminam as próprias movimentações" ON public.transactions;
CREATE POLICY "Utilizadores eliminam as próprias movimentações"
  ON public.transactions FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores veem os próprios documentos" ON public.documents;
CREATE POLICY "Utilizadores veem os próprios documentos"
  ON public.documents FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores carregam os próprios documentos" ON public.documents;
CREATE POLICY "Utilizadores carregam os próprios documentos"
  ON public.documents FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Utilizadores eliminam os próprios documentos" ON public.documents;
CREATE POLICY "Utilizadores eliminam os próprios documentos"
  ON public.documents FOR DELETE
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.categories (user_id, nome, tipo) VALUES
    (NEW.id, 'Alimentação', 'despesa'),
    (NEW.id, 'Transporte', 'despesa'),
    (NEW.id, 'Equipamentos', 'despesa'),
    (NEW.id, 'Material', 'despesa'),
    (NEW.id, 'Salários', 'despesa'),
    (NEW.id, 'Serviços', 'despesa'),
    (NEW.id, 'Comunicação', 'despesa'),
    (NEW.id, 'Outros', 'despesa'),
    (NEW.id, 'Investimento', 'receita'),
    (NEW.id, 'Financiamento', 'receita'),
    (NEW.id, 'Vendas', 'receita'),
    (NEW.id, 'Contribuições', 'receita'),
    (NEW.id, 'Outros', 'receita')
  ON CONFLICT (user_id, nome, tipo) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO storage.buckets (id, name, public)
VALUES ('project-documents', 'project-documents', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "Utilizadores acedem aos próprios ficheiros" ON storage.objects;
CREATE POLICY "Utilizadores acedem aos próprios ficheiros"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'project-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Utilizadores carregam para a própria pasta" ON storage.objects;
CREATE POLICY "Utilizadores carregam para a própria pasta"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'project-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Utilizadores atualizam os próprios ficheiros" ON storage.objects;
CREATE POLICY "Utilizadores atualizam os próprios ficheiros"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'project-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Utilizadores eliminam os próprios ficheiros" ON storage.objects;
CREATE POLICY "Utilizadores eliminam os próprios ficheiros"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'project-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
