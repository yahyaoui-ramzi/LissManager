import { useState, useEffect, useCallback } from 'react';
import { supabase, SALES_PRODUCT_NAMES, type ProductDistribution, type SalonWithStats } from '@/lib/supabase';
import { Loader2, Plus, X, Trash2, CheckCircle2, Clock, ShoppingBag } from 'lucide-react';

export default function SaleProductDistributionTab({ salons }: { salons: SalonWithStats[] }) {
  const [distributions, setDistributions] = useState<ProductDistribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedSalon, setSelectedSalon] = useState('');
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [distributionDate, setDistributionDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadDistributions = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from('product_distributions')
      .select('*')
      .order('distribution_date', { ascending: false });
    if (loadError) setError(loadError.message);
    else setDistributions((data as ProductDistribution[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadDistributions();
  }, [loadDistributions]);

  const salonName = (id: string) => salons.find((s) => s.id === id)?.name ?? '—';

  const handleDistribute = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const n = parseInt(quantity);
    if (!selectedSalon || !productName) { setError('Veuillez choisir un salon et un produit'); return; }
    if (!Number.isInteger(n) || n <= 0) { setError('La quantité doit être un nombre entier positif'); return; }

    setSaving(true);
    const { data: userData } = await supabase.auth.getUser();
    const { error: insertError } = await supabase.from('product_distributions').insert({
      salon_id: selectedSalon,
      product_name: productName,
      quantity: n,
      distribution_date: distributionDate,
      distributed_by: userData.user?.id ?? null,
    });
    setSaving(false);

    if (insertError) {
      setError(insertError.message);
    } else {
      setSuccess(`${n} unité(s) de ${productName} distribuée(s) à ${salonName(selectedSalon)}`);
      setSelectedSalon('');
      setProductName('');
      setQuantity('');
      setShowForm(false);
      loadDistributions();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette distribution ?')) return;
    const { error: delError } = await supabase.from('product_distributions').delete().eq('id', id);
    if (delError) setError(delError.message);
    else loadDistributions();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Produits de vente</h2>
          <p className="text-sm text-slate-500 mt-0.5">Distribuez les produits de vente aux salons</p>
        </div>
        <button onClick={() => { setShowForm(!showForm); setError(''); setSuccess(''); }}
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
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Produit de vente</label>
                <select value={productName} onChange={(e) => setProductName(e.target.value)} required
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition bg-white">
                  <option value="">Sélectionner un produit</option>
                  {SALES_PRODUCT_NAMES.map((p) => (<option key={p} value={p}>{p}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Quantité (unités)</label>
                <input type="number" min="1" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition"
                  placeholder="Ex: 3" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Date de distribution</label>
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

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-semibold text-slate-900">Distributions de produits de vente</h3>
        </div>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-amber-500" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Date</th>
                  <th className="text-left px-4 py-3 font-medium">Salon</th>
                  <th className="text-left px-4 py-3 font-medium">Produit</th>
                  <th className="text-right px-4 py-3 font-medium">Quantité</th>
                  <th className="text-center px-4 py-3 font-medium">Réception</th>
                  <th className="text-right px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {distributions.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Aucune distribution de produits de vente</td></tr>
                ) : (
                  distributions.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {new Date(d.distribution_date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{salonName(d.salon_id)}</td>
                      <td className="px-4 py-3 text-slate-700">
                        <span className="inline-flex items-center gap-2">
                          <ShoppingBag className="w-3.5 h-3.5 text-amber-600" />
                          {d.product_name}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">{d.quantity}</td>
                      <td className="px-4 py-3 text-center">
                        {d.received ? (
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Reçu
                            </span>
                            {d.received_by_name && <span className="text-xs text-slate-400">{d.received_by_name}</span>}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-400 text-xs">
                            <Clock className="w-3.5 h-3.5" /> En attente
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => handleDelete(d.id)} aria-label="Supprimer la distribution"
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
        )}
      </div>
    </div>
  );
}
