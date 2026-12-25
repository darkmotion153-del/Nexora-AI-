import { useRef, useState } from 'react';
import { ArrowRight, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { DashboardSection } from '../types';

export interface ShowcaseClip {
  id: string;
  indexLabel: string;
  title: string;
  category: string;
  meta: string;
  description: string;
  videoSrc: string;
  posterSrc: string;
  actionLabel: string;
  targetSection: DashboardSection;
  captions: Array<{ start: number; end: number; text: string }>;
}

const SHOWCASE_CLIPS: ShowcaseClip[] = [
  {
    id: 'translator-en',
    indexLabel: '01',
    title: 'Traduction vidéo FR → EN',
    category: 'Traducteur IA',
    meta: '9:16 · 12 s · Voix anglaise',
    description: 'Une capsule française doublée en anglais avec sous-titres synchronisés pour toucher une audience internationale.',
    videoSrc: '/src/assets/videos/demo_after_en_9x16.mp4',
    posterSrc: '/src/assets/images/translator_before_9x16_1798056368616.jpg',
    actionLabel: 'Tester le traducteur',
    targetSection: 'translate',
    captions: [
      { start: 0, end: 2.3, text: 'Publish daily without burnout.' },
      { start: 2.3, end: 4.5, text: 'Record once, NEXORA adapts it' },
      { start: 4.5, end: 12, text: 'with voice & captions ready.' },
    ],
  },
  {
    id: 'product-launch',
    indexLabel: '02',
    title: 'Lancement produit audio',
    category: 'Voix IA Studio',
    meta: '9:16 · 12 s · Voix française',
    description: 'Une présentation e-commerce rythmée, enrichie d’une narration commerciale claire et d’un habillage vertical.',
    videoSrc: '/src/assets/videos/showcase_ecommerce_9x16.mp4',
    posterSrc: '/src/assets/images/showcase_ecommerce_9x16_1798059011815.jpg',
    actionLabel: 'Ouvrir Voix IA',
    targetSection: 'voice',
    captions: [
      { start: 0, end: 3.1, text: 'Découvrez un son pur sans distraction.' },
      { start: 3.1, end: 7.4, text: 'Réduction active du bruit et 40 h d’autonomie.' },
      { start: 7.4, end: 12, text: 'Pensé pour vos journées intenses.' },
    ],
  },
  {
    id: 'coaching-subtitles',
    indexLabel: '03',
    title: 'Format coaching & sous-titres',
    category: 'Montage & SRT',
    meta: '9:16 · 10 s · Voix française',
    description: 'Un extrait face caméra prêt pour TikTok et Reels avec découpe des silences et sous-titres contrastés.',
    videoSrc: '/src/assets/videos/showcase_coach_9x16.mp4',
    posterSrc: '/src/assets/images/showcase_coach_9x16_1798059012119.jpg',
    actionLabel: 'Créer une vidéo',
    targetSection: 'create',
    captions: [
      { start: 0, end: 3.3, text: 'Pour publier chaque jour sans vous épuiser,' },
      { start: 3.3, end: 5.7, text: 'filmez une seule idée forte.' },
      { start: 5.7, end: 10, text: 'L’IA découpe vos silences et sous-titre.' },
    ],
  },
];

interface ShowcaseVideos9x16Props {
  compact?: boolean;
  onAction?: (section: DashboardSection) => void;
}

export function ShowcaseVideos9x16({ compact = false, onAction }: ShowcaseVideos9x16Props) {
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [unmutedId, setUnmutedId] = useState<string | null>(null);
  const [times, setTimes] = useState<Record<string, number>>({});
  const [durations, setDurations] = useState<Record<string, number>>({});
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  function pauseOthers(keepId: string) {
    for (const clip of SHOWCASE_CLIPS) {
      if (clip.id !== keepId) {
        const el = videoRefs.current[clip.id];
        if (el && !el.paused) {
          el.pause();
        }
        if (el) {
          el.muted = true;
        }
      }
    }
  }

  function handleTogglePlay(clipId: string) {
    const el = videoRefs.current[clipId];
    if (!el) return;

    if (!el.paused) {
      el.pause();
      setActiveId((prev) => (prev === clipId ? null : prev));
      return;
    }

    pauseOthers(clipId);
    el.muted = false;
    setUnmutedId(clipId);
    setActiveId(clipId);
    try {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          el.muted = true;
          setUnmutedId(null);
          el.play()?.catch(() => {
            setActiveId(null);
          });
        });
      }
    } catch {
      setActiveId(null);
    }
  }

  function handleToggleMute(clipId: string) {
    const el = videoRefs.current[clipId];
    if (!el) return;
    if (el.muted) {
      pauseOthers(clipId);
      el.muted = false;
      setUnmutedId(clipId);
      if (el.paused) {
        setActiveId(clipId);
        try {
          el.play()?.catch(() => undefined);
        } catch {
          /* ignore */
        }
      }
    } else {
      el.muted = true;
      setUnmutedId((prev) => (prev === clipId ? null : prev));
    }
  }

  function handleRestart(clipId: string) {
    const el = videoRefs.current[clipId];
    if (!el) return;
    pauseOthers(clipId);
    el.currentTime = 0;
    el.muted = false;
    setUnmutedId(clipId);
    setActiveId(clipId);
    try {
      el.play()?.catch(() => {
        el.muted = true;
        setUnmutedId(null);
        el.play()?.catch(() => undefined);
      });
    } catch {
      setActiveId(null);
    }
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
      {SHOWCASE_CLIPS.map((clip) => {
        const isPlaying = activeId === clip.id;
        const isSoundOn = unmutedId === clip.id;
        const currentTime = times[clip.id] ?? 0;
        const totalDuration = durations[clip.id] ?? 10;
        const progressPct = totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;
        const activeCaption = clip.captions.find((c) => currentTime >= c.start && currentTime < c.end);

        return (
          <article
            key={clip.id}
            className="card-light flex flex-col justify-between overflow-hidden"
          >
            {/* 9:16 Video Frame */}
            <div className="relative aspect-[9/16] bg-[#F1F5F9] overflow-hidden group">
              <video
                ref={(node) => {
                  videoRefs.current[clip.id] = node;
                }}
                src={clip.videoSrc}
                poster={clip.posterSrc}
                playsInline
                preload="metadata"
                muted={!isSoundOn}
                onLoadedMetadata={(e) => {
                  const dur = e.currentTarget.duration;
                  if (Number.isFinite(dur) && dur > 0) {
                    setDurations((prev) => ({ ...prev, [clip.id]: dur }));
                  }
                }}
                onTimeUpdate={(e) => {
                  setTimes((prev) => ({ ...prev, [clip.id]: e.currentTarget.currentTime }));
                }}
                onEnded={() => {
                  setActiveId((prev) => (prev === clip.id ? null : prev));
                }}
                onError={() => {
                  setFailedIds((prev) => ({ ...prev, [clip.id]: true }));
                  setActiveId((prev) => (prev === clip.id ? null : prev));
                }}
                onClick={() => {
                  if (!failedIds[clip.id]) handleTogglePlay(clip.id);
                }}
                className="w-full h-full object-cover cursor-pointer"
              />
              {failedIds[clip.id] && (
                <div className="absolute inset-0 bg-[#0F172A]/75 flex items-center justify-center p-4 text-center">
                  <p className="text-xs font-medium text-white leading-relaxed">
                    Lecture vidéo indisponible sur ce navigateur. Vous pouvez tout de même ouvrir l’outil ci-dessous.
                  </p>
                </div>
              )}

              {/* Subtle Top/Bottom Contrast Scrim */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/55 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

              {/* Top Overlay Row */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-white/95 drop-shadow-sm">
                  {clip.indexLabel}. {clip.category}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRestart(clip.id);
                    }}
                    aria-label={`Recommencer ${clip.title}`}
                    title="Recommencer"
                    className="w-8 h-8 rounded-lg bg-white/90 text-[#111827] hover:bg-white flex items-center justify-center transition-colors shadow-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleMute(clip.id);
                    }}
                    aria-label={isSoundOn ? 'Couper le son' : 'Activer le son'}
                    title={isSoundOn ? 'Couper le son' : 'Activer le son'}
                    className="w-8 h-8 rounded-lg bg-white/90 text-[#111827] hover:bg-white flex items-center justify-center transition-colors shadow-sm"
                  >
                    {isSoundOn ? <Volume2 className="w-3.5 h-3.5 text-[#0091EA]" /> : <VolumeX className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Center Play/Pause Button */}
              <button
                type="button"
                onClick={() => handleTogglePlay(clip.id)}
                aria-label={isPlaying ? `Mettre en pause ${clip.title}` : `Lire ${clip.title}`}
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 ${
                  isPlaying
                    ? 'bg-white/85 text-[#111827] opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                    : 'bg-white text-[#0091EA] hover:scale-105'
                }`}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>

              {/* Synced Caption & Scrim Footer */}
              <div className="pointer-events-none absolute inset-x-3 bottom-5 text-center">
                {activeCaption && (isPlaying || currentTime > 0.2) ? (
                  <p className="inline-block max-w-full px-3 py-1.5 rounded-lg bg-[#0F172A]/80 text-white text-xs sm:text-[13px] font-semibold leading-snug backdrop-blur-[2px]">
                    {activeCaption.text}
                  </p>
                ) : (
                  <p className="text-xs text-white/90 drop-shadow-sm">
                    Appuyez pour lire avec voix IA et sous-titres
                  </p>
                )}
              </div>

              {/* Thin Playback Progress Bar */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/25">
                <div
                  className="h-full bg-[#00BFFF] transition-[width] duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Clean Unboxed Card Footer */}
            <div className={compact ? 'p-4 flex flex-col flex-1 justify-between gap-3' : 'p-5 flex flex-col flex-1 justify-between gap-4'}>
              <div>
                <p className="text-xs text-[#64748B] tabular-nums mb-1">{clip.meta}</p>
                <h3 className="text-base font-bold text-[#111827] leading-snug">{clip.title}</h3>
                {!compact && (
                  <p className="text-sm text-[#64748B] mt-1.5 leading-relaxed">{clip.description}</p>
                )}
              </div>
              {onAction && (
                <button
                  type="button"
                  onClick={() => onAction(clip.targetSection)}
                  className="pt-3 border-t border-[#E2E8F0] w-full flex items-center justify-between text-xs font-semibold text-[#0091EA] hover:text-[#0369A1] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{clip.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
