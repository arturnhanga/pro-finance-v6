export type ProjectStatus = 'Ativo' | 'Concluído' | 'Arquivado';
export type TransactionType = 'receita' | 'despesa';

export interface CurrencyOption {
  code: string;
  symbol: string;
  label: string;
}

export interface Profile {
  id: string;
  nome: string;
  email: string;
  avatar_url: string | null;
  moeda_preferida?: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  nome: string;
  descricao: string;
  orcamento: number;
  moeda: string;
  data_inicio: string | null;
  data_fim: string | null;
  estado: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  nome: string;
  tipo: TransactionType;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  project_id: string;
  category_id: string | null;
  tipo: TransactionType;
  descricao: string;
  valor: number;
  data: string;
  created_at: string;
  updated_at: string;
  project?: Pick<Project, 'id' | 'nome' | 'moeda' | 'estado'> | null;
  category?: Pick<Category, 'id' | 'nome' | 'tipo'> | null;
}

export interface ProjectDocument {
  id: string;
  user_id: string;
  project_id: string;
  nome: string;
  storage_path: string;
  tipo: string;
  tamanho: number;
  created_at: string;
  project?: Pick<Project, 'id' | 'nome'> | null;
}

export interface FinancialSummary {
  orcamentoInicial: number;
  totalReceitas: number;
  totalDespesas: number;
  saldoFinanceiro: number;
  orcamentoRestante: number;
  percentagemConsumida: number;
}

export type AppPage =
  | 'home'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'reset-password'
  | 'dashboard'
  | 'projects'
  | 'project-detail'
  | 'revenues'
  | 'expenses'
  | 'transactions'
  | 'categories'
  | 'reports'
  | 'documents'
  | 'profile'
  | 'settings';
