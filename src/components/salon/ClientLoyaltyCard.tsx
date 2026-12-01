import { useState } from 'react';
import { supabase, LOYALTY_THRESHOLD, type Client, type Consumption } from '@/lib/supabase';
import { Plus, Loader2, Gift, Users, Star, Award, Phone } from 'lucide-react';

export default function ClientLoyaltyCard({ salonId, clients, consumptions, onChange }: {
  salonId: string;
  clients: Client[];
  consumptions: Consumption[];
  onChange: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const sessionsFor = (clientName: string) =>
    consumptions.filter((c) => c.client_name === clientName).length;

  const sessionsSinceGift = (client: Client) =>
    Math.max(0, sessionsFor(client.name) - client.gifts_given * LOYALTY_THRESHOLD);

  const isEligible = (client: Client) => sessionsSinceGift(client) >= LOYALTY_THRESHOLD;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) { setError('Veuillez saisir le nom du client'); return; }

    setSaving(true);
    const { error: insertError } = await supabase.from('clients').insert({
      salon_id: salonId,
      name: name.trim(),
      phone: phone.trim() || null,
    });
    setSaving(false);

    if (insertError) {
      setError(insertError.message);
    } else {
      setName('');
      setPhone('');
      setShowForm(false);
      onChange();
    }
  };

  const handleGiftGiven = async (client: Client) => {
    if (!confirm(`Confirmer que ${client.name} a reçu son cadeau de fidélité ?`)) return;
    const { error: updateError } = await supabase
      .from('clients')
      .update({ gifts_given: client.gifts_given + 1 })
      .eq('id', client.id);
    if (updateError) setError(updateError.message);
    else onChange();
  };

  const handleDelete = async (client: Client) => {
    if (!confirm(`Supprimer la fiche de ${client.name} ?`)) return;
    const { error: delError } = await supabase.from('clients').delete().eq('id', client.id);
    if (delError) setError(delError.message);
    else onChange();
  };

  const sorted = [...clients].sort((a, b) => {
    const ea = isEligible(a) ? 1 : 0;
    const eb = isEligible(b) ? 1 : 0;
    if (ea !== eb) return eb - ea;
    return sessionsSinceGift(b) - sessionsSinceGift(a);
  });

  const eligibleCount = clients.filter(isEligible).length;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            Fidélité clients
            {eligibleCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                <Gift className="w-3 h-3" /> {eligibleCount} cadeau(x) à offrir
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Un cadeau après {LOYALTY_THRESHOLD} visites · {clients.length} client(s) enregistré(s)
          </p>
        </div>
        <button onClick={() => { setShowForm(!showForm); setError(''); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition whitespace-nowrap ${
            showForm ? 'bg-slate-100 text-slate-600' : 'bg-amber-500 hover:bg-amber-400 text-slate-900'
          }`}>
          {showForm ? 'Annuler' : <><Plus className="w-4 h-4" /> Ajouter</>}
        </button>
      </div>

      {error && <div className="mx-5 mt-4 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}

      {showForm && (
        <form onSubmit={handleAdd} className="px-5 py-4 border-b border-slate-200 bg-slate-50 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Nom du client</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
                placeholder="Ex: Sophie Martin"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Téléphone (optionnel)</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder="Ex: 06 12 34 56 78"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition" />
            </div>
          </div>
          <button type="submit" disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg transition text-sm">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
            Enregistrer le client
          </button>
        </form>
      )}

      {clients.length === 0 ? (
        <p className="text-center text-slate-400 py-12">
          Aucun client enregistré — ajoutez vos clients habituels pour suivre leur fidélité
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {sorted.map((client) => {
            const eligible = isEligible(client);
            const since = sessionsSinceGift(client);
            const remaining = Math.max(0, LOYALTY_THRESHOLD - since);
            const loyal = sessionsFor(client.name) >= LOYALTY_THRESHOLD;
            return (
              <div key={client.id} className={`px-5 py-4 transition ${eligible ? 'bg-amber-50/60' : 'hover:bg-slate-50'}`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-slate-900">{client.name}</p>
                      {loyal && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                          <Award className="w-3 h-3" /> Fidèle
                        </span>
                      )}
                      {eligible && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 animate-pulse">
                          <Gift className="w-3 h-3" /> Cadeau à offrir !
                        </span>
                      )}
                    </div>
                    {client.phone && (
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {client.phone}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {eligible ? (
                      <button onClick={() => handleGiftGiven(client)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition whitespace-nowrap">
                        <Gift className="w-3.5 h-3.5" /> Cadeau offert
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 whitespace-nowrap">
                        <Star className="w-3.5 h-3.5 text-amber-500" />
                        {since}/{LOYALTY_THRESHOLD} visites
                      </span>
                    )}
                    <button onClick={() => handleDelete(client)} aria-label="Supprimer le client"
                      className="text-slate-300 hover:text-red-500 transition text-xs px-2 py-1 rounded hover:bg-red-50">
                      Suppr.
                    </button>
                  </div>
                </div>
                <div className="mt-2.5">
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${eligible ? 'bg-emerald-500' : 'bg-amber-500'}`}
                      style={{ width: `${Math.min((since / LOYALTY_THRESHOLD) * 100, 100)}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
