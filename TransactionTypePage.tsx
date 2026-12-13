import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Category, Project, Transaction, TransactionType } from './financeTypes';
import {
  calculateFinancialSummary,
  formatDatePT,
  formatMoney,
  fromCents,
  getBudgetAlertStatus,
  toCents,
} from './financeUtils';
import { Modal } from './Modal';
import { ConfirmModal } from './ConfirmModal';
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from './transactionService';
import { useAuth } from './AuthContext';

interface TransactionTypePageProps {
  mode: TransactionType;
  projects: Project[];
  categories: Category[];
  transactions: Transaction[];
  onReload: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const PAGE_SIZE = 12;

export function TransactionTypePage({
  mode,
  projects,
  categories,
  transactions,
  onReload,
  onNotify,
}: TransactionTypePageProps) {
  const { user, profile } = useAuth();
  const isIncome = mode === 'receita';
  const title = isIncome ? 'Receitas' : 'Despesas';

  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [saving, setSaving] = useState(false);

  const [formProjectId, setFormProjectId] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formDate, setFormDate] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);

  const modeCategories = useMemo(
    () => categories.filter((c) => c.tipo === mode),
    [categories, mode]
  );

  const modeTransactions = useMemo(
    () => transactions.filter((t) => t.tipo === mode),
    [transactions, mode]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modeTransactions.filter((t) => {
      if (projectFilter !== 'all' && t.project_id !== projectFilter) return false;
      if (categoryFilter !== 'all' && t.category_id !== categoryFilter) return false;
      if (dateFrom && t.data < dateFrom) return false;
      if (dateTo && t.data > dateTo) return false;
      if (!q) return true;
      return (
        t.descricao.toLowerCase().includes(q) ||
        (t.project?.nome || '').toLowerCase().includes(q) ||
        (t.category?.nome || '').toLowerCase().includes(q)
      );
    });
  }, [modeTransactions, search, projectFilter, categoryFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const expenseBudgetAlerts = useMemo(() => {
    if (isIncome) return [];
    return projects
      .filter((p) => p.estado !== 'Arquivado' && p.orcamento > 0)
      .map((p) => {
        const pTxs = transactions.filter((t) => t.project_id === p.id);
        const sum = calculateFinancialSummary(p.orcamento, pTxs);
        const status = getBudgetAlertStatus(p.orcamento, sum.totalDespesas);
        return { project: p, summary: sum, status };
      })
      .filter((item) => item.status === 'warning' || item.status === 'exceeded');
  }, [isIncome, projects, transactions]);

  const totalsByCurrency = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of filtered) {
      const curr = tx.project?.moeda || profile?.moeda_preferida || 'AOA';
      map.set(curr, (map.get(curr) ?? 0) + toCents(tx.valor));
    }
    return Array.from(map.entries()).map(([currency, cents]) => ({
      currency,
      total: fromCents(cents),
    }));
  }, [filtered, profile?.moeda_preferida]);

  const openCreateModal = () => {
    if (projects.length === 0) {
      onNotify('error', 'Crie primeiro um projeto antes de registar movimentações.');
      return;
    }
    setEditingTx(null);
    const defaultProj = projects.find((p) => p.estado === 'Ativo') || projects[0];
    setFormProjectId(defaultProj?.id || '');
    setFormCategoryId(modeCategories[0]?.id || '');
    setFormDescription('');
    setFormAmount('');
    setFormDate(new Date().toISOString().slice(0, 10));
    setModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setFormProjectId(tx.project_id);
    setFormCategoryId(tx.category_id || '');
    setFormDescription(tx.descricao);
    setFormAmount(String(tx.valor));
    setFormDate(tx.data);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const numericAmount = parseFloat(formAmount.replace(',', '.'));
    if (!formProjectId) {
      onNotify('error', 'Selecione o projeto.');
      return;
    }
    if (!formDescription.trim()) {
      onNotify('error', 'A descrição é obrigatória.');
      return;
    }
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      onNotify('error', 'Introduza um valor superior a zero.');
      return;
    }
    if (!formDate) {
      onNotify('error', 'Selecione a data.');
      return;
    }

    setSaving(true);
    try {
      if (editingTx) {
        await updateTransaction(user.id, editingTx.id, {
          project_id: formProjectId,
          category_id: formCategoryId || null,
          tipo: mode,
          descricao: formDescription,
          valor: numericAmount,
          data: formDate,
        });
        onNotify('success', `${isIncome ? 'Receita' : 'Despesa'} atualizada com sucesso.`);
      } else {
        await createTransaction(user.id, {
          project_id: formProjectId,
          category_id: formCategoryId || null,
          tipo: mode,
          descricao: formDescription,
          valor: numericAmount,
          data: formDate,
        });
        onNotify('success', `${isIncome ? 'Receita' : 'Despesa'} registada com sucesso.`);
      }
      setModalOpen(false);
      await onReload();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao guardar registo.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTransaction(user.id, deleteTarget.id);
      setDeleteTarget(null);
      await onReload();
      onNotify('success', `${isIncome ? 'Receita' : 'Despesa'} eliminada com sucesso.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao eliminar registo.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#3B2116] tracking-tight">{title}</h1>
          <p className="text-sm text-[#77716C] mt-0.5">
            {isIncome
              ? 'Registe e acompanhe todas as entradas financeiras dos seus projetos.'
              : 'Registe custos e despesas com controlo direto sobre o orçamento.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{isIncome ? 'Adicionar Receita' : 'Registar Despesa'}</span>
        </button>
      </div>

      {!isIncome && expenseBudgetAlerts.length > 0 && (
        <div className="space-y-2.5">
          {expenseBudgetAlerts.map(({ project, summary, status }) => (
            <div
              key={project.id}
              className={`rounded-xl border px-4 py-3 flex items-start gap-3 ${
                status === 'exceeded'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <AlertTriangle
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  status === 'exceeded' ? 'text-red-700' : 'text-amber-700'
                }`}
              />
              <div className="text-xs sm:text-sm leading-snug">
                <span className="font-semibold">{project.nome}: </span>
                {status === 'exceeded'
                  ? `Orçamento ultrapassado (${summary.percentagemConsumida.toFixed(1)}% consumido).`
                  : `Despesas próximas do orçamento (${summary.percentagemConsumida.toFixed(1)}% consumido).`}{' '}
                <span className="font-mono tabular-nums">
                  Restante: {formatMoney(summary.orcamentoRestante, project.moeda)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-[#E6DFD7] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-[#77716C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Pesquisar descrição, projeto ou categoria..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
          />
        </div>

        <select
          value={projectFilter}
          onChange={(e) => {
            setProjectFilter(e.target.value);
            setPage(1);
          }}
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

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar por categoria"
          className="px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
        >
          <option value="all">Todas as categorias</option>
          {modeCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="Data inicial"
            className="w-full px-2.5 py-2 text-xs bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="Data final"
            className="w-full px-2.5 py-2 text-xs bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
          />
        </div>
      </div>

      {totalsByCurrency.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#77716C]">
          <span>{filtered.length} registo(s) encontrado(s)</span>
          <div className="flex flex-wrap items-center gap-4">
            {totalsByCurrency.map((item) => (
              <span key={item.currency} className="font-medium text-[#29231F] tabular-nums">
                Total ({item.currency}):{' '}
                <strong className={isIncome ? 'text-emerald-700' : 'text-red-700'}>
                  {formatMoney(item.total, item.currency)}
                </strong>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-[#E6DFD7] rounded-xl overflow-hidden">
        {paginated.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            {isIncome ? (
              <ArrowUpCircle className="w-9 h-9 text-[#A77B5A] mx-auto" />
            ) : (
              <ArrowDownCircle className="w-9 h-9 text-[#A77B5A] mx-auto" />
            )}
            <p className="text-base font-semibold text-[#3B2116]">
              Sem {title.toLowerCase()} registadas
            </p>
            <p className="text-sm text-[#77716C]">
              Clique no botão acima para registar a primeira {isIncome ? 'receita' : 'despesa'}.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F7F5F2] text-xs text-[#77716C] border-b border-[#EFEAE4]">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Data</th>
                  <th className="text-left font-medium px-4 py-3">Projeto</th>
                  <th className="text-left font-medium px-4 py-3">Categoria</th>
                  <th className="text-left font-medium px-4 py-3">Descrição</th>
                  <th className="text-right font-medium px-4 py-3">Valor</th>
                  <th className="text-right font-medium px-4 py-3">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE4]">
                {paginated.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAF8F5]">
                    <td className="px-4 py-3 text-xs text-[#77716C] whitespace-nowrap tabular-nums">
                      {formatDatePT(tx.data)}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#29231F] whitespace-nowrap">
                      {tx.project?.nome || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#77716C] whitespace-nowrap">
                      {tx.category?.nome || 'Sem categoria'}
                    </td>
                    <td className="px-4 py-3 text-[#29231F]">{tx.descricao}</td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                        isIncome ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {formatMoney(tx.valor, tx.project?.moeda || 'AOA')}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(tx)}
                          className="p-1.5 text-[#70452D] hover:bg-[#F7F5F2] rounded-md"
                          aria-label="Editar"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(tx)}
                          className="p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                          aria-label="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[#EFEAE4] flex items-center justify-between text-xs text-[#77716C]">
            <span className="tabular-nums">
              Página {currentPage} de {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-md border border-[#E6DFD7] bg-white hover:bg-[#F7F5F2] disabled:opacity-40"
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-md border border-[#E6DFD7] bg-white hover:bg-[#F7F5F2] disabled:opacity-40"
              >
                Seguinte
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingTx
            ? `Editar ${isIncome ? 'Receita' : 'Despesa'}`
            : `Registar ${isIncome ? 'Receita' : 'Despesa'}`
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="tx-project" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Projeto
            </label>
            <select
              id="tx-project"
              value={formProjectId}
              onChange={(e) => setFormProjectId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              required
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} ({p.moeda})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tx-category" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Categoria
            </label>
            <select
              id="tx-category"
              value={formCategoryId}
              onChange={(e) => setFormCategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
            >
              <option value="">Sem categoria</option>
              {modeCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tx-desc" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Descrição
            </label>
            <input
              id="tx-desc"
              type="text"
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder={
                isIncome ? 'Ex.: Pagamento de cliente ou aporte' : 'Ex.: Compra de equipamentos'
              }
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-val" className="block text-xs font-medium text-[#29231F] mb-1.5">
                Valor
              </label>
              <input
                id="tx-val"
                type="number"
                step="0.01"
                min="0.01"
                value={formAmount}
                onChange={(e) => setFormAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white tabular-nums"
                required
              />
            </div>

            <div>
              <label htmlFor="tx-date" className="block text-xs font-medium text-[#29231F] mb-1.5">
                Data
              </label>
              <input
                id="tx-date"
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EFEAE4]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#29231F] bg-[#F7F5F2] hover:bg-[#EAE4DC] rounded-lg"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg disabled:opacity-60"
            >
              {saving ? 'A guardar...' : editingTx ? 'Guardar Alterações' : 'Guardar Registo'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title={`Eliminar ${isIncome ? 'Receita' : 'Despesa'}`}
        description={`Tem a certeza de que pretende eliminar "${deleteTarget?.descricao}"? Os indicadores financeiros do projeto serão recalculados automaticamente.`}
        confirmLabel="Eliminar"
      />
    </div>
  );
}
