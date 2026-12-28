import { useRef, useState } from 'react';
import {
  FileArchive,
  Lock,
  Sparkles,
  Play,
  Upload,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';

interface LandingViewProps {
  onFileSelected: (file: File) => void;
  onStartDemo: () => void;
  loading: boolean;
  progress: number;
  progressLabel: string;
  error: string | null;
}

const PREVIEW_CARDS = [
  {
    emoji: '👑',
    title: 'Protagonista',
    stat: '37%',
    bg: 'linear-gradient(155deg, #facc15 0%, #ff7a00 100%)',
    fg: '#08070d',
    rotate: '-rotate-6',
    offset: 'translate-y-4',
  },
  {
    emoji: '🦇',
    title: 'El Vampiro',
    stat: '3:14 am',
    bg: 'linear-gradient(160deg, #1b0b3b 0%, #7c3aed 100%)',
    fg: '#ffffff',
    rotate: 'rotate-0',
    offset: 'z-10 scale-105',
  },
  {
    emoji: '🔪',
    title: 'Mata-Charlas',
    stat: '56×',
    bg: 'linear-gradient(155deg, #ff2d75 0%, #ff5c39 100%)',
    fg: '#08070d',
    rotate: 'rotate-6',
    offset: 'translate-y-4',
  },
];

export function LandingView({
  onFileSelected,
  onStartDemo,
  loading,
  progress,
  progressLabel,
  error,
}: LandingViewProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#07060b] text-white noise-overlay">
      {/* Bold subtle background ring */}
      <div className="pointer-events-none absolute -top-44 -right-44 h-[520px] w-[520px] rounded-full border-[52px] border-[#1ed760]/[0.07] animate-spin-slow" />
      <div className="pointer-events-none absolute -bottom-48 -left-48 h-[460px] w-[460px] rounded-full bg-[#8b5cf6]/15 blur-[130px]" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col px-5 py-6 sm:px-8 sm:py-8">
        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1ed760] text-[#07060b]">
              <Sparkles className="h-5 w-5" strokeWidth={2.6} />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight">
              Chat Wrapped
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1.5 text-[11px] font-bold text-white/85">
            <Lock className="h-3.5 w-3.5 text-[#1ed760]" />
            <span>100% privado</span>
          </div>
        </header>

        {/* Main Hero */}
        <main className="my-auto flex flex-col items-center py-8 text-center sm:py-12">
          {/* Story cards preview fan */}
          <div className="animate-pop-in mb-8 flex items-center justify-center -space-x-3 sm:-space-x-2">
            {PREVIEW_CARDS.map((c) => (
              <div
                key={c.title}
                className={`flex h-28 w-20 flex-col justify-between rounded-2xl p-2.5 text-left shadow-2xl transition-transform duration-300 hover:scale-110 sm:h-32 sm:w-24 sm:p-3 ${c.rotate} ${c.offset}`}
                style={{ background: c.bg, color: c.fg }}
              >
                <span className="text-2xl leading-none sm:text-3xl">{c.emoji}</span>
                <div>
                  <p className="font-display text-xs font-extrabold leading-none sm:text-sm">
                    {c.stat}
                  </p>
                  <p className="mt-0.5 text-[8px] font-extrabold uppercase tracking-wider opacity-75 sm:text-[9px]">
                    {c.title}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <h1
            className="animate-pop-in font-display max-w-3xl text-5xl font-extrabold leading-[0.92] tracking-[-0.04em] sm:text-7xl"
            style={{ animationDelay: '70ms' }}
          >
            Tu grupo,{' '}
            <span className="text-[#1ed760]">en modo Wrapped.</span>
          </h1>

          <p
            className="animate-pop-in mt-4 max-w-md text-base leading-relaxed text-white/70 sm:text-lg"
            style={{ animationDelay: '130ms' }}
          >
            Sube el <strong className="text-white">.zip</strong> de tu chat de WhatsApp y saca las stories, premios y tarjetas <strong className="text-white">9:16</strong> de cada amigo.
          </p>

          {/* Drop zone */}
          <div
            className="animate-pop-in mt-8 w-full max-w-md"
            style={{ animationDelay: '190ms' }}
          >
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              onClick={() => !loading && inputRef.current?.click()}
              className={`group cursor-pointer rounded-3xl border-2 border-dashed p-6 transition-all duration-200 sm:p-7 ${
                dragging
                  ? 'scale-[1.02] border-[#1ed760] bg-[#1ed760]/15'
                  : 'border-white/20 bg-white/[0.04] hover:border-[#1ed760]/80 hover:bg-white/[0.07]'
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".zip,.txt,application/zip,text/plain"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />

              {loading ? (
                <div className="flex flex-col items-center py-3">
                  <Sparkles className="mb-3 h-8 w-8 animate-spin text-[#1ed760]" />
                  <p className="font-display text-base font-bold">{progressLabel || 'Analizando…'}</p>
                  <div className="mt-3 h-2 w-full max-w-[220px] overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-[#1ed760] transition-all duration-300"
                      style={{ width: `${Math.max(8, progress)}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1ed760] text-[#07060b] transition-transform group-hover:scale-110">
                    <FileArchive className="h-6 w-6" strokeWidth={2.4} />
                  </div>
                  <p className="font-display text-lg font-extrabold">
                    Arrastra tu .zip o .txt aquí
                  </p>
                  <p className="mt-1 text-xs text-white/55">
                    Procesado en tu navegador · Sin subir nada
                  </p>
                  <div className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1ed760] px-6 py-3 text-sm font-extrabold text-[#07060b] transition group-hover:brightness-110">
                    <Upload className="h-4 w-4" strokeWidth={2.6} />
                    Elegir archivo de WhatsApp
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-3 flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-left text-xs text-rose-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-3.5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onStartDemo}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-white/20"
              >
                <Play className="h-3.5 w-3.5 fill-current text-[#facc15]" />
                Ver demo
              </button>

              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-white/60 transition hover:text-white"
              >
                ¿Cómo exporto el chat?
                {showGuide ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            </div>

            {showGuide && (
              <div className="animate-pop-in mt-4 grid gap-3 rounded-2xl bg-white/[0.06] p-4 text-left text-xs sm:grid-cols-2">
                <div>
                  <p className="mb-1 font-display font-extrabold text-[#1ed760]">iPhone</p>
                  <p className="leading-relaxed text-white/70">
                    Grupo → Nombre arriba → <strong>Exportar chat</strong> → <strong>Sin archivos</strong> → Sube el .zip.
                  </p>
                </div>
                <div>
                  <p className="mb-1 font-display font-extrabold text-[#22d3ee]">Android</p>
                  <p className="leading-relaxed text-white/70">
                    Grupo → <strong>⋮</strong> → Más → <strong>Exportar chat</strong> → <strong>Sin archivos</strong> → Sube el .zip/.txt.
                  </p>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Minimal Footer */}
        <footer className="flex flex-col items-center justify-between gap-2 pt-4 text-[11px] font-medium text-white/45 sm:flex-row">
          <p>1 premio protagonista por slide · 1 título único por amigo</p>
          <p>Hecho para compartir en el grupo</p>
        </footer>
      </div>
    </div>
  );
}
