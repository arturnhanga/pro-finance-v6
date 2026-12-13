import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Tags, Trash2 } from 'lucide-react';
import type { Category, Transaction, TransactionType } from './financeTypes';
import { Modal } from './Modal';
import { ConfirmModal } from './ConfirmModal';
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from './categoryService';
import { useAuth } from './AuthContext';

interface CategoriesPageProps {
  categories: Category[];
  transactions: Transaction[];
  onReload: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function CategoriesPage({
  categories,
  transactions,
  onReload,
  onNotify,
}: CategoriesPageProps) {
  const { user } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<TransactionType>('despesa');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const usageCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.category_id) {
        map.set(tx.category_id, (map.get(tx.category_id) ?? 0) + 1);
      }
    }
    return map;
  }, [transactions]);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.tipo === 'despesa'),
    [categories]
  );
  const incomeCategories = useMemo(
    () => categories.filter((c) => c.tipo === 'receita'),
    [categories]
  );

  const openCreateModal = (defaultTipo: TransactionType) => {
    setEditingCat(null);
    setNome('');
    setTipo(defaultTipo);
    setModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCat(cat);
    setNome(cat.nome);
    setTipo(cat.tipo);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!nome.trim()) {
      onNotify('error', 'Introduza o nome da categoria.');
      return;
    }

    setSaving(true);
    try {
      if (editingCat) {
        await updateCategory(user.id, editingCat.id, nome);
        onNotify('success', 'Categoria atualizada com sucesso.');
      } else {
        await createCategory(user.id, nome, tipo);
        onNotify('success', 'Categoria criada com sucesso.');
      }
      setModalOpen(false);
      await onReload();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao guardar categoria.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCategory(user.id, deleteTarget.id);
      setDeleteTarget(null);
      await onReload();
      onNotify('success', 'Categoria eliminada com sucesso.');
    } catch (err) {
      setDeleteTarget(null);
      onNotify('error', err instanceof Error ? err.message : 'Erro ao eliminar categoria.');
    } finally {
      setDeleting(false);
    }
  };

  const renderCategoryColumn = (
    heading: string,
    list: Category[],
    defaultType: TransactionType
  ) => (
    <div className="bg-white border border-[#E6DFD7] rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-[#EFEAE4] flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#3B2116]">{heading}</h2>
          <p className="text-xs text-[#77716C] tabular-nums">{list.length} categoria(s)</p>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal(defaultType)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nova Categoria</span>
        </button>
      </div>

      {list.length === 0 ? (
        <div className="p-8 text-center text-sm text-[#77716C]">
          Sem categorias registadas neste grupo.
        </div>
      ) : (
        <div className="divide-y divide-[#EFEAE4]">
          {list.map((cat) => {
            const count = usageCountMap.get(cat.id) ?? 0;
            return (
              <div
                key={cat.id}
                className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF8F5]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Tags className="w-4 h-4 text-[#A77B5A] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#29231F] truncate">{cat.nome}</p>
                    <p className="text-xs text-[#77716C] tabular-nums">
                      {count} movimentação(ões) associada(s)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(cat)}
                    className="p-1.5 text-[#70452D] hover:bg-[#F7F5F2] rounded-md"
                    aria-label={`Editar ${cat.nome}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    className="p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                    aria-label={`Eliminar ${cat.nome}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#3B2116] tracking-tight">Categorias</h1>
          <p className="text-sm text-[#77716C] mt-0.5">
            Organize as categorias de despesas e receitas utilizadas nos seus projetos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {renderCategoryColumn('Categorias de Despesas', expenseCategories, 'despesa')}
        {renderCategoryColumn('Categorias de Receitas', incomeCategories, 'receita')}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCat ? 'Editar Categoria' : 'Nova Categoria'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editingCat && (
            <div>
              <label htmlFor="cat-type" className="block text-xs font-medium text-[#29231F] mb-1.5">
                Tipo
              </label>
              <select
                id="cat-type"
                value={tipo}
                onChange={(e) => setTipo(e.target.value as TransactionType)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              >
                <option value="despesa">Despesa</option>
                <option value="receita">Receita</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="cat-name" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Nome da categoria
            </label>
            <input
              id="cat-name"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Consultoria Técnica"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              required
            />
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
              {saving ? 'A guardar...' : 'Guardar'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Eliminar Categoria"
        description={
          (usageCountMap.get(deleteTarget?.id || '') ?? 0) > 0
            ? `A categoria "${deleteTarget?.nome}" possui ${usageCountMap.get(
                deleteTarget?.id || ''
              )} movimentação(ões) associada(s). Não é possível eliminá-la sem primeiro reclassificar ou eliminar essas movimentações.`
            : `Tem a certeza de que pretende eliminar a categoria "${deleteTarget?.nome}"?`
        }
        confirmLabel="Eliminar"
      />
    </div>
  );
}
