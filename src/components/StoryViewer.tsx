import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Share2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  LayoutGrid,
  SlidersHorizontal,
  X,
  Check,
  Loader2,
  Film,
} from 'lucide-react';
import type { GroupWrappedStats } from '../types';
import { buildSlides } from './StorySlides';
import { downloadNodeAsPng, shareNodeAsPng } from '../lib/exportCard';
import { playFanfare, playSlideTone } from '../lib/sound';

interface StoryViewerProps {
  stats: GroupWrappedStats;
  onOpenSummary: () => void;
  onOpenSettings: () => void;
  onOpenVideoExport: () => void;
  onResetFile: () => void;
  hideSettings?: boolean;
}

const SLIDE_DURATION_MS = 6500;

export function StoryViewer({
  stats,
  onOpenSummary,
  onOpenSettings,
  onOpenVideoExport,
  onResetFile,
  hideSettings = false,
}: StoryViewerProps) {
  const slides = useMemo(() => buildSlides(stats), [stats]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exporting, setExporting] = useState<'none' | 'download' | 'share'>('none');
  const [toast, setToast] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const pointerDownTime = useRef<number>(0);

  const currentSlide = slides[Math.min(index, slides.length - 1)];

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }, []);

  const goNext = useCallback(() => {
    setProgress(0);
    setIndex((prev) => {
      if (prev >= slides.length - 1) {
        onOpenSummary();
        return prev;
      }
      const next = prev + 1;
      if (soundOn) playSlideTone(next);
      return next;
    });
  }, [slides.length, onOpenSummary, soundOn]);

  const goPrev = useCallback(() => {
    setProgress(0);
    setIndex((prev) => {
      const next = Math.max(0, prev - 1);
      if (soundOn && next !== prev) playSlideTone(next);
      return next;
    });
  }, [soundOn]);

  // Confetti en la slide final
  useEffect(() => {
    if (currentSlide?.id === 'poster') {
      if (soundOn) playFanfare();
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.65 },
        colors: ['#1ed760', '#facc15', '#ff3d81', '#22d3ee', '#8b5cf6'],
      });
    }
  }, [currentSlide?.id, soundOn]);

  // Auto-advance timer
  useEffect(() => {
    if (paused || exporting !== 'none') return;
    const stepMs = 60;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / SLIDE_DURATION_MS) * 100;
        if (next >= 100) {
          return 100;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [paused, exporting, index]);

  useEffect(() => {
    if (progress >= 100) {
      if (index < slides.length - 1) {
        goNext();
      } else {
        setPaused(true);
      }
    }
  }, [progress, index, slides.length, goNext]);

  // Teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'Escape') {
        onOpenSummary();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, onOpenSummary]);

  const handleDownload = async () => {
    if (!cardRef.current || exporting !== 'none') return;
    setPaused(true);
    setExporting('download');
    try {
      await downloadNodeAsPng(
        cardRef.current,
        `${stats.groupName}-${stats.periodLabel}-${currentSlide.id}`
      );
      showToast('Tarjeta descargada en PNG 9:16');
    } catch {
      showToast('No se pudo exportar. Intenta de nuevo.');
    } finally {
      setExporting('none');
    }
  };

  const handleShare = async () => {
    if (!cardRef.current || exporting !== 'none') return;
    setPaused(true);
    setExporting('share');
    try {
      const res = await shareNodeAsPng(
        cardRef.current,
        `${stats.groupName}-${stats.periodLabel}-${currentSlide.id}`,
        `${stats.groupName} Wrapped ${stats.periodLabel}`
      );
      showToast(res === 'shared' ? '¡Compartido!' : 'Imagen descargada lista para enviar');
    } catch {
      // Cancelado por usuario en share sheet
    } finally {
      setExporting('none');
    }
  };

  const handleZoneClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const elapsed = Date.now() - pointerDownTime.current;
    if (elapsed > 260) return; // Fue un long-press para pausar
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width * 0.32) {
      goPrev();
    } else {
      goNext();
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#05040a] sm:px-4 sm:py-5">
      {/* Desktop ambient glow matching current slide */}
      <div
        className={`pointer-events-none absolute inset-0 opacity-40 blur-3xl transition-all duration-700 ${currentSlide.themeClass}`}
        style={currentSlide.style}
      />

      {/* Desktop Top Utility Bar */}
      <div className="relative z-20 mb-3 hidden w-full max-w-[405px] items-center justify-between px-1 sm:flex">
        <button
          type="button"
          onClick={onResetFile}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white/85 backdrop-blur-md hover:bg-white/20"
        >
          <X className="h-3.5 w-3.5" />
          Nuevo chat
        </button>

        <div className="flex items-center gap-1.5">
          {!hideSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white/85 backdrop-blur-md hover:bg-white/20"
              title="Año y nombres"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Ajustar
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSummary}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white/85 backdrop-blur-md hover:bg-white/20"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Resumen
          </button>
        </div>
      </div>

      {/* Main wrapper with side arrows on desktop */}
      <div className="relative z-20 flex w-full items-center justify-center gap-4">
        <button
          type="button"
          onClick={goPrev}
          disabled={index === 0}
          className="hidden h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/20 disabled:opacity-25 sm:flex"
          aria-label="Anterior"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        {/* 9:16 Story Card */}
        <div
          ref={cardRef}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(dx) > 48) {
              if (dx < 0) goNext();
              else goPrev();
            }
          }}
          onPointerDown={() => {
            pointerDownTime.current = Date.now();
          }}
          className={`noise-overlay relative flex h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden text-white sm:h-auto sm:aspect-[9/16] sm:w-[392px] sm:rounded-[32px] sm:border sm:border-white/15 sm:shadow-[0_25px_90px_-20px_rgba(0,0,0,0.9)] ${currentSlide.themeClass}`}
          style={currentSlide.style}
        >
          {/* Subtle light sheen inside card */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/15 to-transparent z-[1]" />

          {/* Story progress bars (excluded from PNG export) */}
          <div
            data-export-ignore="true"
            className="relative z-30 flex flex-col gap-2 px-4 pt-3 sm:pt-3.5"
          >
            <div className="flex gap-[3px]">
              {slides.map((sl, i) => {
                const width = i < index ? 100 : i === index ? progress : 0;
                const darkInk = currentSlide.isDarkChrome === false;
                return (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => {
                      setIndex(i);
                      setProgress(0);
                    }}
                    className={`h-[3px] flex-1 overflow-hidden rounded-full ${
                      darkInk ? 'bg-black/25' : 'bg-white/28'
                    }`}
                    aria-label={`Ir a ${sl.label}`}
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-75 ease-linear ${
                        darkInk ? 'bg-black' : 'bg-white'
                      }`}
                      style={{ width: `${width}%` }}
                    />
                  </button>
                );
              })}
            </div>

            {/* In-card top controls (ignored on PNG) */}
            <div
              className={`flex items-center justify-between ${
                currentSlide.isDarkChrome === false ? 'text-black' : 'text-white/90'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md ${
                    currentSlide.isDarkChrome === false
                      ? 'bg-black/15 hover:bg-black/25'
                      : 'bg-black/35 hover:bg-black/55'
                  }`}
                  aria-label={paused ? 'Reanudar' : 'Pausar'}
                >
                  {paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setSoundOn((s) => !s)}
                  className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md ${
                    currentSlide.isDarkChrome === false
                      ? 'bg-black/15 hover:bg-black/25'
                      : 'bg-black/35 hover:bg-black/55'
                  }`}
                  aria-label={soundOn ? 'Silenciar' : 'Activar sonido'}
                >
                  {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                </button>
                <span className="ml-1 font-mono-data text-[10px] font-extrabold opacity-80">
                  {index + 1}/{slides.length}
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:hidden">
                {!hideSettings && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md ${
                      currentSlide.isDarkChrome === false ? 'bg-black/15' : 'bg-black/35'
                    }`}
                    aria-label="Ajustar"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenSummary}
                  className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md ${
                    currentSlide.isDarkChrome === false ? 'bg-black/15' : 'bg-black/35'
                  }`}
                  aria-label="Resumen"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onResetFile}
                  className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md ${
                    currentSlide.isDarkChrome === false ? 'bg-black/15' : 'bg-black/35'
                  }`}
                  aria-label="Salir"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Slide Content */}
          <div
            key={`${currentSlide.id}-${stats.selectedYear}-${stats.groupName}`}
            onClick={handleZoneClick}
            className="relative z-10 flex flex-1 cursor-pointer flex-col px-6 pb-5 pt-4 select-none"
          >
            {currentSlide.render(stats)}
          </div>

          {/* Bottom floating export actions inside mobile safe area (ignored on PNG) */}
          <div
            data-export-ignore="true"
            className="relative z-30 flex items-center justify-center gap-2 px-5 pb-4 pt-1 sm:hidden"
          >
            <button
              type="button"
              onClick={handleDownload}
              disabled={exporting !== 'none'}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-black/45 px-3 py-2.5 text-xs font-extrabold text-white backdrop-blur-md border border-white/15"
            >
              {exporting === 'download' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              PNG
            </button>
            <button
              type="button"
              onClick={() => {
                setPaused(true);
                onOpenVideoExport();
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-black/45 px-3 py-2.5 text-xs font-extrabold text-white backdrop-blur-md border border-white/15"
            >
              <Film className="h-3.5 w-3.5 text-[#facc15]" />
              Video
            </button>
            <button
              type="button"
              onClick={handleShare}
              disabled={exporting !== 'none'}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1ed760] px-3 py-2.5 text-xs font-extrabold text-[#08070d]"
            >
              {exporting === 'share' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Share2 className="h-3.5 w-3.5" />
              )}
              Enviar
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={goNext}
          className="hidden h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/20 sm:flex"
          aria-label="Siguiente"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>

      {/* Desktop Bottom Export Controls */}
      <div className="relative z-20 mt-4 hidden w-full max-w-[392px] items-center justify-center gap-2 sm:flex">
        <button
          type="button"
          onClick={handleDownload}
          disabled={exporting !== 'none'}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-2.5 text-xs font-extrabold text-white backdrop-blur-md transition hover:bg-white/20"
        >
          {exporting === 'download' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          PNG 9:16
        </button>
        <button
          type="button"
          onClick={() => {
            setPaused(true);
            onOpenVideoExport();
          }}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#facc15]/40 bg-[#facc15]/15 px-3 py-2.5 text-xs font-extrabold text-[#facc15] backdrop-blur-md transition hover:bg-[#facc15]/25"
        >
          <Film className="h-3.5 w-3.5" />
          Video
        </button>
        <button
          type="button"
          onClick={handleShare}
          disabled={exporting !== 'none'}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1ed760] px-3 py-2.5 text-xs font-extrabold text-[#08070d] transition hover:brightness-110"
        >
          {exporting === 'share' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Share2 className="h-3.5 w-3.5" />
          )}
          Compartir
        </button>
      </div>

      {/* Slide label pills (desktop scrollable) */}
      <div className="no-scrollbar relative z-20 mt-3 hidden max-w-3xl gap-1.5 overflow-x-auto px-2 pb-1 sm:flex">
        {slides.map((sl, i) => (
          <button
            key={sl.id}
            type="button"
            onClick={() => {
              setIndex(i);
              setProgress(0);
            }}
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
              i === index
                ? 'bg-white text-[#08070d]'
                : 'bg-white/8 text-white/60 hover:bg-white/15 hover:text-white'
            }`}
          >
            {sl.label}
          </button>
        ))}
      </div>

      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#1ed760]/40 bg-[#12101c]/95 px-4 py-2 text-xs font-bold text-white shadow-2xl backdrop-blur-md sm:bottom-6">
          <Check className="h-4 w-4 text-[#1ed760]" />
          {toast}
        </div>
      )}
    </div>
  );
}
