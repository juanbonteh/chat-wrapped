import { toCanvas } from 'html-to-image';

export interface VideoExportOptions {
  secondsPerSlide: number; // ej. 2.2 o 3.0
  withMusic: boolean;
  onProgress: (phase: string, pct: number) => void;
  isCancelled: () => boolean;
}

export interface VideoExportResult {
  blob: Blob;
  url: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  durationSec: number;
}

function pickSupportedMimeType(): { mimeType: string; extension: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Tu navegador no soporta grabación de video (MediaRecorder). Prueba Chrome, Safari o Edge actualizado.');
  }
  const candidates: { mimeType: string; extension: 'mp4' | 'webm' }[] = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', extension: 'webm' };
}

export async function captureSlideElement(node: HTMLElement): Promise<HTMLCanvasElement> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  // Pequeña espera para asegurar que React pintó el contenido y emojis
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const rect = node.getBoundingClientRect();
  const targetWidth = 720;
  const pixelRatio = Math.max(1.5, Math.min(2.5, targetWidth / Math.max(1, rect.width)));

  return await toCanvas(node, {
    cacheBust: true,
    pixelRatio,
    backgroundColor: '#07060b',
    style: {
      borderRadius: '0px',
      boxShadow: 'none',
      border: 'none',
    },
  });
}

// Pequeña pista instrumental ambient/upbeat sintetizada localmente con Web Audio API
function startAmbientTrack(slideCount: number, secondsPerSlide: number): {
  stream: MediaStream;
  stop: () => void;
} {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const dest = ctx.createMediaStreamDestination();
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, ctx.currentTime);
  master.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.5);
  master.connect(dest);

  // Progresión alegre moderna (Am - F - C - G)
  const chords = [
    [220.0, 261.63, 329.63, 392.0],
    [174.61, 220.0, 261.63, 329.63],
    [130.81, 196.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 392.0],
  ];

  const totalSec = slideCount * secondsPerSlide;
  const now = ctx.currentTime;
  const oscs: OscillatorNode[] = [];

  // Acordes suaves por cada slide
  for (let i = 0; i < slideCount; i++) {
    const start = now + i * secondsPerSlide;
    const chord = chords[i % chords.length];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.14 : 0.065, start + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + secondsPerSlide);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + secondsPerSlide + 0.05);
      oscs.push(osc);
    });

    // Pulso rítmico sutil cada 0.5s dentro de la slide
    const beats = Math.max(1, Math.floor(secondsPerSlide * 2));
    for (let b = 0; b < beats; b++) {
      const bt = start + b * 0.5;
      const kick = ctx.createOscillator();
      const kg = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(b % 2 === 0 ? 115 : 88, bt);
      kick.frequency.exponentialRampToValueAtTime(42, bt + 0.11);
      kg.gain.setValueAtTime(b % 2 === 0 ? 0.22 : 0.08, bt);
      kg.gain.exponentialRampToValueAtTime(0.0001, bt + 0.12);
      kick.connect(kg);
      kg.connect(master);
      kick.start(bt);
      kick.stop(bt + 0.14);
      oscs.push(kick);
    }
  }

  // Fade out final
  const fadeStart = Math.max(now + 0.5, now + totalSec - 0.8);
  master.gain.setValueAtTime(0.16, fadeStart);
  master.gain.exponentialRampToValueAtTime(0.0001, now + totalSec);

  return {
    stream: dest.stream,
    stop: () => {
      try {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            // already stopped
          }
        });
        ctx.close().catch(() => {});
      } catch {
        // ignore
      }
    },
  };
}

