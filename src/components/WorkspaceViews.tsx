import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  FolderPlus,
  LifeBuoy,
  Loader2,
  Play,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef } from 'react';
import { apiRequest, downloadTextFile, fetchVideoMediaUrl, formatBytes, formatDateFr, uploadVideoFile } from '../lib/api';
import type {
  CreditBalance,
  CreditCosts,
  CreditTransaction,
  Generation,
  Plan,
  Project,
  ServiceStatus,
  SupportTicket,
  UserProfile,
  VideoJob,
  VideoRecord,
} from '../types';

// ============================================================
// BIBLIOTHÈQUE VIDÉO
// ============================================================
export function LibraryView({ onCreateNew }: { onCreateNew: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [previewVideo, setPreviewVideo] = useState<{ title: string; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [vRes, pRes] = await Promise.all([
        apiRequest<{ videos: VideoRecord[] }>(
          `/api/videos?q=${encodeURIComponent(q)}&status=${encodeURIComponent(statusFilter)}&projectId=${encodeURIComponent(projectFilter)}`,
        ),
        apiRequest<{ projects: Project[] }>('/api/projects'),
      ]);
      setVideos(vRes.videos);
      setProjects(pRes.projects);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [statusFilter, projectFilter]);

  async function createProject() {
    if (!newProjectTitle.trim()) return;
    try {
      await apiRequest('/api/projects', {
        method: 'POST',
        body: JSON.stringify({ title: newProjectTitle.trim(), aspectRatio: '9:16', targetLanguage: 'fr' }),
      });
      setNewProjectTitle('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur création projet.');
    }
  }

  async function removeProject(id: string) {
    setError(null);
    try {
      await apiRequest(`/api/projects/${id}`, { method: 'DELETE' });
      if (projectFilter === id) setProjectFilter('all');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la suppression du projet.');
    }
  }

  async function handleDirectUpload(file: File | null) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      await uploadVideoFile({
        file,
        aspectRatio: '9:16',
        projectId: projectFilter !== 'all' && projectFilter !== 'none' ? projectFilter : null,
      });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de l’import.');
    } finally {
      setUploading(false);
    }
  }

  async function openPreview(v: VideoRecord) {
    setError(null);
    try {
      if (v.storageFilename) {
        const blobUrl = await fetchVideoMediaUrl(v.id, false);
        setPreviewVideo({ title: v.title, url: blobUrl });
      } else if (v.sourceUrl) {
        setPreviewVideo({ title: v.title, url: v.sourceUrl });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Aperçu indisponible.');
    }
  }

  function closePreview() {
    if (previewVideo?.url.startsWith('blob:')) URL.revokeObjectURL(previewVideo.url);
    setPreviewVideo(null);
  }

  async function downloadRealVideo(v: VideoRecord) {
    if (!v.storageFilename) {
      downloadTextFile(`${v.title}.json`, JSON.stringify(v, null, 2), 'application/json');
      return;
    }
    try {
      const blobUrl = await fetchVideoMediaUrl(v.id, true);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${v.title}.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Téléchargement impossible.');
    }
  }

  async function saveRename(id: string) {
    if (!renameVal.trim()) return;
    setError(null);
    try {
      await apiRequest(`/api/videos/${id}`, { method: 'PATCH', body: JSON.stringify({ title: renameVal }) });
      setRenamingId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de renommer la vidéo.');
    }
  }

  async function deleteVideo(id: string) {
    setError(null);
    try {
      await apiRequest(`/api/videos/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de supprimer la vidéo.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Bibliothèque vidéo & Projets</h1>
          <p className="text-sm text-[#64748B]">Votre espace personnel isolé : import, aperçu, téléchargement et classement par projets.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="px-4 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-semibold text-[#111827] hover:bg-[#F5F7FA] inline-flex items-center gap-1.5"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>{uploading ? 'Envoi...' : 'Importer MP4 / MOV'}</span>
          </button>
          <input ref={fileRef} type="file" accept="video/mp4,video/quicktime,video/webm" className="hidden" onChange={(e) => handleDirectUpload(e.target.files?.[0] || null)} />
          <button type="button" onClick={onCreateNew} className="btn-cyan px-4 py-2.5 rounded-xl text-sm font-semibold">
            Nouvelle vidéo IA
          </button>
        </div>
      </div>

      {/* Projects bar */}
      <div className="card-light p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setProjectFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${projectFilter === 'all' ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]' : 'bg-white border-[#E2E8F0] text-[#64748B]'}`}
          >
            Tous les projets
          </button>
          {projects.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setProjectFilter(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${projectFilter === p.id ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]' : 'bg-white border-[#E2E8F0] text-[#64748B]'}`}
              >
                {p.title}
              </button>
              <button type="button" onClick={() => removeProject(p.id)} className="text-[#94A3B8] hover:text-red-600 p-1" title="Supprimer le projet">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newProjectTitle}
            onChange={(e) => setNewProjectTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && createProject()}
            placeholder="Créer un dossier projet (ex. Campagne Produit Q1)..."
            className="flex-1 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
          />
          <button type="button" onClick={createProject} disabled={!newProjectTitle.trim()} className="px-4 py-2 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5 disabled:opacity-50">
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Ajouter le projet</span>
          </button>
        </div>
      </div>

      <div className="card-light p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Rechercher par titre..."
            className="w-full pl-9 pr-9 py-2 rounded-xl border border-[#E2E8F0] text-sm"
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ('');
                window.setTimeout(() => load(), 0);
              }}
              aria-label="Effacer la recherche"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#111827]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 p-1 bg-[#F5F7FA] border border-[#E2E8F0] rounded-xl">
          {[
            { id: 'all', label: 'Toutes' },
            { id: 'completed', label: 'Terminées' },
            { id: 'processing', label: 'En cours' },
            { id: 'failed', label: 'Échouées' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                statusFilter === f.id ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      {loading ? (
        <div className="card-light p-10 text-center text-[#64748B]"><Loader2 className="w-5 h-5 animate-spin mx-auto" /></div>
      ) : videos.length === 0 ? (
        <div className="card-light p-12 text-center space-y-3">
          <p className="font-semibold text-[#111827]">Aucune vidéo enregistrée pour le moment</p>
          <p className="text-sm text-[#64748B]">Importez un fichier MP4/MOV/WebM ou créez votre première vidéo IA.</p>
          <button type="button" onClick={onCreateNew} className="btn-cyan px-5 py-2.5 rounded-xl text-sm font-semibold">
            Créer une vidéo
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {videos.map((v, idx) => (
            <div key={v.id} className="card-light overflow-hidden flex flex-col justify-between">
              <div className="relative aspect-[16/9] bg-[#F1F5F9] overflow-hidden">
                <img
                  src={
                    idx % 2 === 0
                      ? '/src/assets/images/studio_banner_creator_16x9_1798059546199.jpg'
                      : '/src/assets/images/studio_banner_editor_16x9_1798059545419.jpg'
                  }
                  alt={v.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/70 via-transparent to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-white font-medium">
                  <span className="tabular-nums">{v.aspectRatio} · {v.resolution}</span>
                  <span>
                    {v.status === 'completed' ? 'Terminée' : v.status === 'failed' ? 'Échouée' : v.status === 'processing' ? 'En cours' : 'Importée'}
                  </span>
                </div>
              </div>
              <div className="p-5 flex flex-col justify-between gap-4 flex-1">
              <div>
                {renamingId === v.id ? (
                  <div className="flex gap-2">
                    <input value={renameVal} onChange={(e) => setRenameVal(e.target.value)} className="flex-1 px-2 py-1 border border-[#00BFFF] rounded-lg text-sm" />
                    <button type="button" onClick={() => saveRename(v.id)} className="px-2.5 py-1 rounded-lg btn-cyan text-xs font-semibold">OK</button>
                  </div>
                ) : (
                  <h3 className="font-bold text-[#111827] truncate">{v.title}</h3>
                )}
                <p className="text-xs text-[#64748B] mt-1 tabular-nums">
                  {v.durationSeconds}s · {v.sizeBytes > 0 ? formatBytes(v.sizeBytes) : 'Projet IA'} · {formatDateFr(v.createdAt)}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0]">
                <div className="flex items-center gap-3">
                  {(v.storageFilename || v.sourceUrl) && (
                    <button
                      type="button"
                      onClick={() => openPreview(v)}
                      className="text-xs font-semibold text-[#111827] hover:text-[#0091EA] inline-flex items-center gap-1"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Lire</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => downloadRealVideo(v)}
                    className="text-xs font-semibold text-[#0091EA] inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{v.storageFilename ? 'Télécharger' : 'Données'}</span>
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(v.id);
                      setRenameVal(v.title);
                    }}
                    className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F5F7FA]"
                    title="Renommer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteVideo(v.id)}
                    className="p-1.5 rounded-lg text-[#64748B] hover:text-red-600 hover:bg-red-50"
                    title="Supprimer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewVideo && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] max-w-2xl w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#111827] truncate">{previewVideo.title}</h3>
              <button type="button" onClick={closePreview} className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F5F7FA]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <video src={previewVideo.url} controls autoPlay className="w-full max-h-[65vh] rounded-xl bg-[#F5F7FA]" />
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// HISTORIQUE
// ============================================================
export function HistoryView() {
  const [jobs, setJobs] = useState<VideoJob[]>([]);
  const [gens, setGens] = useState<Generation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ jobs: VideoJob[]; generations: Generation[] }>('/api/history')
      .then((res) => {
        setJobs(res.jobs);
        setGens(res.generations);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Impossible de charger l’historique.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="card-light p-10 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-[#0091EA]" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Historique des traitements</h1>
        <p className="text-sm text-[#64748B]">Suivez vos tâches asynchrones, résultats IA et remboursements éventuels.</p>
      </div>
      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      <div className="card-light overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-sm font-bold text-[#111827]">Tâches ({jobs.length})</h2>
        </div>
        {jobs.length === 0 ? (
          <p className="p-8 text-sm text-[#64748B] text-center">Aucune tâche enregistrée.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] text-xs text-[#64748B]">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Opération</th>
                  <th className="text-left px-5 py-3 font-semibold">Statut</th>
                  <th className="text-right px-5 py-3 font-semibold">Crédits</th>
                  <th className="text-right px-5 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {jobs.map((j) => (
                  <tr key={j.id} className="hover:bg-[#F5F7FA]/60">
                    <td className="px-5 py-3 font-medium text-[#111827]">
                      {j.title}
                      {j.errorMessage && <p className="text-xs text-red-600 mt-0.5">{j.errorMessage}</p>}
                    </td>
                    <td className="px-5 py-3 text-xs">
                      <span className={j.status === 'completed' ? 'text-emerald-700 font-semibold' : j.status === 'unconfigured' ? 'text-amber-700 font-semibold' : 'text-red-600 font-semibold'}>
                        {j.status === 'completed' ? 'Terminé' : j.status === 'unconfigured' ? 'Non configuré' : j.status === 'failed' ? 'Échec' : 'En cours'}
                      </span>
                      {j.creditsRefunded && <span className="ml-2 text-[#64748B]">(Remboursé)</span>}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">{j.creditsCost}</td>
                    <td className="px-5 py-3 text-right text-xs text-[#64748B] tabular-nums">{formatDateFr(j.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {gens.length > 0 && (
        <div className="card-light overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0]">
            <h2 className="text-sm font-bold text-[#111827]">Générations IA ({gens.length})</h2>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {gens.map((g) => (
              <div key={g.id} className="px-5 py-3.5 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-[#111827]">{g.title}</p>
                  <p className="text-xs text-[#64748B]">{g.kind} · {g.language} · {g.provider}</p>
                </div>
                <span className="text-xs font-mono text-[#64748B] tabular-nums">{formatDateFr(g.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// MES CRÉDITS
// ============================================================
export function CreditsView({ onGoPricing }: { onGoPricing: () => void }) {
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [costs, setCosts] = useState<CreditCosts | null>(null);
  const [txs, setTxs] = useState<CreditTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ balance: CreditBalance; costs: CreditCosts; transactions: CreditTransaction[] }>('/api/credits')
      .then((res) => {
        setBalance(res.balance);
        setCosts(res.costs);
        setTxs(res.transactions);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Impossible de charger vos crédits.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="card-light p-10 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-[#0091EA]" /></div>;
  if (error || !balance || !costs) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
        {error || 'Données de crédits indisponibles.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Mes crédits</h1>
          <p className="text-sm text-[#64748B]">Déduction atomique côté serveur avec remboursement automatique en cas d’échec.</p>
        </div>
        <button type="button" onClick={onGoPricing} className="btn-cyan px-4 py-2.5 rounded-xl text-sm font-semibold">
          Voir les abonnements
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-5">
        <div className="card-light p-5">
          <p className="text-xs text-[#64748B] mb-1">Solde actuel</p>
          <p className="text-3xl font-bold text-[#111827] tabular-nums">{balance.balance}</p>
        </div>
        <div className="card-light p-5">
          <p className="text-xs text-[#64748B] mb-1">Crédits offerts</p>
          <p className="text-3xl font-bold text-[#0091EA] tabular-nums">{balance.giftedCredits}</p>
        </div>
        <div className="card-light p-5">
          <p className="text-xs text-[#64748B] mb-1">Expiration</p>
          <p className="text-lg font-semibold text-[#111827] mt-2">{balance.expiresAt ? formatDateFr(balance.expiresAt) : 'Aucune'}</p>
        </div>
      </div>

      <div className="card-light p-5">
        <h2 className="text-sm font-bold text-[#111827] mb-3">Barème des consommations (configurable admin)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#F5F7FA]">Création vidéo : <strong className="font-mono">{costs.videoCreate}</strong></div>
          <div className="p-3 rounded-xl bg-[#F5F7FA]">Montage auto : <strong className="font-mono">{costs.autoMontage}</strong></div>
          <div className="p-3 rounded-xl bg-[#F5F7FA]">Viral Remix : <strong className="font-mono">{costs.translateRemix}</strong></div>
          <div className="p-3 rounded-xl bg-[#F5F7FA]">Voix IA : <strong className="font-mono">{costs.voiceGenerate}</strong></div>
          <div className="p-3 rounded-xl bg-[#F5F7FA]">Sous-titres IA : <strong className="font-mono">{costs.subtitleGenerate}</strong></div>
          <div className="p-3 rounded-xl bg-[#F5F7FA]">Script IA : <strong className="font-mono">{costs.scriptGenerate}</strong></div>
          <div className="p-3 rounded-xl bg-[#F5F7FA]">Inpainting : <strong className="font-mono">{costs.inpainting}</strong></div>
          <div className="p-3 rounded-xl bg-[#F5F7FA]">Analyse FFmpeg : <strong className="font-mono">{costs.ffprobeAnalyze}</strong></div>
        </div>
      </div>

      <div className="card-light overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-sm font-bold text-[#111827]">Historique des mouvements</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F5F7FA] text-xs text-[#64748B]">
              <tr>
                <th className="text-left px-5 py-3">Description</th>
                <th className="text-right px-5 py-3">Montant</th>
                <th className="text-right px-5 py-3">Solde après</th>
                <th className="text-right px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {txs.map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-3 text-[#111827]">{t.description}</td>
                  <td className={`px-5 py-3 text-right font-mono font-semibold tabular-nums ${t.amount >= 0 ? 'text-emerald-700' : 'text-[#111827]'}`}>
                    {t.amount > 0 ? `+${t.amount}` : t.amount}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-[#64748B]">{t.balanceAfter}</td>
                  <td className="px-5 py-3 text-right text-xs text-[#64748B] tabular-nums">{formatDateFr(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ABONNEMENT
// ============================================================
export function SubscriptionView({ plans, services }: { plans: Plan[]; services: ServiceStatus }) {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [provider, setProvider] = useState<'stripe' | 'orange_money' | 'mobile_money'>('stripe');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  async function selectPlan(planId: string) {
    setFeedback(null);
    setLoadingPlan(planId);
    try {
      await apiRequest('/api/subscriptions/checkout', {
        method: 'POST',
        body: JSON.stringify({ planId, billingCycle: billing, provider }),
      });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Service de paiement non configuré.');
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Abonnement et facturation</h1>
          <p className="text-sm text-[#64748B]">Aucun paiement fictif n’est validé : activez vos prestataires réels côté serveur.</p>
        </div>
        <div className="flex items-center p-1 bg-[#F5F7FA] border border-[#E2E8F0] rounded-xl">
          <button type="button" onClick={() => setBilling('monthly')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${billing === 'monthly' ? 'bg-white shadow-sm text-[#111827]' : 'text-[#64748B]'}`}>Mensuel</button>
          <button type="button" onClick={() => setBilling('yearly')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${billing === 'yearly' ? 'bg-white shadow-sm text-[#111827]' : 'text-[#64748B]'}`}>Annuel</button>
        </div>
      </div>

      <div className="card-light p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="text-sm text-[#111827] font-semibold">Moyen de paiement souhaité :</div>
        <div className="flex flex-wrap gap-2">
          {([
            { id: 'stripe', label: `Stripe (${services.stripeConfigured ? 'Configuré' : 'Non configuré'})` },
            { id: 'orange_money', label: `Orange Money (${services.orangeMoneyConfigured || services.paymentGenericConfigured ? 'Clé détectée' : 'Non configuré'})` },
            { id: 'mobile_money', label: `Mobile Money (${services.mobileMoneyConfigured || services.paymentGenericConfigured ? 'Clé détectée' : 'Non configuré'})` },
          ] as const).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setProvider(p.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                provider === p.id ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]' : 'bg-white border-[#E2E8F0] text-[#64748B]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          {feedback}
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div key={plan.id} className="card-light p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#0091EA]">{plan.targetAudience}</p>
              <h3 className="text-xl font-bold text-[#111827] mt-1">{plan.name}</h3>
              <p className="text-3xl font-bold text-[#111827] mt-4 tabular-nums">
                {billing === 'monthly' ? plan.priceMonthlyEur : plan.priceYearlyEur} €
                <span className="text-sm font-normal text-[#64748B]"> / mois</span>
              </p>
              <p className="text-xs text-[#64748B] mt-1 tabular-nums">
                {(billing === 'monthly' ? plan.priceMonthlyXof : plan.priceYearlyXof).toLocaleString('fr-FR')} FCFA / mois · {plan.monthlyCredits} crédits
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-[#111827]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#0091EA] mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              disabled={loadingPlan === plan.id}
              onClick={() => selectPlan(plan.id)}
              className="btn-cyan mt-6 w-full py-2.5 rounded-xl text-sm font-semibold"
            >
              {loadingPlan === plan.id ? 'Vérification...' : `Activer ${plan.name}`}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// PARAMÈTRES & EXPORT SQL SUPABASE
// ============================================================
export function SettingsView({
  user,
  pendingVerificationCode,
  services,
  onUserUpdated,
  onAccountDeleted,
}: {
  user: UserProfile;
  pendingVerificationCode: string | null;
  services: ServiceStatus;
  onUserUpdated: (u: UserProfile) => void;
  onAccountDeleted: () => void;
}) {
  const [fullName, setFullName] = useState(user.fullName);
  const [verifyCode, setVerifyCode] = useState(pendingVerificationCode || '');
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function saveProfile() {
    setMsg(null);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/account/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName }),
      });
      onUserUpdated(res.user);
      setMsg('Profil mis à jour.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Impossible de mettre à jour le profil.');
    }
  }

  async function confirmEmail() {
    setMsg(null);
    try {
      const res = await apiRequest<{ user: UserProfile; message: string }>('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ code: verifyCode }),
      });
      onUserUpdated(res.user);
      setMsg(res.message);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Code invalide.');
    }
  }

  async function downloadSupabaseSql() {
    setMsg(null);
    try {
      const res = await apiRequest<{ filename: string; sql: string }>('/api/public/supabase-sql');
      downloadTextFile(res.filename, res.sql, 'application/sql');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Téléchargement du SQL impossible.');
    }
  }

  async function downloadDeployGuide() {
    setMsg(null);
    try {
      const res = await apiRequest<{ filename: string; markdown: string }>('/api/public/deploy-guide');
      downloadTextFile(res.filename, res.markdown, 'text/markdown;charset=utf-8');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Téléchargement du guide impossible.');
    }
  }

  async function deleteAccount() {
    setMsg(null);
    try {
      await apiRequest('/api/account', { method: 'DELETE' });
      onAccountDeleted();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Impossible de supprimer le compte.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="card-light overflow-hidden grid md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 p-6 flex flex-col justify-center gap-1">
          <p className="text-xs font-medium text-[#0091EA]">Espace personnel isolé</p>
          <h1 className="text-2xl font-bold text-[#111827]">Paramètres & Déploiement</h1>
          <p className="text-sm text-[#64748B]">Gérez votre profil, vos préférences et la configuration Supabase / API.</p>
        </div>
        <div className="md:col-span-5 relative min-h-[120px] bg-[#F1F5F9]">
          <img
            src="/src/assets/images/studio_banner_remix_16x9_1798059546971.jpg"
            alt="Configuration et sécurité NEXORA AI"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-[#ECFAFF] border border-[#00BFFF]/30 text-[#0369A1] text-sm">{msg}</div>}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card-light p-6 space-y-4">
          <h2 className="text-base font-bold text-[#111827]">Profil personnel</h2>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Nom complet</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Adresse e-mail</label>
            <input disabled value={user.email} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] text-sm text-[#64748B]" />
          </div>
          <button type="button" onClick={saveProfile} className="btn-cyan px-4 py-2 rounded-xl text-sm font-semibold">
            Enregistrer le profil
          </button>

          {!user.emailVerified && (
            <div className="pt-4 border-t border-[#E2E8F0] space-y-2">
              <p className="text-xs font-semibold text-[#111827]">Vérifier l’adresse e-mail</p>
              {pendingVerificationCode && (
                <p className="text-xs text-[#64748B]">
                  Code de vérification généré : <code className="font-mono bg-[#F5F7FA] px-1.5 py-0.5 rounded">{pendingVerificationCode}</code>
                </p>
              )}
              <div className="flex gap-2">
                <input value={verifyCode} onChange={(e) => setVerifyCode(e.target.value)} placeholder="Code de vérification" className="flex-1 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-mono" />
                <button type="button" onClick={confirmEmail} className="px-4 py-2 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold">Vérifier</button>
              </div>
            </div>
          )}
        </div>

        <div className="card-light p-6 space-y-4">
          <h2 className="text-base font-bold text-[#111827]">Schéma Supabase & État des API</h2>
          <div className="space-y-2 text-xs">
            {[
              { label: 'Moteur IA (Scripts / Analyse / Traduction / TTS)', ok: services.geminiConfigured },
              { label: 'FFmpeg API (Analyse média distante)', ok: services.ffmpegConfigured },
              { label: 'ElevenLabs (Clonage & Voix externe)', ok: services.elevenLabsConfigured },
              { label: 'Inpainting (Suppression sous-titres incrustés)', ok: services.inpaintingConfigured },
              { label: 'Stripe / Paiements', ok: services.stripeConfigured || services.paymentGenericConfigured },
              { label: 'Orange Money / Mobile Money', ok: services.orangeMoneyConfigured || services.mobileMoneyConfigured || services.paymentGenericConfigured },
            ].map((s) => (
              <div key={s.label} className="flex items-center justify-between py-2 border-b border-[#E2E8F0] last:border-0">
                <span className="text-[#111827]">{s.label}</span>
                <span className={s.ok ? 'text-emerald-700 font-semibold' : 'text-[#64748B]'}>
                  {s.ok ? 'Configuré' : 'Service non configuré'}
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={downloadSupabaseSql}
              className="w-full py-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] inline-flex items-center justify-center gap-2 hover:bg-[#E2E8F0]/60"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger le SQL Supabase (14 tables + RLS)</span>
            </button>
            <button
              type="button"
              onClick={downloadDeployGuide}
              className="w-full py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0091EA] inline-flex items-center justify-center gap-2 hover:bg-[#ECFAFF]"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger le guide de déploiement & API</span>
            </button>
          </div>
        </div>
      </div>

      <div className="card-light p-6 border-red-200">
        <h2 className="text-base font-bold text-red-700 mb-1">Zone sensible : Suppression du compte</h2>
        <p className="text-sm text-[#64748B] mb-4">Cette action supprime définitivement votre profil, vos vidéos, crédits et historiques.</p>
        {!confirmDelete ? (
          <button type="button" onClick={() => setConfirmDelete(true)} className="px-4 py-2 rounded-xl border border-red-300 text-red-700 text-sm font-semibold hover:bg-red-50">
            Supprimer mon compte
          </button>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={deleteAccount} className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold">
              Confirmer la suppression définitive
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="px-4 py-2 rounded-xl bg-[#F5F7FA] text-sm font-semibold">
              Annuler
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// ASSISTANCE
// ============================================================
export function SupportView() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('technique');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMsg, setSentMsg] = useState<string | null>(null);

  async function load() {
    try {
      const res = await apiRequest<{ tickets: SupportTicket[] }>('/api/support/tickets');
      setTickets(res.tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de charger les demandes.');
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function sendTicket() {
    if (!subject.trim() || !message.trim()) return;
    setLoading(true);
    setError(null);
    setSentMsg(null);
    try {
      await apiRequest('/api/support/tickets', {
        method: 'POST',
        body: JSON.stringify({ subject, category, message }),
      });
      setSubject('');
      setMessage('');
      setSentMsg('Votre demande a bien été transmise à l’équipe administrateur.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’envoyer la demande.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Assistance</h1>
        <p className="text-sm text-[#64748B]">Envoyez une demande directement à l’équipe administrateur.</p>
      </div>
      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}
      {sentMsg && <div className="p-3 rounded-xl bg-[#ECFAFF] border border-[#00BFFF]/30 text-[#0369A1] text-sm">{sentMsg}</div>}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 card-light p-6 space-y-4">
          <div className="grid gap-3">
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Objet de la demande" className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm" />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm">
              <option value="technique">Technique</option>
              <option value="facturation">Facturation & crédits</option>
              <option value="api">Configuration API</option>
              <option value="general">Question générale</option>
            </select>
            <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Décrivez votre besoin..." className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm" />
          </div>
          <button type="button" disabled={loading || !subject.trim() || !message.trim()} onClick={sendTicket} className="btn-cyan w-full py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2">
            <LifeBuoy className="w-4 h-4" />
            <span>Envoyer la demande</span>
          </button>
        </div>

        <div className="lg:col-span-7 card-light p-6">
          <h2 className="text-sm font-bold text-[#111827] mb-4">Mes demandes ({tickets.length})</h2>
          {tickets.length === 0 ? (
            <p className="text-sm text-[#64748B] py-8 text-center">Aucune demande envoyée.</p>
          ) : (
            <div className="space-y-4">
              {tickets.map((t) => (
                <div key={t.id} className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#111827]">{t.subject}</span>
                    <span className="text-[#0091EA] font-semibold">{t.status}</span>
                  </div>
                  <p className="text-sm text-[#64748B]">{t.message}</p>
                  {t.adminReply && (
                    <div className="mt-2 p-3 rounded-lg bg-white border border-[#E2E8F0] text-xs text-[#111827]">
                      <strong>Réponse admin :</strong> {t.adminReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
