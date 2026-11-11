import { useState, useEffect, useRef } from 'react';
import { supabase, type Sale, type SalonWithStats } from '@/lib/supabase';
import { Loader2, ShoppingBag, Trash2 } from 'lucide-react';

type Period = 'all' | 'month';

export default function SalesTab({ salons }: { salons: SalonWithStats[] }) {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState<Period>('all');
  const salonsRef = useRef(salons);
  salonsRef.current = salons;

  useEffect(() => {
    const channel = supabase
      .channel('sales-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, () => loadSales())
      .subscribe();

    async function loadSales() {
      const { data, error: loadError } = await supabase
        .from('sales')
        .select('*')
        .order('sold_at', { ascending: false });
      if (loadError) setError(loadError.message);
      else setSales((data as Sale[]) || []);
      setLoading(false);
    }

    loadSales();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const now = new Date();
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const filtered = sales.filter((s) => period === 'all' || new Date(s.sold_at).getTime() >= startMonth);

  const salonName = (id: string) => salonsRef.current.find((s) => s.id === id)?.name ?? '—';

  const byProduct = Array.from(
    filtered.reduce((map, s) => map.set(s.product_name, (map.get(s.product_name) ?? 0) + s.quantity), new Map<string, number>()),
  ).sort((a, b) => b[1] - a[1]);

  const bySalon = salons
    .map((salon) => ({
      id: salon.id,
      name: salon.name,
      units: filtered.filter((s) => s.salon_id === salon.id).reduce((sum, s) => sum + s.quantity, 0),
    }))
    .sort((a, b) => b.units - a.units);

  const totalUnits = filtered.reduce((sum, s) => sum + s.quantity, 0);

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette vente ?')) return;
    setError('');
    const { error: delError } = await supabase.from('sales').delete().eq('id', id);
    if (delError) setError(delError.message);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Suivi des ventes</h2>
          <p className="text-sm text-slate-500 mt-1">{totalUnits} produit(s) vendu(s) · mises à jour en temps réel</p>
        </div>
        <div className="flex gap-2">
          {(['all', 'month'] as const).map((p) => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                period === p ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}>
              {p === 'all' ? 'Tout' : 'Ce mois'}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-amber-500" /></div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h3 className="font-semibold text-slate-900">Par produit</h3>
              </div>
              {byProduct.length === 0 ? (
                <p className="text-center text-slate-400 py-10">Aucune vente</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {byProduct.map(([name, qty]) => (
                    <div key={name} className="px-5 py-3 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm text-slate-700">
                        <ShoppingBag className="w-3.5 h-3.5 text-amber-600" />
                        {name}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">{qty}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h3 className="font-semibold text-slate-900">Par salon</h3>
              </div>
              {bySalon.length === 0 ? (
                <p className="text-center text-slate-400 py-10">Aucun salon</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {bySalon.map((s) => (
                    <div key={s.id} className="px-5 py-3 flex items-center justify-between">
                      <span className="text-sm text-slate-700">{s.name}</span>
                      <span className="text-sm font-semibold text-slate-900">{s.units}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="font-semibold text-slate-900">Dernières ventes</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Date</th>
                    <th className="text-left px-5 py-3 font-medium">Salon</th>
                    <th className="text-left px-5 py-3 font-medium">Produit</th>
                    <th className="text-right px-5 py-3 font-medium">Quantité</th>
                    <th className="text-right px-5 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr><td colSpan={5} className="px-5 py-8 text-center text-slate-400">Aucune vente</td></tr>
                  ) : (
                    filtered.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50 transition">
                        <td className="px-5 py-3 text-slate-700 whitespace-nowrap">
                          {new Date(s.sold_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-900">{salonName(s.salon_id)}</td>
                        <td className="px-5 py-3 text-slate-700">{s.product_name}</td>
                        <td className="px-5 py-3 text-right text-slate-700">{s.quantity}</td>
                        <td className="px-5 py-3 text-right">
                          <button onClick={() => handleDelete(s.id)} aria-label="Supprimer la vente"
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
        </>
      )}
    </div>
  );
}
