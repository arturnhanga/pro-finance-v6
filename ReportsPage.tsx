import { useMemo, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Category, Project, Transaction } from './financeTypes';
import {
  calculateFinancialSummary,
  formatDatePT,
  formatMoney,
  fromCents,
  toCents,
} from './financeUtils';
import { exportReportToExcel, exportReportToPDF } from './exportReports';
import { useAuth } from './AuthContext';

interface ReportsPageProps {
  projects: Project[];
  categories: Category[];
  transactions: Transaction[];
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type ReportType =
  | 'geral'
  | 'projeto'
  | 'receitas'
  | 'despesas'
  | 'categoria'
  | 'mensal'
  | 'orcamento';

const REPORT_TABS: { id: ReportType; label: string }[] = [
  { id: 'geral', label: 'Relatório geral' },
  { id: 'projeto', label: 'Por projeto' },
  { id: 'receitas', label: 'Receitas' },
  { id: 'despesas', label: 'Despesas' },
  { id: 'categoria', label: 'Por categoria' },
  { id: 'mensal', label: 'Mensal' },
  { id: 'orcamento', label: 'Orçamento vs Despesas' },
];

export function ReportsPage({
  projects,
  transactions,
  onNotify,
}: ReportsPageProps) {
  const { profile, user } = useAuth();
  const preferredCurrency = profile?.moeda_preferida || 'AOA';
  const userName = profile?.nome || user?.email || 'Utilizador';

  const [reportType, setReportType] = useState<ReportType>('geral');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const availableCurrencies = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => set.add(p.moeda || 'AOA'));
    return Array.from(set);
  }, [projects]);

  const [selectedCurrency, setSelectedCurrency] = useState<string>('');
  const effectiveCurrency = useMemo(() => {
    if (selectedProjectId !== 'all') {
      const p = projects.find((item) => item.id === selectedProjectId);
      return p?.moeda || preferredCurrency;
    }
    if (selectedCurrency && availableCurrencies.includes(selectedCurrency)) {
      return selectedCurrency;
    }
    if (availableCurrencies.includes(preferredCurrency)) {
      return preferredCurrency;
    }
    return availableCurrencies[0] || preferredCurrency;
  }, [selectedProjectId, projects, selectedCurrency, availableCurrencies, preferredCurrency]);

  const scopedProjects = useMemo(() => {
    if (selectedProjectId !== 'all') {
      return projects.filter((p) => p.id === selectedProjectId);
    }
    return projects.filter((p) => (p.moeda || 'AOA') === effectiveCurrency);
  }, [projects, selectedProjectId, effectiveCurrency]);

  const scopedTransactions = useMemo(() => {
    const projIds = new Set(scopedProjects.map((p) => p.id));
    return transactions.filter((t) => {
      if (!projIds.has(t.project_id)) return false;
      if (dateFrom && t.data < dateFrom) return false;
      if (dateTo && t.data > dateTo) return false;
      if (reportType === 'receitas' && t.tipo !== 'receita') return false;
      if (reportType === 'despesas' && t.tipo !== 'despesa') return false;
      return true;
    });
  }, [scopedProjects, transactions, dateFrom, dateTo, reportType]);

  const totalBudget = useMemo(() => {
    let cents = 0;
    for (const p of scopedProjects) cents += toCents(p.orcamento);
    return fromCents(cents);
  }, [scopedProjects]);

  const summary = useMemo(
    () => calculateFinancialSummary(totalBudget, scopedTransactions),
    [totalBudget, scopedTransactions]
  );

  const categoryBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { nome: string; receitasCents: number; despesasCents: number; count: number }
    >();
    for (const tx of scopedTransactions) {
      const key = tx.category?.nome || 'Sem categoria';
      const current = map.get(key) ?? {
        nome: key,
        receitasCents: 0,
        despesasCents: 0,
        count: 0,
      };
      if (tx.tipo === 'receita') current.receitasCents += toCents(tx.valor);
      else current.despesasCents += toCents(tx.valor);
      current.count += 1;
      map.set(key, current);
    }
    return Array.from(map.values()).map((item) => ({
      nome: item.nome,
      receitas: fromCents(item.receitasCents),
      despesas: fromCents(item.despesasCents),
      saldo: fromCents(item.receitasCents - item.despesasCents),
      count: item.count,
    }));
  }, [scopedTransactions]);

  const monthlyBreakdown = useMemo(() => {
    const map = new Map<string, { receitasCents: number; despesasCents: number; count: number }>();
    for (const tx of scopedTransactions) {
      const monthKey = tx.data.slice(0, 7);
      const current = map.get(monthKey) ?? { receitasCents: 0, despesasCents: 0, count: 0 };
      if (tx.tipo === 'receita') current.receitasCents += toCents(tx.valor);
      else current.despesasCents += toCents(tx.valor);
      current.count += 1;
      map.set(monthKey, current);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthKey, val]) => {
        const [y, m] = monthKey.split('-');
        const label = new Intl.DateTimeFormat('pt-PT', {
          month: 'long',
          year: 'numeric',
        }).format(new Date(Number(y), Number(m) - 1, 1));
        return {
          mes: label.charAt(0).toUpperCase() + label.slice(1),
          receitas: fromCents(val.receitasCents),
          despesas: fromCents(val.despesasCents),
          saldo: fromCents(val.receitasCents - val.despesasCents),
          count: val.count,
        };
      });
  }, [scopedTransactions]);

  const budgetComparison = useMemo(() => {
    return scopedProjects.map((p) => {
      const pTxs = scopedTransactions.filter((t) => t.project_id === p.id);
      const s = calculateFinancialSummary(p.orcamento, pTxs);
      return {
        id: p.id,
        projeto: p.nome,
        orcamento: s.orcamentoInicial,
        receitas: s.totalReceitas,
        despesas: s.totalDespesas,
        restante: s.orcamentoRestante,
        saldo: s.saldoFinanceiro,
        percentagem: s.percentagemConsumida,
      };
    });
  }, [scopedProjects, scopedTransactions]);

  const currentReportLabel =
    REPORT_TABS.find((t) => t.id === reportType)?.label || 'Relatório Financeiro';

  const buildExportPayload = () => {
    const projectLabel =
      selectedProjectId === 'all'
        ? `Todos os projetos (${effectiveCurrency})`
        : projects.find((p) => p.id === selectedProjectId)?.nome || 'Projeto';
    const periodLabel =
      dateFrom || dateTo
        ? `Período: ${dateFrom ? formatDatePT(dateFrom) : 'Início'} a ${
            dateTo ? formatDatePT(dateTo) : 'Hoje'
          }`
        : 'Todo o período';

    return {
      title: `Pro Finance — ${currentReportLabel}`,
      subtitle: `${projectLabel} · ${periodLabel}`,
      currency: effectiveCurrency,
      summary,
      transactions: scopedTransactions,
      generatedBy: userName,
    };
  };

  const handleExportPDF = () => {
    try {
      exportReportToPDF(buildExportPayload());
      onNotify('success', 'Relatório exportado em PDF com sucesso.');
    } catch {
      onNotify('error', 'Não foi possível gerar o ficheiro PDF.');
    }
  };

  const handleExportExcel = () => {
    try {
      exportReportToExcel(buildExportPayload());
      onNotify('success', 'Relatório exportado em Excel (.xlsx) com sucesso.');
    } catch {
      onNotify('error', 'Não foi possível gerar o ficheiro Excel.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#3B2116] tracking-tight">
            Relatórios Financeiros
          </h1>
          <p className="text-sm text-[#77716C] mt-0.5">
            Consulte indicadores reais e exporte relatórios profissionais em PDF e Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#3B2116] hover:bg-[#70452D] rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Exportar PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#3B2116] bg-white border border-[#E6DFD7] hover:bg-[#F7F5F2] rounded-lg transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>Exportar Excel</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-white border border-[#E6DFD7] rounded-xl overflow-x-auto">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setReportType(tab.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              reportType === tab.id
                ? 'bg-[#70452D] text-white'
                : 'text-[#77716C] hover:text-[#29231F]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E6DFD7] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          aria-label="Selecionar projeto"
          className="px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
        >
          <option value="all">Todos os projetos ({effectiveCurrency})</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome} ({p.moeda})
            </option>
          ))}
        </select>

        {selectedProjectId === 'all' && availableCurrencies.length > 1 ? (
          <select
            value={effectiveCurrency}
            onChange={(e) => setSelectedCurrency(e.target.value)}
            aria-label="Selecionar moeda"
            className="px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
          >
            {availableCurrencies.map((c) => (
              <option key={c} value={c}>
                Moeda: {c}
              </option>
            ))}
          </select>
        ) : (
          <div className="px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg text-[#77716C] flex items-center">
            Moeda ativa: <strong className="ml-1.5 text-[#29231F]">{effectiveCurrency}</strong>
          </div>
        )}

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="Data inicial"
          className="px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="Data final"
          className="px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#E6DFD7] rounded-xl p-4">
          <span className="text-xs text-[#77716C]">Orçamento inicial</span>
          <p className="mt-1 text-lg font-semibold font-mono text-[#29231F] tabular-nums">
            {formatMoney(summary.orcamentoInicial, effectiveCurrency)}
          </p>
        </div>
        <div className="bg-white border border-[#E6DFD7] rounded-xl p-4">
          <span className="text-xs text-[#77716C]">Receitas</span>
          <p className="mt-1 text-lg font-semibold font-mono text-emerald-700 tabular-nums">
            {formatMoney(summary.totalReceitas, effectiveCurrency)}
          </p>
        </div>
        <div className="bg-white border border-[#E6DFD7] rounded-xl p-4">
          <span className="text-xs text-[#77716C]">Despesas</span>
          <p className="mt-1 text-lg font-semibold font-mono text-red-700 tabular-nums">
            {formatMoney(summary.totalDespesas, effectiveCurrency)}
          </p>
        </div>
        <div className="bg-white border border-[#E6DFD7] rounded-xl p-4">
          <span className="text-xs text-[#77716C]">Saldo financeiro</span>
          <p
            className={`mt-1 text-lg font-semibold font-mono tabular-nums ${
              summary.saldoFinanceiro >= 0 ? 'text-[#3B2116]' : 'text-red-700'
            }`}
          >
            {formatMoney(summary.saldoFinanceiro, effectiveCurrency)}
          </p>
        </div>
        <div className="bg-white border border-[#E6DFD7] rounded-xl p-4">
          <span className="text-xs text-[#77716C]">Orçamento restante</span>
          <p
            className={`mt-1 text-lg font-semibold font-mono tabular-nums ${
              summary.orcamentoRestante >= 0 ? 'text-[#29231F]' : 'text-red-700'
            }`}
          >
            {formatMoney(summary.orcamentoRestante, effectiveCurrency)}
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E6DFD7] rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#3B2116]">{currentReportLabel}</h2>
            <p className="text-xs text-[#77716C]">Representação gráfica com base nos dados reais</p>
          </div>
          <BarChart3 className="w-5 h-5 text-[#A77B5A]" />
        </div>

        {scopedProjects.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-sm text-[#77716C]">
            Não existem dados suficientes para apresentar gráficos.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {reportType === 'categoria' ? (
                <BarChart data={categoryBreakdown} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE4" />
                  <XAxis dataKey="nome" tick={{ fontSize: 11, fill: '#29231F' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#77716C' }} />
                  <Tooltip
                    formatter={(v) => formatMoney(Number(v ?? 0), effectiveCurrency)}
                    contentStyle={{ borderRadius: 8, borderColor: '#E6DFD7', fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="receitas" name="Receitas" fill="#15803D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="despesas" name="Despesas" fill="#70452D" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : reportType === 'mensal' ? (
                <BarChart data={monthlyBreakdown} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE4" />
                  <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#29231F' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#77716C' }} />
                  <Tooltip
                    formatter={(v) => formatMoney(Number(v ?? 0), effectiveCurrency)}
                    contentStyle={{ borderRadius: 8, borderColor: '#E6DFD7', fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="receitas" name="Receitas" fill="#15803D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="despesas" name="Despesas" fill="#70452D" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <BarChart data={budgetComparison} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE4" />
                  <XAxis dataKey="projeto" tick={{ fontSize: 11, fill: '#29231F' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#77716C' }} />
                  <Tooltip
                    formatter={(v) => formatMoney(Number(v ?? 0), effectiveCurrency)}
                    contentStyle={{ borderRadius: 8, borderColor: '#E6DFD7', fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="orcamento" name="Orçamento" fill="#A77B5A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="receitas" name="Receitas" fill="#15803D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="despesas" name="Despesas" fill="#3B2116" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-white border border-[#E6DFD7] rounded-xl overflow-hidden">
        {reportType === 'categoria' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F7F5F2] text-xs text-[#77716C] border-b border-[#EFEAE4]">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Categoria</th>
                  <th className="text-right font-medium px-4 py-3">Registos</th>
                  <th className="text-right font-medium px-4 py-3">Receitas</th>
                  <th className="text-right font-medium px-4 py-3">Despesas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE4]">
                {categoryBreakdown.map((row) => (
                  <tr key={row.nome} className="hover:bg-[#FAF8F5]">
                    <td className="px-4 py-3 font-medium text-[#29231F]">{row.nome}</td>
                    <td className="px-4 py-3 text-right text-[#77716C] tabular-nums">
                      {row.count}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-700 tabular-nums">
                      {formatMoney(row.receitas, effectiveCurrency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-red-700 tabular-nums">
                      {formatMoney(row.despesas, effectiveCurrency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : reportType === 'mensal' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F7F5F2] text-xs text-[#77716C] border-b border-[#EFEAE4]">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Mês</th>
                  <th className="text-right font-medium px-4 py-3">Movimentações</th>
                  <th className="text-right font-medium px-4 py-3">Receitas</th>
                  <th className="text-right font-medium px-4 py-3">Despesas</th>
                  <th className="text-right font-medium px-4 py-3">Saldo do Mês</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE4]">
                {monthlyBreakdown.map((row) => (
                  <tr key={row.mes} className="hover:bg-[#FAF8F5]">
                    <td className="px-4 py-3 font-medium text-[#29231F]">{row.mes}</td>
                    <td className="px-4 py-3 text-right text-[#77716C] tabular-nums">
                      {row.count}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-700 tabular-nums">
                      {formatMoney(row.receitas, effectiveCurrency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-red-700 tabular-nums">
                      {formatMoney(row.despesas, effectiveCurrency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#3B2116] tabular-nums">
                      {formatMoney(row.saldo, effectiveCurrency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : reportType === 'orcamento' || reportType === 'projeto' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F7F5F2] text-xs text-[#77716C] border-b border-[#EFEAE4]">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Projeto</th>
                  <th className="text-right font-medium px-4 py-3">Orçamento</th>
                  <th className="text-right font-medium px-4 py-3">Receitas</th>
                  <th className="text-right font-medium px-4 py-3">Despesas</th>
                  <th className="text-right font-medium px-4 py-3">Saldo</th>
                  <th className="text-right font-medium px-4 py-3">Restante</th>
                  <th className="text-right font-medium px-4 py-3">Consumido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE4]">
                {budgetComparison.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF8F5]">
                    <td className="px-4 py-3 font-medium text-[#29231F]">{row.projeto}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatMoney(row.orcamento, effectiveCurrency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-700 tabular-nums">
                      {formatMoney(row.receitas, effectiveCurrency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-red-700 tabular-nums">
                      {formatMoney(row.despesas, effectiveCurrency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#3B2116] tabular-nums">
                      {formatMoney(row.saldo, effectiveCurrency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatMoney(row.restante, effectiveCurrency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {row.percentagem.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
                  <th className="text-left font-medium px-4 py-3">Tipo</th>
                  <th className="text-right font-medium px-4 py-3">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE4]">
                {scopedTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#77716C]">
                      Nenhuma movimentação encontrada para este relatório.
                    </td>
                  </tr>
                ) : (
                  scopedTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#FAF8F5]">
                      <td className="px-4 py-3 text-xs text-[#77716C] tabular-nums">
                        {formatDatePT(tx.data)}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#29231F]">
                        {tx.project?.nome || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#77716C]">
                        {tx.category?.nome || 'Sem categoria'}
                      </td>
                      <td className="px-4 py-3 text-[#29231F]">{tx.descricao}</td>
                      <td
                        className={`px-4 py-3 text-xs font-medium ${
                          tx.tipo === 'receita' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {tx.tipo === 'receita' ? 'Receita' : 'Despesa'}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                          tx.tipo === 'receita' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {formatMoney(tx.valor, tx.project?.moeda || effectiveCurrency)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
