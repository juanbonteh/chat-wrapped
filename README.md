# Chat Wrapped (Español)

Convierte el `.zip` o `.txt` exportado de un grupo de WhatsApp en **14 stories interactivas** estilo Spotify Wrapped en español, con premios roast, rankings, dúo inseparable, tiempos de respuesta, mapa de calor, palabras/emojis y **tarjetas PNG 9:16 descargables** (incluyendo tarjetas individuales por integrante).

- **100% privado:** todo se procesa en memoria dentro del navegador (`jszip`). Ningún mensaje se sube a ningún servidor.
- **Reutilizable y listo para publicar:** incluye configuración para desplegar en **Cloudflare Pages**, **Vercel** o **Netlify** gratis.
- **Modo demo incluido:** prueba toda la experiencia sin subir ningún archivo.

## Desarrollo local

```bash
npm install
npm run dev
```

## Compilar para producción

```bash
npm run build
```

Genera los archivos estáticos en `dist/`.

## Desplegar en internet (gratis)

### Cloudflare Pages
```bash
npx wrangler pages deploy dist --project-name=chat-wrapped
```
(O conecta el repo en Cloudflare Pages con build command `npm run build` y output directory `dist`.)

### Vercel
```bash
npx vercel --prod
```
(Ya incluye `vercel.json`.)

### Netlify
```bash
npx netlify deploy --prod --dir=dist
```
(Ya incluye `netlify.toml`.)
