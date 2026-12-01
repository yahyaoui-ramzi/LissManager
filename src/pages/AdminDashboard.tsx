import { useState, useEffect, useCallback } from 'react';
import { supabase, type Salon, type Profile, type SalonWithStats, type Distribution, type Consumption, PRODUCT_NAMES } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import MonthlyRecapTab from '@/components/admin/MonthlyRecapTab';
import SalonAccessEditForm from '@/components/admin/SalonAccessEditForm';
import SalesTab from '@/components/admin/SalesTab';
import SaleProductDistributionTab from '@/components/admin/SaleProductDistributionTab';
import ConsumptionsTab from '@/components/admin/ConsumptionsTab';
import ProductStockBreakdown from '@/components/admin/ProductStockBreakdown';
import SalonOrdersTab from '@/components/admin/SalonOrdersTab';
import {
  FlaskConical, LogOut, Package, TrendingDown, Droplets, Users, Plus, Trash2,
  Loader2, Store, Calendar, X, UserCheck, CheckCircle2, Clock, ShoppingBag,
  ShoppingCart, AlertTriangle,
} from 'lucide-react';

type Tab = 'overview' | 'orders' | 'distributions' | 'consumptions' | 'sale_distributions' | 'managers' | 'history' | 'recap' | 'sales';

export default function AdminDashboard() {
  const { profile, signOut } = useAuth();
  const [tab, setTab] = useState<Tab>('overview');
  const [salons, setSalons] = useState<SalonWithStats[]>([]);
  const [managers, setManagers] = useState<Profile[]>([]);
  const [distributions, setDistributions] = useState<Distribution[]>([]);
  const [consumptions, setConsumptions] = useState<Consumption[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [{ data: salonsData }, { data: managersData }] = await Promise.all([
      supabase.from('salons').select('*').order('name'),
      supabase.from('profiles').select('*').order('created_at'),
    ]);

    if (salonsData) {
      const salonIds = salonsData.map((s) => s.id);
      const [{ data: distData }, { data: consData }] = await Promise.all([
        supabase.from('distributions').select('*').in('salon_id', salonIds).order('distribution_date', { ascending: false }),
        supabase.from('consumptions').select('*').in('salon_id', salonIds),
      ]);

      setDistributions((distData as Distribution[]) || []);
      setConsumptions((consData as Consumption[]) || []);

      const stats = salonsData.map((s) => {
        const dist = (distData || []).filter((d) => d.salon_id === s.id);
        const cons = (consData || []).filter((c) => c.salon_id === s.id);
        const totalDistributedMl = dist.reduce((sum, d) => sum + d.bottles * 1000, 0);
        const totalConsumedMl = cons.reduce((sum, c) => sum + c.amount_ml, 0);
        return {
          ...s,
          total_distributed_ml: totalDistributedMl,
          total_consumed_ml: totalConsumedMl,
          stock_ml: totalDistributedMl - totalConsumedMl,
          bottles_distributed: dist.reduce((sum, d) => sum + d.bottles, 0),
        };
      });
      setSalons(stats);
    }

    if (managersData) setManagers(managersData as Profile[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalDistributed = salons.reduce((s, x) => s + x.total_distributed_ml, 0);
  const totalConsumed = salons.reduce((s, x) => s + x.total_consumed_ml, 0);
  const totalStock = salons.reduce((s, x) => s + x.stock_ml, 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center">
                <FlaskConical className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900">LissApp</h1>
                <p className="text-xs text-slate-500">Tableau de bord administrateur</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-600 hidden sm:block">
                {profile?.first_name} {profile?.last_name}
              </span>
              <button onClick={signOut}
                className="flex items-center gap-2 text-sm text-slate-600 hover:text-red-600 transition px-3 py-2 rounded-lg hover:bg-slate-100">
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:block">Déconnexion</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {([
            ['overview', 'Vue d\'ensemble', TrendingDown],
            ['orders', 'Commandes', ShoppingCart],
            ['distributions', 'Distributions', Package],
            ['consumptions', 'Consommations', Droplets],
            ['sale_distributions', 'Produits de vente', ShoppingBag],
            ['managers', 'Responsables', Users],
            ['history', 'Historique', Calendar],
            ['recap', 'Récap mensuel', Calendar],
            ['sales', 'Ventes', ShoppingBag],
          ] as const).map(([key, label, Icon]) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition whitespace-nowrap ${
                tab === key ? 'border-amber-500 text-amber-600' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}>
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
          </div>
        ) : (
          <>
            {tab === 'overview' && <OverviewTab salons={salons} totalDistributed={totalDistributed} totalConsumed={totalConsumed} totalStock={totalStock} distributions={distributions} consumptions={consumptions} />}
            {tab === 'orders' && <SalonOrdersTab salons={salons} />}
            {tab === 'consumptions' && <ConsumptionsTab salons={salons} consumptions={consumptions} onChange={loadData} />}
            {tab === 'distributions' && <DistributionsTab salons={salons} distributions={distributions} onChange={loadData} />}
            {tab === 'sale_distributions' && <SaleProductDistributionTab salons={salons} />}
            {tab === 'managers' && <ManagersTab salons={salons} managers={managers} onChange={loadData} />}
            {tab === 'history' && <HistoryTab salons={salons} />}
            {tab === 'recap' && <MonthlyRecapTab salons={salons} />}
            {tab === 'sales' && <SalesTab salons={salons} />}
          </>
        )}
      </main>
    </div>
  );
}

