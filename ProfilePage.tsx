import React, { useState } from 'react';
import { Camera, Loader2, User } from 'lucide-react';
import { useAuth } from './AuthContext';
import { updateProfile, uploadProfileAvatar } from './authService';
import { formatDatePT } from './financeUtils';

interface ProfilePageProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function ProfilePage({ onNotify }: ProfilePageProps) {
  const { user, profile, avatarDisplayUrl, refreshProfile } = useAuth();

  const [nome, setNome] = useState(
    profile?.nome || (user?.user_metadata?.nome as string) || ''
  );
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!nome.trim()) {
      onNotify('error', 'O nome completo não pode ficar vazio.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile(user.id, { nome: nome.trim() });
      await refreshProfile();
      onNotify('success', 'Nome atualizado com sucesso.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao atualizar perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingPhoto(true);
    try {
      await uploadProfileAvatar(user.id, file);
      await refreshProfile();
      onNotify('success', 'Fotografia de perfil atualizada.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Erro ao carregar fotografia.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold text-[#3B2116] tracking-tight">Meu Perfil</h1>
        <p className="text-sm text-[#77716C] mt-0.5">
          Consulte e atualize os seus dados pessoais no Pro Finance.
        </p>
      </div>

      <div className="bg-white border border-[#E6DFD7] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#EFEAE4]">
          <div className="relative w-20 h-20 rounded-full bg-[#3B2116] text-white flex items-center justify-center overflow-hidden shrink-0">
            {avatarDisplayUrl ? (
              <img
                src={avatarDisplayUrl}
                alt={nome || 'Perfil'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-8 h-8" />
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-[#29231F]">{nome || 'Utilizador'}</h2>
            <p className="text-xs text-[#77716C]">
              Registado em {formatDatePT(profile?.created_at || user?.created_at)}
            </p>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#3B2116] bg-[#F7F5F2] hover:bg-[#EAE4DC] rounded-lg transition-colors cursor-pointer">
              {uploadingPhoto ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Camera className="w-3.5 h-3.5" />
              )}
              <span>{uploadingPhoto ? 'A carregar...' : 'Alterar fotografia'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
                disabled={uploadingPhoto}
              />
            </label>
          </div>
        </div>

        <form onSubmit={handleSaveName} className="space-y-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Nome completo
            </label>
            <input
              id="prof-name"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg focus:outline-none focus:border-[#70452D] focus:bg-white"
              required
            />
          </div>

          <div>
            <label htmlFor="prof-email" className="block text-xs font-medium text-[#29231F] mb-1.5">
              Email
            </label>
            <input
              id="prof-email"
              type="email"
              value={profile?.email || user?.email || ''}
              disabled
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E6DFD7] rounded-lg text-[#77716C] cursor-not-allowed"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#70452D] hover:bg-[#3B2116] rounded-lg transition-colors disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{saving ? 'A guardar...' : 'Guardar Alterações'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
