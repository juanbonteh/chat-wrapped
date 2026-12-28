import { useRef, useState } from 'react';
import {
  FileArchive,
  Lock,
  Sparkles,
  Play,
  Upload,
  Smartphone,
  Share2,
  Award,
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

const TEASER_AWARDS = [
  { emoji: '👑', label: 'Protagonista', color: '#facc15' },
  { emoji: '🦉', label: 'El Vampiro', color: '#a855f7' },
  { emoji: '👻', label: 'El Fantasma', color: '#94a3b8' },
  { emoji: '🔪', label: 'Mata-Charlas', color: '#ff3d81' },
  { emoji: '😂', label: 'El Comediante', color: '#facc15' },
  { emoji: '🎙️', label: 'El Podcaster', color: '#ff6b2b' },
  { emoji: '🧱', label: 'El Novelista', color: '#fb7185' },
  { emoji: '⚡', label: 'Metralleta', color: '#22d3ee' },
  { emoji: '🏷️', label: 'Stickerólogo', color: '#1ed760' },
  { emoji: '🕵️', label: 'El Arrepentido', color: '#c084fc' },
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
    <div className="relative min-h-screen w-full overflow-hidden bg-[#08070d] text-white noise-overlay">
      {/* Ambient glowing blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="animate-float-slow absolute -top-28 -left-24 h-[420px] w-[420px] rounded-full opacity-35 blur-[110px]"
          style={{ background: '#ff3d81' }}
        />
        <div
          className="animate-float-alt absolute top-1/4 -right-32 h-[460px] w-[460px] rounded-full opacity-30 blur-[120px]"
          style={{ background: '#8b5cf6' }}
        />
        <div
          className="animate-float-slow absolute -bottom-32 left-1/3 h-[420px] w-[420px] rounded-full opacity-25 blur-[120px]"
          style={{ background: '#1ed760' }}
        />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col px-5 py-6 sm:px-8 sm:py-8">
        {/* Top bar */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1ed760] via-[#8b5cf6] to-[#ff3d81] shadow-lg shadow-pink-500/20">
              <Sparkles className="h-5 w-5 text-[#08070d]" strokeWidth={2.5} />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight">
              Chat Wrapped
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-md">
            <Lock className="h-3.5 w-3.5 text-[#1ed760]" />
            <span>100% en tu navegador</span>
          </div>
        </header>

        {/* Hero */}
        <main className="my-auto flex flex-col items-center py-10 text-center sm:py-14">
          <div className="animate-pop-in mb-5 inline-flex items-center gap-2 rounded-full border border-[#1ed760]/30 bg-[#1ed760]/12 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#1ed760]">
            <span>Edición 2026</span>
            <span className="h-1 w-1 rounded-full bg-[#1ed760]" />
            <span>En español</span>
          </div>

          <h1
            className="animate-pop-in font-display max-w-3xl text-5xl font-extrabold leading-[0.98] tracking-tight sm:text-7xl"
            style={{ animationDelay: '60ms' }}
          >
            Tu grupo de WhatsApp,{' '}
            <span className="bg-gradient-to-r from-[#1ed760] via-[#facc15] to-[#ff3d81] bg-clip-text text-transparent">
              en modo Wrapped.
            </span>
          </h1>

          <p
            className="animate-pop-in mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg"
            style={{ animationDelay: '120ms' }}
          >
            Sube el <strong className="text-white">.zip</strong> o{' '}
            <strong className="text-white">.txt</strong> de tu chat y descubre quién cargó el grupo, quién es el vampiro, quién mata conversaciones y descarga tarjetas <strong className="text-white">9:16</strong> listas para mandar al grupo.
          </p>

          {/* Drop zone */}
          <div
            className="animate-pop-in mt-9 w-full max-w-xl"
            style={{ animationDelay: '180ms' }}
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
              className={`group relative cursor-pointer overflow-hidden rounded-3xl border-2 border-dashed p-7 transition-all duration-300 sm:p-9 ${
                dragging
                  ? 'scale-[1.02] border-[#1ed760] bg-[#1ed760]/15 shadow-2xl shadow-[#1ed760]/20'
                  : 'border-white/25 bg-white/[0.06] hover:border-[#1ed760]/70 hover:bg-white/[0.09]'
              } backdrop-blur-xl`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".zip,.txt,application/zip,text/plain"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />

              {loading ? (
                <div className="flex flex-col items-center py-4">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1ed760] to-[#22d3ee]">
                    <Sparkles className="h-7 w-7 animate-spin text-[#08070d]" />
                  </div>
                  <p className="font-display text-lg font-bold">{progressLabel || 'Analizando…'}</p>
                  <div className="mt-4 h-2.5 w-full max-w-xs overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#1ed760] via-[#facc15] to-[#ff3d81] transition-all duration-300"
                      style={{ width: `${Math.max(8, progress)}%` }}
                    />
                  </div>
                  <p className="mt-2 font-mono-data text-xs text-white/60">{Math.round(progress)}%</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1ed760] via-[#22d3ee] to-[#8b5cf6] shadow-xl shadow-[#1ed760]/20 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                    <FileArchive className="h-8 w-8 text-[#08070d]" strokeWidth={2.2} />
                  </div>
                  <p className="font-display text-xl font-bold sm:text-2xl">
                    Arrastra tu <span className="text-[#1ed760]">.zip</span> o{' '}
                    <span className="text-[#22d3ee]">.txt</span> aquí
                  </p>
                  <p className="mt-1.5 text-sm text-white/65">
                    o toca para seleccionarlo desde tu celular o PC
                  </p>

                  <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1ed760] px-6 py-3 text-sm font-extrabold text-[#08070d] shadow-lg shadow-[#1ed760]/30 transition-transform group-hover:scale-105">
                    <Upload className="h-4 w-4" strokeWidth={2.5} />
                    Elegir archivo de WhatsApp
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-left text-sm text-rose-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            {/* Secondary action: Demo */}
            <div className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onStartDemo}
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20 sm:w-auto"
              >
                <Play className="h-4 w-4 fill-current text-[#facc15]" />
                Ver ejemplo interactivo
              </button>

              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-white/70 transition hover:text-white"
              >
                ¿Cómo exporto mi chat?
                {showGuide ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
            </div>

            {/* Export guide */}
            {showGuide && (
              <div className="animate-pop-in mt-4 grid gap-3 rounded-2xl border border-white/15 bg-white/[0.06] p-5 text-left text-sm backdrop-blur-lg sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 font-display text-sm font-bold text-[#1ed760]">En iPhone (iOS)</p>
                  <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-white/75">
                    <li>Abre tu grupo en WhatsApp.</li>
                    <li>Toca el nombre del grupo arriba.</li>
                    <li>Baja hasta <strong>Exportar chat</strong>.</li>
                    <li>Elige <strong>Sin archivos</strong> (más rápido y liviano).</li>
                    <li>Guarda o sube el <strong>.zip</strong> aquí.</li>
                  </ol>
                </div>
                <div>
                  <p className="mb-1.5 font-display text-sm font-bold text-[#22d3ee]">En Android</p>
                  <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-white/75">
                    <li>Abre tu grupo en WhatsApp.</li>
                    <li>Toca los tres puntos <strong>⋮</strong> → <strong>Más</strong>.</li>
                    <li>Elige <strong>Exportar chat</strong>.</li>
                    <li>Toca <strong>Sin archivos</strong>.</li>
                    <li>Sube el <strong>.zip</strong> o <strong>.txt</strong> generado.</li>
                  </ol>
                </div>
              </div>
            )}
          </div>

          {/* Award marquee badges */}
          <div className="mt-10 flex max-w-3xl flex-wrap items-center justify-center gap-2">
            {TEASER_AWARDS.map((a) => (
              <span
                key={a.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white/85 backdrop-blur-md"
              >
                <span>{a.emoji}</span>
                <span>{a.label}</span>
              </span>
            ))}
          </div>

          {/* Feature pills */}
          <div className="mt-10 grid w-full max-w-3xl gap-3 text-left sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md">
              <Smartphone className="mb-2 h-5 w-5 text-[#1ed760]" />
              <p className="font-display text-sm font-bold">14 stories interactivas</p>
              <p className="mt-1 text-xs leading-relaxed text-white/60">
                Navega con tap, swipe o flechas. Animado y listo para celular y PC.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md">
              <Award className="mb-2 h-5 w-5 text-[#facc15]" />
              <p className="font-display text-sm font-bold">Premios sin filtro</p>
              <p className="mt-1 text-xs leading-relaxed text-white/60">
                Rankings, dúo inseparable, tiempos de respuesta, risas y roasts con datos reales.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md">
              <Share2 className="mb-2 h-5 w-5 text-[#ff3d81]" />
              <p className="font-display text-sm font-bold">Tarjetas 9:16 PNG</p>
              <p className="mt-1 text-xs leading-relaxed text-white/60">
                Descarga cada slide o la ficha individual de cada amigo en alta resolución.
              </p>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-white/50 sm:flex-row">
          <p className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-[#1ed760]" />
            Tus mensajes nunca salen de tu dispositivo. Todo se calcula localmente en memoria.
          </p>
          <p>Hecho para compartir en el grupo 💬</p>
        </footer>
      </div>
    </div>
  );
}
