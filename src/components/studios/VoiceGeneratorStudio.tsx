import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  History,
  Loader2,
  Mic,
  Pause,
  Play,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { CreditCosts, ServiceStatus, VoiceProfile } from '../../types';

interface VoiceGeneratorStudioProps {
  services: ServiceStatus;
  costs: CreditCosts;
  onBalanceChange: (b: number) => void;
  initialText: string;
}

interface StudioVoice {
  id: string;
  name: string;
  gender: 'male' | 'female';
  engineVoice: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  role: string;
  description: string;
  portrait: string;
  styleInstruction: string;
  bars: { warmth: number; energy: number; clarity: number; depth: number };
  previewPitch: number;
  previewRate: number;
}

const STUDIO_VOICES: StudioVoice[] = [
  // 4 VOIX HOMME
  {
    id: 'lucas',
    name: 'Lucas',
    gender: 'male',
    engineVoice: 'Puck',
    role: 'Dynamique · Réseaux sociaux',
    description: 'Voix jeune, rythmée et captivante. Idéale pour TikTok, Reels, Shorts et lancements.',
    portrait: '/src/assets/images/voice_male_lucas_1798058022086.jpg',
    styleInstruction: 'Energetic, upbeat, warm young male creator voice with crisp clear diction',
    bars: { warmth: 72, energy: 94, clarity: 88, depth: 58 },
    previewPitch: 1.05,
    previewRate: 1.1,
  },
  {
    id: 'theo',
    name: 'Théo',
    gender: 'male',
    engineVoice: 'Charon',
    role: 'Grave · Documentaire',
    description: 'Timbre profond, posé et crédible. Parfait pour documentaires, récits et voix cinématographiques.',
    portrait: '/src/assets/images/voice_male_theo_1798058023219.jpg',
    styleInstruction: 'Deep resonant authoritative male documentary narrator, calm steady pacing',
    bars: { warmth: 84, energy: 55, clarity: 86, depth: 96 },
    previewPitch: 0.78,
    previewRate: 0.92,
  },
  {
    id: 'karim',
    name: 'Karim',
    gender: 'male',
    engineVoice: 'Fenrir',
    role: 'Posé · Corporate & Pro',
    description: 'Baryton chaleureux et rassurant. Conçu pour formations, présentations business et e-learning.',
    portrait: '/src/assets/images/voice_male_karim_1798058024074.jpg',
    styleInstruction: 'Warm confident baritone male corporate presenter voice, articulate and reassuring',
    bars: { warmth: 88, energy: 68, clarity: 92, depth: 82 },
    previewPitch: 0.88,
    previewRate: 0.98,
  },
  {
    id: 'antoine',
    name: 'Antoine',
    gender: 'male',
    engineVoice: 'Puck',
    role: 'Naturel · Podcast & Vlog',
    description: 'Ton conversationnel et fluide avec pauses naturelles. Excellent pour podcasts et storytelling.',
    portrait: '/src/assets/images/voice_male_antoine_1798058023168.jpg',
    styleInstruction: 'Relaxed warm conversational male podcast host, friendly natural pauses, mid-low register',
    bars: { warmth: 90, energy: 64, clarity: 84, depth: 70 },
    previewPitch: 0.95,
    previewRate: 0.96,
  },
  // 4 VOIX FEMME
  {
    id: 'clara',
    name: 'Clara',
    gender: 'female',
    engineVoice: 'Kore',
    role: 'Naturelle · Chaleureuse',
    description: 'Voix claire, souriante et fluide. Très polyvalente pour tutoriels, vlogs et vidéos explicatives.',
    portrait: '/src/assets/images/voice_female_clara_1798058021906.jpg',
    styleInstruction: 'Clear, warm, friendly modern female creator voice with natural engaging pacing',
    bars: { warmth: 92, energy: 76, clarity: 94, depth: 56 },
    previewPitch: 1.12,
    previewRate: 1.0,
  },
  {
    id: 'ines',
    name: 'Inès',
    gender: 'female',
    engineVoice: 'Zephyr',
    role: 'Douce · Storytelling',
    description: 'Timbre apaisant, délicat et expressif. Pensé pour récits, guides bien-être et narration longue.',
    portrait: '/src/assets/images/voice_female_ines_1798058024468.jpg',
    styleInstruction: 'Soft, gentle, soothing expressive female storyteller voice with tender pacing',
    bars: { warmth: 95, energy: 50, clarity: 86, depth: 62 },
    previewPitch: 1.18,
    previewRate: 0.92,
  },
  {
    id: 'nadia',
    name: 'Nadia',
    gender: 'female',
    engineVoice: 'Kore',
    role: 'Journaliste · Professionnelle',
    description: 'Diction impeccable, ton sérieux et articulé. Idéale pour actualités, analyses et contenu B2B.',
    portrait: '/src/assets/images/voice_female_nadia_1798058040371.jpg',
    styleInstruction: 'Crisp, articulate, poised authoritative female news anchor voice, balanced cadence',
    bars: { warmth: 74, energy: 72, clarity: 97, depth: 72 },
    previewPitch: 1.04,
    previewRate: 1.02,
  },
  {
    id: 'elodie',
    name: 'Élodie',
    gender: 'female',
    engineVoice: 'Zephyr',
    role: 'Énergique · Publicité',
    description: 'Voix lumineuse, dynamique et enthousiaste. Parfaite pour publicités, promos et vidéos produit.',
    portrait: '/src/assets/images/voice_female_elodie_1798058041235.jpg',
    styleInstruction: 'Bright, enthusiastic, upbeat smiling female commercial presenter voice, lively energy',
    bars: { warmth: 80, energy: 96, clarity: 92, depth: 48 },
    previewPitch: 1.24,
    previewRate: 1.12,
  },
];