function drawCoverWithZoom(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  width: number,
  height: number,
  zoom: number,
  alpha: number,
  offsetY = 0
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const dw = width * zoom;
  const dh = height * zoom;
  const dx = (width - dw) / 2;
  const dy = (height - dh) / 2 + offsetY;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

export async function recordSlidesToVideo(
  slideCanvases: HTMLCanvasElement[],
  options: VideoExportOptions
): Promise<VideoExportResult> {
  if (slideCanvases.length === 0) {
    throw new Error('No hay slides para exportar.');
  }
  const { mimeType, extension } = pickSupportedMimeType();
  const width = 720;
  const height = 1280;
  const fps = 30;
  const transitionMs = 380;
  const slideMs = Math.round(options.secondsPerSlide * 1000);
  const totalMs = slideCanvases.length * slideMs;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo inicializar el canvas de video.');

  const videoStream = canvas.captureStream(fps);
  let audioTrackInfo: { stream: MediaStream; stop: () => void } | null = null;
  const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  if (options.withMusic) {
    try {
      audioTrackInfo = startAmbientTrack(slideCanvases.length, options.secondsPerSlide);
      tracks.push(...audioTrackInfo.stream.getAudioTracks());
    } catch {
      audioTrackInfo = null;
    }
  }

  const combinedStream = new MediaStream(tracks);
  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 4_500_000,
    ...(mimeType ? { mimeType } : {}),
  };

  const recorder = new MediaRecorder(combinedStream, recorderOptions);
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const type = recorder.mimeType || mimeType || (extension === 'mp4' ? 'video/mp4' : 'video/webm');
      resolve(new Blob(chunks, { type }));
    };
    recorder.onerror = () => reject(new Error('Error durante la grabación del video.'));
  });

  // Pintar frame inicial antes de arrancar grabación
  ctx.fillStyle = '#07060b';
  ctx.fillRect(0, 0, width, height);
  drawCoverWithZoom(ctx, slideCanvases[0], width, height, 1.0, 1);

  recorder.start(200);
  const startWall = performance.now();

  await new Promise<void>((resolve, reject) => {
    const tick = () => {
      if (options.isCancelled()) {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
        audioTrackInfo?.stop();
        reject(new Error('CANCELLED'));
        return;
      }

      const elapsed = performance.now() - startWall;
      const clamped = Math.min(elapsed, totalMs);
      const slideIdx = Math.min(slideCanvases.length - 1, Math.floor(clamped / slideMs));
      const inSlideMs = clamped - slideIdx * slideMs;
      const slideProgress = Math.min(1, inSlideMs / slideMs);

      ctx.fillStyle = '#07060b';
      ctx.fillRect(0, 0, width, height);

      // Ken Burns suave 1.00 -> 1.045
      const zoom = 1 + slideProgress * 0.042;
      const currentImg = slideCanvases[slideIdx];

      if (slideIdx > 0 && inSlideMs < transitionMs) {
        const t = inSlideMs / transitionMs;
        // easeOutCubic
        const eased = 1 - Math.pow(1 - t, 3);
        const prevImg = slideCanvases[slideIdx - 1];
        drawCoverWithZoom(ctx, prevImg, width, height, 1.042, 1 - eased, -16 * eased);
        drawCoverWithZoom(ctx, currentImg, width, height, zoom, eased, 26 * (1 - eased));
      } else {
        drawCoverWithZoom(ctx, currentImg, width, height, zoom, 1);
      }

      // Barra de progreso superior estilo Stories
      const padX = 28;
      const topY = 26;
      const barGap = 6;
      const totalGap = barGap * (slideCanvases.length - 1);
      const segW = (width - padX * 2 - totalGap) / slideCanvases.length;
      for (let i = 0; i < slideCanvases.length; i++) {
        const x = padX + i * (segW + barGap);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(x, topY, segW, 5);
        const fill = i < slideIdx ? 1 : i === slideIdx ? slideProgress : 0;
        if (fill > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.95)';
          ctx.fillRect(x, topY, segW * fill, 5);
        }
      }

      const pct = Math.round((clamped / totalMs) * 100);
      options.onProgress(`Grabando video (${slideIdx + 1}/${slideCanvases.length})…`, pct);

      if (elapsed >= totalMs) {
        resolve();
        return;
      }
      setTimeout(tick, Math.round(1000 / fps));
    };
    tick();
  });

  // Asegurar último frame y cerrar
  await new Promise((r) => setTimeout(r, 120));
  recorder.stop();
  audioTrackInfo?.stop();
  const blob = await donePromise;
  const finalMime = blob.type || mimeType;
  const finalExt: 'mp4' | 'webm' = finalMime.includes('mp4') ? 'mp4' : extension;
  const url = URL.createObjectURL(blob);

  return {
    blob,
    url,
    mimeType: finalMime,
    extension: finalExt,
    durationSec: Math.round(totalMs / 1000),
  };
}

export function triggerVideoDownload(result: VideoExportResult, groupName: string, periodLabel: string) {
  const safe =
    `${groupName}-${periodLabel}-wrapped`
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 48) || 'chat-wrapped';
  const a = document.createElement('a');
  a.href = result.url;
  a.download = `${safe}.${result.extension}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
