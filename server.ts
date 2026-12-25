import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  UPLOADS_DIR,
  creditAccountAtomic,
  deductCreditsAtomic,
  getOrCreateBalance,
  getStore,
  hashPassword,
  pushNotification,
  sanitizeProfile,
  saveStore,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  type Generation,
  type Profile,
  type Project,
  type VideoJob,
  type VideoRecord,
} from './server/store.ts';
import {
  analyzeVideoPlan,
  callFfmpegAnalyze,
  generateSpeechWav,
  generateSubtitlesFromText,
  generateVideoScript,
  generateViralRemix,
  getServiceStatus,
  transcribeAudioBase64,
  validateSafePublicUrl,
} from './server/ai.ts';

interface AuthRequest extends Request {
  user?: Profile;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '25mb' }));

process.on('unhandledRejection', (reason) => {
  console.error('[NEXORA Unhandled Rejection]', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[NEXORA Uncaught Exception]', err);
});

// Basic in-memory rate limiter for auth & AI endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(max: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    bucket.count += 1;
    if (bucket.count > max) {
      res.status(429).json({ error: 'Trop de requêtes. Veuillez patienter un instant.' });
      return;
    }
    next();
  };
}

// Security headers (iframe-friendly for AI Studio preview)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentification requise.' });
    return;
  }
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Session expirée ou invalide. Veuillez vous reconnecter.' });
    return;
  }
  const profile = getStore().profiles.find((p) => p.id === verified.uid);
  if (!profile) {
    res.status(401).json({ error: 'Compte introuvable.' });
    return;
  }
  if (profile.isBlocked) {
    res.status(403).json({ error: 'Ce compte a été suspendu par un administrateur.' });
    return;
  }
  req.user = profile;
  next();
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Accès réservé aux administrateurs.' });
    return;
  }
  next();
}

function handleAiError(res: Response, err: unknown, fallbackMsg: string) {
  const msg = err instanceof Error ? err.message : fallbackMsg;
  if (msg.startsWith('SERVICE_NOT_CONFIGURED:')) {
    const keyName = msg.split(':')[1]?.trim() || 'API_KEY';
    res.status(503).json({
      error: `Service non configuré (${keyName} manquant côté serveur).`,
      code: 'SERVICE_NOT_CONFIGURED',
      missingEnv: keyName,
    });
    return;
  }
  console.error('[NEXORA API Error]', err);
  res.status(502).json({ error: msg || fallbackMsg });
}

// ============================================================
// PUBLIC ROUTES
// ============================================================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, services: getServiceStatus() });
});

app.get('/api/public/config', (_req, res) => {
  const store = getStore();
  res.json({
    plans: store.plans.filter((p) => p.isActive),
    creditCosts: store.creditCosts,
    services: getServiceStatus(),
    adminClaimAvailable: !store.adminClaimed && !process.env.ADMIN_BOOTSTRAP_PASSCODE,
    adminPasscodeConfigured: Boolean(process.env.ADMIN_BOOTSTRAP_PASSCODE),
  });
});

app.get('/api/public/supabase-sql', (_req, res) => {
  try {
    const sqlPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
    if (!fs.existsSync(sqlPath)) {
      res.status(404).json({ error: 'Fichier SQL introuvable.' });
      return;
    }
    const content = fs.readFileSync(sqlPath, 'utf-8');
    res.json({ filename: 'nexora_supabase_schema.sql', sql: content });
  } catch {
    res.status(500).json({ error: 'Impossible de charger le schéma SQL.' });
  }
});

app.get('/api/public/deploy-guide', (_req, res) => {
  try {
    const guidePath = path.resolve(process.cwd(), 'README_DEPLOIEMENT.md');
    if (!fs.existsSync(guidePath)) {
      res.status(404).json({ error: 'Guide introuvable.' });
      return;
    }
    res.json({ filename: 'NEXORA_AI_GUIDE_DEPLOIEMENT.md', markdown: fs.readFileSync(guidePath, 'utf-8') });
  } catch {
    res.status(500).json({ error: 'Impossible de charger le guide.' });
  }
});

// ============================================================
// AUTHENTICATION ROUTES
// ============================================================
app.post('/api/auth/register', rateLimit(15, 60_000), (req, res) => {
  const { email, password, fullName } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Adresse e-mail et mot de passe requis.' });
    return;
  }
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Adresse e-mail invalide.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' });
    return;
  }
  const store = getStore();
  if (store.profiles.some((p) => p.email === cleanEmail)) {
    res.status(409).json({ error: 'Un compte existe déjà avec cette adresse e-mail.' });
    return;
  }

  const now = new Date().toISOString();
  const verificationToken = crypto.randomBytes(16).toString('hex');
  const profile: Profile = {
    id: crypto.randomUUID(),
    email: cleanEmail,
    passwordHash: hashPassword(password),
    fullName: typeof fullName === 'string' && fullName.trim() ? fullName.trim().slice(0, 80) : cleanEmail.split('@')[0],
    avatarUrl: null,
    role: 'user',
    isBlocked: false,
    emailVerified: false,
    verificationToken,
    resetToken: null,
    resetTokenExpiresAt: null,
    createdAt: now,
    updatedAt: now,
  };
  store.profiles.push(profile);
  store.subscriptions.push({
    id: crypto.randomUUID(),
    userId: profile.id,
    planId: 'starter',
    billingCycle: 'monthly',
    status: 'active',
    paymentProvider: null,
    currentPeriodStart: now,
    currentPeriodEnd: new Date(Date.now() + 30 * 86_400_000).toISOString(),
    cancelAtPeriodEnd: false,
  });
  store.userSettings.push({
    userId: profile.id,
    uiLanguage: 'fr',
    defaultAspectRatio: '9:16',
    defaultSubtitleStyle: 'tiktok-cyan',
    emailNotifications: true,
    autoSaveExports: true,
    updatedAt: now,
  });
  creditAccountAtomic({
    userId: profile.id,
    amount: 30,
    txType: 'grant',
    description: 'Crédits de bienvenue offerts à l’inscription',
    idempotencyKey: `welcome:${profile.id}`,
  });
  pushNotification(
    profile.id,
    'Bienvenue sur NEXORA AI',
    'Votre espace personnel est prêt avec 30 crédits de bienvenue pour tester les outils IA.',
    'success',
  );
  saveStore();

  const token = signSessionToken(profile.id, profile.role);
  res.status(201).json({
    token,
    user: sanitizeProfile(profile),
    verificationCode: verificationToken,
  });
});

