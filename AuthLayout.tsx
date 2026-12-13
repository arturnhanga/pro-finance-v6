import React from 'react';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import type { AppPage } from './financeTypes';
import { Logo } from './Logo';
import { isSupabaseConfigured } from './supabaseClient';
import heroOfficeImg from './hero_office_finance_1797154064836.jpg';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  onNavigate: (page: AppPage) => void;
  children: React.ReactNode;
}

export function AuthLayout({ title, subtitle, onNavigate, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F7F5F2]">
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#3B2116] text-white flex-col justify-between p-10 overflow-hidden">
        <img
          src={heroOfficeImg}
          alt="Ambiente corporativo Pro Finance"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(160deg, rgba(59, 33, 22, 0.94) 0%, rgba(112, 69, 45, 0.86) 100%)',
          }}
        />

        <div className="relative z-10">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="focus-visible:outline-2 focus-visible:outline-white rounded"
          >
            <Logo variant="light" />
          </button>
        </div>

        <div className="relative z-10 space-y-4 max-w-md">
          <h2 className="text-2xl font-semibold leading-snug">
            Gestão financeira simples e organizada.
          </h2>
          <p className="text-sm text-[#F3ECE6] leading-relaxed">
            Acompanhe orçamentos, receitas, despesas, documentos e relatórios dos seus projetos num
            único espaço seguro e gratuito.
          </p>
        </div>

        <p className="relative z-10 text-xs text-[#E5D3C3]">
          Pro Finance © 2026. Todos os direitos reservados.
        </p>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#70452D] hover:text-[#3B2116] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar à página inicial</span>
          </button>
          <div className="lg:hidden">
            <Logo variant="dark" />
          </div>
        </div>

        <div className="w-full max-w-md mx-auto my-8 space-y-6">
          <div>
            <h1 className="text-2xl font-semibold text-[#3B2116] tracking-tight">{title}</h1>
            <p className="mt-1.5 text-sm text-[#77716C]">{subtitle}</p>
          </div>

          {!isSupabaseConfigured && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed space-y-1">
                <p className="font-semibold">Configuração do Supabase pendente</p>
                <p>
                  Defina a variável de ambiente{' '}
                  <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">
                    VITE_SUPABASE_PUBLISHABLE_KEY
                  </code>{' '}
                  com a chave pública do projeto{' '}
                  <code className="font-mono">gqzaguqknquypauocsog</code>.
                </p>
              </div>
            </div>
          )}

          <div className="bg-white border border-[#E6DFD7] rounded-xl p-6 sm:p-8 shadow-xs">
            {children}
          </div>
        </div>

        <div className="text-center text-xs text-[#77716C]">
          Aplicativo gratuito · Suporte via{' '}
          <a
            href="https://wa.me/244950786774"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#70452D] hover:underline font-medium"
          >
            WhatsApp (+244 950 786 774)
          </a>
        </div>
      </div>
    </div>
  );
}
