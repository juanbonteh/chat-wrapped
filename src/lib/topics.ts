export interface TopicCluster {
  id: string;
  emoji: string;
  label: string;
  color: string;
  words: string[];
}

// Clústeres temáticos amplios para chats grupales en español (Latinoamérica / España)
export const TOPIC_CLUSTERS: TopicCluster[] = [
  {
    id: 'money',
    emoji: '💸',
    label: 'Plata y Pagos',
    color: '#1ed760',
    words: [
      'plata', 'dinero', 'pago', 'pagar', 'pagos', 'pague', 'pagué', 'cobrar', 'cuenta',
      'banco', 'bdv', 'banesco', 'mercantil', 'zelle', 'binance', 'usdt', 'dolar', 'dólar',
      'dolares', 'dólares', 'bolivar', 'bolívares', 'bs', 'tasa', 'bcv', 'precio', 'caro',
      'barato', 'comprar', 'compre', 'compré', 'transferencia', 'efectivo', 'deuda', 'debo',
      'presta', 'prestamo', 'sueldo', 'cobro', 'factura', 'cambio', 'euros', 'euro', 'pesos',
      'lucas', 'churupos', 'billete', 'tarjeta', 'saldo', 'gasto', 'gastar', 'negocio', 'vender',
      'venta', 'inversion', 'inversión', 'crypto', 'cripto', 'wallet', 'pago móvil', 'pagomovil',
    ],
  },
  {
    id: 'food',
    emoji: '🍔',
    label: 'Comida y Rumba',
    color: '#ff8c00',
    words: [
      'comer', 'comida', 'pizza', 'hamburguesa', 'burger', 'pollo', 'carne', 'parrilla',
      'asado', 'tacos', 'sushi', 'pasta', 'arepa', 'arepas', 'empanada', 'empanadas',
      'perro', 'perros', 'cafe', 'café', 'desayuno', 'almuerzo', 'cena', 'hambre',
      'cerveza', 'birra', 'birras', 'curda', 'trago', 'ron', 'whisky', 'vino', 'rumba',
      'fiesta', 'farra', 'salir', 'plan', 'bar', 'restaurante', 'helado', 'torta', 'dulce',
      'pan', 'queso', 'bebida', 'agua', 'refresco', 'cocinar', 'delivery', 'pedir',
    ],
  },
  {
    id: 'work',
    emoji: '💼',
    label: 'Chamba y Estudio',
    color: '#22d3ee',
    words: [
      'trabajo', 'trabajar', 'chamba', 'chambear', 'oficina', 'jefe', 'cliente', 'clientes',
      'reunion', 'reunión', 'proyecto', 'empresa', 'sueldo', 'horario', 'turno', 'contrato',
      'entrevista', 'universidad', 'uni', 'clases', 'clase', 'parcial', 'examen', 'tarea',
      'tesis', 'profe', 'profesor', 'nota', 'notas', 'estudiar', 'materia', 'semestre',
      'carrera', 'correo', 'mail', 'excel', 'pdf', 'deadline', 'junta', 'cv', 'puesto',
    ],
  },
  {
    id: 'games',
    emoji: '🎮',
    label: 'Juegos y Deporte',
    color: '#a855f7',
    words: [
      'jugar', 'juego', 'juegos', 'partida', 'partido', 'futbol', 'fútbol', 'gol', 'equipo',
      'cancha', 'béisbol', 'beisbol', 'basket', 'tenis', 'padel', 'pádel', 'gym', 'gimnasio',
      'entrenar', 'correr', 'fifa', 'fc', 'valorant', 'cod', 'fortnite', 'minecraft', 'gta',
      'steam', 'play', 'ps5', 'ps4', 'xbox', 'nintendo', 'switch', 'clash', 'rank', 'ranked',
      'torneo', 'apuesta', 'apuestas', 'parley', 'nba', 'champions', 'madrid', 'barca', 'barça',
    ],
  },
  {
    id: 'travel',
    emoji: '🚗',
    label: 'Calle y Viajes',
    color: '#facc15',
    words: [
      'viaje', 'viajar', 'playa', 'piscina', 'avion', 'avión', 'vuelo', 'aeropuerto',
      'hotel', 'pasaporte', 'maleta', 'carro', 'auto', 'coche', 'moto', 'camioneta',
      'gasolina', 'uber', 'ridery', 'yummy', 'taxi', 'metro', 'bus', 'cola', 'trafico',
      'tráfico', 'calle', 'centro', 'plaza', 'parque', 'llegando', 'llegue', 'llegué',
      'saliendo', 'salida', 'carretera', 'vacaciones', 'pueblo', 'ciudad', 'caracas',
    ],
  },
  {
    id: 'drama',
    emoji: '👀',
    label: 'Chisme y Romance',
    color: '#ff2d75',
    words: [
      'chisme', 'cuento', 'novia', 'novio', 'pareja', 'jevo', 'jeva', 'cita', 'citas',
      'amor', 'quiero', 'extraño', 'pelea', 'peleamos', 'drama', 'locura', 'brollo',
      'cuerno', 'cacho', 'celos', 'tinder', 'bumble', 'match', 'ghosting', 'visto',
      'beso', 'boda', 'casar', 'historia', 'verdad', 'secreto', 'mentira', 'increible',
      'increíble', 'fuerte', 'grave', 'salseo', 'toxico', 'tóxico', 'toxica', 'tóxica',
    ],
  },
  {
    id: 'tech',
    emoji: '📱',
    label: 'Tech y Redes',
    color: '#38bdf8',
    words: [
      'iphone', 'android', 'celular', 'telefono', 'teléfono', 'pc', 'laptop', 'mac',
      'compu', 'computadora', 'wifi', 'internet', 'luz', 'señal', 'app', 'codigo',
      'código', 'programar', 'bot', 'chatgpt', 'claude', 'gemini', 'ia', 'instagram',
      'insta', 'tiktok', 'youtube', 'reel', 'reels', 'twitter', 'x', 'whatsapp',
      'telegram', 'discord', 'spotify', 'netflix', 'serie', 'series', 'peli', 'pelicula',
      'película', 'cine', 'musica', 'música', 'cancion', 'canción', 'album', 'álbum',
    ],
  },
];

// Mapa rápido palabra -> clusterId (normalizado sin tildes)
export const WORD_TO_TOPIC = new Map<string, TopicCluster>();
for (const cluster of TOPIC_CLUSTERS) {
  for (const w of cluster.words) {
    const norm = w
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    if (!WORD_TO_TOPIC.has(norm)) {
      WORD_TO_TOPIC.set(norm, cluster);
    }
  }
}