app.post('/api/auth/login', rateLimit(20, 60_000), (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Identifiants requis.' });
    return;
  }
  const cleanEmail = email.trim().toLowerCase();
  const profile = getStore().profiles.find((p) => p.email === cleanEmail);
  if (!profile || !verifyPassword(password, profile.passwordHash)) {
    res.status(401).json({ error: 'Adresse e-mail ou mot de passe incorrect.' });
    return;
  }
  if (profile.isBlocked) {
    res.status(403).json({ error: 'Ce compte a été suspendu. Contactez l’assistance.' });
    return;
  }
  const token = signSessionToken(profile.id, profile.role);
  res.json({ token, user: sanitizeProfile(profile) });
});

app.post('/api/auth/forgot-password', rateLimit(10, 60_000), (req, res) => {
  const { email } = req.body ?? {};
  if (typeof email !== 'string') {
    res.status(400).json({ error: 'Adresse e-mail requise.' });
    return;
  }
  const cleanEmail = email.trim().toLowerCase();
  const store = getStore();
  const profile = store.profiles.find((p) => p.email === cleanEmail);
  if (!profile) {
    res.json({
      message: 'Si un compte correspond à cette adresse, un code de réinitialisation a été généré.',
      smtpConfigured: false,
    });
    return;
  }
  const resetToken = crypto.randomBytes(6).toString('hex').toUpperCase();
  profile.resetToken = resetToken;
  profile.resetTokenExpiresAt = new Date(Date.now() + 30 * 60_000).toISOString();
  profile.updatedAt = new Date().toISOString();
  saveStore();
  res.json({
    message: 'Service d’envoi e-mail non configuré en local. Utilisez ce code de vérification temporaire (valable 30 min) pour réinitialiser le mot de passe :',
    smtpConfigured: false,
    resetTokenPreview: resetToken,
  });
});

app.post('/api/auth/reset-password', rateLimit(10, 60_000), (req, res) => {
  const { email, token, newPassword } = req.body ?? {};
  if (typeof email !== 'string' || typeof token !== 'string' || typeof newPassword !== 'string') {
    res.status(400).json({ error: 'Tous les champs sont requis.' });
    return;
  }
  if (newPassword.length < 8) {
    res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
    return;
  }
  const cleanEmail = email.trim().toLowerCase();
  const store = getStore();
  const profile = store.profiles.find((p) => p.email === cleanEmail);
  if (!profile || !profile.resetToken || profile.resetToken !== token.trim().toUpperCase()) {
    res.status(400).json({ error: 'Code de réinitialisation invalide.' });
    return;
  }
  if (!profile.resetTokenExpiresAt || Date.now() > new Date(profile.resetTokenExpiresAt).getTime()) {
    res.status(400).json({ error: 'Code de réinitialisation expiré.' });
    return;
  }
  profile.passwordHash = hashPassword(newPassword);
  profile.resetToken = null;
  profile.resetTokenExpiresAt = null;
  profile.updatedAt = new Date().toISOString();
  saveStore();
  res.json({ message: 'Mot de passe mis à jour avec succès. Vous pouvez vous connecter.' });
});

app.post('/api/auth/verify-email', requireAuth, (req: AuthRequest, res) => {
  const { code } = req.body ?? {};
  const user = req.user!;
  if (user.emailVerified) {
    res.json({ user: sanitizeProfile(user), message: 'Adresse e-mail déjà vérifiée.' });
    return;
  }
  if (typeof code === 'string' && user.verificationToken && code.trim() === user.verificationToken) {
    user.emailVerified = true;
    user.verificationToken = null;
    user.updatedAt = new Date().toISOString();
    saveStore();
    pushNotification(user.id, 'E-mail vérifié', 'Votre adresse e-mail a été confirmée.', 'success');
    res.json({ user: sanitizeProfile(user), message: 'Adresse e-mail vérifiée avec succès.' });
    return;
  }
  res.status(400).json({ error: 'Code de vérification invalide.' });
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const store = getStore();
  const balance = getOrCreateBalance(user.id);
  const subscription = store.subscriptions.find((s) => s.userId === user.id) || null;
  const settings = store.userSettings.find((s) => s.userId === user.id) || null;
  res.json({
    user: sanitizeProfile(user),
    pendingVerificationCode: user.emailVerified ? null : user.verificationToken,
    balance,
    subscription,
    settings,
    plans: store.plans,
    creditCosts: store.creditCosts,
    services: getServiceStatus(),
  });
});

app.patch('/api/account/profile', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const { fullName, avatarUrl } = req.body ?? {};
  if (typeof fullName === 'string' && fullName.trim()) {
    user.fullName = fullName.trim().slice(0, 80);
  }
  if (avatarUrl === null || (typeof avatarUrl === 'string' && (avatarUrl.startsWith('/') || avatarUrl.startsWith('https://')))) {
    user.avatarUrl = avatarUrl;
  }
  user.updatedAt = new Date().toISOString();
  saveStore();
  res.json({ user: sanitizeProfile(user) });
});

app.patch('/api/account/settings', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const store = getStore();
  let settings = store.userSettings.find((s) => s.userId === user.id);
  if (!settings) {
    settings = {
      userId: user.id,
      uiLanguage: 'fr',
      defaultAspectRatio: '9:16',
      defaultSubtitleStyle: 'tiktok-cyan',
      emailNotifications: true,
      autoSaveExports: true,
      updatedAt: new Date().toISOString(),
    };
    store.userSettings.push(settings);
  }
  const { uiLanguage, defaultAspectRatio, defaultSubtitleStyle, emailNotifications, autoSaveExports } = req.body ?? {};
  if (typeof uiLanguage === 'string') settings.uiLanguage = uiLanguage;
  if (defaultAspectRatio === '9:16' || defaultAspectRatio === '16:9' || defaultAspectRatio === '1:1') {
    settings.defaultAspectRatio = defaultAspectRatio;
  }
  if (typeof defaultSubtitleStyle === 'string') settings.defaultSubtitleStyle = defaultSubtitleStyle;
  if (typeof emailNotifications === 'boolean') settings.emailNotifications = emailNotifications;
  if (typeof autoSaveExports === 'boolean') settings.autoSaveExports = autoSaveExports;
  settings.updatedAt = new Date().toISOString();
  saveStore();
  res.json({ settings });
});

