import type { CSSProperties, ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import type { GroupWrappedStats } from '../types';
import {
  DAYS_SHORT_MON_ES,
  fmtDurationMs,
  fmtHourCompact,
  fmtNum,
  shortName,
} from '../lib/format';
import { Avatar } from './Avatar';
import { CountUp } from './CountUp';

export interface SlideDefinition {
  id: string;
  label: string;
  themeClass: string;
  style?: CSSProperties;
  isDarkChrome?: boolean; // true = iconos/barras blancas, false = oscuros sobre fondo claro
  render: (stats: GroupWrappedStats) => ReactNode;
}

function SlideBrand({
  stats,
  ink = 'light',
  note,
}: {
  stats: GroupWrappedStats;
  ink?: 'light' | 'dark';
  note?: string;
}) {
  const muted = ink === 'dark' ? 'text-black/55' : 'text-white/55';
  const strong = ink === 'dark' ? 'text-black/85' : 'text-white/85';
  return (
    <div className={`mt-auto flex items-center justify-between pt-5 text-[10px] font-extrabold uppercase tracking-[0.16em] ${muted}`}>
      <span className="truncate pr-2">
        {note ?? `${stats.groupName} · ${stats.periodLabel}`}
      </span>
      <span className={`inline-flex shrink-0 items-center gap-1 ${strong}`}>
        <Sparkles className="h-3 w-3" />
        Wrapped
      </span>
    </div>
  );
}

function GraphicRings({ color = 'rgba(255,255,255,0.12)' }: { color?: string }) {
  return (
    <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72">
      <div
        className="animate-spin-slow h-full w-full rounded-full border-[26px]"
        style={{ borderColor: color }}
      />
    </div>
  );
}

function GraphicStripe({ color = 'rgba(0,0,0,0.08)' }: { color?: string }) {
  return (
    <div
      className="pointer-events-none absolute -bottom-16 -left-16 h-52 w-52 rounded-[44px] rotate-12 animate-float-alt"
      style={{ background: color }}
    />
  );
}

export function buildSlides(stats: GroupWrappedStats): SlideDefinition[] {
  const slides: SlideDefinition[] = [];

  // 1. PORTADA — Verde Spotify icónico con tinta negra de alto impacto
  slides.push({
    id: 'portada',
    label: 'Portada',
    themeClass: 'theme-hero',
    isDarkChrome: false,
    render: (s) => (
      <div className="relative flex h-full flex-col justify-between">
        <GraphicRings color="rgba(0,0,0,0.12)" />
        <GraphicStripe color="rgba(250,204,21,0.32)" />

        <div className="relative z-10 flex items-center justify-between pt-1">
          <span className="rounded-full bg-black px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#1ed760]">
            {s.isDemo ? 'Demo' : 'Edición ' + s.periodLabel}
          </span>
          <div className="flex items-center gap-1">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="eq-bar w-1 rounded-full bg-black"
                style={{ height: `${10 + (i % 2) * 8}px`, animationDelay: `${i * 0.14}s` }}
              />
            ))}
          </div>
        </div>

        <div className="relative z-10 my-auto">
          <p className="animate-pop-in text-xs font-extrabold uppercase tracking-[0.22em] text-black/70">
            El año entero de
          </p>
          <h1
            className="animate-pop-in font-display mt-2 break-words text-[3.1rem] font-extrabold leading-[0.9] tracking-[-0.04em] text-black"
            style={{ animationDelay: '70ms' }}
          >
            {s.groupName}
          </h1>

          <div
            className="animate-pop-in mt-7 flex items-center gap-3"
            style={{ animationDelay: '150ms' }}
          >
            <div className="flex -space-x-2.5">
              {s.members.slice(0, 5).map((m) => (
                <Avatar key={m.name} initials={m.initials} color={m.color} size="sm" ring />
              ))}
            </div>
            <span className="text-xs font-extrabold text-black/80">
              {s.members.length} personas · 0 filtros
            </span>
          </div>

          <p
            className="animate-pop-in mt-3 font-mono-data text-[11px] font-bold text-black/60"
            style={{ animationDelay: '220ms' }}
          >
            {s.dateRangeLabel}
          </p>
        </div>

        <div className="relative z-10">
          <SlideBrand stats={s} ink="dark" note="Toca para empezar →" />
        </div>
      </div>
    ),
  });

  // 2. EL NÚMERO GIGANTE (1 dato protagonista)
  slides.push({
    id: 'totales',
    label: 'Mensajes',
    themeClass: 'theme-totals',
    isDarkChrome: true,
    render: (s) => (
      <div className="relative flex h-full flex-col">
        <GraphicRings color="rgba(30,215,96,0.12)" />

        <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#1ed760]">
          En total enviaron
        </p>

        <div className="relative z-10 my-auto">
          <p className="animate-pop-in font-display text-[4.6rem] font-extrabold leading-[0.88] tracking-[-0.05em] text-[#1ed760]">
            <CountUp value={s.totalMessages} />
          </p>
          <p
            className="animate-pop-in font-display mt-1 text-3xl font-extrabold text-white"
            style={{ animationDelay: '80ms' }}
          >
            mensajes.
          </p>

          <div
            className="animate-pop-in mt-8 border-l-4 border-[#1ed760] pl-4"
            style={{ animationDelay: '180ms' }}
          >
            <p className="font-mono-data text-lg font-bold text-white">
              <CountUp value={s.totalWords} /> palabras
            </p>
            <p className="mt-0.5 text-sm leading-snug text-white/70">
              Eso {s.bookComparison}.
            </p>
          </div>

          <div
            className="animate-pop-in mt-7 flex gap-6"
            style={{ animationDelay: '260ms' }}
          >
            <div>
              <p className="font-display text-2xl font-extrabold text-[#facc15]">
                {s.longestGroupStreak} días
              </p>
              <p className="text-[11px] font-bold text-white/55">racha sin parar</p>
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold text-white">
                {fmtNum(s.avgMessagesPerActiveDay)}/día
              </p>
              <p className="text-[11px] font-bold text-white/55">promedio real</p>
            </div>
          </div>
        </div>

        <SlideBrand stats={s} />
      </div>
    ),
  });

  // 3. QUIÉN CARGÓ EL GRUPO (Podio editorial brutal)
  slides.push({
    id: 'podio',
    label: 'Podio',
    themeClass: 'theme-podium',
    isDarkChrome: false,
    render: (s) => {
      const top = s.members[0];
      const next = s.members.slice(1, 5);
      return (
        <div className="relative flex h-full flex-col">
          <GraphicStripe color="rgba(255,255,255,0.14)" />

          <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-black/70">
            ¿Quién cargó el chat?
          </p>

          <div className="relative z-10 my-auto">
            {top && (
              <div className="animate-pop-in">
                <p className="text-sm font-extrabold text-black/75">#1 indiscutible</p>
                <h2 className="font-display mt-1 text-[2.7rem] font-extrabold leading-[0.94] tracking-[-0.03em] text-black break-words">
                  {shortName(top.name, 16)}
                </h2>
                <p className="mt-2 font-mono-data text-2xl font-extrabold text-white">
                  {fmtNum(top.messageCount)}{' '}
                  <span className="text-sm font-bold text-black/70">
                    ({Math.round(top.sharePercent)}% del grupo)
                  </span>
                </p>
              </div>
            )}

            <div className="mt-8 space-y-3">
              {next.map((m, i) => {
                const widthPct = Math.max(8, (m.messageCount / (top?.messageCount || 1)) * 100);
                return (
                  <div
                    key={m.name}
                    className="animate-pop-in"
                    style={{ animationDelay: `${160 + i * 75}ms` }}
                  >
                    <div className="mb-1 flex items-baseline justify-between text-black">
                      <span className="font-display text-base font-extrabold truncate pr-2">
                        <span className="mr-2 font-mono-data text-xs text-black/55">#{m.rank}</span>
                        {shortName(m.name, 15)}
                      </span>
                      <span className="font-mono-data text-xs font-extrabold text-black/80">
                        {fmtNum(m.messageCount)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/20">
                      <div
                        className="animate-grow-x h-full rounded-full bg-black"
                        style={{ width: `${widthPct}%`, animationDelay: `${220 + i * 75}ms` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <SlideBrand stats={s} ink="dark" />
        </div>
      );
    },
  });

  // 4. MES PICO (Solo barras mensuales limpias y grandes)
  slides.push({
    id: 'mes',
    label: 'Mes Pico',
    themeClass: 'theme-month',
    isDarkChrome: true,
    render: (s) => {
      const maxM = Math.max(...s.monthlyCounts.map((m) => m.count), 1);
      return (
        <div className="relative flex h-full flex-col">
          <GraphicRings color="rgba(255,255,255,0.08)" />

          <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#93c5fd]">
            El ritmo del año
          </p>

          <div className="relative z-10 my-auto">
            <p className="animate-pop-in text-sm font-bold text-white/75">
              Su mes más intenso fue
            </p>
            <h2
              className="animate-pop-in font-display mt-1 text-[3.4rem] font-extrabold leading-[0.9] tracking-[-0.04em] text-[#facc15]"
              style={{ animationDelay: '70ms' }}
            >
              {s.peakMonth.label}
            </h2>
            <p
              className="animate-pop-in mt-2 font-mono-data text-lg font-bold text-white"
              style={{ animationDelay: '130ms' }}
            >
              {fmtNum(s.peakMonth.count)} mensajes
            </p>

            {/* Full-bleed bars without box */}
            <div className="mt-10 flex h-40 items-end justify-between gap-1.5">
              {s.monthlyCounts.map((m, i) => {
                const isPeak = m.month === s.peakMonth.month;
                const pct = Math.max(m.count > 0 ? 10 : 3, (m.count / maxM) * 100);
                return (
                  <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className="animate-grow-y w-full rounded-t-md"
                        style={{
                          height: `${pct}%`,
                          backgroundColor: isPeak ? '#facc15' : 'rgba(255,255,255,0.32)',
                          animationDelay: `${i * 40}ms`,
                        }}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-extrabold uppercase ${
                        isPeak ? 'text-[#facc15]' : 'text-white/55'
                      }`}
                    >
                      {m.shortLabel.slice(0, 1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <SlideBrand stats={s} />
        </div>
      );
    },
  });

  // 5. EL DÍA RÉCORD (slide propia, cero ruido)
  slides.push({
    id: 'dia-record',
    label: 'Día Récord',
    themeClass: 'theme-busiest',
    isDarkChrome: false,
    render: (s) => (
      <div className="relative flex h-full flex-col">
        <GraphicRings color="rgba(0,0,0,0.09)" />

        <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-black/65">
          ¿Qué pasó ese día?
        </p>

        <div className="relative z-10 my-auto">
          <div className="animate-emoji text-6xl leading-none mb-4">
            {s.busiestDay.topEmoji ?? '🔥'}
          </div>
          <h2 className="animate-pop-in font-display text-[3rem] font-extrabold leading-[0.94] tracking-[-0.03em] text-black">
            {s.busiestDay.label}
          </h2>
          <p
            className="animate-pop-in mt-3 font-display text-[4rem] font-extrabold leading-none tracking-[-0.04em] text-black"
            style={{ animationDelay: '100ms' }}
          >
            <CountUp value={s.busiestDay.count} />
          </p>
          <p
            className="animate-pop-in text-lg font-extrabold text-black/75"
            style={{ animationDelay: '140ms' }}
          >
            mensajes en 24 horas.
          </p>

          <p
            className="animate-pop-in mt-8 text-sm font-bold text-black/80"
            style={{ animationDelay: '220ms' }}
          >
            <span className="underline decoration-2 underline-offset-4">
              {shortName(s.busiestDay.topSender, 16)}
            </span>{' '}
            mandó {s.busiestDay.topSenderCount} mensajes ese día. Alguien no soltó el celular.
          </p>

          {s.busiestDay.keywords.length > 0 && (
            <div
              className="animate-pop-in mt-6"
              style={{ animationDelay: '280ms' }}
            >
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-black/60">
                De qué se habló ese día
              </p>
              <div className="flex flex-wrap gap-1.5">
                {s.busiestDay.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-full bg-black px-3 py-1 text-xs font-extrabold text-[#facc15]"
                  >
                    #{kw}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <SlideBrand stats={s} ink="dark" />
      </div>
    ),
  });

  // 6. RELOJ / HORARIO PICO
  slides.push({
    id: 'reloj',
    label: 'Horario',
    themeClass: 'theme-clock',
    isDarkChrome: true,
    render: (s) => (
      <div className="relative flex h-full flex-col">
        <GraphicStripe color="rgba(236,72,153,0.2)" />

        <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#f472b6]">
          Horario oficial
        </p>

        <div className="relative z-10 my-auto">
          <div className="animate-emoji text-5xl mb-3">{s.groupChronotype.emoji}</div>
          <h2 className="animate-pop-in font-display text-[2.6rem] font-extrabold leading-[0.95] text-white">
            {s.groupChronotype.label}
          </h2>
          <p className="animate-pop-in mt-2 text-sm text-white/70" style={{ animationDelay: '80ms' }}>
            {s.groupChronotype.description}
          </p>

          <div className="animate-pop-in mt-7 flex items-baseline gap-5" style={{ animationDelay: '140ms' }}>
            <div>
              <p className="font-display text-3xl font-extrabold text-[#f472b6]">{s.peakHourLabel}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">hora pico</p>
            </div>
            <div>
              <p className="font-display text-3xl font-extrabold text-white">{s.peakDayName}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">día favorito</p>
            </div>
          </div>

          {/* Clean minimal heatmap */}
          <div className="animate-pop-in mt-7 space-y-1.5" style={{ animationDelay: '220ms' }}>
            {s.heatmap.map((row, dayIdx) => (
              <div key={dayIdx} className="flex items-center gap-1.5">
                <span className="w-3 font-mono-data text-[9px] font-bold text-white/50">
                  {DAYS_SHORT_MON_ES[dayIdx]}
                </span>
                <div className="grid flex-1 grid-cols-12 gap-[4px]">
                  {Array.from({ length: 12 }, (_, bi) => {
                    const val = row[bi * 2] + row[bi * 2 + 1];
                    const intensity = Math.min(1, val / (s.heatmapMax * 1.7 || 1));
                    return (
                      <div
                        key={bi}
                        className="h-3.5 rounded-[3px]"
                        style={{
                          backgroundColor:
                            intensity === 0
                              ? 'rgba(255,255,255,0.08)'
                              : `rgba(244, 114, 182, ${0.2 + intensity * 0.8})`,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex justify-between pl-4 pt-1 font-mono-data text-[9px] text-white/45">
              <span>{fmtHourCompact(0)}</span>
              <span>{fmtHourCompact(6)}</span>
              <span>{fmtHourCompact(12)}</span>
              <span>{fmtHourCompact(18)}</span>
              <span>{fmtHourCompact(23)}</span>
            </div>
          </div>
        </div>

        <SlideBrand stats={s} />
      </div>
    ),
  });

  // 7. DÚO INSEPARABLE
  if (stats.duos.length > 0) {
    slides.push({
      id: 'duo',
      label: 'Dúo',
      themeClass: 'theme-duo',
      isDarkChrome: true,
      render: (s) => {
        const main = s.duos[0];
        return (
          <div className="relative flex h-full flex-col">
            <GraphicRings color="rgba(255,255,255,0.12)" />

            <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#fde047]">
              Dúo inseparable
            </p>

            <div className="relative z-10 my-auto text-center">
              <div className="animate-emoji mb-6 flex items-center justify-center">
                <Avatar initials={main.initialsA} color={main.colorA} size="xl" ring />
                <span className="-mx-2.5 z-10 text-4xl drop-shadow-xl">💞</span>
                <Avatar initials={main.initialsB} color={main.colorB} size="xl" ring />
              </div>

              <h2 className="animate-pop-in font-display text-[2.3rem] font-extrabold leading-[0.98] text-white">
                {shortName(main.a, 14)}
                <span className="block text-xl font-bold text-[#fde047] my-1">&amp;</span>
                {shortName(main.b, 14)}
              </h2>

              <p
                className="animate-pop-in mt-5 text-sm font-medium text-white/85"
                style={{ animationDelay: '120ms' }}
              >
                {main.tagline}
              </p>

              <p
                className="animate-pop-in mt-6 font-display text-[3.2rem] font-extrabold leading-none text-[#fde047]"
                style={{ animationDelay: '200ms' }}
              >
                <CountUp value={main.affinityScore} suffix="%" />
              </p>
              <p className="mt-1 font-mono-data text-xs font-bold uppercase tracking-wider text-white/70">
                afinidad · {fmtNum(main.interactions)} respuestas rápidas
              </p>

              {s.coldestDuo && (
                <div
                  className="animate-pop-in mt-6 border-t border-white/20 pt-4 text-left"
                  style={{ animationDelay: '280ms' }}
                >
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/65">
                    🧊 Pareja más fría del grupo
                  </p>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <p className="truncate font-display text-sm font-extrabold text-white">
                      {shortName(s.coldestDuo.a, 12)} &amp; {shortName(s.coldestDuo.b, 12)}
                    </p>
                    <span className="shrink-0 font-mono-data text-[11px] font-bold text-white/75">
                      {fmtNum(s.coldestDuo.interactions)} resp.
                    </span>
                  </div>
                </div>
              )}
            </div>

            <SlideBrand stats={s} />
          </div>
        );
      },
    });
  }

  // 8+. UN PREMIO PROTAGONISTA POR SLIDE (muestra todos los premios equilibrados)
  for (const award of stats.awards) {
    const isLightBg = award.fg === '#08070d';
    slides.push({
      id: `premio-${award.id}`,
      label: award.title,
      themeClass: '',
      style: { background: award.bg },
      isDarkChrome: !isLightBg,
      render: (s) => (
        <div className="relative flex h-full flex-col" style={{ color: award.fg }}>
          <GraphicRings
            color={isLightBg ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)'}
          />
          <GraphicStripe
            color={isLightBg ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)'}
          />

          <p
            className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.22em]"
            style={{ opacity: 0.72 }}
          >
            Premio oficial
          </p>

          <div className="relative z-10 my-auto">
            <div className="animate-emoji text-[4.5rem] leading-none mb-4">
              {award.emoji}
            </div>

            <h2
              className="animate-pop-in font-display text-[2.3rem] font-extrabold uppercase leading-[0.95] tracking-[-0.02em]"
              style={{ animationDelay: '60ms', opacity: 0.85 }}
            >
              {award.title}
            </h2>

            <p
              className="animate-pop-in font-display mt-3 text-[2.85rem] font-extrabold leading-[0.95] tracking-[-0.03em] break-words"
              style={{ animationDelay: '120ms' }}
            >
              {shortName(award.winner, 18)}
            </p>

            <div
              className="animate-pop-in mt-6 flex items-baseline gap-2.5"
              style={{ animationDelay: '190ms' }}
            >
              <span className="font-mono-data text-3xl font-extrabold">{award.statValue}</span>
              <span className="text-xs font-bold uppercase tracking-wider" style={{ opacity: 0.7 }}>
                {award.statLabel}
              </span>
            </div>

            <p
              className="animate-pop-in mt-5 max-w-[290px] text-[15px] font-semibold leading-snug"
              style={{ animationDelay: '250ms', opacity: 0.86 }}
            >
              “{award.roast}”
            </p>
          </div>

          <SlideBrand stats={s} ink={isLightBg ? 'dark' : 'light'} />
        </div>
      ),
    });
  }

  // VELOCIDAD DE RESPUESTA
  if (stats.replyRanking.length >= 2) {
    slides.push({
      id: 'velocidad',
      label: 'Velocidad',
      themeClass: 'theme-speed',
      isDarkChrome: true,
      render: (s) => {
        const fast = s.fastestReplier!;
        const slow = s.slowestReplier!;
        const medSpread = Math.abs((slow.medianReplyMs ?? 0) - (fast.medianReplyMs ?? 0));
        const useAvg = medSpread < 30_000;
        const fastVal = useAvg ? fast.avgReplyMs ?? 0 : fast.medianReplyMs ?? 0;
        const slowVal = useAvg ? slow.avgReplyMs ?? 0 : slow.medianReplyMs ?? 0;
        return (
          <div className="relative flex h-full flex-col">
            <GraphicRings color="rgba(30,215,96,0.12)" />

            <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#5eead4]">
              {useAvg ? 'Tiempo promedio de respuesta' : 'Tiempo de respuesta'}
            </p>

            <div className="relative z-10 my-auto space-y-9">
              <div className="animate-pop-in">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1ed760]">
                  ⚡ Responde primero
                </p>
                <p className="font-display mt-1 text-[2.4rem] font-extrabold leading-none text-white">
                  {shortName(fast.name, 15)}
                </p>
                <p className="mt-1.5 font-mono-data text-2xl font-bold text-[#1ed760]">
                  {fmtDurationMs(fastVal)}
                </p>
              </div>

              <div className="h-[1px] w-full bg-white/15" />

              <div className="animate-pop-in" style={{ animationDelay: '160ms' }}>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#fb7185]">
                  🐢 Te deja en visto
                </p>
                <p className="font-display mt-1 text-[2.4rem] font-extrabold leading-none text-white">
                  {shortName(slow.name, 15)}
                </p>
                <p className="mt-1.5 font-mono-data text-2xl font-bold text-[#fb7185]">
                  {fmtDurationMs(slowVal)}
                </p>
              </div>
            </div>

            <SlideBrand stats={s} />
          </div>
        );
      },
    });
  }

  // PALABRA #1 + TOP CON CONTEO + QUIÉN LA DICE MÁS
  if (stats.topWords.length > 0) {
    slides.push({
      id: 'palabras',
      label: 'Palabras',
      themeClass: 'theme-words',
      isDarkChrome: false,
      render: (s) => {
        const top = s.topWords[0];
        const rest = s.topWords.slice(1, 7);
        return (
          <div className="relative flex h-full flex-col">
            <GraphicStripe color="rgba(0,0,0,0.1)" />

            <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-black/65">
              La palabra más repetida
            </p>

            <div className="relative z-10 my-auto">
              <h2 className="animate-pop-in font-display break-words text-[3.5rem] font-extrabold leading-[0.9] tracking-[-0.04em] text-black">
                “{top.word}”
              </h2>
              <p
                className="animate-pop-in mt-2.5 font-mono-data text-lg font-extrabold text-white"
                style={{ animationDelay: '100ms' }}
              >
                <CountUp value={top.count} /> veces
              </p>
              {s.topWordOwner && (
                <p
                  className="animate-pop-in mt-1 text-xs font-extrabold text-black/75"
                  style={{ animationDelay: '140ms' }}
                >
                  {shortName(s.topWordOwner.sender, 14)} la dijo {fmtNum(s.topWordOwner.count)} veces
                </p>
              )}

              <div
                className="animate-pop-in mt-7 flex flex-wrap gap-1.5"
                style={{ animationDelay: '200ms' }}
              >
                {rest.map((w) => (
                  <span
                    key={w.word}
                    className="rounded-full bg-black/85 px-3 py-1.5 text-xs font-extrabold text-white"
                  >
                    {w.word}{' '}
                    <span className="font-mono-data text-[10px] font-bold text-[#22d3ee]">
                      {fmtNum(w.count)}
                    </span>
                  </span>
                ))}
              </div>

              {s.topBigrams.length > 0 && (
                <p
                  className="animate-pop-in mt-5 text-[11px] font-bold text-black/75"
                  style={{ animationDelay: '260ms' }}
                >
                  Frases: {s.topBigrams.slice(0, 3).map((b) => `“${b.word}”`).join(' · ')}
                </p>
              )}
            </div>

            <SlideBrand stats={s} ink="dark" />
          </div>
        );
      },
    });
  }

  // TEMAS DEL AÑO
  if (stats.topics.length >= 2) {
    slides.push({
      id: 'temas',
      label: 'Temas',
      themeClass: 'theme-topics',
      isDarkChrome: true,
      render: (s) => {
        const maxT = Math.max(...s.topics.map((t) => t.sharePercent), 1);
        return (
          <div className="relative flex h-full flex-col">
            <GraphicRings color="rgba(168,85,247,0.16)" />

            <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#c4b5fd]">
              De qué hablan más
            </p>
            <h2 className="relative z-10 animate-pop-in font-display mt-1 text-3xl font-extrabold leading-[1.02] text-white">
              Los temas oficiales de este grupo.
            </h2>

            <div className="relative z-10 my-auto space-y-4 pt-3">
              {s.topics.map((t, i) => (
                <div
                  key={t.id}
                  className="animate-pop-in"
                  style={{ animationDelay: `${80 + i * 70}ms` }}
                >
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <span className="truncate font-display text-base font-extrabold text-white">
                      {t.emoji} {t.label}
                    </span>
                    <span className="shrink-0 font-mono-data text-xs font-extrabold" style={{ color: t.color }}>
                      {t.sharePercent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/12">
                    <div
                      className="animate-grow-x h-full rounded-full"
                      style={{
                        width: `${Math.max(10, (t.sharePercent / maxT) * 100)}%`,
                        backgroundColor: t.color,
                        animationDelay: `${140 + i * 70}ms`,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-[10px] font-bold text-white/55">
                    {t.keywords.join(' · ')}
                  </p>
                </div>
              ))}
            </div>

            <SlideBrand stats={s} />
          </div>
        );
      },
    });
  }

  // TENDENCIAS Y CURIOSIDADES
  if (stats.trends.length >= 2) {
    slides.push({
      id: 'tendencias',
      label: 'Tendencias',
      themeClass: 'theme-trends',
      isDarkChrome: true,
      render: (s) => (
        <div className="relative flex h-full flex-col">
          <GraphicStripe color="rgba(30,215,96,0.12)" />

          <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#1ed760]">
            Tendencias del periodo
          </p>
          <h2 className="relative z-10 animate-pop-in font-display mt-1 text-3xl font-extrabold leading-[1.02] text-white">
            Lo que cambió este año.
          </h2>

          <div className="relative z-10 my-auto space-y-3.5 pt-3">
            {s.trends.slice(0, 5).map((tr, i) => (
              <div
                key={tr.id}
                className="animate-pop-in flex items-start justify-between gap-3 border-b border-white/10 pb-3"
                style={{ animationDelay: `${80 + i * 65}ms` }}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/55">
                    {tr.emoji} {tr.label}
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-white/75">{tr.detail}</p>
                </div>
                <span
                  className="shrink-0 font-display text-lg font-extrabold leading-none"
                  style={{ color: tr.accent }}
                >
                  {tr.value}
                </span>
              </div>
            ))}
          </div>

          <SlideBrand stats={s} />
        </div>
      ),
    });
  }

  // EMOJI #1
  if (stats.topEmojis.length > 0) {
    slides.push({
      id: 'emojis',
      label: 'Emoji #1',
      themeClass: 'theme-emojis',
      isDarkChrome: false,
      render: (s) => {
        const top = s.topEmojis[0];
        const rest = s.topEmojis.slice(1, 5);
        return (
          <div className="relative flex h-full flex-col">
            <GraphicRings color="rgba(0,0,0,0.08)" />

            <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-black/65">
              El emoji oficial del grupo
            </p>

            <div className="relative z-10 my-auto text-center">
              <div className="animate-emoji text-[7.5rem] leading-none drop-shadow-[0_18px_30px_rgba(0,0,0,0.18)]">
                {top.emoji}
              </div>
              <p
                className="animate-pop-in font-display mt-4 text-4xl font-extrabold text-black"
                style={{ animationDelay: '110ms' }}
              >
                <CountUp value={top.count} /> veces
              </p>

              {rest.length > 0 && (
                <div
                  className="animate-pop-in mt-9 flex items-center justify-center gap-4"
                  style={{ animationDelay: '200ms' }}
                >
                  {rest.map((e) => (
                    <div key={e.emoji} className="text-center">
                      <span className="text-4xl">{e.emoji}</span>
                      <p className="font-mono-data mt-1 text-[10px] font-extrabold text-black/65">
                        {fmtNum(e.count)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <SlideBrand stats={s} ink="dark" />
          </div>
        );
      },
    });
  }

  // ELENCO: TODOS TIENEN SU TÍTULO ÚNICO
  slides.push({
    id: 'elenco',
    label: 'Elenco',
    themeClass: 'theme-cast',
    isDarkChrome: true,
    render: (s) => (
      <div className="relative flex h-full flex-col">
        <GraphicRings color="rgba(168,85,247,0.14)" />

        <p className="relative z-10 animate-pop-in text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#facc15]">
          El reparto oficial
        </p>
        <h2 className="relative z-10 animate-pop-in font-display mt-1 text-3xl font-extrabold leading-tight text-white">
          Cada uno se ganó su título.
        </h2>

        <div className="relative z-10 my-auto space-y-2.5 pt-3">
          {s.members.slice(0, 7).map((m, i) => (
            <div
              key={m.name}
              className="animate-pop-in flex items-center justify-between border-b border-white/10 pb-2.5"
              style={{ animationDelay: `${80 + i * 55}ms` }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-2xl leading-none">{m.archetype.emoji}</span>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-extrabold text-white">
                    {shortName(m.name, 16)}
                  </p>
                  <p className="text-[11px] font-bold" style={{ color: m.color }}>
                    {m.archetype.title}
                  </p>
                </div>
              </div>
              <span className="shrink-0 pl-2 font-mono-data text-xs font-bold text-white/75">
                {m.archetype.proofValue}
              </span>
            </div>
          ))}
          {s.members.length > 7 && (
            <p className="pt-1 text-center text-[11px] font-bold text-white/50">
              +{s.members.length - 7} integrantes más en el resumen final
            </p>
          )}
        </div>

        <SlideBrand stats={s} />
      </div>
    ),
  });

  // PÓSTER FINAL (limpio, icónico, compartible)
  slides.push({
    id: 'poster',
    label: 'Póster Final',
    themeClass: 'theme-poster',
    isDarkChrome: true,
    render: (s) => (
      <div className="relative flex h-full flex-col">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-60 w-60 -translate-x-1/2 rounded-full opacity-45 blur-3xl"
          style={{ background: '#1ed760' }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <span className="font-mono-data text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#1ed760]">
            Wrapped {s.periodLabel}
          </span>
          <span className="font-mono-data text-[10px] font-bold text-white/60">
            {fmtNum(s.totalMessages)} msgs
          </span>
        </div>

        <h2 className="relative z-10 font-display mt-3 break-words text-[2.3rem] font-extrabold leading-[0.94] tracking-[-0.03em] text-white">
          {s.groupName}
        </h2>

        <div className="relative z-10 my-auto space-y-5 pt-4">
          {/* Top 5 */}
          <div>
            <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#1ed760]">
              Top del grupo
            </p>
            <div className="space-y-1.5">
              {s.members.slice(0, 5).map((m) => (
                <div key={m.name} className="flex items-baseline justify-between">
                  <span className="truncate font-display text-lg font-extrabold text-white pr-2">
                    <span className="mr-2 font-mono-data text-xs text-white/45">{m.rank}</span>
                    {shortName(m.name, 16)}
                  </span>
                  <span className="shrink-0 font-mono-data text-xs font-bold text-white/65">
                    {m.archetype.emoji} {Math.round(m.sharePercent)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="h-[1px] bg-white/12" />

          {/* Clean 2x2 poster stats */}
          <div className="grid grid-cols-2 gap-y-4 gap-x-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                Hora pico
              </p>
              <p className="font-display text-xl font-extrabold text-[#facc15]">
                {s.peakHourLabel}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                Racha máx
              </p>
              <p className="font-display text-xl font-extrabold text-[#1ed760]">
                {s.longestGroupStreak} días
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                Palabra #1
              </p>
              <p className="truncate font-display text-xl font-extrabold text-[#22d3ee]">
                {s.topWords[0]?.word ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                Top emojis
              </p>
              <p className="text-xl tracking-tight">
                {s.topEmojis
                  .slice(0, 4)
                  .map((e) => e.emoji)
                  .join(' ')}
              </p>
            </div>
          </div>
        </div>

        <SlideBrand stats={s} note="Súbela a tu historia" />
      </div>
    ),
  });

  return slides;
}
