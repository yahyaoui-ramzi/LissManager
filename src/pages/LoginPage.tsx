import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { FlaskConical, LogIn, UserPlus, Loader2, Eye, EyeOff, Store, Shield, Mail } from 'lucide-react';

type Mode = 'admin_login' | 'salon_login' | 'admin_signup' | 'admin_forgot';

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('admin_login');
  const [adminExists, setAdminExists] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    supabase.rpc('admin_exists').then(({ data, error: rpcError }) => {
      setAdminExists(rpcError ? true : data === true);
    });
  }, []);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError('');
    setInfo('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    try {
      if (mode === 'admin_login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      } else if (mode === 'salon_login') {
        const fakeEmail = `${login.toLowerCase().trim()}@salon.lissapp`;
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: fakeEmail,
          password,
        });
        if (signInError) throw signInError;
      } else if (mode === 'admin_forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (resetError) throw resetError;
        setInfo('Si un compte existe pour cette adresse, un lien de réinitialisation vient d\'être envoyé.');
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { first_name: firstName, last_name: lastName } },
        });
        if (signUpError) throw signUpError;
        if (data.user) {
          setAdminExists(true);
          setInfo('Compte admin créé avec succès. Vous pouvez maintenant vous connecter.');
          setMode('admin_login');
          setPassword('');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const isForgot = mode === 'admin_forgot';
  const showAdminTabs = mode !== 'admin_signup' && mode !== 'admin_forgot';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-amber-500/10 rounded-2xl mb-4">
            <FlaskConical className="w-8 h-8 text-amber-400" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">LissApp</h1>
          <p className="text-slate-400 mt-2 text-sm">Suivi de consommation de kératine</p>
        </div>

        <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6 shadow-2xl">
          {showAdminTabs && (
            <div className="flex gap-1 mb-6 p-1 bg-slate-800/50 rounded-lg">
              <button
                onClick={() => switchMode('admin_login')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-md text-xs font-medium transition-all ${
                  mode === 'admin_login' ? 'bg-amber-500 text-slate-900' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                Admin
              </button>
              <button
                onClick={() => switchMode('salon_login')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-md text-xs font-medium transition-all ${
                  mode === 'salon_login' ? 'bg-amber-500 text-slate-900' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                Salon
              </button>
            </div>
          )}

          {isForgot && (
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-white">Mot de passe oublié</h2>
              <p className="text-sm text-slate-400 mt-1">Saisissez votre email pour recevoir un lien de réinitialisation.</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'admin_signup' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Prénom</label>
                  <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required
                    className="w-full px-3 py-2.5 bg-slate-800/50 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition"
                    placeholder="Prénom" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Nom</label>
                  <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required
                    className="w-full px-3 py-2.5 bg-slate-800/50 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition"
                    placeholder="Nom" />
                </div>
              </div>
            )}

            {mode === 'salon_login' ? (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Identifiant</label>
                <input type="text" value={login} onChange={(e) => setLogin(e.target.value)} required
                  className="w-full px-3 py-2.5 bg-slate-800/50 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition"
                  placeholder="ex: montplaisir" />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                  className="w-full px-3 py-2.5 bg-slate-800/50 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition"
                  placeholder="exemple@email.com" />
              </div>
            )}

            {!isForgot && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Mot de passe</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
                    className="w-full px-3 py-2.5 pr-10 bg-slate-800/50 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition"
                    placeholder="••••••••" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === 'admin_login' && (
                  <div className="text-right mt-2">
                    <button type="button" onClick={() => switchMode('admin_forgot')}
                      className="text-xs text-amber-400 hover:text-amber-300 transition">
                      Mot de passe oublié ?
                    </button>
                  </div>
                )}
              </div>
            )}

            {error && <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg p-3">{error}</div>}
            {info && <div className="text-emerald-400 text-sm bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">{info}</div>}

            <button type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 font-semibold rounded-lg transition-all shadow-lg shadow-amber-500/20">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" />
                : mode === 'admin_signup' ? <><UserPlus className="w-5 h-5" /> Créer le compte admin</>
                : isForgot ? <><Mail className="w-5 h-5" /> Envoyer le lien</>
                : <><LogIn className="w-5 h-5" /> Se connecter</>}
            </button>
          </form>

          {mode === 'admin_login' && adminExists === false && (
            <button
              onClick={() => switchMode('admin_signup')}
              className="w-full mt-4 text-sm text-amber-400 hover:text-amber-300 transition text-center"
            >
              Créer le compte administrateur
            </button>
          )}
          {(mode === 'admin_signup' || isForgot) && (
            <button
              onClick={() => switchMode('admin_login')}
              className="w-full mt-4 text-sm text-slate-400 hover:text-white transition text-center"
            >
              Retour à la connexion
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