app.delete('/api/account', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const store = getStore();
  // Remove uploaded files owned by user
  store.videos
    .filter((v) => v.userId === user.id && v.storageFilename)
    .forEach((v) => {
      const target = path.resolve(UPLOADS_DIR, path.basename(v.storageFilename!));
      if (target.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(target)) {
        try { fs.unlinkSync(target); } catch { /* ignore */ }
      }
    });
  store.videos = store.videos.filter((v) => v.userId !== user.id);
  store.projects = store.projects.filter((p) => p.userId !== user.id);
  store.videoJobs = store.videoJobs.filter((j) => j.userId !== user.id);
  store.generations = store.generations.filter((g) => g.userId !== user.id);
  store.subscriptions = store.subscriptions.filter((s) => s.userId !== user.id);
  store.creditBalances = store.creditBalances.filter((b) => b.userId !== user.id);
  store.creditTransactions = store.creditTransactions.filter((t) => t.userId !== user.id);
  store.payments = store.payments.filter((p) => p.userId !== user.id);
  store.voiceProfiles = store.voiceProfiles.filter((v) => v.userId !== user.id);
  store.userSettings = store.userSettings.filter((s) => s.userId !== user.id);
  store.notifications = store.notifications.filter((n) => n.userId !== user.id);
  store.supportTickets = store.supportTickets.filter((t) => t.userId !== user.id);
  store.profiles = store.profiles.filter((p) => p.id !== user.id);
  saveStore();
  res.json({ ok: true });
});

// One-time Admin claim (first-run setup when ADMIN_BOOTSTRAP_PASSCODE is unset or matches)
app.post('/api/admin/claim', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const store = getStore();
  const envPasscode = process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim();
  const { passcode } = req.body ?? {};

  if (user.role === 'admin') {
    res.json({ user: sanitizeProfile(user) });
    return;
  }

  if (envPasscode) {
    if (typeof passcode !== 'string' || passcode.length === 0) {
      res.status(400).json({ error: 'Mot de passe administrateur requis.' });
      return;
    }
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPasscode);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(403).json({ error: 'Mot de passe administrateur incorrect.' });
      return;
    }
    user.role = 'admin';
    store.adminClaimed = true;
    saveStore();
    res.json({ user: sanitizeProfile(user), token: signSessionToken(user.id, 'admin') });
    return;
  }

  if (store.adminClaimed) {
    res.status(403).json({ error: 'Le rôle administrateur a déjà été attribué.' });
    return;
  }
  if (typeof passcode !== 'string' || passcode.length < 8) {
    res.status(400).json({ error: 'Choisissez un mot de passe administrateur d’au moins 8 caractères.' });
    return;
  }
  store.adminPasscodeHash = hashPassword(passcode);
  store.adminClaimed = true;
  user.role = 'admin';
  user.updatedAt = new Date().toISOString();
  saveStore();
  res.json({ user: sanitizeProfile(user), token: signSessionToken(user.id, 'admin') });
});

// ============================================================
// DASHBOARD & DATA ROUTES
// ============================================================
app.get('/api/dashboard/overview', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const store = getStore();
  const videos = store.videos.filter((v) => v.userId === user.id);
  const jobs = store.videoJobs.filter((j) => j.userId === user.id);
  const generations = store.generations.filter((g) => g.userId === user.id);
  const notifications = store.notifications.filter((n) => n.userId === user.id).slice(0, 15);
  const balance = getOrCreateBalance(user.id);
  res.json({
    stats: {
      totalVideos: videos.length,
      availableCredits: balance.balance,
      processingJobs: jobs.filter((j) => j.status === 'processing' || j.status === 'queued').length,
      completedVideos: videos.filter((v) => v.status === 'completed').length + generations.length,
    },
    recentVideos: videos.slice(0, 5),
    recentJobs: jobs.slice(0, 8),
    recentGenerations: generations.slice(0, 8),
    notifications,
    services: getServiceStatus(),
  });
});

app.get('/api/projects', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  res.json({ projects: getStore().projects.filter((p) => p.userId === user.id) });
});

app.post('/api/projects', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const { title, description, aspectRatio, targetLanguage } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim()) {
    res.status(400).json({ error: 'Nom du projet requis.' });
    return;
  }
  const now = new Date().toISOString();
  const project: Project = {
    id: crypto.randomUUID(),
    userId: user.id,
    title: title.trim().slice(0, 80),
    description: typeof description === 'string' ? description.trim().slice(0, 300) : '',
    aspectRatio: aspectRatio === '16:9' || aspectRatio === '1:1' ? aspectRatio : '9:16',
    targetLanguage: typeof targetLanguage === 'string' ? targetLanguage.slice(0, 20) : 'fr',
    createdAt: now,
    updatedAt: now,
  };
  getStore().projects.unshift(project);
  saveStore();
  res.status(201).json({ project });
});

app.delete('/api/projects/:id', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const store = getStore();
  const exists = store.projects.some((p) => p.id === req.params.id && p.userId === user.id);
  if (!exists) {
    res.status(404).json({ error: 'Projet introuvable.' });
    return;
  }
  store.projects = store.projects.filter((p) => p.id !== req.params.id);
  store.videos.forEach((v) => {
    if (v.userId === user.id && v.projectId === req.params.id) v.projectId = null;
  });
  saveStore();
  res.json({ ok: true });
});

// Binary video upload (strict MIME allowlist, size limit 80 MB, confined to uploads/)
const ALLOWED_VIDEO_MIMES: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
  'video/webm': '.webm',
};

