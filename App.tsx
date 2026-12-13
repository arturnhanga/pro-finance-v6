import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type {
  AppPage,
  Category,
  Project,
  ProjectDocument,
  Transaction,
} from './financeTypes';
import { AuthProvider, useAuth } from './AuthContext';
import { ToastContainer, type ToastMessage } from './Toast';
import { DashboardLayout } from './DashboardLayout';
import { HomePage } from './HomePage';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';
import { ForgotPasswordPage } from './ForgotPasswordPage';
import { ResetPasswordPage } from './ResetPasswordPage';
import { DashboardPage } from './DashboardPage';
import { ProjectsPage } from './ProjectsPage';
import { ProjectDetailPage } from './ProjectDetailPage';
import { TransactionTypePage } from './TransactionTypePage';
import { TransactionsHistoryPage } from './TransactionsHistoryPage';
import { CategoriesPage } from './CategoriesPage';
import { ReportsPage } from './ReportsPage';
import { DocumentsPage } from './DocumentsPage';
import { ProfilePage } from './ProfilePage';
import { SettingsPage } from './SettingsPage';
import { listProjects } from './projectService';
import { listCategories } from './categoryService';
import { listTransactions } from './transactionService';
import { listDocuments } from './documentService';
import { isSupabaseConfigured } from './supabaseClient';

const PUBLIC_PAGES: AppPage[] = [
  'home',
  'login',
  'register',
  'forgot-password',
  'reset-password',
];

function ProFinanceApp() {
  const { user, loading: authLoading, isPasswordRecovery } = useAuth();
  const [page, setPage] = useState<AppPage>('home');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setProjects([]);
      setCategories([]);
      setTransactions([]);
      setDocuments([]);
      return;
    }

    setDataLoading(true);
    try {
      const [projData, catData, txData, docData] = await Promise.all([
        listProjects(user.id),
        listCategories(user.id),
        listTransactions(user.id),
        listDocuments(user.id),
      ]);
      setProjects(projData);
      setCategories(catData);
      setTransactions(txData);
      setDocuments(docData);
    } catch (err) {
      notify(
        'error',
        err instanceof Error
          ? err.message
          : 'Erro ao carregar dados financeiros do Supabase.'
      );
    } finally {
      setDataLoading(false);
    }
  }, [user, notify]);

  useEffect(() => {
    if (user) {
      loadWorkspaceData();
    } else {
      setProjects([]);
      setCategories([]);
      setTransactions([]);
      setDocuments([]);
    }
  }, [user, loadWorkspaceData]);

  useEffect(() => {
    if (authLoading) return;

    if (isPasswordRecovery) {
      setPage('reset-password');
      return;
    }

    if (!user && !PUBLIC_PAGES.includes(page)) {
      setPage('login');
      return;
    }

    if (user && (page === 'login' || page === 'register' || page === 'forgot-password')) {
      setPage('dashboard');
    }
  }, [authLoading, user, page, isPasswordRecovery]);

  const handleNavigate = useCallback(
    (targetPage: AppPage, projectId?: string) => {
      if (!user && !PUBLIC_PAGES.includes(targetPage)) {
        setPage('login');
        return;
      }
      if (projectId) {
        setSelectedProjectId(projectId);
      }
      setPage(targetPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user]
  );

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F5F2] text-[#3B2116] gap-3">
        <Loader2 className="w-7 h-7 animate-spin" />
        <p className="text-sm font-medium">A carregar Pro Finance...</p>
      </div>
    );
  }

  let content = null;

  if (page === 'home') {
    content = <HomePage onNavigate={handleNavigate} />;
  } else if (page === 'login') {
    content = <LoginPage onNavigate={handleNavigate} />;
  } else if (page === 'register') {
    content = <RegisterPage onNavigate={handleNavigate} />;
  } else if (page === 'forgot-password') {
    content = <ForgotPasswordPage onNavigate={handleNavigate} />;
  } else if (page === 'reset-password') {
    content = <ResetPasswordPage onNavigate={handleNavigate} />;
  } else if (user) {
    const selectedProject = projects.find((p) => p.id === selectedProjectId);

    content = (
      <DashboardLayout
        activePage={page}
        onNavigate={handleNavigate}
        projects={projects}
        transactions={transactions}
      >
        {page === 'dashboard' && (
          <DashboardPage
            projects={projects}
            transactions={transactions}
            loading={dataLoading}
            onNavigate={handleNavigate}
          />
        )}
        {page === 'projects' && (
          <ProjectsPage
            projects={projects}
            transactions={transactions}
            onReload={loadWorkspaceData}
            onNavigate={handleNavigate}
            onNotify={notify}
          />
        )}
        {page === 'project-detail' && (
          <ProjectDetailPage
            project={selectedProject}
            transactions={transactions}
            documents={documents}
            onNavigate={handleNavigate}
            onNotify={notify}
          />
        )}
        {page === 'revenues' && (
          <TransactionTypePage
            mode="receita"
            projects={projects}
            categories={categories}
            transactions={transactions}
            onReload={loadWorkspaceData}
            onNotify={notify}
          />
        )}
        {page === 'expenses' && (
          <TransactionTypePage
            mode="despesa"
            projects={projects}
            categories={categories}
            transactions={transactions}
            onReload={loadWorkspaceData}
            onNotify={notify}
          />
        )}
        {page === 'transactions' && (
          <TransactionsHistoryPage
            projects={projects}
            categories={categories}
            transactions={transactions}
          />
        )}
        {page === 'categories' && (
          <CategoriesPage
            categories={categories}
            transactions={transactions}
            onReload={loadWorkspaceData}
            onNotify={notify}
          />
        )}
        {page === 'reports' && (
          <ReportsPage
            projects={projects}
            categories={categories}
            transactions={transactions}
            onNotify={notify}
          />
        )}
        {page === 'documents' && (
          <DocumentsPage
            projects={projects}
            documents={documents}
            onReload={loadWorkspaceData}
            onNotify={notify}
          />
        )}
        {page === 'profile' && <ProfilePage onNotify={notify} />}
        {page === 'settings' && <SettingsPage onNotify={notify} />}
      </DashboardLayout>
    );
  } else {
    content = <LoginPage onNavigate={handleNavigate} />;
  }

  return (
    <>
      {content}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ProFinanceApp />
    </AuthProvider>
  );
}
