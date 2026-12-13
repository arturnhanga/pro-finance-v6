import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { AppPage } from './financeTypes';
import { AuthLayout } from './AuthLayout';
import { signUp } from './authService';

interface RegisterPageProps {
  onNavigate: (page: AppPage) => void;
}

export function RegisterPage({ onNavigate }: RegisterPageProps) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!nome.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Todos os campos são obrigatórios.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError('Introduza um endereço de email válido.');
      return;
    }

    if (password.length < 8) {
      setError('A palavra-passe deve ter pelo menos 8 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As palavras-passe não coincidem.');
      return;
    }

    if (!acceptTerms) {
      setError('Deve aceitar os termos de utilização para criar a conta.');
      return;
    }

    setLoading(true);
    try {
      const result = await signUp(nome, email, password);
      if (result.session) {
        onNavigate('dashboard');
      } else {
        setConfirmationMessage(
          `Conta criada com sucesso para ${email.trim()}. Verifique a sua caixa de entrada e clique no link de confirmação enviado pelo Supabase para ativar o acesso.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar a conta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Criar Conta no Pro Finance"
      subtitle="Comece gratuitamente a organizar os orçamentos e finanças dos seus projetos."
      onNavigate={onNavigate}
    >
      {confirmationMessage ? (
        <div className="space-y-5 py-2">
          <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#3B2116]">Confirme o seu email</h2>
            <p className="text-sm text-[#77716C] leading-relaxed">{confirmationMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors"
          >
            Ir para Iniciar Sessão
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Nome completo
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Artur Nhanga"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white transition-colors"
              required
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@exemplo.com"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white transition-colors"
              required
            />
          </div>

          <div>
            <label htmlFor="reg-pass" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Palavra-passe (mínimo 8 caracteres)
            </label>
            <div className="relative">
              <input
                id="reg-pass"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                className="w-full pl-3.5 pr-11 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white transition-colors"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#77716C] hover:text-[#29231F]"
                aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Confirmar palavra-passe
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repita a palavra-passe"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white transition-colors"
              required
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#29231F] cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#70452D] rounded border-[#E6DFD7] shrink-0"
            />
            <span className="leading-relaxed text-[#77716C]">
              Li e aceito os termos de utilização gratuitos do Pro Finance e compreendo que os meus
              dados financeiros são privados e protegidos na minha conta.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'A criar conta...' : 'Criar Conta'}</span>
          </button>

          <p className="text-center text-xs text-[#77716C] pt-2">
            Já tem conta?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-semibold text-[#70452D] hover:text-[#3B2116] hover:underline"
            >
              Entrar
            </button>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
