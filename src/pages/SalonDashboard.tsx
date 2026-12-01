import { useState, useEffect, useCallback } from 'react';
import { supabase, PRODUCT_NAMES, LOYALTY_THRESHOLD, type Salon, type Consumption, type Distribution, type Client } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import SalesTracker from '@/components/salon/SalesTracker';
import SaleProductReceiptsCard from '@/components/salon/SaleProductReceiptsCard';
import SalonOrdering from '@/components/salon/SalonOrdering';
import ClientLoyaltyCard from '@/components/salon/ClientLoyaltyCard';
import {
  FlaskConical, LogOut, Droplets, Package, Plus, Loader2, Calendar,
  CheckCircle2, Clock,
} from 'lucide-react';

export default function SalonDashboard() {
  const { profile, signOut } = useAuth();
  const [salon, setSalon] = useState<Salon | null>(null);
  const [consumptions, setConsumptions] = useState<Consumption[]>([]);
  const [distributions, setDistributions] = useState<Distribution[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [totalDistributedMl, setTotalDistributedMl] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [amountMl, setAmountMl] = useState('');
  const [clientName, setClientName] = useState('');
  const [responsibleName, setResponsibleName] = useState('');
  const [productName, setProductName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'today' | 'month' | 'all'>('all');

  const loadData = useCallback(async () => {
    if (!profile?.salon_id) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const { data: salonData } = await supabase
      .from('salons')
      .select('*')
      .eq('id', profile.salon_id)
      .maybeSingle();
    setSalon(salonData as Salon | null);

    const { data: distData } = await supabase
      .from('distributions')
      .select('*')
      .eq('salon_id', profile.salon_id)
      .order('distributed_at', { ascending: false });
    setDistributions((distData as Distribution[]) || []);
    setTotalDistributedMl((distData || []).reduce((sum, d) => sum + d.bottles * 1000, 0));

    const { data: consData } = await supabase
      .from('consumptions')
      .select('*')
      .eq('salon_id', profile.salon_id)
      .order('consumed_at', { ascending: false });
    setConsumptions((consData as Consumption[]) || []);

    const { data: clientsData } = await supabase
      .from('clients')
      .select('*')
      .eq('salon_id', profile.salon_id)
      .order('name');
    setClients((clientsData as Client[]) || []);
    setLoading(false);
  }, [profile?.salon_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalConsumedMl = consumptions.reduce((s, c) => s + c.amount_ml, 0);
  const stockMl = totalDistributedMl - totalConsumedMl;

  const stockForProduct = (name: string) =>
    distributions.filter((d) => d.product_name === name).reduce((s, d) => s + d.bottles * 1000, 0) -
    consumptions.filter((c) => c.product_name === name).reduce((s, c) => s + c.amount_ml, 0);

  const handleAddConsumption = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const ml = parseInt(amountMl);
    if (!productName) { setError('Veuillez choisir la bouteille utilisée'); return; }
    if (ml <= 0) { setError('La quantité doit être positive'); return; }
    const productStock = stockForProduct(productName);
    if (ml > productStock) { setError(`Stock insuffisant pour ${productName}. Stock actuel: ${productStock} ml`); return; }

    if (!clientName.trim()) { setError('Veuillez saisir le nom du client'); return; }
    if (!responsibleName.trim()) { setError('Veuillez saisir le nom du responsable du salon'); return; }

    setSaving(true);
    const { data: userData } = await supabase.auth.getUser();
    const { error: insertError } = await supabase.from('consumptions').insert({
      salon_id: profile?.salon_id,
      amount_ml: ml,
      product_name: productName,
      recorded_by: userData.user?.id ?? null,
      client_name: clientName.trim(),
      responsible_name: responsibleName.trim(),
    });
    setSaving(false);

    if (insertError) {
      setError(insertError.message);
    } else {
      setAmountMl('');
      setClientName('');
      setResponsibleName('');
      setProductName('');
      setShowForm(false);
      loadData();
    }
  };

  const handleConfirmReceipt = async (distId: string) => {
    const fullName = `${profile?.first_name ?? ''} ${profile?.last_name ?? ''}`.trim();
    const { error: updateError } = await supabase
      .from('distributions')
      .update({ received: true, received_by_name: fullName, received_at: new Date().toISOString() })
      .eq('id', distId);
    if (updateError) {
      setError(updateError.message);
    } else {
      loadData();
    }
  };

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const filteredConsumptions = consumptions.filter((c) => {
    const t = new Date(c.consumed_at).getTime();
    if (filter === 'today') return t >= startToday;
    if (filter === 'month') return t >= startMonth;
    return true;
  });

  const todayConsumedMl = consumptions
    .filter((c) => new Date(c.consumed_at).getTime() >= startToday)
    .reduce((s, c) => s + c.amount_ml, 0);
  const monthConsumedMl = consumptions
    .filter((c) => new Date(c.consumed_at).getTime() >= startMonth)
    .reduce((s, c) => s + c.amount_ml, 0);

  const fmtL = (ml: number) => (ml / 1000).toFixed(2);

  const clientSummary = (() => {
    const map = new Map<string, { client_name: string; sessions: number; total_ml: number }>();
    for (const c of filteredConsumptions) {
      if (c.client_name === 'Client inconnu') continue;
      const existing = map.get(c.client_name);
      if (existing) {
        existing.sessions += 1;
        existing.total_ml += c.amount_ml;
      } else {
        map.set(c.client_name, { client_name: c.client_name, sessions: 1, total_ml: c.amount_ml });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.total_ml - a.total_ml);
  })();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center">
                <FlaskConical className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900">{salon?.name ?? 'Salon'}</h1>
                <p className="text-xs text-slate-500">
                  {profile?.first_name} {profile?.last_name}
                </p>
              </div>
            </div>
            <button
              onClick={signOut}
              className="flex items-center gap-2 text-sm text-slate-600 hover:text-red-600 transition px-3 py-2 rounded-lg hover:bg-slate-100"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:block">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
          </div>
        ) : !profile?.salon_id ? (
          <div className="text-center py-20">
            <p className="text-slate-500">Aucun salon n'est attribué à votre compte. Contactez l'administrateur.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard icon={Package} label="Distribué" value={`${fmtL(totalDistributedMl)} L`} sub={`${Math.floor(totalDistributedMl / 1000)} bouteille(s)`} color="blue" />
              <StatCard icon={Droplets} label="Consommé" value={`${fmtL(totalConsumedMl)} L`} sub={`${totalConsumedMl} ml`} color="amber" />
              <StatCard icon={FlaskConical} label="Stock restant" value={`${fmtL(stockMl)} L`} sub={`${stockMl} ml`} color={stockMl < 500 ? 'red' : 'emerald'} />
              <StatCard icon={Calendar} label="Aujourd'hui" value={`${todayConsumedMl} ml`} sub={`${fmtL(monthConsumedMl)} L ce mois`} color="slate" />
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h3 className="font-semibold text-slate-900">Stock par bouteille</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {PRODUCT_NAMES.map((name) => (
                  <div key={name} className="px-5 py-3 flex items-center justify-between text-sm">
                    <span className="text-slate-700">{name}</span>
                    <span className="font-semibold text-slate-900">{stockForProduct(name)} ml</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Add consumption */}
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-900">Enregistrer une consommation</h3>
                <button
                  onClick={() => setShowForm(!showForm)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition ${
                    showForm ? 'bg-slate-100 text-slate-600' : 'bg-amber-500 hover:bg-amber-400 text-slate-900'
                  }`}
                >
                  {showForm ? 'Annuler' : <><Plus className="w-4 h-4" /> Nouvelle</>}
                </button>
              </div>

              {showForm && (
                <form onSubmit={handleAddConsumption} className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Nom du client
                    </label>
                    <input
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      required
                      autoFocus
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition"
                      placeholder="Ex: Sophie Martin"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Nom du responsable du salon
                    </label>
                    <input
                      type="text"
                      value={responsibleName}
                      onChange={(e) => setResponsibleName(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition"
                      placeholder="Ex: Karim Bensalem"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Bouteille utilisée
                    </label>
                    <select
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition bg-white"
                    >
                      <option value="">Sélectionner une bouteille</option>
                      {PRODUCT_NAMES.map((p) => (<option key={p} value={p}>{p}</option>))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Quantité consommée (en ml)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={stockMl}
                      value={amountMl}
                      onChange={(e) => setAmountMl(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition"
                      placeholder="Ex: 50"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      {productName ? `Stock de ${productName} : ${stockForProduct(productName)} ml` : 'Choisissez une bouteille pour voir son stock'}
                    </p>
                  </div>
                  {error && <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg transition text-sm"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    Enregistrer
                  </button>
                </form>
              )}
            </div>

            {/* Consumption history */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">Historique des consommations</h3>
                <div className="flex gap-1">
                  {(['today', 'month', 'all'] as const).map((f) => (
                    <button key={f} onClick={() => setFilter(f)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                        filter === f ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
                      }`}>
                      {f === 'today' ? "Aujourd'hui" : f === 'month' ? 'Ce mois' : 'Tout'}
                    </button>
                  ))}
                </div>
              </div>
              {filteredConsumptions.length === 0 ? (
                <p className="text-center text-slate-400 py-12">Aucune consommation enregistrée</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="text-left px-5 py-3 font-medium">Client</th>
                        <th className="text-left px-5 py-3 font-medium">Responsable</th>
                        <th className="text-left px-5 py-3 font-medium">Bouteille</th>
                        <th className="text-left px-5 py-3 font-medium">Date</th>
                        <th className="text-left px-5 py-3 font-medium">Heure</th>
                        <th className="text-left px-5 py-3 font-medium">Quantité</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredConsumptions.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50 transition">
                          <td className="px-5 py-3 font-medium text-slate-900">
                            {c.client_name}
                          </td>
                          <td className="px-5 py-3 text-slate-700">{c.responsible_name ?? <span className="text-slate-400">—</span>}</td>
                          <td className="px-5 py-3 text-slate-700">{c.product_name ?? <span className="text-slate-400">—</span>}</td>
                          <td className="px-5 py-3 text-slate-700">
                            {new Date(c.consumed_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="px-5 py-3 text-slate-600">
                            {new Date(c.consumed_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="px-5 py-3">
                            <span className="inline-flex items-center gap-2 font-medium text-slate-900">
                              <Droplets className="w-3.5 h-3.5 text-amber-600" />
                              {c.amount_ml} ml
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 border-t border-slate-200">
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-700" colSpan={5}>Total ({filteredConsumptions.length})</td>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          {filteredConsumptions.reduce((s, c) => s + c.amount_ml, 0)} ml
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>

            {/* Per-client consumption summary */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">Consommation par client</h3>
                <span className="text-xs text-slate-500">{clientSummary.length} client(s)</span>
              </div>
              {clientSummary.length === 0 ? (
                <p className="text-center text-slate-400 py-12">Aucune donnée client</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="text-left px-5 py-3 font-medium">Client</th>
                        <th className="text-left px-5 py-3 font-medium">Sessions</th>
                        <th className="text-left px-5 py-3 font-medium">Total consommé</th>
                        <th className="text-left px-5 py-3 font-medium">Équivalent bouteilles</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {clientSummary.map((cs) => (
                        <tr key={cs.client_name} className="hover:bg-slate-50 transition">
                          <td className="px-5 py-3 font-medium text-slate-900">{cs.client_name}</td>
                          <td className="px-5 py-3 text-slate-700">{cs.sessions}</td>
                          <td className="px-5 py-3">
                            <span className="inline-flex items-center gap-2 font-medium text-slate-900">
                              <Droplets className="w-3.5 h-3.5 text-amber-600" />
                              {cs.total_ml} ml
                            </span>
                          </td>
                          <td className="px-5 py-3 text-slate-600">{fmtL(cs.total_ml)} L</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 border-t border-slate-200">
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-700">Total</td>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          {clientSummary.reduce((s, c) => s + c.sessions, 0)}
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          {clientSummary.reduce((s, c) => s + c.total_ml, 0)} ml
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          {fmtL(clientSummary.reduce((s, c) => s + c.total_ml, 0))} L
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>

            {/* Retail product sales */}
            <SalesTracker salonId={profile.salon_id} />

            <SalonOrdering salonId={profile.salon_id} salonName={salon?.name ?? ''} />

            <ClientLoyaltyCard
              salonId={profile.salon_id}
              clients={clients}
              consumptions={consumptions}
              onChange={loadData}
            />

            <SaleProductReceiptsCard salonId={profile.salon_id} />

            {/* Distributions received — table */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">Produits reçus</h3>
                <span className="text-xs text-slate-500">{distributions.length} commande(s)</span>
              </div>
              {distributions.length === 0 ? (
                <p className="text-center text-slate-400 py-12">Aucune distribution reçue</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="text-left px-5 py-3 font-medium">Produit</th>
                        <th className="text-left px-5 py-3 font-medium">Bouteilles</th>
                        <th className="text-left px-5 py-3 font-medium">Volume</th>
                        <th className="text-left px-5 py-3 font-medium">Date de distribution</th>
                        <th className="text-left px-5 py-3 font-medium">Date de réception</th>
                        <th className="text-left px-5 py-3 font-medium">Reçu par</th>
                        <th className="text-right px-5 py-3 font-medium">Statut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {distributions.map((d) => (
                        <tr key={d.id} className="hover:bg-slate-50 transition">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center shrink-0">
                                <Package className="w-3.5 h-3.5" />
                              </div>
                              <span className="font-medium text-slate-900">{d.product_name}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-slate-700">{d.bottles}</td>
                          <td className="px-5 py-3 text-slate-700">{(d.bottles * 1000).toLocaleString('fr-FR')} ml</td>
                          <td className="px-5 py-3 text-slate-600">
                            {new Date(d.distribution_date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="px-5 py-3 text-slate-600">
                            {d.received_at
                              ? new Date(d.received_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
                              : <span className="text-slate-400">—</span>}
                          </td>
                          <td className="px-5 py-3 text-slate-700">
                            {d.received_by_name
                              ? <span className="font-medium">{d.received_by_name}</span>
                              : <span className="text-slate-400">—</span>}
                          </td>
                          <td className="px-5 py-3 text-right">
                          {d.received ? (
                              <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Confirmé
                              </span>
                            ) : (
                              <button
                                onClick={() => handleConfirmReceipt(d.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 text-xs font-semibold rounded-lg transition whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Confirmer
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 border-t border-slate-200">
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-700">Total</td>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          {distributions.reduce((s, d) => s + d.bottles, 0)}
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          {(distributions.reduce((s, d) => s + d.bottles, 0) * 1000).toLocaleString('fr-FR')} ml
                        </td>
                        <td className="px-5 py-3"></td>
                        <td className="px-5 py-3"></td>
                        <td className="px-5 py-3"></td>
                        <td className="px-5 py-3"></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, color }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
  color: 'blue' | 'amber' | 'emerald' | 'red' | 'slate';
}) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
    slate: 'bg-slate-100 text-slate-600',
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${colors[color]}`}>
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-xl font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500 mt-0.5">{label}</p>
      <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
    </div>
  );
}
