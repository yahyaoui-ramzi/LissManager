import { useState, useEffect, useCallback } from 'react';
import { supabase, type ProductOrder, type SalonWithStats } from '@/lib/supabase';
import { Loader2, CheckCircle2, Clock, XCircle, ShoppingCart, Package } from 'lucide-react';

export default function SalonOrdersTab({ salons }: { salons: SalonWithStats[] }) {
  const [orders, setOrders] = useState<ProductOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from('product_orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (loadError) setError(loadError.message);
    else setOrders((data as ProductOrder[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const salonName = (id: string) => salons.find((s) => s.id === id)?.name ?? '—';

  const setStatus = async (id: string, status: ProductOrder['status']) => {
    setError('');
    const { error: updateError } = await supabase
      .from('product_orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (updateError) setError(updateError.message);
    else loadOrders();
  };

  const pending = orders.filter((o) => o.status === 'pending');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Commandes des salons</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          {pending.length > 0
            ? `${pending.length} commande(s) en attente de traitement`
            : 'Aucune commande en attente'}
        </p>
      </div>

      {error && <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-amber-500" /></div>
        ) : orders.length === 0 ? (
          <p className="text-center text-slate-400 py-12">Aucune commande passée par les salons</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Date</th>
                  <th className="text-left px-4 py-3 font-medium">Salon</th>
                  <th className="text-left px-4 py-3 font-medium">Produit</th>
                  <th className="text-right px-4 py-3 font-medium">Quantité</th>
                  <th className="text-center px-4 py-3 font-medium">Statut</th>
                  <th className="text-right px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id} className={`hover:bg-slate-50 transition ${o.status === 'pending' ? 'bg-amber-50/40' : ''}`}>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {new Date(o.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{salonName(o.salon_id)}</td>
                    <td className="px-4 py-3 text-slate-700">
                      <span className="inline-flex items-center gap-2">
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          o.product_type === 'keratin' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'
                        }`}>
                          {o.product_type === 'keratin' ? <Package className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
                        </span>
                        {o.product_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">x{o.quantity}</td>
                    <td className="px-4 py-3 text-center">
                      {o.status === 'delivered' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Livrée
                        </span>
                      ) : o.status === 'cancelled' ? (
                        <span className="inline-flex items-center gap-1 text-red-500 text-xs font-medium">
                          <XCircle className="w-3.5 h-3.5" /> Annulée
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-600 text-xs font-medium">
                          <Clock className="w-3.5 h-3.5" /> En attente
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {o.status === 'pending' && (
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => setStatus(o.id, 'delivered')}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition whitespace-nowrap">
                            Marquer livrée
                          </button>
                          <button onClick={() => setStatus(o.id, 'cancelled')}
                            className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold rounded-lg transition whitespace-nowrap">
                            Annuler
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
