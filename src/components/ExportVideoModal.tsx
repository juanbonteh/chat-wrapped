import { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Film,
  Download,
  Share2,
  Music,
  VolumeX,
  Loader2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import type { GroupWrappedStats } from '../types';
import { buildSlides } from './StorySlides';
import { StaticRenderContext } from '../lib/staticMode';
import {
  captureSlideElement,
  recordSlidesToVideo,
  triggerVideoDownload,
  type VideoExportResult,
} from '../lib/exportVideo';

interface ExportVideoModalProps {
  stats: GroupWrappedStats;
  onClose: () => void;
}

type Stage = 'config' | 'working' | 'done' | 'error';

export function ExportVideoModal({ stats, onClose }: ExportVideoModalProps) {
  const slides = useMemo(() => buildSlides(stats), [stats]);
  const [stage, setStage] = useState<Stage>('config');
  const [secondsPerSlide, setSecondsPerSlide] = useState<number>(2.4);
  const [withMusic, setWithMusic] = useState<boolean>(true);
  const [phaseLabel, setPhaseLabel] = useState('');
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeCaptureIdx, setActiveCaptureIdx] = useState<number>(-1);
  const [result, setResult] = useState<VideoExportResult | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const cancelledRef = useRef(false);

  // Limpiar object URL al cerrar
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (result?.url) {
        URL.revokeObjectURL(result.url);
      }
    };
  }, [result?.url]);

  const estDuration = Math.round(slides.length * secondsPerSlide);

  const startExport = async () => {
    cancelledRef.current = false;
    setErrorMsg(null);
    setStage('working');
    setProgress(2);
    setPhaseLabel('Preparando slides…');

    try {
      const canvases: HTMLCanvasElement[] = [];

      for (let i = 0; i < slides.length; i++) {
        if (cancelledRef.current) throw new Error('CANCELLED');
        setActiveCaptureIdx(i);
        setPhaseLabel(`Capturando slide ${i + 1} de ${slides.length}…`);
        setProgress(Math.round((i / slides.length) * 35));

        // Esperar a que React renderice el slide oculto
        await new Promise((r) => setTimeout(r, 90));
        if (!stageRef.current) throw new Error('No se pudo montar la vista de captura.');
        const c = await captureSlideElement(stageRef.current);
        canvases.push(c);
      }

      setActiveCaptureIdx(-1);
      if (cancelledRef.current) throw new Error('CANCELLED');

      const videoResult = await recordSlidesToVideo(canvases, {
        secondsPerSlide,
        withMusic,
        onProgress: (phase, pct) => {
          setPhaseLabel(phase);
          setProgress(35 + Math.round(pct * 0.65));
        },
        isCancelled: () => cancelledRef.current,
      });

      setResult(videoResult);
      setProgress(100);
      setStage('done');
    } catch (err) {
      if (err instanceof Error && err.message === 'CANCELLED') {
        setStage('config');
        setActiveCaptureIdx(-1);
        return;
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo generar el video en este navegador. Prueba Chrome o Safari actualizado.'
      );
      setStage('error');
      setActiveCaptureIdx(-1);
    }
  };

  const handleCancel = () => {
    if (stage === 'working') {
      cancelledRef.current = true;
    } else {
      onClose();
    }
  };

  const handleShare = async () => {
    if (!result) return;
    const file = new File(
      [result.blob],
      `${stats.groupName}-wrapped.${result.extension}`,
      { type: result.mimeType }
    );
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `${stats.groupName} Wrapped ${stats.periodLabel}`,
        });
        return;
      } catch {
        // cancelado por el usuario
      }
    }
    triggerVideoDownload(result, stats.groupName, stats.periodLabel);
  };

  const captureSlide = activeCaptureIdx >= 0 ? slides[activeCaptureIdx] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      {/* Opaque shield above capture stage so frames never flicker visibly */}
      <div className="fixed inset-0 z-[2] bg-black/85 backdrop-blur-md" />
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-white/15 bg-[#12101c] text-white shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1ed760] text-[#07060b]">
              <Film className="h-4 w-4" strokeWidth={2.4} />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold leading-tight">
                Exportar video 9:16
              </h2>
              <p className="text-[11px] text-white/55">
                {slides.length} slides · ~{estDuration} seg · 100% en tu dispositivo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {stage === 'config' && (
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-white/60">
                  Velocidad del video
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Rápido', sec: 1.7, sub: `~${Math.round(slides.length * 1.7)}s` },
                    { label: 'Ideal', sec: 2.4, sub: `~${Math.round(slides.length * 2.4)}s` },
                    { label: 'Calmado', sec: 3.2, sub: `~${Math.round(slides.length * 3.2)}s` },
                  ].map((opt) => {
                    const active = secondsPerSlide === opt.sec;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSecondsPerSlide(opt.sec)}
                        className={`rounded-2xl border px-3 py-2.5 text-center transition ${
                          active
                            ? 'border-[#1ed760] bg-[#1ed760]/15 text-[#1ed760]'
                            : 'border-white/10 bg-white/5 text-white/80 hover:bg-white/10'
                        }`}
                      >
                        <p className="text-xs font-extrabold">{opt.label}</p>
                        <p className="font-mono-data mt-0.5 text-[10px] opacity-75">{opt.sub}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setWithMusic((v) => !v)}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                  withMusic
                    ? 'border-[#1ed760]/50 bg-[#1ed760]/10'
                    : 'border-white/10 bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  {withMusic ? (
                    <Music className="h-5 w-5 text-[#1ed760]" />
                  ) : (
                    <VolumeX className="h-5 w-5 text-white/50" />
                  )}
                  <div>
                    <p className="text-xs font-extrabold">Música de fondo chill</p>
                    <p className="text-[11px] text-white/55">
                      Beat instrumental suave generado en el navegador
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                    withMusic ? 'bg-[#1ed760] text-[#07060b]' : 'bg-white/15 text-white/70'
                  }`}
                >
                  {withMusic ? 'ON' : 'OFF'}
                </span>
              </button>

              <p className="rounded-xl bg-white/[0.04] px-3.5 py-2.5 text-[11px] leading-relaxed text-white/60">
                Se genera en tiempo real dentro de tu navegador (<strong>no subimos nada</strong>). Mantén esta pestaña abierta durante los ~{estDuration} seg que dura la grabación.
              </p>

              <button
                type="button"
                onClick={startExport}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1ed760] px-6 py-3.5 text-sm font-extrabold text-[#07060b] transition hover:brightness-110"
              >
                <Film className="h-4 w-4" strokeWidth={2.5} />
                Generar video completo
              </button>
            </div>
          )}

          {stage === 'working' && (
            <div className="flex flex-col items-center py-6 text-center">
              <Loader2 className="mb-4 h-10 w-10 animate-spin text-[#1ed760]" />
              <p className="font-display text-lg font-extrabold">{phaseLabel}</p>
              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#1ed760] transition-all duration-200"
                  style={{ width: `${Math.max(4, progress)}%` }}
                />
              </div>
              <p className="mt-2 font-mono-data text-xs font-bold text-white/65">{progress}%</p>
              <p className="mt-3 text-[11px] text-white/50">
                No cambies de pestaña ni cierres esta ventana hasta terminar.
              </p>
              <button
                type="button"
                onClick={handleCancel}
                className="mt-5 rounded-full border border-white/20 px-5 py-2 text-xs font-bold text-white/75 hover:bg-white/10"
              >
                Cancelar
              </button>
            </div>
          )}

          {stage === 'done' && result && (
            <div className="space-y-4">
              <div className="mx-auto aspect-[9/16] max-h-[340px] overflow-hidden rounded-2xl border border-white/15 bg-black">
                <video
                  src={result.url}
                  controls
                  playsInline
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-white/65">
                <span>.{result.extension.toUpperCase()}</span>
                <span>·</span>
                <span>{result.durationSec} seg</span>
                <span>·</span>
                <span>{(result.blob.size / (1024 * 1024)).toFixed(1)} MB</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => triggerVideoDownload(result, stats.groupName, stats.periodLabel)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1ed760] px-4 py-3 text-xs font-extrabold text-[#07060b] hover:brightness-110"
                >
                  <Download className="h-4 w-4" />
                  Descargar
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-3 text-xs font-extrabold text-white hover:bg-white/20"
                >
                  <Share2 className="h-4 w-4" />
                  Compartir
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (result?.url) URL.revokeObjectURL(result.url);
                  setResult(null);
                  setStage('config');
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-bold text-white/60 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Volver a generar con otros ajustes
              </button>
            </div>
          )}

          {stage === 'error' && (
            <div className="space-y-4 py-2 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
                <AlertCircle className="h-6 w-6" />
              </div>
              <p className="text-sm font-bold text-rose-100">{errorMsg}</p>
              <button
                type="button"
                onClick={() => setStage('config')}
                className="rounded-full bg-white/10 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-white/20"
              >
                Reintentar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Offscreen static slide stage behind modal backdrop so browsers always paint fonts & emojis */}
      {captureSlide && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '0px',
            top: '0px',
            width: '392px',
            height: '697px',
            pointerEvents: 'none',
            zIndex: 0,
            overflow: 'hidden',
          }}
        >
          <StaticRenderContext.Provider value={true}>
            <div
              ref={stageRef}
              className={`export-static noise-overlay relative flex h-[697px] w-[392px] flex-col overflow-hidden px-6 pb-6 pt-12 text-white ${captureSlide.themeClass}`}
              style={captureSlide.style}
            >
              <div className="relative z-10 flex flex-1 flex-col">
                {captureSlide.render(stats)}
              </div>
            </div>
          </StaticRenderContext.Provider>
        </div>
      )}
    </div>
  );
}
