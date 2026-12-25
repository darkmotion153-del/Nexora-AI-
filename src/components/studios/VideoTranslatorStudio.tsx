import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileVideo,
  Globe2,
  Languages,
  Link2,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Subtitles,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { apiRequest, buildSrtContent, downloadTextFile, formatBytes } from '../../lib/api';
import type {
  CreditCosts,
  RemixVersion,
  ServiceStatus,
  SubtitleSegment,
  VideoAnalysisPlan,
} from '../../types';

const DEMO_BEFORE_VIDEO = '/src/assets/videos/demo_before_9x16.mp4';
const DEMO_AFTER_FALLBACK_VIDEO = '/src/assets/videos/demo_after_9x16.mp4';
const DEMO_AFTER_VOICED_VIDEOS: Record<string, string> = {
  Anglais: '/src/assets/videos/demo_after_en_9x16.mp4',
  Espagnol: '/src/assets/videos/demo_after_es_9x16.mp4',
  Arabe: '/src/assets/videos/demo_after_ar_9x16.mp4',
};
const DEMO_POSTER_9X16 = '/src/assets/images/translator_before_9x16_1798056368616.jpg';

interface LanguageOption {
  id: string;
  label: string;
  native: string;
  flag: string;
  bcp47: string;
  sampleCaption: string;
  timedCaptions: SubtitleSegment[];
}

const LANGUAGES: LanguageOption[] = [
  {
    id: 'Français',
    label: 'Français',
    native: 'Français',
    flag: '🇫🇷',
    bcp47: 'fr-FR',
    sampleCaption: 'Découvrez comment traduire vos vidéos en quelques clics.',
    timedCaptions: [
      { index: 1, startSec: 0, endSec: 2.3, text: 'Aujourd’hui, je vais vous montrer', highlightWords: ['montrer'] },
      { index: 2, startSec: 2.3, endSec: 4.9, text: 'comment traduire vos vidéos verticales', highlightWords: ['traduire'] },
      { index: 3, startSec: 4.9, endSec: 12, text: 'avec voix off et sous-titres synchronisés.', highlightWords: ['sous-titres'] },
    ],
  },
  {
    id: 'Anglais',
    label: 'Anglais',
    native: 'English',
    flag: '🇬🇧',
    bcp47: 'en-US',
    sampleCaption: 'Discover how to translate your videos in just a few clicks.',
    timedCaptions: [
      { index: 1, startSec: 0, endSec: 2.1, text: 'Today, I will show you', highlightWords: ['show'] },
      { index: 2, startSec: 2.1, endSec: 4.6, text: 'how to translate your vertical videos', highlightWords: ['translate'] },
      { index: 3, startSec: 4.6, endSec: 12, text: 'with voice-over and synced subtitles.', highlightWords: ['subtitles'] },
    ],
  },
  {
    id: 'Espagnol',
    label: 'Espagnol',
    native: 'Español',
    flag: '🇪🇸',
    bcp47: 'es-ES',
    sampleCaption: 'Descubre cómo traducir tus videos en solo unos clics.',
    timedCaptions: [
      { index: 1, startSec: 0, endSec: 2.1, text: 'Hoy te voy a mostrar', highlightWords: ['mostrar'] },
      { index: 2, startSec: 2.1, endSec: 4.5, text: 'cómo traducir tus videos verticales', highlightWords: ['traducir'] },
      { index: 3, startSec: 4.5, endSec: 12, text: 'con voz en off y subtítulos exactos.', highlightWords: ['subtítulos'] },
    ],
  },
  {
    id: 'Allemand',
    label: 'Allemand',
    native: 'Deutsch',
    flag: '🇩🇪',
    bcp47: 'de-DE',
    sampleCaption: 'Entdecke, wie du deine Videos mit wenigen Klicks übersetzt.',
    timedCaptions: [
      { index: 1, startSec: 0, endSec: 4, text: 'Heute zeige ich dir,', highlightWords: ['zeige'] },
      { index: 2, startSec: 4, endSec: 8, text: 'wie du vertikale Videos übersetzt', highlightWords: ['übersetzt'] },
      { index: 3, startSec: 8, endSec: 12, text: 'mit Voice-Over und Untertiteln.', highlightWords: ['Untertiteln'] },
    ],
  },
  {
    id: 'Portugais',
    label: 'Portugais',
    native: 'Português',
    flag: '🇵🇹',
    bcp47: 'pt-BR',
    sampleCaption: 'Descubra como traduzir seus vídeos em poucos cliques.',
    timedCaptions: [
      { index: 1, startSec: 0, endSec: 4, text: 'Hoje eu vou te mostrar', highlightWords: ['mostrar'] },
      { index: 2, startSec: 4, endSec: 8, text: 'como traduzir seus vídeos verticais', highlightWords: ['traduzir'] },
      { index: 3, startSec: 8, endSec: 12, text: 'com narração e legendas sincronizadas.', highlightWords: ['legendas'] },
    ],
  },
  {
    id: 'Italien',
    label: 'Italien',
    native: 'Italiano',
    flag: '🇮🇹',
    bcp47: 'it-IT',
    sampleCaption: 'Scopri come tradurre i tuoi video in pochi clic.',
    timedCaptions: [
      { index: 1, startSec: 0, endSec: 4, text: 'Oggi ti mostrerò', highlightWords: ['mostrerò'] },
      { index: 2, startSec: 4, endSec: 8, text: 'come tradurre i tuoi video verticali', highlightWords: ['tradurre'] },
      { index: 3, startSec: 8, endSec: 12, text: 'con doppiaggio e sottotitoli.', highlightWords: ['sottotitoli'] },
    ],
  },
  {
    id: 'Arabe',
    label: 'Arabe',
    native: 'العربية',
    flag: '🇸🇦',
    bcp47: 'ar-SA',
    sampleCaption: 'اكتشف كيفية ترجمة فيديوهاتك في بضع نقرات فقط.',
    timedCaptions: [
      { index: 1, startSec: 0, endSec: 2.8, text: 'اليوم سأريك كيف', highlightWords: ['سأريك'] },
      { index: 2, startSec: 2.8, endSec: 6.1, text: 'تترجم فيديوهاتك العمودية بسهولة', highlightWords: ['تترجم'] },
      { index: 3, startSec: 6.1, endSec: 12, text: 'مع تعليق صوتي وترجمة متزامنة.', highlightWords: ['ترجمة'] },
    ],
  },
  {
    id: 'Japonais',
    label: 'Japonais',
    native: '日本語',
    flag: '🇯🇵',
    bcp47: 'ja-JP',
    sampleCaption: '数クリックで動画を翻訳する方法を見つけましょう。',
    timedCaptions: [
      { index: 1, startSec: 0, endSec: 4, text: '今日は縦型動画を', highlightWords: ['縦型動画'] },
      { index: 2, startSec: 4, endSec: 8, text: '簡単に翻訳する方法を紹介します', highlightWords: ['翻訳'] },
      { index: 3, startSec: 8, endSec: 12, text: '音声と同期字幕も自動で完成。', highlightWords: ['同期字幕'] },
    ],
  },
];

interface VoiceOption {
  id: 'Puck' | 'Kore' | 'Charon' | 'Zephyr';
  name: string;
  tag: string;
  description: string;
  emotionPrompt: string;
  previewPitch: number;
  previewRate: number;
}

