import type {
  AwardCard,
  DuoStats,
  EmojiStat,
  GroupWrappedStats,
  MemberStats,
  ParsedChat,
  ParsedMessage,
  WordStat,
} from '../types';
import {
  DAYS_ES,
  MEMBER_COLORS,
  MONTHS_ES,
  MONTHS_SHORT_ES,
  bookComparison,
  fmtDateKeyLong,
  fmtDateShort,
  fmtDurationMs,
  fmtHour,
  fmtNum,
  getInitials,
  shortName,
} from './format';
import { SPANISH_STOPWORDS } from './stopwords';

const CONVERSATION_GAP_MS = 4 * 60 * 60 * 1000; // 4 horas de silencio
const REPLY_WINDOW_MS = 12 * 60 * 60 * 1000; // máx 12h para contar como respuesta directa
const DUO_WINDOW_MS = 15 * 60 * 1000; // 15 min para contar como ping-pong de dúo
const LAUGH_RESPONSE_MS = 2 * 60 * 1000; // 2 min para considerar que hiciste reír a alguien
const URL_STRIP_RE = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
const TOKEN_RE = /[\p{L}ñÑáéíóúÁÉÍÓÚüÜ]{3,}/gu;
const LAUGH_TOKEN_RE = /^(?:ja+j?|je+j?|ji+j?|ha+h?|js+j?|kj+|xd+|lol|lmao)+$/i;

export interface AnalyzeOptions {
  year: number | 'all';
  groupNameOverride?: string;
  aliases?: Record<string, string>; // nombreOriginal -> alias
  excludedMembers?: string[];
}

function median(arr: number[]): number | null {
  if (arr.length === 0) return null;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function computeLongestStreak(sortedDateKeys: string[]): number {
  if (sortedDateKeys.length === 0) return 0;
  let best = 1;
  let curr = 1;
  let prevDay = Math.floor(new Date(sortedDateKeys[0] + 'T12:00:00Z').getTime() / 86400000);
  for (let i = 1; i < sortedDateKeys.length; i++) {
    const curDay = Math.floor(new Date(sortedDateKeys[i] + 'T12:00:00Z').getTime() / 86400000);
    if (curDay === prevDay + 1) {
      curr++;
      if (curr > best) best = curr;
    } else if (curDay > prevDay + 1) {
      curr = 1;
    }
    prevDay = curDay;
  }
  return best;
}

function computeLongestAbsence(sortedDateKeys: string[]): number {
  if (sortedDateKeys.length < 2) return 0;
  let maxGap = 0;
  for (let i = 1; i < sortedDateKeys.length; i++) {
    const prev = Math.floor(new Date(sortedDateKeys[i - 1] + 'T12:00:00Z').getTime() / 86400000);
    const curr = Math.floor(new Date(sortedDateKeys[i] + 'T12:00:00Z').getTime() / 86400000);
    const gap = curr - prev - 1;
    if (gap > maxGap) maxGap = gap;
  }
  return maxGap;
}

function topEntries<T>(map: Map<string, number>, limit: number, keyName: 'word' | 'emoji'): T[] {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([k, count]) => ({ [keyName]: k, count }) as T);
}

function normalizeWord(raw: string): string {
  return raw.toLowerCase();
}

function getChronotype(hourDist: number[]): { emoji: string; label: string; description: string } {
  const total = hourDist.reduce((a, b) => a + b, 0) || 1;
  const night = hourDist.slice(0, 5).reduce((a, b) => a + b, 0) / total;
  const morning = hourDist.slice(5, 11).reduce((a, b) => a + b, 0) / total;
  const afternoon = hourDist.slice(11, 18).reduce((a, b) => a + b, 0) / total;
  const lateEvening = hourDist.slice(18, 24).reduce((a, b) => a + b, 0) / total;

  if (night >= 0.22) {
    return {
      emoji: '🦇',
      label: 'Escuadrón Vampiro',
      description: 'Cuando el mundo duerme, este grupo recién prende.',
    };
  }
  if (lateEvening >= 0.36) {
    return {
      emoji: '🌙',
      label: 'Turno Nocturno',
      description: 'El chisme oficial arranca después de las 6 de la tarde.',
    };
  }
  if (morning >= 0.32) {
    return {
      emoji: '☕',
      label: 'Club del Café',
      description: 'Mandan más mensajes antes del almuerzo que el resto del día.',
    };
  }
  if (afternoon >= 0.42) {
    return {
      emoji: '💼',
      label: 'Procrastinación Laboral',
      description: 'El 100% de la productividad se fue a este chat.',
    };
  }
  return {
    emoji: '⚡',
    label: '24/7 Sin Descanso',
    description: 'No hay hora sagrada ni descanso para este grupo.',
  };
}

function getDuoTagline(score: number, medianGapMs: number): string {
  if (medianGapMs < 90_000) return 'Se leen la mente en menos de un minuto';
  if (score >= 85) return 'Literalmente sostienen el chat entre los dos';
  if (score >= 65) return 'Deberían abrirse un chat privado ya';
  if (score >= 45) return 'Los reyes del ida y vuelta';
  return 'Socios oficiales del chisme';
}

