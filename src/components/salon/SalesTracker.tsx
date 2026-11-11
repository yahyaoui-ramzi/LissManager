import { useState, useEffect, useCallback } from 'react';
import { supabase, SALES_PRODUCT_NAMES, type Sale } from '@/lib/supabase';
import { Plus, Loader2, Trash2, ShoppingBag } from 'lucide-react';

export default function SalesTracker({ salonId }: { salonId: string }) {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadSales = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from('sales')
      .select('*')
      .eq('salon_id', salonId)
      .order('sold_at', { ascending: false });
    if (loadError) setError(loadError.message);
    else setSales((data as Sale[]) || []);
    setLoading(false);
  }, [salonId]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const n = parseInt(quantity);
    if (!productName) { setError('Veuillez choisir un produit'); return; }
    if (!Number.isInteger(n) || n <= 0) { setError('La quantité doit être un nombre entier positif'); return; }

    setSaving(true);
    const { error: insertError } = await supabase.from('sales').insert({
      salon_id: salonId, product_name: productName, quantity: n,
    });
    setSaving(false);

    if (insertError) {
      setError(insertError.message);
    } else {
      setProductName('');
      setQuantity('');
      setShowForm(false);
      loadSales();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette vente ?')) return;
    const { error: delError } = await supabase.from('sales').delete().eq('id', id);
    if (delError) setError(delError.message);
    else loadSales();
  };

  const totalsByProduct = Array.from(
    sales.reduce((map, s) => map.set(s.product_name, (map.get(s.product_name) ?? 0) + s.quantity), new Map<string, number>()),
  ).sort((a, b) => b[1] - a[1]);

  const totalUnits = sales.reduce((sum, s) => sum + s.quantity, 0);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">Suivi des ventes</h3>
          <p className="text-xs text-slate-500 mt-0.5">{totalUnits} produit(s) vendu(s)</p>
        </div>
        <button onClick={() => { setShowForm(!showForm); setError(''); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition ${
            showForm ? 'bg-slate-100 text-slate-600' : 'bg-amber-500 hover:bg-amber-400 text-slate-900'
          }`}>
          {showForm ? 'Annuler' : <><Plus className="w-4 h-4" /> Nouvelle vente</>}
        </button>
      </div>

      {error && <div className="mx-5 mt-4 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}

      {showForm && (
        <form onSubmit={handleAdd} className="px-5 py-4 border-b border-slate-200 bg-slate-50 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Produit vendu</label>
              <select value={productName} onChange={(e) => setProductName(e.target.value)} required
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition bg-white">
                <option value="">Sélectionner un produit</option>
                {SALES_PRODUCT_NAMES.map((p) => (<option key={p} value={p}>{p}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Quantité</label>
              <input type="number" min="1" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required
                placeholder="Ex: 2"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition" />
            </div>
          </div>
          <button type="submit" disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg transition text-sm">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Enregistrer la vente
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-amber-500" /></div>
      ) : sales.length === 0 ? (
        <p className="text-center text-slate-400 py-12">Aucune vente enregistrée</p>
      ) : (
        <>
          <div className="px-5 py-4 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {totalsByProduct.map(([name, qty]) => (
              <div key={name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-700">
                  <ShoppingBag className="w-3.5 h-3.5 text-amber-600" />
                  {name}
                </span>
                <span className="font-semibold text-slate-900">{qty}</span>
              </div>
            ))}
          </div>
          <div className="divide-y divide-slate-100">
            {sales.map((s) => (
              <div key={s.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition">
                <div>
                  <p className="text-sm font-medium text-slate-900">{s.product_name}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(s.sold_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    {' · '}
                    {new Date(s.sold_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold text-slate-900">x{s.quantity}</span>
                  <button onClick={() => handleDelete(s.id)} aria-label="Supprimer la vente"
                    className="text-slate-300 hover:text-red-500 transition">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
