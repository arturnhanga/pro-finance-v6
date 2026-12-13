import type { CurrencyOption, FinancialSummary, Transaction } from './financeTypes';

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  { code: 'AOA', symbol: 'Kz', label: 'Kwanza Angolano (AOA)' },
  { code: 'USD', symbol: '$', label: 'Dólar Americano (USD)' },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR)' },
  { code: 'BRL', symbol: 'R$', label: 'Real Brasileiro (BRL)' },
  { code: 'GBP', symbol: '£', label: 'Libra Esterlina (GBP)' },
  { code: 'MZN', symbol: 'MT', label: 'Metical Moçambicano (MZN)' },
  { code: 'CVE', symbol: 'Esc', label: 'Escudo Cabo-verdiano (CVE)' },
  { code: 'ZAR', symbol: 'R', label: 'Rand Sul-africano (ZAR)' },
];

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Alimentação',
  'Transporte',
  'Equipamentos',
  'Material',
  'Salários',
  'Serviços',
  'Comunicação',
  'Outros',
];

export const DEFAULT_INCOME_CATEGORIES = [
  'Investimento',
  'Financiamento',
  'Vendas',
  'Contribuições',
  'Outros',
];

export function toCents(value: number | string | null | undefined): number {
  const num = typeof value === 'string' ? parseFloat(value.replace(',', '.')) : Number(value ?? 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function calculateFinancialSummary(
  orcamentoInicial: number,
  transactions: Pick<Transaction, 'tipo' | 'valor'>[]
): FinancialSummary {
  const budgetCents = toCents(orcamentoInicial);
  let incomeCents = 0;
  let expenseCents = 0;

  for (const tx of transactions) {
    const valCents = toCents(tx.valor);
    if (tx.tipo === 'receita') {
      incomeCents += valCents;
    } else if (tx.tipo === 'despesa') {
      expenseCents += valCents;
    }
  }

  const balanceCents = incomeCents - expenseCents;
  const remainingBudgetCents = budgetCents - expenseCents;
  const percentagemConsumida =
    budgetCents > 0 ? Math.round((expenseCents / budgetCents) * 10000) / 100 : 0;

  return {
    orcamentoInicial: fromCents(budgetCents),
    totalReceitas: fromCents(incomeCents),
    totalDespesas: fromCents(expenseCents),
    saldoFinanceiro: fromCents(balanceCents),
    orcamentoRestante: fromCents(remainingBudgetCents),
    percentagemConsumida,
  };
}

export function getCurrencySymbol(currencyCode = 'AOA'): string {
  const found = SUPPORTED_CURRENCIES.find((c) => c.code === currencyCode);
  return found ? found.symbol : currencyCode;
}

export function formatMoney(amount: number, currencyCode = 'AOA'): string {
  const safeVal = Number.isFinite(amount) ? amount : 0;
  const formattedNumber = new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeVal);

  if (currencyCode === 'AOA') {
    return `${formattedNumber} Kz`;
  }
  const symbol = getCurrencySymbol(currencyCode);
  return `${formattedNumber} ${symbol}`;
}

export function formatDatePT(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const normalized = dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(parsed);
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${(bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}

export function getBudgetAlertStatus(
  orcamento: number,
  totalDespesas: number
): 'ok' | 'warning' | 'exceeded' | 'no-budget' {
  if (orcamento <= 0) return 'no-budget';
  const ratio = totalDespesas / orcamento;
  if (ratio > 1) return 'exceeded';
  if (ratio >= 0.8) return 'warning';
  return 'ok';
}
