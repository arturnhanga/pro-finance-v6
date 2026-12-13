import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  FolderKanban,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AppPage, Project, Transaction } from './financeTypes';
import {
  calculateFinancialSummary,
  formatDatePT,
  formatMoney,
  fromCents,
  getBudgetAlertStatus,
  toCents,
} from './financeUtils';
import { useAuth } from './AuthContext';

interface DashboardPageProps {
  projects: Project[];
  transactions: Transaction[];
  loading: boolean;
  onNavigate: (page: AppPage, projectId?: string) => void;
}

const CHART_BROWN_PALETTE = [
  '#3B2116',
  '#70452D',
  '#A77B5A',
  '#C69F82',
  '#563322',
  '#8C5E42',
  '#D8C2B0',
  '#4A382E',
];

type PeriodFilter = 'all' | 'this_month' | 'last_3_months' | 'this_year';

export function DashboardPage({
  projects,
  transactions,
  loading,
  onNavigate,
}: DashboardPageProps) {
  const { profile } = useAuth();
  const preferredCurrency = profile?.moeda_preferida || 'AOA';

  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [period, setPeriod] = useState<PeriodFilter>('all');

  const availableCurrencies = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => set.add(p.moeda || 'AOA'));
    return Array.from(set);
  }, [projects]);

  const [activeCurrency, setActiveCurrency] = useState<string>('');
  const effectiveCurrency = useMemo(() => {
    if (selectedProjectId !== 'all') {
      const proj = projects.find((p) => p.id === selectedProjectId);
      return proj?.moeda || preferredCurrency;
    }
    if (activeCurrency && availableCurrencies.includes(activeCurrency)) {
      return activeCurrency;
    }
    if (availableCurrencies.includes(preferredCurrency)) {
      return preferredCurrency;
    }
    return availableCurrencies[0] || preferredCurrency;
  }, [selectedProjectId, projects, activeCurrency, availableCurrencies, preferredCurrency]);

  const filteredProjects = useMemo(() => {
    if (selectedProjectId !== 'all') {
      return projects.filter((p) => p.id === selectedProjectId);
    }
    return projects.filter((p) => (p.moeda || 'AOA') === effectiveCurrency);
  }, [projects, selectedProjectId, effectiveCurrency]);

  const filteredTransactions = useMemo(() => {
    const projectIds = new Set(filteredProjects.map((p) => p.id));
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    return transactions.filter((tx) => {
      if (!projectIds.has(tx.project_id)) return false;
      if (period === 'all') return true;
      const txDate = new Date(`${tx.data}T00:00:00`);
      if (period === 'this_month') return txDate >= startOfMonth;
      if (period === 'last_3_months') return txDate >= threeMonthsAgo;
      if (period === 'this_year') return txDate >= startOfYear;
      return true;
    });
  }, [filteredProjects, transactions, period]);

  const totalBudget = useMemo(() => {
    let cents = 0;
    for (const p of filteredProjects) {
      cents += toCents(p.orcamento);
    }
    return fromCents(cents);
  }, [filteredProjects]);

  const summary = useMemo(
    () => calculateFinancialSummary(totalBudget, filteredTransactions),
    [totalBudget, filteredTransactions]
  );

  const incomeVsExpenseData = useMemo(
    () => [
      { name: 'Receitas', valor: summary.totalReceitas },
      { name: 'Despesas', valor: summary.totalDespesas },
    ],
    [summary]
  );

  const expensesByCategoryData = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of filteredTransactions) {
      if (tx.tipo !== 'despesa') continue;
      const catName = tx.category?.nome || 'Sem categoria';
      map.set(catName, (map.get(catName) ?? 0) + toCents(tx.valor));
    }
    return Array.from(map.entries())
      .map(([name, cents]) => ({ name, value: fromCents(cents) }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTransactions]);

  const monthlyEvolutionData = useMemo(() => {
    const map = new Map<string, { receitasCents: number; despesasCents: number }>();
    for (const tx of filteredTransactions) {
      const monthKey = tx.data.slice(0, 7);
      const entry = map.get(monthKey) ?? { receitasCents: 0, despesasCents: 0 };
      if (tx.tipo === 'receita') {
        entry.receitasCents += toCents(tx.valor);
      } else {
        entry.despesasCents += toCents(tx.valor);
      }
      map.set(monthKey, entry);
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthKey, val]) => {
        const [y, m] = monthKey.split('-');
        const label = new Intl.DateTimeFormat('pt-PT', {
          month: 'short',
          year: '2-digit',
        }).format(new Date(Number(y), Number(m) - 1, 1));
        const receitas = fromCents(val.receitasCents);
        const despesas = fromCents(val.despesasCents);
        return {
          mes: label,
          receitas,
          despesas,
          saldo: fromCents(val.receitasCents - val.despesasCents),
        };
      });
  }, [filteredTransactions]);

  const budgetProgressData = useMemo(() => {
    return filteredProjects.slice(0, 6).map((proj) => {
      const projTxs = filteredTransactions.filter((t) => t.project_id === proj.id);
      const projSummary = calculateFinancialSummary(proj.orcamento, projTxs);
      return {
        id: proj.id,
        nome: proj.nome,
        orcamento: proj.orcamento,
        despesas: projSummary.totalDespesas,
        percentagem: projSummary.percentagemConsumida,
        restante: projSummary.orcamentoRestante,
        moeda: proj.moeda,
        alert: getBudgetAlertStatus(proj.orcamento, projSummary.totalDespesas),
      };
    });
  }, [filteredProjects, filteredTransactions]);

  const recentTransactions = useMemo(
    () => filteredTransactions.slice(0, 6),
    [filteredTransactions]
  );

  const recentProjects = useMemo(() => filteredProjects.slice(0, 4), [filteredProjects]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 rounded-xl bg-white border border-[#E6DFD7] animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 rounded-xl bg-white border border-[#E6DFD7] animate-pulse" />
          <div className="h-72 rounded-xl bg-white border border-[#E6DFD7] animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#3B2116] tracking-tight">Visão Geral</h1>
          <p className="text-sm text-[#77716C] mt-0.5">
            Acompanhamento financeiro em tempo real com dados dos seus projetos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {selectedProjectId === 'all' && availableCurrencies.length > 1 && (
            <div className="flex items-center gap-1 p-1 bg-white border border-[#E6DFD7] rounded-lg">
              {availableCurrencies.map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setActiveCurrency(curr)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    effectiveCurrency === curr
                      ? 'bg-[#3B2116] text-white'
                      : 'text-[#77716C] hover:text-[#29231F]'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          )}

          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            aria-label="Filtrar por projeto"
            className="px-3 py-2 text-sm bg-white border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D]"
          >
            <option value="all">Todos os projetos ({effectiveCurrency})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} ({p.moeda})
              </option>
            ))}
          </select>

          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
            aria-label="Filtrar por período"
            className="px-3 py-2 text-sm bg-white border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D]"
          >
            <option value="all">Todo o período</option>
            <option value="this_month">Este mês</option>
            <option value="last_3_months">Últimos 3 meses</option>
            <option value="this_year">Este ano</option>
          </select>

          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Projeto</span>
          </button>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="bg-white border border-[#E6DFD7] rounded-xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#F7F5F2] text-[#70452D] flex items-center justify-center mx-auto">
            <FolderKanban className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-lg font-semibold text-[#3B2116]">Ainda não tem projetos registados</h2>
            <p className="text-sm text-[#77716C]">
              Crie o seu primeiro projeto e defina o orçamento inicial para começar a acompanhar
              receitas, despesas e gráficos financeiros reais.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Criar Primeiro Projeto</span>
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-[#77716C]">
                <span>Total de projetos</span>
                <FolderKanban className="w-4 h-4 text-[#70452D]" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-[#29231F] tabular-nums">
                {filteredProjects.length}
              </p>
              <p className="mt-1 text-xs text-[#77716C] tabular-nums">
                {filteredProjects.filter((p) => p.estado === 'Ativo').length} ativo(s) ·{' '}
                {filteredProjects.filter((p) => p.estado === 'Concluído').length} concluído(s)
              </p>
            </div>

            <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-[#77716C]">
                <span>Orçamento total</span>
                <Wallet className="w-4 h-4 text-[#70452D]" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-[#29231F] tabular-nums">
                {formatMoney(summary.orcamentoInicial, effectiveCurrency)}
              </p>
              <p className="mt-1 text-xs text-[#77716C] tabular-nums">
                Consumido: {summary.percentagemConsumida.toFixed(1)}%
              </p>
            </div>

            <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-[#77716C]">
                <span>Total de receitas</span>
                <ArrowUpRight className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-emerald-700 tabular-nums">
                {formatMoney(summary.totalReceitas, effectiveCurrency)}
              </p>
              <p className="mt-1 text-xs text-[#77716C] tabular-nums">
                {filteredTransactions.filter((t) => t.tipo === 'receita').length} registo(s)
              </p>
            </div>

            <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-[#77716C]">
                <span>Total de despesas</span>
                <ArrowDownRight className="w-4 h-4 text-red-700" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-red-700 tabular-nums">
                {formatMoney(summary.totalDespesas, effectiveCurrency)}
              </p>
              <p className="mt-1 text-xs text-[#77716C] tabular-nums">
                {filteredTransactions.filter((t) => t.tipo === 'despesa').length} registo(s)
              </p>
            </div>

            <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-[#77716C]">
                <span>Saldo financeiro</span>
                <TrendingUp className="w-4 h-4 text-[#70452D]" />
              </div>
              <p
                className={`mt-2 text-2xl font-semibold tabular-nums ${
                  summary.saldoFinanceiro >= 0 ? 'text-[#3B2116]' : 'text-red-700'
                }`}
              >
                {formatMoney(summary.saldoFinanceiro, effectiveCurrency)}
              </p>
              <p className="mt-1 text-xs text-[#77716C]">Receitas menos despesas</p>
            </div>

            <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-[#77716C]">
                <span>Orçamento restante</span>
                <Wallet className="w-4 h-4 text-[#A77B5A]" />
              </div>
              <p
                className={`mt-2 text-2xl font-semibold tabular-nums ${
                  summary.orcamentoRestante >= 0 ? 'text-[#29231F]' : 'text-red-700'
                }`}
              >
                {formatMoney(summary.orcamentoRestante, effectiveCurrency)}
              </p>
              <p className="mt-1 text-xs text-[#77716C]">Orçamento inicial menos despesas</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E6DFD7] rounded-xl p-6">
              <h2 className="text-base font-semibold text-[#3B2116] mb-1">
                Receitas e Despesas
              </h2>
              <p className="text-xs text-[#77716C] mb-4">
                Comparação direta no período selecionado ({effectiveCurrency})
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={incomeVsExpenseData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE4" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#29231F' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#77716C' }} />
                    <Tooltip
                      formatter={(value) => formatMoney(Number(value ?? 0), effectiveCurrency)}
                      contentStyle={{ borderRadius: 8, borderColor: '#E6DFD7', fontSize: 12 }}
                    />
                    <Bar dataKey="valor" radius={[6, 6, 0, 0]} maxBarSize={72}>
                      <Cell fill="#15803D" />
                      <Cell fill="#70452D" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#E6DFD7] rounded-xl p-6">
              <h2 className="text-base font-semibold text-[#3B2116] mb-1">
                Despesas por Categoria
              </h2>
              <p className="text-xs text-[#77716C] mb-4">
                Distribuição dos gastos pelas categorias registadas
              </p>
              {expensesByCategoryData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-[#77716C]">
                  Sem despesas registadas neste filtro.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expensesByCategoryData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={84}
                        paddingAngle={2}
                      >
                        {expensesByCategoryData.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={CHART_BROWN_PALETTE[idx % CHART_BROWN_PALETTE.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => formatMoney(Number(value ?? 0), effectiveCurrency)}
                        contentStyle={{ borderRadius: 8, borderColor: '#E6DFD7', fontSize: 12 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E6DFD7] rounded-xl p-6">
              <h2 className="text-base font-semibold text-[#3B2116] mb-1">
                Evolução Financeira Mensal
              </h2>
              <p className="text-xs text-[#77716C] mb-4">
                Histórico mensal de receitas, despesas e saldo
              </p>
              {monthlyEvolutionData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-[#77716C]">
                  Registe movimentações para visualizar a evolução mensal.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyEvolutionData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE4" />
                      <XAxis dataKey="mes" tick={{ fontSize: 12, fill: '#29231F' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#77716C' }} />
                      <Tooltip
                        formatter={(value) => formatMoney(Number(value ?? 0), effectiveCurrency)}
                        contentStyle={{ borderRadius: 8, borderColor: '#E6DFD7', fontSize: 12 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line
                        type="monotone"
                        dataKey="receitas"
                        name="Receitas"
                        stroke="#15803D"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="despesas"
                        name="Despesas"
                        stroke="#70452D"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E6DFD7] rounded-xl p-6">
              <h2 className="text-base font-semibold text-[#3B2116] mb-1">
                Progresso dos Orçamentos
              </h2>
              <p className="text-xs text-[#77716C] mb-4">
                Percentagem do orçamento consumida por projeto
              </p>
              <div className="space-y-4">
                {budgetProgressData.map((item) => {
                  const barWidth = Math.min(item.percentagem, 100);
                  const barColor =
                    item.alert === 'exceeded'
                      ? 'bg-red-700'
                      : item.alert === 'warning'
                      ? 'bg-amber-600'
                      : 'bg-[#70452D]';

                  return (
                    <div key={item.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => onNavigate('project-detail', item.id)}
                          className="font-medium text-[#29231F] hover:text-[#70452D] truncate text-left"
                        >
                          {item.nome}
                        </button>
                        <span className="font-mono text-[#77716C] tabular-nums shrink-0">
                          {item.percentagem.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-[#F7F5F2] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#77716C] tabular-nums">
                        <span>Despesas: {formatMoney(item.despesas, item.moeda)}</span>
                        <span>Orçamento: {formatMoney(item.orcamento, item.moeda)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E6DFD7] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#EFEAE4] flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#3B2116]">Movimentações Recentes</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('transactions')}
                  className="text-xs font-medium text-[#70452D] hover:underline whitespace-nowrap"
                >
                  Ver todas
                </button>
              </div>
              {recentTransactions.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#77716C]">
                  Nenhuma movimentação registada para os filtros atuais.
                </div>
              ) : (
                <div className="divide-y divide-[#EFEAE4]">
                  {recentTransactions.map((tx) => {
                    const isIncome = tx.tipo === 'receita';
                    return (
                      <div
                        key={tx.id}
                        className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF8F5] transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#29231F] truncate">
                            {tx.descricao}
                          </p>
                          <p className="text-xs text-[#77716C] truncate mt-0.5">
                            {tx.project?.nome || 'Projeto'} · {tx.category?.nome || 'Sem categoria'} ·{' '}
                            {formatDatePT(tx.data)}
                          </p>
                        </div>
                        <span
                          className={`text-sm font-semibold font-mono tabular-nums whitespace-nowrap ${
                            isIncome ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatMoney(tx.valor, tx.project?.moeda || effectiveCurrency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E6DFD7] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#EFEAE4] flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#3B2116]">Projetos Recentes</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="text-xs font-medium text-[#70452D] hover:underline whitespace-nowrap"
                >
                  Gerir projetos
                </button>
              </div>
              <div className="divide-y divide-[#EFEAE4]">
                {recentProjects.map((proj) => {
                  const projTxs = transactions.filter((t) => t.project_id === proj.id);
                  const projSum = calculateFinancialSummary(proj.orcamento, projTxs);
                  const alert = getBudgetAlertStatus(proj.orcamento, projSum.totalDespesas);

                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => onNavigate('project-detail', proj.id)}
                      className="w-full text-left px-6 py-3.5 hover:bg-[#FAF8F5] transition-colors flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-[#29231F] truncate">{proj.nome}</p>
                          {alert !== 'ok' && alert !== 'no-budget' && (
                            <AlertTriangle
                              className={`w-3.5 h-3.5 shrink-0 ${
                                alert === 'exceeded' ? 'text-red-700' : 'text-amber-600'
                              }`}
                            />
                          )}
                        </div>
                        <p className="text-xs text-[#77716C] mt-0.5 tabular-nums">
                          {proj.estado} · Orçamento: {formatMoney(proj.orcamento, proj.moeda)}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-medium text-[#70452D] tabular-nums whitespace-nowrap">
                        {projSum.percentagemConsumida.toFixed(0)}% usado
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
