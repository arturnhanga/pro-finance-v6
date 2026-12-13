import type { User } from '@supabase/supabase-js';
import type { Profile } from './financeTypes';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
} from './financeUtils';
import { assertSupabaseConfigured, supabase } from './supabaseClient';

const BUCKET_NAME = 'project-documents';

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email ou palavra-passe incorretos. Verifique os seus dados e tente novamente.';
  }
  if (lower.includes('email not confirmed')) {
    return 'O seu email ainda não foi confirmado. Verifique a sua caixa de entrada ou pasta de spam.';
  }
  if (lower.includes('user already registered')) {
    return 'Já existe uma conta registada com este endereço de email.';
  }
  if (lower.includes('password should be at least')) {
    return 'A palavra-passe deve ter pelo menos 8 caracteres.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Demasiadas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
  }
  if (lower.includes('invalid email')) {
    return 'Introduza um endereço de email válido.';
  }
  return message || 'Ocorreu um erro na autenticação. Tente novamente.';
}

export async function signIn(email: string, password: string) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new Error(translateAuthError(error.message));
  }
  return data;
}

export async function signUp(nome: string, email: string, password: string) {
  assertSupabaseConfigured();
  const cleanName = nome.trim();
  const cleanEmail = email.trim();
  const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        nome: cleanName,
        full_name: cleanName,
        moeda_preferida: 'AOA',
      },
      emailRedirectTo: redirectTo,
    },
  });

  if (error) {
    throw new Error(translateAuthError(error.message));
  }
  return data;
}

export async function sendPasswordReset(email: string) {
  assertSupabaseConfigured();
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/?mode=reset-password` : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });
  if (error) {
    throw new Error(translateAuthError(error.message));
  }
}

export async function updateUserPassword(newPassword: string) {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) {
    throw new Error(translateAuthError(error.message));
  }
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(translateAuthError(error.message));
  }
}

export async function ensureProfileRow(userId: string, nomeFallback = 'Utilizador', emailFallback = ''): Promise<void> {
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (!existing) {
    await supabase.from('profiles').upsert(
      {
        id: userId,
        nome: nomeFallback,
        email: emailFallback,
      },
      { onConflict: 'id' }
    );
  }
}

export async function ensureUserSetup(user: User): Promise<Profile | null> {
  assertSupabaseConfigured();

  const { data: existingProfile, error: profileErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (profileErr && profileErr.code !== 'PGRST116') {
    throw new Error(`Não foi possível carregar o perfil: ${profileErr.message}`);
  }

  let profile: Profile | null = existingProfile;

  if (!profile) {
    const metaName =
      (user.user_metadata?.nome as string) ||
      (user.user_metadata?.full_name as string) ||
      user.email?.split('@')[0] ||
      'Utilizador';

    const { data: inserted, error: insertErr } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          nome: metaName,
          email: user.email || '',
        },
        { onConflict: 'id' }
      )
      .select()
      .single();

    if (insertErr) {
      throw new Error(`Erro ao inicializar o perfil: ${insertErr.message}`);
    }
    profile = inserted;
  }

  const { count, error: countErr } = await supabase
    .from('categories')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id);

  if (!countErr && (count === 0 || count === null)) {
    const rows = [
      ...DEFAULT_EXPENSE_CATEGORIES.map((nome) => ({
        user_id: user.id,
        nome,
        tipo: 'despesa' as const,
      })),
      ...DEFAULT_INCOME_CATEGORIES.map((nome) => ({
        user_id: user.id,
        nome,
        tipo: 'receita' as const,
      })),
    ];
    await supabase.from('categories').insert(rows);
  }

  if (!profile) return null;

  return {
    ...profile,
    moeda_preferida:
      (user.user_metadata?.moeda_preferida as string) || profile.moeda_preferida || 'AOA',
  };
}

export async function updateProfile(
  userId: string,
  updates: Partial<Pick<Profile, 'nome' | 'avatar_url'>>
): Promise<Profile> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    throw new Error(`Não foi possível atualizar o perfil: ${error.message}`);
  }

  if (updates.nome) {
    await supabase.auth.updateUser({
      data: { nome: updates.nome, full_name: updates.nome },
    });
  }

  return data;
}

export async function updatePreferredCurrency(currency: string): Promise<void> {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.updateUser({
    data: { moeda_preferida: currency },
  });
  if (error) {
    throw new Error(`Não foi possível guardar a moeda preferencial: ${error.message}`);
  }
}

export async function uploadProfileAvatar(userId: string, file: File): Promise<string> {
  assertSupabaseConfigured();

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Formato de imagem inválido. Utilize JPG, PNG ou WEBP.');
  }
  if (file.size > 3 * 1024 * 1024) {
    throw new Error('A fotografia deve ter no máximo 3 MB.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
  const storagePath = `${userId}/avatar/avatar_${Date.now()}.${safeExt}`;

  const { error: uploadErr } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, file, { upsert: true, contentType: file.type });

  if (uploadErr) {
    throw new Error(`Erro ao carregar fotografia: ${uploadErr.message}`);
  }

  const storedRef = `storage://${storagePath}`;
  await updateProfile(userId, { avatar_url: storedRef });
  return storedRef;
}

export async function resolveAvatarUrl(avatarUrl: string | null | undefined): Promise<string | null> {
  if (!avatarUrl) return null;
  if (!avatarUrl.startsWith('storage://')) {
    return avatarUrl;
  }
  const path = avatarUrl.replace('storage://', '');
  const { data, error } = await supabase.storage.from(BUCKET_NAME).createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
