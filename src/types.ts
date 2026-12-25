export type DashboardSection =
  | 'dashboard'
  | 'create'
  | 'remix'
  | 'autocut'
  | 'editor'
  | 'scripts'
  | 'voice'
  | 'subtitles'
  | 'translate'
  | 'inpaint'
  | 'library'
  | 'history'
  | 'credits'
  | 'subscription'
  | 'settings'
  | 'support'
  | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: 'user' | 'admin';
  isBlocked: boolean;
  emailVerified: boolean;
  createdAt: string;
}

export interface Plan {
  id: 'starter' | 'pro' | 'business';
  name: string;
  targetAudience: string;
  priceMonthlyEur: number;
  priceYearlyEur: number;
  priceMonthlyXof: number;
  priceYearlyXof: number;
  monthlyCredits: number;
  maxResolution: string;
  features: string[];
  isActive: boolean;
}

export interface CreditCosts {
  videoCreate: number;
  voiceGenerate: number;
  subtitleGenerate: number;
  translateRemix: number;
  scriptGenerate: number;
  autoMontage: number;
  inpainting: number;
  ffprobeAnalyze: number;
}

export interface ServiceStatus {
  geminiConfigured: boolean;
  ffmpegConfigured: boolean;
  elevenLabsConfigured: boolean;
  inpaintingConfigured: boolean;
  stripeConfigured: boolean;
  paymentGenericConfigured: boolean;
  orangeMoneyConfigured: boolean;
  mobileMoneyConfigured: boolean;
  googleAuthConfigured: boolean;
  supabaseConfigured: boolean;
}

export interface Project {
  id: string;
  userId: string;
  title: string;
  description: string;
  aspectRatio: '9:16' | '16:9' | '1:1';
  targetLanguage: string;
  createdAt: string;
  updatedAt: string;
}

export interface VoiceProfile {
  id: string;
  name: string;
  language: string;
  gender: 'male' | 'female' | 'neutral';
  provider: 'gemini_tts' | 'elevenlabs';
  isCloned: boolean;
  consentConfirmed: boolean;
  consentRecordedAt: string | null;
  createdAt: string;
}

export interface VideoRecord {
  id: string;
  userId: string;
  projectId: string | null;
  title: string;
  sourceUrl: string | null;
  storageFilename: string | null;
  mimeType: string;
  sizeBytes: number;
  durationSeconds: number;
  resolution: string;
  aspectRatio: '9:16' | '16:9' | '1:1';
  status: 'uploaded' | 'queued' | 'processing' | 'completed' | 'failed';
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface VideoJob {
  id: string;
  jobType: string;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'unconfigured';
  progress: number;
  creditsCost: number;
  creditsRefunded: boolean;
  title: string;
  errorMessage: string | null;
  outputPayload: Record<string, unknown> | null;
  createdAt: string;
}

export interface Generation {
  id: string;
  kind: string;
  title: string;
  language: string;
  provider: string;
  content: Record<string, unknown>;
  creditsUsed: number;
  createdAt: string;
}

export interface CreditBalance {
  userId: string;
  balance: number;
  giftedCredits: number;
  expiresAt: string | null;
  updatedAt: string;
}

export interface CreditTransaction {
  id: string;
  amount: number;
  txType: string;
  description: string;
  balanceAfter: number;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'info' | 'success' | 'warning' | 'error';
  isRead: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userEmail: string;
  subject: string;
  message: string;
  category: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  adminReply: string | null;
  createdAt: string;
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

export interface SubtitleSegment {
  index: number;
  startSec: number;
  endSec: number;
  text: string;
  highlightWords: string[];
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
