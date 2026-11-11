import { useEffect, useMemo, useState } from 'react';
import { supabase, type Salon, SALES_PRODUCT_NAMES, type SalesProductName } from '@/lib/supabase';
import { Loader2, Calendar, ShoppingBag } from 'lucide-react';

type DistRow = { salon_id: string; bottles: number; distribution_date: string };
type ConsRow = { salon_id: string; amount_ml: number; consumed_at: string };
type SaleRow = { id: string; salon_id: string; product_name: string; quantity: number; sold_at: string };

export type MonthlyRecapRow = {
  salon_id: string;
  salon_name: string;
  monthIndex: number;
  bottles: number;
  received_ml: number;
  sessions: number;
  consumed_ml: number;
  stock_ml: number;
};

const monthIdx = (year: number, month: number) => year * 12 + month;

export function buildMonthlyRecap(
  salons: Pick<Salon, 'id' | 'name'>[],
  dists: DistRow[],
  cons: ConsRow[],
  year: number,
): MonthlyRecapRow[] {
  const rows: MonthlyRecapRow[] = [];

  for (const salon of salons) {
    const salonDists = dists
      .filter((d) => d.salon_id === salon.id)
      .map((d) => ({
        idx: monthIdx(Number(d.distribution_date.slice(0, 4)), Number(d.distribution_date.slice(5, 7)) - 1),
        ml: d.bottles * 1000,
        bottles: d.bottles,
      }));
    const salonCons = cons
      .filter((c) => c.salon_id === salon.id)
      .map((c) => {
        const at = new Date(c.consumed_at);
        return { idx: monthIdx(at.getFullYear(), at.getMonth()), ml: c.amount_ml };
      });

    for (let m = 0; m < 12; m++) {
      const target = monthIdx(year, m);
      const inMonthDists = salonDists.filter((d) => d.idx === target);
      const inMonthCons = salonCons.filter((c) => c.idx === target);
      if (inMonthDists.length === 0 && inMonthCons.length === 0) continue;

      const receivedBeforeEnd = salonDists.filter((d) => d.idx <= target).reduce((s, d) => s + d.ml, 0);
      const consumedBeforeEnd = salonCons.filter((c) => c.idx <= target).reduce((s, c) => s + c.ml, 0);

      rows.push({
        salon_id: salon.id,
        salon_name: salon.name,
        monthIndex: m,
        bottles: inMonthDists.reduce((s, d) => s + d.bottles, 0),
        received_ml: inMonthDists.reduce((s, d) => s + d.ml, 0),
        sessions: inMonthCons.length,
        consumed_ml: inMonthCons.reduce((s, c) => s + c.ml, 0),
        stock_ml: receivedBeforeEnd - consumedBeforeEnd,
      });
    }
  }

  return rows.sort((a, b) => b.monthIndex - a.monthIndex || a.salon_name.localeCompare(b.salon_name));
}

