import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FolderKanban,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import type { AppPage } from './financeTypes';
import { Logo } from './Logo';
import { useAuth } from './AuthContext';
import heroOfficeImg from './hero_office_finance_1797154064836.jpg';
import featurePlanningImg from './feature_project_planning_1797154065200.jpg';
import contactWorkspaceImg from './contact_executive_workspace_1797154067030.jpg';

interface HomePageProps {
  onNavigate: (page: AppPage) => void;
}

const FEATURE_CARDS = [
  {
    number: '01',
    icon: FolderKanban,
    title: 'Acompanhe os seus projetos.',
    description:
      'Organize iniciativas pessoais, empresariais ou organizacionais com orçamento definido, datas e estado de execução.',
  },
  {
    number: '02',
    icon: Wallet,
    title: 'Registe receitas e despesas.',
    description:
      'Classifique entradas e saídas por projeto e categoria com precisão decimal e alertas automáticos de orçamento.',
  },
  {
    number: '03',
    icon: BarChart3,
    title: 'Consulte relatórios financeiros.',
    description:
      'Analise a evolução mensal, compare orçamento versus despesas reais e exporte relatórios completos em PDF e Excel.',
  },
  {
    number: '04',
    icon: ShieldCheck,
    title: 'Segurança e organização dos dados.',
    description:
      'Autenticação segura, isolamento total por utilizador e arquivo privado para faturas, recibos e contratos.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Crie a sua conta.',
    detail: 'Registo gratuito em menos de um minuto, sem planos pagos nem funcionalidades bloqueadas.',
  },
  {
    step: '02',
    title: 'Registe os seus projetos.',
    detail: 'Adicione projetos pessoais, académicos, empresariais ou eventos com prazos e moeda própria.',
  },
  {
    step: '03',
    title: 'Defina o orçamento.',
    detail: 'Estabeleça o teto orçamental inicial para acompanhar continuamente a percentagem consumida.',
  },
  {
    step: '04',
    title: 'Registe receitas e despesas.',
    detail: 'Lance cada movimentação associada ao projeto e categoria para manter o saldo sempre atualizado.',
  },
  {
    step: '05',
    title: 'Consulte os resultados financeiros.',
    detail: 'Visualize gráficos claros, identifique desvios a tempo e exporte documentos sempre que precisar.',
  },
];

