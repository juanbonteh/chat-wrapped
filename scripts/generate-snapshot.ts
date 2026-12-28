import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { parseWhatsAppText } from '../src/lib/parser.ts';
import { analyzeChat } from '../src/lib/analyzer.ts';

async function main() {
  const zipPath = process.argv[2];
  const outPath = process.argv[3] || 'public/data/snapshot.json';
  const yearArg = process.argv[4];

  if (!zipPath) {
    console.error('Uso: npx tsx scripts/generate-snapshot.ts <ruta-al-chat.zip> [salida.json] [año|all]');
    process.exit(1);
  }

  const buf = fs.readFileSync(zipPath);
  const zip = await JSZip.loadAsync(buf);
  const txtName =
    Object.keys(zip.files).find((f) => /_chat\.txt$/i.test(f)) ??
    Object.keys(zip.files).find((f) => f.toLowerCase().endsWith('.txt') && !f.includes('__MACOSX/'));

  if (!txtName || !zip.file(txtName)) {
    throw new Error('No se encontró ningún archivo .txt dentro del .zip');
  }

  const raw = await zip.file(txtName)!.async('string');
  const parsed = parseWhatsAppText(raw, path.basename(zipPath));
  const year: number | 'all' =
    yearArg === 'all' ? 'all' : yearArg ? parseInt(yearArg, 10) : parsed.years[0]?.year ?? 'all';

  const stats = analyzeChat(parsed, { year });

  // Sanitizar: eliminar textos literales de mensajes privados antes de publicar
  const sanitized = {
    ...stats,
    epicQuote: null,
    isDemo: false,
    members: stats.members.map((m) => ({
      ...m,
      longestMessage: null,
    })),
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(sanitized), 'utf8');
  console.log(
    `Snapshot generado: ${outPath} (${(Buffer.byteLength(JSON.stringify(sanitized)) / 1024).toFixed(1)} KB) — ${sanitized.members.length} miembros, ${sanitized.totalMessages} msgs, 0 mensajes literales incluidos.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
