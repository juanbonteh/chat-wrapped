import JSZip from 'jszip';
import type { MediaKind, ParsedChat, ParsedMessage } from '../types';

// Caracteres invisibles que WhatsApp inserta (LRM, RLM, NNBSP, NBSP, directional marks, BOM)
const INVISIBLE_RE = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const SPACE_NORM_RE = /[\u00a0\u202f\u2007]/g;

// Formato iOS: [28/12/2026, 12:30:44 p. m.] Nombre: Mensaje
// o sin coma / sin segundos: [28/12/26 12:30] Nombre: Mensaje
const IOS_LINE_RE =
  /^\[(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([ap]\.?\s?m\.?))?\]\s*(.*)$/i;

// Formato Android: 28/12/2026, 12:30 - Nombre: Mensaje
// o con segundos / sin coma / guion largo: 28/12/26 12:30 p. m. – Nombre: Mensaje
const ANDROID_LINE_RE =
  /^(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([ap]\.?\s?m\.?))?\s*[-–—]\s*(.*)$/i;

const URL_RE = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
const LAUGH_RE =
  /\b(?:(?:ja){2,}j?|jaja+|(?:je){2,}j?|(?:ji){2,}j?|(?:ha){2,}h?|(?:he){2,}h?|(?:js){2,}j?|kjj+|k+j+a+|xd+|lmao|lmfao|rofl|lol+)\b|[😂🤣😹😆]/giu;

// Regex moderna para emojis compuestos (incluye tonos de piel \p{Emoji_Modifier} y secuencias ZWJ)
let EMOJI_RE: RegExp;
try {
  EMOJI_RE =
    /(?:\p{Regional_Indicator}{2}|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})(?:\uFE0F|\p{Emoji_Modifier})?)*)/gu;
} catch {
  EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu;
}

// Modificadores de tono de piel / variación sueltos que nunca deben contarse solos
const STANDALONE_MODIFIER_RE = /^[\u{1F3FB}-\u{1F3FF}\uFE0E\uFE0F\u200D]$/u;

const EDITED_RE = /<?\s*(?:se editó este mensaje\.?|this message was edited\.?|mensaje editado\.?)\s*>?$/i;

const SYSTEM_BODY_PATTERNS = [
  /cifrad[oa]s? de extremo a extremo/i,
  /ni siquiera whatsapp puede leerlos/i,
  /nadie fuera de este chat/i,
  /end-to-end encrypted/i,
  /no one outside of this chat/i,
  /(?:creó|creaste|se creó) (?:el|este) grupo/i,
  /(?:created|you created) (?:this )?group/i,
  /te añadió|te agregó|added you|te uniste/i,
  /(?:añadió|agregó|añadiste|agregaste|se añadió|se agregó) a\b/i,
  /(?:eliminó|sacó|quitó|eliminaste|sacaste|quitaste|se eliminó|se sacó) a\b/i,
  /\b(?:salió|abandonó|saliste)(?: del grupo)?\.?$/i,
  /\bleft$/i,
  /(?:cambió|cambiaste|se cambió) el asunto|(?:cambió|cambiaste|se cambió) el nombre del grupo|changed the subject/i,
  /(?:cambió|cambiaste|se cambió) el ícono|(?:cambió|cambiaste|se cambió) la imagen|changed this group's icon/i,
  /(?:cambió|cambiaste|se cambió) la descripción|changed the group description/i,
  /(?:cambió|cambiaste|se cambió) los ajustes|actualizó los permisos|updated group settings/i,
  /se unió usando el enlace|joined using this group's invite link|unió usando un enlace/i,
  /cambió su número de teléfono|changed their phone number/i,
  /ahora eres admin|ahora es admin|ya no eres admin|now an admin|no longer an admin/i,
  /mensajes temporales|disappearing messages|temporizador de mensajes/i,
  /(?:se restableció|restableciste) el enlace|reset this group's invite link/i,
  /(?:fijó|fijaste|se fijó) un mensaje|pinned a message/i,
  /(?:inició|iniciaste) una (?:video)?llamada|started a call|llamada (?:de voz |video)?perdida|missed (?:voice |video )?call/i,
  /llamada grupal|group call/i,
  /tu código de seguridad cambió|se cambió el código de seguridad|your security code with/i,
  /esperando este mensaje|waiting for this message/i,
  /solo los admin(?:istradores)? pueden enviar|los administradores pueden editar/i,
  /empresa usa un servicio seguro|business uses a secure service/i,
  /se añadió a la comunidad|added to the community|creaste una comunidad|esta comunidad/i,
  /se desactivó la opción|activaste|desactivaste los mensajes/i,
  /cambió el temporizador|actualizaste el temporizador|turned on disappearing|turned off disappearing/i,
];

