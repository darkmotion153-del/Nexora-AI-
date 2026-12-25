import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface Profile {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  avatarUrl: string | null;
  role: 'user' | 'admin';
  isBlocked: boolean;
  emailVerified: boolean;
  verificationToken: string | null;
  resetToken: string | null;
  resetTokenExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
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
  userId: string;
  videoId: string | null;
  jobType: 'create' | 'remix' | 'autocut' | 'subtitles' | 'translate' | 'inpaint' | 'voice' | 'export' | 'ffprobe';
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'unconfigured';
  progress: number;
  creditsCost: number;
  creditsRefunded: boolean;
  title: string;
  errorMessage: string | null;
  outputPayload: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface Generation {
  id: string;
  userId: string;
  jobId: string | null;
  kind: 'script' | 'voice' | 'subtitles' | 'translation' | 'remix' | 'analysis' | 'montage';
  title: string;
  language: string;
  provider: string;
  content: Record<string, unknown>;
  creditsUsed: number;
  createdAt: string;
}

export interface Subscription {
  id: string;
  userId: string;
  planId: 'starter' | 'pro' | 'business';
  billingCycle: 'monthly' | 'yearly';
  status: 'active' | 'past_due' | 'canceled' | 'pending_payment';
  paymentProvider: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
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
  userId: string;
  idempotencyKey: string;
  amount: number;
  txType: 'grant' | 'purchase' | 'usage' | 'refund' | 'admin_adjustment' | 'expiry';
  description: string;
  relatedJobId: string | null;
  balanceAfter: number;
  createdAt: string;
}

export interface Payment {
  id: string;
  userId: string;
  planId: string;
  provider: 'stripe' | 'orange_money' | 'mobile_money';
  amount: number;
  currency: string;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  externalRef: string;
  createdAt: string;
}

export interface VoiceProfile {
  id: string;
  userId: string;
  name: string;
  language: string;
  gender: 'male' | 'female' | 'neutral';
  provider: 'gemini_tts' | 'elevenlabs';
  externalVoiceId: string | null;
  isCloned: boolean;
  consentConfirmed: boolean;
  consentRecordedAt: string | null;
  createdAt: string;
}

export interface UserSettings {
  userId: string;
  uiLanguage: string;
  defaultAspectRatio: '9:16' | '16:9' | '1:1';
  defaultSubtitleStyle: string;
  emailNotifications: boolean;
  autoSaveExports: boolean;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'info' | 'success' | 'warning' | 'error';
  isRead: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  message: string;
  category: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  adminReply: string | null;
  createdAt: string;
  updatedAt: string;
}

interface StoreData {
  profiles: Profile[];
  plans: Plan[];
  projects: Project[];
  creditCosts: CreditCosts;
  videos: VideoRecord[];
  videoJobs: VideoJob[];
  generations: Generation[];
  subscriptions: Subscription[];
  creditBalances: CreditBalance[];
  creditTransactions: CreditTransaction[];
  payments: Payment[];
  voiceProfiles: VoiceProfile[];
  userSettings: UserSettings[];
  notifications: Notification[];
  supportTickets: SupportTicket[];
  adminClaimed: boolean;
  adminPasscodeHash: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'nexora-store.json');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const DEFAULT_PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'STARTER',
    targetAudience: 'Créateurs débutants',
    priceMonthlyEur: 19,
    priceYearlyEur: 15,
    priceMonthlyXof: 12500,
    priceYearlyXof: 9800,
    monthlyCredits: 120,
    maxResolution: '1080p',
    features: [
      'Création vidéo IA assistée',
      'Sous-titres IA dynamiques',
      'Générateur de scripts illimités (selon crédits)',
      'Voix IA standard',
      '120 crédits mensuels',
    ],
    isActive: true,
  },
  {
    id: 'pro',
    name: 'PRO',
    targetAudience: 'Créateurs actifs & indépendants',
    priceMonthlyEur: 49,
    priceYearlyEur: 39,
    priceMonthlyXof: 32000,
    priceYearlyXof: 25500,
    monthlyCredits: 450,
    maxResolution: '1080p',
    features: [
      'Toutes les fonctionnalités STARTER',
      'Viral Remix multilingue (5 langues)',
      'Éditeur vidéo timeline multipiste',
      'Montage automatique IA',
      '450 crédits mensuels',
      'Traitement prioritaire',
    ],
    isActive: true,
  },
  {
    id: 'business',
    name: 'BUSINESS',
    targetAudience: 'Agences & marques internationales',
    priceMonthlyEur: 129,
    priceYearlyEur: 99,
    priceMonthlyXof: 84500,
    priceYearlyXof: 65000,
    monthlyCredits: 1500,
    maxResolution: '4K',
    features: [
      'Toutes les fonctionnalités PRO',
      'Export haute définition jusqu’en 4K',
      'Gestion multi-projets',
      'Support client prioritaire',
      '1 500 crédits mensuels',
      'Préparation facturation multi-devises',
    ],
    isActive: true,
  },
];

const DEFAULT_CREDIT_COSTS: CreditCosts = {
  videoCreate: 10,
  voiceGenerate: 3,
  subtitleGenerate: 2,
  translateRemix: 5,
  scriptGenerate: 1,
  autoMontage: 6,
  inpainting: 8,
  ffprobeAnalyze: 1,
};

