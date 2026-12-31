const TYPES = [
  ['url', 'URL'], ['text', 'Text'], ['wifi', 'Wi-Fi'], ['vcard', 'Contact'],
  ['email', 'Email'], ['sms', 'SMS'], ['phone', 'Phone'], ['event', 'Event'],
  ['geo', 'Map'], ['batch', 'Batch'], ['reader', 'Reader']
];

const TEMPLATES = {
  classic: { fg: '#111111', fg2: '#111111', bg: '#ffffff', eye: '#111111', pupil: '#111111', gradient: 'none', dots: 'square', eyeFrame: 'square', eyePupil: 'square', frame: 'none', cta: 'Scan me' },
  kennard: { fg: '#1f6b45', fg2: '#2f8f5b', bg: '#f4f7f2', eye: '#174e33', pupil: '#1f6b45', gradient: 'linear', dots: 'rounded', eyeFrame: 'rounded', eyePupil: 'rounded', frame: 'banner', cta: 'Town of Kennard' },
  herron: { fg: '#9b2335', fg2: '#c44536', bg: '#fff8f6', eye: '#7a1b2a', pupil: '#9b2335', gradient: 'linear', dots: 'classy', eyeFrame: 'rounded', eyePupil: 'dot', frame: 'banner', cta: 'Herron' }
};

const PRESET_KEY = 'jg.browser-toolbox.qr-presets';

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

function field(label, control) {
  const wrap = el('label', 'field');
  wrap.append(el('span', '', label), control);
  return wrap;
}

function input(name, type = 'text', value = '') {
  const item = el(type === 'textarea' ? 'textarea' : 'input');
  if (type !== 'textarea') item.type = type;
  item.name = name;
  if (value) item.value = value;
  return item;
}