const STRICT_SYSTEM_RE =
  /cifrad[oa]s? de extremo a extremo|ni siquiera whatsapp puede leerlos|nadie fuera de este chat|end-to-end encrypted|no one outside of this chat|esperando este mensaje|waiting for this message|tu código de seguridad cambió|your security code with|creaste (?:el|este) grupo|you created this group|cambió el asunto|cambiaste el asunto|cambió el ícono|cambiaste el ícono|cambió la descripción|cambiaste la descripción|ahora eres admin|se restableció el enlace|mensajes temporales|disappearing messages|missed (?:voice |video )?call|llamada (?:de voz |video)?perdida/i;

function cleanLine(raw: string): string {
  return raw.replace(INVISIBLE_RE, '').replace(SPACE_NORM_RE, ' ');
}

function normalizeAmPm(meridiem?: string): 'am' | 'pm' | null {
  if (!meridiem) return null;
  const m = meridiem.toLowerCase().replace(/[^ap]/g, '');
  if (m === 'a') return 'am';
  if (m === 'p') return 'pm';
  return null;
}

function normalizeYear(y: number): number {
  if (y < 100) return y >= 70 ? 1900 + y : 2000 + y;
  return y;
}

function detectMediaKind(rawText: string): { kind: MediaKind; isSystemHint?: boolean } {
  const t = rawText.trim().toLowerCase();
  // Mensajes vacíos o omitidos genéricos
  if (
    t === '<multimedia omitido>' ||
    t === '<media omitted>' ||
    t === 'archivo adjunto omitido' ||
    t === 'media omitted'
  ) {
    return { kind: 'image' };
  }
  if (/sticker omitido|sticker omitted|\bstk-\d+.*\.webp\b/i.test(rawText)) {
    return { kind: 'sticker' };
  }
  if (/audio omitido|audio omitted|nota de voz omitida|\bptt-\d+.*\.opus\b|\baud-\d+/i.test(rawText)) {
    return { kind: 'audio' };
  }
  if (/gif omitido|gif omitted/i.test(rawText)) {
    return { kind: 'gif' };
  }
  if (/video omitido|video omitted|\bvid-\d+.*\.mp4\b/i.test(rawText)) {
    return { kind: 'video' };
  }
  if (/imagen omitida|image omitted|\bimg-\d+.*\.(jpg|jpeg|png|webp)\b/i.test(rawText)) {
    return { kind: 'image' };
  }
  if (/documento omitido|document omitted|\.(pdf|docx?|xlsx?|pptx?|zip)\s*\(archivo adjunto\)/i.test(rawText)) {
    return { kind: 'document' };
  }
  if (/ubicación:|location:|ubicación en tiempo real|live location/i.test(rawText)) {
    return { kind: 'location' };
  }
  if (/^encuesta:|^poll:/i.test(rawText)) {
    return { kind: 'poll' };
  }
  if (/tarjeta de contacto omitida|contact card omitted|\.vcf\s*\(archivo adjunto\)/i.test(rawText)) {
    return { kind: 'contact' };
  }
  if (
    /se eliminó este mensaje|eliminaste este mensaje|this message was deleted|you deleted this message/i.test(
      rawText
    )
  ) {
    return { kind: 'deleted' };
  }
  if (/\(archivo adjunto\)|\(file attached\)/i.test(rawText)) {
    if (/\.(webp)\b/i.test(rawText)) return { kind: 'sticker' };
    if (/\.(opus|ogg|mp3|m4a|aac|wav)\b/i.test(rawText)) return { kind: 'audio' };
    if (/\.(mp4|mov|avi|mkv)\b/i.test(rawText)) return { kind: 'video' };
    if (/\.(jpg|jpeg|png|heic)\b/i.test(rawText)) return { kind: 'image' };
    return { kind: 'document' };
  }
  return { kind: 'none' };
}

