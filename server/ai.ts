import { GoogleGenAI } from '@google/genai';

export function getServiceStatus() {
  return {
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
    ffmpegConfigured: Boolean(process.env.FFMPEG_API_KEY && process.env.FFMPEG_API_KEY.trim().length > 0),
    elevenLabsConfigured: Boolean(
      process.env.ELEVENLABS_API_KEY &&
        process.env.ELEVENLABS_API_KEY.trim().length > 0 &&
        !process.env.ELEVENLABS_API_KEY.startsWith('postgresql://'),
    ),
    inpaintingConfigured: Boolean(process.env.INPAINTING_API_KEY && process.env.INPAINTING_API_KEY.trim().length > 0),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.trim().length > 0),
    paymentGenericConfigured: Boolean(process.env.PAYMENT_API_KEY && process.env.PAYMENT_API_KEY.trim().length > 0),
    orangeMoneyConfigured: Boolean(process.env.ORANGE_MONEY_API_KEY && process.env.ORANGE_MONEY_API_KEY.trim().length > 0),
    mobileMoneyConfigured: Boolean(process.env.MOBILE_MONEY_API_KEY && process.env.MOBILE_MONEY_API_KEY.trim().length > 0),
    googleAuthConfigured: false,
    supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
  };
}

let cachedAi: GoogleGenAI | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('SERVICE_NOT_CONFIGURED: GEMINI_API_KEY');
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

function getAudioAiClient(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('SERVICE_NOT_CONFIGURED: GEMINI_API_KEY');
  }
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAudioAi;
}

export interface GeneratedScript {
  title: string;
  hook: string;
  intro: string;
  fullScript: string;
  cta: string;
  description: string;
  hashtags: string[];
  keywords: string[];
  estimatedDurationSec: number;
}

export async function generateVideoScript(params: {
  topic: string;
  platform: string;
  durationSec: number;
  language: string;
  style: string;
}): Promise<GeneratedScript> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'Tu es un scénariste vidéo senior pour réseaux sociaux. Produis des scripts naturels, concrets et percutants sans promettre la viralité garantie ni la monétisation automatique. Réponds strictement en JSON valide dans la langue demandée.',
    input: `Crée un script vidéo complet avec les paramètres suivants :
- Sujet : ${params.topic}
- Plateforme cible : ${params.platform}
- Durée souhaitée : ${params.durationSec} secondes
- Langue : ${params.language}
- Style de narration : ${params.style}`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          hook: { type: 'string' },
          intro: { type: 'string' },
          fullScript: { type: 'string' },
          cta: { type: 'string' },
          description: { type: 'string' },
          hashtags: { type: 'array', items: { type: 'string' } },
          keywords: { type: 'array', items: { type: 'string' } },
          estimatedDurationSec: { type: 'integer' },
        },
        required: ['title', 'hook', 'intro', 'fullScript', 'cta', 'description', 'hashtags', 'keywords', 'estimatedDurationSec'],
      },
    },
  });
  const text = interaction.output_text?.trim();
  if (!text) throw new Error('Réponse vide du fournisseur IA.');
  return JSON.parse(text) as GeneratedScript;
}

export interface VideoAnalysisPlan {
  summary: string;
  detectedSilences: Array<{ startSec: number; endSec: number; action: string }>;
  scenes: Array<{
    order: number;
    clipLabel: string;
    startSec: number;
    endSec: number;
    highlightReason: string;
    recommendedTransition: string;
  }>;
  musicMood: string;
  recommendedPacing: string;
  hookSuggestion: string;
  captionStyleRecommendation: string;
}

