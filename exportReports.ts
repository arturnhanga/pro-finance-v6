import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { FinancialSummary, Transaction } from './financeTypes';
import { formatDatePT, formatMoney } from './financeUtils';

export interface ReportExportPayload {
  title: string;
  subtitle: string;
  currency: string;
  summary: FinancialSummary;
  transactions: Transaction[];
  generatedBy: string;
}

export function exportReportToPDF(payload: ReportExportPayload): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(59, 33, 22);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Pro Finance', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Gestão financeira simples e organizada.', 14, 22);

  doc.setFontSize(9);
  doc.text(`Emitido em: ${formatDatePT(new Date().toISOString())}`, pageWidth - 14, 15, {
    align: 'right',
  });
  doc.text(`Utilizador: ${payload.generatedBy}`, pageWidth - 14, 22, { align: 'right' });

  doc.setTextColor(41, 35, 31);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(payload.title, 14, 46);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(119, 113, 108);
  doc.text(payload.subtitle, 14, 52);

  autoTable(doc, {
    startY: 58,
    head: [['Indicador Financeiro', 'Valor']],
    body: [
      ['Orçamento Inicial', formatMoney(payload.summary.orcamentoInicial, payload.currency)],
      ['Total de Receitas', formatMoney(payload.summary.totalReceitas, payload.currency)],
      ['Total de Despesas', formatMoney(payload.summary.totalDespesas, payload.currency)],
      ['Saldo Financeiro (Receitas - Despesas)', formatMoney(payload.summary.saldoFinanceiro, payload.currency)],
      ['Orçamento Restante (Orçamento - Despesas)', formatMoney(payload.summary.orcamentoRestante, payload.currency)],
      ['Orçamento Consumido', `${payload.summary.percentagemConsumida.toFixed(1)}%`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [112, 69, 45], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
  });

  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 110;

  doc.setTextColor(41, 35, 31);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Movimentações (${payload.transactions.length})`, 14, finalY + 12);

  const rows = payload.transactions.map((t) => [
    formatDatePT(t.data),
    t.project?.nome || '—',
    t.category?.nome || 'Sem categoria',
    t.descricao,
    t.tipo === 'receita' ? 'Receita' : 'Despesa',
    formatMoney(t.valor, t.project?.moeda || payload.currency),
  ]);

  autoTable(doc, {
    startY: finalY + 16,
    head: [['Data', 'Projeto', 'Categoria', 'Descrição', 'Tipo', 'Valor']],
    body: rows.length > 0 ? rows : [['—', '—', '—', 'Sem movimentações neste período', '—', '—']],
    theme: 'striped',
    headStyles: { fillColor: [59, 33, 22], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    columnStyles: { 5: { halign: 'right' } },
  });

  const safeSlug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  doc.save(`pro_finance_${safeSlug}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportReportToExcel(payload: ReportExportPayload): void {
  const wb = XLSX.utils.book_new();

  const summarySheetData = [
    ['Pro Finance — Relatório Financeiro'],
    ['Título', payload.title],
    ['Filtro / Contexto', payload.subtitle],
    ['Utilizador', payload.generatedBy],
    ['Data de Emissão', formatDatePT(new Date().toISOString())],
    [],
    ['Indicador', 'Valor', 'Moeda'],
    ['Orçamento Inicial', payload.summary.orcamentoInicial, payload.currency],
    ['Total de Receitas', payload.summary.totalReceitas, payload.currency],
    ['Total de Despesas', payload.summary.totalDespesas, payload.currency],
    ['Saldo Financeiro', payload.summary.saldoFinanceiro, payload.currency],
    ['Orçamento Restante', payload.summary.orcamentoRestante, payload.currency],
    ['Percentagem Consumida (%)', payload.summary.percentagemConsumida, '%'],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summarySheetData);
  wsSummary['!cols'] = [{ wch: 32 }, { wch: 24 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo Financeiro');

  const txRows = payload.transactions.map((t) => ({
    Data: formatDatePT(t.data),
    Projeto: t.project?.nome || '—',
    Categoria: t.category?.nome || 'Sem categoria',
    Descrição: t.descricao,
    Tipo: t.tipo === 'receita' ? 'Receita' : 'Despesa',
    Valor: t.valor,
    Moeda: t.project?.moeda || payload.currency,
  }));

  const wsTransactions = XLSX.utils.json_to_sheet(
    txRows.length > 0
      ? txRows
      : [{ Data: '—', Projeto: '—', Categoria: '—', Descrição: 'Sem movimentações', Tipo: '—', Valor: 0, Moeda: payload.currency }]
  );
  wsTransactions['!cols'] = [
    { wch: 14 },
    { wch: 24 },
    { wch: 18 },
    { wch: 34 },
    { wch: 12 },
    { wch: 16 },
    { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTransactions, 'Movimentações');

  const safeSlug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  XLSX.writeFile(wb, `pro_finance_${safeSlug}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