function isMediaPlaceholder(text: string): boolean {
  const t = text.trim();
  return (
    /^<[^>]+omitid[oa]>$/i.test(t) ||
    /^<media omitted>$/i.test(t) ||
    /^(?:imagen|video|audio|sticker|gif|documento|tarjeta de contacto)\s+omitid[oa]$/i.test(t) ||
    /^(?:image|video|audio|sticker|gif|document|contact card)\s+omitted$/i.test(t) ||
    /^se eliminó este mensaje\.?$/i.test(t) ||
    /^eliminaste este mensaje\.?$/i.test(t) ||
    /^this message was deleted\.?$/i.test(t) ||
    /^you deleted this message\.?$/i.test(t) ||
    /\((?:archivo adjunto|file attached)\)$/i.test(t)
  );
}

export function extractEmojis(text: string): string[] {
  const matches = text.match(EMOJI_RE);
  if (!matches) return [];
  // Filtrar caracteres sueltos tipo ©, ®, #, *, dígitos y modificadores de tono de piel aislados
  return matches.filter((e) => {
    const code = e.codePointAt(0) ?? 0;
    if (code < 0x203c) return false;
    if (STANDALONE_MODIFIER_RE.test(e)) return false;
    return true;
  });
}

function inferGroupName(fileName: string, messages: RawMessage[]): string {
  const base = fileName.replace(/\.(zip|txt)$/i, '').trim();
  const patterns = [
    /^Chat de WhatsApp con\s+(.+)$/i,
    /^WhatsApp Chat with\s+(.+)$/i,
    /^WhatsApp Chat -?\s*(.+)$/i,
    /^Conversa do WhatsApp com\s+(.+)$/i,
  ];
  for (const re of patterns) {
    const m = base.match(re);
    if (m?.[1]?.trim()) return m[1].trim();
  }
  // Intentar encontrar "cambió el asunto a «...»", "creó el grupo \"...\""
  for (const msg of messages) {
    if (msg.isSystem) {
      const m =
        msg.body.match(/asunto(?:\s+del grupo)?\s+a\s+[«"“](.+?)[»"”]/i) ||
        msg.body.match(/subject(?:\s+to)?\s+[«"“](.+?)[»"”]/i) ||
        msg.body.match(/nombre del grupo a\s+[«"“](.+?)[»"”]/i) ||
        msg.body.match(/creó (?:el|este) grupo\s+[«"“](.+?)[»"”]/i) ||
        msg.body.match(/created (?:this )?group\s+[«"“](.+?)[»"”]/i);
      if (m?.[1]?.trim()) return m[1].trim();
    }
  }
  if (base && base.toLowerCase() !== '_chat' && base.toLowerCase() !== 'chat') {
    return base.replace(/[_-]+/g, ' ').trim();
  }
  return 'Nuestro Grupo';
}

interface RawHeaderMatch {
  d1: number;
  d2: number;
  d3: number;
  hour: number;
  minute: number;
  second: number;
  meridiem: 'am' | 'pm' | null;
  rest: string;
}

