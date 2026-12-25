import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Loader2, Mic, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, buildSrtContent, downloadTextFile } from '../../lib/api';
import type {
  CreditCosts,
  GeneratedScript,
  RemixVersion,
  ServiceStatus,
  SubtitleSegment,
  VoiceProfile,
} from '../../types';

const LANG_OPTIONS_8 = [
  { id: 'Français', label: 'Français', flag: '🇫🇷' },
  { id: 'Anglais', label: 'Anglais', flag: '🇬🇧' },
  { id: 'Espagnol', label: 'Espagnol', flag: '🇪🇸' },
  { id: 'Allemand', label: 'Allemand', flag: '🇩🇪' },
  { id: 'Portugais', label: 'Portugais', flag: '🇵🇹' },
  { id: 'Italien', label: 'Italien', flag: '🇮🇹' },
  { id: 'Arabe', label: 'Arabe', flag: '🇸🇦' },
  { id: 'Japonais', label: 'Japonais', flag: '🇯🇵' },
];

interface SharedStudioProps {
  services: ServiceStatus;
  costs: CreditCosts;
  onBalanceChange: (b: number) => void;
}

// ============================================================
// 1. GÉNÉRATEUR DE SCRIPTS IA
// ============================================================
export function ScriptStudio({
  costs,
  onBalanceChange,
  onSendToVoice,
}: SharedStudioProps & { onSendToVoice: (text: string) => void }) {
  const [topic, setTopic] = useState('');
  const [platform, setPlatform] = useState('TikTok');
  const [durationSec, setDurationSec] = useState(45);
  const [language, setLanguage] = useState('Français');
  const [style, setStyle] = useState('Dynamique et pédagogique');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [script, setScript] = useState<GeneratedScript | null>(null);
  const [copied, setCopied] = useState(false);

  async function generate() {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ script: GeneratedScript; balance: number }>('/api/ai/script', {
        method: 'POST',
        body: JSON.stringify({ topic, platform, durationSec, language, style }),
      });
      setScript(res.script);
      onBalanceChange(res.balance);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de génération.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="card-light overflow-hidden grid md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 p-6 flex flex-col justify-center gap-1.5">
          <p className="text-xs font-medium text-[#0091EA]">Rédaction structurée · 8 langues</p>
          <h1 className="text-2xl font-bold text-[#111827]">Générateur de scripts IA</h1>
          <p className="text-sm text-[#64748B]">
            Obtenez accroche, introduction, script complet, appel à l’action, description et hashtags. Coût :{' '}
            <span className="font-mono font-semibold text-[#111827] tabular-nums">{costs.scriptGenerate} crédit</span>
          </p>
        </div>
        <div className="md:col-span-5 relative min-h-[140px] bg-[#F1F5F9]">
          <img
            src="/src/assets/images/studio_banner_script_16x9_1798059547898.jpg"
            alt="Espace d’écriture de script NEXORA AI"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 card-light p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">Sujet de la vidéo</label>
            <textarea
              rows={4}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ex. 3 erreurs courantes quand on lance une boutique en ligne en Afrique de l’Ouest..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#00BFFF]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Plateforme</label>
              <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm">
                <option>TikTok</option>
                <option>Instagram Reels</option>
                <option>YouTube Shorts</option>
                <option>YouTube</option>
                <option>LinkedIn</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Durée ({durationSec}s)</label>
              <input type="number" min={15} max={300} value={durationSec} onChange={(e) => setDurationSec(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Langue</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm">
                {LANG_OPTIONS_8.map((l) => (
                  <option key={l.id} value={l.id}>{l.flag} {l.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Style</label>
              <select value={style} onChange={(e) => setStyle(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm">
                <option>Dynamique et pédagogique</option>
                <option>Storytelling captivant</option>
                <option>Expert et rassurant</option>
                <option>Direct et percutant</option>
              </select>
            </div>
          </div>
          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}
          <button
            type="button"
            disabled={loading || !topic.trim()}
            onClick={generate}
            className="btn-cyan w-full py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Générer le script IA</span>
          </button>
        </div>

        <div className="lg:col-span-7 card-light p-6">
          {!script ? (
            <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center text-[#64748B]">
              <p className="font-semibold text-[#111827] mb-1">Votre script structuré apparaîtra ici</p>
              <p className="text-sm max-w-sm">Saisissez un sujet et lancez la génération pour obtenir un script prêt à tourner ou à convertir en voix IA.</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <h2 className="text-lg font-bold text-[#111827]">{script.title}</h2>
                  <p className="text-xs text-[#64748B] mt-1 tabular-nums">Durée estimée : {script.estimatedDurationSec} s · {language} · {platform}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(script.fullScript);
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1800);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] inline-flex items-center gap-1"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copié' : 'Copier'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendToVoice(script.fullScript)}
                    className="btn-cyan px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Transformer en voix IA</span>
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0]">
                  <p className="text-xs font-semibold text-[#0091EA] mb-1">Accroche</p>
                  <p className="text-sm text-[#111827]">{script.hook}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0]">
                  <p className="text-xs font-semibold text-[#0091EA] mb-1">Appel à l’action</p>
                  <p className="text-sm text-[#111827]">{script.cta}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#64748B] mb-1.5">Script complet</p>
                <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-sm text-[#111827] whitespace-pre-wrap leading-relaxed">
                  {script.fullScript}
                </div>
              </div>

              <div className="text-xs text-[#64748B] space-y-1.5">
                <p><strong className="text-[#111827]">Description :</strong> {script.description}</p>
                <p><strong className="text-[#111827]">Hashtags :</strong> {script.hashtags.join(' ')}</p>
                <p><strong className="text-[#111827]">Mots-clés :</strong> {script.keywords.join(' · ')}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 2. GÉNÉRATEUR DE VOIX IA (Gemini TTS réel + ElevenLabs hook)
// ============================================================
export function VoiceStudio({
  services,
  costs,
  onBalanceChange,
  initialText,
}: SharedStudioProps & { initialText: string }) {
  const audioInputRef = useRef<HTMLInputElement>(null);
  const audioPlayerRef = useRef<HTMLAudioElement>(null);
  const [text, setText] = useState(initialText);
  const [provider, setProvider] = useState<'gemini_tts' | 'elevenlabs'>('gemini_tts');
  const [voice, setVoice] = useState('Kore');
  const [language, setLanguage] = useState('fr-FR');
  const [emotion, setEmotion] = useState('Voix claire, chaleureuse et professionnelle');
  const [speed, setSpeed] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioMime, setAudioMime] = useState('audio/wav');

  // Cloning consent form + saved profiles
  const [cloneName, setCloneName] = useState('');
  const [cloneConsent, setCloneConsent] = useState(false);
  const [cloneMsg, setCloneMsg] = useState<string | null>(null);
  const [savedVoices, setSavedVoices] = useState<VoiceProfile[]>([]);

  async function loadVoices() {
    try {
      const res = await apiRequest<{ voices: VoiceProfile[] }>('/api/voices');
      setSavedVoices(res.voices);
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    loadVoices();
  }, []);

  useEffect(() => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.playbackRate = speed;
    }
  }, [speed, audioUrl]);

  async function synthesize() {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ audioBase64: string; mimeType: string; balance: number }>('/api/ai/voice', {
        method: 'POST',
        body: JSON.stringify({ text, provider, voice, language, emotion }),
      });
      setAudioMime(res.mimeType);
      setAudioUrl(`data:${res.mimeType};base64,${res.audioBase64}`);
      onBalanceChange(res.balance);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de génération vocale.');
    } finally {
      setLoading(false);
    }
  }

  async function submitCloneProfile() {
    setCloneMsg(null);
    try {
      const res = await apiRequest<{ elevenLabsConfigured: boolean }>('/api/voices', {
        method: 'POST',
        body: JSON.stringify({ name: cloneName, language, gender: 'neutral', consentConfirmed: cloneConsent }),
      });
      setCloneName('');
      setCloneConsent(false);
      await loadVoices();
      setCloneMsg(
        res.elevenLabsConfigured
          ? 'Profil vocal enregistré avec consentement.'
          : 'Consentement enregistré. ElevenLabs n’est pas encore configuré (ELEVENLABS_API_KEY manquant côté serveur).',
      );
    } catch (err) {
      setCloneMsg(err instanceof Error ? err.message : 'Erreur.');
    }
  }

  async function removeVoiceProfile(id: string) {
    setCloneMsg(null);
    try {
      await apiRequest(`/api/voices/${id}`, { method: 'DELETE' });
      await loadVoices();
    } catch (err) {
      setCloneMsg(err instanceof Error ? err.message : 'Impossible de supprimer ce profil vocal.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Générateur de voix IA</h1>
        <p className="text-sm text-[#64748B] mt-1">
          Convertissez vos scripts en narration audio réaliste. Coût :{' '}
          <span className="font-mono font-semibold text-[#111827] tabular-nums">{costs.voiceGenerate} crédits</span>
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 card-light p-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setProvider('gemini_tts')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
                provider === 'gemini_tts' ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]' : 'bg-white border-[#E2E8F0] text-[#64748B]'
              }`}
            >
              Moteur Voix IA intégré {services.geminiConfigured ? '(Actif)' : '(Non configuré)'}
            </button>
            <button
              type="button"
              onClick={() => setProvider('elevenlabs')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
                provider === 'elevenlabs' ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]' : 'bg-white border-[#E2E8F0] text-[#64748B]'
              }`}
            >
              ElevenLabs {services.elevenLabsConfigured ? '(Actif)' : '(Service non configuré)'}
            </button>
          </div>

          <textarea
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Collez ou écrivez le texte à lire par la voix IA..."
            className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#00BFFF]"
          />

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Voix</label>
              <select value={voice} onChange={(e) => setVoice(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm">
                <option value="Kore">Kore (Féminine)</option>
                <option value="Zephyr">Zephyr (Féminine douce)</option>
                <option value="Puck">Puck (Masculine)</option>
                <option value="Charon">Charon (Masculine grave)</option>
                <option value="Fenrir">Fenrir (Masculine posée)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Langue</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm">
                <option value="fr-FR">Français</option>
                <option value="en-US">Anglais (US)</option>
                <option value="es-ES">Espagnol</option>
                <option value="pt-BR">Portugais</option>
                <option value="de-DE">Allemand</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Intonation</label>
              <select value={emotion} onChange={(e) => setEmotion(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm">
                <option>Voix claire, chaleureuse et professionnelle</option>
                <option>Dynamique et enthousiaste</option>
                <option>Calme et pédagogique</option>
                <option>Sérieuse et informative</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-xs font-semibold text-[#111827] flex items-center gap-3">
              <span>Vitesse de lecture : {speed}x</span>
              <input
                type="range"
                min={0.75}
                max={1.5}
                step={0.05}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-28 accent-[#00BFFF]"
              />
            </label>
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importer un audio local</span>
            </button>
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setAudioUrl(URL.createObjectURL(f));
                  setAudioMime(f.type || 'audio/mp3');
                }
              }}
            />
          </div>

          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

          <button
            type="button"
            disabled={loading || !text.trim()}
            onClick={synthesize}
            className="btn-cyan px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
            <span>Générer la narration audio</span>
          </button>

          {audioUrl && (
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] space-y-3">
              <audio ref={audioPlayerRef} controls src={audioUrl} className="w-full" />
              <a
                href={audioUrl}
                download={`nexora-voix-${Date.now()}.${audioMime === 'audio/mpeg' ? 'mp3' : 'wav'}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0091EA] hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Télécharger le fichier audio</span>
              </a>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 card-light p-6 space-y-4">
          <h2 className="text-base font-bold text-[#111827]">Clonage de voix (consentement requis)</h2>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Pour connecter ElevenLabs, ajoutez <code className="font-mono bg-[#F5F7FA] px-1 py-0.5 rounded">ELEVENLABS_API_KEY</code> dans <strong>Settings &gt; Secrets</strong>. Le clonage n’est autorisé qu’avec l’accord explicite du propriétaire de la voix.
          </p>
          <input
            type="text"
            value={cloneName}
            onChange={(e) => setCloneName(e.target.value)}
            placeholder="Nom de votre profil vocal"
            className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <label className="flex items-start gap-2.5 text-xs text-[#111827]">
            <input
              type="checkbox"
              checked={cloneConsent}
              onChange={(e) => setCloneConsent(e.target.checked)}
              className="mt-0.5 accent-[#00BFFF]"
            />
            <span>Je confirme détenir le consentement explicite du propriétaire de cette voix.</span>
          </label>
          <button
            type="button"
            disabled={!cloneName.trim() || !cloneConsent}
            onClick={submitCloneProfile}
            className="w-full py-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] disabled:opacity-50"
          >
            Enregistrer le consentement vocal
          </button>
          {cloneMsg && <p className="text-xs text-[#0369A1]">{cloneMsg}</p>}
          {savedVoices.length > 0 && (
            <div className="pt-4 border-t border-[#E2E8F0] space-y-2">
              <p className="text-xs font-semibold text-[#111827]">Profils vocaux enregistrés ({savedVoices.length})</p>
              {savedVoices.map((vp) => (
                <div key={vp.id} className="p-2.5 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#111827] truncate">{vp.name}</p>
                    <p className="text-[#64748B]">{vp.language} · Consentement confirmé</p>
                  </div>
                  <button type="button" onClick={() => removeVoiceProfile(vp.id)} className="p-1 text-[#64748B] hover:text-red-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 3. GÉNÉRATEUR DE SOUS-TITRES IA
// ============================================================
export function SubtitlesStudio({ costs, onBalanceChange }: SharedStudioProps) {
  const audioRef = useRef<HTMLInputElement>(null);
  const [transcript, setTranscript] = useState('');
  const [language, setLanguage] = useState('Français');
  const [durationSec, setDurationSec] = useState(30);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [audioName, setAudioName] = useState<string | null>(null);
  const [audioMime, setAudioMime] = useState('audio/mp3');
  const [preset, setPreset] = useState<'cyan' | 'bold-white' | 'highlight'>('cyan');
  const [position, setPosition] = useState<'top' | 'center' | 'bottom'>('bottom');
  const [fontFamily, setFontFamily] = useState('Plus Jakarta Sans');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [highlightColor, setHighlightColor] = useState('#00BFFF');
  const [segments, setSegments] = useState<SubtitleSegment[]>([]);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleAudioFile(file: File | null) {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setError('Fichier audio trop volumineux (max 15 Mo).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.split(',')[1] || '';
      setAudioBase64(base64);
      setAudioName(file.name);
      setAudioMime(file.type || 'audio/mp3');
      setError(null);
    };
    reader.readAsDataURL(file);
  }

  async function generate() {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ transcript: string; segments: SubtitleSegment[]; balance: number }>(
        '/api/ai/subtitles',
        {
          method: 'POST',
          body: JSON.stringify({ transcript, audioBase64, audioMimeType: audioMime, language, durationSec }),
        },
      );
      setTranscript(res.transcript);
      setSegments(res.segments);
      onBalanceChange(res.balance);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de génération.');
    } finally {
      setLoading(false);
    }
  }

  const posClass = position === 'top' ? 'items-start pt-6' : position === 'center' ? 'items-center' : 'items-end pb-6';
  const sampleSeg = segments[previewIdx] || segments[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Générateur de sous-titres IA</h1>
        <p className="text-sm text-[#64748B] mt-1">
          Transcrivez un fichier audio ou découpez un texte en sous-titres synchronisés style TikTok. Coût :{' '}
          <span className="font-mono font-semibold text-[#111827] tabular-nums">{costs.subtitleGenerate} crédits</span>
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 card-light p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => audioRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{audioName ? `Audio : ${audioName}` : 'Importer un audio (transcription)'}</span>
            </button>
            {audioName && (
              <button
                type="button"
                onClick={() => {
                  setAudioBase64(null);
                  setAudioName(null);
                  if (audioRef.current) audioRef.current.value = '';
                }}
                className="p-2 rounded-xl bg-white border border-[#E2E8F0] text-[#64748B] hover:text-red-600"
                title="Retirer l’audio"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <input ref={audioRef} type="file" accept="audio/*" className="hidden" onChange={(e) => handleAudioFile(e.target.files?.[0] || null)} />
          </div>

          <textarea
            rows={5}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Ou collez le texte de votre vidéo pour générer automatiquement le timing SRT..."
            className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm">
              {LANG_OPTIONS_8.map((l) => (
                <option key={l.id} value={l.id}>{l.flag} {l.label}</option>
              ))}
            </select>
            <input type="number" min={5} max={600} value={durationSec} onChange={(e) => setDurationSec(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums" />
            <select value={position} onChange={(e) => setPosition(e.target.value as 'top' | 'center' | 'bottom')} className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm">
              <option value="bottom">Position : Bas</option>
              <option value="center">Position : Centre</option>
              <option value="top">Position : Haut</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            {([
              { id: 'cyan', label: 'Modèle TikTok Cyan' },
              { id: 'bold-white', label: 'Modèle Contraste Blanc' },
              { id: 'highlight', label: 'Modèle Surligné' },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPreset(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  preset === m.id ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]' : 'bg-white border-[#E2E8F0] text-[#64748B]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <label>
              <span className="block text-[#64748B] mb-1">Police</span>
              <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white">
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                <option value="Manrope">Manrope</option>
                <option value="JetBrains Mono">JetBrains Mono</option>
              </select>
            </label>
            <label>
              <span className="block text-[#64748B] mb-1">Couleur texte</span>
              <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-full h-8 rounded-lg border border-[#E2E8F0] cursor-pointer" />
            </label>
            <label>
              <span className="block text-[#64748B] mb-1">Mot-clé</span>
              <input type="color" value={highlightColor} onChange={(e) => setHighlightColor(e.target.value)} className="w-full h-8 rounded-lg border border-[#E2E8F0] cursor-pointer" />
            </label>
          </div>

          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={loading || (!transcript.trim() && !audioBase64)}
              onClick={generate}
              className="btn-cyan px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Générer les sous-titres</span>
            </button>
            {segments.length > 0 && (
              <button
                type="button"
                onClick={() => downloadTextFile(`nexora-sous-titres-${Date.now()}.srt`, buildSrtContent(segments))}
                className="px-4 py-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-sm font-semibold text-[#111827] inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Exporter .SRT</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Subtitle Preview */}
        <div className="lg:col-span-5 space-y-4">
          <div className="card-light p-4">
            <p className="text-xs font-semibold text-[#64748B] mb-2">Aperçu TikTok (9:16)</p>
            <div className={`relative overflow-hidden w-full aspect-[9/16] max-h-[380px] rounded-xl bg-[#0F172A] flex justify-center px-4 ${posClass}`}>
              <img
                src="/src/assets/images/showcase_coach_9x16_1798059012119.jpg"
                alt="Arrière-plan vidéo verticale pour aperçu de sous-titres"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />
              <div
                style={{ fontFamily, color: preset === 'bold-white' ? '#111827' : textColor }}
                className={`relative z-10 px-4 py-2 rounded-xl text-center font-bold text-base max-w-full ${
                  preset === 'cyan'
                    ? 'bg-[#111827]/85'
                    : preset === 'highlight'
                      ? 'bg-[#00BFFF]'
                      : 'bg-white shadow-md'
                }`}
              >
                {(sampleSeg ? sampleSeg.text : 'Vos sous-titres synchronisés').split(' ').map((word, idx) => {
                  const isKw = sampleSeg?.highlightWords?.some((kw) => word.toLowerCase().includes(kw.toLowerCase()));
                  return (
                    <span
                      key={idx}
                      style={isKw && preset !== 'highlight' ? { color: highlightColor } : undefined}
                    >
                      {word}{' '}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {segments.length > 0 && (
            <div className="card-light max-h-[280px] overflow-y-auto divide-y divide-[#E2E8F0]">
              {segments.map((seg, i) => (
                <div
                  key={seg.index}
                  onClick={() => setPreviewIdx(i)}
                  className={`p-3 text-xs space-y-1.5 cursor-pointer transition-colors ${
                    previewIdx === i ? 'bg-[#ECFAFF]/60' : 'hover:bg-[#F5F7FA]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono text-[#0091EA] tabular-nums">
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      value={seg.startSec}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setSegments((prev) => prev.map((s, idx) => (idx === i ? { ...s, startSec: v } : s)));
                      }}
                      className="w-16 px-1.5 py-0.5 rounded border border-[#E2E8F0] text-[#111827]"
                    />
                    <span>→</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      value={seg.endSec}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setSegments((prev) => prev.map((s, idx) => (idx === i ? { ...s, endSec: v } : s)));
                      }}
                      className="w-16 px-1.5 py-0.5 rounded border border-[#E2E8F0] text-[#111827]"
                    />
                    <span className="text-[#64748B]">s</span>
                  </div>
                  <input
                    value={seg.text}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSegments((prev) => prev.map((s, idx) => (idx === i ? { ...s, text: val } : s)));
                    }}
                    className="w-full px-2 py-1 rounded border border-[#E2E8F0] text-[#111827]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 4. VIRAL REMIX / TRADUCTION VIDÉO
// ============================================================
export function ViralRemixStudio({
  mode,
  costs,
  onBalanceChange,
}: SharedStudioProps & { mode: 'remix' | 'translate' }) {
  const [sourceText, setSourceText] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState('Français');
  const [targets, setTargets] = useState<string[]>(['Anglais', 'Espagnol']);
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9' | '1:1'>('9:16');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [versions, setVersions] = useState<RemixVersion[]>([]);
  const [copiedLang, setCopiedLang] = useState<string | null>(null);

  function toggleLang(lang: string) {
    setTargets((prev) => (prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]));
  }

  async function runRemix() {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ versions: RemixVersion[]; balance: number }>('/api/ai/remix', {
        method: 'POST',
        body: JSON.stringify({
          sourceText,
          sourceLanguage,
          targetLanguages: targets,
          aspectRatio,
          durationSec: 45,
        }),
      });
      setVersions(res.versions);
      onBalanceChange(res.balance);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du remix.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="card-light overflow-hidden grid md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 p-6 flex flex-col justify-center gap-1.5">
          <p className="text-xs font-medium text-[#0091EA]">Localisation internationale · 8 langues</p>
          <h1 className="text-2xl font-bold text-[#111827]">
            {mode === 'remix' ? 'Viral Remix — Adaptation multilingue' : 'Traduction vidéo IA'}
          </h1>
          <p className="text-sm text-[#64748B]">
            Adaptez votre script, appel à l’action et sous-titres pour 8 marchés internationaux. Coût :{' '}
            <span className="font-mono font-semibold text-[#111827] tabular-nums">{costs.translateRemix} crédits</span>
          </p>
        </div>
        <div className="md:col-span-5 relative min-h-[140px] bg-[#F1F5F9]">
          <img
            src="/src/assets/images/studio_banner_remix_16x9_1798059546971.jpg"
            alt="Studio de localisation multilingue NEXORA AI"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="card-light p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">Langue source</label>
            <select value={sourceLanguage} onChange={(e) => setSourceLanguage(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm">
              {LANG_OPTIONS_8.map((l) => (
                <option key={l.id} value={l.id}>{l.flag} {l.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">Format cible</label>
            <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as '9:16' | '16:9' | '1:1')} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm">
              <option value="9:16">9:16 (TikTok / Reels / Shorts)</option>
              <option value="16:9">16:9 (YouTube)</option>
              <option value="1:1">1:1 (LinkedIn / Feed)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#111827] mb-1.5">Langues cibles ({targets.length} sélectionnée{targets.length > 1 ? 's' : ''})</label>
          <div className="flex flex-wrap gap-2">
            {LANG_OPTIONS_8.map((l) => {
              const active = targets.includes(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => toggleLang(l.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                    active ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]' : 'bg-white border-[#E2E8F0] text-[#64748B] hover:border-[#CBD5E1]'
                  }`}
                >
                  <span aria-hidden="true">{l.flag}</span>
                  <span>{l.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <textarea
          rows={5}
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          placeholder="Collez le script ou la transcription de votre vidéo source..."
          className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
        />

        {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={loading || !sourceText.trim() || targets.length === 0}
            onClick={runRemix}
            className="btn-cyan px-6 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Créer {targets.length} version(s)</span>
          </button>
          {versions.length > 0 && (
            <button
              type="button"
              onClick={() => downloadTextFile(`nexora-remix-pack-${Date.now()}.json`, JSON.stringify(versions, null, 2), 'application/json')}
              className="px-4 py-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-sm font-semibold text-[#111827] inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Exportation groupée (JSON)</span>
            </button>
          )}
        </div>
      </div>

      {versions.length > 0 && (
        <div className="grid md:grid-cols-2 gap-5">
          {versions.map((v) => (
            <div key={v.language} className="card-light p-5 space-y-3">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                <div>
                  <p className="text-xs font-semibold text-[#0091EA]">{v.languageLabel}</p>
                  <h3 className="text-base font-bold text-[#111827]">{v.title}</h3>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(v.adaptedScript);
                      setCopiedLang(v.language);
                      window.setTimeout(() => setCopiedLang((prev) => (prev === v.language ? null : prev)), 1800);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] inline-flex items-center gap-1"
                  >
                    {copiedLang === v.language ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedLang === v.language ? 'Copié' : 'Copier'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTextFile(`nexora-${v.language}.srt`, buildSrtContent(v.subtitles))}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827]"
                  >
                    .SRT
                  </button>
                </div>
              </div>
              <p className="text-sm text-[#111827] whitespace-pre-wrap leading-relaxed">{v.adaptedScript}</p>
              <p className="text-xs text-[#64748B]"><strong className="text-[#111827]">CTA :</strong> {v.cta}</p>
              <p className="text-xs text-[#64748B]"><strong className="text-[#111827]">Direction vocale :</strong> {v.voiceDirection}</p>
              <p className="text-xs text-[#0091EA]">{v.hashtags.join(' ')}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// 5. SUPPRESSION DES SOUS-TITRES (Inpainting honnête)
// ============================================================
export function SubtitleRemovalStudio({ services }: { services: ServiceStatus }) {
  const [region, setRegion] = useState('Bas de l’écran (70% – 95%)');
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function tryRemove() {
    setLoading(true);
    setMsg(null);
    try {
      await apiRequest('/api/services/inpaint', {
        method: 'POST',
        body: JSON.stringify({ region }),
      });
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Service non configuré.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Suppression des sous-titres incrustés</h1>
        <p className="text-sm text-[#64748B] mt-1">
          Détection et effacement par API spécialisée d’inpainting vidéo. Aucun retrait fictif n’est simulé.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 card-light p-6 space-y-5">
          <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-sm text-[#111827]">
            Statut du service :{' '}
            <strong className={services.inpaintingConfigured ? 'text-emerald-700' : 'text-amber-700'}>
              {services.inpaintingConfigured ? 'Connecteur détecté' : 'Service non configuré'}
            </strong>
            <p className="text-xs text-[#64748B] mt-1">
              Pour activer ce module en production, configurez la variable serveur{' '}
              <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-[#E2E8F0]">INPAINTING_API_KEY</code>{' '}
              avec un fournisseur spécialisé d’inpainting vidéo. La qualité dépend de la complexité de l’arrière-plan vidéo.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">Zone ciblée</label>
            <select value={region} onChange={(e) => setRegion(e.target.value)} className="w-full max-w-sm px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm">
              <option>Bas de l’écran (70% – 95%)</option>
              <option>Centre de l’écran (35% – 65%)</option>
              <option>Haut de l’écran (5% – 25%)</option>
            </select>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={tryRemove}
            className="btn-cyan px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Vérifier la disponibilité du traitement</span>
          </button>

          {msg && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
              {msg}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 card-light p-4 space-y-3">
          <p className="text-xs font-semibold text-[#64748B]">Aperçu de la zone d’effacement (9:16)</p>
          <div className="relative aspect-[9/16] max-h-[340px] mx-auto rounded-xl overflow-hidden bg-[#0F172A]">
            <img
              src="/src/assets/images/translator_before_9x16_1798056368616.jpg"
              alt="Aperçu de la zone ciblée pour suppression de sous-titres"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div
              className={`absolute inset-x-3 h-[20%] rounded-lg border-2 border-dashed border-[#00BFFF] bg-[#00BFFF]/20 backdrop-blur-[3px] flex items-center justify-center transition-all duration-200 ${
                region.startsWith('Haut')
                  ? 'top-[6%]'
                  : region.startsWith('Centre')
                    ? 'top-[40%]'
                    : 'bottom-[8%]'
              }`}
            >
              <span className="px-2.5 py-1 rounded bg-[#111827]/80 text-white text-[11px] font-semibold">
                Zone ciblée
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
