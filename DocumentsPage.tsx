import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FileImage,
  FileText,
  Loader2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Project, ProjectDocument } from './financeTypes';
import { formatBytes, formatDatePT } from './financeUtils';
import { Modal } from './Modal';
import { ConfirmModal } from './ConfirmModal';
import {
  deleteProjectDocument,
  getDocumentSignedUrl,
  uploadProjectDocument,
} from './documentService';
import { useAuth } from './AuthContext';

interface DocumentsPageProps {
  projects: Project[];
  documents: ProjectDocument[];
  onReload: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function DocumentsPage({
  projects,
  documents,
  onReload,
  onNotify,
}: DocumentsPageProps) {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [previewDoc, setPreviewDoc] = useState<{
    doc: ProjectDocument;
    signedUrl: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ProjectDocument | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (projectFilter !== 'all' && d.project_id !== projectFilter) return false;
      if (!q) return true;
      return (
        d.nome.toLowerCase().includes(q) ||
        (d.project?.nome || '').toLowerCase().includes(q)
      );
    });
  }, [documents, search, projectFilter]);

  const openUploadModal = () => {
    if (projects.length === 0) {
      onNotify('error', 'Crie primeiro um projeto antes de carregar documentos.');
      return;
    }
    setSelectedProjectId(projects[0]?.id || '');
    setSelectedFile(null);
    setUploadModalOpen(true);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!selectedProjectId) {
      onNotify('error', 'Selecione o projeto.');
      return;
    }
    if (!selectedFile) {
      onNotify('error', 'Selecione um ficheiro PDF ou imagem.');
      return;
    }

    setUploading(true);
    try {
      await uploadProjectDocument(user.id, selectedProjectId, selectedFile);
      setUploadModalOpen(false);
      await onReload();
      onNotify('success', 'Documento carregado de forma segura.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao carregar documento.');
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = async (doc: ProjectDocument) => {
    try {
      const signedUrl = await getDocumentSignedUrl(doc.storage_path);
      setPreviewDoc({ doc, signedUrl });
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao consultar documento.');
    }
  };

  const handleDownload = async (doc: ProjectDocument) => {
    try {
      const signedUrl = await getDocumentSignedUrl(doc.storage_path, doc.nome);
      const a = document.createElement('a');
      a.href = signedUrl;
      a.download = doc.nome;
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao descarregar documento.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProjectDocument(user.id, deleteTarget);
      setDeleteTarget(null);
      await onReload();
      onNotify('success', 'Documento eliminado com sucesso.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao eliminar documento.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#3B2116] tracking-tight">Documentos</h1>
          <p className="text-sm text-[#77716C] mt-0.5">
            Arquivo privado de faturas, recibos e comprovativos no bucket{' '}
            <code className="font-mono text-xs bg-[#EAE4DC] px-1.5 py-0.5 rounded">
              project-documents
            </code>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={openUploadModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors whitespace-nowrap"
        >
          <Upload className="w-4 h-4" />
          <span>Carregar Documento</span>
        </button>
      </div>

      <div className="bg-white border border-[#E6DFD7] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#77716C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar nome do documento ou projeto..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
          />
        </div>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          aria-label="Filtrar por projeto"
          className="px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
        >
          <option value="all">Todos os projetos</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#E6DFD7] rounded-xl overflow-hidden">
        {filteredDocs.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileText className="w-9 h-9 text-[#A77B5A] mx-auto" />
            <p className="text-base font-semibold text-[#3B2116]">Nenhum documento guardado</p>
            <p className="text-sm text-[#77716C]">
              Carregue ficheiros PDF ou imagens associados aos seus projetos com acesso privado.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F7F5F2] text-xs text-[#77716C] border-b border-[#EFEAE4]">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Ficheiro</th>
                  <th className="text-left font-medium px-4 py-3">Projeto</th>
                  <th className="text-left font-medium px-4 py-3">Tamanho</th>
                  <th className="text-left font-medium px-4 py-3">Carregado em</th>
                  <th className="text-right font-medium px-4 py-3">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE4]">
                {filteredDocs.map((doc) => {
                  const isImage = doc.tipo.startsWith('image/');
                  return (
                    <tr key={doc.id} className="hover:bg-[#FAF8F5]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {isImage ? (
                            <FileImage className="w-4 h-4 text-[#70452D] shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-[#70452D] shrink-0" />
                          )}
                          <span className="font-medium text-[#29231F] truncate max-w-xs">
                            {doc.nome}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#77716C] whitespace-nowrap">
                        {doc.project?.nome || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#77716C] whitespace-nowrap tabular-nums">
                        {formatBytes(doc.tamanho)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#77716C] whitespace-nowrap tabular-nums">
                        {formatDatePT(doc.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handlePreview(doc)}
                            className="p-1.5 text-[#70452D] hover:bg-[#F7F5F2] rounded-md"
                            aria-label={`Consultar ${doc.nome}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload(doc)}
                            className="p-1.5 text-[#3B2116] hover:bg-[#F7F5F2] rounded-md"
                            aria-label={`Descarregar ${doc.nome}`}
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(doc)}
                            className="p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                            aria-label={`Eliminar ${doc.nome}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Carregar Documento"
        subtitle="Aceita ficheiros PDF e imagens (JPG, PNG, WEBP, GIF) até 15 MB."
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label htmlFor="doc-proj" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Projeto associado
            </label>
            <select
              id="doc-proj"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              required
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="doc-file" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Ficheiro
            </label>
            <input
              id="doc-file"
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-[#77716C] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-[#F7F5F2] file:text-[#3B2116] hover:file:bg-[#EAE4DC]"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EFEAE4]">
            <button
              type="button"
              onClick={() => setUploadModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#29231F] bg-[#F7F5F2] hover:bg-[#EAE4DC] rounded-lg"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg disabled:opacity-60"
            >
              {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{uploading ? 'A carregar...' : 'Guardar Documento'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.doc.nome || 'Documento'}
        maxWidth="xl"
      >
        {previewDoc && (
          <div className="space-y-4">
            {previewDoc.doc.tipo.startsWith('image/') ? (
              <img
                src={previewDoc.signedUrl}
                alt={previewDoc.doc.nome}
                referrerPolicy="no-referrer"
                className="w-full max-h-[65vh] object-contain rounded-lg border border-[#EFEAE4] bg-[#F7F5F2]"
              />
            ) : (
              <iframe
                src={previewDoc.signedUrl}
                title={previewDoc.doc.nome}
                className="w-full h-[65vh] rounded-lg border border-[#EFEAE4]"
              />
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleDownload(previewDoc.doc)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg"
              >
                <Download className="w-4 h-4" />
                <span>Descarregar Ficheiro</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Eliminar Documento"
        description={`Tem a certeza de que pretende eliminar permanentemente o ficheiro "${deleteTarget?.nome}"?`}
        confirmLabel="Eliminar Documento"
      />
    </div>
  );
}