export function HomePage({ onNavigate }: HomePageProps) {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSent, setContactSent] = useState(false);

  const handlePrimaryCTA = () => {
    if (user) {
      onNavigate('dashboard');
    } else {
      onNavigate('register');
    }
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) {
      setContactError('Preencha o nome, o email e a mensagem antes de enviar.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(contactEmail.trim())) {
      setContactError('Introduza um endereço de email válido.');
      return;
    }
    setContactSent(true);
  };

  const whatsappText = encodeURIComponent(
    'Olá! Gostaria de obter informações e solicitar o curso completo de utilização do Pro Finance.'
  );
  const whatsappUrl = `https://wa.me/244950786774?text=${whatsappText}`;

  return (
    <div id="inicio" className="min-h-screen flex flex-col bg-[#F7F5F2] text-[#29231F]">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E6DFD7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#inicio"
            className="focus-visible:outline-2 focus-visible:outline-[#70452D] rounded"
          >
            <Logo variant="dark" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#77716C]">
            <a
              href="#inicio"
              className="hover:text-[#3B2116] transition-colors whitespace-nowrap shrink-0"
            >
              Início
            </a>
            <a
              href="#funcionalidades"
              className="hover:text-[#3B2116] transition-colors whitespace-nowrap shrink-0"
            >
              Funcionalidades
            </a>
            <a
              href="#sobre"
              className="hover:text-[#3B2116] transition-colors whitespace-nowrap shrink-0"
            >
              Sobre
            </a>
            <a
              href="#contacto"
              className="hover:text-[#3B2116] transition-colors whitespace-nowrap shrink-0"
            >
              Contacto
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="px-4 py-2 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Aceder ao Painel
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="px-3.5 py-2 text-sm font-medium text-[#3B2116] hover:bg-[#F7F5F2] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Criar Conta
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-[#3B2116] hover:bg-[#F7F5F2]"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E6DFD7] bg-white px-4 py-4 space-y-3">
            <nav className="flex flex-col space-y-2 text-sm font-medium text-[#29231F]">
              <a
                href="#inicio"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-2 rounded hover:bg-[#F7F5F2]"
              >
                Início
              </a>
              <a
                href="#funcionalidades"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-2 rounded hover:bg-[#F7F5F2]"
              >
                Funcionalidades
              </a>
              <a
                href="#sobre"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-2 rounded hover:bg-[#F7F5F2]"
              >
                Sobre
              </a>
              <a
                href="#contacto"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-2 rounded hover:bg-[#F7F5F2]"
              >
                Contacto
              </a>
            </nav>
            <div className="pt-2 border-t border-[#EFEAE4] flex flex-col gap-2">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate('dashboard');
                  }}
                  className="w-full py-2.5 text-sm font-medium text-white bg-[#70452D] rounded-lg"
                >
                  Aceder ao Painel
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('login');
                    }}
                    className="w-full py-2.5 text-sm font-medium text-[#3B2116] bg-[#F7F5F2] rounded-lg"
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('register');
                    }}
                    className="w-full py-2.5 text-sm font-medium text-white bg-[#70452D] rounded-lg"
                  >
                    Criar Conta
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden bg-[#3B2116] text-white">
          <img
            src={heroOfficeImg}
            alt="Equipa profissional a analisar orçamentos de projetos em reunião de trabalho"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(105deg, rgba(59, 33, 22, 0.94) 0%, rgba(59, 33, 22, 0.84) 55%, rgba(112, 69, 45, 0.72) 100%)',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-36">
            <div className="max-w-2xl space-y-6">
              <p className="text-sm font-medium text-[#E5D3C3] tracking-wide">
                Gestão financeira simples e organizada.
              </p>
              <h1
                className="font-semibold tracking-tight text-white leading-[1.12] [text-wrap:balance]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.6rem)' }}
              >
                Bem-vindo ao Pro Finance
              </h1>
              <p className="text-base sm:text-lg text-[#F3ECE6] leading-relaxed max-w-xl">
                Controle os seus projetos, acompanhe as receitas e despesas e tome decisões
                financeiras com mais segurança.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handlePrimaryCTA}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#3B2116] bg-white hover:bg-[#F7F5F2] rounded-lg transition-colors shadow-sm whitespace-nowrap"
                >
                  <span>{user ? 'Ir para o Dashboard' : 'Começar Agora'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#funcionalidades"
                  className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-medium text-white border border-white/40 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
                >
                  Saber Mais
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="funcionalidades" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#3B2116] tracking-tight [text-wrap:balance]">
              Tudo o que precisa para controlar cada projeto com clareza
            </h2>
            <p className="mt-3 text-base text-[#77716C] leading-relaxed">
              Estruturado para simplificar o acompanhamento financeiro sem folhas de cálculo confusas.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.number}
                  className="bg-white border border-[#E6DFD7] rounded-xl p-6 flex flex-col justify-between transition-colors hover:border-[#A77B5A]"
                >
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <div className="w-10 h-10 rounded-lg bg-[#F7F5F2] text-[#70452D] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono text-[#A77B5A] tabular-nums">
                        {card.number}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#29231F] leading-snug mb-2">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[#77716C] leading-relaxed">{card.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="bg-white border-y border-[#E6DFD7] py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-semibold text-[#3B2116] tracking-tight [text-wrap:balance]">
                    Como funciona o Pro Finance
                  </h2>
                  <p className="mt-3 text-sm sm:text-base text-[#77716C] leading-relaxed">
                    Cinco passos diretos desde a criação da conta até à exportação dos seus
                    resultados financeiros.
                  </p>
                </div>

                <div className="relative rounded-xl overflow-hidden border border-[#E6DFD7] bg-[#3B2116] flex-1 min-h-[280px]">
                  <img
                    src={featurePlanningImg}
                    alt="Planeamento financeiro de projetos em mesa de trabalho"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(59,33,22,0.08) 0%, rgba(59,33,22,0.86) 100%)',
                    }}
                  />
                  <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                    <p className="text-sm font-medium leading-relaxed">
                      Cálculos rigorosos: o saldo financeiro e o orçamento restante são
                      atualizados automaticamente após cada lançamento.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-center divide-y divide-[#EFEAE4]">
                {WORKFLOW_STEPS.map((item) => (
                  <div key={item.step} className="py-5 first:pt-0 last:pb-0 flex items-start gap-5">
                    <span className="w-9 h-9 rounded-lg bg-[#3B2116] text-white text-xs font-mono font-medium flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-[#29231F]">{item.title}</h3>
                      <p className="mt-1 text-sm text-[#77716C] leading-relaxed">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="sobre" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-5">
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#3B2116] tracking-tight [text-wrap:balance]">
                Sobre o Pro Finance
              </h2>
              <p className="text-base text-[#29231F] leading-relaxed">
                O Pro Finance foi concebido para pessoas individuais, empreendedores, pequenas
                empresas, organizações, gestores de projetos, estudantes e organizadores de
                eventos que procuram rigor financeiro sem complexidade.
              </p>
              <p className="text-sm sm:text-base text-[#77716C] leading-relaxed">
                É uma plataforma totalmente gratuita, sem assinaturas, planos pagos ou limitações
                de funcionalidades. Todos os utilizadores têm acesso completo à gestão de projetos,
                controlo orçamental, categorias, arquivo privado de documentos e exportação em PDF
                e Excel.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white border border-[#E6DFD7] rounded-xl p-6 sm:p-7 space-y-5">
                <div className="space-y-2">
                  <h3 className="text-base font-semibold text-[#3B2116]">
                    Curso completo de utilização
                  </h3>
                  <p className="text-sm font-medium text-[#29231F] leading-relaxed">
                    Para receber o curso completo de utilização do Pro Finance, entre em contacto
                    com o administrador através do número +244 950 786 774.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Contactar via WhatsApp</span>
                  </a>
                  <a
                    href="tel:+244950786774"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#3B2116] bg-[#F7F5F2] hover:bg-[#EAE4DC] rounded-lg transition-colors whitespace-nowrap tabular-nums"
                  >
                    <Phone className="w-4 h-4" />
                    <span>+244 950 786 774</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="contacto" className="relative overflow-hidden bg-[#3B2116] text-white py-20">
          <img
            src={contactWorkspaceImg}
            alt="Ambiente corporativo minimalista em tons castanhos"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(120deg, rgba(59, 33, 22, 0.94) 0%, rgba(59, 33, 22, 0.88) 60%, rgba(112, 69, 45, 0.84) 100%)',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-6 space-y-6">
                <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight [text-wrap:balance]">
                  Contacto com o Administrador
                </h2>
                <p className="text-base text-[#F3ECE6] leading-relaxed">
                  Precisa de apoio na implementação para a sua empresa ou organização? Fale
                  diretamente com a administração do Pro Finance.
                </p>
                <p className="text-sm text-[#E5D3C3] leading-relaxed">
                  Para receber o curso completo de utilização do Pro Finance, entre em contacto com
                  o administrador através do número +244 950 786 774.
                </p>

                <div className="pt-2">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-[#3B2116] bg-white hover:bg-[#F7F5F2] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Abrir Conversa no WhatsApp</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="bg-white text-[#29231F] rounded-xl p-6 sm:p-8 shadow-lg">
                  {contactSent ? (
                    <div className="py-8 text-center space-y-4">
                      <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-semibold text-[#3B2116]">
                        Mensagem preparada com sucesso
                      </h3>
                      <p className="text-sm text-[#77716C] max-w-md mx-auto">
                        Para resposta imediata do administrador sobre o Pro Finance ou o curso
                        completo, conclua o envio pelo WhatsApp.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <a
                          href={`https://wa.me/244950786774?text=${encodeURIComponent(
                            `Olá! Sou ${contactName} (${contactEmail}). ${contactMessage}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Enviar pelo WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setContactSent(false);
                            setContactName('');
                            setContactEmail('');
                            setContactMessage('');
                          }}
                          className="px-4 py-2.5 text-sm font-medium text-[#77716C] hover:text-[#29231F]"
                        >
                          Nova mensagem
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4">
                      <h3 className="text-lg font-semibold text-[#3B2116]">Enviar mensagem</h3>

                      {contactError && (
                        <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                          {contactError}
                        </div>
                      )}

                      <div>
                        <label htmlFor="contact-name" className="block text-xs font-medium text-[#29231F] mb-1.5">
                          Nome completo
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="O seu nome"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white transition-colors"
                        />
                      </div>

                      <div>
                        <label htmlFor="contact-email" className="block text-xs font-medium text-[#29231F] mb-1.5">
                          Email
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="nome@exemplo.com"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white transition-colors"
                        />
                      </div>

                      <div>
                        <label htmlFor="contact-msg" className="block text-xs font-medium text-[#29231F] mb-1.5">
                          Mensagem
                        </label>
                        <textarea
                          id="contact-msg"
                          rows={3}
                          value={contactMessage}
                          onChange={(e) => setContactMessage(e.target.value)}
                          placeholder="Como podemos ajudar?"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white transition-colors resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors"
                      >
                        Enviar Mensagem
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-[#E6DFD7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Logo variant="dark" />
            <span className="text-xs text-[#77716C] hidden sm:inline">·</span>
            <span className="text-xs text-[#77716C] hidden sm:inline">
              Gestão financeira simples e organizada.
            </span>
          </div>
          <p className="text-xs text-[#77716C] text-center sm:text-right">
            Pro Finance © 2026. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
