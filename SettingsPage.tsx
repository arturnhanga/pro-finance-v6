import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, Shield } from 'lucide-react';
import { useAuth } from './AuthContext';
import { updatePreferredCurrency, updateUserPassword } from './authService';
import { SUPPORTED_CURRENCIES } from './financeUtils';

interface SettingsPageProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function SettingsPage({ onNotify }: SettingsPageProps) {
  const { user, profile, refreshProfile } = useAuth();

  const [currency, setCurrency] = useState(
    (user?.user_metadata?.moeda_preferida as string) || profile?.moeda_preferida || 'AOA'
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingPrefs(true);
    try {
      await updatePreferredCurrency(currency);
      await refreshProfile();
      onNotify('success', `Moeda preferencial atualizada para ${currency}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao atualizar preferências.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      onNotify('error', 'A nova palavra-passe deve ter pelo menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      onNotify('error', 'As palavras-passe não coincidem.');
      return;
    }

    setSavingPassword(true);
    try {
      await updateUserPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      onNotify('success', 'Palavra-passe atualizada com segurança.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao alterar palavra-passe.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold text-[#3B2116] tracking-tight">Configurações</h1>
        <p className="text-sm text-[#77716C] mt-0.5">
          Defina a sua moeda preferencial e gerencie a segurança da conta.
        </p>
      </div>

      <div className="bg-white border border-[#E6DFD7] rounded-xl p-6 sm:p-8 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#3B2116]">Moeda Preferencial</h2>
          <p className="text-xs text-[#77716C] mt-0.5">
            Utilizada por omissão ao criar novos projetos. Cada projeto mantém a sua própria moeda
            sem misturar valores diferentes nos cálculos.
          </p>
        </div>

        <form onSubmit={handleSavePreferences} className="space-y-4">
          <div>
            <label htmlFor="pref-curr" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Moeda padrão
            </label>
            <select
              id="pref-curr"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={savingPrefs}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors disabled:opacity-60"
          >
            {savingPrefs && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{savingPrefs ? 'A guardar...' : 'Atualizar Preferências'}</span>
          </button>
        </form>
      </div>

      <div className="bg-white border border-[#E6DFD7] rounded-xl p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-[#70452D] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-[#3B2116]">Alterar Palavra-passe</h2>
            <p className="text-xs text-[#77716C] mt-0.5">
              A alteração é processada diretamente pelo fluxo seguro do Supabase Authentication.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label htmlFor="set-new-pass" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Nova palavra-passe (mínimo 8 caracteres)
            </label>
            <div className="relative">
              <input
                id="set-new-pass"
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-3.5 pr-11 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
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
            <label htmlFor="set-confirm-pass" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Confirmar nova palavra-passe
            </label>
            <input
              id="set-confirm-pass"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repita a nova palavra-passe"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              required
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#3B2116] hover:bg-[#70452D] rounded-lg transition-colors disabled:opacity-60"
          >
            {savingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{savingPassword ? 'A atualizar...' : 'Alterar Palavra-passe'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
