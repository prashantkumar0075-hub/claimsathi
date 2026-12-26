/** Turns a file into text on this device. PDFs keep their columns; photos go through text recognition. */
export async function fileText(file: File, base: string): Promise<string> {
  const name = file.name.toLowerCase();
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return pdfText(await file.arrayBuffer(), base);
  if (file.type.startsWith('image/')) return photoText(file, base);
  return file.text();
}

interface Piece { x: number; end: number; y: number; s: string }

/** Rebuilds printed lines: pieces on one height form a line, and a wide gap becomes a column break. */
export function layLines(pieces: Piece[], tolerance = 3): string {
  const rows: Piece[][] = [];
  for (const p of [...pieces].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const r = rows.find((x) => Math.abs(x[0].y - p.y) <= tolerance);
    if (r) r.push(p); else rows.push([p]);
  }
  return rows.map((r) => {
    r.sort((a, b) => a.x - b.x);
    let out = '', end = 0;
    for (const p of r) { const gap = p.x - end; out += (out ? (gap > 7 ? '   ' : gap > 0.8 ? ' ' : '') : '') + p.s; end = p.end; }
    return out;
  }).join('\n');
}

async function pdfText(data: ArrayBuffer, base: string): Promise<string> {
  const pdf = await import('pdfjs-dist');
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdf.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdf.getDocument({ data }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= Math.min(doc.numPages, 20); i++) {
    const page = await doc.getPage(i);
    const { items } = await page.getTextContent();
    const pieces = items.flatMap((it) => ('str' in it && it.str.trim() ? [{ x: it.transform[4] as number, end: (it.transform[4] as number) + it.width, y: it.transform[5] as number, s: it.str }] : []));
    if (pieces.length) { pages.push(layLines(pieces)); continue; }
    // A scanned page has no text, so it is drawn and read like a photo.
    const view = page.getViewport({ scale: 2.2 });
    const canvas = document.createElement('canvas'); canvas.width = view.width; canvas.height = view.height;
    await page.render({ canvas, viewport: view }).promise;
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (blob) pages.push(await photoText(blob, base));
  }
  return pages.join('\n');
}

async function photoText(img: Blob, base: string): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const root = new URL(`${base}ocr/`, location.href).href;
  const w = await createWorker('eng', 1, { workerPath: `${root}worker.min.js`, corePath: root.replace(/\/$/, ''), langPath: root.replace(/\/$/, ''), gzip: true });
  try {
    const { data } = await w.recognize(img, {}, { blocks: true, text: true });
    const lines = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
    if (!lines.length) return data.text;
    return lines.map((l) => {
      const h = l.bbox.y1 - l.bbox.y0; let out = '', end = 0;
      for (const x of l.words) { const gap = x.bbox.x0 - end; out += (out ? (gap > h * 0.9 ? '   ' : ' ') : '') + x.text; end = x.bbox.x1; }
      return out;
    }).join('\n');
  } finally { await w.terminate(); }
}
