import { useState } from 'react';
import { supabase, type Profile } from '@/lib/supabase';
import { Loader2, Save, X } from 'lucide-react';

export default function SalonAccessEditForm({ account, onSaved, onCancel }: {
  account: Profile;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [login, setLogin] = useState(account.login ?? '');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const loginChanged = login.trim().toLowerCase() !== (account.login ?? '');
    if (!loginChanged && !password) {
      setError('Modifiez l\'identifiant ou saisissez un nouveau mot de passe');
      return;
    }

    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Session expirée, veuillez vous reconnecter');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/update-salon-credentials`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            user_id: account.id,
            login: loginChanged ? login : undefined,
            password: password || undefined,
          }),
        }
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Erreur lors de la modification');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="px-5 py-4 bg-slate-50 border-t border-slate-100 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Identifiant de connexion</label>
          <input type="text" value={login} onChange={(e) => setLogin(e.target.value)}
            className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Nouveau mot de passe</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6}
            placeholder="Laisser vide pour ne pas changer"
            className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition" />
        </div>
      </div>
      {error && <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}
      <div className="flex items-center gap-2">
        <button type="submit" disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg transition text-sm">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Enregistrer
        </button>
        <button type="button" onClick={onCancel}
          className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition text-sm">
          <X className="w-4 h-4" />
          Annuler
        </button>
      </div>
    </form>
  );
}