const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: 'Puck',
    name: 'Voix Dynamique',
    tag: 'Masculine · Énergique',
    description: 'Ton rythmé et percutant, idéal pour TikTok, Reels et présentations rapides.',
    emotionPrompt: 'Voix dynamique, énergique et captivante pour réseaux sociaux',
    previewPitch: 1.08,
    previewRate: 1.12,
  },
  {
    id: 'Kore',
    name: 'Voix Naturelle',
    tag: 'Féminine · Chaleureuse',
    description: 'Timbre clair et fluide, parfait pour tutoriels, vlogs et formats pédagogiques.',
    emotionPrompt: 'Voix claire, chaleureuse, naturelle et conversationnelle',
    previewPitch: 1.14,
    previewRate: 1.0,
  },
  {
    id: 'Charon',
    name: 'Voix Grave',
    tag: 'Masculine · Institutionnelle',
    description: 'Rendu posé et crédible, pensé pour documentaires, interviews et corporate.',
    emotionPrompt: 'Voix grave, posée, sérieuse et professionnelle',
    previewPitch: 0.78,
    previewRate: 0.92,
  },
  {
    id: 'Zephyr',
    name: 'Voix Douce',
    tag: 'Féminine · Narrative',
    description: 'Intonation apaisante et expressive, adaptée au storytelling et aux guides.',
    emotionPrompt: 'Voix douce, expressive, calme et narrative',
    previewPitch: 1.24,
    previewRate: 0.94,
  },
];

interface SubtitleStyleOption {
  id: 'tiktok-cyan' | 'classic-white' | 'studio-light' | 'impact-karaoke' | 'cinema-minimal';
  name: string;
  description: string;
  containerClass: string;
  highlightClass: string;
  uppercase?: boolean;
}

const SUBTITLE_STYLES: SubtitleStyleOption[] = [
  {
    id: 'tiktok-cyan',
    name: 'Dynamique Cyan',
    description: 'Fond sombre net avec mots-clés surlignés en bleu cyan.',
    containerClass: 'bg-[#111827]/90 text-white rounded-xl px-4 py-2 font-bold shadow-lg',
    highlightClass: 'text-[#00BFFF]',
  },
  {
    id: 'classic-white',
    name: 'Classique Contour',
    description: 'Texte blanc contrasté lisible sur tout type de plan.',
    containerClass: 'text-white font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] px-3 py-1',
    highlightClass: 'text-[#7DD3FC]',
  },
  {
    id: 'studio-light',
    name: 'Bandeau Clair',
    description: 'Style éditorial épuré assorti au thème clair NEXORA.',
    containerClass: 'bg-white/95 text-[#111827] border border-[#E2E8F0] rounded-xl px-4 py-2 font-semibold shadow-md',
    highlightClass: 'text-[#0091EA]',
  },
  {
    id: 'impact-karaoke',
    name: 'Impact Karaoké',
    description: 'Capitales fortes avec mot actif mis en avant en bloc cyan.',
    containerClass: 'bg-[#0F172A]/85 text-white rounded-lg px-4 py-2 font-extrabold tracking-wide shadow-lg',
    highlightClass: 'bg-[#00BFFF] text-white px-1.5 py-0.5 rounded-md',
    uppercase: true,
  },
  {
    id: 'cinema-minimal',
    name: 'Minimaliste Cinéma',
    description: 'Ligne fine et discrète pour interviews et documentaires.',
    containerClass: 'bg-black/55 text-white rounded-md px-3.5 py-1.5 font-medium tracking-normal',
    highlightClass: 'text-white underline decoration-[#00BFFF] underline-offset-4',
  },
];

interface GeneratedAudioEntry {
  url: string;
  mimeType: string;
  providerUsed: string;
}

interface VideoTranslatorStudioProps {
  services: ServiceStatus;
  costs: CreditCosts;
  onBalanceChange: (b: number) => void;
}

const STEPS = [
  { num: 1, title: 'Analyse vidéo', desc: 'Lien ou fichier' },
  { num: 2, title: 'Langues & Voix', desc: '8 langues · 4 voix' },
  { num: 3, title: 'Sous-titres', desc: 'Style & rendu' },
  { num: 4, title: 'Traduction IA', desc: 'Audio + SRT' },
] as const;

