import type { Project, ProjectStatus } from './financeTypes';
import { assertSupabaseConfigured, supabase } from './supabaseClient';
import { ensureProfileRow } from './authService';

export interface ProjectInput {
  nome: string;
  descricao: string;
  orcamento: number;
  moeda: string;
  data_inicio: string | null;
  data_fim: string | null;
  estado?: ProjectStatus;
}

function normalizeStatus(raw: string | null | undefined): ProjectStatus {
  const val = (raw || '').toLowerCase();
  if (val === 'concluído' || val === 'concluido' || val === 'completed') return 'Concluído';
  if (val === 'arquivado' || val === 'archived') return 'Arquivado';
  return 'Ativo';
}

function toLegacyLowerStatus(status: ProjectStatus): string {
  if (status === 'Concluído') return 'concluido';
  if (status === 'Arquivado') return 'arquivado';
  return 'ativo';
}

function toEnglishStatus(status: ProjectStatus): string {
  if (status === 'Concluído') return 'completed';
  if (status === 'Arquivado') return 'archived';
  return 'active';
}

function mapProject(p: Record<string, unknown>): Project {
  return {
    id: String(p.id),
    user_id: String(p.user_id),
    nome: String(p.nome ?? ''),
    descricao: String(p.descricao ?? ''),
    orcamento: Number(p.orcamento ?? 0),
    moeda: String(p.moeda || 'AOA'),
    data_inicio: (p.data_inicio as string | null) ?? null,
    data_fim: (p.data_fim as string | null) ?? null,
    estado: normalizeStatus(p.estado as string),
    created_at: String(p.created_at ?? ''),
    updated_at: String(p.updated_at ?? ''),
  };
}

export async function listProjects(userId: string): Promise<Project[]> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Não foi possível carregar os projetos: ${error.message}`);
  }
  return (data ?? []).map((p) => mapProject(p as Record<string, unknown>));
}

export async function getProjectById(userId: string, projectId: string): Promise<Project> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    throw new Error(
      `Projeto não encontrado ou sem permissão de acesso${error ? `: ${error.message}` : '.'}`
    );
  }
  return mapProject(data as Record<string, unknown>);
}

export async function createProject(userId: string, input: ProjectInput): Promise<Project> {
  assertSupabaseConfigured();
  const nome = input.nome.trim();
  if (!nome) {
    throw new Error('O nome do projeto é obrigatório.');
  }
  if (input.orcamento < 0 || !Number.isFinite(input.orcamento)) {
    throw new Error('O orçamento deve ser um valor válido igual ou superior a zero.');
  }

  // Garantir que o perfil existe caso projects.user_id referencie profiles(id)
  const { data: userRes } = await supabase.auth.getUser();
  const metaName =
    (userRes.user?.user_metadata?.nome as string) ||
    userRes.user?.email?.split('@')[0] ||
    'Utilizador';
  await ensureProfileRow(userId, metaName, userRes.user?.email || '');

  const basePayload = {
    user_id: userId,
    nome,
    descricao: input.descricao.trim(),
    orcamento: Number(input.orcamento.toFixed(2)),
    moeda: input.moeda || 'AOA',
    data_inicio: input.data_inicio || null,
    data_fim: input.data_fim || null,
    estado: input.estado || 'Ativo',
  };

  let { data, error } = await supabase.from('projects').insert(basePayload).select().single();

  // Caso a tabela existente tenha CHECK constraint em minúsculas ('ativo') ou inglês ('active')
  if (error && error.code === '23514') {
    const statusTarget = input.estado || 'Ativo';
    const retryLower = await supabase
      .from('projects')
      .insert({ ...basePayload, estado: toLegacyLowerStatus(statusTarget) })
      .select()
      .single();

    if (!retryLower.error) {
      data = retryLower.data;
      error = null;
    } else if (retryLower.error.code === '23514') {
      const retryEn = await supabase
        .from('projects')
        .insert({ ...basePayload, estado: toEnglishStatus(statusTarget) })
        .select()
        .single();
      if (!retryEn.error) {
        data = retryEn.data;
        error = null;
      } else {
        error = retryEn.error;
      }
    } else {
      error = retryLower.error;
    }
  }

  if (error) {
    if (error.code === '42501') {
      throw new Error(
        'Permissão negada (RLS) ao criar projeto. Confirme que as políticas da tabela "projects" estão configuradas no Supabase.'
      );
    }
    throw new Error(`Erro ao criar o projeto: ${error.message}`);
  }

  return mapProject(data as Record<string, unknown>);
}

export async function updateProject(
  userId: string,
  projectId: string,
  input: Partial<ProjectInput>
): Promise<Project> {
  assertSupabaseConfigured();

  const payload: Record<string, unknown> = {};
  if (input.nome !== undefined) {
    if (!input.nome.trim()) throw new Error('O nome do projeto é obrigatório.');
    payload.nome = input.nome.trim();
  }
  if (input.descricao !== undefined) payload.descricao = input.descricao.trim();
  if (input.orcamento !== undefined) {
    if (input.orcamento < 0 || !Number.isFinite(input.orcamento)) {
      throw new Error('O orçamento deve ser um valor válido.');
    }
    payload.orcamento = Number(input.orcamento.toFixed(2));
  }
  if (input.moeda !== undefined) payload.moeda = input.moeda;
  if (input.data_inicio !== undefined) payload.data_inicio = input.data_inicio || null;
  if (input.data_fim !== undefined) payload.data_fim = input.data_fim || null;
  if (input.estado !== undefined) payload.estado = input.estado;

  let { data, error } = await supabase
    .from('projects')
    .update(payload)
    .eq('id', projectId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error && error.code === '23514' && input.estado !== undefined) {
    const retryLower = await supabase
      .from('projects')
      .update({ ...payload, estado: toLegacyLowerStatus(input.estado) })
      .eq('id', projectId)
      .eq('user_id', userId)
      .select()
      .single();

    if (!retryLower.error) {
      data = retryLower.data;
      error = null;
    } else if (retryLower.error.code === '23514') {
      const retryEn = await supabase
        .from('projects')
        .update({ ...payload, estado: toEnglishStatus(input.estado) })
        .eq('id', projectId)
        .eq('user_id', userId)
        .select()
        .single();
      if (!retryEn.error) {
        data = retryEn.data;
        error = null;
      } else {
        error = retryEn.error;
      }
    } else {
      error = retryLower.error;
    }
  }

  if (error) {
    throw new Error(`Erro ao atualizar o projeto: ${error.message}`);
  }
  return mapProject(data as Record<string, unknown>);
}

export async function updateProjectStatus(
  userId: string,
  projectId: string,
  estado: ProjectStatus
): Promise<Project> {
  return updateProject(userId, projectId, { estado });
}

export async function deleteProject(userId: string, projectId: string): Promise<void> {
  assertSupabaseConfigured();
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Não foi possível eliminar o projeto: ${error.message}`);
  }
}
