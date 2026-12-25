import { useEffect, useState } from 'react';
import { Loader2, Shield } from 'lucide-react';
import { apiRequest, formatDateFr, setAuthToken } from '../lib/api';
import type {
  CreditCosts,
  CreditTransaction,
  Plan,
  ServiceStatus,
  SupportTicket,
  UserProfile,
  VideoJob,
} from '../types';

interface AdminOverview {
  stats: {
    usersCount: number;
    videosCount: number;
    jobsCount: number;
    failedJobsCount: number;
    openTicketsCount: number;
  };
  users: Array<UserProfile & { credits: number; planId: string }>;
  plans: Plan[];
  creditCosts: CreditCosts;
  transactions: CreditTransaction[];
  jobs: VideoJob[];
  tickets: SupportTicket[];
  services: ServiceStatus;
}

type AdminTab = 'users' | 'pricing' | 'logs' | 'support';

export function AdminConsole({
  user,
  onRoleClaimed,
}: {
  user: UserProfile;
  onRoleClaimed: (u: UserProfile) => void;
}) {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(user.role === 'admin');
  const [tab, setTab] = useState<AdminTab>('users');
  const [jobFilter, setJobFilter] = useState<'all' | 'failed' | 'completed' | 'unconfigured'>('all');
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [passcode, setPasscode] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AdminOverview>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Accès refusé.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user.role === 'admin') {
      load();
    }
  }, [user.role]);

  async function claimAdmin() {
    setClaiming(true);
    setError(null);
    try {
      const res = await apiRequest<{ user: UserProfile; token?: string }>('/api/admin/claim', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      if (res.token) setAuthToken(res.token);
      onRoleClaimed(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’activer l’accès administrateur.');
    } finally {
      setClaiming(false);
    }
  }

  function flashSaved(msg: string) {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2500);
  }

  if (user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto card-light p-8 space-y-4">
        <div className="w-11 h-11 rounded-xl bg-[#ECFAFF] text-[#0091EA] flex items-center justify-center">
          <Shield className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-bold text-[#111827]">Activation initiale administrateur</h1>
        <p className="text-sm text-[#64748B] leading-relaxed">
          Définissez le mot de passe administrateur (8 caractères min.) lors de la première configuration, ou saisissez le secret{' '}
          <code className="font-mono bg-[#F5F7FA] px-1 rounded">ADMIN_BOOTSTRAP_PASSCODE</code> s’il est configuré dans{' '}
          <strong>Settings &gt; Secrets</strong>.
        </p>
        {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}
        <input
          type="password"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          placeholder="Mot de passe administrateur"
          className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
        />
        <button
          type="button"
          disabled={claiming || passcode.length < 8}
          onClick={claimAdmin}
          className="btn-cyan w-full py-2.5 rounded-xl text-sm font-semibold"
        >
          {claiming ? 'Activation...' : 'Activer l’espace administrateur'}
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="card-light p-10 text-center">
        <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#0091EA]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between gap-3">
        <span>{error || 'Impossible de charger la console administrateur.'}</span>
        <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold">
          Réessayer
        </button>
      </div>
    );
  }

  async function toggleBlock(userId: string, isBlocked: boolean) {
    setError(null);
    try {
      await apiRequest(`/api/admin/users/${userId}/block`, { method: 'PATCH', body: JSON.stringify({ isBlocked }) });
      flashSaved(isBlocked ? 'Compte bloqué.' : 'Compte débloqué.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour du compte.');
    }
  }

  async function adjustCredits(userId: string, amount: number) {
    setError(null);
    try {
      await apiRequest(`/api/admin/users/${userId}/credits`, {
        method: 'POST',
        body: JSON.stringify({ amount, reason: 'Ajustement depuis la console admin' }),
      });
      flashSaved(`${amount > 0 ? `+${amount}` : amount} crédits appliqués.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’ajustement des crédits.');
    }
  }

  async function updateCost(key: keyof CreditCosts, val: number) {
    setError(null);
    try {
      await apiRequest('/api/admin/credit-costs', {
        method: 'PATCH',
        body: JSON.stringify({ [key]: val }),
      });
      flashSaved(`Coût ${key} mis à jour.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour du coût.');
    }
  }

  async function updatePlan(planId: string, patch: Partial<Plan>) {
    setError(null);
    try {
      await apiRequest(`/api/admin/plans/${planId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      flashSaved(`Offre ${planId.toUpperCase()} mise à jour.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour de l’offre.');
    }
  }

  async function replyTicket(id: string) {
    setError(null);
    try {
      await apiRequest(`/api/admin/tickets/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'resolved', adminReply: replyText[id] || 'Traité.' }),
      });
      flashSaved('Réponse enregistrée.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’envoi de la réponse.');
    }
  }

  const filteredJobs = jobFilter === 'all' ? data.jobs : data.jobs.filter((j) => j.status === jobFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Console Administrateur</h1>
          <p className="text-sm text-[#64748B]">Pilotage des utilisateurs, crédits, tarifs, tâches, transactions et fournisseurs IA.</p>
        </div>
        {savedNotice && (
          <div className="px-3.5 py-2 rounded-xl bg-[#ECFAFF] border border-[#00BFFF]/30 text-xs font-semibold text-[#0369A1]">
            {savedNotice}
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Utilisateurs', val: data.stats.usersCount },
          { label: 'Vidéos', val: data.stats.videosCount },
          { label: 'Tâches', val: data.stats.jobsCount },
          { label: 'Erreurs', val: data.stats.failedJobsCount },
          { label: 'Tickets ouverts', val: data.stats.openTicketsCount },
        ].map((s) => (
          <div key={s.label} className="card-light p-4">
            <p className="text-xs text-[#64748B]">{s.label}</p>
            <p className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">{s.val}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-[#E2E8F0] rounded-xl w-fit">
        {([
          { id: 'users', label: 'Utilisateurs & Crédits' },
          { id: 'pricing', label: 'Tarifs & Coûts IA' },
          { id: 'logs', label: 'Transactions & Tâches' },
          { id: 'support', label: 'Support & API' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === t.id ? 'bg-[#ECFAFF] text-[#0091EA]' : 'text-[#64748B] hover:text-[#111827]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="card-light overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0]">
            <h2 className="text-sm font-bold text-[#111827]">Utilisateurs ({data.users.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] text-xs text-[#64748B]">
                <tr>
                  <th className="text-left px-5 py-3">Utilisateur</th>
                  <th className="text-left px-5 py-3">Plan / Rôle</th>
                  <th className="text-right px-5 py-3">Crédits</th>
                  <th className="text-right px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#111827]">{u.fullName}</p>
                      <p className="text-xs text-[#64748B]">{u.email}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-[#64748B]">
                      {u.planId.toUpperCase()} · {u.role} {u.isBlocked ? '· Bloqué' : ''}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold">{u.credits}</td>
                    <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                      <button type="button" onClick={() => adjustCredits(u.id, 50)} className="text-xs font-semibold text-[#0091EA]">
                        +50 cr.
                      </button>
                      <button type="button" onClick={() => adjustCredits(u.id, -10)} className="text-xs font-semibold text-[#64748B]">
                        -10 cr.
                      </button>
                      {u.id !== user.id && (
                        <button type="button" onClick={() => toggleBlock(u.id, !u.isBlocked)} className="text-xs font-semibold text-red-600">
                          {u.isBlocked ? 'Débloquer' : 'Bloquer'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'pricing' && (
        <div className="space-y-6">
          <div className="card-light p-5">
            <h2 className="text-sm font-bold text-[#111827] mb-3">Coûts en crédits configurables</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {(Object.keys(data.creditCosts) as Array<keyof CreditCosts>).map((k) => (
                <label key={k} className="block text-xs text-[#64748B]">
                  <span className="block mb-1 font-medium text-[#111827]">{k}</span>
                  <input
                    type="number"
                    min={0}
                    defaultValue={data.creditCosts[k]}
                    onBlur={(e) => updateCost(k, Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] font-mono text-sm text-[#111827]"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {data.plans.map((p) => (
              <div key={p.id} className="card-light p-5 space-y-3">
                <h3 className="text-base font-bold text-[#111827]">{p.name}</h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label>
                    <span className="block text-[#64748B] mb-1">EUR / mois</span>
                    <input
                      type="number"
                      min={0}
                      defaultValue={p.priceMonthlyEur}
                      onBlur={(e) => updatePlan(p.id, { priceMonthlyEur: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] font-mono"
                    />
                  </label>
                  <label>
                    <span className="block text-[#64748B] mb-1">EUR annuel</span>
                    <input
                      type="number"
                      min={0}
                      defaultValue={p.priceYearlyEur}
                      onBlur={(e) => updatePlan(p.id, { priceYearlyEur: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] font-mono"
                    />
                  </label>
                  <label>
                    <span className="block text-[#64748B] mb-1">FCFA / mois</span>
                    <input
                      type="number"
                      min={0}
                      defaultValue={p.priceMonthlyXof}
                      onBlur={(e) => updatePlan(p.id, { priceMonthlyXof: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] font-mono"
                    />
                  </label>
                  <label>
                    <span className="block text-[#64748B] mb-1">Crédits / mois</span>
                    <input
                      type="number"
                      min={0}
                      defaultValue={p.monthlyCredits}
                      onBlur={(e) => updatePlan(p.id, { monthlyCredits: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] font-mono"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="space-y-6">
          <div className="card-light overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#111827]">Tâches & Erreurs ({filteredJobs.length})</h2>
              <div className="flex gap-1.5 text-xs">
                {(['all', 'completed', 'failed', 'unconfigured'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setJobFilter(f)}
                    className={`px-2.5 py-1 rounded-lg border ${jobFilter === f ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA] font-semibold' : 'bg-white border-[#E2E8F0] text-[#64748B]'}`}
                  >
                    {f === 'all' ? 'Toutes' : f === 'completed' ? 'OK' : f === 'failed' ? 'Erreurs' : 'Non conf.'}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F5F7FA] text-[#64748B]">
                  <tr>
                    <th className="text-left px-5 py-2.5">Tâche</th>
                    <th className="text-left px-5 py-2.5">Statut</th>
                    <th className="text-right px-5 py-2.5">Crédits</th>
                    <th className="text-right px-5 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filteredJobs.map((j) => (
                    <tr key={j.id}>
                      <td className="px-5 py-2.5">
                        <p className="font-semibold text-[#111827]">{j.title}</p>
                        {j.errorMessage && <p className="text-red-600 mt-0.5">{j.errorMessage}</p>}
                      </td>
                      <td className="px-5 py-2.5 font-semibold">{j.status}{j.creditsRefunded ? ' (remboursé)' : ''}</td>
                      <td className="px-5 py-2.5 text-right font-mono tabular-nums">{j.creditsCost}</td>
                      <td className="px-5 py-2.5 text-right font-mono text-[#64748B] tabular-nums">{formatDateFr(j.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card-light overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0]">
              <h2 className="text-sm font-bold text-[#111827]">Journal des transactions crédits ({data.transactions.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F5F7FA] text-[#64748B]">
                  <tr>
                    <th className="text-left px-5 py-2.5">Description</th>
                    <th className="text-left px-5 py-2.5">Type</th>
                    <th className="text-right px-5 py-2.5">Montant</th>
                    <th className="text-right px-5 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {data.transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="px-5 py-2.5 text-[#111827]">{t.description}</td>
                      <td className="px-5 py-2.5 text-[#64748B]">{t.txType}</td>
                      <td className={`px-5 py-2.5 text-right font-mono font-semibold tabular-nums ${t.amount >= 0 ? 'text-emerald-700' : 'text-[#111827]'}`}>
                        {t.amount > 0 ? `+${t.amount}` : t.amount}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-[#64748B] tabular-nums">{formatDateFr(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'support' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 card-light p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#111827]">Demandes d’assistance ({data.tickets.length})</h2>
            {data.tickets.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">Aucun ticket.</p>
            ) : (
              data.tickets.map((t) => (
                <div key={t.id} className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-[#111827]">{t.subject} — {t.userEmail}</span>
                    <span className="text-[#64748B]">{formatDateFr(t.createdAt)} · {t.status}</span>
                  </div>
                  <p className="text-sm text-[#64748B]">{t.message}</p>
                  <div className="flex gap-2">
                    <input
                      value={replyText[t.id] ?? t.adminReply ?? ''}
                      onChange={(e) => setReplyText((prev) => ({ ...prev, [t.id]: e.target.value }))}
                      placeholder="Votre réponse..."
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs"
                    />
                    <button type="button" onClick={() => replyTicket(t.id)} className="btn-cyan px-3 py-1.5 rounded-lg text-xs font-semibold">
                      Répondre & résoudre
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-5 card-light p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#111827]">Fournisseurs IA & Services</h2>
            <div className="divide-y divide-[#E2E8F0] text-xs">
              {[
                { label: 'Gemini API (GEMINI_API_KEY)', ok: data.services.geminiConfigured },
                { label: 'FFmpeg API (FFMPEG_API_KEY)', ok: data.services.ffmpegConfigured },
                { label: 'ElevenLabs (ELEVENLABS_API_KEY)', ok: data.services.elevenLabsConfigured },
                { label: 'Inpainting vidéo (INPAINTING_API_KEY)', ok: data.services.inpaintingConfigured },
                { label: 'Stripe (STRIPE_SECRET_KEY)', ok: data.services.stripeConfigured },
                { label: 'Paiement générique (PAYMENT_API_KEY)', ok: data.services.paymentGenericConfigured },
                { label: 'Orange Money (ORANGE_MONEY_API_KEY)', ok: data.services.orangeMoneyConfigured },
                { label: 'Mobile Money (MOBILE_MONEY_API_KEY)', ok: data.services.mobileMoneyConfigured },
                { label: 'Supabase (SUPABASE_URL)', ok: data.services.supabaseConfigured },
              ].map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[#111827]">{row.label}</span>
                  <span className={row.ok ? 'text-emerald-700 font-semibold' : 'text-[#64748B]'}>
                    {row.ok ? 'Actif' : 'Non configuré'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
