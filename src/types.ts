export type MediaKind =
  | 'none'
  | 'image'
  | 'video'
  | 'audio'
  | 'sticker'
  | 'gif'
  | 'document'
  | 'location'
  | 'poll'
  | 'contact'
  | 'deleted';

export interface ParsedMessage {
  id: number;
  timestamp: number; // ms epoch
  year: number;
  month: number; // 0-11
  day: number; // 1-31
  dayOfWeek: number; // 0=Dom..6=Sáb
  hour: number; // 0-23
  minute: number; // 0-59
  dateKey: string; // YYYY-MM-DD
  sender: string;
  text: string;
  isSystem: boolean;
  mediaKind: MediaKind;
  isEdited: boolean;
  urlCount: number;
  wordCount: number;
  charCount: number;
  laughterCount: number;
  emojis: string[];
}

export interface ParsedChat {
  groupName: string;
  fileName: string;
  dateFormat: 'DMY' | 'MDY';
  messages: ParsedMessage[];
  participants: string[];
  years: { year: number; count: number }[];
  totalLines: number;
  systemMessages: number;
  startDate: number;
  endDate: number;
  isDemo?: boolean;
}

export interface WordStat {
  word: string;
  count: number;
}

export interface EmojiStat {
  emoji: string;
  count: number;
}

export interface MemberArchetype {
  id: string;
  emoji: string;
  title: string;
  roast: string;
  proofLabel: string;
  proofValue: string;
  bg: string;
  fg: string;
  accent: string;
}

export interface MemberStats {
  name: string;
  color: string;
  initials: string;
  messageCount: number;
  sharePercent: number;
  rank: number;
  wordCount: number;
  charCount: number;
  avgWordsPerMsg: number;
  activeDays: number;
  longestStreakDays: number;
  maxConsecutiveMsgs: number;
  nightMessages: number; // 00:00 - 04:59
  nightPercent: number;
  morningMessages: number; // 05:00 - 09:59
  morningPercent: number;
  audioCount: number;
  stickerCount: number;
  imageCount: number;
  videoCount: number;
  gifCount: number;
  deletedCount: number;
  linkCount: number;
  laughterGiven: number; // risas que envió
  laughterReceived: number; // risas que provocó en otros en los siguientes 2 min
  questionsCount: number;
  exclamationCount: number;
  conversationStarts: number; // tras >=4h silencio
  conversationKills: number; // último msg antes de >=4h silencio
  killRate: number;
  medianReplyMs: number | null;
  avgReplyMs: number | null;
  replySampleCount: number;
  peakHour: number;
  topEmoji: EmojiStat | null;
  topWord: WordStat | null;
  topEmojis: EmojiStat[];
  topWords: WordStat[];
  longestMessage: { text: string; wordCount: number; dateKey: string } | null;
  bestPartner: { name: string; count: number; percent: number } | null;
  longestAbsenceDays: number;
  hourDistribution: number[]; // 24
  weekendPercent: number;
  archetype: MemberArchetype;
  badges: AwardCard[];
}

export interface AwardCard {
  id: string;
  emoji: string;
  title: string;
  roast: string;
  winner: string;
  winnerColor: string;
  winnerInitials: string;
  statLabel: string;
  statValue: string;
  accent: string;
  bg: string;
  fg: string;
  category: 1 | 2 | 3;
}

export interface DuoStats {
  a: string;
  b: string;
  colorA: string;
  colorB: string;
  initialsA: string;
  initialsB: string;
  interactions: number;
  medianGapMs: number;
  affinityScore: number; // 0-100
  tagline: string;
}

export interface TopicStat {
  id: string;
  emoji: string;
  label: string;
  count: number;
  sharePercent: number;
  keywords: string[];
  color: string;
}

export interface TrendInsight {
  id: string;
  emoji: string;
  label: string;
  value: string;
  detail: string;
  accent: string;
}

export interface HighlightDay {
  dateKey: string;
  label: string;
  count: number;
  topSender: string;
  topSenderCount: number;
  topEmoji: string | null;
  keywords: string[];
}

export interface GroupWrappedStats {
  groupName: string;
  periodLabel: string; // "2026" o "Todo el historial"
  selectedYear: number | 'all';
  startDate: number;
  endDate: number;
  dateRangeLabel: string;
  totalMessages: number;
  totalWords: number;
  totalChars: number;
  totalActiveDays: number;
  totalSpanDays: number;
  avgMessagesPerActiveDay: number;
  longestGroupStreak: number;
  bookComparison: string;
  peakHour: number;
  peakHourLabel: string;
  peakDayOfWeek: number;
  peakDayName: string;
  groupChronotype: {
    emoji: string;
    label: string;
    description: string;
  };
  monthlyCounts: { month: number; label: string; shortLabel: string; count: number }[];
  peakMonth: { month: number; label: string; count: number };
  heatmap: number[][]; // [7][24] (0=Lun .. 6=Dom para visualización)
  heatmapMax: number;
  busiestDay: HighlightDay;
  quietestStretchDays: number;
  members: MemberStats[];
  awards: AwardCard[];
  duos: DuoStats[];
  allDuos: DuoStats[];
  coldestDuo: DuoStats | null;
  topWords: WordStat[];
  topWordOwner: { word: string; sender: string; count: number } | null;
  topBigrams: WordStat[];
  topEmojis: EmojiStat[];
  topics: TopicStat[];
  trends: TrendInsight[];
  risingWord: { word: string; growthPct: number; recentCount: number } | null;
  risingMember: { name: string; color: string; initials: string; deltaPts: number } | null;
  media: {
    stickers: number;
    audios: number;
    images: number;
    videos: number;
    gifs: number;
    documents: number;
    links: number;
    deleted: number;
    laughter: number;
    polls: number;
  };
  fastestReplier: MemberStats | null;
  slowestReplier: MemberStats | null;
  replyRanking: MemberStats[];
  epicQuote: {
    sender: string;
    senderColor: string;
    text: string;
    dateLabel: string;
    wordCount: number;
  } | null;
  isDemo?: boolean;
}
