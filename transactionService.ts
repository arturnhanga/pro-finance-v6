import type { Transaction, TransactionType } from './financeTypes';
import { assertSupabaseConfigured, supabase } from './supabaseClient';

export interface TransactionInput {
  project_id: string;
  category_id: string | null;
  tipo: TransactionType;
  descricao: string;
  valor: number;
  data: string;
}

export async function listTransactions(
  userId: string,
  options?: { projectId?: string; tipo?: TransactionType }
): Promise<Transaction[]> {
  assertSupabaseConfigured();

  let query = supabase
    .from('transactions')
    .select(
      `
      *,
      project:projects(id, nome, moeda, estado),
      category:categories(id, nome, tipo)
    `
    )
    .eq('user_id', userId)
    .order('data', { ascending: false })
    .order('created_at', { ascending: false });

  if (options?.projectId) {
    query = query.eq('project_id', options.projectId);
  }
  if (options?.tipo) {
    query = query.eq('tipo', options.tipo);
  }

  let { data, error } = await query;

  // Fallback caso alguma FK não esteja configurada para join automático no PostgREST
  if (error && error.code === 'PGRST200') {
    let plainQuery = supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false });

    if (options?.projectId) plainQuery = plainQuery.eq('project_id', options.projectId);
    if (options?.tipo) plainQuery = plainQuery.eq('tipo', options.tipo);

    const [txRes, projRes, catRes] = await Promise.all([
      plainQuery,
      supabase.from('projects').select('id, nome, moeda, estado').eq('user_id', userId),
      supabase.from('categories').select('id, nome, tipo').eq('user_id', userId),
    ]);

    if (txRes.error) {
      throw new Error(`Não foi possível carregar as movimentações: ${txRes.error.message}`);
    }

    const projMap = new Map((projRes.data ?? []).map((p) => [p.id, p]));
    const catMap = new Map((catRes.data ?? []).map((c) => [c.id, c]));

    return (txRes.data ?? []).map((tx) => ({
      ...tx,
      valor: Number(tx.valor ?? 0),
      project: projMap.get(tx.project_id) ?? null,
      category: tx.category_id ? catMap.get(tx.category_id) ?? null : null,
    }));
  }

  if (error) {
    throw new Error(`Não foi possível carregar as movimentações: ${error.message}`);
  }

  return (data ?? []).map((tx) => ({
    ...tx,
    valor: Number(tx.valor ?? 0),
  }));
}

export async function createTransaction(
  userId: string,
  input: TransactionInput
): Promise<Transaction> {
  assertSupabaseConfigured();

  if (!input.project_id) {
    throw new Error('Selecione o projeto associado.');
  }
  if (!input.descricao.trim()) {
    throw new Error('A descrição é obrigatória.');
  }
  if (!Number.isFinite(input.valor) || input.valor <= 0) {
    throw new Error('O valor deve ser superior a zero.');
  }
  if (!input.data) {
    throw new Error('A data é obrigatória.');
  }

  const insertPayload = {
    user_id: userId,
    project_id: input.project_id,
    category_id: input.category_id || null,
    tipo: input.tipo,
    descricao: input.descricao.trim(),
    valor: Number(input.valor.toFixed(2)),
    data: input.data,
  };

  let { data, error } = await supabase
    .from('transactions')
    .insert(insertPayload)
    .select(
      `
      *,
      project:projects(id, nome, moeda, estado),
      category:categories(id, nome, tipo)
    `
    )
    .single();

  if (error && error.code === 'PGRST200') {
    const plainRes = await supabase.from('transactions').insert(insertPayload).select().single();
    data = plainRes.data;
    error = plainRes.error;
  }

  if (error) {
    throw new Error(`Erro ao registar a movimentação: ${error.message}`);
  }

  return {
    ...data,
    valor: Number(data.valor ?? 0),
  };
}

export async function updateTransaction(
  userId: string,
  transactionId: string,
  input: Partial<TransactionInput>
): Promise<Transaction> {
  assertSupabaseConfigured();

  const payload: Record<string, unknown> = {};
  if (input.project_id !== undefined) payload.project_id = input.project_id;
  if (input.category_id !== undefined) payload.category_id = input.category_id || null;
  if (input.tipo !== undefined) payload.tipo = input.tipo;
  if (input.descricao !== undefined) {
    if (!input.descricao.trim()) throw new Error('A descrição é obrigatória.');
    payload.descricao = input.descricao.trim();
  }
  if (input.valor !== undefined) {
    if (!Number.isFinite(input.valor) || input.valor <= 0) {
      throw new Error('O valor deve ser superior a zero.');
    }
    payload.valor = Number(input.valor.toFixed(2));
  }
  if (input.data !== undefined) payload.data = input.data;

  let { data, error } = await supabase
    .from('transactions')
    .update(payload)
    .eq('id', transactionId)
    .eq('user_id', userId)
    .select(
      `
      *,
      project:projects(id, nome, moeda, estado),
      category:categories(id, nome, tipo)
    `
    )
    .single();

  if (error && error.code === 'PGRST200') {
    const plainRes = await supabase
      .from('transactions')
      .update(payload)
      .eq('id', transactionId)
      .eq('user_id', userId)
      .select()
      .single();
    data = plainRes.data;
    error = plainRes.error;
  }

  if (error) {
    throw new Error(`Erro ao atualizar a movimentação: ${error.message}`);
  }

  return {
    ...data,
    valor: Number(data.valor ?? 0),
  };
}

export async function deleteTransaction(userId: string, transactionId: string): Promise<void> {
  assertSupabaseConfigured();
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', transactionId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Erro ao eliminar a movimentação: ${error.message}`);
  }
}
