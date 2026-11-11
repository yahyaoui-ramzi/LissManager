import { PRODUCT_NAMES, type Consumption, type Distribution } from '@/lib/supabase';

const toL = (ml: number) => (ml / 1000).toFixed(2);

export default function ProductStockBreakdown({ distributions, consumptions }: {
  distributions: Distribution[];
  consumptions: Consumption[];
}) {
  const unassignedMl = consumptions.filter((c) => !c.product_name).reduce((s, c) => s + c.amount_ml, 0);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200">
        <h3 className="font-semibold text-slate-900">Par produit</h3>
        <p className="text-xs text-slate-500 mt-0.5">Volume distribué, consommé et restant pour chaque kératine</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left px-5 py-3 font-medium">Produit</th>
              <th className="text-right px-5 py-3 font-medium">Distribué</th>
              <th className="text-right px-5 py-3 font-medium">Consommé</th>
              <th className="text-right px-5 py-3 font-medium">Restant</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {PRODUCT_NAMES.map((name) => {
              const distributedMl = distributions
                .filter((d) => d.product_name === name)
                .reduce((s, d) => s + d.bottles * 1000, 0);
              const consumedMl = consumptions
                .filter((c) => c.product_name === name)
                .reduce((s, c) => s + c.amount_ml, 0);
              const remainingMl = distributedMl - consumedMl;
              return (
                <tr key={name} className="hover:bg-slate-50 transition">
                  <td className="px-5 py-3 font-medium text-slate-900">{name}</td>
                  <td className="px-5 py-3 text-right text-slate-700">{toL(distributedMl)} L</td>
                  <td className="px-5 py-3 text-right text-slate-700">{toL(consumedMl)} L</td>
                  <td className={`px-5 py-3 text-right font-semibold ${remainingMl < 500 ? 'text-red-600' : 'text-slate-900'}`}>
                    {toL(remainingMl)} L
                  </td>
                </tr>
              );
            })}
            {unassignedMl > 0 && (
              <tr className="text-slate-500">
                <td className="px-5 py-3 italic">Consommations sans produit précisé</td>
                <td className="px-5 py-3 text-right">—</td>
                <td className="px-5 py-3 text-right">{toL(unassignedMl)} L</td>
                <td className="px-5 py-3 text-right">—</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