app.post(
  '/api/videos/upload',
  requireAuth,
  express.raw({ type: ['video/mp4', 'video/quicktime', 'video/webm', 'application/octet-stream'], limit: '80mb' }),
  (req: AuthRequest, res) => {
    const user = req.user!;
    const rawHeaderMime = String(req.headers['content-type'] || 'video/mp4').split(';')[0].trim().toLowerCase();
    const declaredMime = String(req.headers['x-video-mime'] || rawHeaderMime).split(';')[0].trim().toLowerCase();
    const ext = ALLOWED_VIDEO_MIMES[declaredMime];
    if (!ext) {
      res.status(400).json({ error: 'Format non pris en charge. Formats acceptés : MP4, MOV, WebM.' });
      return;
    }
    const buf = req.body as Buffer;
    if (!Buffer.isBuffer(buf) || buf.length === 0) {
      res.status(400).json({ error: 'Fichier vidéo vide.' });
      return;
    }
    if (buf.length > 80 * 1024 * 1024) {
      res.status(413).json({ error: 'Fichier trop volumineux (limite serveur : 80 Mo).' });
      return;
    }

    const safeFileName = `${crypto.randomUUID()}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, safeFileName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Chemin de fichier invalide.' });
      return;
    }
    fs.writeFileSync(targetPath, buf);

    let rawTitle = `Vidéo ${new Date().toLocaleDateString('fr-FR')}`;
    if (typeof req.headers['x-video-title'] === 'string') {
      try {
        rawTitle = decodeURIComponent(req.headers['x-video-title']).trim() || rawTitle;
      } catch {
        rawTitle = req.headers['x-video-title'].trim() || rawTitle;
      }
    }
    const aspectHeader = String(req.headers['x-video-aspect'] || '9:16');
    const durationHeader = Number(req.headers['x-video-duration'] || 0);
    const projectHeader = typeof req.headers['x-video-project-id'] === 'string' && req.headers['x-video-project-id'].trim()
      ? req.headers['x-video-project-id'].trim()
      : null;
    const validProjectId = projectHeader && getStore().projects.some((p) => p.id === projectHeader && p.userId === user.id)
      ? projectHeader
      : null;

    const now = new Date().toISOString();
    const record: VideoRecord = {
      id: crypto.randomUUID(),
      userId: user.id,
      projectId: validProjectId,
      title: (rawTitle || 'Vidéo importée').slice(0, 120),
      sourceUrl: null,
      storageFilename: safeFileName,
      mimeType: declaredMime,
      sizeBytes: buf.length,
      durationSeconds: Number.isFinite(durationHeader) && durationHeader > 0 ? Math.round(durationHeader) : 0,
      resolution: 'Source',
      aspectRatio: aspectHeader === '16:9' || aspectHeader === '1:1' ? aspectHeader : '9:16',
      status: 'uploaded',
      metadata: { uploadedAt: now },
      createdAt: now,
      updatedAt: now,
    };
    getStore().videos.unshift(record);
    saveStore();
    res.status(201).json({ video: record });
  },
);

// Authenticated video streaming (supports HTTP Range for mobile/desktop scrubbing)
app.get('/api/videos/:id/media', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const video = getStore().videos.find((v) => v.id === req.params.id && v.userId === user.id);
  if (!video || !video.storageFilename) {
    res.status(404).json({ error: 'Fichier vidéo introuvable sur le serveur.' });
    return;
  }
  const filePath = path.resolve(UPLOADS_DIR, path.basename(video.storageFilename));
  if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Fichier introuvable.' });
    return;
  }
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;
  if (req.query.download === '1') {
    const safeDownloadName = video.title.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) + path.extname(video.storageFilename);
    res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);
  }
  res.setHeader('Content-Type', video.mimeType || 'video/mp4');
  res.setHeader('Accept-Ranges', 'bytes');

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= fileSize || end >= fileSize || start > end) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
      return;
    }
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', String(end - start + 1));
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }
  res.setHeader('Content-Length', String(fileSize));
  fs.createReadStream(filePath).pipe(res);
});

app.get('/api/videos', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const status = typeof req.query.status === 'string' ? req.query.status : 'all';
  const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : 'all';
  let list = getStore().videos.filter((v) => v.userId === user.id);
  if (status !== 'all') list = list.filter((v) => v.status === status);
  if (projectId !== 'all') list = list.filter((v) => (projectId === 'none' ? !v.projectId : v.projectId === projectId));
  if (q) list = list.filter((v) => v.title.toLowerCase().includes(q));
  res.json({ videos: list });
});

app.post('/api/videos', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const { title, sourceUrl, mimeType, sizeBytes, durationSeconds, resolution, aspectRatio, metadata, status } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim()) {
    res.status(400).json({ error: 'Titre de vidéo requis.' });
    return;
  }
  let cleanUrl: string | null = null;
  if (typeof sourceUrl === 'string' && sourceUrl.trim()) {
    try {
      cleanUrl = validateSafePublicUrl(sourceUrl.trim()).toString();
    } catch (e) {
      res.status(400).json({ error: e instanceof Error ? e.message : 'URL invalide.' });
      return;
    }
  }
  const now = new Date().toISOString();
  const record: VideoRecord = {
    id: crypto.randomUUID(),
    userId: user.id,
    projectId: null,
    title: title.trim().slice(0, 120),
    sourceUrl: cleanUrl,
    storageFilename: null,
    mimeType: typeof mimeType === 'string' ? mimeType.slice(0, 60) : 'video/mp4',
    sizeBytes: typeof sizeBytes === 'number' && sizeBytes >= 0 ? sizeBytes : 0,
    durationSeconds: typeof durationSeconds === 'number' && durationSeconds >= 0 ? durationSeconds : 0,
    resolution: typeof resolution === 'string' ? resolution : '1080p',
    aspectRatio: aspectRatio === '16:9' || aspectRatio === '1:1' ? aspectRatio : '9:16',
    status: status === 'completed' || status === 'processing' || status === 'failed' || status === 'queued' ? status : 'uploaded',
    metadata: metadata && typeof metadata === 'object' ? metadata : {},
    createdAt: now,
    updatedAt: now,
  };
  getStore().videos.unshift(record);
  saveStore();
  res.status(201).json({ video: record });
});

app.patch('/api/videos/:id', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const video = getStore().videos.find((v) => v.id === req.params.id && v.userId === user.id);
  if (!video) {
    res.status(404).json({ error: 'Vidéo introuvable.' });
    return;
  }
  const { title } = req.body ?? {};
  if (typeof title === 'string' && title.trim()) {
    video.title = title.trim().slice(0, 120);
  }
  video.updatedAt = new Date().toISOString();
  saveStore();
  res.json({ video });
});

app.delete('/api/videos/:id', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const store = getStore();
  const video = store.videos.find((v) => v.id === req.params.id && v.userId === user.id);
  if (!video) {
    res.status(404).json({ error: 'Vidéo introuvable.' });
    return;
  }
  if (video.storageFilename) {
    const safePath = path.resolve(UPLOADS_DIR, path.basename(video.storageFilename));
    if (safePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(safePath)) {
      try { fs.unlinkSync(safePath); } catch { /* ignore */ }
    }
  }
  store.videos = store.videos.filter((v) => v.id !== video.id);
  saveStore();
  res.json({ ok: true });
});

app.get('/api/history', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const store = getStore();
  res.json({
    jobs: store.videoJobs.filter((j) => j.userId === user.id),
    generations: store.generations.filter((g) => g.userId === user.id),
  });
});

app.get('/api/credits', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const store = getStore();
  res.json({
    balance: getOrCreateBalance(user.id),
    costs: store.creditCosts,
    transactions: store.creditTransactions.filter((t) => t.userId === user.id),
  });
});

app.get('/api/subscriptions', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const store = getStore();
  res.json({
    subscription: store.subscriptions.find((s) => s.userId === user.id) || null,
    plans: store.plans,
    payments: store.payments.filter((p) => p.userId === user.id),
    services: getServiceStatus(),
  });
});

app.post('/api/subscriptions/checkout', requireAuth, (req: AuthRequest, res) => {
  const { planId, billingCycle, provider } = req.body ?? {};
  const services = getServiceStatus();
  const providerKeyMap: Record<string, { ok: boolean; env: string; label: string }> = {
    stripe: { ok: services.stripeConfigured, env: 'STRIPE_SECRET_KEY', label: 'Stripe' },
    orange_money: { ok: services.orangeMoneyConfigured || services.paymentGenericConfigured, env: 'ORANGE_MONEY_API_KEY', label: 'Orange Money' },
    mobile_money: { ok: services.mobileMoneyConfigured || services.paymentGenericConfigured, env: 'MOBILE_MONEY_API_KEY', label: 'Mobile Money' },
  };
  const info = providerKeyMap[String(provider || 'stripe')];
  if (!info || !info.ok) {
    res.status(503).json({
      error: `Paiement ${info?.label || ''} : Service non configuré. Ajoutez ${info?.env || 'STRIPE_SECRET_KEY'} (ou PAYMENT_API_KEY) dans Settings > Secrets avant d’activer la facturation réelle.`,
      code: 'SERVICE_NOT_CONFIGURED',
    });
    return;
  }
  const plan = getStore().plans.find((p) => p.id === planId);
  if (!plan) {
    res.status(400).json({ error: 'Offre invalide.' });
    return;
  }
  res.status(501).json({
    error: `L’intégration webhook ${info.label} pour l’offre ${plan.name} (${billingCycle}) nécessite la validation finale de l’URL de retour et de la signature webhook en production.`,
    code: 'WEBHOOK_SETUP_REQUIRED',
  });
});

// ============================================================
// AI STUDIO ROUTES (server-side Gemini + honest external checks)
// ============================================================
function createTrackedJob(userId: string, jobType: VideoJob['jobType'], title: string, creditsCost: number): VideoJob {
  const now = new Date().toISOString();
  const job: VideoJob = {
    id: crypto.randomUUID(),
    userId,
    videoId: null,
    jobType,
    status: 'processing',
    progress: 15,
    creditsCost,
    creditsRefunded: false,
    title,
    errorMessage: null,
    outputPayload: null,
    createdAt: now,
    updatedAt: now,
  };
  getStore().videoJobs.unshift(job);
  saveStore();
  return job;
}

function finalizeJobFailure(userId: string, job: VideoJob, errorMessage: string) {
  job.status = errorMessage.startsWith('SERVICE_NOT_CONFIGURED') ? 'unconfigured' : 'failed';
  job.progress = 0;
  job.errorMessage = errorMessage;
  job.updatedAt = new Date().toISOString();
  if (job.creditsCost > 0 && !job.creditsRefunded) {
    creditAccountAtomic({
      userId,
      amount: job.creditsCost,
      txType: 'refund',
      description: `Remboursement automatique (${job.title})`,
      idempotencyKey: `refund:${job.id}`,
      relatedJobId: job.id,
    });
    job.creditsRefunded = true;
  }
  saveStore();
}

app.post('/api/ai/script', requireAuth, rateLimit(20, 60_000), async (req: AuthRequest, res) => {
  const user = req.user!;
  const { topic, platform, durationSec, language, style, idempotencyKey } = req.body ?? {};
  if (typeof topic !== 'string' || !topic.trim()) {
    res.status(400).json({ error: 'Veuillez renseigner un sujet de vidéo.' });
    return;
  }
  const cost = getStore().creditCosts.scriptGenerate;
  const key = typeof idempotencyKey === 'string' && idempotencyKey ? idempotencyKey : `script:${crypto.randomUUID()}`;
  const job = createTrackedJob(user.id, 'create', `Script : ${topic.trim().slice(0, 40)}`, cost);
  const debit = deductCreditsAtomic({
    userId: user.id,
    amount: cost,
    description: `Génération de script IA (${topic.trim().slice(0, 40)})`,
    idempotencyKey: key,
    relatedJobId: job.id,
  });
  if (!debit.ok) {
    job.status = 'failed';
    job.errorMessage = debit.error;
    saveStore();
    res.status(402).json({ error: debit.error });
    return;
  }

  try {
    const script = await generateVideoScript({
      topic: topic.trim().slice(0, 500),
      platform: typeof platform === 'string' ? platform : 'TikTok',
      durationSec: Number(durationSec) || 45,
      language: typeof language === 'string' ? language : 'Français',
      style: typeof style === 'string' ? style : 'Dynamique et pédagogique',
    });
    job.status = 'completed';
    job.progress = 100;
    job.updatedAt = new Date().toISOString();
    const gen: Generation = {
      id: crypto.randomUUID(),
      userId: user.id,
      jobId: job.id,
      kind: 'script',
      title: script.title,
      language: typeof language === 'string' ? language : 'Français',
      provider: 'gemini-helium',
      content: script as unknown as Record<string, unknown>,
      creditsUsed: cost,
      createdAt: new Date().toISOString(),
    };
    getStore().generations.unshift(gen);
    saveStore();
    res.json({ script, generation: gen, balance: debit.balance });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erreur lors de la génération du script.';
    finalizeJobFailure(user.id, job, msg);
    handleAiError(res, err, msg);
  }
});

app.post('/api/ai/analyze-video', requireAuth, rateLimit(15, 60_000), async (req: AuthRequest, res) => {
  const user = req.user!;
  const { clipNames, aspectRatio, targetDurationSec, editingStyle, language, notes, createVideoRecord } = req.body ?? {};
  const clips = Array.isArray(clipNames) ? clipNames.map(String).filter(Boolean).slice(0, 12) : [];
  if (clips.length === 0) {
    res.status(400).json({ error: 'Ajoutez au moins un clip ou un lien vidéo.' });
    return;
  }
  const cost = createVideoRecord ? getStore().creditCosts.videoCreate : getStore().creditCosts.autoMontage;
  const job = createTrackedJob(
    user.id,
    createVideoRecord ? 'create' : 'autocut',
    `Montage IA : ${clips[0].slice(0, 32)}`,
    cost,
  );
  const debit = deductCreditsAtomic({
    userId: user.id,
    amount: cost,
    description: `Analyse & plan de montage IA (${clips.length} clip${clips.length > 1 ? 's' : ''})`,
    idempotencyKey: `analyze:${job.id}`,
    relatedJobId: job.id,
  });
  if (!debit.ok) {
    job.status = 'failed';
    job.errorMessage = debit.error;
    saveStore();
    res.status(402).json({ error: debit.error });
    return;
  }

  try {
    const plan = await analyzeVideoPlan({
      clipNames: clips,
      aspectRatio: aspectRatio === '16:9' || aspectRatio === '1:1' ? aspectRatio : '9:16',
      targetDurationSec: Number(targetDurationSec) || 45,
      editingStyle: typeof editingStyle === 'string' ? editingStyle : 'Rythme social moderne',
      language: typeof language === 'string' ? language : 'Français',
      notes: typeof notes === 'string' ? notes.slice(0, 400) : '',
    });
    job.status = 'completed';
    job.progress = 100;
    job.outputPayload = plan as unknown as Record<string, unknown>;
    job.updatedAt = new Date().toISOString();

    let savedVideo: VideoRecord | null = null;
    if (createVideoRecord) {
      const now = new Date().toISOString();
      savedVideo = {
        id: crypto.randomUUID(),
        userId: user.id,
        projectId: null,
        title: `Montage IA — ${clips[0].replace(/\.[^/.]+$/, '').slice(0, 50)}`,
        sourceUrl: null,
        storageFilename: null,
        mimeType: 'video/mp4',
        sizeBytes: 0,
        durationSeconds: Number(targetDurationSec) || 45,
        resolution: '1080p',
        aspectRatio: aspectRatio === '16:9' || aspectRatio === '1:1' ? aspectRatio : '9:16',
        status: 'completed',
        metadata: { plan, sourceClips: clips },
        createdAt: now,
        updatedAt: now,
      };
      getStore().videos.unshift(savedVideo);
      job.videoId = savedVideo.id;
    }

    const gen: Generation = {
      id: crypto.randomUUID(),
      userId: user.id,
      jobId: job.id,
      kind: createVideoRecord ? 'montage' : 'analysis',
      title: `Plan de montage (${clips.length} clips)`,
      language: typeof language === 'string' ? language : 'Français',
      provider: 'gemini-helium',
      content: plan as unknown as Record<string, unknown>,
      creditsUsed: cost,
      createdAt: new Date().toISOString(),
    };
    getStore().generations.unshift(gen);
    saveStore();
    pushNotification(user.id, 'Analyse IA terminée', `Votre plan de montage pour ${clips.length} clip(s) est prêt.`, 'success');
    res.json({ plan, video: savedVideo, generation: gen, balance: debit.balance });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erreur lors de l’analyse vidéo IA.';
    finalizeJobFailure(user.id, job, msg);
    handleAiError(res, err, msg);
  }
});

app.post('/api/ai/subtitles', requireAuth, rateLimit(20, 60_000), async (req: AuthRequest, res) => {
  const user = req.user!;
  const { transcript, audioBase64, audioMimeType, language, durationSec } = req.body ?? {};
  const hasAudio = typeof audioBase64 === 'string' && audioBase64.length > 20;
  if (!hasAudio && (typeof transcript !== 'string' || !transcript.trim())) {
    res.status(400).json({ error: 'Importez un fichier audio ou collez le texte à sous-titrer.' });
    return;
  }
  const cost = getStore().creditCosts.subtitleGenerate;
  const job = createTrackedJob(user.id, 'subtitles', 'Génération de sous-titres IA', cost);
  const debit = deductCreditsAtomic({
    userId: user.id,
    amount: cost,
    description: hasAudio ? 'Transcription audio + sous-titres IA' : 'Sous-titres dynamiques IA',
    idempotencyKey: `sub:${job.id}`,
    relatedJobId: job.id,
  });
  if (!debit.ok) {
    job.status = 'failed';
    job.errorMessage = debit.error;
    saveStore();
    res.status(402).json({ error: debit.error });
    return;
  }
  try {
    let sourceText = typeof transcript === 'string' ? transcript.trim() : '';
    if (hasAudio) {
      sourceText = await transcribeAudioBase64(audioBase64, typeof audioMimeType === 'string' ? audioMimeType : 'audio/mp3');
    }
    const segments = await generateSubtitlesFromText({
      transcript: sourceText.slice(0, 6000),
      language: typeof language === 'string' ? language : 'Français',
      durationSec: Number(durationSec) || 30,
    });
    job.status = 'completed';
    job.progress = 100;
    job.updatedAt = new Date().toISOString();
    const gen: Generation = {
      id: crypto.randomUUID(),
      userId: user.id,
      jobId: job.id,
      kind: 'subtitles',
      title: `Sous-titres (${segments.length} segments)`,
      language: typeof language === 'string' ? language : 'Français',
      provider: hasAudio ? 'gemini-3.5-transcribe + gemini-helium' : 'gemini-helium',
      content: { transcript: sourceText, segments },
      creditsUsed: cost,
      createdAt: new Date().toISOString(),
    };
    getStore().generations.unshift(gen);
    saveStore();
    res.json({ transcript: sourceText, segments, balance: debit.balance });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erreur lors de la génération des sous-titres.';
    finalizeJobFailure(user.id, job, msg);
    handleAiError(res, err, msg);
  }
});

app.post('/api/ai/remix', requireAuth, rateLimit(15, 60_000), async (req: AuthRequest, res) => {
  const user = req.user!;
  const { sourceText, sourceLanguage, targetLanguages, aspectRatio, durationSec } = req.body ?? {};
  if (typeof sourceText !== 'string' || !sourceText.trim()) {
    res.status(400).json({ error: 'Renseignez le texte ou script source à adapter.' });
    return;
  }
  const langs = Array.isArray(targetLanguages) ? targetLanguages.map(String).filter(Boolean).slice(0, 8) : [];
  if (langs.length === 0) {
    res.status(400).json({ error: 'Sélectionnez au moins une langue cible.' });
    return;
  }
  const cost = getStore().creditCosts.translateRemix;
  const job = createTrackedJob(user.id, 'remix', `Viral Remix (${langs.join(', ')})`, cost);
  const debit = deductCreditsAtomic({
    userId: user.id,
    amount: cost,
    description: `Viral Remix vers ${langs.length} langue(s)`,
    idempotencyKey: `remix:${job.id}`,
    relatedJobId: job.id,
  });
  if (!debit.ok) {
    job.status = 'failed';
    job.errorMessage = debit.error;
    saveStore();
    res.status(402).json({ error: debit.error });
    return;
  }
  try {
    const versions = await generateViralRemix({
      sourceText: sourceText.trim().slice(0, 5000),
      sourceLanguage: typeof sourceLanguage === 'string' ? sourceLanguage : 'Français',
      targetLanguages: langs,
      aspectRatio: aspectRatio === '16:9' || aspectRatio === '1:1' ? aspectRatio : '9:16',
      durationSec: Number(durationSec) || 45,
    });
    job.status = 'completed';
    job.progress = 100;
    job.updatedAt = new Date().toISOString();
    const gen: Generation = {
      id: crypto.randomUUID(),
      userId: user.id,
      jobId: job.id,
      kind: 'remix',
      title: `Remix multilingue (${langs.length} versions)`,
      language: langs.join(', '),
      provider: 'gemini-helium',
      content: { versions },
      creditsUsed: cost,
      createdAt: new Date().toISOString(),
    };
    getStore().generations.unshift(gen);
    saveStore();
    res.json({ versions, balance: debit.balance });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erreur lors du remix multilingue.';
    finalizeJobFailure(user.id, job, msg);
    handleAiError(res, err, msg);
  }
});

app.post('/api/ai/voice', requireAuth, rateLimit(15, 60_000), async (req: AuthRequest, res) => {
  const user = req.user!;
  const { text, voice, language, emotion, provider, elevenLabsVoiceId } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Saisissez le texte à convertir en voix.' });
    return;
  }
  const selectedProvider = provider === 'elevenlabs' ? 'elevenlabs' : 'gemini_tts';
  const cost = getStore().creditCosts.voiceGenerate;
  const job = createTrackedJob(user.id, 'voice', `Voix IA (${selectedProvider})`, cost);
  const debit = deductCreditsAtomic({
    userId: user.id,
    amount: cost,
    description: `Génération de voix IA (${selectedProvider})`,
    idempotencyKey: `voice:${job.id}`,
    relatedJobId: job.id,
  });
  if (!debit.ok) {
    job.status = 'failed';
    job.errorMessage = debit.error;
    saveStore();
    res.status(402).json({ error: debit.error });
    return;
  }
  try {
    const audio = await generateSpeechWav({
      text: text.trim().slice(0, 2000),
      voice: typeof voice === 'string' ? voice : 'Kore',
      language: typeof language === 'string' ? language : 'fr-FR',
      emotion: typeof emotion === 'string' ? emotion : 'Clair et naturel',
      provider: selectedProvider,
      elevenLabsVoiceId: typeof elevenLabsVoiceId === 'string' ? elevenLabsVoiceId : undefined,
    });
    job.status = 'completed';
    job.progress = 100;
    job.updatedAt = new Date().toISOString();
    const gen: Generation = {
      id: crypto.randomUUID(),
      userId: user.id,
      jobId: job.id,
      kind: 'voice',
      title: `Narration (${audio.providerUsed})`,
      language: typeof language === 'string' ? language : 'fr-FR',
      provider: audio.providerUsed,
      content: { textPreview: text.trim().slice(0, 200), voice: voice || 'Kore', mimeType: audio.mimeType },
      creditsUsed: cost,
      createdAt: new Date().toISOString(),
    };
    getStore().generations.unshift(gen);
    saveStore();
    res.json({ ...audio, balance: debit.balance });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erreur lors de la synthèse vocale.';
    finalizeJobFailure(user.id, job, msg);
    handleAiError(res, err, msg);
  }
});

// Voice profiles (cloning with mandatory consent record)
app.get('/api/voices', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  res.json({
    voices: getStore().voiceProfiles.filter((v) => v.userId === user.id),
  });
});

app.post('/api/voices', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const { name, language, gender, consentConfirmed } = req.body ?? {};
  if (typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'Nom de la voix requis.' });
    return;
  }
  if (!consentConfirmed) {
    res.status(400).json({ error: 'Le consentement explicite du propriétaire de la voix est obligatoire.' });
    return;
  }
  const vp = {
    id: crypto.randomUUID(),
    userId: user.id,
    name: name.trim().slice(0, 60),
    language: typeof language === 'string' ? language : 'fr-FR',
    gender: gender === 'male' || gender === 'female' ? gender : ('neutral' as const),
    provider: 'elevenlabs' as const,
    externalVoiceId: null,
    isCloned: true,
    consentConfirmed: true,
    consentRecordedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
  getStore().voiceProfiles.unshift(vp);
  saveStore();
  res.status(201).json({ voice: vp, elevenLabsConfigured: getServiceStatus().elevenLabsConfigured });
});

app.delete('/api/voices/:id', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const store = getStore();
  const exists = store.voiceProfiles.some((v) => v.id === req.params.id && v.userId === user.id);
  if (!exists) {
    res.status(404).json({ error: 'Profil vocal introuvable.' });
    return;
  }
  store.voiceProfiles = store.voiceProfiles.filter((v) => v.id !== req.params.id);
  saveStore();
  res.json({ ok: true });
});

// FFmpeg external analysis route
app.post('/api/services/ffmpeg/analyze', requireAuth, rateLimit(15, 60_000), async (req: AuthRequest, res) => {
  const { fileUrl, instructions } = req.body ?? {};
  if (typeof fileUrl !== 'string' || !fileUrl.trim()) {
    res.status(400).json({ error: 'URL vidéo publique requise.' });
    return;
  }
  try {
    const result = await callFfmpegAnalyze(fileUrl.trim(), typeof instructions === 'string' ? instructions : '');
    res.json({ result });
  } catch (err) {
    handleAiError(res, err, 'Erreur lors de l’analyse FFmpeg.');
  }
});

// Inpainting subtitle removal (honest check)
app.post('/api/services/inpaint', requireAuth, (req: AuthRequest, res) => {
  if (!getServiceStatus().inpaintingConfigured) {
    res.status(503).json({
      error: 'Service non configuré : aucune API spécialisée d’inpainting vidéo n’est connectée (INPAINTING_API_KEY manquant côté serveur).',
      code: 'SERVICE_NOT_CONFIGURED',
      missingEnv: 'INPAINTING_API_KEY',
    });
    return;
  }
  res.status(501).json({
    error: 'Fournisseur d’inpainting détecté mais le connecteur spécifique doit être adapté au fournisseur choisi.',
    code: 'CONNECTOR_REQUIRED',
  });
});

// Notifications
app.post('/api/notifications/read-all', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  getStore().notifications
    .filter((n) => n.userId === user.id)
    .forEach((n) => {
      n.isRead = true;
    });
  saveStore();
  res.json({ ok: true });
});

// Support tickets
app.get('/api/support/tickets', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  res.json({
    tickets: getStore().supportTickets.filter((t) => t.userId === user.id),
  });
});

app.post('/api/support/tickets', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const { subject, message, category } = req.body ?? {};
  if (typeof subject !== 'string' || !subject.trim() || typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ error: 'Objet et message requis.' });
    return;
  }
  const now = new Date().toISOString();
  const ticket = {
    id: crypto.randomUUID(),
    userId: user.id,
    userEmail: user.email,
    subject: subject.trim().slice(0, 120),
    message: message.trim().slice(0, 2000),
    category: typeof category === 'string' ? category : 'general',
    status: 'open' as const,
    adminReply: null,
    createdAt: now,
    updatedAt: now,
  };
  getStore().supportTickets.unshift(ticket);
  saveStore();
  pushNotification(user.id, 'Ticket envoyé', `Votre demande « ${ticket.subject} » a bien été enregistrée.`, 'info');
  res.status(201).json({ ticket });
});

// ============================================================
// ADMIN ROUTES
// ============================================================
app.get('/api/admin/overview', requireAuth, requireAdmin, (_req, res) => {
  const store = getStore();
  res.json({
    stats: {
      usersCount: store.profiles.length,
      videosCount: store.videos.length,
      jobsCount: store.videoJobs.length,
      failedJobsCount: store.videoJobs.filter((j) => j.status === 'failed').length,
      openTicketsCount: store.supportTickets.filter((t) => t.status === 'open').length,
    },
    users: store.profiles.map((p) => ({
      ...sanitizeProfile(p),
      credits: getOrCreateBalance(p.id).balance,
      planId: store.subscriptions.find((s) => s.userId === p.id)?.planId || 'starter',
    })),
    plans: store.plans,
    creditCosts: store.creditCosts,
    transactions: store.creditTransactions.slice(0, 100),
    jobs: store.videoJobs.slice(0, 100),
    tickets: store.supportTickets,
    services: getServiceStatus(),
  });
});

app.patch('/api/admin/users/:id/block', requireAuth, requireAdmin, (req, res) => {
  const target = getStore().profiles.find((p) => p.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Utilisateur introuvable.' });
    return;
  }
  target.isBlocked = Boolean(req.body?.isBlocked);
  target.updatedAt = new Date().toISOString();
  saveStore();
  res.json({ user: sanitizeProfile(target) });
});

app.post('/api/admin/users/:id/credits', requireAuth, requireAdmin, (req, res) => {
  const target = getStore().profiles.find((p) => p.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Utilisateur introuvable.' });
    return;
  }
  const amount = Math.round(Number(req.body?.amount));
  if (!Number.isFinite(amount) || amount === 0) {
    res.status(400).json({ error: 'Montant de crédits invalide.' });
    return;
  }
  const reason = typeof req.body?.reason === 'string' && req.body.reason.trim() ? req.body.reason.trim() : 'Ajustement administrateur';
  const tx = creditAccountAtomic({
    userId: target.id,
    amount,
    txType: 'admin_adjustment',
    description: reason,
    idempotencyKey: `admin:${crypto.randomUUID()}`,
  });
  pushNotification(
    target.id,
    'Solde de crédits mis à jour',
    `${amount > 0 ? `+${amount}` : amount} crédits (${reason}).`,
    amount > 0 ? 'success' : 'warning',
  );
  res.json({ transaction: tx, balance: getOrCreateBalance(target.id) });
});

app.patch('/api/admin/credit-costs', requireAuth, requireAdmin, (req, res) => {
  const store = getStore();
  const body = req.body ?? {};
  (Object.keys(store.creditCosts) as Array<keyof typeof store.creditCosts>).forEach((k) => {
    if (body[k] !== undefined) {
      const val = Math.max(0, Math.round(Number(body[k])));
      if (Number.isFinite(val)) store.creditCosts[k] = val;
    }
  });
  saveStore();
  res.json({ creditCosts: store.creditCosts });
});

app.patch('/api/admin/plans/:id', requireAuth, requireAdmin, (req, res) => {
  const plan = getStore().plans.find((p) => p.id === req.params.id);
  if (!plan) {
    res.status(404).json({ error: 'Plan introuvable.' });
    return;
  }
  const { priceMonthlyEur, priceYearlyEur, priceMonthlyXof, priceYearlyXof, monthlyCredits } = req.body ?? {};
  if (Number.isFinite(Number(priceMonthlyEur))) plan.priceMonthlyEur = Number(priceMonthlyEur);
  if (Number.isFinite(Number(priceYearlyEur))) plan.priceYearlyEur = Number(priceYearlyEur);
  if (Number.isFinite(Number(priceMonthlyXof))) plan.priceMonthlyXof = Math.round(Number(priceMonthlyXof));
  if (Number.isFinite(Number(priceYearlyXof))) plan.priceYearlyXof = Math.round(Number(priceYearlyXof));
  if (Number.isFinite(Number(monthlyCredits))) plan.monthlyCredits = Math.round(Number(monthlyCredits));
  saveStore();
  res.json({ plan });
});

app.patch('/api/admin/tickets/:id', requireAuth, requireAdmin, (req, res) => {
  const ticket = getStore().supportTickets.find((t) => t.id === req.params.id);
  if (!ticket) {
    res.status(404).json({ error: 'Ticket introuvable.' });
    return;
  }
  const { status, adminReply } = req.body ?? {};
  if (status === 'open' || status === 'in_progress' || status === 'resolved' || status === 'closed') {
    ticket.status = status;
  }
  if (typeof adminReply === 'string') {
    ticket.adminReply = adminReply.trim().slice(0, 2000);
  }
  ticket.updatedAt = new Date().toISOString();
  saveStore();
  pushNotification(ticket.userId, 'Réponse de l’assistance', `Votre ticket « ${ticket.subject} » a été mis à jour.`, 'info');
  res.json({ ticket });
});

// Global JSON error handler for /api/* routes
app.use('/api', (err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Fichier ou requête trop volumineuse.' });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Format JSON invalide.' });
    return;
  }
  console.error('[NEXORA Express Error]', err);
  res.status(err?.status && err.status >= 400 && err.status < 600 ? err.status : 500).json({
    error: 'Erreur interne temporaire du serveur. Veuillez réessayer.',
  });
});

// ============================================================
// VITE MIDDLEWARE (dev) / STATIC DIST (prod)
// ============================================================
async function start() {
  const port = Number(process.env.PORT) || 3000;
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`NEXORA AI server listening on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start NEXORA AI server:', err);
  process.exit(1);
});