export default function MonthlyRecapTab({ salons }: { salons: Pick<Salon, 'id' | 'name'>[] }) {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [dists, setDists] = useState<DistRow[]>([]);
  const [cons, setCons] = useState<ConsRow[]>([]);
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError('');
      const salonIds = salons.map((s) => s.id);
      if (salonIds.length === 0) {
        setDists([]);
        setCons([]);
        setSales([]);
        setLoading(false);
        return;
      }

      const [distRes, consRes, salesRes] = await Promise.all([
        supabase.from('distributions').select('salon_id, bottles, distribution_date').in('salon_id', salonIds),
        supabase.from('consumptions').select('salon_id, amount_ml, consumed_at').in('salon_id', salonIds),
        supabase.from('sales').select('id, salon_id, product_name, quantity, sold_at').in('salon_id', salonIds),
      ]);

      if (distRes.error || consRes.error || salesRes.error) {
        setError((distRes.error ?? consRes.error ?? salesRes.error)?.message ?? 'Erreur de chargement');
        setLoading(false);
        return;
      }

      setDists((distRes.data as DistRow[]) ?? []);
      setCons((consRes.data as ConsRow[]) ?? []);
      setSales((salesRes.data as SaleRow[]) ?? []);
      setLoading(false);
    })();
  }, [salons]);

  const rows = useMemo(() => buildMonthlyRecap(salons, dists, cons, year), [salons, dists, cons, year]);

  const salesBySalon = useMemo(() => {
    const map = new Map<string, Map<string, number>>();
    for (const s of sales) {
      const at = new Date(s.sold_at);
      if (at.getFullYear() !== year) continue;
      let salonMap = map.get(s.salon_id);
      if (!salonMap) { salonMap = new Map(); map.set(s.salon_id, salonMap); }
      salonMap.set(s.product_name, (salonMap.get(s.product_name) ?? 0) + s.quantity);
    }
    return map;
  }, [sales, year]);

  const years = useMemo(() => {
    const all = [currentYear, ...dists.map((d) => Number(d.distribution_date.slice(0, 4))), ...cons.map((c) => new Date(c.consumed_at).getFullYear()), ...sales.map((s) => new Date(s.sold_at).getFullYear())];
    const min = Math.min(...all);
    return Array.from({ length: currentYear - min + 1 }, (_, i) => currentYear - i);
  }, [dists, cons, sales, currentYear]);

  const totals = rows.reduce(
    (t, r) => ({
      bottles: t.bottles + r.bottles,
      received_ml: t.received_ml + r.received_ml,
      sessions: t.sessions + r.sessions,
      consumed_ml: t.consumed_ml + r.consumed_ml,
    }),
    { bottles: 0, received_ml: 0, sessions: 0, consumed_ml: 0 },
  );

  const totalSalesByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const salonMap of salesBySalon.values()) {
      for (const [name, qty] of salonMap) {
        map.set(name, (map.get(name) ?? 0) + qty);
      }
    }
    return map;
  }, [salesBySalon]);

  const fmt = (ml: number) => ml.toLocaleString('fr-FR');
  const monthName = (m: number) => new Date(year, m, 1).toLocaleDateString('fr-FR', { month: 'long' });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Récap mensuel par salon</h2>
          <p className="text-sm text-slate-500 mt-0.5">Une ligne par mois et par salon, du plus récent au plus ancien</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}
            className="px-3 py-2 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition bg-white">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {error && <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-amber-500" /></div>
      ) : (
        <>
          {/* Keratin recap table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Mois</th>
                    <th className="text-left px-5 py-3 font-medium">Salon</th>
                    <th className="text-right px-5 py-3 font-medium">Bouteilles reçues</th>
                    <th className="text-right px-5 py-3 font-medium">Volume reçu</th>
                    <th className="text-right px-5 py-3 font-medium">Sessions</th>
                    <th className="text-right px-5 py-3 font-medium">Volume consommé</th>
                    <th className="text-right px-5 py-3 font-medium">Stock fin de mois</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={`${r.monthIndex}-${r.salon_id}`} className="hover:bg-slate-50 transition">
                      <td className="px-5 py-3 text-slate-700 capitalize whitespace-nowrap">{monthName(r.monthIndex)}</td>
                      <td className="px-5 py-3 font-medium text-slate-900">{r.salon_name}</td>
                      <td className="px-5 py-3 text-right text-slate-700">{r.bottles}</td>
                      <td className="px-5 py-3 text-right text-slate-700">{fmt(r.received_ml)} ml</td>
                      <td className="px-5 py-3 text-right text-slate-700">{r.sessions}</td>
                      <td className="px-5 py-3 text-right text-slate-700">{fmt(r.consumed_ml)} ml</td>
                      <td className={`px-5 py-3 text-right font-medium ${r.stock_ml < 500 ? 'text-red-600' : 'text-slate-900'}`}>
                        {fmt(r.stock_ml)} ml
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr><td colSpan={7} className="px-5 py-8 text-center text-slate-400">Aucune activité pour {year}</td></tr>
                  )}
                </tbody>
                {rows.length > 0 && (
                  <tfoot className="bg-slate-50 border-t border-slate-200">
                    <tr>
                      <td className="px-5 py-3 font-semibold text-slate-700" colSpan={2}>Total {year}</td>
                      <td className="px-5 py-3 text-right font-semibold text-slate-700">{totals.bottles}</td>
                      <td className="px-5 py-3 text-right font-semibold text-slate-700">{fmt(totals.received_ml)} ml</td>
                      <td className="px-5 py-3 text-right font-semibold text-slate-700">{totals.sessions}</td>
                      <td className="px-5 py-3 text-right font-semibold text-slate-700">{fmt(totals.consumed_ml)} ml</td>
                      <td className="px-5 py-3"></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* Per-salon product sales recap */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="font-semibold text-slate-900">Ventes de produits par salon — {year}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Quantités vendues pour chaque article</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium whitespace-nowrap">Salon</th>
                    {SALES_PRODUCT_NAMES.map((p) => (
                      <th key={p} className="text-right px-3 py-3 font-medium whitespace-nowrap">{p}</th>
                    ))}
                    <th className="text-right px-5 py-3 font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {salons.map((salon) => {
                    const salonMap = salesBySalon.get(salon.id) ?? new Map<string, number>();
                    const rowTotal = Array.from(salonMap.values()).reduce((s, v) => s + v, 0);
                    return (
                      <tr key={salon.id} className="hover:bg-slate-50 transition">
                        <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">{salon.name}</td>
                        {SALES_PRODUCT_NAMES.map((p) => {
                          const qty = salonMap.get(p) ?? 0;
                          return (
                            <td key={p} className={`px-3 py-3 text-right ${qty > 0 ? 'text-slate-700' : 'text-slate-300'}`}>
                              {qty > 0 ? qty : '—'}
                            </td>
                          );
                        })}
                        <td className="px-5 py-3 text-right font-semibold text-slate-900">{rowTotal}</td>
                      </tr>
                    );
                  })}
                  {salons.length === 0 && (
                    <tr><td colSpan={SALES_PRODUCT_NAMES.length + 2} className="px-5 py-8 text-center text-slate-400">Aucun salon</td></tr>
                  )}
                </tbody>
                {salons.length > 0 && (
                  <tfoot className="bg-slate-50 border-t border-slate-200">
                    <tr>
                      <td className="px-5 py-3 font-semibold text-slate-700">Total {year}</td>
                      {SALES_PRODUCT_NAMES.map((p) => (
                        <td key={p} className="px-3 py-3 text-right font-semibold text-slate-700">
                          {totalSalesByProduct.get(p) ?? 0}
                        </td>
                      ))}
                      <td className="px-5 py-3 text-right font-semibold text-slate-700">
                        {Array.from(totalSalesByProduct.values()).reduce((s, v) => s + v, 0)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