interface VoiceLang {
  id: string;
  label: string;
  native: string;
  flag: string;
  accent: string;
  sample: string;
  rtl?: boolean;
}

const LANGUAGES: VoiceLang[] = [
  {
    id: 'fr-FR',
    label: 'Français',
    native: 'Français',
    flag: '🇫🇷',
    accent: 'Standard FR',
    sample: 'Bienvenue sur NEXORA AI. En quelques secondes, transformez votre script en une voix off naturelle, claire et prête à être intégrée à vos vidéos.',
  },
  {
    id: 'en-US',
    label: 'Anglais',
    native: 'English',
    flag: '🇬🇧',
    accent: 'International',
    sample: 'Welcome to NEXORA AI. In just a few seconds, turn your script into a crisp, natural voice-over ready for your next video.',
  },
  {
    id: 'es-ES',
    label: 'Espagnol',
    native: 'Español',
    flag: '🇪🇸',
    accent: 'Neutre ES',
    sample: 'Bienvenido a NEXORA AI. En pocos segundos, convierte tu guion en una voz en off natural y clara lista para tus videos.',
  },
  {
    id: 'de-DE',
    label: 'Allemand',
    native: 'Deutsch',
    flag: '🇩🇪',
    accent: 'Standard DE',
    sample: 'Willkommen bei NEXORA AI. Verwandle dein Skript in wenigen Sekunden in ein klares, natürliches Voice-Over für deine Videos.',
  },
  {
    id: 'pt-BR',
    label: 'Portugais',
    native: 'Português',
    flag: '🇵🇹',
    accent: 'BR / PT',
    sample: 'Bem-vindo ao NEXORA AI. Em poucos segundos, transforme seu roteiro em uma narração natural e envolvente para seus vídeos.',
  },
  {
    id: 'it-IT',
    label: 'Italien',
    native: 'Italiano',
    flag: '🇮🇹',
    accent: 'Standard IT',
    sample: 'Benvenuto su NEXORA AI. In pochi secondi, trasforma il tuo testo in una voce fuori campo naturale e chiara per i tuoi video.',
  },
  {
    id: 'ar-SA',
    label: 'Arabe',
    native: 'العربية',
    flag: '🇸🇦',
    accent: 'Moderne AR',
    sample: 'مرحبًا بك في نيكسورا. خلال ثوانٍ معدودة، حوّل نصك إلى تعليق صوتي واضح وطبيعي جاهز للنشر في فيديوهاتك.',
    rtl: true,
  },
  {
    id: 'ja-JP',
    label: 'Japonais',
    native: '日本語',
    flag: '🇯🇵',
    accent: 'Standard JP',
    sample: 'NEXORA AIへようこそ。数秒で、あなたの原稿を自然で聞き取りやすい動画用ナレーションに変換できます。',
  },
];

const TONE_PRESETS = [
  { id: 'natural', label: 'Naturel', instruction: 'natural, authentic, well-paced' },
  { id: 'energetic', label: 'Énergique', instruction: 'energetic, enthusiastic, engaging social media pace' },
  { id: 'documentary', label: 'Documentaire', instruction: 'calm, reflective, cinematic documentary tone' },
  { id: 'commercial', label: 'Publicitaire', instruction: 'confident, persuasive, bright commercial read' },
  { id: 'storytelling', label: 'Storytelling', instruction: 'expressive, warm, captivating narrative flow' },
  { id: 'educational', label: 'Pédagogique', instruction: 'clear, articulate, calm teaching tone' },
];

