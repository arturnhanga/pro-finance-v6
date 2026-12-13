import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Edit3,
  Eye,
  FolderKanban,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type { AppPage, Project, ProjectStatus, Transaction } from './financeTypes';
import {
  calculateFinancialSummary,
  formatDatePT,
  formatMoney,
  getBudgetAlertStatus,
  SUPPORTED_CURRENCIES,
} from './financeUtils';
import { Modal } from './Modal';
import { ConfirmModal } from './ConfirmModal';
import {
  createProject,
  deleteProject,
  updateProject,
  updateProjectStatus,
} from './projectService';
import { useAuth } from './AuthContext';

interface ProjectsPageProps {
  projects: Project[];
  transactions: Transaction[];
  onReload: () => Promise<void>;
  onNavigate: (page: AppPage, projectId?: string) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function ProjectsPage({
  projects,
  transactions,
  onReload,
  onNavigate,
  onNotify,
}: ProjectsPageProps) {
  const { user, profile } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | ProjectStatus>('Todos');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [saving, setSaving] = useState(false);

  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [orcamento, setOrcamento] = useState('');
  const [moeda, setMoeda] = useState(profile?.moeda_preferida || 'AOA');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [estado, setEstado] = useState<ProjectStatus>('Ativo');

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== 'Todos' && p.estado !== statusFilter) return false;
      if (!q) return true;
      return (
        p.nome.toLowerCase().includes(q) ||
        p.descricao.toLowerCase().includes(q) ||
        p.moeda.toLowerCase().includes(q)
      );
    });
  }, [projects, search, statusFilter]);

  const openCreateModal = () => {
    setEditingProject(null);
    setNome('');
    setDescricao('');
    setOrcamento('');
    setMoeda(profile?.moeda_preferida || 'AOA');
    setDataInicio(new Date().toISOString().slice(0, 10));
    setDataFim('');
    setEstado('Ativo');
    setModalOpen(true);
  };

  const openEditModal = (project: Project) => {
    setEditingProject(project);
    setNome(project.nome);
    setDescricao(project.descricao);
    setOrcamento(String(project.orcamento));
    setMoeda(project.moeda);
    setDataInicio(project.data_inicio || '');
    setDataFim(project.data_fim || '');
    setEstado(project.estado);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const budgetNumber = parseFloat(orcamento.replace(',', '.'));
    if (!nome.trim()) {
      onNotify('error', 'O nome do projeto é obrigatório.');
      return;
    }
    if (Number.isNaN(budgetNumber) || budgetNumber < 0) {
      onNotify('error', 'Introduza um valor de orçamento válido.');
      return;
    }
    if (dataInicio && dataFim && dataFim < dataInicio) {
      onNotify('error', 'A data de conclusão prevista não pode ser anterior à data de início.');
      return;
    }

    setSaving(true);
    try {
      if (editingProject) {
        await updateProject(user.id, editingProject.id, {
          nome,
          descricao,
          orcamento: budgetNumber,
          moeda,
          data_inicio: dataInicio || null,
          data_fim: dataFim || null,
          estado,
        });
        onNotify('success', 'Projeto atualizado com sucesso.');
      } else {
        await createProject(user.id, {
          nome,
          descricao,
          orcamento: budgetNumber,
          moeda,
          data_inicio: dataInicio || null,
          data_fim: dataFim || null,
          estado: 'Ativo',
        });
        onNotify('success', 'Projeto criado com sucesso.');
      }
      setModalOpen(false);
      await onReload();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao guardar projeto.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (project: Project, newStatus: ProjectStatus) => {
    if (!user) return;
    try {
      await updateProjectStatus(user.id, project.id, newStatus);
      await onReload();
      onNotify('success', `Estado do projeto "${project.nome}" alterado para ${newStatus}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao alterar estado.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProject(user.id, deleteTarget.id);
      setDeleteTarget(null);
      await onReload();
      onNotify('success', 'Projeto eliminado com sucesso.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao eliminar projeto.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#3B2116] tracking-tight">Meus Projetos</h1>
          <p className="text-sm text-[#77716C] mt-0.5">
            Crie, acompanhe e controle o orçamento de cada iniciativa.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Criar Projeto</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#77716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por nome, descrição ou moeda..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#E6DFD7] rounded-lg overflow-x-auto">
          {(['Todos', 'Ativo', 'Concluído', 'Arquivado'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[#3B2116] text-white'
                  : 'text-[#77716C] hover:text-[#29231F]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="bg-white border border-[#E6DFD7] rounded-xl p-10 text-center space-y-3">
          <FolderKanban className="w-10 h-10 text-[#A77B5A] mx-auto" />
          <h2 className="text-base font-semibold text-[#3B2116]">
            {projects.length === 0
              ? 'Ainda não criou nenhum projeto'
              : 'Nenhum projeto corresponde à sua pesquisa'}
          </h2>
          <p className="text-sm text-[#77716C]">
            {projects.length === 0
              ? 'Adicione o seu primeiro projeto para definir o orçamento e registar movimentações.'
              : 'Experimente alterar os filtros de estado ou o termo pesquisado.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredProjects.map((project) => {
            const projTxs = transactions.filter((t) => t.project_id === project.id);
            const sum = calculateFinancialSummary(project.orcamento, projTxs);
            const alertStatus = getBudgetAlertStatus(project.orcamento, sum.totalDespesas);

            return (
              <article
                key={project.id}
                className="bg-white border border-[#E6DFD7] rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onNavigate('project-detail', project.id)}
                        className="text-lg font-semibold text-[#3B2116] hover:text-[#70452D] text-left truncate block max-w-full"
                      >
                        {project.nome}
                      </button>
                      <p className="text-xs text-[#77716C] mt-0.5">
                        {project.estado} · {project.moeda} · Criado em{' '}
                        {formatDatePT(project.created_at)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate('project-detail', project.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#3B2116] bg-[#F7F5F2] hover:bg-[#EAE4DC] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Detalhes</span>
                    </button>
                  </div>

                  {project.descricao && (
                    <p className="text-sm text-[#77716C] line-clamp-2 leading-relaxed">
                      {project.descricao}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#EFEAE4] text-xs">
                    <div>
                      <span className="text-[#77716C] block">Orçamento inicial</span>
                      <span className="font-semibold font-mono text-[#29231F] tabular-nums">
                        {formatMoney(sum.orcamentoInicial, project.moeda)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#77716C] block">Orçamento restante</span>
                      <span
                        className={`font-semibold font-mono tabular-nums ${
                          sum.orcamentoRestante >= 0 ? 'text-[#29231F]' : 'text-red-700'
                        }`}
                      >
                        {formatMoney(sum.orcamentoRestante, project.moeda)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#77716C] block">Receitas</span>
                      <span className="font-semibold font-mono text-emerald-700 tabular-nums">
                        {formatMoney(sum.totalReceitas, project.moeda)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#77716C] block">Saldo financeiro</span>
                      <span
                        className={`font-semibold font-mono tabular-nums ${
                          sum.saldoFinanceiro >= 0 ? 'text-[#3B2116]' : 'text-red-700'
                        }`}
                      >
                        {formatMoney(sum.saldoFinanceiro, project.moeda)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#77716C]">Orçamento consumido</span>
                      <span className="font-mono font-medium text-[#29231F] tabular-nums">
                        {sum.percentagemConsumida.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#F7F5F2] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          alertStatus === 'exceeded'
                            ? 'bg-red-700'
                            : alertStatus === 'warning'
                            ? 'bg-amber-600'
                            : 'bg-[#70452D]'
                        }`}
                        style={{ width: `${Math.min(sum.percentagemConsumida, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EFEAE4] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(project)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#29231F] hover:bg-[#F7F5F2] rounded-md transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>

                    {project.estado !== 'Concluído' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(project, 'Concluído')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Concluir</span>
                      </button>
                    )}

                    {project.estado !== 'Arquivado' ? (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(project, 'Arquivado')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#77716C] hover:bg-[#F7F5F2] rounded-md transition-colors"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>Arquivar</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(project, 'Ativo')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#70452D] hover:bg-[#F7F5F2] rounded-md transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reativar</span>
                      </button>
                    )}

                    {project.estado === 'Concluído' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(project, 'Ativo')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#70452D] hover:bg-[#F7F5F2] rounded-md transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reativar</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(project)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProject ? 'Editar Projeto' : 'Novo Projeto'}
        subtitle="Defina os dados e o orçamento inicial do projeto."
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="proj-nome" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Nome do projeto
            </label>
            <input
              id="proj-nome"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Abertura da Loja Central"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              required
            />
          </div>

          <div>
            <label htmlFor="proj-desc" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Descrição
            </label>
            <textarea
              id="proj-desc"
              rows={3}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Objetivos e âmbito do projeto..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="proj-orc" className="block text-xs font-medium text-[#29231F] mb-1.5">
                Orçamento inicial
              </label>
              <input
                id="proj-orc"
                type="number"
                step="0.01"
                min="0"
                value={orcamento}
                onChange={(e) => setOrcamento(e.target.value)}
                placeholder="500000"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white tabular-nums"
                required
              />
            </div>

            <div>
              <label htmlFor="proj-moeda" className="block text-xs font-medium text-[#29231F] mb-1.5">
                Moeda
              </label>
              <select
                id="proj-moeda"
                value={moeda}
                onChange={(e) => setMoeda(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="proj-inicio" className="block text-xs font-medium text-[#29231F] mb-1.5">
                Data de início
              </label>
              <input
                id="proj-inicio"
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="proj-fim" className="block text-xs font-medium text-[#29231F] mb-1.5">
                Data de conclusão prevista
              </label>
              <input
                id="proj-fim"
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              />
            </div>
          </div>

          {editingProject && (
            <div>
              <label htmlFor="proj-estado" className="block text-xs font-medium text-[#29231F] mb-1.5">
                Estado
              </label>
              <select
                id="proj-estado"
                value={estado}
                onChange={(e) => setEstado(e.target.value as ProjectStatus)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              >
                <option value="Ativo">Ativo</option>
                <option value="Concluído">Concluído</option>
                <option value="Arquivado">Arquivado</option>
              </select>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EFEAE4]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#29231F] bg-[#F7F5F2] hover:bg-[#EAE4DC] rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors disabled:opacity-60"
            >
              {saving ? 'A guardar...' : editingProject ? 'Guardar Alterações' : 'Criar Projeto'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Eliminar Projeto"
        description={`Tem a certeza de que pretende eliminar o projeto "${deleteTarget?.nome}"? Todas as movimentações e registos de documentos associados a este projeto serão também removidos.`}
        confirmLabel="Eliminar Projeto"
      />
    </div>
  );
}