export function VideoTranslatorStudio({
  services,
  costs,
  onBalanceChange,
}: VideoTranslatorStudioProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const beforeVideoRef = useRef<HTMLVideoElement>(null);
  const afterVideoRef = useRef<HTMLVideoElement>(null);

  // Example 9:16 real videos state
  const [demoAfterLang, setDemoAfterLang] = useState<string>('Anglais');
  const [beforePlaying, setBeforePlaying] = useState(false);
  const [afterPlaying, setAfterPlaying] = useState(false);
  const [beforeMuted, setBeforeMuted] = useState(true);
  const [afterMuted, setAfterMuted] = useState(true);
  const [beforeTime, setBeforeTime] = useState(0);
  const [afterTime, setAfterTime] = useState(0);
  const [demoDuration, setDemoDuration] = useState(12);

  // Wizard step (1 to 4)
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Completely independent Link vs File options
  const [activeSourceKind, setActiveSourceKind] = useState<'link' | 'file' | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [linkSourceLang, setLinkSourceLang] = useState<string>('Français');
  const [linkDurationSec, setLinkDurationSec] = useState(45);
  const [linkTranscript, setLinkTranscript] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [analyzingLink, setAnalyzingLink] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [fileSourceLang, setFileSourceLang] = useState<string>('Français');
  const [fileDurationSec, setFileDurationSec] = useState(45);
  const [fileTranscript, setFileTranscript] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [analyzingFile, setAnalyzingFile] = useState(false);

  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisPlan, setAnalysisPlan] = useState<VideoAnalysisPlan | null>(null);
  const [analyzedLabel, setAnalyzedLabel] = useState<string>('');

  // Unified values read by Steps 2-4 from whichever independent option ran
  const sourceLang = activeSourceKind === 'file' ? fileSourceLang : linkSourceLang;
  const videoDurationSec = activeSourceKind === 'file' ? fileDurationSec : linkDurationSec;
  const sourceTranscript = activeSourceKind === 'file' ? fileTranscript : linkTranscript;

  // Step 2: Target languages & 4 voice-over styles
  const [targetLanguages, setTargetLanguages] = useState<string[]>(['Anglais']);
  const [selectedVoiceId, setSelectedVoiceId] = useState<VoiceOption['id']>('Kore');
  const [previewingVoice, setPreviewingVoice] = useState<string | null>(null);

  // Step 3: Subtitle styling
  const [subtitleStyleId, setSubtitleStyleId] = useState<SubtitleStyleOption['id']>('tiktok-cyan');
  const [subtitleSize, setSubtitleSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [subtitlePos, setSubtitlePos] = useState<'bottom' | 'center' | 'top'>('bottom');
  const [highlightKeywords, setHighlightKeywords] = useState(true);
  const [includeFlagInExport, setIncludeFlagInExport] = useState(true);

  // Step 4: Translation & voice generation
  const [translating, setTranslating] = useState(false);
  const [translateStage, setTranslateStage] = useState<'idle' | 'script' | 'voice' | 'done'>('idle');
  const [translateProgress, setTranslateProgress] = useState(0);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [versions, setVersions] = useState<RemixVersion[]>([]);
  const [audioByLang, setAudioByLang] = useState<Record<string, GeneratedAudioEntry>>({});
  const [generatingVoiceLang, setGeneratingVoiceLang] = useState<string | null>(null);
  const [copiedLang, setCopiedLang] = useState<string | null>(null);

  const selectedVoice = VOICE_OPTIONS.find((v) => v.id === selectedVoiceId) || VOICE_OPTIONS[1];
  const selectedSubStyle = SUBTITLE_STYLES.find((s) => s.id === subtitleStyleId) || SUBTITLE_STYLES[0];
  const demoAfterOption = LANGUAGES.find((l) => l.id === demoAfterLang) || LANGUAGES[1];
  const firstTargetOption = LANGUAGES.find((l) => l.id === targetLanguages[0]) || LANGUAGES[1];

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
      Object.values(audioByLang).forEach((entry) => URL.revokeObjectURL(entry.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function getLangMeta(nameOrCode: string): LanguageOption {
    const lower = nameOrCode.toLowerCase();
    return (
      LANGUAGES.find(
        (l) =>
          l.id.toLowerCase() === lower ||
          l.native.toLowerCase() === lower ||
          l.bcp47.toLowerCase().startsWith(lower.slice(0, 2)),
      ) || LANGUAGES[1]
    );
  }

  function handleSelectFile(file: File | null) {
    if (!file) return;
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    const url = URL.createObjectURL(file);
    setSelectedFile(file);
    setLocalPreviewUrl(url);
    setFileError(null);
    setAnalysisPlan(null);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setFileDurationSec(Math.min(600, Math.max(5, Math.round(probe.duration))));
      }
    };
  }

  function toggleTargetLang(id: string) {
    setTargetLanguages((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function previewVoiceLocally(voice: VoiceOption) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const target = firstTargetOption;
      const utter = new SpeechSynthesisUtterance(target.sampleCaption);
      utter.lang = target.bcp47;
      utter.pitch = voice.previewPitch;
      utter.rate = voice.previewRate;
      setPreviewingVoice(voice.id);
      utter.onend = () => setPreviewingVoice(null);
      utter.onerror = () => setPreviewingVoice(null);
      window.speechSynthesis.speak(utter);
    } catch {
      setPreviewingVoice(null);
    }
  }

  async function runIndependentLinkAnalysis() {
    const cleanUrl = videoUrl.trim();
    if (!cleanUrl) {
      setLinkError('Collez d’abord le lien de votre vidéo (aucun fichier n’est nécessaire).');
      return;
    }
    try {
      const parsed = new URL(cleanUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setLinkError('Le lien doit commencer par https:// ou http://.');
        return;
      }
    } catch {
      setLinkError('Format de lien invalide. Exemple : https://www.youtube.com/watch?v=...');
      return;
    }
    setLinkError(null);
    setFileError(null);
    setAnalysisPlan(null);
    setActiveSourceKind('link');
    setAnalyzingLink(true);
    setAnalysisProgress(18);
    const timer = window.setInterval(() => {
      setAnalysisProgress((p) => (p < 88 ? p + 9 : p));
    }, 350);

    try {
      const res = await apiRequest<{ plan: VideoAnalysisPlan; balance: number }>('/api/ai/analyze-video', {
        method: 'POST',
        body: JSON.stringify({
          clipNames: [cleanUrl],
          aspectRatio: '9:16',
          targetDurationSec: linkDurationSec,
          editingStyle: 'Traduction & doublage multilingue',
          language: linkSourceLang,
          notes: linkTranscript.trim()
            ? `Lien analysé indépendamment. Script fourni : ${linkTranscript.trim().slice(0, 350)}`
            : `Analyse directe à partir du lien vidéo seul (${cleanUrl})`,
          createVideoRecord: false,
        }),
      });
      setAnalysisProgress(100);
      setAnalysisPlan(res.plan);
      setAnalyzedLabel(`Lien analysé : ${cleanUrl}`);
      onBalanceChange(res.balance);
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : 'Erreur lors de l’analyse du lien vidéo.');
      setAnalysisProgress(0);
    } finally {
      window.clearInterval(timer);
      setAnalyzingLink(false);
    }
  }

  async function runIndependentFileAnalysis() {
    if (!selectedFile) {
      setFileError('Importez d’abord un fichier MP4, MOV ou WebM (aucun lien n’est nécessaire).');
      return;
    }
    setFileError(null);
    setLinkError(null);
    setAnalysisPlan(null);
    setActiveSourceKind('file');
    setAnalyzingFile(true);
    setAnalysisProgress(18);
    const timer = window.setInterval(() => {
      setAnalysisProgress((p) => (p < 88 ? p + 9 : p));
    }, 350);

    try {
      const res = await apiRequest<{ plan: VideoAnalysisPlan; balance: number }>('/api/ai/analyze-video', {
        method: 'POST',
        body: JSON.stringify({
          clipNames: [selectedFile.name],
          aspectRatio: '9:16',
          targetDurationSec: fileDurationSec,
          editingStyle: 'Traduction & doublage multilingue',
          language: fileSourceLang,
          notes: fileTranscript.trim()
            ? `Fichier importé indépendamment. Script fourni : ${fileTranscript.trim().slice(0, 350)}`
            : `Analyse directe à partir du fichier vidéo importé seul (${selectedFile.name}, ${formatBytes(selectedFile.size)})`,
          createVideoRecord: false,
        }),
      });
      setAnalysisProgress(100);
      setAnalysisPlan(res.plan);
      setAnalyzedLabel(`Fichier analysé : ${selectedFile.name}`);
      onBalanceChange(res.balance);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Erreur lors de l’analyse de la vidéo importée.');
      setAnalysisProgress(0);
    } finally {
      window.clearInterval(timer);
      setAnalyzingFile(false);
    }
  }

  function toggleDemoVideo(which: 'before' | 'after') {
    const el = which === 'before' ? beforeVideoRef.current : afterVideoRef.current;
    const other = which === 'before' ? afterVideoRef.current : beforeVideoRef.current;
    if (!el) return;
    if (el.paused) {
      if (which === 'before') {
        setBeforeMuted(false);
        setAfterMuted(true);
        if (other && !other.paused) other.muted = true;
        el.muted = false;
      } else {
        setAfterMuted(false);
        setBeforeMuted(true);
        if (other && !other.paused) other.muted = true;
        el.muted = false;
      }
      el.play().catch(() => undefined);
    } else {
      el.pause();
    }
  }

  function toggleBothDemoVideos() {
    const b = beforeVideoRef.current;
    const a = afterVideoRef.current;
    if (!b || !a) return;
    const shouldPlay = b.paused || a.paused;
    if (shouldPlay) {
      b.currentTime = 0;
      a.currentTime = 0;
      b.muted = true;
      a.muted = false;
      setBeforeMuted(true);
      setAfterMuted(false);
      b.play().catch(() => undefined);
      a.play().catch(() => undefined);
    } else {
      b.pause();
      a.pause();
    }
  }

  function getActiveCaption(lang: LanguageOption, currentSec: number): SubtitleSegment {
    return (
      lang.timedCaptions.find((seg) => currentSec >= seg.startSec && currentSec < seg.endSec) ||
      lang.timedCaptions[lang.timedCaptions.length - 1]
    );
  }

  function fmtSec(sec: number): string {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function base64ToBlobUrl(b64: string, mimeType: string): string {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
  }

  async function generateVoiceForVersion(version: RemixVersion) {
    const langMeta = getLangMeta(version.languageLabel || version.language);
    setGeneratingVoiceLang(version.language);
    setTranslateError(null);
    try {
      const voiceRes = await apiRequest<{
        audioBase64: string;
        mimeType: string;
        providerUsed: string;
        balance: number;
      }>('/api/ai/voice', {
        method: 'POST',
        body: JSON.stringify({
          text: version.adaptedScript.slice(0, 1800),
          voice: selectedVoice.id,
          language: langMeta.bcp47,
          emotion: selectedVoice.emotionPrompt,
          provider: 'gemini_tts',
        }),
      });
      const blobUrl = base64ToBlobUrl(voiceRes.audioBase64, voiceRes.mimeType);
      setAudioByLang((prev) => {
        if (prev[version.language]) URL.revokeObjectURL(prev[version.language].url);
        return {
          ...prev,
          [version.language]: {
            url: blobUrl,
            mimeType: voiceRes.mimeType,
            providerUsed: voiceRes.providerUsed,
          },
        };
      });
      onBalanceChange(voiceRes.balance);
    } catch (err) {
      setTranslateError(
        err instanceof Error ? err.message : `Erreur lors de la génération vocale (${langMeta.label}).`,
      );
    } finally {
      setGeneratingVoiceLang(null);
    }
  }

  async function runStep4Translation() {
    if (targetLanguages.length === 0) return;
    setStep(4);
    setTranslating(true);
    setTranslateError(null);
    setTranslateStage('script');
    setTranslateProgress(20);
    setVersions([]);

    const textToTranslate =
      sourceTranscript.trim() ||
      (analysisPlan
        ? `${analysisPlan.summary}\n${analysisPlan.scenes.map((s) => `${s.clipLabel}: ${s.highlightReason}`).join('\n')}`
        : `Présentation vidéo (${activeSourceKind === 'file' ? selectedFile?.name : videoUrl.trim()})`);

    try {
      const remixRes = await apiRequest<{ versions: RemixVersion[]; balance: number }>('/api/ai/remix', {
        method: 'POST',
        body: JSON.stringify({
          sourceText: textToTranslate,
          sourceLanguage: sourceLang,
          targetLanguages,
          aspectRatio: '9:16',
          durationSec: videoDurationSec,
        }),
      });
      setVersions(remixRes.versions);
      onBalanceChange(remixRes.balance);
      setTranslateProgress(62);
      setTranslateStage('voice');

      if (remixRes.versions.length > 0 && services.geminiConfigured) {
        const first = remixRes.versions[0];
        const firstMeta = getLangMeta(first.languageLabel || first.language);
        try {
          const voiceRes = await apiRequest<{
            audioBase64: string;
            mimeType: string;
            providerUsed: string;
            balance: number;
          }>('/api/ai/voice', {
            method: 'POST',
            body: JSON.stringify({
              text: first.adaptedScript.slice(0, 1800),
              voice: selectedVoice.id,
              language: firstMeta.bcp47,
              emotion: selectedVoice.emotionPrompt,
              provider: 'gemini_tts',
            }),
          });
          const blobUrl = base64ToBlobUrl(voiceRes.audioBase64, voiceRes.mimeType);
          setAudioByLang({
            [first.language]: {
              url: blobUrl,
              mimeType: voiceRes.mimeType,
              providerUsed: voiceRes.providerUsed,
            },
          });
          onBalanceChange(voiceRes.balance);
        } catch (voiceErr) {
          setTranslateError(
            voiceErr instanceof Error
              ? `Sous-titres traduits avec succès. Voix off non générée : ${voiceErr.message}`
              : 'Sous-titres prêts, mais échec temporaire de la voix off.',
          );
        }
      }

      setTranslateProgress(100);
      setTranslateStage('done');
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : 'Erreur lors de la traduction vidéo.');
      setTranslateStage('idle');
      setTranslateProgress(0);
    } finally {
      setTranslating(false);
    }
  }

  function resetAll() {
    Object.values(audioByLang).forEach((entry) => URL.revokeObjectURL(entry.url));
    setAudioByLang({});
    setVersions([]);
    setAnalysisPlan(null);
    setAnalyzedLabel('');
    setActiveSourceKind(null);
    setLinkError(null);
    setFileError(null);
    setTranslateError(null);
    setTranslateStage('idle');
    setTranslateProgress(0);
    setStep(1);
  }

  function copyText(lang: string, text: string) {
    navigator.clipboard?.writeText(text)?.catch(() => undefined);
    setCopiedLang(lang);
    window.setTimeout(() => setCopiedLang(null), 1800);
  }

  const sizeClass =
    subtitleSize === 'sm' ? 'text-xs' : subtitleSize === 'lg' ? 'text-lg' : 'text-sm';
  const posClass =
    subtitlePos === 'top' ? 'top-4' : subtitlePos === 'center' ? 'top-1/2 -translate-y-1/2' : 'bottom-4';

  const beforeLangMeta = LANGUAGES[0];
  const beforeActiveCap = getActiveCaption(beforeLangMeta, beforeTime);
  const afterActiveCap = getActiveCaption(demoAfterOption, afterTime);
  const bothPlaying = beforePlaying && afterPlaying;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827] flex items-center gap-2.5">
            <Languages className="w-6 h-6 text-[#0091EA]" />
            <span>Traducteur vidéo IA</span>
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Traduisez vos vidéos dans 8 langues avec analyse IA, 4 styles de voix off et sous-titres synchronisés.
          </p>
        </div>
        {step > 1 && (
          <button
            type="button"
            onClick={resetAll}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#111827] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Nouvelle traduction</span>
          </button>
        )}
      </div>

      {/* 2 Real 9:16 Videos Avant / Après with Synced Translated Subtitles */}
      <section className="card-light p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#111827]">
              Exemples vidéo réels en format 9:16 : Avant et Après traduction
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Lancez les deux vidéos verticales (12 s) et changez le drapeau pour voir les sous-titres traduits synchronisés en direct.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleBothDemoVideos}
              className="btn-cyan px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {bothPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{bothPlaying ? 'Pause synchronisée' : 'Lire les 2 vidéos'}</span>
            </button>
          </div>
        </div>

        {/* Language selector for Après video subtitles + real voices */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#64748B]">Voix off & sous-titres Après :</span>
          <div className="flex flex-wrap gap-1.5">
            {LANGUAGES.filter((l) => l.id !== 'Français').map((l) => {
              const hasRealVoice = Boolean(DEMO_AFTER_VOICED_VIDEOS[l.id]);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setDemoAfterLang(l.id);
                    setAfterTime(0);
                    setAfterPlaying(false);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors inline-flex items-center gap-1.5 ${
                    demoAfterLang === l.id
                      ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA] font-semibold'
                      : 'bg-white border-[#E2E8F0] text-[#64748B] hover:text-[#111827]'
                  }`}
                >
                  <span>{l.flag}</span>
                  <span className="hidden sm:inline">{l.label}</span>
                  {hasRealVoice && <Volume2 className="w-3 h-3 text-[#0091EA]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Two side-by-side 9:16 real vertical video cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto">
          {/* AVANT 9:16 */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F5F7FA] overflow-hidden flex flex-col shadow-sm">
            <div className="px-3.5 py-2.5 bg-white border-b border-[#E2E8F0] flex items-center justify-between text-xs">
              <span className="font-bold text-[#111827]">1. Avant · Originale</span>
              <span className="font-medium text-[#64748B]">🇫🇷 9:16</span>
            </div>
            <div
              onClick={() => toggleDemoVideo('before')}
              className="relative aspect-[9/16] bg-[#0F172A] cursor-pointer overflow-hidden group"
            >
              <video
                ref={beforeVideoRef}
                src={DEMO_BEFORE_VIDEO}
                poster={DEMO_POSTER_9X16}
                loop
                playsInline
                muted={beforeMuted}
                preload="metadata"
                onPlay={() => setBeforePlaying(true)}
                onPause={() => setBeforePlaying(false)}
                onLoadedMetadata={(e) => setDemoDuration(e.currentTarget.duration || 12)}
                onTimeUpdate={(e) => setBeforeTime(e.currentTarget.currentTime)}
                className="w-full h-full object-cover"
              />
              {/* Centered play button when paused */}
              {!beforePlaying && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <div className="w-12 h-12 rounded-full bg-white/95 text-[#111827] shadow-lg flex items-center justify-center">
                    <Play className="w-5 h-5 ml-0.5" />
                  </div>
                </div>
              )}
              {/* Synced original French caption */}
              <div className="absolute inset-x-3 bottom-12 flex justify-center pointer-events-none">
                <div className="bg-black/70 text-white text-xs font-medium px-3 py-1.5 rounded-lg text-center leading-snug max-w-[94%]">
                  {beforeActiveCap.text}
                </div>
              </div>
              {/* Controls strip */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3 pt-4 pb-2 flex items-center gap-2 text-white"
              >
                <button
                  type="button"
                  onClick={() => toggleDemoVideo('before')}
                  aria-label={beforePlaying ? 'Pause vidéo avant' : 'Lire vidéo avant'}
                  className="p-1 hover:text-[#00BFFF]"
                >
                  {beforePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={demoDuration}
                  step={0.1}
                  value={beforeTime}
                  onChange={(e) => {
                    const t = Number(e.target.value);
                    if (beforeVideoRef.current) beforeVideoRef.current.currentTime = t;
                    setBeforeTime(t);
                  }}
                  aria-label="Position de la vidéo avant"
                  className="flex-1 h-1 accent-white cursor-pointer"
                />
                <span className="text-[10px] font-mono tabular-nums">
                  {fmtSec(beforeTime)}/{fmtSec(demoDuration)}
                </span>
                <button
                  type="button"
                  onClick={() => setBeforeMuted((m) => !m)}
                  aria-label="Son vidéo avant"
                  className="p-1 hover:text-[#00BFFF]"
                >
                  {beforeMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div className="px-3.5 py-2 bg-white border-t border-[#E2E8F0] text-[11px] text-[#64748B] flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[#111827] font-medium">
                <Volume2 className="w-3 h-3 text-[#0091EA]" />
                Voix FR + sous-titres
              </span>
              <span className="font-mono tabular-nums">MP4 · 9:16</span>
            </div>
          </div>

          {/* APRÈS 9:16 */}
          <div className="rounded-2xl border-2 border-[#00BFFF]/60 bg-[#ECFAFF]/40 overflow-hidden flex flex-col shadow-sm">
            <div className="px-3.5 py-2.5 bg-white border-b border-[#E2E8F0] flex items-center justify-between text-xs">
              <span className="font-bold text-[#0091EA]">2. Après · Traduite</span>
              <span className="font-semibold text-[#111827]">
                {demoAfterOption.flag} 9:16
              </span>
            </div>
            <div
              onClick={() => toggleDemoVideo('after')}
              className="relative aspect-[9/16] bg-[#0F172A] cursor-pointer overflow-hidden group"
            >
              <video
                ref={afterVideoRef}
                key={DEMO_AFTER_VOICED_VIDEOS[demoAfterOption.id] || DEMO_AFTER_FALLBACK_VIDEO}
                src={DEMO_AFTER_VOICED_VIDEOS[demoAfterOption.id] || DEMO_AFTER_FALLBACK_VIDEO}
                poster={DEMO_POSTER_9X16}
                loop
                playsInline
                muted={afterMuted}
                preload="metadata"
                onPlay={() => setAfterPlaying(true)}
                onPause={() => setAfterPlaying(false)}
                onLoadedMetadata={(e) => setDemoDuration(e.currentTarget.duration || 12)}
                onTimeUpdate={(e) => setAfterTime(e.currentTarget.currentTime)}
                className="w-full h-full object-cover"
              />
              {!afterPlaying && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/15">
                  <div className="w-12 h-12 rounded-full btn-cyan shadow-lg flex items-center justify-center">
                    <Play className="w-5 h-5 ml-0.5" />
                  </div>
                </div>
              )}
              {/* Synced translated caption with cyan keyword highlight */}
              <div className="absolute inset-x-3 bottom-12 flex justify-center pointer-events-none">
                <div
                  dir={demoAfterOption.id === 'Arabe' ? 'rtl' : 'ltr'}
                  className="bg-[#111827]/90 text-white text-xs font-bold px-3.5 py-2 rounded-xl text-center leading-snug max-w-[94%] shadow-lg"
                >
                  {afterActiveCap.text.split(' ').map((word, idx) => {
                    const isHi = afterActiveCap.highlightWords?.some((kw) =>
                      word.toLowerCase().includes(kw.toLowerCase()),
                    );
                    return (
                      <span key={idx} className={isHi ? 'text-[#00BFFF]' : undefined}>
                        {word}{' '}
                      </span>
                    );
                  })}
                </div>
              </div>
              {/* Controls strip */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3 pt-4 pb-2 flex items-center gap-2 text-white"
              >
                <button
                  type="button"
                  onClick={() => toggleDemoVideo('after')}
                  aria-label={afterPlaying ? 'Pause vidéo après' : 'Lire vidéo après'}
                  className="p-1 hover:text-[#00BFFF]"
                >
                  {afterPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={demoDuration}
                  step={0.1}
                  value={afterTime}
                  onChange={(e) => {
                    const t = Number(e.target.value);
                    if (afterVideoRef.current) afterVideoRef.current.currentTime = t;
                    setAfterTime(t);
                  }}
                  aria-label="Position de la vidéo après"
                  className="flex-1 h-1 accent-[#00BFFF] cursor-pointer"
                />
                <span className="text-[10px] font-mono tabular-nums">
                  {fmtSec(afterTime)}/{fmtSec(demoDuration)}
                </span>
                <button
                  type="button"
                  onClick={() => setAfterMuted((m) => !m)}
                  aria-label="Son vidéo après"
                  className="p-1 hover:text-[#00BFFF]"
                >
                  {afterMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div className="px-3.5 py-2 bg-white border-t border-[#E2E8F0] text-[11px] flex items-center justify-between gap-2">
              <span className="text-[#0369A1] font-medium truncate inline-flex items-center gap-1">
                {DEMO_AFTER_VOICED_VIDEOS[demoAfterOption.id] ? (
                  <>
                    <Volume2 className="w-3 h-3 text-[#0091EA]" />
                    <span>Voix {demoAfterOption.label} + SRT</span>
                  </>
                ) : (
                  <span>Aperçu sous-titres {demoAfterOption.label}</span>
                )}
              </span>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    `exemple-${demoAfterOption.bcp47}.srt`,
                    buildSrtContent(demoAfterOption.timedCaptions),
                  )
                }
                className="text-[#0091EA] font-semibold hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <Download className="w-3 h-3" />
                <span>.SRT</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Progress Bar */}
      <nav aria-label="Étapes de traduction" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STEPS.map((s) => {
          const active = step === s.num;
          const completed = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              disabled={s.num > step && !analysisPlan}
              onClick={() => {
                if (s.num <= step) setStep(s.num as 1 | 2 | 3 | 4);
              }}
              className={`text-left p-3.5 rounded-xl border transition-all flex items-center gap-3 ${
                active
                  ? 'bg-[#ECFAFF] border-[#00BFFF] shadow-sm'
                  : completed
                    ? 'bg-white border-emerald-200 hover:bg-[#F5F7FA]'
                    : 'bg-white border-[#E2E8F0] opacity-70 cursor-default'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                  active
                    ? 'btn-cyan'
                    : completed
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-[#F5F7FA] text-[#64748B]'
                }`}
              >
                {completed ? <Check className="w-4 h-4" /> : s.num}
              </div>
              <div className="min-w-0">
                <p className={`text-xs font-bold truncate ${active ? 'text-[#0091EA]' : 'text-[#111827]'}`}>
                  Étape {s.num} · {s.title}
                </p>
                <p className="text-[11px] text-[#64748B] truncate">{s.desc}</p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* ============================================================ */}
      {/* ÉTAPE 1 : 2 OPTIONS 100 % INDÉPENDANTES (LIEN OU FICHIER)     */}
      {/* ============================================================ */}
      {step === 1 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#111827]">
                Étape 1 : Choisissez UNE seule méthode (elles sont indépendantes)
              </h2>
              <p className="text-sm text-[#64748B] mt-0.5">
                Utilisez uniquement un <strong>lien vidéo</strong> sans importer de fichier, <strong>OU</strong> importez uniquement un <strong>fichier vidéo</strong> sans ajouter de lien. Coût d’analyse :{' '}
                <span className="font-mono font-semibold text-[#111827] tabular-nums">{costs.videoCreate} crédits</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            {/* OPTION 1 : LIEN SEUL */}
            <div
              className={`card-light p-6 flex flex-col justify-between gap-5 transition-colors ${
                activeSourceKind === 'link' ? 'border-[#00BFFF] ring-2 ring-[#00BFFF]/15' : ''
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-[#ECFAFF] text-[#0091EA] flex items-center justify-center shrink-0">
                      <Link2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#111827]">Option 1 · Coller un lien vidéo</h3>
                      <p className="text-xs text-[#64748B]">Fonctionne seul, sans importer de fichier</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#111827]">
                    Lien YouTube, TikTok, Instagram ou MP4 direct
                  </label>
                  <div className="relative">
                    <Link2 className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={videoUrl}
                      onChange={(e) => {
                        setVideoUrl(e.target.value);
                        setLinkError(null);
                      }}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#00BFFF] focus:ring-2 focus:ring-[#00BFFF]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#111827]">Langue d’origine</label>
                    <select
                      value={linkSourceLang}
                      onChange={(e) => setLinkSourceLang(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#111827]"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.flag} {l.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#111827]">Durée (sec)</label>
                    <input
                      type="number"
                      min={5}
                      max={600}
                      value={linkDurationSec}
                      onChange={(e) => setLinkDurationSec(Math.max(5, Math.min(600, Number(e.target.value) || 30)))}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-mono tabular-nums text-[#111827]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#111827]">
                    Paroles / description du lien (optionnel)
                  </label>
                  <textarea
                    rows={3}
                    value={linkTranscript}
                    onChange={(e) => setLinkTranscript(e.target.value)}
                    placeholder="Collez les paroles si vous souhaitez une traduction exacte mot pour mot..."
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#00BFFF]"
                  />
                </div>

                {linkError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                    {linkError}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={analyzingLink || analyzingFile || !videoUrl.trim()}
                onClick={runIndependentLinkAnalysis}
                className="btn-cyan w-full py-3 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {analyzingLink ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{analyzingLink ? 'Analyse du lien...' : 'Analyser ce lien avec l’IA'}</span>
              </button>
            </div>

            {/* OPTION 2 : IMPORT SEUL */}
            <div
              className={`card-light p-6 flex flex-col justify-between gap-5 transition-colors ${
                activeSourceKind === 'file' ? 'border-[#00BFFF] ring-2 ring-[#00BFFF]/15' : ''
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-[#ECFAFF] text-[#0091EA] flex items-center justify-center shrink-0">
                      <Upload className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#111827]">Option 2 · Importer une vidéo</h3>
                      <p className="text-xs text-[#64748B]">Fonctionne seul, sans ajouter de lien</p>
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleSelectFile(e.dataTransfer.files?.[0] || null);
                  }}
                  className="border-2 border-dashed border-[#CBD5E1] hover:border-[#00BFFF] rounded-xl p-5 text-center cursor-pointer bg-[#F5F7FA]/70 transition-colors"
                >
                  <FileVideo className="w-7 h-7 text-[#0091EA] mx-auto mb-1.5" />
                  {selectedFile ? (
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-[#111827] truncate">{selectedFile.name}</p>
                      <p className="text-[11px] text-[#64748B] tabular-nums">
                        {formatBytes(selectedFile.size)} · {fileDurationSec}s détectées — Cliquer pour remplacer
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-[#111827]">
                        Glissez un fichier ou cliquez pour importer
                      </p>
                      <p className="text-[11px] text-[#64748B]">MP4, MOV ou WebM</p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm"
                  className="hidden"
                  onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
                />

                {localPreviewUrl && (
                  <video
                    src={localPreviewUrl}
                    controls
                    className="w-full max-h-[180px] rounded-xl border border-[#E2E8F0] bg-[#0F172A]"
                  />
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#111827]">Langue d’origine</label>
                    <select
                      value={fileSourceLang}
                      onChange={(e) => setFileSourceLang(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#111827]"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.flag} {l.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#111827]">Durée (sec)</label>
                    <input
                      type="number"
                      min={5}
                      max={600}
                      value={fileDurationSec}
                      onChange={(e) => setFileDurationSec(Math.max(5, Math.min(600, Number(e.target.value) || 30)))}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-mono tabular-nums text-[#111827]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#111827]">
                    Paroles / script de la vidéo (optionnel)
                  </label>
                  <textarea
                    rows={3}
                    value={fileTranscript}
                    onChange={(e) => setFileTranscript(e.target.value)}
                    placeholder="Collez les paroles si vous souhaitez une traduction exacte mot pour mot..."
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#00BFFF]"
                  />
                </div>

                {fileError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                    {fileError}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={analyzingFile || analyzingLink || !selectedFile}
                onClick={runIndependentFileAnalysis}
                className="btn-cyan w-full py-3 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {analyzingFile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{analyzingFile ? 'Analyse du fichier...' : 'Analyser cette vidéo avec l’IA'}</span>
              </button>
            </div>
          </div>

          {/* Progress bar when analyzing */}
          {(analyzingLink || analyzingFile) && (
            <div className="card-light p-5 space-y-2">
              <div className="flex justify-between text-xs font-semibold text-[#0091EA]">
                <span>
                  {analyzingLink
                    ? 'Analyse IA du lien vidéo en cours...'
                    : 'Analyse IA du fichier importé en cours...'}
                </span>
                <span className="font-mono tabular-nums">{analysisProgress}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#00BFFF] to-[#0091EA] transition-all duration-300"
                  style={{ width: `${analysisProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Analysis Result + Next button at bottom */}
          {analysisPlan && (
            <div className="card-light p-6 space-y-5">
              <div className="p-4 rounded-xl bg-[#ECFAFF] border border-[#00BFFF]/40 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0091EA] shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm min-w-0">
                  <p className="font-bold text-[#111827]">Analyse IA terminée avec succès</p>
                  {analyzedLabel && (
                    <p className="text-[11px] font-mono text-[#0091EA] truncate">{analyzedLabel}</p>
                  )}
                  <p className="text-[#0369A1] text-xs leading-relaxed">{analysisPlan.summary}</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Séquences identifiées</p>
                  <p className="text-lg font-bold text-[#111827] mt-0.5 tabular-nums">{analysisPlan.scenes.length}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Silences détectés</p>
                  <p className="text-lg font-bold text-[#111827] mt-0.5 tabular-nums">
                    {analysisPlan.detectedSilences.length}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Rythme recommandé</p>
                  <p className="text-sm font-bold text-[#111827] mt-1">{analysisPlan.recommendedPacing}</p>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-cyan px-7 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
                >
                  <span>Suivant : Choisir langues et voix off</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* ÉTAPE 2 : 8 LANGUES (AVEC DRAPEAUX) & 4 TYPES DE VOIX OFF    */}
      {/* ============================================================ */}
      {step === 2 && (
        <div className="card-light p-6 space-y-8">
          {/* Languages section */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#111827] flex items-center gap-2">
                  <Globe2 className="w-5 h-5 text-[#0091EA]" />
                  <span>Étape 2 : Langues cibles ({targetLanguages.length} sélectionnée{targetLanguages.length > 1 ? 's' : ''})</span>
                </h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  Choisissez une ou plusieurs langues parmi les 8 langues disponibles.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {LANGUAGES.map((lang) => {
                const active = targetLanguages.includes(lang.id);
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => toggleTargetLang(lang.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-[#ECFAFF] border-[#00BFFF] ring-2 ring-[#00BFFF]/15'
                        : 'bg-white border-[#E2E8F0] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                        {lang.flag}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm font-bold truncate ${active ? 'text-[#0091EA]' : 'text-[#111827]'}`}>
                          {lang.label}
                        </p>
                        <p className="text-[11px] text-[#64748B] truncate">{lang.native}</p>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        active ? 'bg-[#00BFFF] border-[#00BFFF] text-white' : 'border-[#CBD5E1] bg-white'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Voice-over options */}
          <div className="space-y-4 pt-6 border-t border-[#E2E8F0]">
            <div>
              <h3 className="text-base font-bold text-[#111827] flex items-center gap-2">
                <Mic className="w-4 h-4 text-[#0091EA]" />
                <span>Choisissez votre type de voix off (4 voix distinctes)</span>
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Chaque style applique un timbre vocal et une intonation distincts lors de la synthèse IA.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {VOICE_OPTIONS.map((voice) => {
                const active = selectedVoiceId === voice.id;
                const isPreviewing = previewingVoice === voice.id;
                return (
                  <div
                    key={voice.id}
                    onClick={() => setSelectedVoiceId(voice.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedVoiceId(voice.id);
                      }
                    }}
                    className={`p-4 rounded-xl border cursor-pointer transition-all space-y-3 ${
                      active
                        ? 'bg-[#ECFAFF] border-[#00BFFF] ring-2 ring-[#00BFFF]/15'
                        : 'bg-white border-[#E2E8F0] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            active ? 'btn-cyan' : 'bg-[#F5F7FA] text-[#64748B]'
                          }`}
                        >
                          <Volume2 className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#111827]">{voice.name}</p>
                          <p className="text-xs text-[#0091EA] font-medium">{voice.tag}</p>
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          active ? 'bg-[#00BFFF] border-[#00BFFF] text-white' : 'border-[#CBD5E1] bg-white'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] leading-relaxed">{voice.description}</p>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          previewVoiceLocally(voice);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#111827] hover:border-[#00BFFF] inline-flex items-center gap-1.5"
                      >
                        <Play className="w-3 h-3" />
                        <span>{isPreviewing ? 'Lecture...' : 'Écouter un aperçu'}</span>
                      </button>
                      <span className="text-[11px] font-mono text-[#64748B]">{voice.id}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-semibold text-[#111827] hover:bg-[#F5F7FA] inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Retour</span>
            </button>
            <button
              type="button"
              disabled={targetLanguages.length === 0}
              onClick={() => setStep(3)}
              className="btn-cyan px-7 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
            >
              <span>Suivant : Style de sous-titres</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* ÉTAPE 3 : OPTIONS DES DIFFÉRENTS SOUS-TITRES                 */}
      {/* ============================================================ */}
      {step === 3 && (
        <div className="card-light p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-[#111827] flex items-center gap-2">
              <Subtitles className="w-5 h-5 text-[#0091EA]" />
              <span>Étape 3 : Personnalisez vos sous-titres</span>
            </h2>
            <p className="text-sm text-[#64748B] mt-0.5">
              Sélectionnez le style visuel, la taille et la position des sous-titres traduits avant le traitement.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Style cards */}
            <div className="lg:col-span-7 space-y-3">
              {SUBTITLE_STYLES.map((style) => {
                const active = subtitleStyleId === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setSubtitleStyleId(style.id)}
                    className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between gap-4 ${
                      active
                        ? 'bg-[#ECFAFF] border-[#00BFFF] ring-2 ring-[#00BFFF]/15'
                        : 'bg-white border-[#E2E8F0] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <p className={`text-sm font-bold ${active ? 'text-[#0091EA]' : 'text-[#111827]'}`}>
                        {style.name}
                      </p>
                      <p className="text-xs text-[#64748B]">{style.description}</p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                        active ? 'bg-[#00BFFF] border-[#00BFFF] text-white' : 'border-[#CBD5E1] bg-white'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}

              <div className="grid sm:grid-cols-2 gap-4 pt-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111827] mb-1.5">Taille du texte</label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F5F7FA] border border-[#E2E8F0] rounded-xl">
                    {([
                      { id: 'sm', label: 'Compact' },
                      { id: 'md', label: 'Standard' },
                      { id: 'lg', label: 'Grand' },
                    ] as const).map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => setSubtitleSize(sz.id)}
                        className={`py-1.5 rounded-lg text-xs font-semibold ${
                          subtitleSize === sz.id ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B]'
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#111827] mb-1.5">Position à l’écran</label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F5F7FA] border border-[#E2E8F0] rounded-xl">
                    {([
                      { id: 'top', label: 'Haut' },
                      { id: 'center', label: 'Centre' },
                      { id: 'bottom', label: 'Bas' },
                    ] as const).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSubtitlePos(p.id)}
                        className={`py-1.5 rounded-lg text-xs font-semibold ${
                          subtitlePos === p.id ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-2 text-xs text-[#111827]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={highlightKeywords}
                    onChange={(e) => setHighlightKeywords(e.target.checked)}
                    className="accent-[#00BFFF] w-4 h-4"
                  />
                  <span>Surligner les mots-clés automatiquement</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeFlagInExport}
                    onChange={(e) => setIncludeFlagInExport(e.target.checked)}
                    className="accent-[#00BFFF] w-4 h-4"
                  />
                  <span>Inclure l’indicateur de langue dans le nom du fichier</span>
                </label>
              </div>
            </div>

            {/* Live Preview */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <p className="text-xs font-semibold text-[#111827]">
                Aperçu en direct ({firstTargetOption.flag} {firstTargetOption.label})
              </p>
              <div className="relative mx-auto w-full max-w-[260px] aspect-[9/16] rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#0F172A] shadow-sm">
                <video
                  src={localPreviewUrl || DEMO_AFTER_VOICED_VIDEOS[firstTargetOption.id] || DEMO_AFTER_FALLBACK_VIDEO}
                  poster={localPreviewUrl ? undefined : DEMO_POSTER_9X16}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <div className={`absolute inset-x-4 flex justify-center ${posClass}`}>
                  <div
                    className={`text-center max-w-[92%] leading-snug ${selectedSubStyle.containerClass} ${sizeClass} ${
                      selectedSubStyle.uppercase ? 'uppercase' : ''
                    }`}
                  >
                    {firstTargetOption.sampleCaption.split(' ').map((word, idx) => {
                      const shouldHi = highlightKeywords && (idx === 2 || idx === 3);
                      return (
                        <span key={idx}>
                          <span className={shouldHi ? selectedSubStyle.highlightClass : undefined}>
                            {word}
                          </span>{' '}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-xs text-[#64748B] space-y-1">
                <p>
                  <strong className="text-[#111827]">Langues :</strong>{' '}
                  {targetLanguages.map((id) => `${getLangMeta(id).flag} ${id}`).join(', ')}
                </p>
                <p>
                  <strong className="text-[#111827]">Voix off :</strong> {selectedVoice.name} ({selectedVoice.tag})
                </p>
                <p>
                  <strong className="text-[#111827]">Coût estimé :</strong>{' '}
                  <span className="font-mono font-semibold text-[#111827] tabular-nums">
                    {costs.translateRemix + (services.geminiConfigured ? costs.voiceGenerate : 0)} crédits
                  </span>{' '}
                  (traduction + 1re voix off IA)
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-semibold text-[#111827] hover:bg-[#F5F7FA] inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Retour</span>
            </button>
            <button
              type="button"
              onClick={runStep4Translation}
              className="btn-cyan px-7 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Suivant : Traduire la voix off et les sous-titres</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* ÉTAPE 4 : TRAITEMENT & RÉSULTATS (VOIX OFF + SOUS-TITRES)    */}
      {/* ============================================================ */}
      {step === 4 && (
        <div className="space-y-6">
          <div className="card-light p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#111827]">
                  Étape 4 : Traitement de la voix off et des sous-titres
                </h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  Traduction multilingue avec <strong>{selectedVoice.name}</strong> et style{' '}
                  <strong>{selectedSubStyle.name}</strong>.
                </p>
              </div>
              {versions.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `nexora-traduction-${Date.now()}.json`,
                      JSON.stringify(
                        {
                          sourceLanguage: sourceLang,
                          voice: selectedVoice.name,
                          subtitleStyle: selectedSubStyle.name,
                          versions,
                        },
                        null,
                        2,
                      ),
                      'application/json',
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tout exporter (JSON)</span>
                </button>
              )}
            </div>

            {(translating || translateProgress > 0) && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className={translateStage === 'done' ? 'text-emerald-700' : 'text-[#0091EA]'}>
                    {translateStage === 'script' && 'Traduction et synchronisation des sous-titres...'}
                    {translateStage === 'voice' && `Synthèse de la voix off (${selectedVoice.name})...`}
                    {translateStage === 'done' && 'Traduction terminée : voix off et sous-titres prêts.'}
                    {translateStage === 'idle' && 'En attente'}
                  </span>
                  <span className="font-mono tabular-nums text-[#111827]">{translateProgress}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      translateStage === 'done'
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-[#00BFFF] to-[#0091EA]'
                    }`}
                    style={{ width: `${translateProgress}%` }}
                  />
                </div>
              </div>
            )}

            {translateError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex flex-wrap items-center justify-between gap-3">
                <span>{translateError}</span>
                {versions.length === 0 && (
                  <button
                    type="button"
                    onClick={runStep4Translation}
                    className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold"
                  >
                    Réessayer
                  </button>
                )}
              </div>
            )}

            {translating && (
              <div className="p-10 text-center space-y-2">
                <Loader2 className="w-7 h-7 animate-spin text-[#0091EA] mx-auto" />
                <p className="text-sm font-medium text-[#111827]">
                  Traitement IA en cours, veuillez patienter...
                </p>
              </div>
            )}
          </div>

          {/* Results per language */}
          {versions.length > 0 && (
            <div className="grid lg:grid-cols-2 gap-5">
              {versions.map((v) => {
                const meta = getLangMeta(v.languageLabel || v.language);
                const audioEntry = audioByLang[v.language];
                const isGenVoice = generatingVoiceLang === v.language;
                const exportName = includeFlagInExport
                  ? `nexora-${meta.flag}-${meta.bcp47}.srt`
                  : `nexora-${meta.bcp47}.srt`;

                return (
                  <div key={v.language} className="card-light p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl leading-none">{meta.flag}</span>
                        <div>
                          <p className="text-xs font-semibold text-[#0091EA]">{v.languageLabel || meta.label}</p>
                          <h3 className="text-base font-bold text-[#111827]">{v.title}</h3>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => copyText(v.language, v.adaptedScript)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] inline-flex items-center gap-1"
                        >
                          {copiedLang === v.language ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedLang === v.language ? 'Copié' : 'Copier'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadTextFile(exportName, buildSrtContent(v.subtitles))}
                          className="px-2.5 py-1.5 rounded-lg bg-[#ECFAFF] border border-[#00BFFF]/50 text-xs font-semibold text-[#0091EA] inline-flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>.SRT</span>
                        </button>
                      </div>
                    </div>

                    {/* Voice-over audio player */}
                    <div className="p-3.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#111827] inline-flex items-center gap-1.5">
                          <Mic className="w-3.5 h-3.5 text-[#0091EA]" />
                          Voix off ({selectedVoice.name})
                        </span>
                        {audioEntry && (
                          <a
                            href={audioEntry.url}
                            download={`nexora-voix-${meta.bcp47}.${audioEntry.mimeType === 'audio/mpeg' ? 'mp3' : 'wav'}`}
                            className="text-[#0091EA] font-semibold hover:underline inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            <span>Télécharger</span>
                          </a>
                        )}
                      </div>

                      {audioEntry ? (
                        <audio controls src={audioEntry.url} className="w-full h-9" />
                      ) : (
                        <button
                          type="button"
                          disabled={isGenVoice}
                          onClick={() => generateVoiceForVersion(v)}
                          className="btn-cyan px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          {isGenVoice ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5" />}
                          <span>
                            {isGenVoice
                              ? 'Génération de la voix...'
                              : `Générer la voix off ${meta.label} (${costs.voiceGenerate} cr.)`}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Script */}
                    <p className="text-sm text-[#111827] whitespace-pre-wrap leading-relaxed">
                      {v.adaptedScript}
                    </p>

                    {/* Styled subtitle preview */}
                    {v.subtitles.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
                        <p className="text-xs font-semibold text-[#64748B]">
                          Aperçu sous-titres ({v.subtitles.length} segments · {selectedSubStyle.name})
                        </p>
                        <div className="relative rounded-xl bg-[#0F172A] px-4 py-5 flex items-center justify-center">
                          <div
                            className={`text-center leading-snug ${selectedSubStyle.containerClass} ${sizeClass} ${
                              selectedSubStyle.uppercase ? 'uppercase' : ''
                            }`}
                          >
                            {v.subtitles[0].text.split(' ').map((word, idx) => {
                              const isHi =
                                highlightKeywords &&
                                v.subtitles[0].highlightWords?.some((kw) =>
                                  word.toLowerCase().includes(kw.toLowerCase()),
                                );
                              return (
                                <span key={idx}>
                                  <span className={isHi ? selectedSubStyle.highlightClass : undefined}>
                                    {word}
                                  </span>{' '}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="text-xs text-[#64748B] space-y-1">
                      <p>
                        <strong className="text-[#111827]">Appel à l’action :</strong> {v.cta}
                      </p>
                      <p className="text-[#0091EA]">{v.hashtags.join(' ')}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!translating && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-semibold text-[#111827] hover:bg-[#F5F7FA] inline-flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Modifier les sous-titres</span>
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="btn-cyan px-6 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Traduire une autre vidéo</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
