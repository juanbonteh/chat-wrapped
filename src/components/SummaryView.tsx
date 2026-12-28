import { useRef, useState } from 'react';
import {
  Play,
  Download,
  Share2,
  SlidersHorizontal,
  Upload,
  Sparkles,
  Loader2,
  Check,
  Flame,
  Clock,
  MessageCircle,
  Trophy,
  Quote,
  Film,
  Link2,
} from 'lucide-react';
import type { GroupWrappedStats, MemberStats } from '../types';
import { fmtDurationMs, fmtHour, fmtNum, shortName } from '../lib/format';
import { Avatar } from './Avatar';
import { downloadNodeAsPng, shareNodeAsPng } from '../lib/exportCard';

interface SummaryViewProps {
  stats: GroupWrappedStats;
  onReplayStories: () => void;
  onOpenSettings: () => void;
  onOpenVideoExport: () => void;
  onResetFile: () => void;
  hideSettings?: boolean;
  shareUrl?: string;
}

function MemberCard({ member, stats }: { member: MemberStats; stats: GroupWrappedStats }) {
  const arch = member.archetype;
  const isLight = arch.fg === '#08070d';
  const muted = isLight ? 'text-black/65' : 'text-white/65';
  const subtleBg = isLight ? 'bg-black/10' : 'bg-white/10';
  const borderCol = isLight ? 'border-black/15' : 'border-white/15';

  return (
    <div
      className="noise-overlay relative flex aspect-[9/16] w-full max-w-[340px] flex-col overflow-hidden rounded-[28px] p-6 shadow-2xl"
      style={{
        background: arch.bg,
        color: arch.fg,
      }}
    >
      {/* Decorative ring */}
      <div
        className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full border-[22px]"
        style={{ borderColor: isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)' }}
      />

      <div className="relative z-10 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.16em]">
        <span className={`rounded-full px-2.5 py-1 ${subtleBg}`}>#{member.rank} del grupo</span>
        <span className={`font-mono-data ${muted}`}>{stats.periodLabel}</span>
      </div>

      <div className="relative z-10 my-auto">
        <div className="text-[3.8rem] leading-none mb-3">{arch.emoji}</div>
        <p className={`text-[11px] font-extrabold uppercase tracking-[0.18em] ${muted}`}>
          {arch.title}
        </p>
        <h3 className="font-display mt-1 text-[2.2rem] font-extrabold leading-[0.95] tracking-[-0.03em] break-words">
          {shortName(member.name, 18)}
        </h3>
        <p className="mt-3 text-sm font-semibold leading-snug opacity-85">
          “{arch.roast}”
        </p>

        <div className={`mt-6 border-t pt-4 ${borderCol}`}>
          <div className="flex items-baseline justify-between">
            <div>
              <p className="font-display text-3xl font-extrabold leading-none">{arch.proofValue}</p>
              <p className={`mt-1 text-[10px] font-bold uppercase tracking-wider ${muted}`}>
                {arch.proofLabel}
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono-data text-lg font-extrabold leading-none">
                {fmtNum(member.messageCount)}
              </p>
              <p className={`mt-1 text-[10px] font-bold uppercase tracking-wider ${muted}`}>
                msgs ({Math.round(member.sharePercent)}%)
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5 text-[10px] font-extrabold">
            {member.topEmoji && (
              <span className={`rounded-full px-2.5 py-1 ${subtleBg}`}>
                Emoji {member.topEmoji.emoji}
              </span>
            )}
            {member.topWord && (
              <span className={`rounded-full px-2.5 py-1 ${subtleBg}`}>
                “{member.topWord.word}”
              </span>
            )}
            <span className={`rounded-full px-2.5 py-1 ${subtleBg}`}>
              Pico {fmtHour(member.peakHour)}
            </span>
          </div>
        </div>
      </div>

      <div className={`relative z-10 mt-auto flex items-center justify-between pt-3 text-[9px] font-extrabold uppercase tracking-[0.16em] ${muted}`}>
        <span className="truncate pr-2">{stats.groupName}</span>
        <span className="inline-flex shrink-0 items-center gap-1 opacity-90">
          <Sparkles className="h-3 w-3" />
          Wrapped
        </span>
      </div>
    </div>
  );
}

export function SummaryView({
  stats,
  onReplayStories,
  onOpenSettings,
  onOpenVideoExport,
  onResetFile,
  hideSettings = false,
  shareUrl,
}: SummaryViewProps) {
  const [selectedName, setSelectedName] = useState(stats.members[0]?.name ?? '');
  const [busy, setBusy] = useState<'none' | 'member-dl' | 'member-share'>('none');
  const [toast, setToast] = useState<string | null>(null);
  const memberCardRef = useRef<HTMLDivElement>(null);

  const selectedMember =
    stats.members.find((m) => m.name === selectedName) ?? stats.members[0];

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const handleMemberDownload = async () => {
    if (!memberCardRef.current || !selectedMember) return;
    setBusy('member-dl');
    try {
      await downloadNodeAsPng(
        memberCardRef.current,
        `${stats.groupName}-${selectedMember.name}-wrapped`
      );
      notify(`Tarjeta de ${shortName(selectedMember.name)} descargada`);
    } catch {
      notify('Error al generar la imagen');
    } finally {
      setBusy('none');
    }
  };

  const handleMemberShare = async () => {
    if (!memberCardRef.current || !selectedMember) return;
    setBusy('member-share');
    try {
      const res = await shareNodeAsPng(
        memberCardRef.current,
        `${stats.groupName}-${selectedMember.name}-wrapped`,
        `${selectedMember.name} en ${stats.groupName} Wrapped`
      );
      notify(res === 'shared' ? '¡Tarjeta compartida!' : 'Tarjeta descargada');
    } catch {
      // cancelado
    } finally {
      setBusy('none');
    }
  };

  return (
    <div className="min-h-screen bg-[#08070d] text-white noise-overlay">
      {/* Header glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] opacity-30 blur-[120px] theme-hero" />

      <div className="relative z-10 mx-auto max-w-5xl px-5 py-7 sm:px-8 sm:py-10">
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1ed760] via-[#8b5cf6] to-[#ff3d81]">
              <Sparkles className="h-5 w-5 text-[#08070d]" strokeWidth={2.5} />
            </div>
            <div>
              <p className="font-display text-base font-extrabold leading-tight">
                {stats.groupName}
              </p>
              <p className="text-[11px] font-semibold text-white/60">
                Wrapped {stats.periodLabel} · {stats.dateRangeLabel}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReplayStories}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1ed760] px-4 py-2 text-xs font-extrabold text-[#08070d] transition hover:brightness-110"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Ver stories
            </button>
            <button
              type="button"
              onClick={onOpenVideoExport}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#facc15]/40 bg-[#facc15]/15 px-3.5 py-2 text-xs font-extrabold text-[#facc15] transition hover:bg-[#facc15]/25"
            >
              <Film className="h-3.5 w-3.5" />
              Descargar video
            </button>
            {shareUrl && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(shareUrl).then(() => notify('Link copiado para el grupo'));
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold hover:bg-white/20"
              >
                <Link2 className="h-3.5 w-3.5" />
                Copiar link
              </button>
            )}
            {!hideSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold hover:bg-white/20"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Año / Nombres
              </button>
            )}
            <button
              type="button"
              onClick={onResetFile}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-white/80 hover:bg-white/15"
            >
              <Upload className="h-3.5 w-3.5" />
              Otro chat
            </button>
          </div>
        </header>

        {/* Big KPIs */}
        <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="surface-card rounded-2xl p-4">
            <MessageCircle className="mb-1.5 h-4 w-4 text-[#1ed760]" />
            <p className="font-display text-2xl font-extrabold">{fmtNum(stats.totalMessages)}</p>
            <p className="text-[11px] font-semibold text-white/60">Mensajes totales</p>
          </div>
          <div className="surface-card rounded-2xl p-4">
            <Flame className="mb-1.5 h-4 w-4 text-[#facc15]" />
            <p className="font-display text-2xl font-extrabold">{stats.longestGroupStreak} días</p>
            <p className="text-[11px] font-semibold text-white/60">Racha más larga</p>
          </div>
          <div className="surface-card rounded-2xl p-4">
            <Clock className="mb-1.5 h-4 w-4 text-[#ff2d75]" />
            <p className="font-display text-2xl font-extrabold">{stats.peakHourLabel}</p>
            <p className="text-[11px] font-semibold text-white/60">Hora pico ({stats.peakDayName})</p>
          </div>
          <div className="surface-card rounded-2xl p-4">
            <Trophy className="mb-1.5 h-4 w-4 text-[#22d3ee]" />
            <p className="font-display text-2xl font-extrabold">{fmtNum(stats.totalWords)}</p>
            <p className="text-[11px] font-semibold text-white/60">Palabras escritas</p>
          </div>
        </section>

        {/* Individual Friend Card Generator */}
        {selectedMember && (
          <section className="mt-10 rounded-3xl border border-white/15 bg-white/[0.04] p-5 backdrop-blur-xl sm:p-7">
            <div className="grid items-center gap-7 lg:grid-cols-[1fr_340px]">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3d81]/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#ff3d81]">
                  Tarjetas individuales 9:16
                </span>
                <h2 className="font-display mt-3 text-3xl font-extrabold">
                  Sácale la tarjeta a cada amigo.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/70">
                  Elige a cualquier integrante del grupo para generar su ficha personalizada lista para mandar directo al chat o subir a historias.
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {stats.members.map((m) => {
                    const active = m.name === selectedMember.name;
                    return (
                      <button
                        key={m.name}
                        type="button"
                        onClick={() => setSelectedName(m.name)}
                        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                          active
                            ? 'bg-white text-[#08070d] shadow-lg'
                            : 'border border-white/15 bg-white/5 text-white/85 hover:bg-white/15'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: m.color }}
                        />
                        {shortName(m.name, 16)}
                      </button>
                    );
                  })}
                </div>

                {/* Member badges */}
                <div className="mt-5 flex flex-wrap gap-2">
                  <span
                    className="rounded-xl px-3 py-1.5 text-xs font-extrabold"
                    style={{ background: selectedMember.archetype.bg, color: selectedMember.archetype.fg }}
                  >
                    {selectedMember.archetype.emoji} {selectedMember.archetype.title}
                  </span>
                  {selectedMember.badges.map((b) => (
                    <span
                      key={b.id}
                      className="rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      {b.emoji} {b.title} · {b.statValue}
                    </span>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleMemberDownload}
                    disabled={busy !== 'none'}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1ed760] px-5 py-2.5 text-xs font-extrabold text-[#08070d] transition hover:brightness-110"
                  >
                    {busy === 'member-dl' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    Descargar PNG de {shortName(selectedMember.name, 12)}
                  </button>
                  <button
                    type="button"
                    onClick={handleMemberShare}
                    disabled={busy !== 'none'}
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/20"
                  >
                    {busy === 'member-share' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Share2 className="h-4 w-4" />
                    )}
                    Compartir
                  </button>
                </div>
              </div>

              <div className="flex justify-center">
                <div ref={memberCardRef} className="w-full max-w-[340px]">
                  <MemberCard member={selectedMember} stats={stats} />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Awards Grid */}
        <section className="mt-10">
          <h2 className="font-display mb-4 text-2xl font-extrabold">🏆 Premios oficiales</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stats.awards.map((a) => {
              const isLight = a.fg === '#08070d';
              return (
                <div
                  key={a.id}
                  className="flex flex-col justify-between rounded-2xl p-5 shadow-lg"
                  style={{ background: a.bg, color: a.fg }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-3xl leading-none">{a.emoji}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono-data text-[10px] font-extrabold ${
                          isLight ? 'bg-black/15' : 'bg-white/15'
                        }`}
                      >
                        {a.statValue}
                      </span>
                    </div>
                    <p className="font-display mt-3 text-xs font-extrabold uppercase tracking-[0.16em] opacity-75">
                      {a.title}
                    </p>
                    <p className="font-display mt-0.5 text-xl font-extrabold leading-tight">
                      {shortName(a.winner, 18)}
                    </p>
                    <p className="mt-2 text-xs font-semibold leading-relaxed opacity-85">
                      {a.roast}
                    </p>
                  </div>
                  <p className="mt-3 text-[10px] font-extrabold uppercase tracking-wider opacity-60">
                    {a.statLabel}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Leaderboard */}
        <section className="mt-10">
          <h2 className="font-display mb-4 text-2xl font-extrabold">📊 Tabla completa</h2>
          <div className="surface-card overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-white/55">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Integrante</th>
                  <th className="px-4 py-3 text-right">Mensajes</th>
                  <th className="px-4 py-3 text-right">%</th>
                  <th className="px-4 py-3 text-right">Audios</th>
                  <th className="px-4 py-3 text-right">Stickers</th>
                  <th className="px-4 py-3 text-right">Responde en</th>
                  <th className="px-4 py-3 text-center">Emoji</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {stats.members.map((m) => (
                  <tr
                    key={m.name}
                    onClick={() => setSelectedName(m.name)}
                    className="cursor-pointer transition hover:bg-white/[0.06]"
                  >
                    <td className="px-4 py-3 font-mono-data font-bold text-white/50">{m.rank}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar initials={m.initials} color={m.color} size="sm" />
                        <div>
                          <p className="font-bold text-white leading-tight">{m.name}</p>
                          <p className="text-[10px] font-semibold text-white/55">
                            {m.archetype.emoji} {m.archetype.title}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono-data font-bold">
                      {fmtNum(m.messageCount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-data text-white/75">
                      {m.sharePercent.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono-data text-white/75">
                      {fmtNum(m.audioCount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-data text-white/75">
                      {fmtNum(m.stickerCount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-data text-white/75">
                      {m.medianReplyMs !== null ? fmtDurationMs(m.medianReplyMs) : '—'}
                    </td>
                    <td className="px-4 py-3 text-center text-base">{m.topEmoji?.emoji ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Topics, Trends & Duos ranking */}
        {(stats.topics.length > 0 || stats.trends.length > 0 || stats.allDuos.length > 0) && (
          <section className="mt-10 grid gap-4 md:grid-cols-3">
            {stats.topics.length > 0 && (
              <div className="surface-card rounded-2xl p-5">
                <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#c4b5fd]">
                  💬 Temas del año
                </p>
                <div className="space-y-3">
                  {stats.topics.map((t) => (
                    <div key={t.id}>
                      <div className="flex items-baseline justify-between text-xs font-bold">
                        <span>
                          {t.emoji} {t.label}
                        </span>
                        <span className="font-mono-data" style={{ color: t.color }}>
                          {t.sharePercent}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${t.sharePercent}%`, backgroundColor: t.color }}
                        />
                      </div>
                      <p className="mt-0.5 text-[10px] text-white/50">{t.keywords.join(' · ')}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {stats.allDuos.length > 0 && (
              <div className="surface-card rounded-2xl p-5">
                <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#ff2d75]">
                  💞 Ranking de parejas
                </p>
                <div className="space-y-2">
                  {stats.allDuos.map((d, i) => (
                    <div
                      key={`${d.a}-${d.b}`}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate font-bold text-white/90">
                        <span className="mr-1.5 font-mono-data text-[10px] text-white/45">
                          #{i + 1}
                        </span>
                        {shortName(d.a, 9)} &amp; {shortName(d.b, 9)}
                      </span>
                      <span className="shrink-0 font-mono-data text-[10px] font-bold text-white/65">
                        {fmtNum(d.interactions)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {stats.trends.length > 0 && (
              <div className="surface-card rounded-2xl p-5">
                <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#1ed760]">
                  📈 Tendencias
                </p>
                <div className="space-y-2.5">
                  {stats.trends.map((tr) => (
                    <div key={tr.id} className="border-b border-white/8 pb-2 last:border-none last:pb-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[11px] font-bold text-white/75">
                          {tr.emoji} {tr.label}
                        </span>
                        <span className="font-mono-data text-xs font-extrabold" style={{ color: tr.accent }}>
                          {tr.value}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-white/55">{tr.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Epic quote & Top words */}
        <section className="mt-10 grid gap-4 md:grid-cols-2">
          {stats.epicQuote && (
            <div className="surface-card rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#facc15]">
                <Quote className="h-4 w-4" />
                El testamento del año
              </div>
              <p className="text-sm italic leading-relaxed text-white/90">
                “{stats.epicQuote.text}”
              </p>
              <p className="mt-3 text-xs font-bold" style={{ color: stats.epicQuote.senderColor }}>
                — {stats.epicQuote.sender}{' '}
                <span className="font-normal text-white/50">
                  ({stats.epicQuote.dateLabel} · {stats.epicQuote.wordCount} palabras)
                </span>
              </p>
            </div>
          )}

          <div className="surface-card rounded-2xl p-5">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#1ed760]">
              Top palabras y emojis
            </p>
            <div className="mb-4 flex flex-wrap gap-2">
              {stats.topWords.slice(0, 14).map((w) => (
                <span
                  key={w.word}
                  className="rounded-full border border-white/12 bg-white/8 px-3 py-1 text-xs font-bold"
                >
                  {w.word} <span className="font-mono-data text-white/45">×{w.count}</span>
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 text-2xl">
              {stats.topEmojis.slice(0, 8).map((e) => (
                <span key={e.emoji} className="inline-flex items-baseline gap-1">
                  {e.emoji}
                  <span className="font-mono-data text-[10px] text-white/55">{e.count}</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        <footer className="mt-12 border-t border-white/10 pt-5 text-center text-xs text-white/50">
          Chat Wrapped · Procesado 100% en tu navegador. Ningún mensaje fue enviado a ningún servidor.
        </footer>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#1ed760]/40 bg-[#12101c]/95 px-4 py-2 text-xs font-bold text-white shadow-2xl backdrop-blur-md">
          <Check className="h-4 w-4 text-[#1ed760]" />
          {toast}
        </div>
      )}
    </div>
  );
}
