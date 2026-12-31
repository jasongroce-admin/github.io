import { mountPhotoEditor } from './photo-editor-pro.js?v=20261231-finish';

const images = '.png,.jpg,.jpeg,.webp,.gif,.bmp,.avif,.heic,.heif,.tif,.tiff,image/*';

function el(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text) item.textContent = text;
  return item;
}

function download(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

async function bitmapFrom(file) {
  return createImageBitmap(file);
}

function squareIcon(source, size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const scale = Math.min(size / source.width, size / source.height);
  const width = source.width * scale;
  const height = source.height * scale;
  ctx.drawImage(source, (size - width) / 2, (size - height) / 2, width, height);
  return canvas;
}

function mountIconMaker(root) {
  root.classList.add('studio');
  const file = el('input');
  file.type = 'file';
  file.accept = images;
  file.hidden = true;
  const preview = el('canvas');
  preview.width = 512;
  preview.height = 512;
  const status = el('p', 'status', 'Drop an image here or click Open.');
  const drop = el('label', 'drop-open', 'Drop an image here or click Open');
  drop.title = 'Open an image (Ctrl+O)';
  drop.append(file);
  const bar = el('div', 'studio-bar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Icon Maker commands');
  const open = el('button', 'button secondary', 'Open');
  open.type = 'button';
  open.title = 'Open an image (Ctrl+O)';
  open.addEventListener('click', () => file.click());
  const exportTop = el('button', 'button primary', 'Export');
  exportTop.type = 'button';
  exportTop.title = 'Download favicon.ico (Ctrl+S)';
  bar.append(open, exportTop);
  const layout = el('div', 'icon-layout');
  const downloads = el('div', 'studio-bar');
  layout.append(preview, downloads);
  root.append(bar, drop, status, layout);
  let source = null;
  async function openIcon(picked) {
    if (!picked) return;
    source = await bitmapFrom(picked);
    const ctx = preview.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);
    ctx.drawImage(squareIcon(source, 512), 0, 0);
    drop.hidden = true;
    status.textContent = picked.name + ' · padded to a square.';
  }
  file.addEventListener('change', () => openIcon(file.files[0]));
  root.addEventListener('dragover', event => event.preventDefault());
  root.addEventListener('drop', event => { event.preventDefault(); openIcon(event.dataTransfer.files[0]); });
  const sizes = [['favicon', 32], ['apple', 180], ['icon', 512]];
  for (const [label, size] of sizes) {
    const button = el('button', 'button secondary', 'Download ' + size + ' px PNG');
    button.type = 'button';
    button.title = 'Download ' + size + ' px PNG';
    button.addEventListener('click', () => {
      if (!source) return;
      squareIcon(source, size).toBlob(blob => download(blob, label + '-' + size + '.png'));
    });
    downloads.append(button);
  }
  async function exportIco() {
    if (!source) return;
    const png = await new Promise(resolve => squareIcon(source, 32).toBlob(resolve, 'image/png'));
    const bytes = new Uint8Array(await png.arrayBuffer());
    const header = new Uint8Array(22 + bytes.length);
    const view = new DataView(header.buffer);
    view.setUint16(2, 1, true);
    view.setUint16(4, 1, true);
    header[6] = 32;
    header[7] = 32;
    view.setUint16(10, 1, true);
    view.setUint16(12, 32, true);
    view.setUint32(14, bytes.length, true);
    view.setUint32(18, 22, true);
    header.set(bytes, 22);
    download(new Blob([header], { type: 'image/x-icon' }), 'favicon.ico');
  }
  exportTop.addEventListener('click', exportIco);
  const ico = el('button', 'button secondary', 'Download favicon.ico');
  ico.type = 'button';
  ico.title = 'Download favicon.ico (Ctrl+S)';
  ico.addEventListener('click', exportIco);
  downloads.append(ico);
  const onKey = event => {
    if (!(event.ctrlKey || event.metaKey)) return;
    if (event.key.toLowerCase() === 'o') { event.preventDefault(); file.click(); }
    if (event.key.toLowerCase() === 's') { event.preventDefault(); exportIco(); }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}

function mountPdfSign(root) {
  root.classList.add('studio');
  const file = el('input');
  file.type = 'file';
  file.accept = 'application/pdf,.pdf';
  file.hidden = true;
  const pageCanvas = el('canvas');
  const pad = el('canvas');
  pad.width = 420;
  pad.height = 140;
  pad.style.background = '#fff';
  pad.style.touchAction = 'none';
  const drop = el('label', 'drop-open', 'Drop a PDF here or click Open');
  drop.title = 'Open a PDF (Ctrl+O)';
  drop.append(file);
  const padLabel = el('label', 'field', 'Signature pad');
  padLabel.append(pad);
  const typed = el('input');
  typed.placeholder = 'Type a signature';
  typed.title = 'Typed signature';
  const initials = el('input');
  initials.placeholder = 'Initials';
  initials.title = 'Initials';
  const note = el('input');
  note.placeholder = 'Text or date';
  note.title = 'Text or date';
  const status = el('p', 'status', 'Drop a PDF here or click Open. Then click the page to place the mark.');
  const bar = el('div', 'studio-bar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'PDF Sign commands');
  const open = el('button', 'button secondary', 'Open');
  open.type = 'button';
  open.title = 'Open a PDF (Ctrl+O)';
  open.addEventListener('click', () => file.click());
  const prev = el('button', 'button secondary', 'Previous page');
  prev.type = 'button';
  prev.title = 'Previous page';
  const next = el('button', 'button secondary', 'Next page');
  next.type = 'button';
  next.title = 'Next page';
  const save = el('button', 'button primary', 'Export');
  save.type = 'button';
  save.title = 'Download signed PDF (Ctrl+S)';
  bar.append(open, prev, next, save);
  const side = el('div', 'studio-side');
  side.append(padLabel, typed, initials, note);
  const layout = el('div', 'sign-layout');
  layout.append(pageCanvas, side);
  root.append(bar, drop, status, layout);
  let pdfBytes = null;
  let pageIndex = 0;
  let drawing = false;
  const ink = pad.getContext('2d');
  ink.strokeStyle = '#0b1220';
  ink.lineWidth = 2;
  pad.addEventListener('pointerdown', event => { drawing = true; ink.beginPath(); ink.moveTo(event.offsetX, event.offsetY); });
  pad.addEventListener('pointermove', event => { if (!drawing) return; ink.lineTo(event.offsetX, event.offsetY); ink.stroke(); });
  pad.addEventListener('pointerup', () => { drawing = false; });

  async function render() {
    const pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
    const doc = await pdfjs.getDocument({ data: pdfBytes.slice(0) }).promise;
    const page = await doc.getPage(pageIndex + 1);
    const viewport = page.getViewport({ scale: 1.1 });
    pageCanvas.width = viewport.width;
    pageCanvas.height = viewport.height;
    await page.render({ canvasContext: pageCanvas.getContext('2d'), viewport }).promise;
    status.textContent = 'Page ' + (pageIndex + 1) + ' of ' + doc.numPages + '. Click the page to stamp the signature.';
  }

  async function openPdf(picked) {
    if (!picked) return;
    pdfBytes = new Uint8Array(await picked.arrayBuffer());
    pageIndex = 0;
    drop.hidden = true;
    await render();
  }
  file.addEventListener('change', () => openPdf(file.files[0]));
  root.addEventListener('dragover', event => event.preventDefault());
  root.addEventListener('drop', event => { event.preventDefault(); openPdf(event.dataTransfer.files[0]); });
  pageCanvas.addEventListener('click', async event => {
    if (!pdfBytes) return;
    const { PDFDocument, StandardFonts, rgb } = await import('./vendor/pdf.js?v=20261202.3');
    const doc = await PDFDocument.load(pdfBytes);
    const page = doc.getPage(pageIndex);
    const box = pageCanvas.getBoundingClientRect();
    const x = (event.clientX - box.left) * (page.getWidth() / box.width);
    const y = page.getHeight() - (event.clientY - box.top) * (page.getHeight() / box.height);
    const mark = typed.value.trim() || initials.value.trim() || note.value.trim();
    if (mark) {
      const font = await doc.embedFont(StandardFonts.TimesRomanItalic);
      page.drawText(mark, { x, y, size: 22, font, color: rgb(0.05, 0.1, 0.25) });
    } else {
      const png = await new Promise(resolve => pad.toBlob(resolve, 'image/png'));
      const image = await doc.embedPng(await png.arrayBuffer());
      page.drawImage(image, { x, y: y - 36, width: 160, height: 48 });
    }
    pdfBytes = await doc.save();
    await render();
  });
  save.addEventListener('click', () => pdfBytes && download(new Blob([pdfBytes], { type: 'application/pdf' }), 'signed.pdf'));
  next.addEventListener('click', async () => {
    if (!pdfBytes) return;
    const pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
    const doc = await pdfjs.getDocument({ data: pdfBytes.slice(0) }).promise;
    if (pageIndex + 1 >= doc.numPages) {
      status.textContent = 'This is the last page.';
      return;
    }
    pageIndex += 1;
    await render();
  });
  prev.addEventListener('click', async () => {
    if (!pdfBytes) return;
    if (pageIndex <= 0) {
      status.textContent = 'This is the first page.';
      return;
    }
    pageIndex -= 1;
    await render();
  });
  const onKey = event => {
    if (!(event.ctrlKey || event.metaKey)) return;
    if (event.key.toLowerCase() === 'o') { event.preventDefault(); file.click(); }
    if (event.key.toLowerCase() === 's') { event.preventDefault(); save.click(); }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}

function mountDrawing(root) {
  root.classList.add('studio');
  root.append(el('p', 'tool-desc', 'Drawing Studio opens Magic Screen 2, with its brushes, layers, symmetry, and export.'));
  const frame = el('iframe', 'embed-frame');
  frame.title = 'Drawing Studio';
  frame.src = '../archive/magic-screen-2/';
  root.append(frame);
}

export function mountVector(root) {
  root.classList.add('studio');
  const canvas = el('canvas');
  canvas.width = 900;
  canvas.height = 560;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let mode = 'rect';
  let start = null;
  const shapes = [];
  const bar = el('div', 'studio-bar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Vector tools');
  for (const name of ['rect', 'ellipse', 'line', 'path', 'text']) {
    const button = el('button', 'button secondary', name);
    button.type = 'button';
    button.title = name[0].toUpperCase() + name.slice(1);
    button.addEventListener('click', () => { mode = name; });
    bar.append(button);
  }
  const color = el('input');
  color.type = 'color';
  color.value = '#2f7cf6';
  color.title = 'Stroke color';
  bar.append(color);
  canvas.addEventListener('pointerdown', event => {
    start = { x: event.offsetX, y: event.offsetY };
    if (mode === 'path') shapes.push({ type: 'path', color: color.value, points: [start] });
    if (mode === 'text') {
      const text = prompt('Logo text', 'LOGO');
      if (text) shapes.push({ type: 'text', color: color.value, x: start.x, y: start.y, text });
      redraw();
    }
  });
  canvas.addEventListener('pointermove', event => {
    if (!start || mode !== 'path') return;
    shapes.at(-1).points.push({ x: event.offsetX, y: event.offsetY });
    redraw();
  });
  canvas.addEventListener('pointerup', event => {
    if (!start || mode === 'path' || mode === 'text') { start = null; return; }
    shapes.push({ type: mode, color: color.value, x: start.x, y: start.y, w: event.offsetX - start.x, h: event.offsetY - start.y });
    start = null;
    redraw();
  });
  function redraw() {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const shape of shapes) {
      ctx.strokeStyle = ctx.fillStyle = shape.color;
      ctx.lineWidth = 3;
      if (shape.type === 'rect') ctx.strokeRect(shape.x, shape.y, shape.w, shape.h);
      if (shape.type === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse(shape.x + shape.w / 2, shape.y + shape.h / 2, Math.abs(shape.w / 2), Math.abs(shape.h / 2), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (shape.type === 'line') {
        ctx.beginPath();
        ctx.moveTo(shape.x, shape.y);
        ctx.lineTo(shape.x + shape.w, shape.y + shape.h);
        ctx.stroke();
      }
      if (shape.type === 'path') {
        ctx.beginPath();
        shape.points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
        ctx.stroke();
      }
      if (shape.type === 'text') {
        ctx.font = '700 42px Georgia, serif';
        ctx.fillText(shape.text, shape.x, shape.y);
      }
    }
  }
  const save = el('button', 'button primary', 'Export');
  save.type = 'button';
  save.title = 'Export SVG (Ctrl+S)';
  save.addEventListener('click', () => {
    const parts = shapes.map(shape => {
      if (shape.type === 'rect') return `<rect x="${shape.x}" y="${shape.y}" width="${shape.w}" height="${shape.h}" fill="none" stroke="${shape.color}" stroke-width="3"/>`;
      if (shape.type === 'ellipse') return `<ellipse cx="${shape.x + shape.w / 2}" cy="${shape.y + shape.h / 2}" rx="${Math.abs(shape.w / 2)}" ry="${Math.abs(shape.h / 2)}" fill="none" stroke="${shape.color}" stroke-width="3"/>`;
      if (shape.type === 'line') return `<line x1="${shape.x}" y1="${shape.y}" x2="${shape.x + shape.w}" y2="${shape.y + shape.h}" stroke="${shape.color}" stroke-width="3"/>`;
      if (shape.type === 'text') return `<text x="${shape.x}" y="${shape.y}" fill="${shape.color}" font-size="42" font-family="Georgia">${shape.text.replace(/[<>&]/g, '')}</text>`;
      return `<polyline fill="none" stroke="${shape.color}" stroke-width="3" points="${shape.points.map(point => point.x + ',' + point.y).join(' ')}"/>`;
    });
    download(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560">${parts.join('')}</svg>`], { type: 'image/svg+xml' }), 'logo.svg');
  });
  bar.append(save);
  root.append(bar, canvas);
  const onKey = event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      save.click();
    }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}

function mountEmbed(root, src, note) {
  root.classList.add('studio');
  root.append(el('p', 'alpha-note', note));
  const frame = el('iframe', 'embed-frame embed-full');
  frame.title = note;
  frame.src = src;
  frame.allow = 'fullscreen';
  root.append(frame);
}

function mountBackground(root) {
  root.classList.add('studio');
  const file = el('input');
  file.type = 'file';
  file.accept = images;
  const canvas = el('canvas');
  const status = el('p', 'status', 'The background model downloads once, about 10 MB, the first time you use this tool. Files stay on your device.');
  root.append(file, canvas, status);
  file.addEventListener('change', async () => {
    status.textContent = 'Loading the background model…';
    const vision = await import('./vendor/mediapipe/vision_bundle.mjs');
    const files = await vision.FilesetResolver.forVisionTasks('./vendor/mediapipe/wasm');
    const segmenter = await vision.ImageSegmenter.createFromOptions(files, {
      baseOptions: { modelAssetPath: './models/selfie_segmenter.tflite' },
      outputCategoryMask: true,
      runningMode: 'IMAGE'
    });
    const bitmap = await createImageBitmap(file.files[0]);
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const result = segmenter.segment(canvas);
    const mask = result.categoryMask.getAsUint8Array();
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let zero = 0;
    for (let i = 0; i < mask.length; i++) if (mask[i] === 0) zero++;
    const zeroIsBackground = zero >= mask.length / 2;
    for (let i = 0; i < mask.length; i++) {
      const background = zeroIsBackground ? mask[i] === 0 : mask[i] !== 0;
      if (background) pixels.data[i * 4 + 3] = 0;
    }
    canvas.style.background = 'repeating-conic-gradient(#d9d9d9 0 25%, #ffffff 0 50%) 0 0 / 16px 16px';
    ctx.putImageData(pixels, 0, 0);
    status.textContent = 'Background removed. Download the PNG.';
    const save = el('button', 'button primary', 'Download PNG');
    save.type = 'button';
    save.addEventListener('click', () => canvas.toBlob(blob => download(blob, 'cutout.png')));
    root.append(save);
  });
}

function mountPalette(root) {
  root.classList.add('studio');
  const stops = ['#2f7cf6', '#4fc3f7', '#0b1220'];
  const preview = el('div');
  preview.style.height = '120px';
  preview.style.borderRadius = '12px';
  const list = el('div', 'studio-bar');
  const css = el('textarea', 'output-text');
  function render() {
    preview.style.background = `linear-gradient(90deg, ${stops.join(', ')})`;
    css.value = `background: linear-gradient(90deg, ${stops.join(', ')});`;
    list.replaceChildren(...stops.map((color, index) => {
      const input = el('input');
      input.type = 'color';
      input.value = color;
      input.addEventListener('input', () => { stops[index] = input.value; render(); });
      return input;
    }));
  }
  const add = el('button', 'button secondary', 'Add stop');
  add.type = 'button';
  add.addEventListener('click', () => { stops.push('#ffffff'); render(); });
  const save = el('button', 'button secondary', 'Save palette');
  save.type = 'button';
  save.addEventListener('click', () => localStorage.setItem('jg.browser-toolbox.palette', JSON.stringify(stops)));
  const png = el('button', 'button primary', 'Export PNG');
  png.type = 'button';
  png.addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 900, 0);
    stops.forEach((color, index) => gradient.addColorStop(index / (stops.length - 1), color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 900, 180);
    canvas.toBlob(blob => download(blob, 'gradient.png'));
  });
  root.append(preview, list, add, save, png, css);
  render();
}

export const studioTools = [
  { group: 'images', id: 'photo-editor-pro', title: 'Photo Editor Pro', desc: 'Layers, crop, brushes, adjustments, text, and export.', glyph: 'PX', isNew: true, mount: (root, files) => mountPhotoEditor(root, files), accept: images },
  { group: 'images', id: 'icon-maker', title: 'Icon Maker', desc: 'Make favicon.ico and 32, 180, and 512 px icons.', glyph: 'IM', isNew: true, mount: mountIconMaker, accept: images },
  { group: 'images', id: 'background-remover', title: 'Background Remover', desc: 'Cut out a subject with an in-browser model and save a PNG.', glyph: 'BG', isNew: true, mount: mountBackground, accept: images },
  { group: 'pdf', id: 'pdf-sign', title: 'PDF Sign and Fill', desc: 'Draw or type a signature, initials, dates, and text on a PDF.', glyph: 'SG', isNew: true, mount: mountPdfSign, accept: '.pdf,application/pdf' },
  { group: 'design', id: 'drawing-studio', title: 'Drawing Studio', desc: 'Magic Screen 2 drawing, plus vector shapes and SVG export.', glyph: 'DS', isNew: true, mount: async root => { const { mountDrawingStudio } = await import('./combined-tools.js?v=20261231-finish'); return mountDrawingStudio(root); } },
  { group: 'artcraft', id: 'photocraft', title: 'PhotoCraft', desc: 'ArtCraft photo editor, early alpha, hosted here.', glyph: 'AC', isNew: true, mount: root => mountEmbed(root, './photocraft/', 'PhotoCraft by ArtCraft · early alpha · files stay on your device') },
  { group: 'artcraft', id: 'figcraft', title: 'FigCraft', desc: 'ArtCraft layout editor, alpha, hosted here.', glyph: 'FC', isNew: true, mount: root => mountEmbed(root, './figcraft/', 'FigCraft by ArtCraft · alpha · files stay on your device') }
];
