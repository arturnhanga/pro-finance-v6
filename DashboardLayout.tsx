import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  BarChart3,
  Bell,
  ChevronDown,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Tags,
  User,
  X,
} from 'lucide-react';
import type { AppPage, Project, Transaction } from './financeTypes';
import { Logo } from './Logo';
import { useAuth } from './AuthContext';
import { calculateFinancialSummary, formatMoney, getBudgetAlertStatus } from './financeUtils';

interface DashboardLayoutProps {
  activePage: AppPage;
  onNavigate: (page: AppPage, projectId?: string) => void;
  projects: Project[];
  transactions: Transaction[];
  children: React.ReactNode;
}

const MENU_ITEMS: { id: AppPage; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'projects', label: 'Meus projetos', icon: FolderKanban },
  { id: 'revenues', label: 'Receitas', icon: ArrowUpCircle },
  { id: 'expenses', label: 'Despesas', icon: ArrowDownCircle },
  { id: 'transactions', label: 'Movimentações', icon: ArrowLeftRight },
  { id: 'categories', label: 'Categorias', icon: Tags },
  { id: 'reports', label: 'Relatórios', icon: BarChart3 },
  { id: 'documents', label: 'Documentos', icon: FileText },
  { id: 'profile', label: 'Meu perfil', icon: User },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

export function DashboardLayout({
  activePage,
  onNavigate,
  projects,
  transactions,
  children,
}: DashboardLayoutProps) {
  const { profile, user, avatarDisplayUrl, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const userName = profile?.nome || (user?.user_metadata?.nome as string) || 'Utilizador';
  const initials = useMemo(() => {
    const parts = userName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
  }, [userName]);

  const todayFormatted = useMemo(() => {
    const str = new Intl.DateTimeFormat('pt-PT', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
    return str.charAt(0).toUpperCase() + str.slice(1);
  }, []);

  const budgetAlerts = useMemo(() => {
    const alerts: {
      projectId: string;
      projectName: string;
      status: 'warning' | 'exceeded';
      percent: number;
      remaining: number;
      currency: string;
    }[] = [];

    for (const p of projects) {
      if (p.estado === 'Arquivado') continue;
      const projectTxs = transactions.filter((t) => t.project_id === p.id);
      const summary = calculateFinancialSummary(p.orcamento, projectTxs);
      const status = getBudgetAlertStatus(p.orcamento, summary.totalDespesas);
      if (status === 'warning' || status === 'exceeded') {
        alerts.push({
          projectId: p.id,
          projectName: p.nome,
          status,
          percent: summary.percentagemConsumida,
          remaining: summary.orcamentoRestante,
          currency: p.moeda,
        });
      }
    }
    return alerts;
  }, [projects, transactions]);

  const handleLogout = async () => {
    await signOut();
    onNavigate('home');
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#3B2116] text-white">
      <div className="h-16 px-6 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNavigate('dashboard');
            setSidebarOpen(false);
          }}
          className="focus-visible:outline-2 focus-visible:outline-white rounded"
        >
          <Logo variant="light" />
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
          aria-label="Fechar menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Menu principal">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            activePage === item.id || (activePage === 'project-detail' && item.id === 'projects');

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#70452D] text-white'
                  : 'text-[#E5D3C3] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 shrink-0">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#E5D3C3] hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sair</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F5F2] text-[#29231F]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="fixed inset-0 bg-[#3B2116]/50" />
          <aside
            className="relative w-72 max-w-[85vw] h-full z-10"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E6DFD7] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#3B2116] hover:bg-[#F7F5F2]"
              aria-label="Abrir menu lateral"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-semibold text-[#3B2116] truncate">
                Olá, {userName}
              </p>
              <p className="text-xs text-[#77716C] truncate hidden sm:block">{todayFormatted}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                className="relative p-2.5 rounded-lg text-[#77716C] hover:text-[#3B2116] hover:bg-[#F7F5F2] transition-colors"
                aria-label="Notificações financeiras"
              >
                <Bell className="w-5 h-5" />
                {budgetAlerts.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-red-700 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {budgetAlerts.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setNotificationsOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white border border-[#E6DFD7] rounded-xl shadow-lg z-20 overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#EFEAE4] flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#3B2116]">Alertas de Orçamento</span>
                      <span className="text-xs text-[#77716C] tabular-nums">
                        {budgetAlerts.length} ativo(s)
                      </span>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#EFEAE4]">
                      {budgetAlerts.length === 0 ? (
                        <div className="p-4 text-xs text-[#77716C] text-center">
                          Todos os projetos ativos estão dentro do orçamento previsto.
                        </div>
                      ) : (
                        budgetAlerts.map((alert) => (
                          <button
                            key={alert.projectId}
                            type="button"
                            onClick={() => {
                              setNotificationsOpen(false);
                              onNavigate('project-detail', alert.projectId);
                            }}
                            className="w-full text-left px-4 py-3 hover:bg-[#F7F5F2] transition-colors flex items-start gap-3"
                          >
                            <AlertTriangle
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                alert.status === 'exceeded' ? 'text-red-700' : 'text-amber-600'
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#29231F] truncate">
                                {alert.projectName}
                              </p>
                              <p className="text-xs text-[#77716C] mt-0.5">
                                {alert.status === 'exceeded'
                                  ? `Orçamento ultrapassado (${alert.percent.toFixed(1)}%).`
                                  : `Aproximou-se do limite (${alert.percent.toFixed(1)}% consumido).`}
                              </p>
                              <p className="text-[11px] font-mono text-[#70452D] mt-0.5 tabular-nums">
                                Restante: {formatMoney(alert.remaining, alert.currency)}
                              </p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2.5 p-1.5 pr-2.5 rounded-lg hover:bg-[#F7F5F2] transition-colors"
              >
                {avatarDisplayUrl ? (
                  <img
                    src={avatarDisplayUrl}
                    alt={userName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-[#E6DFD7]"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#3B2116] text-white text-xs font-semibold flex items-center justify-center">
                    {initials}
                  </div>
                )}
                <span className="hidden sm:inline text-sm font-medium text-[#29231F] max-w-[140px] truncate">
                  {userName}
                </span>
                <ChevronDown className="w-4 h-4 text-[#77716C]" />
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E6DFD7] rounded-xl shadow-lg z-20 py-1.5">
                    <div className="px-4 py-2 border-b border-[#EFEAE4]">
                      <p className="text-xs font-semibold text-[#29231F] truncate">{userName}</p>
                      <p className="text-[11px] text-[#77716C] truncate">
                        {profile?.email || user?.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onNavigate('profile');
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-[#29231F] hover:bg-[#F7F5F2] flex items-center gap-2.5"
                    >
                      <User className="w-4 h-4 text-[#70452D]" />
                      <span>Meu perfil</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onNavigate('settings');
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-[#29231F] hover:bg-[#F7F5F2] flex items-center gap-2.5"
                    >
                      <Settings className="w-4 h-4 text-[#70452D]" />
                      <span>Configurações</span>
                    </button>
                    <div className="my-1 border-t border-[#EFEAE4]" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-700 hover:bg-red-50 flex items-center gap-2.5"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sair</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
