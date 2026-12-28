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
} from 'lucide-react';
import type { GroupWrappedStats, MemberStats } from '../types';
import { fmtDurationMs, fmtHour, fmtNum, shortName } from '../lib/format';
import { Avatar } from './Avatar';
import { downloadNodeAsPng, shareNodeAsPng } from '../lib/exportCard';

interface SummaryViewProps {
  stats: GroupWrappedStats;
  onReplayStories: () => void;
  onOpenSettings: () => void;
  onResetFile: () => void;
}

function MemberCard({ member, stats }: { member: MemberStats; stats: GroupWrappedStats }) {
  const mainBadge = member.badges[0];
  return (
    <div
      className="noise-overlay relative flex aspect-[9/16] w-full max-w-[340px] flex-col overflow-hidden rounded-[28px] border border-white/15 p-6 text-white shadow-2xl"
      style={{
        background: `radial-gradient(circle at 18% 12%, ${member.color} 0%, transparent 50%), radial-gradient(circle at 85% 88%, #8b5cf6 0%, transparent 52%), #090710`,
      }}
    >
      <div className="relative z-10 flex items-center justify-between">
        <span className="rounded-full bg-black/40 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/90">
          #{member.rank} del grupo
        </span>
        <span className="font-mono-data text-[10px] font-bold text-white/75">
          {stats.periodLabel}
        </span>
      </div>

      <div className="relative z-10 mt-6 flex flex-col items-center text-center">
        <Avatar initials={member.initials} color={member.color} size="xl" ring />
        <h3 className="font-display mt-3 text-2xl font-extrabold leading-tight break-words max-w-full">
          {member.name}
        </h3>
        {mainBadge && (
          <span
            className="mt-2 inline-flex items-center gap-1 rounded-full bg-black/45 px-3 py-1 text-xs font-extrabold"
            style={{ color: mainBadge.accent }}
          >
            {mainBadge.emoji} {mainBadge.title}
          </span>
        )}
      </div>

      <div className="relative z-10 my-auto space-y-2.5 pt-4">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-black/40 p-3 text-center border border-white/10">
            <p className="font-display text-2xl font-extrabold" style={{ color: member.color }}>
              {fmtNum(member.messageCount)}
            </p>
            <p className="text-[10px] font-bold uppercase text-white/65">mensajes</p>
          </div>
          <div className="rounded-2xl bg-black/40 p-3 text-center border border-white/10">
            <p className="font-display text-2xl font-extrabold text-white">
              {member.sharePercent.toFixed(1)}%
            </p>
            <p className="text-[10px] font-bold uppercase text-white/65">del chat</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-left">
          <div className="rounded-xl bg-black/35 px-3 py-2 border border-white/10">
            <p className="text-[9px] font-bold uppercase text-white/55">Emoji firma</p>
            <p className="mt-0.5 text-lg leading-tight">
              {member.topEmoji ? (
                <>
                  {member.topEmoji.emoji}{' '}
                  <span className="font-mono-data text-[10px] text-white/65">
                    ×{member.topEmoji.count}
                  </span>
                </>
              ) : (
                '—'
              )}
            </p>
          </div>
          <div className="rounded-xl bg-black/35 px-3 py-2 border border-white/10">
            <p className="text-[9px] font-bold uppercase text-white/55">Palabra top</p>
            <p className="mt-0.5 truncate font-display text-sm font-extrabold text-[#facc15]">
              {member.topWord ? member.topWord.word : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-black/35 px-3 py-2 border border-white/10">
            <p className="text-[9px] font-bold uppercase text-white/55">Hora pico</p>
            <p className="mt-0.5 font-mono-data text-xs font-bold text-white">
              {fmtHour(member.peakHour)}
            </p>
          </div>
          <div className="rounded-xl bg-black/35 px-3 py-2 border border-white/10">
            <p className="text-[9px] font-bold uppercase text-white/55">Responde en</p>
            <p className="mt-0.5 font-mono-data text-xs font-bold text-white">
              {member.medianReplyMs !== null ? fmtDurationMs(member.medianReplyMs) : '—'}
            </p>
          </div>
        </div>

        {member.bestPartner && (
          <div className="flex items-center justify-between rounded-xl bg-black/35 px-3 py-2 border border-white/10">
            <span className="text-[10px] font-bold uppercase text-white/60">Mejor dupla</span>
            <span className="truncate pl-2 text-xs font-extrabold text-white">
              {shortName(member.bestPartner.name, 14)} ({member.bestPartner.percent}%)
            </span>
          </div>
        )}
      </div>

      <div className="relative z-10 mt-auto flex items-center justify-between pt-3 text-[9px] font-bold uppercase tracking-[0.14em] text-white/60">
        <span className="truncate pr-2">{stats.groupName}</span>
        <span className="inline-flex shrink-0 items-center gap-1 text-white/80">
          <Sparkles className="h-3 w-3 text-[#1ed760]" />
          Chat Wrapped
        </span>
      </div>
    </div>
  );
}

export function SummaryView({
  stats,
  onReplayStories,
  onOpenSettings,
  onResetFile,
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
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold hover:bg-white/20"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Año / Nombres
            </button>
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
          <div className="glass-card rounded-2xl p-4">
            <MessageCircle className="mb-1.5 h-4 w-4 text-[#1ed760]" />
            <p className="font-display text-2xl font-extrabold">{fmtNum(stats.totalMessages)}</p>
            <p className="text-[11px] font-semibold text-white/60">Mensajes totales</p>
          </div>
          <div className="glass-card rounded-2xl p-4">
            <Flame className="mb-1.5 h-4 w-4 text-[#facc15]" />
            <p className="font-display text-2xl font-extrabold">{stats.longestGroupStreak} días</p>
            <p className="text-[11px] font-semibold text-white/60">Racha más larga</p>
          </div>
          <div className="glass-card rounded-2xl p-4">
            <Clock className="mb-1.5 h-4 w-4 text-[#ff3d81]" />
            <p className="font-display text-2xl font-extrabold">{stats.peakHourLabel}</p>
            <p className="text-[11px] font-semibold text-white/60">Hora pico ({stats.peakDayName})</p>
          </div>
          <div className="glass-card rounded-2xl p-4">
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
                {selectedMember.badges.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {selectedMember.badges.map((b) => (
                      <span
                        key={b.id}
                        className="rounded-xl border border-white/10 bg-black/35 px-3 py-1.5 text-xs font-bold"
                        style={{ color: b.accent }}
                      >
                        {b.emoji} {b.title} · {b.statValue}
                      </span>
                    ))}
                  </div>
                )}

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
          <h2 className="font-display mb-4 text-2xl font-extrabold">🏆 Todos los premios</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stats.awards.map((a) => (
              <div key={a.id} className="glass-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-3xl leading-none">{a.emoji}</span>
                    <span
                      className="rounded-full bg-black/40 px-2.5 py-0.5 font-mono-data text-[10px] font-bold"
                      style={{ color: a.accent }}
                    >
                      {a.statValue}
                    </span>
                  </div>
                  <p
                    className="font-display mt-3 text-base font-extrabold uppercase tracking-wide"
                    style={{ color: a.accent }}
                  >
                    {a.title}
                  </p>
                  <p className="text-sm font-extrabold text-white">{a.winner}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/70">{a.roast}</p>
                </div>
                <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-white/45">
                  {a.statLabel}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Leaderboard */}
        <section className="mt-10">
          <h2 className="font-display mb-4 text-2xl font-extrabold">📊 Tabla completa</h2>
          <div className="glass-card overflow-x-auto rounded-2xl">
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
                        <span className="font-bold text-white">{m.name}</span>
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

        {/* Epic quote & Top words */}
        <section className="mt-10 grid gap-4 md:grid-cols-2">
          {stats.epicQuote && (
            <div className="glass-card rounded-2xl p-5">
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

          <div className="glass-card rounded-2xl p-5">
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
