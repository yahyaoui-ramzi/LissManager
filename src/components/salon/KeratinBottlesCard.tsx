import { CheckCircle2, Package } from 'lucide-react';
import type { Distribution } from '@/lib/supabase';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });

export default function KeratinBottlesCard({ distributions, onConfirm }: {
  distributions: Distribution[];
  onConfirm: (id: string) => void;
}) {
  const totalBottles = distributions.reduce((s, d) => s + d.bottles, 0);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">Produits reçus</h3>
        <span className="text-xs text-slate-500">{totalBottles} bouteille(s)</span>
      </div>
      {distributions.length === 0 ? (
        <p className="text-center text-slate-400 py-12">Aucune distribution reçue</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {distributions.map((d) => (
            <div key={d.id}>
              <div className="px-5 py-3 bg-slate-50 flex items-center justify-between gap-3 flex-wrap">
                <p className="text-xs text-slate-500">
                  Distribué le {formatDate(d.distribution_date)}
                  {d.received_at && <> · Confirmé le {formatDate(d.received_at)}{d.received_by_name ? ` par ${d.received_by_name}` : ''}</>}
                </p>
                {d.received ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Confirmé
                  </span>
                ) : (
                  <button
                    onClick={() => onConfirm(d.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 text-xs font-semibold rounded-lg transition whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Confirmer la réception
                  </button>
                )}
              </div>
              {Array.from({ length: d.bottles }, (_, i) => (
                <div key={`${d.id}-${i}`} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center shrink-0">
                      <Package className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{d.product_name}</p>
                      <p className="text-xs text-slate-500">Bouteille {i + 1} sur {d.bottles}</p>
                    </div>
                  </div>
                  <span className="text-sm text-slate-700 whitespace-nowrap">1 000 ml</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