function createInitialStore(): StoreData {
  return {
    profiles: [],
    plans: DEFAULT_PLANS,
    projects: [],
    creditCosts: DEFAULT_CREDIT_COSTS,
    videos: [],
    videoJobs: [],
    generations: [],
    subscriptions: [],
    creditBalances: [],
    creditTransactions: [],
    payments: [],
    voiceProfiles: [],
    userSettings: [],
    notifications: [],
    supportTickets: [],
    adminClaimed: false,
    adminPasscodeHash: null,
  };
}

let store: StoreData = createInitialStore();

function loadStore(): void {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      store = {
        ...createInitialStore(),
        ...parsed,
        plans: parsed.plans?.length ? parsed.plans : DEFAULT_PLANS,
        projects: Array.isArray(parsed.projects) ? parsed.projects : [],
        creditCosts: { ...DEFAULT_CREDIT_COSTS, ...(parsed.creditCosts ?? {}) },
      };
    }
  } catch (err) {
    console.error('Unable to load store file, initializing clean store:', err);
    store = createInitialStore();
  }
}

export function saveStore(): void {
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

loadStore();

export function getStore(): StoreData {
  return store;
}

// Password hashing via scrypt
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(keyHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

// Signed stateless session tokens (in-memory fallback secret if SESSION_SECRET is unset)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export function signSessionToken(userId: string, role: 'user' | 'admin'): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, role, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { uid: string; role: 'user' | 'admin' } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid: string;
      role: 'user' | 'admin';
      exp: number;
    };
    if (!parsed.uid || Date.now() > parsed.exp) return null;
    return { uid: parsed.uid, role: parsed.role };
  } catch {
    return null;
  }
}

export function sanitizeProfile(profile: Profile) {
  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.fullName,
    avatarUrl: profile.avatarUrl,
    role: profile.role,
    isBlocked: profile.isBlocked,
    emailVerified: profile.emailVerified,
    createdAt: profile.createdAt,
  };
}

export function getOrCreateBalance(userId: string): CreditBalance {
  let bal = store.creditBalances.find((b) => b.userId === userId);
  if (!bal) {
    bal = {
      userId,
      balance: 0,
      giftedCredits: 0,
      expiresAt: null,
      updatedAt: new Date().toISOString(),
    };
    store.creditBalances.push(bal);
    saveStore();
  }
  return bal;
}

export function deductCreditsAtomic(params: {
  userId: string;
  amount: number;
  description: string;
  idempotencyKey: string;
  relatedJobId?: string | null;
}): { ok: true; balance: number; tx: CreditTransaction } | { ok: false; error: string } {
  const existing = store.creditTransactions.find((t) => t.idempotencyKey === params.idempotencyKey);
  if (existing) {
    const current = getOrCreateBalance(params.userId);
    return { ok: true, balance: current.balance, tx: existing };
  }
  if (params.amount <= 0) {
    const current = getOrCreateBalance(params.userId);
    return {
      ok: true,
      balance: current.balance,
      tx: {
        id: crypto.randomUUID(),
        userId: params.userId,
        idempotencyKey: params.idempotencyKey,
        amount: 0,
        txType: 'usage',
        description: params.description,
        relatedJobId: params.relatedJobId ?? null,
        balanceAfter: current.balance,
        createdAt: new Date().toISOString(),
      },
    };
  }
  const bal = getOrCreateBalance(params.userId);
  if (bal.balance < params.amount) {
    return { ok: false, error: `Crédits insuffisants (${bal.balance} disponibles, ${params.amount} requis).` };
  }
  bal.balance -= params.amount;
  bal.updatedAt = new Date().toISOString();
  const tx: CreditTransaction = {
    id: crypto.randomUUID(),
    userId: params.userId,
    idempotencyKey: params.idempotencyKey,
    amount: -params.amount,
    txType: 'usage',
    description: params.description,
    relatedJobId: params.relatedJobId ?? null,
    balanceAfter: bal.balance,
    createdAt: new Date().toISOString(),
  };
  store.creditTransactions.unshift(tx);
  saveStore();
  return { ok: true, balance: bal.balance, tx };
}

export function creditAccountAtomic(params: {
  userId: string;
  amount: number;
  txType: CreditTransaction['txType'];
  description: string;
  idempotencyKey: string;
  relatedJobId?: string | null;
}): CreditTransaction {
  const existing = store.creditTransactions.find((t) => t.idempotencyKey === params.idempotencyKey);
  if (existing) return existing;
  const bal = getOrCreateBalance(params.userId);
  bal.balance = Math.max(0, bal.balance + params.amount);
  if (params.txType === 'grant' && params.amount > 0) {
    bal.giftedCredits += params.amount;
  }
  bal.updatedAt = new Date().toISOString();
  const tx: CreditTransaction = {
    id: crypto.randomUUID(),
    userId: params.userId,
    idempotencyKey: params.idempotencyKey,
    amount: params.amount,
    txType: params.txType,
    description: params.description,
    relatedJobId: params.relatedJobId ?? null,
    balanceAfter: bal.balance,
    createdAt: new Date().toISOString(),
  };
  store.creditTransactions.unshift(tx);
  saveStore();
  return tx;
}

export function pushNotification(
  userId: string,
  title: string,
  message: string,
  category: Notification['category'] = 'info',
): Notification {
  const n: Notification = {
    id: crypto.randomUUID(),
    userId,
    title,
    message,
    category,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(n);
  if (store.notifications.length > 500) {
    store.notifications = store.notifications.slice(0, 500);
  }
  saveStore();
  return n;
}