// ─── Overview Tab ───
function OverviewTab({ salons, totalDistributed, totalConsumed, totalStock, distributions, consumptions }: {
  salons: SalonWithStats[];
  totalDistributed: number;
  totalConsumed: number;
  totalStock: number;
  distributions: Distribution[];
  consumptions: Consumption[];
}) {
  const fmtL = (ml: number) => (ml / 1000).toFixed(2);
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-500 capitalize">{today}</p>
        <h2 className="text-2xl font-bold text-slate-900 mt-1">Vue d'ensemble</h2>
      </div>
      <LowStockAlert salons={salons} distributions={distributions} consumptions={consumptions} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={Package} label="Total distribué" value={`${fmtL(totalDistributed)} L`} color="blue" />
        <StatCard icon={Droplets} label="Total consommé" value={`${fmtL(totalConsumed)} L`} color="amber" />
        <StatCard icon={FlaskConical} label="Stock restant" value={`${fmtL(totalStock)} L`} color="emerald" />
      </div>
      <ProductStockBreakdown distributions={distributions} consumptions={consumptions} />
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-semibold text-slate-900">Consommation par salon</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {salons.map((s) => {
            const pct = s.total_distributed_ml > 0 ? Math.round((s.total_consumed_ml / s.total_distributed_ml) * 100) : 0;
            return (
              <div key={s.id} className="px-5 py-4 hover:bg-slate-50 transition">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center">
                      <Store className="w-4 h-4 text-slate-600" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900 text-sm">{s.name}</p>
                      <p className="text-xs text-slate-500">{s.bottles_distributed} bouteilles · {fmtL(s.stock_ml)} L restant</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900">{fmtL(s.total_consumed_ml)} L</p>
                    <p className="text-xs text-slate-500">{pct}% consommé</p>
                  </div>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Low stock alert ───
function LowStockAlert({ salons, distributions, consumptions }: {
  salons: SalonWithStats[];
  distributions: Distribution[];
  consumptions: Consumption[];
}) {
  const fmtL = (ml: number) => (ml / 1000).toFixed(2);
  const LOW_ML = 500;

  const alerts = salons.flatMap((s) =>
    PRODUCT_NAMES.map((name) => {
      const distributedMl = distributions
        .filter((d) => d.salon_id === s.id && d.product_name === name)
        .reduce((sum, d) => sum + d.bottles * 1000, 0);
      const consumedMl = consumptions
        .filter((c) => c.salon_id === s.id && c.product_name === name)
        .reduce((sum, c) => sum + c.amount_ml, 0);
      const remainingMl = distributedMl - consumedMl;
      return { salon: s.name, product: name, remainingMl };
    })
  ).filter((a) => a.remainingMl < LOW_ML)
   .sort((a, b) => a.remainingMl - b.remainingMl);

  if (alerts.length === 0) return null;

  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="w-5 h-5 text-red-600" />
        <h3 className="font-semibold text-red-900">
          Alerte stock bas — {alerts.length} produit(s) à recommander
        </h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {alerts.map((a, i) => (
          <div key={i} className="flex items-center justify-between bg-white rounded-lg border border-red-100 px-3 py-2 text-sm">
            <span className="font-medium text-slate-900">{a.salon}</span>
            <span className="text-slate-600 text-right">
              {a.product} · <span className="font-semibold text-red-600">{a.remainingMl <= 0 ? 'Épuisé' : `${fmtL(a.remainingMl)} L restant`}</span>
            </span>
          </div>
        ))}
      </div>
      <p className="text-xs text-red-700 mt-3">
        Un produit est en alerte en dessous de {LOW_ML} ml restants. Les salons peuvent aussi vous envoyer des commandes depuis leur interface.
      </p>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  color: 'blue' | 'amber' | 'emerald';
}) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${colors[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-sm text-slate-500 mt-1">{label}</p>
    </div>
  );
}

// ─── Distributions Tab (table by date + distribute form) ───
function DistributionsTab({ salons, distributions, onChange }: {
  salons: SalonWithStats[];
  distributions: Distribution[];
  onChange: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [selectedSalon, setSelectedSalon] = useState('');
  const [bottles, setBottles] = useState('');
  const [productName, setProductName] = useState('');
  const [distributionDate, setDistributionDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleDistribute = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!selectedSalon || !bottles || !productName) return;
    const n = parseInt(bottles);
    if (n <= 0) { setError('Le nombre de bouteilles doit être positif'); return; }

    setSaving(true);
    const { data: userData } = await supabase.auth.getUser();
    const { error: insertError } = await supabase.from('distributions').insert({
      salon_id: selectedSalon, bottles: n, product_name: productName,
      distribution_date: distributionDate, distributed_by: userData.user?.id ?? null,
    });
    setSaving(false);

    if (insertError) { setError(insertError.message); }
    else {
      setSuccess(`${n} bouteille(s) de ${productName} distribuée(s)`);
      setBottles(''); setShowForm(false);
      onChange();
    }
  };

  const salonName = (id: string) => salons.find((s) => s.id === id)?.name ?? '—';

  const handleDeleteDistribution = async (id: string) => {
    if (!confirm('Supprimer cette distribution ?')) return;
    setError('');
    const { error: delError } = await supabase.from('distributions').delete().eq('id', id);
    if (delError) setError(delError.message);
    else onChange();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Distributions</h2>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold rounded-lg transition text-sm">
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Annuler' : 'Distribuer'}
        </button>
      </div>

      {error && <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}
      {success && <div className="text-emerald-600 text-sm bg-emerald-50 border border-emerald-200 rounded-lg p-3">{success}</div>}

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <form onSubmit={handleDistribute} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Salon</label>
                <select value={selectedSalon} onChange={(e) => setSelectedSalon(e.target.value)} required
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition bg-white">
                  <option value="">Sélectionner un salon</option>
                  {salons.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Produit</label>
                <select value={productName} onChange={(e) => setProductName(e.target.value)} required
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition bg-white">
                  <option value="">Sélectionner un produit</option>
                  {PRODUCT_NAMES.map((p) => (<option key={p} value={p}>{p}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Nombre de bouteilles (1L)</label>
                <input type="number" min="1" value={bottles} onChange={(e) => setBottles(e.target.value)} required
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition"
                  placeholder="Ex: 5" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Date de réception</label>
                <input type="date" value={distributionDate} onChange={(e) => setDistributionDate(e.target.value)} required
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition" />
              </div>
            </div>
            <button type="submit" disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg transition text-sm">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Distribuer
            </button>
          </form>
        </div>
      )}

      {/* Distributions table by date */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-semibold text-slate-900">Produits distribués par date</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Date</th>
                <th className="text-left px-4 py-3 font-medium">Salon</th>
                <th className="text-left px-4 py-3 font-medium">Produit</th>
                <th className="text-right px-4 py-3 font-medium">Bouteilles</th>
                <th className="text-center px-4 py-3 font-medium">Réception</th>
                <th className="text-right px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {distributions.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Aucune distribution</td></tr>
              ) : (
                distributions.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {new Date(d.distribution_date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{salonName(d.salon_id)}</td>
                    <td className="px-4 py-3 text-slate-700">{d.product_name}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{d.bottles}</td>
                    <td className="px-4 py-3 text-center">
                      {d.received ? (
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Reçu
                          </span>
                          {d.received_by_name && (
                            <span className="text-xs text-slate-400">{d.received_by_name}</span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400 text-xs">
                          <Clock className="w-3.5 h-3.5" /> En attente
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDeleteDistribution(d.id)} aria-label="Supprimer la distribution"
                        className="text-slate-300 hover:text-red-500 transition">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Managers Tab (username instead of email) ───
function ManagersTab({ salons, managers, onChange }: {
  salons: Salon[];
  managers: Profile[];
  onChange: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [salonId, setSalonId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess(''); setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Session expirée, veuillez vous reconnecter');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-salon-manager`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({ login, password, salon_id: salonId, first_name: firstName, last_name: lastName }),
        }
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Erreur lors de la création');

      setSuccess('Responsable créé avec succès');
      setShowForm(false);
      setLogin(''); setPassword(''); setFirstName(''); setLastName(''); setSalonId('');
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setSaving(false);
    }
  };

  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const accountFor = (salonId: string) => managers.find((m) => m.salon_id === salonId && m.role !== 'admin');

  const openFormForSalon = (salonIdToCreate: string) => {
    setSalonId(salonIdToCreate);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteManager = async (managerId: string) => {
    if (!confirm('Supprimer ce responsable ?')) return;
    const { error: delError } = await supabase.from('profiles').delete().eq('id', managerId);
    if (delError) setError(delError.message);
    else onChange();
  };

  const salonName = (id: string | null) => salons.find((s) => s.id === id)?.name ?? '—';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Responsables de salon</h2>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold rounded-lg transition text-sm">
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Annuler' : 'Ajouter un responsable'}
        </button>
      </div>

      {error && <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}
      {success && <div className="text-emerald-600 text-sm bg-emerald-50 border border-emerald-200 rounded-lg p-3">{success}</div>}

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Prénom</label>
                <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Nom</label>
                <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Identifiant de connexion</label>
                <input type="text" value={login} onChange={(e) => setLogin(e.target.value)} required
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition"
                  placeholder="ex: montplaisir" />
                <p className="text-xs text-slate-500 mt-1">Le responsable utilisera cet identifiant pour se connecter</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Mot de passe</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Salon attribué</label>
              <select value={salonId} onChange={(e) => setSalonId(e.target.value)} required
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition bg-white">
                <option value="">Sélectionner un salon</option>
                {salons.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
              </select>
            </div>
            <button type="submit" disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg transition text-sm">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserCheck className="w-4 h-4" />}
              Créer le responsable
            </button>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-semibold text-slate-900">Accès des salons</h3>
          <p className="text-xs text-slate-500 mt-0.5">Identifiant que chaque salon utilise pour se connecter</p>
        </div>
        <div className="divide-y divide-slate-100">
          {salons.map((s) => {
            const account = accountFor(s.id);
            const isEditing = account !== undefined && editingUserId === account.id;
            return (
              <div key={s.id}>
                <div className="px-5 py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-900 text-sm">{s.name}</p>
                    <p className="text-xs text-slate-500 font-mono">{account?.login ?? 'Aucun identifiant'}</p>
                  </div>
                  {account ? (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex px-2 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700">Accès actif</span>
                      <button onClick={() => setEditingUserId(isEditing ? null : account.id)}
                        className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition whitespace-nowrap">
                        {isEditing ? 'Fermer' : 'Modifier'}
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => openFormForSalon(s.id)}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 text-xs font-semibold rounded-lg transition whitespace-nowrap">
                      Créer l'accès
                    </button>
                  )}
                </div>
                {isEditing && account && (
                  <SalonAccessEditForm
                    account={account}
                    onCancel={() => setEditingUserId(null)}
                    onSaved={() => { setEditingUserId(null); setSuccess('Identifiant ou mot de passe mis à jour'); onChange(); }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-5 py-3 font-medium">Nom</th>
                <th className="text-left px-5 py-3 font-medium">Identifiant</th>
                <th className="text-left px-5 py-3 font-medium">Rôle</th>
                <th className="text-left px-5 py-3 font-medium">Salon</th>
                <th className="text-right px-5 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {managers.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50 transition">
                  <td className="px-5 py-3 font-medium text-slate-900">{m.first_name} {m.last_name}</td>
                  <td className="px-5 py-3 text-slate-700 font-mono text-xs">{m.login ?? '—'}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex px-2 py-1 rounded-md text-xs font-medium ${
                      m.role === 'admin' ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'
                    }`}>
                      {m.role === 'admin' ? 'Administrateur' : 'Responsable'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-700">{salonName(m.salon_id)}</td>
                  <td className="px-5 py-3 text-right">
                    {m.role !== 'admin' && (
                      <button onClick={() => handleDeleteManager(m.id)} className="text-red-500 hover:text-red-700 transition">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {managers.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-slate-400">Aucun responsable enregistré</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── History Tab ───
function HistoryTab({ salons }: { salons: Salon[] }) {
  const [records, setRecords] = useState<Array<{
    type: 'distribution' | 'consumption';
    salon_name: string;
    amount: string;
    product_name?: string;
    distribution_date?: string;
    date: string;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'today' | 'month'>('all');

  useEffect(() => {
    (async () => {
      setLoading(true);
      const salonIds = salons.map((s) => s.id);
      const [{ data: dist }, { data: cons }] = await Promise.all([
        supabase.from('distributions').select('*').in('salon_id', salonIds).order('distributed_at', { ascending: false }),
        supabase.from('consumptions').select('*').in('salon_id', salonIds).order('consumed_at', { ascending: false }),
      ]);

      const all: Array<{ type: 'distribution' | 'consumption'; salon_name: string; amount: string; product_name?: string; distribution_date?: string; date: string }> = [
        ...(dist || []).map((d) => ({
          type: 'distribution' as const,
          salon_name: salons.find((s) => s.id === d.salon_id)?.name ?? '—',
          amount: `${d.bottles} bouteille(s)`,
          product_name: d.product_name,
          distribution_date: d.distribution_date,
          date: d.distributed_at,
        })),
        ...(cons || []).map((c) => ({
          type: 'consumption' as const,
          salon_name: salons.find((s) => s.id === c.salon_id)?.name ?? '—',
          amount: `${c.amount_ml} ml`,
          date: c.consumed_at,
        })),
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      setRecords(all);
      setLoading(false);
    })();
  }, [salons]);

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const filtered = records.filter((r) => {
    const t = new Date(r.date).getTime();
    if (filter === 'today') return t >= startToday;
    if (filter === 'month') return t >= startMonth;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-2xl font-bold text-slate-900">Historique</h2>
        <div className="flex gap-2">
          {(['all', 'today', 'month'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                filter === f ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}>
              {f === 'all' ? 'Tout' : f === 'today' ? "Aujourd'hui" : 'Ce mois'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-amber-500" /></div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {filtered.length === 0 ? (
            <p className="text-center text-slate-400 py-12">Aucun enregistrement</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((r, i) => (
                <div key={i} className="px-5 py-3 flex items-center justify-between hover:bg-slate-50 transition">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      r.type === 'distribution' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'
                    }`}>
                      {r.type === 'distribution' ? <Package className="w-4 h-4" /> : <Droplets className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{r.salon_name}</p>
                      <p className="text-xs text-slate-500">
                        {r.type === 'distribution'
                          ? <>Distribution · {r.amount}{r.product_name ? ` · ${r.product_name}` : ''}{r.distribution_date ? ` · reçu le ${new Date(r.distribution_date).toLocaleDateString('fr-FR')}` : ''}</>
                          : <>Consommation · {r.amount}</>
                        }
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    {new Date(r.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
