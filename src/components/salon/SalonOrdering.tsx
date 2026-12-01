import { useState, useEffect, useCallback } from 'react';
import { supabase, PRODUCT_NAMES, SALES_PRODUCT_NAMES, type ProductOrder } from '@/lib/supabase';
import { Plus, Loader2, ShoppingCart, Package, CheckCircle2, Clock, XCircle } from 'lucide-react';

export default function SalonOrdering({ salonId, salonName }: { salonId: string; salonName: string }) {
  const [orders, setOrders] = useState<ProductOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [productType, setProductType] = useState<'keratin' | 'sale'>('keratin');
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from('product_orders')
      .select('*')
      .eq('salon_id', salonId)
      .order('created_at', { ascending: false });
    if (loadError) setError(loadError.message);
    else setOrders((data as ProductOrder[]) || []);
    setLoading(false);
  }, [salonId]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const n = parseInt(quantity);
    if (!productName) { setError('Veuillez choisir un produit'); return; }
    if (!Number.isInteger(n) || n <= 0) { setError('La quantité doit être un nombre entier positif'); return; }

    setSaving(true);
    const { error: insertError } = await supabase.from('product_orders').insert({
      salon_id: salonId,
      product_type: productType,
      product_name: productName,
      quantity: n,
    });
    setSaving(false);

    if (insertError) {
      setError(insertError.message);
    } else {
      setSuccess(`Commande envoyée : ${n} × ${productName}`);
      setProductName('');
      setQuantity('');
      setShowForm(false);
      loadOrders();
    }
  };

  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  const statusBadge = (status: ProductOrder['status']) => {
    if (status === 'delivered') {
      return <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-medium"><CheckCircle2 className="w-3.5 h-3.5" /> Livrée</span>;
    }
    if (status === 'cancelled') {
      return <span className="inline-flex items-center gap-1 text-red-500 text-xs font-medium"><XCircle className="w-3.5 h-3.5" /> Annulée</span>;
    }
    return <span className="inline-flex items-center gap-1 text-amber-600 text-xs font-medium"><Clock className="w-3.5 h-3.5" /> En attente</span>;
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">Commander des produits</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Plus de stock ? Commandez vos kératines et produits de vente
            {pendingCount > 0 ? ` · ${pendingCount} commande(s) en attente` : ''}
          </p>
        </div>
        <button onClick={() => { setShowForm(!showForm); setError(''); setSuccess(''); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition whitespace-nowrap ${
            showForm ? 'bg-slate-100 text-slate-600' : 'bg-amber-500 hover:bg-amber-400 text-slate-900'
          }`}>
          {showForm ? 'Annuler' : <><Plus className="w-4 h-4" /> Nouvelle commande</>}
        </button>
      </div>

      {error && <div className="mx-5 mt-4 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}
      {success && <div className="mx-5 mt-4 text-emerald-600 text-sm bg-emerald-50 border border-emerald-200 rounded-lg p-3">{success}</div>}

      {showForm && (
        <form onSubmit={handleOrder} className="px-5 py-4 border-b border-slate-200 bg-slate-50 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {([
              ['keratin', 'Kératine (bouteilles 1L)'],
              ['sale', 'Produit de vente'],
            ] as const).map(([value, label]) => (
              <button key={value} type="button" onClick={() => { setProductType(value); setProductName(''); }}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium border transition ${
                  productType === value
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}>
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Produit</label>
              <select value={productName} onChange={(e) => setProductName(e.target.value)} required
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition bg-white">
                <option value="">Sélectionner un produit</option>
                {(productType === 'keratin' ? PRODUCT_NAMES : SALES_PRODUCT_NAMES).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Quantité</label>
              <input type="number" min="1" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required
                placeholder={productType === 'keratin' ? 'Ex: 2 bouteilles' : 'Ex: 5 unités'}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition" />
            </div>
          </div>
          <button type="submit" disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg transition text-sm">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />}
            Envoyer la commande
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-amber-500" /></div>
      ) : orders.length === 0 ? (
        <p className="text-center text-slate-400 py-12">Aucune commande passée</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {orders.map((o) => (
            <div key={o.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  o.product_type === 'keratin' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'
                }`}>
                  {o.product_type === 'keratin' ? <Package className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">{o.product_name}</p>
                  <p className="text-xs text-slate-500">
                    {o.product_type === 'keratin' ? 'Kératine' : 'Produit de vente'}
                    {' · '}
                    {new Date(o.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold text-slate-900">x{o.quantity}</span>
                {statusBadge(o.status)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
