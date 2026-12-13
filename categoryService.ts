import type { Category, TransactionType } from './financeTypes';
import { assertSupabaseConfigured, supabase } from './supabaseClient';
import { ensureProfileRow } from './authService';

export async function listCategories(userId: string): Promise<Category[]> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', userId)
    .order('tipo', { ascending: true })
    .order('nome', { ascending: true });

  if (error) {
    throw new Error(`Não foi possível carregar as categorias: ${error.message}`);
  }
  return data ?? [];
}

export async function createCategory(
  userId: string,
  nome: string,
  tipo: TransactionType
): Promise<Category> {
  assertSupabaseConfigured();
  const cleanName = nome.trim();
  if (!cleanName) {
    throw new Error('O nome da categoria é obrigatório.');
  }

  const { data: userRes } = await supabase.auth.getUser();
  await ensureProfileRow(userId, 'Utilizador', userRes.user?.email || '');

  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: userId,
      nome: cleanName,
      tipo,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Já existe uma categoria com este nome para o tipo selecionado.');
    }
    throw new Error(`Erro ao criar a categoria: ${error.message}`);
  }
  return data;
}

export async function updateCategory(
  userId: string,
  categoryId: string,
  nome: string
): Promise<Category> {
  assertSupabaseConfigured();
  const cleanName = nome.trim();
  if (!cleanName) {
    throw new Error('O nome da categoria é obrigatório.');
  }

  const { data, error } = await supabase
    .from('categories')
    .update({ nome: cleanName })
    .eq('id', categoryId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Já existe outra categoria com este nome.');
    }
    throw new Error(`Erro ao atualizar a categoria: ${error.message}`);
  }
  return data;
}

export async function deleteCategory(userId: string, categoryId: string): Promise<void> {
  assertSupabaseConfigured();

  const { count, error: checkErr } = await supabase
    .from('transactions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('category_id', categoryId);

  if (checkErr) {
    throw new Error(`Não foi possível verificar movimentações associadas: ${checkErr.message}`);
  }

  if ((count ?? 0) > 0) {
    throw new Error(
      `Não é possível eliminar esta categoria porque existem ${count} movimentação(ões) associada(s). Reclassifique ou elimine essas movimentações primeiro.`
    );
  }

  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', categoryId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Erro ao eliminar a categoria: ${error.message}`);
  }
}