export async function analyzeVideoPlan(params: {
  clipNames: string[];
  aspectRatio: string;
  targetDurationSec: number;
  editingStyle: string;
  language: string;
  notes?: string;
}): Promise<VideoAnalysisPlan> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'Tu es un monteur vidéo IA expert. Établis un plan de montage précis et réaliste pour assembler les clips fournis. Réponds strictement en JSON valide en français.',
    input: `Clips importés : ${params.clipNames.join(', ')}
Format cible : ${params.aspectRatio}
Durée cible : ${params.targetDurationSec} secondes
Style de montage : ${params.editingStyle}
Langue : ${params.language}
Instructions complémentaires : ${params.notes || 'Aucune'}`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          detectedSilences: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                startSec: { type: 'number' },
                endSec: { type: 'number' },
                action: { type: 'string' },
              },
              required: ['startSec', 'endSec', 'action'],
            },
          },
          scenes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                order: { type: 'integer' },
                clipLabel: { type: 'string' },
                startSec: { type: 'number' },
                endSec: { type: 'number' },
                highlightReason: { type: 'string' },
                recommendedTransition: { type: 'string' },
              },
              required: ['order', 'clipLabel', 'startSec', 'endSec', 'highlightReason', 'recommendedTransition'],
            },
          },
          musicMood: { type: 'string' },
          recommendedPacing: { type: 'string' },
          hookSuggestion: { type: 'string' },
          captionStyleRecommendation: { type: 'string' },
        },
        required: [
          'summary',
          'detectedSilences',
          'scenes',
          'musicMood',
          'recommendedPacing',
          'hookSuggestion',
          'captionStyleRecommendation',
        ],
      },
    },
  });
  const text = interaction.output_text?.trim();
  if (!text) throw new Error('Réponse vide du fournisseur IA.');
  return JSON.parse(text) as VideoAnalysisPlan;
}

export interface SubtitleSegment {
  index: number;
  startSec: number;
  endSec: number;
  text: string;
  highlightWords: string[];
}

export async function generateSubtitlesFromText(params: {
  transcript: string;
  language: string;
  durationSec: number;
}): Promise<SubtitleSegment[]> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'Découpe ce texte en sous-titres synchronisés courts et dynamiques (max 6 mots par segment, style TikTok/Reels), en identifiant 1 ou 2 mots clés à mettre en évidence par segment. Réponds strictement en JSON valide.',
    input: `Langue : ${params.language}
Durée estimée totale : ${params.durationSec} secondes
Texte à sous-titrer :
${params.transcript}`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            index: { type: 'integer' },
            startSec: { type: 'number' },
            endSec: { type: 'number' },
            text: { type: 'string' },
            highlightWords: { type: 'array', items: { type: 'string' } },
          },
          required: ['index', 'startSec', 'endSec', 'text', 'highlightWords'],
        },
      },
    },
  });
  const text = interaction.output_text?.trim();
  if (!text) throw new Error('Réponse vide du fournisseur IA.');
  return JSON.parse(text) as SubtitleSegment[];
}

export async function transcribeAudioBase64(base64Data: string, mimeType: string): Promise<string> {
  const audioAi = getAudioAiClient();
  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.5-transcribe',
    input: [
      {
        type: 'audio',
        data: base64Data,
        mime_type: mimeType,
      },
      {
        type: 'text',
        text: 'Transcris précisément cet audio mot pour mot dans sa langue d’origine.',
      },
    ],
    store: false,
  });
  const text = interaction.output_text?.trim();
  if (!text) throw new Error('Aucune parole détectée dans cet audio.');
  return text;
}

export interface RemixVersion {
  language: string;
  languageLabel: string;
  title: string;
  adaptedScript: string;
  cta: string;
  hashtags: string[];
  subtitles: SubtitleSegment[];
  voiceDirection: string;
}