export function analyzeChat(chat: ParsedChat, options: AnalyzeOptions): GroupWrappedStats {
  const excluded = new Set(options.excludedMembers ?? []);
  const aliases = options.aliases ?? {};

  const mapSender = (raw: string) => {
    const a = aliases[raw]?.trim();
    return a && a.length > 0 ? a : raw;
  };

  // Filtrar mensajes por año y miembros excluidos
  const msgs: (ParsedMessage & { displaySender: string })[] = [];
  for (const m of chat.messages) {
    if (options.year !== 'all' && m.year !== options.year) continue;
    if (excluded.has(m.sender)) continue;
    msgs.push({ ...m, displaySender: mapSender(m.sender) });
  }

  // Fallback si el filtro dejó vacío
  if (msgs.length === 0) {
    throw new Error('No hay mensajes para ese filtro o año. Prueba seleccionando otro año.');
  }

  const startDate = msgs[0].timestamp;
  const endDate = msgs[msgs.length - 1].timestamp;
  const totalSpanDays = Math.max(1, Math.round((endDate - startDate) / 86400000) + 1);
  const groupName = options.groupNameOverride?.trim() || chat.groupName;
  const periodLabel = options.year === 'all' ? 'Todo el historial' : String(options.year);
  const dateRangeLabel = `${fmtDateShort(startDate)} — ${fmtDateShort(endDate)}`;

  // Acumuladores globales
  let totalWords = 0;
  let totalChars = 0;
  const groupDateSet = new Set<string>();
  const dayCounts = new Map<string, { count: number; senders: Map<string, number>; emojis: Map<string, number> }>();
  const monthCounts = Array.from({ length: 12 }, () => 0);
  const hourCounts = Array.from({ length: 24 }, () => 0);
  const dowCounts = Array.from({ length: 7 }, () => 0); // 0=Dom..6=Sáb
  const heatmap = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0)); // 0=Lun..6=Dom
  const globalWords = new Map<string, number>();
  const globalBigrams = new Map<string, number>();
  const globalEmojis = new Map<string, number>();

  const media = {
    stickers: 0,
    audios: 0,
    images: 0,
    videos: 0,
    gifs: 0,
    documents: 0,
    links: 0,
    deleted: 0,
    laughter: 0,
    polls: 0,
  };

  interface MemberAcc {
    name: string;
    messageCount: number;
    wordCount: number;
    charCount: number;
    dates: Set<string>;
    maxConsecutive: number;
    nightMessages: number;
    morningMessages: number;
    audioCount: number;
    stickerCount: number;
    imageCount: number;
    videoCount: number;
    gifCount: number;
    deletedCount: number;
    linkCount: number;
    laughterGiven: number;
    laughterReceived: number;
    questionsCount: number;
    exclamationCount: number;
    conversationStarts: number;
    conversationKills: number;
    replyTimes: number[];
    hourDist: number[];
    emojis: Map<string, number>;
    words: Map<string, number>;
    longestMessage: { text: string; wordCount: number; dateKey: string } | null;
  }

  const membersAcc = new Map<string, MemberAcc>();
  const getMember = (name: string): MemberAcc => {
    let acc = membersAcc.get(name);
    if (!acc) {
      acc = {
        name,
        messageCount: 0,
        wordCount: 0,
        charCount: 0,
        dates: new Set(),
        maxConsecutive: 0,
        nightMessages: 0,
        morningMessages: 0,
        audioCount: 0,
        stickerCount: 0,
        imageCount: 0,
        videoCount: 0,
        gifCount: 0,
        deletedCount: 0,
        linkCount: 0,
        laughterGiven: 0,
        laughterReceived: 0,
        questionsCount: 0,
        exclamationCount: 0,
        conversationStarts: 0,
        conversationKills: 0,
        replyTimes: [],
        hourDist: Array.from({ length: 24 }, () => 0),
        emojis: new Map(),
        words: new Map(),
        longestMessage: null,
      };
      membersAcc.set(name, acc);
    }
    return acc;
  };

  // Dúos: interacciones bidireccionales cuando B responde a A en <= DUO_WINDOW_MS
  const pairStats = new Map<string, { a: string; b: string; count: number; gaps: number[] }>();
  const partnerCounts = new Map<string, Map<string, number>>();
  const recordPartner = (from: string, to: string) => {
    let m = partnerCounts.get(from);
    if (!m) {
      m = new Map();
      partnerCounts.set(from, m);
    }
    m.set(to, (m.get(to) ?? 0) + 1);
  };

  let prevSender = '';
  let prevTs = 0;
  let currStreakSender = '';
  let currStreakCount = 0;
  let epicQuoteCandidate: { sender: string; text: string; dateKey: string; wordCount: number } | null = null;

  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i];
    const sender = m.displaySender;
    const acc = getMember(sender);

    acc.messageCount++;
    acc.wordCount += m.wordCount;
    acc.charCount += m.charCount;
    acc.dates.add(m.dateKey);
    acc.hourDist[m.hour]++;
    if (m.hour >= 0 && m.hour < 5) acc.nightMessages++;
    if (m.hour >= 5 && m.hour < 10) acc.morningMessages++;

    totalWords += m.wordCount;
    totalChars += m.charCount;
    groupDateSet.add(m.dateKey);
    monthCounts[m.month]++;
    hourCounts[m.hour]++;
    dowCounts[m.dayOfWeek]++;
    const monIdx = (m.dayOfWeek + 6) % 7; // 0=Lun .. 6=Dom
    heatmap[monIdx][m.hour]++;

    // Día récord
    let dc = dayCounts.get(m.dateKey);
    if (!dc) {
      dc = { count: 0, senders: new Map(), emojis: new Map() };
      dayCounts.set(m.dateKey, dc);
    }
    dc.count++;
    dc.senders.set(sender, (dc.senders.get(sender) ?? 0) + 1);

    // Multimedia
    if (m.mediaKind === 'sticker') {
      media.stickers++;
      acc.stickerCount++;
    } else if (m.mediaKind === 'audio') {
      media.audios++;
      acc.audioCount++;
    } else if (m.mediaKind === 'image') {
      media.images++;
      acc.imageCount++;
    } else if (m.mediaKind === 'video') {
      media.videos++;
      acc.videoCount++;
    } else if (m.mediaKind === 'gif') {
      media.gifs++;
      acc.gifCount++;
    } else if (m.mediaKind === 'document') {
      media.documents++;
    } else if (m.mediaKind === 'deleted') {
      media.deleted++;
      acc.deletedCount++;
    } else if (m.mediaKind === 'poll') {
      media.polls++;
    }

    if (m.urlCount > 0) {
      media.links += m.urlCount;
      acc.linkCount += m.urlCount;
    }
    if (m.laughterCount > 0) {
      media.laughter += m.laughterCount;
      acc.laughterGiven += m.laughterCount;
    }

    // Emojis
    for (const e of m.emojis) {
      globalEmojis.set(e, (globalEmojis.get(e) ?? 0) + 1);
      acc.emojis.set(e, (acc.emojis.get(e) ?? 0) + 1);
      dc.emojis.set(e, (dc.emojis.get(e) ?? 0) + 1);
    }

    // Palabras & bigramas
    if (m.text) {
      if (m.text.includes('?')) acc.questionsCount++;
      if (m.text.includes('!')) acc.exclamationCount++;

      // Mejor mensaje largo / novela
      if (m.urlCount === 0 && m.wordCount >= 18 && m.wordCount <= 180) {
        if (!acc.longestMessage || m.wordCount > acc.longestMessage.wordCount) {
          acc.longestMessage = { text: m.text, wordCount: m.wordCount, dateKey: m.dateKey };
        }
        if (
          m.wordCount >= 22 &&
          m.wordCount <= 90 &&
          (!epicQuoteCandidate || m.wordCount > epicQuoteCandidate.wordCount)
        ) {
          epicQuoteCandidate = {
            sender,
            text: m.text,
            dateKey: m.dateKey,
            wordCount: m.wordCount,
          };
        }
      }

      const cleanedText = m.text.replace(URL_STRIP_RE, ' ');
      const tokens = cleanedText.match(TOKEN_RE);
      if (tokens) {
        const meaningful: string[] = [];
        for (const rawTok of tokens) {
          const w = normalizeWord(rawTok);
          if (w.length < 3 || LAUGH_TOKEN_RE.test(w) || SPANISH_STOPWORDS.has(w)) continue;
          globalWords.set(w, (globalWords.get(w) ?? 0) + 1);
          acc.words.set(w, (acc.words.get(w) ?? 0) + 1);
          meaningful.push(w);
        }
        for (let t = 0; t < meaningful.length - 1; t++) {
          if (meaningful[t] === meaningful[t + 1]) continue;
          const bg = `${meaningful[t]} ${meaningful[t + 1]}`;
          globalBigrams.set(bg, (globalBigrams.get(bg) ?? 0) + 1);
        }
      }
    }

    // Racha de mensajes seguidos del mismo usuario (sin nadie más hablando en el medio)
    if (sender === currStreakSender && m.timestamp - prevTs <= 10 * 60 * 1000) {
      currStreakCount++;
    } else {
      currStreakSender = sender;
      currStreakCount = 1;
    }
    if (currStreakCount > acc.maxConsecutive) {
      acc.maxConsecutive = currStreakCount;
    }

    // Dinámica de conversación: inicios, asesinatos, tiempos de respuesta, dúos
    if (i === 0) {
      acc.conversationStarts++;
    } else {
      const gap = m.timestamp - prevTs;
      if (gap >= CONVERSATION_GAP_MS) {
        getMember(prevSender).conversationKills++;
        acc.conversationStarts++;
      } else if (sender !== prevSender) {
        if (gap > 0 && gap <= REPLY_WINDOW_MS) {
          acc.replyTimes.push(gap);
        }
        if (gap > 0 && gap <= DUO_WINDOW_MS) {
          const [p1, p2] = [prevSender, sender].sort((x, y) => x.localeCompare(y));
          const key = `${p1}|||${p2}`;
          let ps = pairStats.get(key);
          if (!ps) {
            ps = { a: p1, b: p2, count: 0, gaps: [] };
            pairStats.set(key, ps);
          }
          ps.count++;
          ps.gaps.push(gap);
          recordPartner(prevSender, sender);
          recordPartner(sender, prevSender);
        }
        // ¿Este mensaje es risa por algo que dijo el anterior?
        if (m.laughterCount > 0 && gap <= LAUGH_RESPONSE_MS) {
          getMember(prevSender).laughterReceived++;
        }
      }
    }

    prevSender = sender;
    prevTs = m.timestamp;
  }

  // Calcular métricas derivadas del grupo
  const sortedGroupDates = Array.from(groupDateSet).sort();
  const totalActiveDays = sortedGroupDates.length;
  const longestGroupStreak = computeLongestStreak(sortedGroupDates);
  const quietestStretchDays = computeLongestAbsence(sortedGroupDates);

  let peakHour = 0;
  for (let h = 1; h < 24; h++) {
    if (hourCounts[h] > hourCounts[peakHour]) peakHour = h;
  }

  let peakDayOfWeek = 0;
  for (let d = 1; d < 7; d++) {
    if (dowCounts[d] > dowCounts[peakDayOfWeek]) peakDayOfWeek = d;
  }

  let heatmapMax = 1;
  for (const row of heatmap) {
    for (const v of row) if (v > heatmapMax) heatmapMax = v;
  }

  const monthlyCounts = monthCounts.map((count, month) => ({
    month,
    label: MONTHS_ES[month],
    shortLabel: MONTHS_SHORT_ES[month],
    count,
  }));
  const peakMonthObj = monthlyCounts.reduce((best, cur) => (cur.count > best.count ? cur : best), monthlyCounts[0]);

  // Día récord
  let busiestKey = sortedGroupDates[0];
  let busiestEntry = dayCounts.get(busiestKey)!;
  for (const [k, v] of dayCounts.entries()) {
    if (v.count > busiestEntry.count) {
      busiestKey = k;
      busiestEntry = v;
    }
  }
  const busiestTopSender = Array.from(busiestEntry.senders.entries()).sort((a, b) => b[1] - a[1])[0];
  const busiestTopEmoji = Array.from(busiestEntry.emojis.entries()).sort((a, b) => b[1] - a[1])[0];

  // Ordenar miembros y asignar colores/rankings
  const sortedAccs = Array.from(membersAcc.values()).sort((a, b) => b.messageCount - a.messageCount);
  const colorMap = new Map<string, string>();
  sortedAccs.forEach((a, idx) => {
    colorMap.set(a.name, MEMBER_COLORS[idx % MEMBER_COLORS.length]);
  });

  const totalMessages = msgs.length;

  const members: MemberStats[] = sortedAccs.map((acc, idx) => {
    const sortedMemberDates = Array.from(acc.dates).sort();
    const topEmojis = topEntries<EmojiStat>(acc.emojis, 5, 'emoji');
    const topWords = topEntries<WordStat>(acc.words, 6, 'word');
    let mPeakHour = 0;
    for (let h = 1; h < 24; h++) {
      if (acc.hourDist[h] > acc.hourDist[mPeakHour]) mPeakHour = h;
    }

    const pMap = partnerCounts.get(acc.name);
    let bestPartner: MemberStats['bestPartner'] = null;
    if (pMap && pMap.size > 0) {
      const sortedP = Array.from(pMap.entries()).sort((a, b) => b[1] - a[1]);
      const sumP = sortedP.reduce((s, [, c]) => s + c, 0) || 1;
      bestPartner = {
        name: sortedP[0][0],
        count: sortedP[0][1],
        percent: Math.round((sortedP[0][1] / sumP) * 100),
      };
    }

    const medReply = median(acc.replyTimes);
    const avgReply =
      acc.replyTimes.length > 0
        ? acc.replyTimes.reduce((a, b) => a + b, 0) / acc.replyTimes.length
        : null;

    const killRate = acc.messageCount > 0 ? acc.conversationKills / acc.messageCount : 0;

    return {
      name: acc.name,
      color: colorMap.get(acc.name)!,
      initials: getInitials(acc.name),
      messageCount: acc.messageCount,
      sharePercent: (acc.messageCount / totalMessages) * 100,
      rank: idx + 1,
      wordCount: acc.wordCount,
      charCount: acc.charCount,
      avgWordsPerMsg: acc.messageCount > 0 ? acc.wordCount / acc.messageCount : 0,
      activeDays: acc.dates.size,
      longestStreakDays: computeLongestStreak(sortedMemberDates),
      maxConsecutiveMsgs: acc.maxConsecutive,
      nightMessages: acc.nightMessages,
      nightPercent: acc.messageCount > 0 ? (acc.nightMessages / acc.messageCount) * 100 : 0,
      morningMessages: acc.morningMessages,
      morningPercent: acc.messageCount > 0 ? (acc.morningMessages / acc.messageCount) * 100 : 0,
      audioCount: acc.audioCount,
      stickerCount: acc.stickerCount,
      imageCount: acc.imageCount,
      videoCount: acc.videoCount,
      gifCount: acc.gifCount,
      deletedCount: acc.deletedCount,
      linkCount: acc.linkCount,
      laughterGiven: acc.laughterGiven,
      laughterReceived: acc.laughterReceived,
      questionsCount: acc.questionsCount,
      exclamationCount: acc.exclamationCount,
      conversationStarts: acc.conversationStarts,
      conversationKills: acc.conversationKills,
      killRate,
      medianReplyMs: medReply,
      avgReplyMs: avgReply,
      replySampleCount: acc.replyTimes.length,
      peakHour: mPeakHour,
      topEmoji: topEmojis[0] ?? null,
      topWord: topWords[0] ?? null,
      topEmojis,
      topWords,
      longestMessage: acc.longestMessage,
      bestPartner,
      longestAbsenceDays: computeLongestAbsence(sortedMemberDates),
      hourDistribution: acc.hourDist,
      weekendPercent: 0,
      archetype: {
        id: 'placeholder',
        emoji: '✨',
        title: 'El Clásico',
        roast: 'Pieza clave para que este grupo funcione.',
        proofLabel: 'mensajes',
        proofValue: fmtNum(acc.messageCount),
        bg: '#12101c',
        fg: '#ffffff',
        accent: colorMap.get(acc.name)!,
      },
      badges: [],
    };
  });

  // Calcular % de fin de semana real por miembro
  const weekendByMember = new Map<string, number>();
  for (const m of msgs) {
    if (m.dayOfWeek === 0 || m.dayOfWeek === 6 || m.dayOfWeek === 5) {
      weekendByMember.set(m.displaySender, (weekendByMember.get(m.displaySender) ?? 0) + 1);
    }
  }
  for (const m of members) {
    m.weekendPercent = m.messageCount > 0 ? ((weekendByMember.get(m.name) ?? 0) / m.messageCount) * 100 : 0;
  }

  // Top Dúos
  const rawDuos = Array.from(pairStats.values()).sort((a, b) => b.count - a.count);
  const maxDuoCount = rawDuos[0]?.count || 1;
  const duos: DuoStats[] = rawDuos.slice(0, 4).map((p) => {
    const medGap = median(p.gaps) ?? 300000;
    const score = Math.min(99, Math.max(25, Math.round((p.count / maxDuoCount) * 85 + (medGap < 120000 ? 14 : 6))));
    return {
      a: p.a,
      b: p.b,
      colorA: colorMap.get(p.a) ?? MEMBER_COLORS[0],
      colorB: colorMap.get(p.b) ?? MEMBER_COLORS[1],
      initialsA: getInitials(p.a),
      initialsB: getInitials(p.b),
      interactions: p.count,
      medianGapMs: medGap,
      affinityScore: score,
      tagline: getDuoTagline(score, medGap),
    };
  });

  // Tiempos de respuesta (solo miembros con al menos 8 muestras)
  const minReplySamples = Math.max(3, Math.min(12, Math.floor(totalMessages * 0.005)));
  const replyRanking = members
    .filter((m) => m.medianReplyMs !== null && m.replySampleCount >= minReplySamples)
    .sort((a, b) => (a.medianReplyMs ?? Infinity) - (b.medianReplyMs ?? Infinity));

  const fastestReplier = replyRanking[0] ?? null;
  const slowestReplier = replyRanking.length >= 2 ? replyRanking[replyRanking.length - 1] : null;

  // === PREMIOS ROAST ===
  const minActivityForRatio = Math.max(5, Math.floor(totalMessages * 0.02));
  const eligible = members.filter((m) => m.messageCount >= minActivityForRatio);
  const pool = eligible.length >= 2 ? eligible : members;

  const awards: AwardCard[] = [];
  const pushAward = (
    id: string,
    category: 1 | 2 | 3,
    emoji: string,
    title: string,
    roast: string,
    winner: MemberStats,
    statLabel: string,
    statValue: string,
    accent: string,
    bg: string,
    fg: string
  ) => {
    const card: AwardCard = {
      id,
      category,
      emoji,
      title,
      roast,
      winner: winner.name,
      winnerColor: winner.color,
      winnerInitials: winner.initials,
      statLabel,
      statValue,
      accent,
      bg,
      fg,
    };
    awards.push(card);
    winner.badges.push(card);
  };

  // 1. Protagonista del Año
  if (members[0]) {
    pushAward(
      'main-character',
      1,
      '👑',
      'Protagonista',
      'Si el grupo fuera una serie, claramente cobraría el doble que el resto.',
      members[0],
      'de todo el chat',
      `${Math.round(members[0].sharePercent)}%`,
      '#08070d',
      'linear-gradient(155deg, #facc15 0%, #ff8c00 100%)',
      '#08070d'
    );
  }

  // 2. El Vampiro
  const vampire = [...pool].sort((a, b) => b.nightPercent - a.nightPercent || b.nightMessages - a.nightMessages)[0];
  if (vampire && vampire.nightMessages >= 3) {
    pushAward(
      'vampire',
      1,
      '🦉',
      'El Vampiro',
      'El sol le da alergia. Sus mejores ideas y chismes nacen después de medianoche.',
      vampire,
      'entre 12am y 5am',
      `${fmtNum(vampire.nightMessages)}`,
      '#d8b4fe',
      'linear-gradient(160deg, #1b0b3b 0%, #6d28d9 62%, #0a0616 100%)',
      '#ffffff'
    );
  }

  // 3. El Fantasma
  if (members.length >= 3) {
    const ghost = [...members].sort((a, b) => a.messageCount - b.messageCount)[0];
    if (ghost && ghost.name !== members[0].name) {
      pushAward(
        'ghost',
        1,
        '👻',
        'El Fantasma',
        'Lee los 200 mensajes en silencio y contesta tres días después como si nada.',
        ghost,
        ghost.longestAbsenceDays >= 7 ? 'días desaparecido' : 'mensajes en total',
        ghost.longestAbsenceDays >= 7 ? `${ghost.longestAbsenceDays}` : `${fmtNum(ghost.messageCount)}`,
        '#cbd5e1',
        'linear-gradient(160deg, #0f172a 0%, #334155 60%, #090d16 100%)',
        '#ffffff'
      );
    }
  }

  // 4. Asesino de Conversaciones
  const killer = [...pool].sort((a, b) => b.killRate - a.killRate || b.conversationKills - a.conversationKills)[0];
  if (killer && killer.conversationKills >= 3) {
    pushAward(
      'killer',
      1,
      '🔪',
      'Mata-Charlas',
      'Manda un mensaje y el grupo entero decide que es momento de desconectarse.',
      killer,
      'silencios de +4h',
      `${fmtNum(killer.conversationKills)}`,
      '#08070d',
      'linear-gradient(155deg, #ff2d75 0%, #ff5c39 100%)',
      '#08070d'
    );
  }

  // 5. El Comediante
  const comedian = [...pool].sort((a, b) => b.laughterReceived - a.laughterReceived)[0];
  if (comedian && comedian.laughterReceived >= 3) {
    pushAward(
      'comedian',
      2,
      '😂',
      'El Comediante',
      'Merece sueldo fijo por sostener el humor de este grupo todo el año.',
      comedian,
      'risas provocadas',
      `${fmtNum(comedian.laughterReceived)}`,
      '#08070d',
      'linear-gradient(155deg, #1ed760 0%, #a3e635 100%)',
      '#08070d'
    );
  } else {
    const laugher = [...pool].sort((a, b) => b.laughterGiven - a.laughterGiven)[0];
    if (laugher && laugher.laughterGiven >= 5) {
      pushAward(
        'comedian',
        2,
        '🤣',
        'Risa Fácil',
        'Se ríe hasta del "ok". El público soñado de cualquier chiste malo.',
        laugher,
        'risas enviadas',
        `${fmtNum(laugher.laughterGiven)}`,
        '#08070d',
        'linear-gradient(155deg, #1ed760 0%, #a3e635 100%)',
        '#08070d'
      );
    }
  }

  // 6. El Podcaster
  const podcaster = [...members].sort((a, b) => b.audioCount - a.audioCount)[0];
  if (podcaster && podcaster.audioCount >= 3) {
    pushAward(
      'podcaster',
      2,
      '🎙️',
      'El Podcaster',
      'Alérgico al teclado. Si el audio no dura mínimo tres minutos, no cuenta.',
      podcaster,
      'notas de voz',
      `${fmtNum(podcaster.audioCount)}`,
      '#ffffff',
      'linear-gradient(160deg, #ff5500 0%, #b91c1c 100%)',
      '#ffffff'
    );
  }

  // 7. El Novelista
  const novelist = [...pool].sort((a, b) => b.avgWordsPerMsg - a.avgWordsPerMsg)[0];
  if (novelist && novelist.avgWordsPerMsg >= 6) {
    pushAward(
      'novelist',
      2,
      '📜',
      'El Novelista',
      '¿Un "sí" o un "no"? Jamás. Cada opinión suya viene con prólogo y epílogo.',
      novelist,
      'palabras por msg',
      `${novelist.avgWordsPerMsg.toFixed(1)}`,
      '#08070d',
      'linear-gradient(155deg, #fb7185 0%, #f472b6 55%, #fde047 100%)',
      '#08070d'
    );
  }

  // 8. Metralleta
  const doubleTexter = [...pool].sort((a, b) => b.maxConsecutiveMsgs - a.maxConsecutiveMsgs)[0];
  if (doubleTexter && doubleTexter.maxConsecutiveMsgs >= 5) {
    pushAward(
      'machine-gun',
      2,
      '⚡',
      'Metralleta',
      'Escribe una palabra por mensaje y te explota el celular de notificaciones.',
      doubleTexter,
      'seguidos sin pausa',
      `${doubleTexter.maxConsecutiveMsgs}`,
      '#08070d',
      'linear-gradient(155deg, #22d3ee 0%, #3b82f6 100%)',
      '#08070d'
    );
  }

  // 9. El Stickerólogo
  const stickerKing = [...members].sort((a, b) => b.stickerCount - a.stickerCount)[0];
  if (stickerKing && stickerKing.stickerCount >= 4) {
    pushAward(
      'sticker-king',
      3,
      '🏷️',
      'Stickerólogo',
      'Tiene un sticker archivado para cada trauma, chisme y drama del grupo.',
      stickerKing,
      'stickers enviados',
      `${fmtNum(stickerKing.stickerCount)}`,
      '#08070d',
      'linear-gradient(155deg, #a78bfa 0%, #22d3ee 100%)',
      '#08070d'
    );
  }

  // 10. El Borra-Todo
  const deleter = [...members].sort((a, b) => b.deletedCount - a.deletedCount)[0];
  if (deleter && deleter.deletedCount >= 2) {
    pushAward(
      'deleter',
      3,
      '🕵️',
      'El Arrepentido',
      'Escribe, entra en pánico y borra. Tranquilo, todos alcanzamos a ver la noti.',
      deleter,
      'msgs eliminados',
      `${fmtNum(deleter.deletedCount)}`,
      '#f5d0fe',
      'linear-gradient(160deg, #18181b 0%, #701a75 75%, #09090b 100%)',
      '#ffffff'
    );
  }

  // 11. El Madrugador
  const earlyBird = [...pool].sort((a, b) => b.morningPercent - a.morningPercent || b.morningMessages - a.morningMessages)[0];
  if (earlyBird && earlyBird.morningMessages >= 4) {
    pushAward(
      'early-bird',
      3,
      '🌅',
      'El Madrugador',
      'Ya mandó "buenos días" y tres noticias cuando el resto ni apaga la alarma.',
      earlyBird,
      'entre 5am y 10am',
      `${fmtNum(earlyBird.morningMessages)}`,
      '#08070d',
      'linear-gradient(155deg, #fde047 0%, #fb923c 100%)',
      '#08070d'
    );
  }

  // 12. El Encendedor
  const starter = [...pool].sort((a, b) => b.conversationStarts - a.conversationStarts)[0];
  if (starter && starter.conversationStarts >= 4) {
    pushAward(
      'firestarter',
      3,
      '🔥',
      'El Encendedor',
      'Cuando el grupo parece muerto, cae con un "oye, no van a creer lo que pasó".',
      starter,
      'charlas revividas',
      `${fmtNum(starter.conversationStarts)}`,
      '#ffffff',
      'linear-gradient(160deg, #dc2626 0%, #ea580c 60%, #f59e0b 100%)',
      '#ffffff'
    );
  } else {
    const linker = [...members].sort((a, b) => b.linkCount - a.linkCount)[0];
    if (linker && linker.linkCount >= 3) {
      pushAward(
        'linker',
        3,
        '🔗',
        'El Curador',
        'Mantiene vivo al grupo a base de reels, TikToks y links sospechosos.',
        linker,
        'links compartidos',
        `${fmtNum(linker.linkCount)}`,
        '#08070d',
        'linear-gradient(155deg, #38bdf8 0%, #1ed760 100%)',
        '#08070d'
      );
    }
  }

  // === ASIGNAR UN ARQUETIPO ÚNICO A CADA INTEGRANTE ===
  const usedArchetypes = new Set<string>();
  const archetypeCatalog: {
    id: string;
    emoji: string;
    title: string;
    roast: string;
    score: (m: MemberStats) => number;
    proof: (m: MemberStats) => { label: string; value: string };
    bg: string;
    fg: string;
    accent: string;
  }[] = [
    {
      id: 'arch-main',
      emoji: '👑',
      title: 'El Protagonista',
      roast: 'El algoritmo de este grupo gira alrededor suyo.',
      score: (m) => (m.rank === 1 ? 1000 : 0),
      proof: (m) => ({ label: 'del grupo', value: `${Math.round(m.sharePercent)}%` }),
      bg: 'linear-gradient(155deg, #facc15 0%, #ff7a00 100%)',
      fg: '#08070d',
      accent: '#08070d',
    },
    {
      id: 'arch-ghost',
      emoji: '👻',
      title: 'El Fantasma',
      roast: 'Modo avión espiritual. Aparece cuando menos lo esperas.',
      score: (m) => (m.rank === members.length && members.length >= 3 ? 950 : 0) + m.longestAbsenceDays * 5,
      proof: (m) => ({ label: 'msgs enviados', value: fmtNum(m.messageCount) }),
      bg: 'linear-gradient(160deg, #0f172a 0%, #334155 100%)',
      fg: '#ffffff',
      accent: '#cbd5e1',
    },
    {
      id: 'arch-vampire',
      emoji: '🦇',
      title: 'El Nocturno',
      roast: 'Mientras todos duermen, recién está calentando.',
      score: (m) => m.nightPercent * 4 + m.nightMessages * 0.12,
      proof: (m) => ({ label: 'en la madrugada', value: `${Math.round(m.nightPercent)}%` }),
      bg: 'linear-gradient(160deg, #1b0b3b 0%, #7c3aed 100%)',
      fg: '#ffffff',
      accent: '#e9d5ff',
    },
    {
      id: 'arch-podcaster',
      emoji: '🎙️',
      title: 'El Podcaster',
      roast: 'Manda audios que se escuchan en velocidad 2x.',
      score: (m) => (m.messageCount > 0 ? (m.audioCount / m.messageCount) * 600 : 0) + m.audioCount * 0.6,
      proof: (m) => ({ label: 'audios enviados', value: fmtNum(m.audioCount) }),
      bg: 'linear-gradient(155deg, #ff5500 0%, #b91c1c 100%)',
      fg: '#ffffff',
      accent: '#fed7aa',
    },
    {
      id: 'arch-sticker',
      emoji: '🏷️',
      title: 'El Stickerólogo',
      roast: 'Comunica sentimientos exclusivamente en formato .webp.',
      score: (m) => (m.messageCount > 0 ? (m.stickerCount / m.messageCount) * 550 : 0) + m.stickerCount * 0.4,
      proof: (m) => ({ label: 'stickers', value: fmtNum(m.stickerCount) }),
      bg: 'linear-gradient(155deg, #a78bfa 0%, #22d3ee 100%)',
      fg: '#08070d',
      accent: '#08070d',
    },
    {
      id: 'arch-novelist',
      emoji: '📜',
      title: 'El Novelista',
      roast: 'Nunca dice algo en 3 palabras si puede usar 45.',
      score: (m) => m.avgWordsPerMsg * 14,
      proof: (m) => ({ label: 'palabras/msg', value: m.avgWordsPerMsg.toFixed(1) }),
      bg: 'linear-gradient(155deg, #fb7185 0%, #f43f5e 100%)',
      fg: '#08070d',
      accent: '#08070d',
    },
    {
      id: 'arch-fast',
      emoji: '⚡',
      title: 'El Relámpago',
      roast: 'Vive con el chat abierto y responde antes de que termines.',
      score: (m) => (m.medianReplyMs !== null && m.replySampleCount >= 3 ? Math.max(0, 120 - m.medianReplyMs / 60000) : 0),
      proof: (m) => ({ label: 'responde en', value: m.medianReplyMs !== null ? fmtDurationMs(m.medianReplyMs) : '—' }),
      bg: 'linear-gradient(155deg, #22d3ee 0%, #0ea5e9 100%)',
      fg: '#08070d',
      accent: '#08070d',
    },
    {
      id: 'arch-seen',
      emoji: '🧊',
      title: 'Clava el Visto',
      roast: 'Responde mentalmente y se olvida de apretar enviar.',
      score: (m) => (m.medianReplyMs !== null && m.replySampleCount >= 3 ? Math.min(180, m.medianReplyMs / 60000) : 0),
      proof: (m) => ({ label: 'tarda en volver', value: m.medianReplyMs !== null ? fmtDurationMs(m.medianReplyMs) : '—' }),
      bg: 'linear-gradient(160deg, #0c4a6e 0%, #1e1b4b 100%)',
      fg: '#ffffff',
      accent: '#7dd3fc',
    },
    {
      id: 'arch-comedian',
      emoji: '😂',
      title: 'La Risa Oficial',
      roast: 'Si algo da gracia en este grupo, estuvo ahí.',
      score: (m) => m.laughterReceived * 4 + m.laughterGiven * 0.4,
      proof: (m) => ({ label: 'risas generadas', value: fmtNum(Math.max(m.laughterReceived, m.laughterGiven)) }),
      bg: 'linear-gradient(155deg, #1ed760 0%, #a3e635 100%)',
      fg: '#08070d',
      accent: '#08070d',
    },
    {
      id: 'arch-deleter',
      emoji: '🕵️',
      title: 'El Misterioso',
      roast: 'Dice algo arriesgado y borra la evidencia al segundo.',
      score: (m) => m.deletedCount * 16 + (m.messageCount > 0 ? (m.deletedCount / m.messageCount) * 800 : 0),
      proof: (m) => ({ label: 'msgs borrados', value: fmtNum(m.deletedCount) }),
      bg: 'linear-gradient(160deg, #18181b 0%, #701a75 100%)',
      fg: '#ffffff',
      accent: '#f0abfc',
    },
    {
      id: 'arch-early',
      emoji: '☕',
      title: 'Club del Café',
      roast: 'Activa el grupo antes de que suene la segunda alarma.',
      score: (m) => m.morningPercent * 3.5 + m.morningMessages * 0.1,
      proof: (m) => ({ label: 'en la mañana', value: `${Math.round(m.morningPercent)}%` }),
      bg: 'linear-gradient(155deg, #fde047 0%, #fb923c 100%)',
      fg: '#08070d',
      accent: '#08070d',
    },
    {
      id: 'arch-asker',
      emoji: '❓',
      title: 'El Interrogador',
      roast: 'Siempre abre la encuesta mental del grupo.',
      score: (m) => (m.messageCount > 0 ? (m.questionsCount / m.messageCount) * 260 : 0),
      proof: (m) => ({ label: 'preguntas', value: fmtNum(m.questionsCount) }),
      bg: 'linear-gradient(155deg, #8b5cf6 0%, #ec4899 100%)',
      fg: '#ffffff',
      accent: '#fde047',
    },
    {
      id: 'arch-drama',
      emoji: '🎭',
      title: 'Pura Intensidad',
      roast: 'No habla: narra cada momento como si fuera final de novela.',
      score: (m) => (m.messageCount > 0 ? (m.exclamationCount / m.messageCount) * 260 : 0),
      proof: (m) => ({ label: 'exclamaciones', value: fmtNum(m.exclamationCount) }),
      bg: 'linear-gradient(155deg, #ff2d75 0%, #ff6b2b 100%)',
      fg: '#08070d',
      accent: '#08070d',
    },
    {
      id: 'arch-linker',
      emoji: '🔗',
      title: 'El Curador',
      roast: 'Nutre al grupo con memes, links y videos sin parar.',
      score: (m) => m.linkCount * 8 + m.imageCount * 0.9,
      proof: (m) => ({ label: 'links y fotos', value: fmtNum(m.linkCount + m.imageCount) }),
      bg: 'linear-gradient(155deg, #10b981 0%, #06b6d4 100%)',
      fg: '#08070d',
      accent: '#08070d',
    },
    {
      id: 'arch-weekend',
      emoji: '🎉',
      title: 'Alma de Viernes',
      roast: 'Se guarda toda la energía social para el fin de semana.',
      score: (m) => m.weekendPercent * 1.4,
      proof: (m) => ({ label: 'vie-dom', value: `${Math.round(m.weekendPercent)}%` }),
      bg: 'linear-gradient(155deg, #c084fc 0%, #f472b6 100%)',
      fg: '#08070d',
      accent: '#08070d',
    },
    {
      id: 'arch-streak',
      emoji: '🔥',
      title: 'El Constante',
      roast: 'El pilar emocional que siempre responde presente.',
      score: (m) => m.longestStreakDays * 2.5 + m.activeDays * 0.3,
      proof: (m) => ({ label: 'racha máxima', value: `${m.longestStreakDays}d` }),
      bg: 'linear-gradient(155deg, #ea580c 0%, #facc15 100%)',
      fg: '#08070d',
      accent: '#08070d',
    },
    {
      id: 'arch-spark',
      emoji: '✨',
      title: 'La Chispa',
      roast: 'Cuando todo se enfría, llega con el comentario exacto.',
      score: (m) => m.conversationStarts * 1.8,
      proof: (m) => ({ label: 'charlas abiertas', value: fmtNum(m.conversationStarts) }),
      bg: 'linear-gradient(155deg, #ec4899 0%, #8b5cf6 100%)',
      fg: '#ffffff',
      accent: '#fef08a',
    },
    {
      id: 'arch-minimal',
      emoji: '🗿',
      title: 'El Minimalista',
      roast: 'Máxima autoridad con el mínimo esfuerzo posible.',
      score: (m) => (m.avgWordsPerMsg > 0 ? Math.max(0, 60 - m.avgWordsPerMsg * 6) : 0),
      proof: (m) => ({ label: 'palabras/msg', value: m.avgWordsPerMsg.toFixed(1) }),
      bg: 'linear-gradient(155deg, #64748b 0%, #1e293b 100%)',
      fg: '#ffffff',
      accent: '#e2e8f0',
    },
    {
      id: 'arch-burst',
      emoji: '💥',
      title: 'Ráfaga Pura',
      roast: 'Si tiene una idea, te enteras en seis mensajes consecutivos.',
      score: (m) => m.maxConsecutiveMsgs * 6,
      proof: (m) => ({ label: 'seguidos máx', value: `${m.maxConsecutiveMsgs}` }),
      bg: 'linear-gradient(155deg, #06b6d4 0%, #1ed760 100%)',
      fg: '#08070d',
      accent: '#08070d',
    },
    {
      id: 'arch-wildcard',
      emoji: '🃏',
      title: 'El Comodín',
      roast: 'Impredecible, legendario y necesario en cualquier caos.',
      score: () => 1,
      proof: (m) => ({ label: 'mensajes', value: fmtNum(m.messageCount) }),
      bg: 'linear-gradient(155deg, #f43f5e 0%, #6366f1 100%)',
      fg: '#ffffff',
      accent: '#fde047',
    },
  ];

  // Priorizar al #1 primero y al último si hay >= 3, luego el resto por actividad
  for (const m of members) {
    // Si tiene badge de premio oficial y no fue usado aún, priorizar su arquetipo afín
    const ranked = archetypeCatalog
      .map((a) => ({ a, s: a.score(m) }))
      .sort((x, y) => y.s - x.s);
    const chosen = ranked.find((r) => !usedArchetypes.has(r.a.id))?.a ?? ranked[0].a;
    usedArchetypes.add(chosen.id);
    const pf = chosen.proof(m);
    m.archetype = {
      id: chosen.id,
      emoji: chosen.emoji,
      title: chosen.title,
      roast: chosen.roast,
      proofLabel: pf.label,
      proofValue: pf.value,
      bg: chosen.bg,
      fg: chosen.fg,
      accent: chosen.accent,
    };
  }

  // Palabras y bigramas top globales
  const topWords = topEntries<WordStat>(globalWords, 20, 'word');
  const topBigrams = Array.from(globalBigrams.entries())
    .filter(([, c]) => c >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word, count]) => ({ word, count }));
  const topEmojis = topEntries<EmojiStat>(globalEmojis, 10, 'emoji');

  const epicQuote = epicQuoteCandidate
    ? {
        sender: epicQuoteCandidate.sender,
        senderColor: colorMap.get(epicQuoteCandidate.sender) ?? MEMBER_COLORS[0],
        text: epicQuoteCandidate.text.length > 210 ? epicQuoteCandidate.text.slice(0, 207) + '…' : epicQuoteCandidate.text,
        dateLabel: fmtDateKeyLong(epicQuoteCandidate.dateKey),
        wordCount: epicQuoteCandidate.wordCount,
      }
    : null;

  return {
    groupName,
    periodLabel,
    selectedYear: options.year,
    startDate,
    endDate,
    dateRangeLabel,
    totalMessages,
    totalWords,
    totalChars,
    totalActiveDays,
    totalSpanDays,
    avgMessagesPerActiveDay: Math.round(totalMessages / Math.max(1, totalActiveDays)),
    longestGroupStreak,
    bookComparison: bookComparison(totalWords),
    peakHour,
    peakHourLabel: fmtHour(peakHour),
    peakDayOfWeek,
    peakDayName: DAYS_ES[peakDayOfWeek],
    groupChronotype: getChronotype(hourCounts),
    monthlyCounts,
    peakMonth: { month: peakMonthObj.month, label: peakMonthObj.label, count: peakMonthObj.count },
    heatmap,
    heatmapMax,
    busiestDay: {
      dateKey: busiestKey,
      label: fmtDateKeyLong(busiestKey),
      count: busiestEntry.count,
      topSender: busiestTopSender ? busiestTopSender[0] : members[0].name,
      topSenderCount: busiestTopSender ? busiestTopSender[1] : 0,
      topEmoji: busiestTopEmoji ? busiestTopEmoji[0] : null,
    },
    quietestStretchDays,
    members,
    awards,
    duos,
    topWords,
    topBigrams,
    topEmojis,
    media,
    fastestReplier,
    slowestReplier,
    replyRanking,
    epicQuote,
    isDemo: chat.isDemo,
  };
}

export function formatMemberReplyTime(m: MemberStats): string {
  if (m.medianReplyMs === null) return '—';
  return fmtDurationMs(m.medianReplyMs);
}

export function formatShortMember(name: string): string {
  return shortName(name, 14);
}
