import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  FileText,
  Plus,
} from 'lucide-react';
import type { AppPage, Project, ProjectDocument, Transaction } from './financeTypes';
import {
  calculateFinancialSummary,
  formatBytes,
  formatDatePT,
  formatMoney,
  getBudgetAlertStatus,
} from './financeUtils';
import { getDocumentSignedUrl } from './documentService';

interface ProjectDetailPageProps {
  project: Project | undefined;
  transactions: Transaction[];
  documents: ProjectDocument[];
  onNavigate: (page: AppPage, projectId?: string) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function ProjectDetailPage({
  project,
  transactions,
  documents,
  onNavigate,
  onNotify,
}: ProjectDetailPageProps) {
  const projectTransactions = useMemo(
    () => (project ? transactions.filter((t) => t.project_id === project.id) : []),
    [project, transactions]
  );

  const projectDocuments = useMemo(
    () => (project ? documents.filter((d) => d.project_id === project.id) : []),
    [project, documents]
  );

  const summary = useMemo(
    () =>
      project
        ? calculateFinancialSummary(project.orcamento, projectTransactions)
        : calculateFinancialSummary(0, []),
    [project, projectTransactions]
  );

  if (!project) {
    return (
      <div className="bg-white border border-[#E6DFD7] rounded-xl p-10 text-center space-y-4">
        <p className="text-base font-semibold text-[#3B2116]">Projeto não encontrado</p>
        <button
          type="button"
          onClick={() => onNavigate('projects')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#70452D] rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar aos Projetos</span>
        </button>
      </div>
    );
  }

  const alertStatus = getBudgetAlertStatus(project.orcamento, summary.totalDespesas);

  const handleDownloadDocument = async (doc: ProjectDocument) => {
    try {
      const url = await getDocumentSignedUrl(doc.storage_path, doc.nome);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.nome;
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao descarregar documento.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#70452D] hover:text-[#3B2116]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar a Meus Projetos</span>
          </button>
          <h1 className="text-2xl font-semibold text-[#3B2116] tracking-tight">{project.nome}</h1>
          <p className="text-xs text-[#77716C]">
            Estado: {project.estado} · Moeda: {project.moeda} · Início:{' '}
            {formatDatePT(project.data_inicio)} · Conclusão prevista:{' '}
            {formatDatePT(project.data_fim)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('revenues')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova Receita</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova Despesa</span>
          </button>
        </div>
      </div>

      {project.descricao && (
        <div className="bg-white border border-[#E6DFD7] rounded-xl p-5 text-sm text-[#29231F] leading-relaxed">
          {project.descricao}
        </div>
      )}

      {alertStatus === 'exceeded' && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-red-900">
          <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Orçamento ultrapassado</p>
            <p className="text-xs text-red-800 mt-0.5">
              As despesas já atingiram {summary.percentagemConsumida.toFixed(1)}% do orçamento
              inicial. O desvio atual é de{' '}
              {formatMoney(Math.abs(summary.orcamentoRestante), project.moeda)}.
            </p>
          </div>
        </div>
      )}

      {alertStatus === 'warning' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Atenção: orçamento próximo do limite</p>
            <p className="text-xs text-amber-800 mt-0.5">
              Já foram consumidos {summary.percentagemConsumida.toFixed(1)}% do orçamento inicial.
              Restam {formatMoney(summary.orcamentoRestante, project.moeda)}.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
          <span className="text-xs text-[#77716C]">Orçamento inicial</span>
          <p className="mt-1.5 text-xl font-semibold font-mono text-[#29231F] tabular-nums">
            {formatMoney(summary.orcamentoInicial, project.moeda)}
          </p>
        </div>

        <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
          <span className="text-xs text-[#77716C]">Receitas</span>
          <p className="mt-1.5 text-xl font-semibold font-mono text-emerald-700 tabular-nums">
            {formatMoney(summary.totalReceitas, project.moeda)}
          </p>
        </div>

        <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
          <span className="text-xs text-[#77716C]">Despesas</span>
          <p className="mt-1.5 text-xl font-semibold font-mono text-red-700 tabular-nums">
            {formatMoney(summary.totalDespesas, project.moeda)}
          </p>
        </div>

        <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
          <span className="text-xs text-[#77716C]">Saldo financeiro</span>
          <p
            className={`mt-1.5 text-xl font-semibold font-mono tabular-nums ${
              summary.saldoFinanceiro >= 0 ? 'text-[#3B2116]' : 'text-red-700'
            }`}
          >
            {formatMoney(summary.saldoFinanceiro, project.moeda)}
          </p>
        </div>

        <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
          <span className="text-xs text-[#77716C]">Orçamento restante</span>
          <p
            className={`mt-1.5 text-xl font-semibold font-mono tabular-nums ${
              summary.orcamentoRestante >= 0 ? 'text-[#29231F]' : 'text-red-700'
            }`}
          >
            {formatMoney(summary.orcamentoRestante, project.moeda)}
          </p>
        </div>

        <div className="bg-white border border-[#E6DFD7] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#77716C]">
            <span>Orçamento consumido</span>
            <span className="font-mono font-semibold text-[#29231F] tabular-nums">
              {summary.percentagemConsumida.toFixed(1)}%
            </span>
          </div>
          <div className="mt-3 h-2.5 w-full bg-[#F7F5F2] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                alertStatus === 'exceeded'
                  ? 'bg-red-700'
                  : alertStatus === 'warning'
                  ? 'bg-amber-600'
                  : 'bg-[#70452D]'
              }`}
              style={{ width: `${Math.min(summary.percentagemConsumida, 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E6DFD7] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFEAE4] flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#3B2116]">
              Histórico de Movimentações ({projectTransactions.length})
            </h2>
          </div>

          {projectTransactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#77716C]">
              Este projeto ainda não possui receitas ou despesas registadas.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F7F5F2] text-xs text-[#77716C] border-b border-[#EFEAE4]">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">Data</th>
                    <th className="text-left font-medium px-4 py-3">Descrição</th>
                    <th className="text-left font-medium px-4 py-3">Categoria</th>
                    <th className="text-right font-medium px-4 py-3">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE4]">
                  {projectTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#FAF8F5]">
                      <td className="px-4 py-3 text-xs text-[#77716C] whitespace-nowrap tabular-nums">
                        {formatDatePT(tx.data)}
                      </td>
                      <td className="px-4 py-3 text-[#29231F] font-medium">{tx.descricao}</td>
                      <td className="px-4 py-3 text-xs text-[#77716C]">
                        {tx.category?.nome || 'Sem categoria'}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                          tx.tipo === 'receita' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {tx.tipo === 'receita' ? '+' : '-'}
                        {formatMoney(tx.valor, project.moeda)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E6DFD7] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFEAE4] flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#3B2116]">
              Documentos Associados ({projectDocuments.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('documents')}
              className="text-xs font-medium text-[#70452D] hover:underline"
            >
              Gerir documentos
            </button>
          </div>

          {projectDocuments.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#77716C]">
              Nenhum documento anexado a este projeto.
            </div>
          ) : (
            <div className="divide-y divide-[#EFEAE4]">
              {projectDocuments.map((doc) => (
                <div key={doc.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#F7F5F2] text-[#70452D] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#29231F] truncate">{doc.nome}</p>
                      <p className="text-xs text-[#77716C] tabular-nums">
                        {formatBytes(doc.tamanho)} · {formatDatePT(doc.created_at)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadDocument(doc)}
                    className="p-2 rounded-lg text-[#70452D] hover:bg-[#F7F5F2] shrink-0"
                    aria-label={`Descarregar ${doc.nome}`}
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