function matchHeader(line: string): RawHeaderMatch | null {
  let m = line.match(IOS_LINE_RE);
  if (!m) m = line.match(ANDROID_LINE_RE);
  if (!m) return null;
  return {
    d1: parseInt(m[1], 10),
    d2: parseInt(m[2], 10),
    d3: parseInt(m[3], 10),
    hour: parseInt(m[4], 10),
    minute: parseInt(m[5], 10),
    second: m[6] ? parseInt(m[6], 10) : 0,
    meridiem: normalizeAmPm(m[7]),
    rest: m[8] ?? '',
  };
}

function detectDateFormat(headers: RawHeaderMatch[]): 'DMY' | 'MDY' {
  let dmyVotes = 0;
  let mdyVotes = 0;
  for (const h of headers) {
    // Si es YYYY-MM-DD, lo manejamos aparte
    if (h.d1 > 1000) continue;
    if (h.d1 > 12 && h.d2 <= 12) return 'DMY';
    if (h.d2 > 12 && h.d1 <= 12) return 'MDY';
    // Votar por formato 24h sin AM/PM -> típicamente DMY en español
    if (!h.meridiem) dmyVotes++;
    else if (h.d1 <= 12 && h.d2 <= 12) {
      // Si las transiciones del primer número avanzan más rápido que el segundo
      mdyVotes += 0;
    }
  }
  // Verificar monotonicidad: el campo que varía más seguido suele ser el día
  let d1Changes = 0;
  let d2Changes = 0;
  for (let i = 1; i < Math.min(headers.length, 400); i++) {
    const prev = headers[i - 1];
    const curr = headers[i];
    if (prev.d1 > 1000 || curr.d1 > 1000) continue;
    if (prev.d1 !== curr.d1) d1Changes++;
    if (prev.d2 !== curr.d2) d2Changes++;
  }
  if (d1Changes > d2Changes * 1.4) return 'DMY';
  if (d2Changes > d1Changes * 1.4) return 'MDY';
  return dmyVotes >= mdyVotes ? 'DMY' : 'MDY';
}

function buildDate(h: RawHeaderMatch, format: 'DMY' | 'MDY'): Date {
  let year: number;
  let month: number;
  let day: number;
  if (h.d1 > 1000) {
    year = h.d1;
    month = h.d2;
    day = h.d3;
  } else if (format === 'DMY') {
    day = h.d1;
    month = h.d2;
    year = normalizeYear(h.d3);
  } else {
    month = h.d1;
    day = h.d2;
    year = normalizeYear(h.d3);
  }

  let hour = h.hour;
  if (h.meridiem === 'pm' && hour < 12) hour += 12;
  if (h.meridiem === 'am' && hour === 12) hour = 0;
  hour = Math.min(23, Math.max(0, hour));

  const d = new Date(year, Math.max(0, month - 1), Math.max(1, day), hour, h.minute, h.second);
  return d;
}

interface RawMessage {
  header: RawHeaderMatch;
  sender: string;
  body: string;
  isSystem: boolean;
}

function splitSenderAndBody(rest: string): { sender: string; body: string; isSystem: boolean } {
  const colonIdx = rest.indexOf(': ');
  if (colonIdx > 0 && colonIdx <= 65) {
    const sender = rest.slice(0, colonIdx).trim();
    const body = rest.slice(colonIdx + 2);
    // Verificar falsos positivos de sistema con ':'
    const lowerRest = rest.toLowerCase();
    if (
      SYSTEM_BODY_PATTERNS.some((re) => re.test(sender)) ||
      (lowerRest.includes('cifrado de extremo a extremo') && sender.length > 35)
    ) {
      return { sender: 'Sistema', body: rest, isSystem: true };
    }
    if (sender.length === 0) {
      return { sender: 'Sistema', body: rest, isSystem: true };
    }
    return { sender, body, isSystem: false };
  }
  // Mensaje que termina con ":" sin contenido tras el espacio (ej. iOS multimedia raro)
  if (rest.endsWith(':') && rest.length <= 65) {
    return { sender: rest.slice(0, -1).trim(), body: '', isSystem: false };
  }
  return { sender: 'Sistema', body: rest, isSystem: true };
}

