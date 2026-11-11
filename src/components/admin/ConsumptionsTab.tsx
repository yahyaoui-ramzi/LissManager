import { useState } from 'react';
import { supabase, PRODUCT_NAMES, type Consumption, type ProductName, type SalonWithStats } from '@/lib/supabase';
import { Loader2, Pencil, Trash2, X, Save } from 'lucide-react';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });

export default function ConsumptionsTab({ salons, consumptions, onChange }: {
  salons: SalonWithStats[];
  consumptions: Consumption[];
  onChange: () => void;
}) {
  const [editing, setEditing] = useState<Consumption | null>(null);
  const [error, setError] = useState('');

  const salonName = (id: string) => salons.find((s) => s.id === id)?.name ?? '—';
  const sorted = [...consumptions].sort((a, b) => new Date(b.consumed_at).getTime() - new Date(a.consumed_at).getTime());

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette consommation ?')) return;
    setError('');
    const { error: delError } = await supabase.from('consumptions').delete().eq('id', id);
    if (delError) setError(delError.message);
    else onChange();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Consommations</h2>
        <p className="text-sm text-slate-500 mt-0.5">Modifiez ou supprimez les consommations saisies par les salons</p>
      </div>

      {error && <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-5 py-3 font-medium">Date</th>
                <th className="text-left px-5 py-3 font-medium">Salon</th>
                <th className="text-left px-5 py-3 font-medium">Client</th>
                <th className="text-left px-5 py-3 font-medium">Bouteille</th>
                <th className="text-right px-5 py-3 font-medium">Quantité</th>
                <th className="text-right px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sorted.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-400">Aucune consommation</td></tr>
              ) : (
                sorted.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 transition">
                    <td className="px-5 py-3 text-slate-700 whitespace-nowrap">{formatDate(c.consumed_at)}</td>
                    <td className="px-5 py-3 font-medium text-slate-900">{salonName(c.salon_id)}</td>
                    <td className="px-5 py-3 text-slate-700">{c.client_name}</td>
                    <td className="px-5 py-3 text-slate-700">{c.product_name ?? <span className="text-slate-400">—</span>}</td>
                    <td className="px-5 py-3 text-right text-slate-700">{c.amount_ml} ml</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => setEditing(c)} aria-label="Modifier la consommation"
                          className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(c.id)} aria-label="Supprimer la consommation"
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <ConsumptionEditModal
          consumption={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); onChange(); }}
        />
      )}
    </div>
  );
}

function ConsumptionEditModal({ consumption, onClose, onSaved }: {
  consumption: Consumption;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [clientName, setClientName] = useState(consumption.client_name);
  const [productName, setProductName] = useState<string>(consumption.product_name ?? '');
  const [amountMl, setAmountMl] = useState(String(consumption.amount_ml));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const ml = parseInt(amountMl);
    if (!clientName.trim()) { setError('Veuillez saisir le nom du client'); return; }
    if (!productName) { setError('Veuillez choisir la bouteille utilisée'); return; }
    if (!Number.isInteger(ml) || ml <= 0) { setError('La quantité doit être un nombre entier positif'); return; }

    setSaving(true);
    const { error: updateError } = await supabase
      .from('consumptions')
      .update({ client_name: clientName.trim(), product_name: productName as ProductName, amount_ml: ml })
      .eq('id', consumption.id);
    setSaving(false);

    if (updateError) setError(updateError.message);
    else onSaved();
  };

  const inputClass = 'w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition';

  return (
    <div className="fixed inset-0 z-20 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">Modifier la consommation</h3>
          <button onClick={onClose} aria-label="Fermer" className="text-slate-400 hover:text-slate-700 transition">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Nom du client</label>
            <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} required className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Bouteille utilisée</label>
            <select value={productName} onChange={(e) => setProductName(e.target.value)} required className={`${inputClass} bg-white`}>
              <option value="">Sélectionner une bouteille</option>
              {PRODUCT_NAMES.map((p) => (<option key={p} value={p}>{p}</option>))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Quantité consommée (en ml)</label>
            <input type="number" min="1" step="1" value={amountMl} onChange={(e) => setAmountMl(e.target.value)} required className={inputClass} />
          </div>
          {error && <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition text-sm">
              Annuler
            </button>
            <button type="submit" disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg transition text-sm">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Enregistrer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
