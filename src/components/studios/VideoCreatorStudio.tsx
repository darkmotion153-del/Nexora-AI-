import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Download,
  Film,
  Link as LinkIcon,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiRequest, downloadTextFile, formatBytes, uploadVideoFile } from '../../lib/api';
import type { CreditCosts, ServiceStatus, VideoAnalysisPlan, VideoRecord } from '../../types';

interface ImportedClip {
  id: string;
  name: string;
  size: number;
  type: string;
  previewUrl: string | null;
  sourceUrl: string | null;
  file?: File;
  uploadedId?: string;
  uploading?: boolean;
}

interface VideoCreatorStudioProps {
  mode: 'create' | 'autocut';
  services: ServiceStatus;
  costs: CreditCosts;
  onBalanceChange: (newBalance: number) => void;
  onCreatedVideo: (video: VideoRecord) => void;
  onOpenEditor: () => void;
}

const STEPS = [
  '1. Importation',
  '2. Analyse IA',
  '3. Personnalisation',
  '4. Génération',
  '5. Exportation',
];

export function VideoCreatorStudio({
  mode,
  services,
  costs,
  onBalanceChange,
  onCreatedVideo,
  onOpenEditor,
}: VideoCreatorStudioProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(0);
  const [clips, setClips] = useState<ImportedClip[]>([]);
  const [linkInput, setLinkInput] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9' | '1:1'>('9:16');
  const [targetDuration, setTargetDuration] = useState(45);
  const [editingStyle, setEditingStyle] = useState('Rythme social dynamique');
  const [subtitleStyle, setSubtitleStyle] = useState('TikTok Cyan');
  const [voiceOption, setVoiceOption] = useState('Clara — Naturelle (Féminine)');
  const [musicMood, setMusicMood] = useState('Moderne & énergique');
  const [transitionStyle, setTransitionStyle] = useState('Fondu rapide');
  const [speed, setSpeed] = useState('1.0x');
  const [language, setLanguage] = useState('Français');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<VideoAnalysisPlan | null>(null);
  const [savedVideo, setSavedVideo] = useState<VideoRecord | null>(null);
  const [ffprobeResult, setFfprobeResult] = useState<string | null>(null);
  const [ffprobeLoading, setFfprobeLoading] = useState(false);
  const [exportQuality, setExportQuality] = useState<'720p' | '1080p' | '4K'>('1080p');
  const clipsRef = useRef<ImportedClip[]>([]);

  useEffect(() => {
    clipsRef.current = clips;
  }, [clips]);

  useEffect(() => {
    return () => {
      for (const c of clipsRef.current) {
        if (c.previewUrl) URL.revokeObjectURL(c.previewUrl);
      }
    };
  }, []);

  function handleFiles(files: FileList | null) {
    if (!files) return;
    const next: ImportedClip[] = [];
    for (const file of Array.from(files)) {
      if (!/^video\/(mp4|quicktime|webm)/.test(file.type) && !/\.(mp4|mov|webm)$/i.test(file.name)) {
        setError('Formats acceptés : MP4, MOV ou WebM.');
        continue;
      }
      if (file.size > 500 * 1024 * 1024) {
        setError(`Fichier trop volumineux : ${file.name} (max 500 Mo en prévisualisation locale).`);
        continue;
      }
      next.push({
        id: `${Date.now()}-${Math.random()}`,
        name: file.name,
        size: file.size,
        type: file.type || 'video/mp4',
        previewUrl: URL.createObjectURL(file),
        sourceUrl: null,
        file,
      });
    }
    setClips((prev) => [...prev, ...next]);
    setError(null);
  }

  async function saveClipToServer(clip: ImportedClip) {
    if (!clip.file || clip.uploading || clip.uploadedId) return;
    if (clip.file.size > 80 * 1024 * 1024) {
      setError(`Le fichier ${clip.name} dépasse la limite serveur (80 Mo).`);
      return;
    }
    setClips((prev) => prev.map((c) => (c.id === clip.id ? { ...c, uploading: true } : c)));
    setError(null);
    try {
      const res = await uploadVideoFile({ file: clip.file, aspectRatio });
      setClips((prev) =>
        prev.map((c) => (c.id === clip.id ? { ...c, uploading: false, uploadedId: res.video.id } : c)),
      );
      onCreatedVideo(res.video);
    } catch (err) {
      setClips((prev) => prev.map((c) => (c.id === clip.id ? { ...c, uploading: false } : c)));
      setError(err instanceof Error ? err.message : 'Échec de l’envoi vers la bibliothèque.');
    }
  }

  function addVideoLink() {
    const trimmed = linkInput.trim();
    if (!trimmed) return;
    try {
      const u = new URL(trimmed);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') {
        throw new Error('URL HTTP ou HTTPS requise.');
      }
      setClips((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          name: u.pathname.split('/').pop() || u.hostname,
          size: 0,
          type: 'url/external',
          previewUrl: null,
          sourceUrl: u.toString(),
        },
      ]);
      setLinkInput('');
      setError(null);
    } catch {
      setError('Veuillez saisir un lien vidéo valide (https://...).');
    }
  }

  function removeClip(id: string) {
    setClips((prev) => {
      const target = prev.find((c) => c.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((c) => c.id !== id);
    });
  }

  async function runFfprobeCheck() {
    const firstUrl = clips.find((c) => c.sourceUrl)?.sourceUrl;
    if (!firstUrl) {
      setError('Ajoutez d’abord un lien vidéo public compatible pour l’analyse FFmpeg API.');
      return;
    }
    setFfprobeLoading(true);
    setError(null);
    setFfprobeResult(null);
    try {
      const res = await apiRequest<{ result: unknown }>('/api/services/ffmpeg/analyze', {
        method: 'POST',
        body: JSON.stringify({
          fileUrl: firstUrl,
          instructions: 'What is the resolution, duration, and codec?',
        }),
      });
      setFfprobeResult(JSON.stringify(res.result, null, 2));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur FFmpeg API.');
    } finally {
      setFfprobeLoading(false);
    }
  }

  async function runGeneration(saveAsVideo: boolean) {
    if (clips.length === 0) {
      setError('Importez au moins une vidéo ou ajoutez un lien compatible.');
      return;
    }
    setStep(3);
    setLoading(true);
    setError(null);
    setProgress(12);
    setProgressLabel('Préparation des séquences...');

    const timer = window.setInterval(() => {
      setProgress((prev) => (prev < 82 ? prev + 8 : prev));
    }, 350);

    try {
      setProgressLabel('Analyse IA des scènes, silences et transitions...');
      const res = await apiRequest<{
        plan: VideoAnalysisPlan;
        video: VideoRecord | null;
        balance: number;
      }>('/api/ai/analyze-video', {
        method: 'POST',
        body: JSON.stringify({
          clipNames: clips.map((c) => c.name),
          aspectRatio,
          targetDurationSec: targetDuration,
          editingStyle: `${editingStyle} | Transition: ${transitionStyle} | Vitesse: ${speed} | Musique: ${musicMood} | Sous-titres: ${subtitleStyle} | Voix: ${voiceOption}`,
          language,
          notes,
          createVideoRecord: saveAsVideo,
        }),
      });
      window.clearInterval(timer);
      setProgress(100);
      setProgressLabel('Plan de montage et projet enregistrés.');
      setPlan(res.plan);
      onBalanceChange(res.balance);
      if (res.video) {
        setSavedVideo(res.video);
        onCreatedVideo(res.video);
      }
      setStep(saveAsVideo ? 4 : 1);
    } catch (err) {
      window.clearInterval(timer);
      setProgress(0);
      setError(err instanceof Error ? err.message : 'Échec de l’analyse IA.');
      setStep(2);
    } finally {
      setLoading(false);
    }
  }

  function exportMontagePlanJson() {
    if (!plan) return;
    downloadTextFile(
      `nexora-montage-${Date.now()}.json`,
      JSON.stringify(
        {
          aspectRatio,
          targetDuration,
          exportQuality,
          editingStyle,
          subtitleStyle,
          voiceOption,
          musicMood,
          transitionStyle,
          speed,
          clips: clips.map((c) => ({ name: c.name, sourceUrl: c.sourceUrl })),
          plan,
        },
        null,
        2,
      ),
      'application/json',
    );
  }

  const activeCost = mode === 'create' ? costs.videoCreate : costs.autoMontage;

  return (
    <div className="space-y-6">
      <div className="card-light overflow-hidden grid md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 p-6 flex flex-col justify-center gap-2">
          <p className="text-xs font-medium text-[#0091EA]">
            {mode === 'create' ? 'Création guidée · 5 étapes' : 'Découpe & rythme · IA'}
          </p>
          <h1 className="text-2xl font-bold text-[#111827]">
            {mode === 'create' ? 'Créer une vidéo IA' : 'Montage automatique IA'}
          </h1>
          <p className="text-sm text-[#64748B]">
            Assemblez plusieurs clips courts en une séquence structurée. Coût :{' '}
            <span className="font-mono font-semibold text-[#111827] tabular-nums">{activeCost} crédits</span>
            {' '}(remboursés automatiquement en cas d’échec).
          </p>
          {!services.ffmpegConfigured && (
            <p className="text-xs text-[#64748B] mt-1">
              Rendu serveur FFmpeg : Service non configuré · plan de montage IA et éditeur WebM actifs.
            </p>
          )}
        </div>
        <div className="md:col-span-5 relative min-h-[140px] bg-[#F1F5F9]">
          <img
            src="/src/assets/images/studio_banner_creator_16x9_1798059546199.jpg"
            alt="Poste de création vidéo verticale"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Stepper */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-[#F5F7FA] border border-[#E2E8F0] rounded-xl">
        {STEPS.map((label, idx) => {
          const canNavigate =
            idx === 0 ||
            idx === 2 ||
            (idx === 1 && Boolean(plan)) ||
            (idx === 4 && Boolean(plan || savedVideo));
          return (
            <button
              key={label}
              type="button"
              disabled={!canNavigate}
              onClick={() => canNavigate && setStep(idx)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed ${
                step === idx
                  ? 'bg-white text-[#0091EA] shadow-sm border border-[#E2E8F0]'
                  : idx < step
                    ? 'text-[#111827]'
                    : 'text-[#64748B]'
              }`}
            >
              {idx < step && <Check className="w-3.5 h-3.5 text-[#0091EA]" />}
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Step 0: Import */}
      {step === 0 && (
        <div className="card-light p-6 space-y-6">
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-[#CBD5E1] hover:border-[#00BFFF] rounded-2xl p-8 text-center bg-[#F5F7FA] cursor-pointer transition-colors"
          >
            <div className="w-12 h-12 rounded-2xl bg-white border border-[#E2E8F0] text-[#0091EA] flex items-center justify-center mx-auto mb-3">
              <Upload className="w-6 h-6" />
            </div>
            <p className="font-semibold text-[#111827] mb-1">
              Importer une ou plusieurs vidéos (MP4, MOV, WebM)
            </p>
            <p className="text-xs text-[#64748B]">
              Compatible téléphone Android, iPhone et ordinateur · Prévisualisation locale rapide
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm"
              multiple
              onChange={(e) => handleFiles(e.target.files)}
              className="hidden"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <LinkIcon className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder="Ou coller un lien vidéo compatible (https://...mp4)"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#111827] focus:outline-none focus:border-[#00BFFF]"
              />
            </div>
            <button
              type="button"
              onClick={addVideoLink}
              className="px-4 py-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-sm font-semibold text-[#111827] hover:bg-[#E2E8F0]/60 whitespace-nowrap shrink-0"
            >
              Ajouter le lien
            </button>
          </div>

          {clips.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#111827]">
                Clips importés ({clips.length})
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {clips.map((clip) => (
                  <div key={clip.id} className="border border-[#E2E8F0] rounded-xl overflow-hidden bg-white">
                    {clip.previewUrl ? (
                      <video
                        src={clip.previewUrl}
                        controls
                        className="w-full aspect-video object-cover bg-[#F5F7FA]"
                      />
                    ) : (
                      <div className="w-full aspect-video bg-[#F5F7FA] flex flex-col items-center justify-center p-4 text-center">
                        <Film className="w-6 h-6 text-[#0091EA] mb-2" />
                        <p className="text-xs text-[#64748B] truncate max-w-full">{clip.sourceUrl}</p>
                      </div>
                    )}
                    <div className="p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#111827] truncate">{clip.name}</p>
                        <p className="text-[11px] text-[#64748B] tabular-nums">
                          {clip.size > 0 ? formatBytes(clip.size) : 'Lien externe'}
                          {clip.uploadedId && <span className="text-emerald-700 font-semibold"> · Enregistré</span>}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {clip.file && !clip.uploadedId && (
                          <button
                            type="button"
                            disabled={clip.uploading}
                            onClick={() => saveClipToServer(clip)}
                            className="px-2 py-1 rounded-lg bg-[#ECFAFF] border border-[#00BFFF]/40 text-[11px] font-semibold text-[#0091EA] hover:bg-[#00BFFF]/10 disabled:opacity-50"
                          >
                            {clip.uploading ? 'Envoi...' : 'Sauvegarder'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeClip(clip.id)}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={runFfprobeCheck}
              disabled={ffprobeLoading}
              className="px-4 py-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] hover:bg-[#E2E8F0]/60 inline-flex items-center gap-2"
            >
              {ffprobeLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Analyser le lien via FFmpeg API</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (clips.length === 0) {
                  setError('Ajoutez au moins un clip ou un lien vidéo pour continuer.');
                  return;
                }
                setError(null);
                setStep(2);
              }}
              className="btn-cyan px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <span>Personnaliser le montage</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {ffprobeResult && (
            <pre className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-mono text-[#111827] overflow-x-auto">
              {ffprobeResult}
            </pre>
          )}
        </div>
      )}

      {/* Step 1: AI Analysis Results */}
      {step === 1 && plan && (
        <div className="card-light p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-[#111827] mb-1">Résultat de l’analyse IA</h2>
            <p className="text-sm text-[#64748B] leading-relaxed">{plan.summary}</p>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0]">
              <p className="text-xs text-[#64748B] mb-1">Accroche suggérée</p>
              <p className="text-sm font-medium text-[#111827]">{plan.hookSuggestion}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0]">
              <p className="text-xs text-[#64748B] mb-1">Rythme & musique</p>
              <p className="text-sm font-medium text-[#111827]">{plan.recommendedPacing} · {plan.musicMood}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0]">
              <p className="text-xs text-[#64748B] mb-1">Sous-titres recommandés</p>
              <p className="text-sm font-medium text-[#111827]">{plan.captionStyleRecommendation}</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111827] mb-3">Séquences organisées</h3>
            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl overflow-hidden">
              {plan.scenes.map((scene) => (
                <div key={scene.order} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white">
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">
                      {scene.order}. {scene.clipLabel}
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">{scene.highlightReason}</p>
                  </div>
                  <div className="text-xs font-mono text-[#0091EA] whitespace-nowrap shrink-0 tabular-nums">
                    {scene.startSec}s — {scene.endSec}s · {scene.recommendedTransition}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {plan.detectedSilences.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-[#111827] mb-2">Silences et coupes suggérées</h3>
              <ul className="space-y-1.5 text-xs text-[#64748B]">
                {plan.detectedSilences.map((s, idx) => (
                  <li key={idx} className="font-mono">
                    {s.startSec}s → {s.endSec}s : <span className="font-sans text-[#111827]">{s.action}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap justify-between gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-4 py-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-sm font-semibold text-[#111827]"
            >
              Ajuster les paramètres
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="btn-cyan px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              Aller à l’exportation
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Customize */}
      {step === 2 && (
        <div className="card-light p-6 space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Format</label>
              <div className="grid grid-cols-3 gap-2">
                {(['9:16', '16:9', '1:1'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAspectRatio(r)}
                    className={`py-2 rounded-lg text-xs font-semibold border ${
                      aspectRatio === r
                        ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]'
                        : 'bg-white border-[#E2E8F0] text-[#64748B]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                Durée cible ({targetDuration} s)
              </label>
              <input
                type="range"
                min={15}
                max={180}
                step={5}
                value={targetDuration}
                onChange={(e) => setTargetDuration(Number(e.target.value))}
                className="w-full accent-[#00BFFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Langue</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              >
                <option value="Français">🇫🇷 Français</option>
                <option value="Anglais">🇬🇧 Anglais</option>
                <option value="Espagnol">🇪🇸 Espagnol</option>
                <option value="Allemand">🇩🇪 Allemand</option>
                <option value="Portugais">🇵🇹 Portugais</option>
                <option value="Italien">🇮🇹 Italien</option>
                <option value="Arabe">🇸🇦 Arabe</option>
                <option value="Japonais">🇯🇵 Japonais</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Style de montage</label>
              <select
                value={editingStyle}
                onChange={(e) => setEditingStyle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              >
                <option>Rythme social dynamique</option>
                <option>Documentaire posé</option>
                <option>Présentation produit épurée</option>
                <option>Tutoriel éducatif structuré</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Style de sous-titres</label>
              <select
                value={subtitleStyle}
                onChange={(e) => setSubtitleStyle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              >
                <option>TikTok Cyan</option>
                <option>Minimal blanc</option>
                <option>Mot-clé surligné</option>
                <option>Sans sous-titres</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Voix artificielle (4H / 4F)</label>
              <select
                value={voiceOption}
                onChange={(e) => setVoiceOption(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              >
                <option>Lucas — Dynamique (Homme)</option>
                <option>Théo — Grave (Homme)</option>
                <option>Karim — Posé (Homme)</option>
                <option>Antoine — Naturel (Homme)</option>
                <option>Clara — Naturelle (Féminine)</option>
                <option>Inès — Douce (Féminine)</option>
                <option>Nadia — Journaliste (Féminine)</option>
                <option>Élodie — Énergique (Féminine)</option>
                <option>Voix d’origine</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Ambiance musicale</label>
              <select
                value={musicMood}
                onChange={(e) => setMusicMood(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              >
                <option>Moderne & énergique</option>
                <option>Lo-fi discret</option>
                <option>Corporate inspirant</option>
                <option>Sans musique</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Transitions</label>
              <select
                value={transitionStyle}
                onChange={(e) => setTransitionStyle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              >
                <option>Fondu rapide</option>
                <option>Coupe franche</option>
                <option>Zoom léger</option>
                <option>Glissement latéral</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Vitesse</label>
              <select
                value={speed}
                onChange={(e) => setSpeed(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              >
                <option>0.75x</option>
                <option>1.0x</option>
                <option>1.25x</option>
                <option>1.5x</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              Consignes complémentaires pour l’IA
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex. Commencer par le moment le plus dynamique, garder les chiffres clés à l’écran..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#00BFFF]"
            />
          </div>

          <div className="flex flex-wrap justify-between gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setStep(0)}
              className="px-4 py-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-sm font-semibold text-[#111827]"
            >
              Retour aux clips
            </button>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => runGeneration(false)}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#00BFFF] text-[#0091EA] text-sm font-semibold hover:bg-[#ECFAFF]"
              >
                Analyser seulement
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => runGeneration(true)}
                className="btn-cyan px-5 py-2.5 rounded-xl text-sm font-semibold"
              >
                Générer et sauvegarder ({activeCost} crédits)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Processing */}
      {step === 3 && (
        <div className="card-light p-10 text-center space-y-5">
          <Loader2 className="w-10 h-10 text-[#0091EA] animate-spin mx-auto" />
          <div>
            <h2 className="text-xl font-bold text-[#111827] mb-1">Traitement IA en cours</h2>
            <p className="text-sm text-[#64748B]">{progressLabel}</p>
          </div>
          <div className="max-w-md mx-auto">
            <div className="h-2.5 bg-[#F5F7FA] rounded-full overflow-hidden border border-[#E2E8F0]">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${progress}%`,
                  background: 'linear-gradient(90deg, #00BFFF 0%, #0091EA 100%)',
                }}
              />
            </div>
            <p className="text-xs font-mono text-[#64748B] mt-2 tabular-nums">{progress}%</p>
          </div>
        </div>
      )}

      {/* Step 4: Export */}
      {step === 4 && (
        <div className="card-light p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#111827] mb-1">
                Montage sauvegardé dans votre bibliothèque
              </h2>
              <p className="text-sm text-[#64748B]">
                {savedVideo ? savedVideo.title : 'Plan prêt pour export et montage final.'} · Format {aspectRatio} · {targetDuration}s
              </p>
            </div>
            <select
              value={exportQuality}
              onChange={(e) => setExportQuality(e.target.value as '720p' | '1080p' | '4K')}
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm font-medium"
            >
              <option value="720p">720p HD</option>
              <option value="1080p">1080p Full HD</option>
              <option value="4K">4K (selon source)</option>
            </select>
          </div>

          {!services.ffmpegConfigured && (
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-sm text-[#64748B]">
              <strong className="text-[#111827]">Transcodage MP4 serveur : Service non configuré.</strong>{' '}
              Configurez <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-[#E2E8F0]">FFMPEG_API_KEY</code> côté serveur pour le rendu MP4 automatique. En attendant, vous pouvez ouvrir vos clips dans l’<strong>Éditeur vidéo</strong> pour exporter un fichier vidéo localement ou télécharger le plan de montage JSON.
            </div>
          )}

          {plan && (
            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl">
              {plan.scenes.map((s) => (
                <div key={s.order} className="p-3.5 flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-[#111827]">{s.order}. {s.clipLabel}</span>
                  <span className="text-xs font-mono text-[#64748B] tabular-nums">{s.startSec}s–{s.endSec}s · {s.recommendedTransition}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={exportMontagePlanJson}
              className="btn-cyan px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger le plan de montage (JSON)</span>
            </button>
            <button
              type="button"
              onClick={onOpenEditor}
              className="px-5 py-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-sm font-semibold text-[#111827] hover:bg-[#E2E8F0]/60"
            >
              Ouvrir dans l’Éditeur vidéo
            </button>
            <button
              type="button"
              onClick={() => setStep(0)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#64748B] hover:text-[#111827]"
            >
              Nouvelle modification
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