export function parseWhatsAppText(
  rawText: string,
  fileName: string,
  onProgress?: (pct: number, label: string) => void
): ParsedChat {
  onProgress?.(20, 'Leyendo mensajes…');
  const lines = rawText.split(/\r?\n/);
  const rawMessages: RawMessage[] = [];
  const sampleHeaders: RawHeaderMatch[] = [];

  for (let i = 0; i < lines.length; i++) {
    const cleaned = cleanLine(lines[i]);
    if (!cleaned.trim() && rawMessages.length === 0) continue;
    const h = matchHeader(cleaned);
    if (h) {
      if (sampleHeaders.length < 1500) sampleHeaders.push(h);
      const { sender, body, isSystem } = splitSenderAndBody(h.rest);
      const sysCheck =
        !isSystem &&
        (STRICT_SYSTEM_RE.test(body) ||
          (SYSTEM_BODY_PATTERNS.some((re) => re.test(body)) && body.length < 220 && !body.includes('\n')));
      rawMessages.push({
        header: h,
        sender: sysCheck ? 'Sistema' : sender,
        body,
        isSystem: isSystem || sysCheck,
      });
    } else if (rawMessages.length > 0) {
      // Línea continuación de mensaje multilínea
      rawMessages[rawMessages.length - 1].body += '\n' + cleaned;
    }
  }

  if (rawMessages.length === 0) {
    throw new Error(
      'No encontramos mensajes válidos de WhatsApp en este archivo. Asegúrate de exportar el chat en formato .zip o .txt.'
    );
  }

  onProgress?.(52, 'Detectando fechas y multimedia…');
  const dateFormat = detectDateFormat(sampleHeaders);
  const messages: ParsedMessage[] = [];
  const participantSet = new Set<string>();
  const yearCounts = new Map<number, number>();
  let systemMessages = 0;

  for (let i = 0; i < rawMessages.length; i++) {
    const rm = rawMessages[i];
    const dt = buildDate(rm.header, dateFormat);
    const ts = dt.getTime();
    if (Number.isNaN(ts)) continue;

    if (rm.isSystem) {
      systemMessages++;
      continue;
    }

    let body = rm.body.trim();
    const isEdited = EDITED_RE.test(body);
    if (isEdited) body = body.replace(EDITED_RE, '').trim();

    const { kind: mediaKind } = detectMediaKind(body);
    const isPlaceholder = isMediaPlaceholder(body);
    const cleanTextForCounts = isPlaceholder ? '' : body;

    const urlMatches = cleanTextForCounts.match(URL_RE);
    const urlCount = urlMatches ? urlMatches.length : 0;
    const textNoUrls = cleanTextForCounts.replace(URL_RE, ' ').trim();

    const words = textNoUrls ? textNoUrls.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const charCount = textNoUrls.length;
    const emojis = extractEmojis(textNoUrls);
    const laughterMatches = textNoUrls.match(LAUGH_RE);
    const laughterCount = laughterMatches ? laughterMatches.length : 0;

    const year = dt.getFullYear();
    const month = dt.getMonth();
    const day = dt.getDate();
    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    participantSet.add(rm.sender);
    yearCounts.set(year, (yearCounts.get(year) ?? 0) + 1);

    messages.push({
      id: messages.length,
      timestamp: ts,
      year,
      month,
      day,
      dayOfWeek: dt.getDay(),
      hour: dt.getHours(),
      minute: dt.getMinutes(),
      dateKey,
      sender: rm.sender,
      text: isPlaceholder ? '' : body,
      isSystem: false,
      mediaKind,
      isEdited,
      urlCount,
      wordCount,
      charCount,
      laughterCount,
      emojis,
    });
  }

  if (messages.length === 0) {
    throw new Error('El archivo parece contener solo mensajes del sistema.');
  }

  // Asegurar orden cronológico estable
  messages.sort((a, b) => a.timestamp - b.timestamp || a.id - b.id);

  const groupName = inferGroupName(fileName, rawMessages);

  // Salvaguarda iOS: en chats grupales (3+ emisores), si aparece un emisor con el
  // nombre exacto del grupo y muy pocos mensajes (<= 5), son avisos de sistema de WhatsApp.
  if (participantSet.size >= 3) {
    const normGroup = groupName.trim().toLowerCase();
    const groupSenderMsgs = messages.filter((m) => m.sender.trim().toLowerCase() === normGroup);
    if (groupSenderMsgs.length > 0 && groupSenderMsgs.length <= 5) {
      const dropSet = new Set(groupSenderMsgs.map((m) => m.sender));
      const kept = messages.filter((m) => !dropSet.has(m.sender));
      if (kept.length > 0) {
        systemMessages += groupSenderMsgs.length;
        messages.length = 0;
        messages.push(...kept);
        for (const s of dropSet) participantSet.delete(s);
        yearCounts.clear();
        for (const m of messages) yearCounts.set(m.year, (yearCounts.get(m.year) ?? 0) + 1);
      }
    }
  }

  for (let i = 0; i < messages.length; i++) messages[i].id = i;

  const years = Array.from(yearCounts.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => b.year - a.year);

  onProgress?.(78, 'Preparando estadísticas…');

  return {
    groupName,
    fileName,
    dateFormat,
    messages,
    participants: Array.from(participantSet),
    years,
    totalLines: lines.length,
    systemMessages,
    startDate: messages[0].timestamp,
    endDate: messages[messages.length - 1].timestamp,
  };
}

