import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Loader2,
  Pause,
  Play,
  Plus,
  Redo2,
  Scissors,
  Trash2,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface TimelineClip {
  id: string;
  label: string;
  url: string | null;
  startSec: number;
  endSec: number;
  color: string;
}

interface EditorState {
  clips: TimelineClip[];
  aspect: '9:16' | '16:9' | '1:1';
  overlayText: string;
  sticker: string;
  transition: string;
  speed: number;
  zoom: number;
  volume: number;
  muted: boolean;
  musicLabel: string;
}

const INITIAL_STATE: EditorState = {
  clips: [
    { id: 'c1', label: 'Intro (Importez un clip)', url: null, startSec: 0, endSec: 5, color: '#00BFFF' },
    { id: 'c2', label: 'Séquence principale', url: null, startSec: 0, endSec: 8, color: '#0091EA' },
  ],
  aspect: '9:16',
  overlayText: 'Votre titre accrocheur',
  sticker: '',
  transition: 'Fondu',
  speed: 1,
  zoom: 1,
  volume: 1,
  muted: false,
  musicLabel: 'Aucune piste musicale',
};

export function VideoEditorStudio() {
  const fileRef = useRef<HTMLInputElement>(null);
  const musicRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);

  const [history, setHistory] = useState<EditorState[]>([INITIAL_STATE]);
  const [histIdx, setHistIdx] = useState(0);
  const state = history[histIdx];

  const [selectedId, setSelectedId] = useState<string>('c1');
  const [playing, setPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  function commit(updater: (prev: EditorState) => EditorState) {
    const next = updater(state);
    const sliced = history.slice(0, histIdx + 1);
    sliced.push(next);
    setHistory(sliced.slice(-30));
    setHistIdx(Math.min(sliced.length - 1, 29));
  }

  function undo() {
    if (histIdx > 0) setHistIdx(histIdx - 1);
  }
  function redo() {
    if (histIdx < history.length - 1) setHistIdx(histIdx + 1);
  }

  const selectedClip = state.clips.find((c) => c.id === selectedId) || state.clips[0];

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = state.speed;
    v.volume = state.muted ? 0 : state.volume;
    v.muted = state.muted;
  }, [state.speed, state.volume, state.muted, selectedClip?.url]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.volume = state.muted ? 0 : state.volume;
    a.muted = state.muted;
  }, [state.volume, state.muted, musicUrl]);

  useEffect(() => {
    setPlaying(false);
  }, [selectedId]);

  useEffect(() => {
    return () => {
      if (musicUrl) URL.revokeObjectURL(musicUrl);
    };
  }, [musicUrl]);

  function handleAddClips(files: FileList | null) {
    if (!files) return;
    const added: TimelineClip[] = Array.from(files).map((f, i) => ({
      id: `clip-${Date.now()}-${i}`,
      label: f.name.replace(/\.[^/.]+$/, '').slice(0, 26),
      url: URL.createObjectURL(f),
      startSec: 0,
      endSec: 10,
      color: i % 2 === 0 ? '#00BFFF' : '#0284C7',
    }));
    commit((prev) => ({
      ...prev,
      clips: [...prev.clips.filter((c) => c.url !== null || !c.id.startsWith('c')), ...added],
    }));
    if (added[0]) setSelectedId(added[0].id);
  }

  function splitSelected() {
    if (!selectedClip) return;
    const mid = Number(((selectedClip.startSec + selectedClip.endSec) / 2).toFixed(1));
    if (mid <= selectedClip.startSec || mid >= selectedClip.endSec) return;
    commit((prev) => {
      const idx = prev.clips.findIndex((c) => c.id === selectedClip.id);
      if (idx === -1) return prev;
      const first: TimelineClip = { ...selectedClip, endSec: mid };
      const second: TimelineClip = {
        ...selectedClip,
        id: `clip-${Date.now()}`,
        label: `${selectedClip.label} (suite)`,
        startSec: mid,
        color: '#0091EA',
      };
      const copy = [...prev.clips];
      copy.splice(idx, 1, first, second);
      return { ...prev, clips: copy };
    });
  }

  function moveClip(id: string, dir: -1 | 1) {
    commit((prev) => {
      const idx = prev.clips.findIndex((c) => c.id === id);
      const nextIdx = idx + dir;
      if (idx === -1 || nextIdx < 0 || nextIdx >= prev.clips.length) return prev;
      const copy = [...prev.clips];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return { ...prev, clips: copy };
    });
  }

  function deleteClip(id: string) {
    if (state.clips.length <= 1) return;
    const nextClips = state.clips.filter((c) => c.id !== id);
    commit((prev) => ({
      ...prev,
      clips: prev.clips.length > 1 ? prev.clips.filter((c) => c.id !== id) : prev.clips,
    }));
    if (selectedId === id && nextClips[0]) {
      setSelectedId(nextClips[0].id);
    }
  }

  function togglePlay() {
    const v = videoRef.current;
    const a = audioRef.current;
    if (!v || !selectedClip?.url) return;
    if (v.paused) {
      v.play().catch(() => {});
      if (a && musicUrl) a.play().catch(() => {});
      setPlaying(true);
    } else {
      v.pause();
      if (a) a.pause();
      setPlaying(false);
    }
  }

  async function exportWebmPreview() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    setExportMsg('Génération de la vidéo WebM locale (3 s d’aperçu)...');
    const dims = state.aspect === '9:16' ? [540, 960] : state.aspect === '1:1' ? [720, 720] : [960, 540];
    canvas.width = dims[0];
    canvas.height = dims[1];
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setExporting(false);
      return;
    }

    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `nexora-edit-${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setExporting(false);
        setExportMsg('Export WebM téléchargé avec succès.');
      };
      recorder.start();
      const previewVideo = videoRef.current;
      if (previewVideo && selectedClip?.url && previewVideo.paused) {
        previewVideo.play().catch(() => undefined);
      }
      const start = performance.now();
      const drawFrame = () => {
        ctx.fillStyle = '#F5F7FA';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const v = videoRef.current;
        if (v && v.readyState >= 2 && selectedClip?.url) {
          const scale = Math.max(canvas.width / v.videoWidth, canvas.height / v.videoHeight) * state.zoom;
          const dw = v.videoWidth * scale;
          const dh = v.videoHeight * scale;
          ctx.drawImage(v, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
        } else {
          ctx.fillStyle = '#E0F7FF';
          ctx.fillRect(24, 24, canvas.width - 48, canvas.height - 48);
          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 28px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(selectedClip?.label || 'NEXORA AI', canvas.width / 2, canvas.height / 2);
        }
        if (state.overlayText) {
          ctx.fillStyle = 'rgba(17,24,39,0.75)';
          ctx.fillRect(40, canvas.height - 140, canvas.width - 80, 68);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 26px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${state.sticker} ${state.overlayText}`.trim(), canvas.width / 2, canvas.height - 96);
        }
        if (performance.now() - start < 3000) {
          requestAnimationFrame(drawFrame);
        } else {
          recorder.stop();
        }
      };
      drawFrame();
    } catch {
      setExporting(false);
      setExportMsg('L’export WebM n’est pas pris en charge par ce navigateur.');
    }
  }

  const aspectBoxClass =
    state.aspect === '9:16'
      ? 'aspect-[9/16] max-h-[380px] mx-auto'
      : state.aspect === '1:1'
        ? 'aspect-square max-h-[340px] mx-auto'
        : 'aspect-video max-h-[360px] w-full';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Éditeur vidéo multipiste</h1>
          <p className="text-sm text-[#64748B]">Découpez, réorganisez, zoomez, ajoutez du texte et exportez votre rendu WebM.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={histIdx === 0}
            className="p-2 rounded-lg border border-[#E2E8F0] bg-white text-[#111827] disabled:opacity-40"
            title="Annuler"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={histIdx >= history.length - 1}
            className="p-2 rounded-lg border border-[#E2E8F0] bg-white text-[#111827] disabled:opacity-40"
            title="Rétablir"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-3 py-2 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Ajouter clips</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={exportWebmPreview}
            className="btn-cyan px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
          >
            {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>Exporter WebM</span>
          </button>
          <input ref={fileRef} type="file" accept="video/*" multiple className="hidden" onChange={(e) => handleAddClips(e.target.files)} />
          <input
            ref={musicRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                if (musicUrl) URL.revokeObjectURL(musicUrl);
                setMusicUrl(URL.createObjectURL(f));
                commit((p) => ({ ...p, musicLabel: f.name }));
              }
            }}
          />
          {musicUrl && <audio ref={audioRef} src={musicUrl} loop className="hidden" />}
        </div>
      </div>

      {exportMsg && (
        <div className="p-3 rounded-xl bg-[#ECFAFF] border border-[#00BFFF]/30 text-[#0369A1] text-sm">
          {exportMsg}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Real-time Preview */}
        <div className="lg:col-span-7 card-light p-5 flex flex-col justify-between">
          <div className={`relative rounded-xl overflow-hidden bg-[#F5F7FA] border border-[#E2E8F0] flex items-center justify-center ${aspectBoxClass}`}>
            {selectedClip?.url ? (
              <video
                key={selectedClip.id}
                ref={videoRef}
                src={selectedClip.url}
                playsInline
                onLoadedMetadata={(e) => {
                  const dur = e.currentTarget.duration;
                  if (Number.isFinite(dur) && dur > 0) {
                    setHistory((prevHist) =>
                      prevHist.map((entry, idx) =>
                        idx === histIdx
                          ? {
                              ...entry,
                              clips: entry.clips.map((c) =>
                                c.id === selectedClip.id && c.endSec === 10 && c.startSec === 0
                                  ? { ...c, endSec: Number(dur.toFixed(1)) }
                                  : c,
                              ),
                            }
                          : entry,
                      ),
                    );
                  }
                }}
                onEnded={() => {
                  setPlaying(false);
                  audioRef.current?.pause();
                }}
                className="w-full h-full object-cover transition-transform"
                style={{ transform: `scale(${state.zoom})` }}
              />
            ) : (
              <div className="relative w-full h-full flex items-center justify-center">
                <img
                  src="/src/assets/images/studio_banner_editor_16x9_1798059545419.jpg"
                  alt="Aperçu de l’éditeur vidéo NEXORA AI"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/75 via-[#0F172A]/25 to-transparent flex flex-col items-center justify-center text-center p-6 text-white">
                  <p className="font-semibold text-sm mb-1 drop-shadow-sm">{selectedClip?.label}</p>
                  <p className="text-xs text-white/90 max-w-xs">Importez un clip vidéo pour l’aperçu en temps réel et l’export WebM</p>
                </div>
              </div>
            )}

            {state.overlayText && (
              <div className="absolute bottom-5 left-4 right-4 px-3 py-2 rounded-lg bg-[#111827]/80 text-white text-center text-sm font-bold">
                {state.sticker ? `${state.sticker} ` : ''}
                {state.overlayText}
              </div>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                disabled={!selectedClip?.url}
                className="btn-cyan px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'Pause' : 'Lecture'}</span>
              </button>
              <button
                type="button"
                onClick={() => commit((p) => ({ ...p, muted: !p.muted }))}
                className="p-2 rounded-lg border border-[#E2E8F0] bg-white text-[#111827]"
              >
                {state.muted ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
            <div className="text-xs font-mono text-[#64748B] tabular-nums">
              {state.aspect} · {state.speed}x · Zoom {Math.round(state.zoom * 100)}%
            </div>
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Inspector */}
        <div className="lg:col-span-5 card-light p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#111827]">Réglages du montage</h2>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1.5">Recadrage / Format</label>
            <div className="grid grid-cols-3 gap-2">
              {(['9:16', '16:9', '1:1'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => commit((p) => ({ ...p, aspect: r }))}
                  className={`py-2 rounded-lg text-xs font-semibold border ${
                    state.aspect === r ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0091EA]' : 'bg-white border-[#E2E8F0] text-[#64748B]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">Vitesse ({state.speed}x)</label>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.25}
                value={state.speed}
                onChange={(e) => commit((p) => ({ ...p, speed: Number(e.target.value) }))}
                className="w-full accent-[#00BFFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">Zoom ({Math.round(state.zoom * 100)}%)</label>
              <input
                type="range"
                min={1}
                max={1.8}
                step={0.05}
                value={state.zoom}
                onChange={(e) => commit((p) => ({ ...p, zoom: Number(e.target.value) }))}
                className="w-full accent-[#00BFFF]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Volume ({state.muted ? 0 : Math.round(state.volume * 100)}%)</label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={state.muted ? 0 : state.volume}
              onChange={(e) => commit((p) => ({ ...p, volume: Number(e.target.value), muted: Number(e.target.value) === 0 }))}
              className="w-full accent-[#00BFFF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Texte personnalisé</label>
            <input
              type="text"
              value={state.overlayText}
              onChange={(e) => commit((p) => ({ ...p, overlayText: e.target.value }))}
              placeholder="Ajouter un titre à l’écran"
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">Sticker / repère</label>
              <select
                value={state.sticker}
                onChange={(e) => commit((p) => ({ ...p, sticker: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              >
                <option value="">Aucun</option>
                <option value="NOUVEAU">NOUVEAU</option>
                <option value="ASTUCE">ASTUCE</option>
                <option value="TOP 3">TOP 3</option>
                <option value="INFO">INFO</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">Transition</label>
              <select
                value={state.transition}
                onChange={(e) => commit((p) => ({ ...p, transition: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              >
                <option>Fondu</option>
                <option>Coupe franche</option>
                <option>Zoom</option>
                <option>Glissement</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-2 text-xs">
            <span className="text-[#64748B] truncate">Audio : {state.musicLabel}</span>
            <button
              type="button"
              onClick={() => musicRef.current?.click()}
              className="text-[#0091EA] font-semibold whitespace-nowrap shrink-0"
            >
              Importer musique
            </button>
          </div>
        </div>
      </div>

      {/* Multi-track Timeline */}
      <div className="card-light p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[#111827]">Timeline multipiste</h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={splitSelected}
              className="px-3 py-1.5 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] inline-flex items-center gap-1"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Découper</span>
            </button>
            <button
              type="button"
              onClick={() => moveClip(selectedId, -1)}
              className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#111827]"
              title="Déplacer à gauche"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => moveClip(selectedId, 1)}
              className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#111827]"
              title="Déplacer à droite"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => deleteClip(selectedId)}
              className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-red-600"
              title="Supprimer clip"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-[#ECFAFF] border border-[#00BFFF]/40 text-xs font-semibold text-[#0091EA] inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Clip</span>
            </button>
          </div>
        </div>

        <div className="space-y-2.5 overflow-x-auto pb-2">
          <div className="flex items-center gap-2 min-w-[540px]">
            <span className="w-20 text-xs font-semibold text-[#64748B] shrink-0">Vidéo</span>
            <div className="flex-1 flex gap-2">
              {state.clips.map((c) => {
                const dur = Math.max(1, c.endSec - c.startSec);
                const active = c.id === selectedClip?.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    style={{ flexGrow: dur }}
                    className={`h-12 px-3 rounded-lg text-left transition-all border ${
                      active
                        ? 'bg-[#ECFAFF] border-[#00BFFF] text-[#0F172A] shadow-sm'
                        : 'bg-[#F5F7FA] border-[#E2E8F0] text-[#64748B] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <p className="text-xs font-semibold truncate">{c.label}</p>
                    <p className="text-[10px] font-mono tabular-nums">{c.startSec}s — {c.endSec}s</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 min-w-[540px]">
            <span className="w-20 text-xs font-semibold text-[#64748B] shrink-0">Texte</span>
            <div className="flex-1 h-9 px-3 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] flex items-center text-xs text-[#111827]">
              {state.overlayText || 'Aucun texte'}
            </div>
          </div>

          <div className="flex items-center gap-2 min-w-[540px]">
            <span className="w-20 text-xs font-semibold text-[#64748B] shrink-0">Audio</span>
            <div className="flex-1 h-9 px-3 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
              <span>{state.musicLabel}</span>
              <span className="font-mono">{state.muted ? 'Muet' : `${Math.round(state.volume * 100)}%`}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
