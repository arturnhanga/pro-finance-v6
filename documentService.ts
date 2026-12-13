import type { ProjectDocument } from './financeTypes';
import { assertSupabaseConfigured, supabase } from './supabaseClient';

const BUCKET_NAME = 'project-documents';

const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function listDocuments(
  userId: string,
  projectId?: string
): Promise<ProjectDocument[]> {
  assertSupabaseConfigured();

  let query = supabase
    .from('documents')
    .select(
      `
      *,
      project:projects(id, nome)
    `
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (projectId) {
    query = query.eq('project_id', projectId);
  }

  const { data, error } = await query;

  if (error && error.code === 'PGRST200') {
    let plainQuery = supabase
      .from('documents')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (projectId) plainQuery = plainQuery.eq('project_id', projectId);

    const [docRes, projRes] = await Promise.all([
      plainQuery,
      supabase.from('projects').select('id, nome').eq('user_id', userId),
    ]);

    if (docRes.error) {
      throw new Error(`Não foi possível carregar os documentos: ${docRes.error.message}`);
    }
    const projMap = new Map((projRes.data ?? []).map((p) => [p.id, p]));
    return (docRes.data ?? []).map((d) => ({
      ...d,
      project: projMap.get(d.project_id) ?? null,
    }));
  }

  if (error) {
    throw new Error(`Não foi possível carregar os documentos: ${error.message}`);
  }
  return data ?? [];
}

export async function uploadProjectDocument(
  userId: string,
  projectId: string,
  file: File
): Promise<ProjectDocument> {
  assertSupabaseConfigured();

  if (!projectId) {
    throw new Error('Selecione o projeto para associar o documento.');
  }
  if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) {
    throw new Error('Formato não suportado. Envie ficheiros PDF ou imagens (JPG, PNG, WEBP, GIF).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('O ficheiro excede o limite máximo de 15 MB.');
  }

  const safeName = sanitizeFilename(file.name);
  const storagePath = `${userId}/${projectId}/${Date.now()}_${safeName}`;

  const { error: uploadErr } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    throw new Error(`Erro no Supabase Storage: ${uploadErr.message}`);
  }

  const insertPayload = {
    user_id: userId,
    project_id: projectId,
    nome: file.name,
    storage_path: storagePath,
    tipo: file.type,
    tamanho: file.size,
  };

  let { data, error: dbErr } = await supabase
    .from('documents')
    .insert(insertPayload)
    .select(
      `
      *,
      project:projects(id, nome)
    `
    )
    .single();

  if (dbErr && dbErr.code === 'PGRST200') {
    const plainRes = await supabase.from('documents').insert(insertPayload).select().single();
    data = plainRes.data;
    dbErr = plainRes.error;
  }

  if (dbErr) {
    await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
    throw new Error(`Erro ao guardar os metadados do documento: ${dbErr.message}`);
  }

  return data;
}

export async function getDocumentSignedUrl(
  storagePath: string,
  downloadFilename?: string
): Promise<string> {
  assertSupabaseConfigured();

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(storagePath, 120, downloadFilename ? { download: downloadFilename } : undefined);

  if (error || !data?.signedUrl) {
    throw new Error(
      `Não foi possível gerar o acesso temporário ao documento${error ? `: ${error.message}` : '.'}`
    );
  }
  return data.signedUrl;
}

export async function deleteProjectDocument(
  userId: string,
  doc: ProjectDocument
): Promise<void> {
  assertSupabaseConfigured();

  const { error: storageErr } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([doc.storage_path]);

  if (storageErr) {
    throw new Error(`Erro ao remover o ficheiro do armazenamento: ${storageErr.message}`);
  }

  const { error: dbErr } = await supabase
    .from('documents')
    .delete()
    .eq('id', doc.id)
    .eq('user_id', userId);

  if (dbErr) {
    throw new Error(`Erro ao remover o registo do documento: ${dbErr.message}`);
  }
}
