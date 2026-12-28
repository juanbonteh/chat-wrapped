import type { ReactNode } from 'react';
import { Flame, MessageCircle, Clock, Zap, Heart, Sparkles } from 'lucide-react';
import type { AwardCard, GroupWrappedStats, MemberStats } from '../types';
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
  render: (stats: GroupWrappedStats) => ReactNode;
}

function SlideFooter({ stats, note }: { stats: GroupWrappedStats; note?: string }) {
  return (
    <div className="mt-auto flex items-center justify-between pt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
      <span className="truncate pr-2">
        {note ?? `${stats.groupName} · ${stats.periodLabel}`}
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 text-white/75">
        <Sparkles className="h-3 w-3 text-[#1ed760]" />
        Chat Wrapped
      </span>
    </div>
  );
}

function SlideEyebrow({ children, color = '#1ed760' }: { children: ReactNode; color?: string }) {
  return (
    <div
      className="animate-pop-in mb-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
      style={{ color }}
    >
      {children}
    </div>
  );
}

function AwardTile({ award, delay }: { award: AwardCard; delay: number }) {
  return (
    <div
      className="animate-pop-in glass-card flex flex-col justify-between rounded-2xl p-3.5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-2xl leading-none">{award.emoji}</span>
          <div className="min-w-0">
            <p
              className="font-display text-sm font-extrabold uppercase tracking-wide leading-tight"
              style={{ color: award.accent }}
            >
              {award.title}
            </p>
            <p className="truncate text-xs font-bold text-white">{shortName(award.winner, 18)}</p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono-data text-xs font-bold text-white">{award.statValue}</p>
          <p className="text-[9px] font-semibold uppercase tracking-wide text-white/55">
            {award.statLabel}
          </p>
        </div>
      </div>
      <p className="mt-2 text-[11px] leading-snug text-white/75">{award.roast}</p>
    </div>
  );
}