interface AudioHistoryItem {
  id: string;
  voiceName: string;
  voicePortrait: string;
  gender: 'male' | 'female';
  languageLabel: string;
  flag: string;
  toneLabel: string;
  textPreview: string;
  url: string;
  mimeType: string;
  createdAt: string;
}

function fmtSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const s = Math.floor(sec);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawRoundedBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
  ctx.fill();
}

export function VoiceGeneratorStudio({
  services,
  costs,
  onBalanceChange,
  initialText,
}: VoiceGeneratorStudioProps) {
  const audioInputRef = useRef<HTMLInputElement>(null);
  const audioElRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const warmthNodeRef = useRef<BiquadFilterNode | null>(null);
  const clarityNodeRef = useRef<BiquadFilterNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceConnectedRef = useRef<boolean>(false);
  const rafRef = useRef<number | null>(null);
  const blobUrlsRef = useRef<string[]>([]);

  const [mainTab, setMainTab] = useState<'studio' | 'cloning'>('studio');
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female'>('all');
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('clara');
  const [selectedLangId, setSelectedLangId] = useState<string>('fr-FR');
  const [provider, setProvider] = useState<'gemini_tts' | 'elevenlabs'>('gemini_tts');
  const [text, setText] = useState(initialText || '');
  const [previewingId, setPreviewingId] = useState<string | null>(null);

  // Pro voice-over controls
  const [toneId, setToneId] = useState<string>('natural');
  const [speed, setSpeed] = useState<number>(1.0);
  const [warmthDb, setWarmthDb] = useState<number>(1.5);
  const [clarityDb, setClarityDb] = useState<number>(2.0);
  const [volumePct, setVolumePct] = useState<number>(100);
  const [autoPausePolish, setAutoPausePolish] = useState<boolean>(true);

  // Generation & player state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioMime, setAudioMime] = useState('audio/wav');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [history, setHistory] = useState<AudioHistoryItem[]>([]);

  // Cloning profiles
  const [cloneName, setCloneName] = useState('');
  const [cloneConsent, setCloneConsent] = useState(false);
  const [cloneMsg, setCloneMsg] = useState<string | null>(null);
  const [savedVoices, setSavedVoices] = useState<VoiceProfile[]>([]);

  const selectedVoice = STUDIO_VOICES.find((v) => v.id === selectedVoiceId) || STUDIO_VOICES[4];
  const selectedLang = LANGUAGES.find((l) => l.id === selectedLangId) || LANGUAGES[0];
  const selectedTone = TONE_PRESETS.find((t) => t.id === toneId) || TONE_PRESETS[0];

  const filteredVoices =
    genderFilter === 'all' ? STUDIO_VOICES : STUDIO_VOICES.filter((v) => v.gender === genderFilter);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const estDurationSec = Math.max(0, Math.round((wordCount / 2.4) / speed));

  async function loadSavedVoices() {
    try {
      const res = await apiRequest<{ voices: VoiceProfile[] }>('/api/voices');
      setSavedVoices(res.voices);
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    loadSavedVoices();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => undefined);
      }
      blobUrlsRef.current.forEach((u) => {
        if (u.startsWith('blob:')) URL.revokeObjectURL(u);
      });
      blobUrlsRef.current = [];
    };
  }, []);

  // Connect Web Audio EQ graph once for real-time warmth, clarity, gain & waveform analysis
  function ensureWebAudioGraph() {
    const el = audioElRef.current;
    if (!el || sourceConnectedRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(el);
      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowshelf';
      warmth.frequency.value = 180;
      warmth.gain.value = warmthDb;

      const clarity = ctx.createBiquadFilter();
      clarity.type = 'highshelf';
      clarity.frequency.value = 3200;
      clarity.gain.value = clarityDb;

      const gain = ctx.createGain();
      gain.gain.value = volumePct / 100;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;

      source.connect(warmth);
      warmth.connect(clarity);
      clarity.connect(gain);
      gain.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      warmthNodeRef.current = warmth;
      clarityNodeRef.current = clarity;
      gainNodeRef.current = gain;
      analyserRef.current = analyser;
      sourceConnectedRef.current = true;
    } catch {
      /* fallback without Web Audio graph */
    }
  }

  useEffect(() => {
    if (audioElRef.current) audioElRef.current.playbackRate = speed;
  }, [speed, audioUrl]);

  useEffect(() => {
    if (warmthNodeRef.current) warmthNodeRef.current.gain.value = warmthDb;
  }, [warmthDb]);

  useEffect(() => {
    if (clarityNodeRef.current) clarityNodeRef.current.gain.value = clarityDb;
  }, [clarityDb]);

  useEffect(() => {
    if (gainNodeRef.current) gainNodeRef.current.gain.value = volumePct / 100;
  }, [volumePct]);

  // Draw live waveform on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    const barsCount = 56;
    const dataArr = analyserRef.current ? new Uint8Array(analyserRef.current.frequencyBinCount) : null;

    const renderFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.clearRect(0, 0, w, h);

      if (isPlaying && analyserRef.current && dataArr) {
        analyserRef.current.getByteFrequencyData(dataArr);
      }

      const gap = 3;
      const barW = Math.max(2, (w - gap * (barsCount - 1)) / barsCount);
      const progressRatio = duration > 0 ? currentTime / duration : 0;

      for (let i = 0; i < barsCount; i++) {
        let amp = 0.16 + 0.14 * Math.abs(Math.sin(i * 0.45 + 0.8));
        if (isPlaying && dataArr) {
          const idx = Math.floor((i / barsCount) * dataArr.length * 0.85);
          amp = Math.max(0.12, dataArr[idx] / 255);
        } else if (audioUrl) {
          amp = 0.18 + 0.5 * Math.abs(Math.sin(i * 0.38) * Math.cos(i * 0.17));
        }

        const barH = Math.max(4, amp * (h - 10));
        const x = i * (barW + gap);
        const y = (h - barH) / 2;
        const played = i / barsCount <= progressRatio && Boolean(audioUrl);

        ctx2d.fillStyle = played ? '#00BFFF' : isPlaying ? '#7DD3FC' : '#CBD5E1';
        drawRoundedBar(ctx2d, x, y, barW, barH, 3);
      }

      if (isPlaying) {
        rafRef.current = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, audioUrl, currentTime, duration]);

  function previewVoiceLocally(v: StudioVoice) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(selectedLang.sample.slice(0, 90));
      utter.lang = selectedLang.id;
      utter.pitch = v.previewPitch;
      utter.rate = Math.min(1.4, Math.max(0.75, v.previewRate * speed));
      setPreviewingId(v.id);
      utter.onend = () => setPreviewingId(null);
      utter.onerror = () => setPreviewingId(null);
      window.speechSynthesis.speak(utter);
    } catch {
      setPreviewingId(null);
    }
  }

  function insertHelper(snippet: string) {
    setText((prev) => (prev.trim() ? `${prev.trim()} ${snippet}` : snippet));
  }

  function buildFinalScript(raw: string): string {
    if (!autoPausePolish) return raw.trim();
    return raw
      .trim()
      .replace(/\.(\s+)(?=[A-ZÀ-Ÿ])/g, '. ...$1')
      .replace(/([!?])(\s+)/g, '$1 ...$2');
  }

  function base64ToBlobUrl(b64: string, mime: string): string {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    blobUrlsRef.current.push(url);
    return url;
  }

  async function generateVoice() {
    if (!text.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const emotionStyle = `${selectedVoice.styleInstruction}. Tone: ${selectedTone.instruction}. Warmth level: ${warmthDb > 0 ? 'enhanced warm' : 'neutral'}. Clarity: ${clarityDb > 0 ? 'crisp broadcast clarity' : 'natural soft'}.`;
      const res = await apiRequest<{ audioBase64: string; mimeType: string; balance: number }>('/api/ai/voice', {
        method: 'POST',
        body: JSON.stringify({
          text: buildFinalScript(text),
          provider,
          voice: selectedVoice.engineVoice,
          language: selectedLang.id,
          emotion: emotionStyle,
        }),
      });
      const blobUrl = base64ToBlobUrl(res.audioBase64, res.mimeType);
      setAudioMime(res.mimeType);
      setAudioUrl(blobUrl);
      setCurrentTime(0);
      setIsPlaying(false);
      onBalanceChange(res.balance);

      setHistory((prev) => [
        {
          id: `${Date.now()}`,
          voiceName: selectedVoice.name,
          voicePortrait: selectedVoice.portrait,
          gender: selectedVoice.gender,
          languageLabel: selectedLang.label,
          flag: selectedLang.flag,
          toneLabel: selectedTone.label,
          textPreview: text.trim().slice(0, 75),
          url: blobUrl,
          mimeType: res.mimeType,
          createdAt: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        },
        ...prev.slice(0, 7),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la synthèse vocale.');
    } finally {
      setLoading(false);
    }
  }

  function togglePlayPause() {
    const el = audioElRef.current;
    if (!el || !audioUrl) return;
    ensureWebAudioGraph();
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => undefined);
    }
    if (el.paused) {
      el.playbackRate = speed;
      el.play().catch(() => undefined);
    } else {
      el.pause();
    }
  }

  async function submitCloneProfile() {
    setCloneMsg(null);
    try {
      const res = await apiRequest<{ elevenLabsConfigured: boolean }>('/api/voices', {
        method: 'POST',
        body: JSON.stringify({
          name: cloneName,
          language: selectedLang.id,
          gender: selectedVoice.gender,
          consentConfirmed: cloneConsent,
        }),
      });
      setCloneName('');
      setCloneConsent(false);
      await loadSavedVoices();
      setCloneMsg(
        res.elevenLabsConfigured
          ? 'Profil vocal enregistré avec consentement.'
          : 'Consentement enregistré. ElevenLabs nécessite votre clé ELEVENLABS_API_KEY active.',
      );
    } catch (err) {
      setCloneMsg(err instanceof Error ? err.message : 'Impossible d’enregistrer le profil.');
    }
  }

  async function removeVoiceProfile(id: string) {
    setCloneMsg(null);
    try {
      await apiRequest(`/api/voices/${id}`, { method: 'DELETE' });
      await loadSavedVoices();
    } catch (err) {
      setCloneMsg(err instanceof Error ? err.message : 'Suppression impossible.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Studio Top Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={selectedVoice.portrait}
            alt={selectedVoice.name}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-2xl object-cover border border-[#E2E8F0] shadow-sm shrink-0"
          />
          <div>
            <h1 className="text-2xl font-bold text-[#111827] tracking-tight">
              Studio de voix IA
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              {selectedVoice.name} ({selectedVoice.gender === 'male' ? 'Homme' : 'Femme'})
              {' · '}
              {selectedLang.flag} {selectedLang.label}
              {' · '}
              <span className="font-mono font-semibold text-[#111827] tabular-nums">
                {costs.voiceGenerate} crédits
              </span>
            </p>
          </div>
        </div>

        {/* Main view segmented tabs */}
        <div className="flex items-center gap-1 p-1 bg-[#F5F7FA] border border-[#E2E8F0] rounded-xl">
          <button
            type="button"
            onClick={() => setMainTab('studio')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              mainTab === 'studio' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B] hover:text-[#111827]'
            }`}
          >
            8 Voix studio & synthèse
          </button>
          <button
            type="button"
            onClick={() => setMainTab('cloning')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              mainTab === 'cloning' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B] hover:text-[#111827]'
            }`}
          >
            Clonage & profils ({savedVoices.length})
          </button>
        </div>
      </div>

      {mainTab === 'studio' ? (
        <>
          {/* 1. VISUAL 8-VOICE GALLERY (4 HOMME + 4 FEMME) */}
          <section className="card-light p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  Choisissez une voix off (4 Homme · 4 Femme)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Chaque voix dispose d’un timbre acoustique et d’un rythme dédiés, compatibles avec les 8 langues ci-dessous.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#F5F7FA] border border-[#E2E8F0] rounded-xl">
                {([
                  { id: 'all', label: 'Toutes (8)' },
                  { id: 'male', label: '4 Voix Homme' },
                  { id: 'female', label: '4 Voix Femme' },
                ] as const).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setGenderFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      genderFilter === f.id ? 'bg-white text-[#0091EA] shadow-sm' : 'text-[#64748B] hover:text-[#111827]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {filteredVoices.map((v) => {
                const active = v.id === selectedVoiceId;
                const isPrev = previewingId === v.id;
                return (
                  <div
                    key={v.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedVoiceId(v.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedVoiceId(v.id);
                      }
                    }}
                    className={`rounded-2xl border p-4 cursor-pointer transition-all flex flex-col justify-between gap-3.5 ${
                      active
                        ? 'bg-[#ECFAFF]/70 border-[#00BFFF] ring-2 ring-[#00BFFF]/15'
                        : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F5F7FA]/60'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <img
                          src={v.portrait}
                          alt={`Portrait voix ${v.name}`}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-xl object-cover border border-[#E2E8F0] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <h3 className={`text-sm font-bold truncate ${active ? 'text-[#0091EA]' : 'text-[#111827]'}`}>
                              {v.name}
                            </h3>
                            <span
                              className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                                active ? 'bg-[#00BFFF] border-[#00BFFF] text-white' : 'border-[#CBD5E1] bg-white'
                              }`}
                            >
                              {active && <Check className="w-3 h-3" />}
                            </span>
                          </div>
                          <p className="text-[11px] font-medium text-[#64748B] mt-0.5">
                            {v.gender === 'male' ? 'Homme' : 'Femme'}
                          </p>
                          <p className="text-[11px] font-semibold text-[#0091EA] truncate">
                            {v.role}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-[#64748B] leading-relaxed">
                        {v.description}
                      </p>

                      {/* Acoustic profile mini-bars */}
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1 text-[10px] text-[#64748B]">
                        {[
                          { label: 'Chaleur', val: v.bars.warmth },
                          { label: 'Énergie', val: v.bars.energy },
                          { label: 'Clarté', val: v.bars.clarity },
                          { label: 'Profondeur', val: v.bars.depth },
                        ].map((m) => (
                          <div key={m.label} className="space-y-0.5">
                            <div className="flex justify-between">
                              <span>{m.label}</span>
                              <span className="font-mono tabular-nums">{m.val}</span>
                            </div>
                            <div className="h-1 rounded-full bg-[#E2E8F0] overflow-hidden">
                              <div
                                className={`h-full rounded-full ${active ? 'bg-[#00BFFF]' : 'bg-[#94A3B8]'}`}
                                style={{ width: `${m.val}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        previewVoiceLocally(v);
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#00BFFF] text-xs font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-3 h-3" />
                      <span>{isPrev ? 'Lecture...' : 'Écouter un aperçu'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2. TWO-COLUMN STUDIO WORKSPACE */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: 8 Languages + Pro Script Editor */}
            <div className="lg:col-span-7 space-y-6">
              {/* 8 Languages selector with flags */}
              <div className="card-light p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#111827]">
                    Langue de narration (8 langues)
                  </h2>
                  <span className="text-xs text-[#64748B]">
                    Active : {selectedLang.flag} {selectedLang.label} · {selectedLang.accent}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {LANGUAGES.map((l) => {
                    const active = l.id === selectedLangId;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setSelectedLangId(l.id)}
                        className={`px-3 py-2.5 rounded-xl border text-left transition-all flex items-center gap-2 ${
                          active
                            ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA] font-semibold'
                            : 'bg-white border-[#E2E8F0] text-[#111827] hover:bg-[#F5F7FA]'
                        }`}
                      >
                        <span className="text-xl leading-none shrink-0" aria-hidden="true">
                          {l.flag}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{l.label}</p>
                          <p className="text-[10px] text-[#64748B] truncate">{l.native}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Script Editor */}
              <div className="card-light p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#111827]">
                    Texte à transformer en voix off
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setProvider('gemini_tts')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-semibold border ${
                        provider === 'gemini_tts'
                          ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]'
                          : 'bg-white border-[#E2E8F0] text-[#64748B]'
                      }`}
                    >
                      Voix IA intégrée
                    </button>
                    <button
                      type="button"
                      onClick={() => setProvider('elevenlabs')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-semibold border ${
                        provider === 'elevenlabs'
                          ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]'
                          : 'bg-white border-[#E2E8F0] text-[#64748B]'
                      }`}
                    >
                      ElevenLabs {services.elevenLabsConfigured ? '(Actif)' : '(Non conf.)'}
                    </button>
                  </div>
                </div>

                {/* Quick voice improvement tools */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setText(selectedLang.sample)}
                    className="px-3 py-1.5 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] hover:border-[#00BFFF] inline-flex items-center gap-1.5"
                  >
                    <Wand2 className="w-3 h-3 text-[#0091EA]" />
                    <span>Exemple en {selectedLang.label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertHelper('...')}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-[#111827]"
                  >
                    + Pause courte
                  </button>
                  <button
                    type="button"
                    onClick={() => insertHelper('—')}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-[#111827]"
                  >
                    + Pause longue
                  </button>
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-[#111827] inline-flex items-center gap-1.5 ml-auto"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Importer un audio</span>
                  </button>
                  <input
                    ref={audioInputRef}
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const url = URL.createObjectURL(f);
                        setAudioUrl(url);
                        setAudioMime(f.type || 'audio/mp3');
                      }
                    }}
                  />
                </div>

                <textarea
                  rows={6}
                  dir={selectedLang.rtl ? 'rtl' : 'ltr'}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={`Écrivez ou collez votre texte en ${selectedLang.label}...`}
                  className="w-full px-4 py-3 rounded-xl border border-[#E2E8F0] text-sm leading-relaxed text-[#111827] focus:outline-none focus:border-[#00BFFF] focus:ring-2 focus:ring-[#00BFFF]/20"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
                  <div className="flex items-center gap-3 font-mono tabular-nums">
                    <span>{wordCount} mots</span>
                    <span aria-hidden="true">·</span>
                    <span>{text.length} caractères</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#0091EA] font-semibold">
                      <Clock className="w-3.5 h-3.5" />
                      ~{fmtSec(estDurationSec)}
                    </span>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer text-[#111827] font-medium">
                    <input
                      type="checkbox"
                      checked={autoPausePolish}
                      onChange={(e) => setAutoPausePolish(e.target.checked)}
                      className="accent-[#00BFFF] w-3.5 h-3.5"
                    />
                    <span>Cadence & pauses naturelles auto</span>
                  </label>
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                    {error}
                  </div>
                )}

                <button
                  type="button"
                  disabled={loading || !text.trim()}
                  onClick={generateVoice}
                  className="btn-cyan w-full py-3.5 px-6 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>
                    {loading
                      ? `Synthèse de ${selectedVoice.name} en ${selectedLang.label}...`
                      : `Générer la voix de ${selectedVoice.name} (${selectedLang.flag} ${selectedLang.label})`}
                  </span>
                </button>
              </div>
            </div>

            {/* RIGHT: Pro Fine-Tuning + Animated Waveform Player + Session History */}
            <div className="lg:col-span-5 space-y-6">
              {/* Animated Waveform Studio Player */}
              <div className="card-light p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={selectedVoice.portrait}
                      alt={selectedVoice.name}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111827] truncate">Lecteur studio</p>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {audioUrl ? `${selectedVoice.name} · ${selectedLang.label}` : 'En attente de génération'}
                      </p>
                    </div>
                  </div>
                  {audioUrl && (
                    <a
                      href={audioUrl}
                      download={`nexora-${selectedVoice.id}-${selectedLang.id}.${audioMime === 'audio/mpeg' ? 'mp3' : 'wav'}`}
                      className="px-3 py-1.5 rounded-lg bg-[#ECFAFF] border border-[#00BFFF]/50 text-xs font-semibold text-[#0091EA] inline-flex items-center gap-1 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export</span>
                    </a>
                  )}
                </div>

                {/* Live Canvas Waveform */}
                <div className="rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] p-4 space-y-3">
                  <canvas
                    ref={canvasRef}
                    width={420}
                    height={72}
                    className="w-full h-[72px] block"
                  />

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={!audioUrl}
                      onClick={togglePlayPause}
                      aria-label={isPlaying ? 'Pause' : 'Lire'}
                      className="w-10 h-10 rounded-full btn-cyan flex items-center justify-center shrink-0 disabled:opacity-40"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={duration || 1}
                      step={0.05}
                      value={currentTime}
                      disabled={!audioUrl}
                      onChange={(e) => {
                        const t = Number(e.target.value);
                        if (audioElRef.current) audioElRef.current.currentTime = t;
                        setCurrentTime(t);
                      }}
                      className="flex-1 h-1.5 accent-[#00BFFF] cursor-pointer disabled:opacity-40"
                    />
                    <span className="text-[11px] font-mono tabular-nums text-[#64748B] shrink-0">
                      {fmtSec(currentTime)}/{fmtSec(duration)}
                    </span>
                  </div>
                </div>

                <audio
                  ref={audioElRef}
                  src={audioUrl || undefined}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  className="hidden"
                />
              </div>

              {/* Pro Voice-Off Controls */}
              <div className="card-light p-5 sm:p-6 space-y-4">
                <h2 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#0091EA]" />
                  <span>Réglages pros pour sublimer la voix off</span>
                </h2>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-2">
                    Intonation / style d’interprétation
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {TONE_PRESETS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setToneId(t.id)}
                        className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                          toneId === t.id
                            ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]'
                            : 'bg-white border-[#E2E8F0] text-[#64748B] hover:text-[#111827]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-1 text-xs">
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[#111827]">
                      <span className="font-semibold">Vitesse de lecture</span>
                      <span className="font-mono tabular-nums text-[#0091EA]">{speed.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={1.5}
                      step={0.05}
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      className="w-full accent-[#00BFFF]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[#111827]">
                      <span className="font-semibold">Chaleur & graves (EQ Studio)</span>
                      <span className="font-mono tabular-nums text-[#0091EA]">
                        {warmthDb >= 0 ? `+${warmthDb}` : warmthDb} dB
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-6}
                      max={6}
                      step={0.5}
                      value={warmthDb}
                      onChange={(e) => setWarmthDb(Number(e.target.value))}
                      className="w-full accent-[#00BFFF]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[#111827]">
                      <span className="font-semibold">Clarté & brillance (Smartphone)</span>
                      <span className="font-mono tabular-nums text-[#0091EA]">
                        {clarityDb >= 0 ? `+${clarityDb}` : clarityDb} dB
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-6}
                      max={6}
                      step={0.5}
                      value={clarityDb}
                      onChange={(e) => setClarityDb(Number(e.target.value))}
                      className="w-full accent-[#00BFFF]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[#111827]">
                      <span className="font-semibold">Volume de sortie</span>
                      <span className="font-mono tabular-nums text-[#0091EA]">{volumePct}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={120}
                      step={5}
                      value={volumePct}
                      onChange={(e) => setVolumePct(Number(e.target.value))}
                      className="w-full accent-[#00BFFF]"
                    />
                  </label>
                </div>
              </div>

              {/* Recent generations history for A/B replay */}
              <div className="card-light p-5 space-y-3">
                <h2 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                  <History className="w-4 h-4 text-[#0091EA]" />
                  <span>Générations récentes ({history.length})</span>
                </h2>
                {history.length === 0 ? (
                  <p className="text-xs text-[#64748B] py-3">
                    Vos voix générées apparaîtront ici pour réécoute et comparaison rapide entre plusieurs voix.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E2E8F0] max-h-[240px] overflow-y-auto">
                    {history.map((item) => (
                      <div key={item.id} className="py-2.5 flex items-center gap-3">
                        <img
                          src={item.voicePortrait}
                          alt={item.voiceName}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#111827] truncate">
                            {item.voiceName} · {item.flag} {item.languageLabel} · {item.toneLabel}
                          </p>
                          <p className="text-[11px] text-[#64748B] truncate">{item.textPreview}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAudioUrl(item.url);
                            setAudioMime(item.mimeType);
                            window.setTimeout(() => {
                              ensureWebAudioGraph();
                              audioElRef.current?.play().catch(() => undefined);
                            }, 80);
                          }}
                          className="p-2 rounded-lg bg-[#F5F7FA] hover:bg-[#ECFAFF] text-[#0091EA] shrink-0"
                          title="Réécouter"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      ) : (
        /* TAB 2 : CLONAGE & PROFILS VOCAUX (Consentement obligatoire) */
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 card-light p-6 space-y-4">
            <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
              <Mic className="w-4 h-4 text-[#0091EA]" />
              <span>Clonage de voix (consentement requis)</span>
            </h2>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Le clonage vocal externe utilise ElevenLabs ({services.elevenLabsConfigured ? 'clé détectée' : 'service non configuré'}). Par sécurité éthique, l’accord explicite du propriétaire de la voix est obligatoire.
            </p>
            <input
              type="text"
              value={cloneName}
              onChange={(e) => setCloneName(e.target.value)}
              placeholder="Nom de la voix (ex. Ma voix studio)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
            />
            <label className="flex items-start gap-2.5 text-xs text-[#111827] cursor-pointer">
              <input
                type="checkbox"
                checked={cloneConsent}
                onChange={(e) => setCloneConsent(e.target.checked)}
                className="mt-0.5 accent-[#00BFFF] w-4 h-4"
              />
              <span>
                Je confirme être le propriétaire de cette voix ou détenir son autorisation écrite explicite.
              </span>
            </label>
            <button
              type="button"
              disabled={!cloneName.trim() || !cloneConsent}
              onClick={submitCloneProfile}
              className="btn-cyan w-full py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
            >
              Enregistrer le profil vocal
            </button>
            {cloneMsg && (
              <div className="p-3 rounded-xl bg-[#ECFAFF] border border-[#00BFFF]/30 text-xs text-[#0369A1]">
                {cloneMsg}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 card-light p-6 space-y-3">
            <h2 className="text-base font-bold text-[#111827]">
              Profils enregistrés ({savedVoices.length})
            </h2>
            {savedVoices.length === 0 ? (
              <p className="text-sm text-[#64748B] py-8 text-center">
                Aucun profil vocal personnalisé enregistré.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {savedVoices.map((v) => (
                  <div key={v.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#111827]">{v.name}</p>
                      <p className="text-xs text-[#64748B]">
                        {v.language} · {v.provider}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeVoiceProfile(v.id)}
                      className="p-2 rounded-lg text-[#64748B] hover:text-red-600 hover:bg-red-50"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
