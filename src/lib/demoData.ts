import type { ParsedChat, ParsedMessage } from '../types';

// Generador determinista para que la demo se vea igual de brutal siempre
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const PROFILES = [
  {
    name: 'Sofi Méndez',
    weight: 0.28,
    hours: [21, 22, 23, 20, 19, 14, 15, 16, 17, 0, 1],
    emojis: ['😭', '😂', '💀', '🔥', '✨', '🫠'],
    phrases: [
      'no puedo más con esta vida 😭',
      '¿alguien se apunta a café hoy o me muero sola?',
      'amigos paren todo que tengo chisme fresco',
      'literalmente acabo de ver lo más random del planeta',
      'ok ya voy saliendo (mentira sigo en pijama)',
      'jajajaja nooo me mataste con eso 😂',
      'manden ubicación porfa que me pierdo siempre',
      '¿y si pedimos pizza y fingimos ser adultos mañana?',
      'les juro que esta semana sí voy al gym 💀',
      'amo este grupo más que a mi paz mental ✨',
    ],
    stickers: 0.14,
    audios: 0.04,
    images: 0.07,
    deleted: 0.012,
  },
  {
    name: 'Mateo Rojas',
    weight: 0.22,
    hours: [0, 1, 2, 3, 23, 22, 16, 15, 17, 21],
    emojis: ['💀', '😂', '🤡', '🫡', '🔥', '🤣'],
    phrases: [
      'están todos dormidos o qué onda',
      'bro eso no es excusa, yo estoy despierto desde las 3am viendo documentales',
      'jajajaja qué joya hermano',
      'confirmado: hoy es noche de tacos o no duermo',
      'me acabo de acordar de algo épico del viaje',
      '¿quién se mete a jugar en 10 minutos?',
      'ya te mando el meme que explica toda mi semana',
      'jajaja literal el 100% del grupo somos unos payasos 🤡',
      'acabo de escuchar el chisme del siglo, esperen audio',
      'yo solo opino que nos merecemos vacaciones pagas ya mismo',
    ],
    stickers: 0.09,
    audios: 0.05,
    images: 0.06,
    deleted: 0.008,
  },
  {
    name: 'Camila Torres',
    weight: 0.19,
    hours: [7, 8, 9, 10, 11, 13, 14, 18, 20, 21],
    emojis: ['😂', '🥰', '☕', '❤️', '🙌', '😭'],
    phrases: [
      '¡buenos días gente bonita! ya tengo el café en mano ☕',
      'ay noooo qué risa jajaja',
      'si quieren reservamos para el sábado a las 8 y nos vemos todos',
      'chicos les paso un resumen súper rápido de lo que hablamos ayer porque sé que nadie leyó los últimos noventa mensajes y ya va a empezar otra discusión sobre el plan del fin de semana así que mejor confirmemos de una vez quién lleva hielo quién lleva comida y a qué hora salimos',
      'estoy orgullosa de ustedes aunque sean un desastre 🥰',
      'acabo de pasar por una cafetería increíble, tenemos que ir',
      '¿ya vieron el reel que les mandé? no tiene desperdicio',
      'jajajaja me encanta cómo nos entendemos sin esfuerzo',
      'bueno yo ya cumplí por hoy, los quiero ❤️',
      'confirmen asistencia antes del viernes o los saco del excel',
    ],
    stickers: 0.06,
    audios: 0.16,
    images: 0.08,
    deleted: 0.004,
  },
  {
    name: 'Diego Herrera',
    weight: 0.15,
    hours: [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22],
    emojis: ['🔥', '🤣', '😎', '🍕', '👏', '💀'],
    phrases: [
      'yo llevo el parlante y la buena vibra',
      'eso sí es plan de campeones 🔥',
      'jajaja xD te pasaste',
      '¿sale partido el domingo o puro bla bla?',
      'acabo de hacer el mejor descubrimiento gastronómico de la ciudad',
      'pongan fecha y hora, yo resuelvo',
      'qué temazo acabo de encontrar, se los dejo aquí',
      'ok pero no lleguen dos horas tarde como la vez pasada',
      'listo, reserva hecha 😎',
      'jajajajaja necesito ese sticker en mi vida ya',
    ],
    stickers: 0.05,
    audios: 0.03,
    images: 0.11,
    deleted: 0.006,
  },
  {
    name: 'Valeria Díaz',
    weight: 0.11,
    hours: [10, 11, 12, 14, 16, 19, 20, 22, 23],
    emojis: ['✨', '😂', '😭', '🙏', '👀', '💅'],
    phrases: [
      'jajaja estoy leyendo todo desde la sombra 👀',
      'no me hagan hablar que luego me emociono',
      'es que ese sticker resume mi año entero',
      'necesito vacaciones de mis vacaciones',
      'confirmo si hay comida rica',
      'jajajaja no puedo creer lo que acabo de leer',
      'perdón estaba en reunión pero ya volví al chisme',
      '¿alguien tiene el link de las fotos del viaje?',
      'bueno pero si vamos, vamos con calma ✨',
    ],
    stickers: 0.12,
    audios: 0.06,
    images: 0.05,
    deleted: 0.025,
  },
  {
    name: 'Lucas Navarro',
    weight: 0.05,
    hours: [18, 19, 20, 21, 22, 23, 13],
    emojis: ['👍', '😂', '🤣', '🙌'],
    phrases: [
      'recién leo los 340 mensajes, cuenten conmigo',
      'jajajaja buenísimo',
      'perdón se me fue el cel en modo avión tres días',
      '¿al final dónde nos vemos hoy?',
      'avisen si falta algo 👍',
      'jajaja clásicos ustedes',
      'sigo vivo amigos, saludos',
    ],
    stickers: 0.08,
    audios: 0.02,
    images: 0.03,
    deleted: 0.002,
  },
];