export function buildSlides(stats: GroupWrappedStats): SlideDefinition[] {
  const slides: SlideDefinition[] = [];

  // 1. PORTADA
  slides.push({
    id: 'portada',
    label: 'Portada',
    themeClass: 'theme-hero',
    render: (s) => (
      <div className="flex h-full flex-col justify-between">
        <div className="flex items-center justify-between pt-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#1ed760] backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1ed760]" />
            {s.isDemo ? 'Ejemplo Demo' : 'Tu Wrapped'}
          </span>
          <span className="font-mono-data text-xs font-bold text-white/80">{s.periodLabel}</span>
        </div>

        <div className="my-auto py-4">
          <div className="animate-pop-in mb-4 flex items-center gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className="eq-bar w-1.5 rounded-full bg-[#1ed760]"
                style={{
                  height: `${18 + (i % 3) * 10}px`,
                  animationDelay: `${i * 0.14}s`,
                }}
              />
            ))}
          </div>

          <p
            className="animate-pop-in text-sm font-bold uppercase tracking-[0.18em] text-white/75"
            style={{ animationDelay: '60ms' }}
          >
            Lo que pasó en
          </p>
          <h1
            className="animate-pop-in font-display mt-2 break-words text-[2.65rem] font-extrabold leading-[0.95] tracking-tight text-white"
            style={{ animationDelay: '110ms' }}
          >
            {s.groupName}
          </h1>

          <div
            className="animate-pop-in mt-6 flex -space-x-2.5"
            style={{ animationDelay: '180ms' }}
          >
            {s.members.slice(0, 6).map((m) => (
              <Avatar key={m.name} initials={m.initials} color={m.color} size="md" ring />
            ))}
            {s.members.length > 6 && (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-xs font-extrabold ring-2 ring-white/60 backdrop-blur-md">
                +{s.members.length - 6}
              </div>
            )}
          </div>

          <p
            className="animate-pop-in mt-5 max-w-[260px] text-sm font-medium leading-relaxed text-white/80"
            style={{ animationDelay: '240ms' }}
          >
            {s.members.length} personas, mil chismes y cero filtros. Aquí está la verdad en números.
          </p>

          <p
            className="animate-pop-in mt-3 font-mono-data text-[11px] text-white/55"
            style={{ animationDelay: '290ms' }}
          >
            {s.dateRangeLabel}
          </p>
        </div>

        <SlideFooter stats={s} note="Desliza o toca para empezar →" />
      </div>
    ),
  });

  // 2. TOTALES
  slides.push({
    id: 'totales',
    label: 'El Caos Total',
    themeClass: 'theme-totals',
    render: (s) => (
      <div className="flex h-full flex-col">
        <SlideEyebrow color="#1ed760">
          <MessageCircle className="h-3.5 w-3.5" />
          El volumen del grupo
        </SlideEyebrow>

        <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
          No se callaron ni un segundo.
        </h2>

        <div className="my-auto space-y-5">
          <div className="animate-pop-in" style={{ animationDelay: '80ms' }}>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/60">
              Mensajes enviados
            </p>
            <p className="font-display mt-1 text-6xl font-extrabold tracking-tight text-[#1ed760] leading-none">
              <CountUp value={s.totalMessages} />
            </p>
          </div>

          <div
            className="animate-pop-in glass-card rounded-2xl p-4"
            style={{ animationDelay: '150ms' }}
          >
            <p className="font-mono-data text-2xl font-bold text-[#22d3ee]">
              <CountUp value={s.totalWords} /> palabras
            </p>
            <p className="mt-1 text-xs font-medium text-white/80">
              Eso {s.bookComparison}. Pura literatura contemporánea.
            </p>
          </div>

          <div
            className="animate-pop-in grid grid-cols-2 gap-3"
            style={{ animationDelay: '220ms' }}
          >
            <div className="glass-card rounded-2xl p-3.5">
              <p className="font-display text-2xl font-extrabold text-white">
                <CountUp value={s.avgMessagesPerActiveDay} />
              </p>
              <p className="text-[11px] font-semibold text-white/65">mensajes por día activo</p>
            </div>
            <div className="glass-card rounded-2xl p-3.5">
              <p className="font-display flex items-center gap-1 text-2xl font-extrabold text-[#facc15]">
                <Flame className="h-5 w-5 fill-current" />
                <CountUp value={s.longestGroupStreak} />d
              </p>
              <p className="text-[11px] font-semibold text-white/65">racha máxima hablando</p>
            </div>
          </div>

          <p
            className="animate-pop-in text-xs font-medium text-white/65"
            style={{ animationDelay: '280ms' }}
          >
            Estuvieron activos en <strong className="text-white">{fmtNum(s.totalActiveDays)}</strong> de{' '}
            <strong className="text-white">{fmtNum(s.totalSpanDays)}</strong> días.
            {s.quietestStretchDays >= 2
              ? ` Su silencio más largo fue de ${s.quietestStretchDays} días.`
              : ' Literalmente no faltaron casi nunca.'}
          </p>
        </div>

        <SlideFooter stats={s} />
      </div>
    ),
  });

  // 3. PODIO / QUIÉN CARGÓ EL GRUPO
  slides.push({
    id: 'podio',
    label: 'Podio',
    themeClass: 'theme-podium',
    render: (s) => {
      const top3 = s.members.slice(0, 3);
      const rest = s.members.slice(3, 6);
      const order = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;
      const heights = top3.length === 3 ? ['h-24', 'h-32', 'h-20'] : ['h-32', 'h-24', 'h-20'];
      const ranks = top3.length === 3 ? [2, 1, 3] : [1, 2, 3];

      return (
        <div className="flex h-full flex-col">
          <SlideEyebrow color="#facc15">👑 Los que cargaron el grupo</SlideEyebrow>
          <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
            {shortName(s.members[0]?.name ?? '', 14)} se echó el chat al hombro.
          </h2>

          <div className="my-auto pt-4">
            {/* Podium */}
            <div className="flex items-end justify-center gap-2.5 px-1">
              {order.map((m, idx) => {
                const rank = ranks[idx];
                const isFirst = rank === 1;
                return (
                  <div key={m.name} className="flex flex-1 flex-col items-center">
                    <div className="relative mb-2">
                      {isFirst && (
                        <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xl">
                          👑
                        </span>
                      )}
                      <Avatar
                        initials={m.initials}
                        color={m.color}
                        size={isFirst ? 'lg' : 'md'}
                        ring={isFirst}
                      />
                    </div>
                    <p className="w-full truncate text-center text-xs font-extrabold text-white">
                      {shortName(m.name, 11)}
                    </p>
                    <p className="mb-1.5 font-mono-data text-[10px] font-bold text-white/75">
                      {fmtNum(m.messageCount)}
                    </p>
                    <div
                      className={`animate-grow-y flex w-full flex-col items-center justify-start rounded-t-2xl pt-2.5 ${heights[idx]}`}
                      style={{
                        background: `linear-gradient(180deg, ${m.color}, ${m.color}33)`,
                        animationDelay: `${idx * 100}ms`,
                      }}
                    >
                      <span className="font-display text-2xl font-extrabold text-[#08070d]">
                        #{rank}
                      </span>
                      <span className="font-mono-data text-[10px] font-extrabold text-[#08070d]/80">
                        {Math.round(m.sharePercent)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Rest bars */}
            {rest.length > 0 && (
              <div className="mt-5 space-y-2.5">
                {rest.map((m, idx) => (
                  <div
                    key={m.name}
                    className="animate-pop-in flex items-center gap-2.5"
                    style={{ animationDelay: `${260 + idx * 70}ms` }}
                  >
                    <span className="w-5 font-mono-data text-xs font-bold text-white/50">
                      #{m.rank}
                    </span>
                    <Avatar initials={m.initials} color={m.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="truncate font-bold text-white">
                          {shortName(m.name, 16)}
                        </span>
                        <span className="font-mono-data text-[10px] text-white/70">
                          {fmtNum(m.messageCount)} · {Math.round(m.sharePercent)}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/12">
                        <div
                          className="animate-grow-x h-full rounded-full"
                          style={{
                            width: `${Math.max(4, (m.messageCount / (s.members[0]?.messageCount || 1)) * 100)}%`,
                            backgroundColor: m.color,
                            animationDelay: `${300 + idx * 70}ms`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <SlideFooter stats={s} />
        </div>
      );
    },
  });

  // 4. RITMO MENSUAL + DÍA RÉCORD
  slides.push({
    id: 'timeline',
    label: 'Ritmo del Año',
    themeClass: 'theme-timeline',
    render: (s) => {
      const maxM = Math.max(...s.monthlyCounts.map((m) => m.count), 1);
      return (
        <div className="flex h-full flex-col">
          <SlideEyebrow color="#22d3ee">📅 Mes a mes</SlideEyebrow>
          <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
            <span className="text-[#22d3ee]">{s.peakMonth.label}</span> fue una locura absoluta.
          </h2>
          <p className="animate-pop-in mt-2 text-xs text-white/70" style={{ animationDelay: '70ms' }}>
            Metieron <strong className="text-white">{fmtNum(s.peakMonth.count)} mensajes</strong> solo en ese mes.
          </p>

          <div className="my-auto space-y-5">
            {/* Monthly bar chart */}
            <div className="glass-card rounded-2xl p-4">
              <div className="flex h-36 items-end justify-between gap-1.5">
                {s.monthlyCounts.map((m, i) => {
                  const isPeak = m.month === s.peakMonth.month;
                  const pct = Math.max(m.count > 0 ? 8 : 3, (m.count / maxM) * 100);
                  return (
                    <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                      <div className="flex w-full flex-1 items-end">
                        <div
                          className="animate-grow-y w-full rounded-t-md"
                          style={{
                            height: `${pct}%`,
                            background: isPeak
                              ? 'linear-gradient(180deg, #facc15, #ff3d81)'
                              : 'rgba(34, 211, 238, 0.55)',
                            animationDelay: `${i * 40}ms`,
                          }}
                        />
                      </div>
                      <span
                        className={`text-[9px] font-bold uppercase ${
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

            {/* Busiest day card */}
            <div
              className="animate-pop-in relative overflow-hidden rounded-2xl border border-[#facc15]/40 bg-gradient-to-br from-[#facc15]/20 via-[#ff3d81]/15 to-transparent p-4"
              style={{ animationDelay: '240ms' }}
            >
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#facc15]">
                🔥 El día más intenso
              </p>
              <p className="font-display mt-1 text-2xl font-extrabold text-white">
                {s.busiestDay.label}
              </p>
              <p className="mt-1 text-xs text-white/80">
                <strong className="text-white">{fmtNum(s.busiestDay.count)} mensajes</strong> en 24 horas.{' '}
                {shortName(s.busiestDay.topSender, 14)} mandó {s.busiestDay.topSenderCount} {s.busiestDay.topEmoji ?? '🔥'}
              </p>
            </div>
          </div>

          <SlideFooter stats={s} />
        </div>
      );
    },
  });

  // 5. RELOJ & HEATMAP
  slides.push({
    id: 'reloj',
    label: 'Horario Pico',
    themeClass: 'theme-clock',
    render: (s) => (
      <div className="flex h-full flex-col">
        <SlideEyebrow color="#c084fc">
          <Clock className="h-3.5 w-3.5" />
          El reloj biológico
        </SlideEyebrow>
        <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
          {s.groupChronotype.emoji} {s.groupChronotype.label}
        </h2>
        <p className="animate-pop-in mt-1.5 text-xs text-white/75" style={{ animationDelay: '60ms' }}>
          {s.groupChronotype.description}
        </p>

        <div className="my-auto space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="glass-card rounded-2xl p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/55">Hora pico</p>
              <p className="font-display mt-0.5 text-2xl font-extrabold text-[#f472b6]">
                {s.peakHourLabel}
              </p>
            </div>
            <div className="glass-card rounded-2xl p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/55">Día favorito</p>
              <p className="font-display mt-0.5 text-2xl font-extrabold text-[#c084fc]">
                {s.peakDayName}
              </p>
            </div>
          </div>

          {/* 7 x 24 Heatmap */}
          <div className="glass-card rounded-2xl p-3.5">
            <p className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-white/60">
              Mapa de calor semanal
            </p>
            <div className="space-y-1.5">
              {s.heatmap.map((row, dayIdx) => (
                <div key={dayIdx} className="flex items-center gap-1.5">
                  <span className="w-3 font-mono-data text-[9px] font-bold text-white/55">
                    {DAYS_SHORT_MON_ES[dayIdx]}
                  </span>
                  <div className="grid flex-1 grid-cols-12 gap-[3px]">
                    {Array.from({ length: 12 }, (_, bi) => {
                      const val = row[bi * 2] + row[bi * 2 + 1];
                      const maxBlock = s.heatmapMax * 1.8 || 1;
                      const intensity = Math.min(1, val / maxBlock);
                      const bg =
                        intensity === 0
                          ? 'rgba(255,255,255,0.06)'
                          : `rgba(236, 72, 153, ${0.18 + intensity * 0.82})`;
                      return (
                        <div
                          key={bi}
                          className="h-4 rounded-[3px] transition"
                          style={{
                            backgroundColor: bg,
                            boxShadow: intensity > 0.72 ? '0 0 8px rgba(236,72,153,0.65)' : undefined,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between pl-4 font-mono-data text-[9px] text-white/45">
              <span>{fmtHourCompact(0)}</span>
              <span>{fmtHourCompact(6)}</span>
              <span>{fmtHourCompact(12)}</span>
              <span>{fmtHourCompact(18)}</span>
              <span>{fmtHourCompact(23)}</span>
            </div>
          </div>
        </div>

        <SlideFooter stats={s} />
      </div>
    ),
  });

  // 6. DÚO INSEPARABLE
  if (stats.duos.length > 0) {
    slides.push({
      id: 'duo',
      label: 'Dúo Inseparable',
      themeClass: 'theme-duo',
      render: (s) => {
        const main = s.duos[0];
        const others = s.duos.slice(1, 3);
        return (
          <div className="flex h-full flex-col">
            <SlideEyebrow color="#ff3d81">
              <Heart className="h-3.5 w-3.5 fill-current" />
              Química del grupo
            </SlideEyebrow>
            <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
              El dúo inseparable.
            </h2>

            <div className="my-auto space-y-5">
              <div className="animate-pop-in glass-card rounded-3xl p-5 text-center">
                <div className="mb-3 flex items-center justify-center">
                  <Avatar initials={main.initialsA} color={main.colorA} size="xl" ring />
                  <div className="-mx-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#ff3d81] text-lg shadow-lg shadow-pink-500/40">
                    💞
                  </div>
                  <Avatar initials={main.initialsB} color={main.colorB} size="xl" ring />
                </div>

                <p className="font-display text-xl font-extrabold">
                  {shortName(main.a, 13)} <span className="text-[#ff3d81]">×</span>{' '}
                  {shortName(main.b, 13)}
                </p>
                <p className="mt-1 text-xs font-medium text-white/75">{main.tagline}</p>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-center">
                  <div className="rounded-xl bg-black/30 p-2.5">
                    <p className="font-display text-xl font-extrabold text-[#ff3d81]">
                      <CountUp value={main.affinityScore} suffix="%" />
                    </p>
                    <p className="text-[10px] font-semibold text-white/60">afinidad</p>
                  </div>
                  <div className="rounded-xl bg-black/30 p-2.5">
                    <p className="font-display text-xl font-extrabold text-[#facc15]">
                      <CountUp value={main.interactions} />
                    </p>
                    <p className="text-[10px] font-semibold text-white/60">respuestas rápidas</p>
                  </div>
                </div>
              </div>

              {others.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">
                    Menciones especiales
                  </p>
                  {others.map((d, i) => (
                    <div
                      key={`${d.a}-${d.b}`}
                      className="animate-pop-in glass-card flex items-center justify-between rounded-2xl px-3.5 py-2.5"
                      style={{ animationDelay: `${180 + i * 70}ms` }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex -space-x-2">
                          <Avatar initials={d.initialsA} color={d.colorA} size="sm" ring />
                          <Avatar initials={d.initialsB} color={d.colorB} size="sm" ring />
                        </div>
                        <span className="truncate text-xs font-bold">
                          {shortName(d.a, 10)} + {shortName(d.b, 10)}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono-data text-xs font-bold text-[#ff3d81]">
                        {d.affinityScore}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <SlideFooter stats={s} />
          </div>
        );
      },
    });
  }

  // 7-9. PREMIOS ROAST (agrupados por categoría)
  const awards1 = stats.awards.filter((a) => a.category === 1);
  if (awards1.length > 0) {
    slides.push({
      id: 'premios-1',
      label: 'Premios I',
      themeClass: 'theme-awards-1',
      render: (s) => (
        <div className="flex h-full flex-col">
          <SlideEyebrow color="#ff3d81">🏆 Premios del Año · I</SlideEyebrow>
          <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
            Sin rencores, pero con pruebas.
          </h2>
          <div className="my-auto space-y-2.5 pt-3">
            {awards1.map((a, i) => (
              <AwardTile key={a.id} award={a} delay={80 + i * 85} />
            ))}
          </div>
          <SlideFooter stats={s} />
        </div>
      ),
    });
  }

  const awards2 = stats.awards.filter((a) => a.category === 2);
  if (awards2.length > 0) {
    slides.push({
      id: 'premios-2',
      label: 'Premios II',
      themeClass: 'theme-awards-2',
      render: (s) => (
        <div className="flex h-full flex-col">
          <SlideEyebrow color="#facc15">🎭 Premios del Año · II</SlideEyebrow>
          <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
            La comedia, el caos y los audios eternos.
          </h2>
          <div className="my-auto space-y-2.5 pt-3">
            {awards2.map((a, i) => (
              <AwardTile key={a.id} award={a} delay={80 + i * 85} />
            ))}
          </div>
          <SlideFooter stats={s} />
        </div>
      ),
    });
  }

  const awards3 = stats.awards.filter((a) => a.category === 3);
  if (awards3.length > 0) {
    slides.push({
      id: 'premios-3',
      label: 'Premios III',
      themeClass: 'theme-awards-3',
      render: (s) => (
        <div className="flex h-full flex-col">
          <SlideEyebrow color="#1ed760">✨ Premios del Año · III</SlideEyebrow>
          <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
            Las joyitas ocultas del grupo.
          </h2>
          <div className="my-auto space-y-2.5 pt-3">
            {awards3.map((a, i) => (
              <AwardTile key={a.id} award={a} delay={80 + i * 85} />
            ))}
          </div>
          <SlideFooter stats={s} />
        </div>
      ),
    });
  }

  // 10. VELOCIDAD DE RESPUESTA
  if (stats.replyRanking.length >= 2) {
    slides.push({
      id: 'velocidad',
      label: 'Velocidad',
      themeClass: 'theme-speed',
      render: (s) => {
        const fast = s.fastestReplier!;
        const slow = s.slowestReplier!;
        const maxMs = Math.max(...s.replyRanking.slice(0, 6).map((m) => m.medianReplyMs ?? 1), 1);
        return (
          <div className="flex h-full flex-col">
            <SlideEyebrow color="#facc15">
              <Zap className="h-3.5 w-3.5 fill-current" />
              Tiempo de respuesta
            </SlideEyebrow>
            <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
              ¿Quién contesta y quién te clava el visto?
            </h2>

            <div className="my-auto space-y-4 pt-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="glass-card rounded-2xl p-3.5 text-center border-[#1ed760]/40">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#1ed760]">
                    ⚡ El Rayo
                  </p>
                  <div className="my-2 flex justify-center">
                    <Avatar initials={fast.initials} color={fast.color} size="md" ring />
                  </div>
                  <p className="truncate text-xs font-extrabold">{shortName(fast.name, 13)}</p>
                  <p className="font-mono-data text-sm font-bold text-[#1ed760]">
                    {fmtDurationMs(fast.medianReplyMs ?? 0)}
                  </p>
                </div>

                <div className="glass-card rounded-2xl p-3.5 text-center border-[#ff3d81]/40">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#ff3d81]">
                    🐢 Te deja en visto
                  </p>
                  <div className="my-2 flex justify-center">
                    <Avatar initials={slow.initials} color={slow.color} size="md" ring />
                  </div>
                  <p className="truncate text-xs font-extrabold">{shortName(slow.name, 13)}</p>
                  <p className="font-mono-data text-sm font-bold text-[#ff3d81]">
                    {fmtDurationMs(slow.medianReplyMs ?? 0)}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {s.replyRanking.slice(0, 6).map((m: MemberStats, i) => (
                  <div key={m.name} className="flex items-center gap-2 text-xs">
                    <span className="w-20 truncate font-semibold text-white/85">
                      {shortName(m.name, 11)}
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/12">
                      <div
                        className="animate-grow-x h-full rounded-full"
                        style={{
                          width: `${Math.max(12, ((m.medianReplyMs ?? 1) / maxMs) * 100)}%`,
                          backgroundColor: m.color,
                          animationDelay: `${120 + i * 60}ms`,
                        }}
                      />
                    </div>
                    <span className="w-14 text-right font-mono-data text-[10px] font-bold text-white/75">
                      {fmtDurationMs(m.medianReplyMs ?? 0)}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-white/50">
                Mediana de tiempo al responder a otro miembro (excluye pausas mayores a 12h).
              </p>
            </div>

            <SlideFooter stats={s} />
          </div>
        );
      },
    });
  }

  // 11. PALABRAS Y FRASES
  if (stats.topWords.length > 0) {
    slides.push({
      id: 'palabras',
      label: 'Vocabulario',
      themeClass: 'theme-words',
      render: (s) => {
        const top = s.topWords[0];
        const rest = s.topWords.slice(1, 14);
        const palette = ['#facc15', '#1ed760', '#22d3ee', '#ff3d81', '#ffffff', '#fb923c', '#c084fc'];
        return (
          <div className="flex h-full flex-col">
            <SlideEyebrow color="#fb923c">🗣️ El idioma oficial</SlideEyebrow>
            <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
              Si no dicen esto, no son ustedes.
            </h2>

            <div className="my-auto space-y-5">
              <div className="animate-pop-in glass-card rounded-3xl p-5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                  Palabra #1 del grupo
                </p>
                <p className="font-display mt-1 text-4xl font-extrabold text-[#facc15] break-words">
                  “{top.word}”
                </p>
                <p className="mt-1 font-mono-data text-xs font-bold text-white/70">
                  repetida <CountUp value={top.count} /> veces
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {rest.map((w, i) => {
                  const scale = i < 3 ? 'text-base px-3.5 py-1.5 font-extrabold' : 'text-xs px-3 py-1 font-bold';
                  return (
                    <span
                      key={w.word}
                      className={`animate-pop-in rounded-full border border-white/15 bg-white/10 ${scale}`}
                      style={{
                        color: palette[i % palette.length],
                        animationDelay: `${120 + i * 35}ms`,
                      }}
                    >
                      {w.word}
                    </span>
                  );
                })}
              </div>

              {s.topBigrams.length > 0 && (
                <div className="space-y-1.5 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">
                    Frases clásicas
                  </p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {s.topBigrams.slice(0, 4).map((b) => (
                      <span
                        key={b.word}
                        className="rounded-lg bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white/85"
                      >
                        “{b.word}” <span className="font-mono-data text-white/45">×{b.count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <SlideFooter stats={s} />
          </div>
        );
      },
    });
  }

  // 12. EMOJIS
  if (stats.topEmojis.length > 0) {
    slides.push({
      id: 'emojis',
      label: 'Top Emojis',
      themeClass: 'theme-emojis',
      render: (s) => {
        const top5 = s.topEmojis.slice(0, 5);
        const signatureMembers = s.members.filter((m) => m.topEmoji).slice(0, 4);
        return (
          <div className="flex h-full flex-col">
            <SlideEyebrow color="#facc15">😍 La era del emoji</SlideEyebrow>
            <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
              Un emoji vale más que mil mensajes.
            </h2>

            <div className="my-auto space-y-5">
              <div className="animate-pop-in text-center">
                <div className="text-7xl leading-none drop-shadow-[0_12px_30px_rgba(250,204,21,0.35)]">
                  {top5[0].emoji}
                </div>
                <p className="mt-2 font-mono-data text-lg font-extrabold text-[#facc15]">
                  <CountUp value={top5[0].count} /> veces usado
                </p>
              </div>

              {top5.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {top5.slice(1).map((e, i) => (
                    <div
                      key={e.emoji}
                      className="animate-pop-in glass-card flex flex-col items-center rounded-2xl py-3"
                      style={{ animationDelay: `${140 + i * 60}ms` }}
                    >
                      <span className="text-3xl">{e.emoji}</span>
                      <span className="mt-1 font-mono-data text-[10px] font-bold text-white/75">
                        {fmtNum(e.count)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {signatureMembers.length > 0 && (
                <div className="glass-card rounded-2xl p-3.5">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-white/55">
                    Emoji firma de cada uno
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {signatureMembers.map((m) => (
                      <div key={m.name} className="flex items-center justify-between rounded-xl bg-black/25 px-2.5 py-1.5">
                        <span className="truncate pr-1 text-xs font-bold">{shortName(m.name, 10)}</span>
                        <span className="text-lg">{m.topEmoji?.emoji}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <SlideFooter stats={s} />
          </div>
        );
      },
    });
  }

  // 13. MULTIMEDIA & RISAS
  slides.push({
    id: 'multimedia',
    label: 'Multimedia',
    themeClass: 'theme-media',
    render: (s) => {
      const items = [
        { emoji: '🤣', label: 'Risas registradas', value: s.media.laughter, color: '#facc15' },
        { emoji: '🏷️', label: 'Stickers', value: s.media.stickers, color: '#1ed760' },
        { emoji: '🎙️', label: 'Notas de voz', value: s.media.audios, color: '#ff6b2b' },
        { emoji: '📸', label: 'Fotos', value: s.media.images, color: '#22d3ee' },
        { emoji: '🔗', label: 'Links', value: s.media.links, color: '#a855f7' },
        { emoji: '🕵️', label: 'Msgs eliminados', value: s.media.deleted, color: '#ff3d81' },
      ];
      return (
        <div className="flex h-full flex-col">
          <SlideEyebrow color="#22d3ee">📦 Archivo del caos</SlideEyebrow>
          <h2 className="animate-pop-in font-display text-3xl font-extrabold leading-[1.05]">
            No todo fueron palabras.
          </h2>

          <div className="my-auto grid grid-cols-2 gap-3 pt-2">
            {items.map((item, i) => (
              <div
                key={item.label}
                className="animate-pop-in glass-card rounded-2xl p-4"
                style={{ animationDelay: `${60 + i * 55}ms` }}
              >
                <span className="text-2xl">{item.emoji}</span>
                <p
                  className="font-display mt-2 text-3xl font-extrabold leading-none"
                  style={{ color: item.color }}
                >
                  <CountUp value={item.value} />
                </p>
                <p className="mt-1 text-[11px] font-semibold text-white/70">{item.label}</p>
              </div>
            ))}
          </div>

          <SlideFooter stats={s} />
        </div>
      );
    },
  });

  // 14. PÓSTER FINAL COMPARTIBLE
  slides.push({
    id: 'poster',
    label: 'Póster Final',
    themeClass: 'theme-poster',
    render: (s) => (
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-[#1ed760] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-[#08070d]">
            Wrapped {s.periodLabel}
          </span>
          <span className="font-mono-data text-[11px] font-bold text-white/75">
            {s.members.length} amigos
          </span>
        </div>

        <h2 className="font-display mt-3 text-3xl font-extrabold leading-[0.98] break-words">
          {s.groupName}
        </h2>

        <div className="my-auto space-y-3 pt-3">
          {/* Big numbers row */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-black/40 p-2.5 text-center border border-white/10">
              <p className="font-display text-lg font-extrabold text-[#1ed760]">
                {fmtNum(s.totalMessages)}
              </p>
              <p className="text-[9px] font-bold uppercase text-white/60">mensajes</p>
            </div>
            <div className="rounded-2xl bg-black/40 p-2.5 text-center border border-white/10">
              <p className="font-display text-lg font-extrabold text-[#facc15]">
                {s.longestGroupStreak}d
              </p>
              <p className="text-[9px] font-bold uppercase text-white/60">racha</p>
            </div>
            <div className="rounded-2xl bg-black/40 p-2.5 text-center border border-white/10">
              <p className="font-display text-lg font-extrabold text-[#ff3d81]">
                {s.peakHourLabel.replace(':00 ', '')}
              </p>
              <p className="text-[9px] font-bold uppercase text-white/60">hora pico</p>
            </div>
          </div>

          {/* Top 5 */}
          <div className="glass-dark rounded-2xl p-3.5">
            <p className="mb-2 text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#1ed760]">
              Top del Grupo
            </p>
            <div className="space-y-1.5">
              {s.members.slice(0, 5).map((m) => (
                <div key={m.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-4 font-mono-data text-[10px] font-bold text-white/50">
                      {m.rank}
                    </span>
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: m.color }}
                    />
                    <span className="truncate font-bold">{shortName(m.name, 16)}</span>
                  </div>
                  <span className="font-mono-data text-[10px] font-bold text-white/75">
                    {fmtNum(m.messageCount)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Mini highlight awards */}
          <div className="grid grid-cols-2 gap-2">
            {s.awards.slice(0, 4).map((a) => (
              <div key={a.id} className="rounded-xl bg-black/40 px-2.5 py-2 border border-white/10">
                <p className="text-[9px] font-extrabold uppercase tracking-wide" style={{ color: a.accent }}>
                  {a.emoji} {a.title}
                </p>
                <p className="truncate text-xs font-bold text-white">{shortName(a.winner, 13)}</p>
              </div>
            ))}
          </div>

          {/* Top emojis + top word */}
          <div className="flex items-center justify-between rounded-2xl bg-black/40 px-3.5 py-2.5 border border-white/10">
            <div className="min-w-0 pr-2">
              <p className="text-[9px] font-bold uppercase text-white/55">Palabra #1</p>
              <p className="truncate font-display text-sm font-extrabold text-[#facc15]">
                {s.topWords[0]?.word ?? '—'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 text-xl">
              {s.topEmojis.slice(0, 4).map((e) => (
                <span key={e.emoji}>{e.emoji}</span>
              ))}
            </div>
          </div>
        </div>

        <SlideFooter stats={s} note="Súbela a tu historia · @chatwrapped" />
      </div>
    ),
  });

  return slides;
}
