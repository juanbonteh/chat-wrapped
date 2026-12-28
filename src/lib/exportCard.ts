import { toBlob } from 'html-to-image';

function sanitizeFileName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 48) || 'chat-wrapped';
}

export async function renderNodeToBlob(node: HTMLElement): Promise<Blob> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const rect = node.getBoundingClientRect();
  const targetWidth = 1080;
  const pixelRatio = Math.max(2, Math.min(3.5, targetWidth / Math.max(1, rect.width)));

  const blob = await toBlob(node, {
    cacheBust: true,
    pixelRatio,
    backgroundColor: '#08070d',
    filter: (el) => {
      if (el instanceof HTMLElement && el.dataset.exportIgnore === 'true') {
        return false;
      }
      return true;
    },
    style: {
      borderRadius: '0px',
      boxShadow: 'none',
      border: 'none',
    },
  });

  if (!blob) throw new Error('No se pudo generar la imagen.');
  return blob;
}

export async function downloadNodeAsPng(node: HTMLElement, fileNameBase: string): Promise<void> {
  const blob = await renderNodeToBlob(node);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sanitizeFileName(fileNameBase)}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function shareNodeAsPng(
  node: HTMLElement,
  fileNameBase: string,
  title: string
): Promise<'shared' | 'downloaded'> {
  const blob = await renderNodeToBlob(node);
  const file = new File([blob], `${sanitizeFileName(fileNameBase)}.png`, { type: 'image/png' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({
      files: [file],
      title,
      text: `${title} — Hecho con Chat Wrapped`,
    });
    return 'shared';
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}