const EXTRA_URLS = [
  'https://www.instagram.com/reel/C8demo123/',
  'https://open.spotify.com/track/demo456',
  'https://maps.app.goo.gl/cafedemo',
  'https://www.youtube.com/watch?v=demo789',
];

export function generateDemoChat(): ParsedChat {
  const rng = createRng(20261228);
  const year = 2026;
  const messages: ParsedMessage[] = [];
  const start = new Date(year, 0, 2).getTime();
  const totalDays = 358;

  const pickProfile = () => {
    const r = rng();
    let acc = 0;
    for (const p of PROFILES) {
      acc += p.weight;
      if (r <= acc) return p;
    }
    return PROFILES[0];
  };

  let id = 0;
  for (let dayOffset = 0; dayOffset < totalDays; dayOffset++) {
    const baseDate = new Date(start + dayOffset * 86400000);
    const month = baseDate.getMonth();
    const dow = baseDate.getDay();

    // Picos en vacaciones (julio/agosto) y diciembre
    let dayActivity = 10 + Math.floor(rng() * 14);
    if (month === 6 || month === 7) dayActivity += 6;
    if (month === 11) dayActivity += 8;
    if (dow === 5 || dow === 6) dayActivity += 6;

    // Día legendario del grupo (ej. 16 de agosto — viaje/concierto)
    const isEpicDay = month === 7 && baseDate.getDate() === 16;
    if (isEpicDay) dayActivity = 148;

    // Algunos días tranquilos para que existan silencios +4h y rachas reales
    if (!isEpicDay && rng() < 0.09) continue;

    // Generar 1-3 ráfagas por día
    const bursts = isEpicDay ? 5 : 1 + Math.floor(rng() * 3);
    const msgsPerBurst = Math.max(2, Math.floor(dayActivity / bursts));

    for (let b = 0; b < bursts; b++) {
      // Elegir hora basada en el primer participante de la ráfaga
      let currentTs = baseDate.getTime();
      const opener = pickProfile();
      const h = opener.hours[Math.floor(rng() * opener.hours.length)];
      currentTs = new Date(
        baseDate.getFullYear(),
        baseDate.getMonth(),
        baseDate.getDate(),
        h,
        Math.floor(rng() * 55),
        Math.floor(rng() * 50)
      ).getTime();

      // Para dúo fuerte Sofi + Mateo
      const isDuoBurst = rng() < 0.34;
      let prevP = opener;

      for (let k = 0; k < msgsPerBurst; k++) {
        let p = prevP;
        if (k === 0) {
          p = opener;
        } else if (isDuoBurst && (prevP.name === 'Sofi Méndez' || prevP.name === 'Mateo Rojas')) {
          p = rng() < 0.3 ? prevP : prevP.name === 'Sofi Méndez' ? PROFILES[1] : PROFILES[0];
        } else {
          // Ocasional metralleta (mismo autor)
          p = rng() < 0.28 ? prevP : pickProfile();
        }

        // Lucas casi nunca aparece en semanas random
        if (p.name === 'Lucas Navarro' && dayOffset % 9 > 2 && rng() < 0.85) {
          p = PROFILES[0];
        }

        // Gap dentro de la ráfaga
        const gapSec = p.name === prevP.name ? 8 + Math.floor(rng() * 35) : 18 + Math.floor(rng() * 240);
        currentTs += gapSec * 1000;
        const dt = new Date(currentTs);

        // Determinar tipo
        const roll = rng();
        let mediaKind: ParsedMessage['mediaKind'] = 'none';
        let text = '';
        if (roll < p.stickers) {
          mediaKind = 'sticker';
        } else if (roll < p.stickers + p.audios) {
          mediaKind = 'audio';
        } else if (roll < p.stickers + p.audios + p.images) {
          mediaKind = 'image';
        } else if (roll < p.stickers + p.audios + p.images + p.deleted) {
          mediaKind = 'deleted';
        } else {
          text = p.phrases[Math.floor(rng() * p.phrases.length)];
          if (rng() < 0.42) {
            text += ' ' + p.emojis[Math.floor(rng() * p.emojis.length)];
          }
          if (rng() < 0.04) {
            text += ' ' + EXTRA_URLS[Math.floor(rng() * EXTRA_URLS.length)];
          }
        }

        const emojis = Array.from(text.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) ?? []);
        const laughterMatches = text.match(/jaja+|xd|😂|🤣|💀/giu);
        const urlCount = (text.match(/https?:\/\//g) ?? []).length;
        const textNoUrls = text.replace(/https?:\/\/\S+/g, ' ').trim();
        const words = textNoUrls ? textNoUrls.split(/\s+/).filter(Boolean) : [];

        messages.push({
          id: id++,
          timestamp: dt.getTime(),
          year: dt.getFullYear(),
          month: dt.getMonth(),
          day: dt.getDate(),
          dayOfWeek: dt.getDay(),
          hour: dt.getHours(),
          minute: dt.getMinutes(),
          dateKey: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`,
          sender: p.name,
          text,
          isSystem: false,
          mediaKind,
          isEdited: false,
          urlCount,
          wordCount: words.length,
          charCount: textNoUrls.length,
          laughterCount: laughterMatches ? laughterMatches.length : 0,
          emojis,
        });
        prevP = p;
      }
    }
  }

  messages.sort((a, b) => a.timestamp - b.timestamp || a.id - b.id);
  for (let i = 0; i < messages.length; i++) messages[i].id = i;

  return {
    groupName: 'Los de Siempre',
    fileName: 'demo.zip',
    dateFormat: 'DMY',
    messages,
    participants: PROFILES.map((p) => p.name),
    years: [{ year, count: messages.length }],
    totalLines: messages.length,
    systemMessages: 12,
    startDate: messages[0].timestamp,
    endDate: messages[messages.length - 1].timestamp,
    isDemo: true,
  };
}
