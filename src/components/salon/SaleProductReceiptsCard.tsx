import { useState, useEffect, useCallback } from 'react';
import { supabase, type ProductDistribution } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Loader2, CheckCircle2, ShoppingBag } from 'lucide-react';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });

export default function SaleProductReceiptsCard({ salonId }: { salonId: string }) {
  const { profile } = useAuth();
  const [items, setItems] = useState<ProductDistribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadItems = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from('product_distributions')
      .select('*')
      .eq('salon_id', salonId)
      .order('distribution_date', { ascending: false });
    if (loadError) setError(loadError.message);
    else setItems((data as ProductDistribution[]) || []);
    setLoading(false);
  }, [salonId]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleConfirm = async (id: string) => {
    setError('');
    const fullName = `${profile?.first_name ?? ''} ${profile?.last_name ?? ''}`.trim();
    const { error: updateError } = await supabase
      .from('product_distributions')
      .update({ received: true, received_by_name: fullName, received_at: new Date().toISOString() })
      .eq('id', id);
    if (updateError) setError(updateError.message);
    else loadItems();
  };

  const totalUnits = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">Produits de vente reçus</h3>
        <span className="text-xs text-slate-500">{totalUnits} unité(s)</span>
      </div>
      {error && <div className="mx-5 mt-4 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-amber-500" /></div>
      ) : items.length === 0 ? (
        <p className="text-center text-slate-400 py-12">Aucun produit de vente reçu</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((item) => (
            <div key={item.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-7 h-7 bg-amber-50 text-amber-600 rounded-lg flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{item.product_name}</p>
                  <p className="text-xs text-slate-500">
                    Distribué le {formatDate(item.distribution_date)} · x{item.quantity}
                    {item.received_at && <> · Confirmé le {formatDate(item.received_at)}</>}
                  </p>
                </div>
              </div>
              {item.received ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-medium shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirmé
                </span>
              ) : (
                <button onClick={() => handleConfirm(item.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 text-xs font-semibold rounded-lg transition whitespace-nowrap shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirmer la réception
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