export async function extractTextFromFile(
  file: File,
  onProgress?: (pct: number, label: string) => void
): Promise<{ text: string; sourceName: string }> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.zip')) {
    onProgress?.(10, 'Abriendo archivo .zip…');
    const buffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);
    const txtCandidates = Object.values(zip.files).filter((f) => {
      if (f.dir) return false;
      const n = f.name;
      if (n.includes('__MACOSX/') || n.split('/').pop()?.startsWith('._')) return false;
      return n.toLowerCase().endsWith('.txt');
    });

    if (txtCandidates.length === 0) {
      throw new Error('Este .zip no contiene ningún archivo .txt de chat de WhatsApp.');
    }

    // Preferir _chat.txt o el .txt más grande
    txtCandidates.sort((a, b) => {
      const aChat = /_chat\.txt$/i.test(a.name) ? 1 : 0;
      const bChat = /_chat\.txt$/i.test(b.name) ? 1 : 0;
      if (aChat !== bChat) return bChat - aChat;
      // @ts-expect-error internal uncompressed size if available
      const aSize = a._data?.uncompressedSize ?? 0;
      // @ts-expect-error internal uncompressed size if available
      const bSize = b._data?.uncompressedSize ?? 0;
      return bSize - aSize;
    });

    const chosen = txtCandidates[0];
    onProgress?.(16, `Extrayendo ${chosen.name.split('/').pop()}…`);
    const text = await chosen.async('string');
    return { text, sourceName: file.name };
  }

  if (lower.endsWith('.txt')) {
    onProgress?.(12, 'Leyendo archivo .txt…');
    const text = await file.text();
    return { text, sourceName: file.name };
  }

  throw new Error('Formato no soportado. Sube el .zip o .txt exportado desde WhatsApp.');
}

export async function parseChatFile(
  file: File,
  onProgress?: (pct: number, label: string) => void
): Promise<ParsedChat> {
  const { text, sourceName } = await extractTextFromFile(file, onProgress);
  // Pequeña pausa para que el navegador pinte el progreso
  await new Promise((r) => setTimeout(r, 40));
  const parsed = parseWhatsAppText(text, sourceName, onProgress);
  onProgress?.(100, '¡Listo!');
  return parsed;
}
