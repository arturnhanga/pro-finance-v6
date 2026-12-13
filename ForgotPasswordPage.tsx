import React, { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import type { AppPage } from './financeTypes';
import { AuthLayout } from './AuthLayout';
import { sendPasswordReset } from './authService';

interface ForgotPasswordPageProps {
  onNavigate: (page: AppPage) => void;
}

export function ForgotPasswordPage({ onNavigate }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError('Introduza um endereço de email válido.');
      return;
    }

    setLoading(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar pedido de recuperação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Recuperar Palavra-passe"
      subtitle="Introduza o seu email para receber um link seguro de redefinição."
      onNavigate={onNavigate}
    >
      {sent ? (
        <div className="space-y-5 py-2">
          <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#3B2116]">Email enviado</h2>
            <p className="text-sm text-[#77716C] leading-relaxed">
              Se existir uma conta associada a <strong className="text-[#29231F]">{email}</strong>,
              receberá um link para definir uma nova palavra-passe.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors"
          >
            Voltar ao Login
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
            <label htmlFor="reset-email" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Email da conta
            </label>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@exemplo.com"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white transition-colors"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'A enviar...' : 'Enviar link de recuperação'}</span>
          </button>

          <p className="text-center text-xs text-[#77716C] pt-2">
            Lembrou-se da palavra-passe?{' '}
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