export async function generateViralRemix(params: {
  sourceText: string;
  sourceLanguage: string;
  targetLanguages: string[];
  aspectRatio: string;
  durationSec: number;
}): Promise<RemixVersion[]> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'Tu es un expert en localisation vidéo multilingue. Adapte culturellement le script (sans promettre de viralité garantie) pour chaque langue cible avec sous-titres courts et mots-clés. Réponds strictement en JSON valide.',
    input: `Langue source : ${params.sourceLanguage}
Langues cibles : ${params.targetLanguages.join(', ')}
Format cible : ${params.aspectRatio}
Durée cible : ${params.durationSec} secondes
Script source :
${params.sourceText}`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            language: { type: 'string' },
            languageLabel: { type: 'string' },
            title: { type: 'string' },
            adaptedScript: { type: 'string' },
            cta: { type: 'string' },
            hashtags: { type: 'array', items: { type: 'string' } },
            voiceDirection: { type: 'string' },
            subtitles: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  index: { type: 'integer' },
                  startSec: { type: 'number' },
                  endSec: { type: 'number' },
                  text: { type: 'string' },
                  highlightWords: { type: 'array', items: { type: 'string' } },
                },
                required: ['index', 'startSec', 'endSec', 'text', 'highlightWords'],
              },
            },
          },
          required: ['language', 'languageLabel', 'title', 'adaptedScript', 'cta', 'hashtags', 'voiceDirection', 'subtitles'],
        },
      },
    },
  });
  const text = interaction.output_text?.trim();
  if (!text) throw new Error('Réponse vide du fournisseur IA.');
  return JSON.parse(text) as RemixVersion[];
}

export async function generateSpeechWav(params: {
  text: string;
  voice: string;
  language: string;
  emotion: string;
  provider: 'gemini_tts' | 'elevenlabs';
  elevenLabsVoiceId?: string;
}): Promise<{ audioBase64: string; mimeType: string; providerUsed: string }> {
  if (params.provider === 'elevenlabs') {
    const key = process.env.ELEVENLABS_API_KEY?.trim();
    if (!key || key.startsWith('postgresql://')) {
      throw new Error('SERVICE_NOT_CONFIGURED: ELEVENLABS_API_KEY');
    }
    const voiceId = params.elevenLabsVoiceId || '21m00Tcm4TlvDq8ikWAM';
    const resp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
      method: 'POST',
      headers: {
        'xi-api-key': key,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: params.text,
        model_id: 'eleven_multilingual_v2',
      }),
    });
    if (!resp.ok) {
      throw new Error(`Erreur ElevenLabs HTTP ${resp.status}`);
    }
    const arr = await resp.arrayBuffer();
    return {
      audioBase64: Buffer.from(arr).toString('base64'),
      mimeType: 'audio/mpeg',
      providerUsed: 'ElevenLabs',
    };
  }

  const audioAi = getAudioAiClient();
  const validVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
  const selectedVoice = validVoices.includes(params.voice) ? params.voice : 'Kore';
  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text: params.text,
        annotations: [
          {
            type: 'speech_metadata',
            style: params.emotion || 'Voix claire, naturelle et professionnelle',
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: params.language || 'fr-FR',
          voice: selectedVoice,
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('Aucun audio retourné par le service TTS.');
  }
  return {
    audioBase64: audio.data,
    mimeType: 'audio/wav',
    providerUsed: 'Gemini TTS',
  };
}

// Strict SSRF check for user-supplied media URLs sent to FFmpeg API
export function validateSafePublicUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Seules les URL HTTP/HTTPS sont autorisées.');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host === '169.254.169.254' ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    throw new Error('Adresse IP ou hôte interne non autorisé.');
  }
  return parsed;
}

export async function callFfmpegAnalyze(fileUrl: string, instructions: string) {
  const apiKey = process.env.FFMPEG_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('SERVICE_NOT_CONFIGURED: FFMPEG_API_KEY');
  }
  const safeUrl = validateSafePublicUrl(fileUrl);
  const authHeader = apiKey.startsWith('Basic ') ? apiKey : `Basic ${apiKey}`;
  const resp = await fetch('https://api.ffmpeg-api.com/ai/ffprobe/analyze', {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      file_path: safeUrl.toString(),
      instructions: instructions || 'What is the resolution, duration, and codec?',
    }),
  });
  if (!resp.ok) {
    throw new Error(`Erreur FFmpeg API HTTP ${resp.status}`);
  }
  return await resp.json();
}