function select(name, options, value) {
  const item = el('select');
  item.name = name;
  for (const [id, label] of options) {
    const option = el('option', '', label);
    option.value = id;
    item.append(option);
  }
  if (value) item.value = value;
  return item;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [0, 2, 4].map(index => parseInt(clean.slice(index, index + 2), 16) || 0);
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(value => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a, b) {
  const light = Math.max(luminance(a), luminance(b));
  const dark = Math.min(luminance(a), luminance(b));
  return (light + 0.05) / (dark + 0.05);
}

function escapeWifi(value) {
  return String(value || '').replace(/([\\;,:"])/g, '\\$1');
}

function escapeVcard(value) {
  return String(value || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function icsStamp(value) {
  if (!value) return '';
  return value.replace(/[-:]/g, '').replace(/\.\d+/, '') + (value.length === 16 ? '00' : '');
}

function payloadFrom(type, values) {
  if (type === 'url') {
    const url = new URL(values.url || 'https://example.com');
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
      if (values[key]) url.searchParams.set(key, values[key]);
    }
    return url.href;
  }
  if (type === 'text') return values.text || '';
  if (type === 'wifi') {
    const hidden = values.hidden ? 'H:true;' : '';
    return `WIFI:T:${values.security || 'WPA'};S:${escapeWifi(values.ssid)};P:${escapeWifi(values.password)};${hidden};`;
  }
  if (type === 'vcard') {
    return [
      'BEGIN:VCARD', 'VERSION:3.0',
      `N:${escapeVcard(values.last)};${escapeVcard(values.first)};;;`,
      `FN:${escapeVcard([values.first, values.last].filter(Boolean).join(' '))}`,
      values.title ? `TITLE:${escapeVcard(values.title)}` : '',
      values.org ? `ORG:${escapeVcard(values.org)}` : '',
      values.phone ? `TEL:${escapeVcard(values.phone)}` : '',
      values.email ? `EMAIL:${escapeVcard(values.email)}` : '',
      values.website ? `URL:${escapeVcard(values.website)}` : '',
      values.address ? `ADR:;;${escapeVcard(values.address)};;;;` : '',
      'END:VCARD'
    ].filter(Boolean).join('\n');
  }
  if (type === 'email') {
    const params = new URLSearchParams();
    if (values.subject) params.set('subject', values.subject);
    if (values.body) params.set('body', values.body);
    const query = params.toString();
    return `mailto:${values.to || ''}${query ? '?' + query : ''}`;
  }
  if (type === 'sms') return `SMSTO:${values.number || ''}:${values.message || ''}`;
  if (type === 'phone') return `tel:${values.number || ''}`;
  if (type === 'event') {
    return [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT',
      `SUMMARY:${escapeVcard(values.summary || 'Event')}`,
      values.start ? `DTSTART:${icsStamp(values.start)}` : '',
      values.end ? `DTEND:${icsStamp(values.end)}` : '',
      values.location ? `LOCATION:${escapeVcard(values.location)}` : '',
      values.details ? `DESCRIPTION:${escapeVcard(values.details)}` : '',
      'END:VEVENT', 'END:VCALENDAR'
    ].filter(Boolean).join('\n');
  }
  if (type === 'geo') return `geo:${values.lat || '0'},${values.lng || '0'}`;
  return values.content || '';
}

function isFinder(row, col, size) {
  return (row < 7 && col < 7) || (row < 7 && col >= size - 7) || (row >= size - 7 && col < 7);
}

function roundRect(ctx, x, y, size, radius) {
  const r = Math.min(radius, size / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + size, y, x + size, y + size, r);
  ctx.arcTo(x + size, y + size, x, y + size, r);
  ctx.arcTo(x, y + size, x, y, r);
  ctx.arcTo(x, y, x + size, y, r);
  ctx.closePath();
  ctx.fill();
}

function drawModule(ctx, x, y, size, style) {
  if (style === 'dots') {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size * 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (style === 'rounded') return roundRect(ctx, x, y, size, size * 0.35);
  if (style === 'extra-rounded') return roundRect(ctx, x, y, size, size * 0.5);
  if (style === 'classy') return roundRect(ctx, x + size * 0.06, y + size * 0.06, size * 0.88, size * 0.28);
  ctx.fillRect(x, y, size, size);
}

function drawEye(ctx, x, y, module, frameStyle, pupilStyle, frameColor, pupilColor, bg) {
  const outer = module * 7;
  ctx.fillStyle = frameColor;
  if (frameStyle === 'circle') {
    ctx.beginPath();
    ctx.arc(x + outer / 2, y + outer / 2, outer / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(x + outer / 2, y + outer / 2, module * 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (frameStyle === 'rounded') {
    roundRect(ctx, x, y, outer, module * 1.6);
    ctx.fillStyle = bg;
    roundRect(ctx, x + module, y + module, module * 5, module);
  } else {
    ctx.fillRect(x, y, outer, outer);
    ctx.fillStyle = bg;
    ctx.fillRect(x + module, y + module, module * 5, module * 5);
  }
  ctx.fillStyle = pupilColor;
  if (pupilStyle === 'dot' || pupilStyle === 'circle') {
    ctx.beginPath();
    ctx.arc(x + outer / 2, y + outer / 2, module * 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (pupilStyle === 'rounded') {
    roundRect(ctx, x + module * 2, y + module * 2, module * 3, module * 0.8);
  } else {
    ctx.fillRect(x + module * 2, y + module * 2, module * 3, module * 3);
  }
}

async function makeMatrix(text, level) {
  const { qrcode, utf8Bytes } = await import('./vendor/qr.js?v=20261231-qr');
  qrcode.stringToBytes = utf8Bytes;
  const code = qrcode(0, level);
  code.addData(text || ' ', 'Byte');
  code.make();
  return code;
}

async function renderQr(text, design, logo, pixelSize = 720) {
  const level = logo ? 'H' : (design.level || 'M');
  const code = await makeMatrix(text, level);
  const size = code.getModuleCount();
  const margin = Number(design.margin ?? 4);
  const frame = design.frame && design.frame !== 'none';
  const labelH = frame ? 56 : 0;
  const modules = size + margin * 2;
  const module = Math.max(4, Math.floor((pixelSize - (frame ? 28 : 0)) / modules));
  const qrPx = modules * module;
  const canvas = document.createElement('canvas');
  canvas.width = qrPx + (frame ? 28 : 0);
  canvas.height = qrPx + (frame ? 28 : 0) + labelH;
  const ctx = canvas.getContext('2d');
  const bg = design.transparent ? 'rgba(0,0,0,0)' : (design.bg || '#ffffff');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!design.transparent) {
    ctx.fillStyle = design.bg || '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (frame) {
    ctx.strokeStyle = design.fg || '#111111';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  }
  const origin = (frame ? 14 : 0) + margin * module;
  const paint = document.createElement('canvas');
  paint.width = paint.height = qrPx;
  const pctx = paint.getContext('2d');
  pctx.fillStyle = '#000';
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (!code.isDark(row, col) || isFinder(row, col, size)) continue;
      drawModule(pctx, (col + margin) * module, (row + margin) * module, module, design.dots || 'square');
    }
  }
  const colored = document.createElement('canvas');
  colored.width = colored.height = qrPx;
  const cctx = colored.getContext('2d');
  if (design.gradient === 'radial') {
    const gradient = cctx.createRadialGradient(qrPx / 2, qrPx / 2, 8, qrPx / 2, qrPx / 2, qrPx / 1.4);
    gradient.addColorStop(0, design.fg || '#111111');
    gradient.addColorStop(1, design.fg2 || design.fg || '#111111');
    cctx.fillStyle = gradient;
  } else if (design.gradient === 'linear') {
    const gradient = cctx.createLinearGradient(0, 0, qrPx, qrPx);
    gradient.addColorStop(0, design.fg || '#111111');
    gradient.addColorStop(1, design.fg2 || design.fg || '#111111');
    cctx.fillStyle = gradient;
  } else {
    cctx.fillStyle = design.fg || '#111111';
  }
  cctx.fillRect(0, 0, qrPx, qrPx);
  cctx.globalCompositeOperation = 'destination-in';
  cctx.drawImage(paint, 0, 0);
  ctx.drawImage(colored, frame ? 14 : 0, frame ? 14 : 0);
  const eyeBg = design.transparent ? '#ffffff' : (design.bg || '#ffffff');
  const eyes = [[0, 0], [0, size - 7], [size - 7, 0]];
  for (const [row, col] of eyes) {
    drawEye(ctx, origin + col * module, origin + row * module, module, design.eyeFrame || 'square', design.eyePupil || 'square', design.eye || design.fg || '#111111', design.pupil || design.fg || '#111111', eyeBg);
  }
  if (logo) {
    const logoSize = Math.round(qrPx * (Number(design.logoSize || 22) / 100));
    const lx = ((frame ? 14 : 0) + (qrPx - logoSize) / 2);
    const ly = ((frame ? 14 : 0) + (qrPx - logoSize) / 2);
    ctx.fillStyle = design.transparent ? '#ffffff' : (design.bg || '#ffffff');
    ctx.fillRect(lx - 6, ly - 6, logoSize + 12, logoSize + 12);
    ctx.drawImage(logo, lx, ly, logoSize, logoSize);
  }
  if (frame) {
    ctx.fillStyle = design.fg || '#111111';
    ctx.font = '700 28px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(design.cta || 'Scan me', canvas.width / 2, canvas.height - 22);
  }
  return { canvas, code, text, level, moduleCount: size };
}

async function decodeCanvas(canvas) {
  const { default: jsQR } = await import('./vendor/jsqr.js?v=20261231-qr');
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  const ctx = copy.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, copy.width, copy.height);
  ctx.drawImage(canvas, 0, 0);
  const image = ctx.getImageData(0, 0, copy.width, copy.height);
  return jsQR(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' });
}

function warningsFor(design, logo, decoded, expected) {
  const notes = [];
  const ratio = contrastRatio(design.fg || '#111111', design.transparent ? '#ffffff' : (design.bg || '#ffffff'));
  if (ratio < 3) notes.push('Low contrast between the foreground and background.');
  if (luminance(design.fg || '#111111') > luminance(design.transparent ? '#ffffff' : (design.bg || '#ffffff'))) {
    notes.push('Inverted colors: the foreground is lighter than the background.');
  }
  if (logo && Number(design.logoSize || 22) > 28) notes.push('The logo is large and may cover too much of the code.');
  if (!decoded) notes.push('The scan-back test could not read this code.');
  else if (expected && decoded.data !== expected) notes.push('The scan-back test read different content.');
  else notes.push('Scan-back test passed.');
  return notes;
}

function svgFrom(rendered, design) {
  const canvas = rendered.canvas;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}"><image href="${canvas.toDataURL('image/png')}" width="${canvas.width}" height="${canvas.height}"/></svg>`;
}

async function pdfFrom(canvas, preset, custom) {
  const { PDFDocument } = await import('./vendor/pdf.js?v=20261202.3');
  const sizes = {
    card: [252, 144],
    flyer: [612, 792],
    letter: [612, 792],
    sign: [1296, 1728]
  };
  let width = 612, height = 792;
  if (preset === 'custom') {
    const dpi = Number(custom.dpi || 300);
    if (custom.unit === 'in') {
      width = Number(custom.w || 8.5) * 72;
      height = Number(custom.h || 11) * 72;
    } else {
      width = Number(custom.w || 1024) * 72 / dpi;
      height = Number(custom.h || 1024) * 72 / dpi;
    }
  } else if (sizes[preset]) {
    [width, height] = sizes[preset];
  }
  const doc = await PDFDocument.create();
  const page = doc.addPage([width, height]);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  const png = await doc.embedPng(await blob.arrayBuffer());
  const margin = 36;
  const scale = Math.min((width - margin * 2) / png.width, (height - margin * 2) / png.height);
  const drawW = png.width * scale;
  const drawH = png.height * scale;
  page.drawImage(png, { x: (width - drawW) / 2, y: (height - drawH) / 2, width: drawW, height: drawH });
  return new Blob([await doc.save()], { type: 'application/pdf' });
}

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(cell); cell = ''; }
    else if (char === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (char !== '\r') cell += char;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(item => item.some(value => value.trim()));
}

export async function mountQrStudio(root) {
  root.classList.add('studio', 'qr-studio');
  const state = {
    type: 'url',
    design: { ...TEMPLATES.classic, level: 'M', margin: 4, logoSize: 22, transparent: false },
    logo: null,
    last: null
  };
  const tabs = el('div', 'qr-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'QR code types');
  const layout = el('div', 'qr-layout');
  const left = el('div', 'qr-left');
  const right = el('div', 'qr-right');
  const formHost = el('div', 'qr-form');
  const preview = el('canvas', 'qr-preview');
  preview.width = 360;
  preview.height = 360;
  const status = el('p', 'status', 'The preview updates as you type.');
  const warnings = el('ul', 'qr-warnings');
  const downloads = el('div', 'studio-bar');
  layout.append(left, right);
  root.append(tabs, layout);
  left.append(formHost);
  right.append(preview, downloads, status, warnings);

  const designPanel = el('details', 'qr-panel');
  designPanel.open = true;
  designPanel.append(el('summary', '', 'Design'));
  const designBody = el('div', 'qr-panel-body');
  designPanel.append(designBody);
  left.append(designPanel);

  const outputPanel = el('details', 'qr-panel');
  outputPanel.append(el('summary', '', 'Print size'));
  const outputBody = el('div', 'qr-panel-body');
  outputPanel.append(outputBody);
  left.append(outputPanel);

  const presetPanel = el('details', 'qr-panel');
  presetPanel.append(el('summary', '', 'Templates and presets'));
  const presetBody = el('div', 'qr-panel-body');
  presetPanel.append(presetBody);
  left.append(presetPanel);

  const values = {};
  function readForm() {
    for (const control of formHost.querySelectorAll('input, textarea, select')) {
      values[control.name] = control.type === 'checkbox' ? control.checked : control.value;
    }
    for (const control of designBody.querySelectorAll('input, select')) {
      if (control.type === 'checkbox') state.design[control.name] = control.checked;
      else state.design[control.name] = control.type === 'range' || control.type === 'number' ? Number(control.value) : control.value;
    }
  }

  function currentPayload() {
    if (state.type === 'batch' || state.type === 'reader') return values.content || values.url || 'https://jasongroce.com/';
    return payloadFrom(state.type, values);
  }

  let timer = 0;
  async function refresh() {
    if (state.type === 'reader') return;
    readForm();
    try {
      const text = currentPayload();
      const rendered = await renderQr(text, state.design, state.logo, 720);
      state.last = rendered;
      preview.width = rendered.canvas.width;
      preview.height = rendered.canvas.height;
      preview.getContext('2d').clearRect(0, 0, preview.width, preview.height);
      preview.getContext('2d').drawImage(rendered.canvas, 0, 0);
      const decoded = await decodeCanvas(rendered.canvas);
      warnings.replaceChildren(...warningsFor(state.design, state.logo, decoded, text).map(note => el('li', '', note)));
      status.textContent = rendered.moduleCount + ' × ' + rendered.moduleCount + ' modules · error correction ' + rendered.level;
    } catch (error) {
      status.textContent = error.message || 'This code could not be drawn.';
    }
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(refresh, 120);
  }

  function buildForm(type) {
    formHost.replaceChildren();
    const add = (label, name, kind = 'text', value = '') => {
      const control = kind === 'textarea' ? input(name, 'textarea') : input(name, kind, value);
      formHost.append(field(label, control));
    };
    if (type === 'url') {
      add('Website URL', 'url', 'url', 'https://jasongroce.com/');
      add('UTM source', 'utm_source');
      add('UTM medium', 'utm_medium');
      add('UTM campaign', 'utm_campaign');
      add('UTM term', 'utm_term');
      add('UTM content', 'utm_content');
    } else if (type === 'text') add('Text', 'text', 'textarea');
    else if (type === 'wifi') {
      add('Network name', 'ssid');
      add('Password', 'password', 'password');
      formHost.append(field('Security', select('security', [['WPA', 'WPA/WPA2'], ['WEP', 'WEP'], ['nopass', 'None']], 'WPA')));
      const hidden = input('hidden', 'checkbox');
      formHost.append(field('Hidden network', hidden));
    } else if (type === 'vcard') {
      add('First name', 'first'); add('Last name', 'last'); add('Title', 'title'); add('Organization', 'org');
      add('Phone', 'phone', 'tel'); add('Email', 'email', 'email'); add('Website', 'website', 'url'); add('Address', 'address');
    } else if (type === 'email') {
      add('To', 'to', 'email'); add('Subject', 'subject'); add('Body', 'body', 'textarea');
    } else if (type === 'sms') {
      add('Number', 'number', 'tel'); add('Message', 'message', 'textarea');
    } else if (type === 'phone') add('Number', 'number', 'tel');
    else if (type === 'event') {
      add('Title', 'summary'); add('Starts', 'start', 'datetime-local'); add('Ends', 'end', 'datetime-local');
      add('Location', 'location'); add('Details', 'details', 'textarea');
    } else if (type === 'geo') {
      add('Latitude', 'lat', 'number', '39.9167'); add('Longitude', 'lng', 'number', '-86.1333');
    } else if (type === 'batch') {
      const file = input('csv', 'file');
      file.accept = '.csv,text/csv';
      formHost.append(field('CSV with content and filename columns', file));
      const run = el('button', 'button primary', 'Make ZIP');
      run.type = 'button';
      run.addEventListener('click', runBatch);
      formHost.append(run);
    } else if (type === 'reader') {
      const file = input('photo', 'file');
      file.accept = 'image/*';
      formHost.append(field('Upload a photo', file));
      const paste = el('p', 'hint', 'Or paste an image here.');
      formHost.append(paste);
      const camera = el('button', 'button secondary', 'Use camera');
      camera.type = 'button';
      const video = el('video');
      video.playsInline = true;
      video.muted = true;
      video.hidden = true;
      formHost.append(camera, video);
      const result = el('textarea');
      result.readOnly = true;
      formHost.append(field('Decoded content', result));
      const copy = el('button', 'button secondary', 'Copy');
      const open = el('button', 'button primary', 'Open');
      copy.type = open.type = 'button';
      formHost.append(copy, open);
      async function readImage(source) {
        const bitmap = source instanceof HTMLVideoElement ? source : await createImageBitmap(source);
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.videoWidth || bitmap.width;
        canvas.height = bitmap.videoHeight || bitmap.height;
        canvas.getContext('2d').drawImage(bitmap, 0, 0);
        const decoded = await decodeCanvas(canvas);
        result.value = decoded ? decoded.data : '';
        status.textContent = decoded ? 'QR code read.' : 'No QR code found in that image.';
      }
      file.addEventListener('change', () => file.files[0] && readImage(file.files[0]));
      root.addEventListener('paste', event => {
        const item = [...(event.clipboardData?.items || [])].find(entry => entry.type.startsWith('image/'));
        if (item) readImage(item.getAsFile());
      });
      let stream;
      camera.addEventListener('click', async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          video.srcObject = stream;
          video.hidden = false;
          await video.play();
          const tick = async () => {
            if (video.hidden) return;
            await readImage(video);
            if (!result.value) requestAnimationFrame(tick);
          };
          tick();
        } catch {
          status.textContent = 'The camera could not be opened.';
        }
      });
      copy.addEventListener('click', async () => {
        await navigator.clipboard.writeText(result.value);
        status.textContent = 'Copied.';
      });
      open.addEventListener('click', () => {
        if (/^https?:/i.test(result.value)) window.open(result.value, '_blank', 'noopener');
        else status.textContent = 'That content is not a web address.';
      });
      right.hidden = true;
      return;
    }
    right.hidden = false;
    formHost.addEventListener('input', schedule);
  }

  function buildDesign() {
    designBody.replaceChildren();
    const addColor = (label, name) => designBody.append(field(label, input(name, 'color', state.design[name])));
    addColor('Foreground', 'fg');
    addColor('Second color', 'fg2');
    addColor('Background', 'bg');
    addColor('Eye frame', 'eye');
    addColor('Eye pupil', 'pupil');
    designBody.append(field('Gradient', select('gradient', [['none', 'Solid'], ['linear', 'Linear'], ['radial', 'Radial']], state.design.gradient)));
    const transparent = input('transparent', 'checkbox');
    transparent.checked = Boolean(state.design.transparent);
    designBody.append(field('Transparent background', transparent));
    designBody.append(field('Dot style', select('dots', [['square', 'Square'], ['rounded', 'Rounded'], ['dots', 'Dots'], ['classy', 'Classy'], ['extra-rounded', 'Extra rounded']], state.design.dots)));
    designBody.append(field('Eye frame style', select('eyeFrame', [['square', 'Square'], ['rounded', 'Rounded'], ['circle', 'Circle']], state.design.eyeFrame)));
    designBody.append(field('Eye pupil style', select('eyePupil', [['square', 'Square'], ['rounded', 'Rounded'], ['dot', 'Dot']], state.design.eyePupil)));
    designBody.append(field('Quiet zone', input('margin', 'range')));
    designBody.querySelector('[name=margin]').min = '1';
    designBody.querySelector('[name=margin]').max = '8';
    designBody.querySelector('[name=margin]').value = state.design.margin;
    designBody.append(field('Error correction', select('level', [['L', 'Low'], ['M', 'Medium'], ['Q', 'Quartile'], ['H', 'High']], state.design.level)));
    const logo = input('logo', 'file');
    logo.accept = 'image/*';
    designBody.append(field('Center logo', logo));
    designBody.append(field('Logo size', input('logoSize', 'range')));
    designBody.querySelector('[name=logoSize]').min = '12';
    designBody.querySelector('[name=logoSize]').max = '32';
    designBody.querySelector('[name=logoSize]').value = state.design.logoSize;
    designBody.append(field('Frame', select('frame', [['none', 'None'], ['banner', 'Banner']], state.design.frame)));
    designBody.append(field('Call to action', input('cta', 'text', state.design.cta)));
    logo.addEventListener('change', async () => {
      if (!logo.files[0]) { state.logo = null; schedule(); return; }
      state.logo = await createImageBitmap(logo.files[0]);
      state.design.level = 'H';
      designBody.querySelector('[name=level]').value = 'H';
      schedule();
    });
    designBody.addEventListener('input', schedule);
  }

  function buildOutput() {
    outputBody.replaceChildren();
    outputBody.append(field('PDF size', select('pdfSize', [['card', 'Business card'], ['flyer', 'Flyer'], ['letter', 'Letter'], ['sign', 'Sign'], ['custom', 'Custom']], 'letter')));
    outputBody.append(field('Custom width', input('customW', 'number', '8.5')));
    outputBody.append(field('Custom height', input('customH', 'number', '11')));
    outputBody.append(field('Unit', select('customUnit', [['in', 'Inches'], ['px', 'Pixels']], 'in')));
    outputBody.append(field('DPI', input('dpi', 'number', '300')));
  }

  function savedPresets() {
    try { return JSON.parse(localStorage.getItem(PRESET_KEY) || '[]'); }
    catch { return []; }
  }

  function buildPresets() {
    presetBody.replaceChildren();
    const templates = el('div', 'studio-bar');
    for (const [id, label] of [['classic', 'Classic'], ['kennard', 'Town of Kennard green'], ['herron', 'Herron crimson']]) {
      const button = el('button', 'button secondary', label);
      button.type = 'button';
      button.addEventListener('click', () => {
        Object.assign(state.design, TEMPLATES[id]);
        buildDesign();
        schedule();
      });
      templates.append(button);
    }
    const name = input('presetName', 'text', 'My preset');
    const save = el('button', 'button secondary', 'Save preset');
    save.type = 'button';
    save.addEventListener('click', () => {
      readForm();
      const next = savedPresets().filter(item => item.name !== name.value);
      next.push({ name: name.value || 'Preset', design: { ...state.design } });
      localStorage.setItem(PRESET_KEY, JSON.stringify(next));
      buildPresets();
      status.textContent = 'Preset saved.';
    });
    presetBody.append(templates, field('Preset name', name), save);
    for (const preset of savedPresets()) {
      const button = el('button', 'button secondary', preset.name);
      button.type = 'button';
      button.addEventListener('click', () => {
        Object.assign(state.design, preset.design);
        buildDesign();
        schedule();
      });
      presetBody.append(button);
    }
  }

  async function runBatch() {
    const file = formHost.querySelector('[name=csv]')?.files[0];
    if (!file) { status.textContent = 'Choose a CSV file.'; return; }
    readForm();
    const rows = parseCsv(await file.text());
    const header = rows[0].map(value => value.trim().toLowerCase());
    const contentIndex = Math.max(0, header.indexOf('content'));
    const nameIndex = header.indexOf('filename');
    const body = header.includes('content') ? rows.slice(1) : rows;
    const { zipSync } = await import('./vendor/archive.js?v=20261202.3');
    const entries = Object.create(null);
    for (const row of body) {
      const content = row[contentIndex];
      if (!content) continue;
      const rendered = await renderQr(content, state.design, state.logo, 720);
      const blob = await new Promise(resolve => rendered.canvas.toBlob(resolve, 'image/png'));
      const filename = ((nameIndex >= 0 ? row[nameIndex] : '') || 'qr').replace(/[^\w.-]+/g, '_') + '.png';
      entries[filename] = new Uint8Array(await blob.arrayBuffer());
    }
    download(new Blob([zipSync(entries, { level: 0 })], { type: 'application/zip' }), 'qr-batch.zip');
    status.textContent = Object.keys(entries).length + ' codes packed.';
  }

  const pngBtn = el('button', 'button primary', 'PNG');
  const svgBtn = el('button', 'button secondary', 'SVG');
  const pdfBtn = el('button', 'button secondary', 'PDF');
  pngBtn.type = svgBtn.type = pdfBtn.type = 'button';
  pngBtn.addEventListener('click', () => state.last && state.last.canvas.toBlob(blob => download(blob, 'qr-code.png')));
  svgBtn.addEventListener('click', () => state.last && download(new Blob([svgFrom(state.last, state.design)], { type: 'image/svg+xml' }), 'qr-code.svg'));
  pdfBtn.addEventListener('click', async () => {
    if (!state.last) return;
    try {
      const blob = await pdfFrom(state.last.canvas, outputBody.querySelector('[name=pdfSize]').value, {
        w: outputBody.querySelector('[name=customW]').value,
        h: outputBody.querySelector('[name=customH]').value,
        unit: outputBody.querySelector('[name=customUnit]').value,
        dpi: outputBody.querySelector('[name=dpi]').value
      });
      download(blob, 'qr-code.pdf');
    } catch (error) {
      status.textContent = error.message || 'The PDF could not be made.';
    }
  });
  downloads.append(pngBtn, svgBtn, pdfBtn);

  function show(type) {
    state.type = type;
    [...tabs.children].forEach(tab => tab.setAttribute('aria-selected', String(tab.dataset.type === type)));
    buildForm(type);
    if (type !== 'reader') schedule();
  }

  for (const [id, label] of TYPES) {
    const tab = el('button', 'qr-tab', label);
    tab.type = 'button';
    tab.dataset.type = id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(id === 'url'));
    tab.addEventListener('click', () => show(id));
    tabs.append(tab);
  }

  buildDesign();
  buildOutput();
  buildPresets();
  show('url');
  return () => clearTimeout(timer);
}
