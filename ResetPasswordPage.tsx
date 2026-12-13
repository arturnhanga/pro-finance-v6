import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { AppPage } from './financeTypes';
import { AuthLayout } from './AuthLayout';
import { updateUserPassword } from './authService';
import { useAuth } from './AuthContext';

interface ResetPasswordPageProps {
  onNavigate: (page: AppPage) => void;
}

export function ResetPasswordPage({ onNavigate }: ResetPasswordPageProps) {
  const { clearPasswordRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('A nova palavra-passe deve ter pelo menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As palavras-passe não coincidem.');
      return;
    }

    setLoading(true);
    try {
      await updateUserPassword(password);
      setDone(true);
      clearPasswordRecovery();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar a palavra-passe.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Definir Nova Palavra-passe"
      subtitle="Escolha uma nova palavra-passe segura com pelo menos 8 caracteres."
      onNavigate={onNavigate}
    >
      {done ? (
        <div className="space-y-5 py-2">
          <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#3B2116]">Palavra-passe atualizada</h2>
            <p className="text-sm text-[#77716C] leading-relaxed">
              A sua palavra-passe foi alterada com sucesso. Já pode aceder ao seu painel.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors"
          >
            Ir para o Dashboard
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
            <label htmlFor="new-pass" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Nova palavra-passe
            </label>
            <div className="relative">
              <input
                id="new-pass"
                type={showPassword ? 'text' : 'password'}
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
            <label htmlFor="confirm-new-pass" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Confirmar nova palavra-passe
            </label>
            <input
              id="confirm-new-pass"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repita a nova palavra-passe"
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
            <span>{loading ? 'A guardar...' : 'Guardar Nova Palavra-passe'}</span>
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
