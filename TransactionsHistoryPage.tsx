import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpDown,
  ArrowUpRight,
  Search,
} from 'lucide-react';
import type { Category, Project, Transaction, TransactionType } from './financeTypes';
import { formatDatePT, formatMoney } from './financeUtils';

interface TransactionsHistoryPageProps {
  projects: Project[];
  categories: Category[];
  transactions: Transaction[];
}

type SortField = 'data' | 'valor' | 'projeto';
type SortOrder = 'asc' | 'desc';

const PAGE_SIZE = 15;

export function TransactionsHistoryPage({
  projects,
  categories,
  transactions,
}: TransactionsHistoryPageProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortField, setSortField] = useState<SortField>('data');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((t) => {
      if (typeFilter !== 'all' && t.tipo !== typeFilter) return false;
      if (projectFilter !== 'all' && t.project_id !== projectFilter) return false;
      if (categoryFilter !== 'all' && t.category_id !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.descricao.toLowerCase().includes(q) ||
        (t.project?.nome || '').toLowerCase().includes(q) ||
        (t.category?.nome || '').toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'data') {
        cmp = a.data.localeCompare(b.data);
      } else if (sortField === 'valor') {
        cmp = a.valor - b.valor;
      } else {
        cmp = (a.project?.nome || '').localeCompare(b.project?.nome || '');
      }
      return sortOrder === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [transactions, search, typeFilter, projectFilter, categoryFilter, sortField, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filteredAndSorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#3B2116] tracking-tight">Movimentações</h1>
        <p className="text-sm text-[#77716C] mt-0.5">
          Histórico completo de receitas e despesas em todos os projetos.
        </p>
      </div>

      <div className="bg-white border border-[#E6DFD7] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#77716C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Pesquisar..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value as 'all' | TransactionType);
            setPage(1);
          }}
          aria-label="Filtrar por tipo"
          className="px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
        >
          <option value="all">Todos os tipos</option>
          <option value="receita">Apenas Receitas</option>
          <option value="despesa">Apenas Despesas</option>
        </select>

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
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome} ({c.tipo === 'receita' ? 'Receita' : 'Despesa'})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#E6DFD7] rounded-xl overflow-hidden">
        {paginated.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <ArrowLeftRight className="w-9 h-9 text-[#A77B5A] mx-auto" />
            <p className="text-base font-semibold text-[#3B2116]">Nenhuma movimentação encontrada</p>
            <p className="text-sm text-[#77716C]">
              Registe receitas ou despesas para visualizar o extrato completo.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F7F5F2] text-xs text-[#77716C] border-b border-[#EFEAE4]">
                <tr>
                  <th className="text-left font-medium px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('data')}
                      className="inline-flex items-center gap-1 hover:text-[#29231F]"
                    >
                      <span>Data</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="text-left font-medium px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('projeto')}
                      className="inline-flex items-center gap-1 hover:text-[#29231F]"
                    >
                      <span>Projeto</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="text-left font-medium px-4 py-3">Descrição</th>
                  <th className="text-left font-medium px-4 py-3">Categoria</th>
                  <th className="text-left font-medium px-4 py-3">Tipo</th>
                  <th className="text-right font-medium px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('valor')}
                      className="inline-flex items-center gap-1 hover:text-[#29231F]"
                    >
                      <span>Valor</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE4]">
                {paginated.map((tx) => {
                  const isIncome = tx.tipo === 'receita';
                  return (
                    <tr key={tx.id} className="hover:bg-[#FAF8F5]">
                      <td className="px-4 py-3 text-xs text-[#77716C] whitespace-nowrap tabular-nums">
                        {formatDatePT(tx.data)}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#29231F] whitespace-nowrap">
                        {tx.project?.nome || '—'}
                      </td>
                      <td className="px-4 py-3 text-[#29231F]">{tx.descricao}</td>
                      <td className="px-4 py-3 text-xs text-[#77716C] whitespace-nowrap">
                        {tx.category?.nome || 'Sem categoria'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium ${
                            isIncome ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {isIncome ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          )}
                          <span>{isIncome ? 'Receita' : 'Despesa'}</span>
                        </span>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                          isIncome ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatMoney(tx.valor, tx.project?.moeda || 'AOA')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[#EFEAE4] flex items-center justify-between text-xs text-[#77716C]">
            <span className="tabular-nums">
              Página {currentPage} de {totalPages} ({filteredAndSorted.length} registos)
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
    </div>
  );
}
