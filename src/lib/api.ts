// Session token is held strictly in JS memory (never written to localStorage/sessionStorage).
let memoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  missingEnv?: string;

  constructor(message: string, status: number, code?: string, missingEnv?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.missingEnv = missingEnv;
  }
}

function sanitizeHttpErrorMessage(status: number, rawText: string): string {
  const trimmed = rawText.trim();
  const looksLikeHtml = trimmed.startsWith('<!') || trimmed.startsWith('<html') || /<title>.*(502|503|504|Bad Gateway)/i.test(trimmed);
  if (looksLikeHtml || status === 502 || status === 503 || status === 504) {
    return 'Le serveur est temporairement indisponible. Veuillez réessayer dans quelques secondes.';
  }
  return trimmed || `Erreur serveur (${status})`;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const method = (options.method || 'GET').toUpperCase();
  const isIdempotentGet = method === 'GET';
  const maxAttempts = isIdempotentGet ? 2 : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let res: Response;
    try {
      res = await fetch(path, { ...options, headers });
    } catch {
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => window.setTimeout(r, 600));
        continue;
      }
      throw new ApiError('Connexion au serveur impossible. Vérifiez votre réseau et réessayez.', 0);
    }

    if (isIdempotentGet && (res.status === 502 || res.status === 503 || res.status === 504) && attempt < maxAttempts - 1) {
      await new Promise((r) => window.setTimeout(r, 600));
      continue;
    }

    const text = await res.text();
    let data: Record<string, unknown> = {};
    let parsedJson = false;
    if (text) {
      try {
        data = JSON.parse(text) as Record<string, unknown>;
        parsedJson = true;
      } catch {
        data = {};
      }
    }
    if (!res.ok) {
      const msg =
        parsedJson && typeof data.error === 'string'
          ? data.error
          : sanitizeHttpErrorMessage(res.status, text);
      throw new ApiError(
        msg,
        res.status,
        typeof data.code === 'string' ? data.code : undefined,
        typeof data.missingEnv === 'string' ? data.missingEnv : undefined,
      );
    }
    return data as T;
  }

  throw new ApiError('Le serveur est temporairement indisponible. Veuillez réessayer.', 502);
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 Ko';
  const units = ['o', 'Ko', 'Mo', 'Go'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val.toFixed(val >= 10 ? 0 : 1)} ${units[idx]}`;
}

export function formatDateFr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatSrtTime(seconds: number): string {
  const msTotal = Math.max(0, Math.round(seconds * 1000));
  const hrs = Math.floor(msTotal / 3_600_000);
  const mins = Math.floor((msTotal % 3_600_000) / 60_000);
  const secs = Math.floor((msTotal % 60_000) / 1000);
  const ms = msTotal % 1000;
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)},${pad(ms, 3)}`;
}

export function buildSrtContent(segments: Array<{ index: number; startSec: number; endSec: number; text: string }>): string {
  return segments
    .map(
      (s, i) =>
        `${i + 1}\n${formatSrtTime(s.startSec)} --> ${formatSrtTime(s.endSec)}\n${s.text}\n`,
    )
    .join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function uploadVideoFile(params: {
  file: File;
  aspectRatio: '9:16' | '16:9' | '1:1';
  durationSec?: number;
  projectId?: string | null;
}) {
  const headers: Record<string, string> = {
    'Content-Type': params.file.type || 'video/mp4',
    'X-Video-Mime': params.file.type || 'video/mp4',
    'X-Video-Title': encodeURIComponent(params.file.name.replace(/\.[^/.]+$/, '')),
    'X-Video-Aspect': params.aspectRatio,
  };
  if (params.durationSec && Number.isFinite(params.durationSec)) {
    headers['X-Video-Duration'] = String(Math.round(params.durationSec));
  }
  if (params.projectId) {
    headers['X-Video-Project-Id'] = params.projectId;
  }
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }
  const res = await fetch('/api/videos/upload', {
    method: 'POST',
    headers,
    body: params.file,
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }
  if (!res.ok) {
    throw new ApiError(
      typeof data.error === 'string' ? data.error : sanitizeHttpErrorMessage(res.status, text),
      res.status,
    );
  }
  return data as unknown as { video: import('../types').VideoRecord };
}

export async function fetchVideoMediaUrl(videoId: string, download = false): Promise<string> {
  const headers: Record<string, string> = {};
  if (memoryToken) headers.Authorization = `Bearer ${memoryToken}`;
  const res = await fetch(`/api/videos/${encodeURIComponent(videoId)}/media${download ? '?download=1' : ''}`, {
    headers,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new ApiError(sanitizeHttpErrorMessage(res.status, text) || 'Impossible de charger le fichier vidéo.', res.status);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
