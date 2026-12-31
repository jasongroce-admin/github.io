import { tools as fileTools } from './file-tools.js?v=20261231-finish';
import { tools as textTools } from './text-tools.js?v=20261231-finish';
import { tools as otherTools } from './other-tools.js?v=20261231-finish';

const allTools = [...fileTools, ...textTools, ...otherTools];
const toolById = new Map(allTools.map(tool => [tool.id, tool]));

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

function fieldValue(input) {
  if (input.type === 'checkbox') return input.checked;
  if (input.type === 'number') return input.value === '' ? undefined : Number(input.value);
  if (input.type === 'file') return [...input.files];
  return input.value;
}

async function runExisting(id, values) {
  const tool = toolById.get(id);
  if (!tool) throw Error('That action is missing.');
  return tool.run(values);
}

function showResult(host, result) {
  host.replaceChildren();
  if (result?.text) {
    const output = el('textarea', 'output-text');
    output.readOnly = true;
    output.value = result.text;
    host.append(output);
  }
  if (result?.blob) {
    if (result.image || (result.blob.type || '').startsWith('image/')) {
      const image = el('img');
      image.alt = 'Result preview';
      image.src = URL.createObjectURL(result.blob);
      host.append(image);
    }
    const button = el('button', 'button primary', 'Download ' + (result.name || 'result'));
    button.type = 'button';
    button.addEventListener('click', () => download(result.blob, result.name || 'result'));
    host.append(button);
  }
  for (const file of result?.downloads || []) {
    const button = el('button', 'button secondary', 'Download ' + file.name);
    button.type = 'button';
    button.addEventListener('click', () => download(file.blob, file.name));
    host.append(button);
  }
  if (result?.message) host.append(el('p', 'status', result.message));
}

const imageTabs = [
  ['convert', 'Converter', 'image-convert'],
  ['resize', 'Resizer', 'image-resize'],
  ['crop', 'Cropper', 'image-crop'],
  ['rotate', 'Rotator', 'image-rotate'],
  ['compress', 'Compressor', 'image-compress'],
  ['metadata', 'Remove metadata', 'image-metadata-remove'],
  ['edit', 'Photo edits', 'photo-editor'],
  ['batch', 'Batch', 'batch-images']
];

export function mountImageStudio(root, files = [], tab = 'convert') {
  root.classList.add('studio');
  const tabs = el('div', 'studio-bar');
  tabs.setAttribute('role', 'tablist');
  const form = el('form', 'tool-form');
  const result = el('div', 'preview');
  const status = el('p', 'status', 'Drop an image here or click Open.');
  const drop = el('label', 'drop-open', 'Drop an image here or click Open');
  const input = el('input');
  input.type = 'file';
  input.accept = 'image/*,.heic,.heif,.tif,.tiff';
  input.multiple = true;
  drop.append(input);
  root.append(tabs, drop, form, status, result);
  let current = imageTabs.some(item => item[0] === tab) ? tab : 'convert';
  let chosen = [...files];

  function render() {
    const spec = imageTabs.find(item => item[0] === current);
    const tool = toolById.get(spec[2]);
    form.replaceChildren();
    for (const field of tool.fields) {
      if (field.kind === 'file') continue;
      const label = el('label', 'field', field.label);
      let control;
      if (field.kind === 'select') {
        control = el('select');
        for (const option of field.options) {
          const item = el('option', '', Array.isArray(option) ? option[1] : option);
          item.value = Array.isArray(option) ? option[0] : option;
          control.append(item);
        }
        if (field.value !== undefined) control.value = field.value;
      } else if (field.kind === 'checkbox') {
        control = el('input');
        control.type = 'checkbox';
        control.checked = Boolean(field.value);
      } else {
        control = el('input');
        control.type = field.kind === 'number' ? 'number' : 'text';
        if (field.value !== undefined) control.value = field.value;
      }
      control.name = field.key;
      label.append(control);
      form.append(label);
    }
    const run = el('button', 'button primary', tool.action || 'Apply');
    run.type = 'submit';
    form.append(run);
    [...tabs.children].forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tab === current)));
    input.multiple = current === 'batch';
  }

  for (const [id, label] of imageTabs) {
    const button = el('button', 'button secondary', label);
    button.type = 'button';
    button.dataset.tab = id;
    button.addEventListener('click', () => { current = id; render(); });
    tabs.append(button);
  }

  function take(list) {
    chosen = [...list];
    status.textContent = chosen.length ? chosen.map(file => file.name).join(', ') : 'Drop an image here or click Open.';
  }
  input.addEventListener('change', () => take(input.files));
  root.addEventListener('dragover', event => event.preventDefault());
  root.addEventListener('drop', event => {
    event.preventDefault();
    take(event.dataTransfer.files);
  });
  if (chosen.length) take(chosen);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    status.textContent = 'Working…';
    try {
      const values = { files: current === 'batch' ? chosen : chosen.slice(0, 1) };
      for (const control of form.elements) {
        if (control.name) values[control.name] = fieldValue(control);
      }
      if (current === 'resize' && values.preset) {
        // Keep the preset as the size source so the result matches the chosen preset.
      }
      const spec = imageTabs.find(item => item[0] === current);
      const output = await runExisting(spec[2], values);
      showResult(result, output);
      status.textContent = output.message || 'Done.';
    } catch (error) {
      status.textContent = error.message || 'That image could not be processed.';
      status.classList.add('error');
    }
  });
  render();
}

export function mountPdfPages(root, files = [], tab = 'merge') {
  root.classList.add('studio');
  const tabs = el('div', 'studio-bar');
  const actions = [
    ['merge', 'Merge'], ['split', 'Split'], ['extract', 'Extract'], ['reorder', 'Reorder'],
    ['delete', 'Delete'], ['rotate', 'Rotate']
  ];
  let current = actions.some(item => item[0] === tab) ? tab : 'merge';
  const input = el('input');
  input.type = 'file';
  input.accept = 'application/pdf,.pdf';
  input.multiple = true;
  const drop = el('label', 'drop-open', 'Drop PDF files here or click Open');
  drop.append(input);
  const board = el('div', 'pdf-pages');
  const pages = el('input');
  pages.placeholder = 'Pages, for example 1, 3-5';
  const rotation = el('select');
  for (const [value, label] of [['90', '90 clockwise'], ['180', '180'], ['270', '90 counterclockwise']]) {
    const option = el('option', '', label);
    option.value = value;
    rotation.append(option);
  }
  const status = el('p', 'status', 'Drop PDF files here or click Open.');
  const result = el('div', 'preview');
  const run = el('button', 'button primary', 'Apply');
  run.type = 'button';
  root.append(tabs, drop, board, pages, rotation, run, status, result);
  let chosen = [...files];

  for (const [id, label] of actions) {
    const button = el('button', 'button secondary', label);
    button.type = 'button';
    button.addEventListener('click', () => {
      current = id;
      [...tabs.children].forEach(item => item.setAttribute('aria-pressed', String(item.textContent === label)));
    });
    tabs.append(button);
  }

  async function showPages(file) {
    board.replaceChildren();
    const pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const order = [];
    for (let number = 1; number <= doc.numPages; number++) {
      const page = await doc.getPage(number);
      const viewport = page.getViewport({ scale: 0.2 });
      const canvas = el('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const card = el('button', 'pdf-page selected');
      card.type = 'button';
      card.append(canvas, el('span', '', String(number)));
      card.addEventListener('click', () => {
        card.classList.toggle('selected');
        pages.value = [...board.children].filter(item => item.classList.contains('selected')).map(item => item.textContent.trim()).join(',');
      });
      board.append(card);
      order.push(number);
    }
    pages.value = order.join(',');
  }

  input.addEventListener('change', async () => {
    chosen = [...input.files];
    status.textContent = chosen.map(file => file.name).join(', ');
    if (chosen[0]) await showPages(chosen[0]);
  });
  root.addEventListener('drop', async event => {
    event.preventDefault();
    chosen = [...event.dataTransfer.files];
    status.textContent = chosen.map(file => file.name).join(', ');
    if (chosen[0]) await showPages(chosen[0]);
  });
  root.addEventListener('dragover', event => event.preventDefault());

  run.addEventListener('click', async () => {
    status.textContent = 'Working…';
    try {
      const map = { merge: 'pdf-merge', split: 'pdf-split', extract: 'pdf-extract', reorder: 'pdf-reorder', delete: 'pdf-delete', rotate: 'pdf-rotate' };
      const output = await runExisting(map[current], { files: current === 'merge' ? chosen : chosen.slice(0, 1), pages: pages.value, rotation: rotation.value });
      showResult(result, output);
      status.textContent = output.message || 'Done.';
    } catch (error) {
      status.textContent = error.message || 'That PDF could not be processed.';
    }
  });
  if (chosen[0]) showPages(chosen[0]);
}

export function mountColorStudio(root, _files, tab = 'gradient') {
  root.classList.add('studio');
  const tabs = el('div', 'studio-bar');
  const names = [
    ['gradient', 'Gradient', 'gradient-generator'],
    ['palette', 'Palette', 'palette-generator'],
    ['picker', 'Color picker', 'color-tools'],
    ['builder', 'Gradient builder', 'palette-builder'],
    ['contrast', 'Contrast', 'contrast-checker']
  ];
  let current = names.some(item => item[0] === tab) ? tab : 'gradient';
  const form = el('form', 'tool-form');
  const result = el('div', 'preview');
  const status = el('p', 'status', 'Pick colors, then apply.');
  root.append(tabs, form, status, result);

  function renderBuilder() {
    form.replaceChildren();
    const stops = JSON.parse(localStorage.getItem('jg.browser-toolbox.palette') || 'null') || ['#2f7cf6', '#4fc3f7', '#0b1220'];
    const preview = el('div');
    preview.style.height = '120px';
    preview.style.borderRadius = '12px';
    const angle = el('input');
    angle.type = 'range';
    angle.min = '0';
    angle.max = '360';
    angle.value = '90';
    const row = el('div', 'studio-bar');
    const css = el('textarea', 'output-text');
    function paint() {
      preview.style.background = `linear-gradient(${angle.value}deg, ${stops.join(', ')})`;
      css.value = `background: linear-gradient(${angle.value}deg, ${stops.join(', ')});`;
      row.replaceChildren(...stops.map((color, index) => {
        const input = el('input');
        input.type = 'color';
        input.value = color;
        input.style.width = '48px';
        input.style.height = '40px';
        input.addEventListener('input', () => { stops[index] = input.value; paint(); });
        return input;
      }));
    }
    const add = el('button', 'button secondary', 'Add stop');
    add.type = 'button';
    add.addEventListener('click', () => { stops.push('#ffffff'); paint(); });
    const copy = el('button', 'button secondary', 'Copy CSS');
    copy.type = 'button';
    copy.addEventListener('click', async () => { await navigator.clipboard.writeText(css.value); status.textContent = 'CSS copied.'; });
    const save = el('button', 'button secondary', 'Save palette');
    save.type = 'button';
    save.addEventListener('click', () => { localStorage.setItem('jg.browser-toolbox.palette', JSON.stringify(stops)); status.textContent = 'Palette saved.'; });
    form.append(preview, row, angle, add, copy, save, css);
    paint();
  }

  function renderTool() {
    if (current === 'builder') { renderBuilder(); return; }
    const spec = names.find(item => item[0] === current);
    const tool = toolById.get(spec[2]);
    form.replaceChildren();
    for (const field of tool.fields) {
      const label = el('label', 'field', field.label);
      const control = el('input');
      control.type = field.kind === 'color' ? 'color' : field.kind === 'number' ? 'number' : 'text';
      control.name = field.key;
      if (field.value !== undefined) control.value = field.value;
      label.append(control);
      form.append(label);
    }
    const run = el('button', 'button primary', tool.action || 'Apply');
    run.type = 'submit';
    form.append(run);
  }

  for (const [id, label] of names) {
    const button = el('button', 'button secondary', label);
    button.type = 'button';
    button.addEventListener('click', () => { current = id; renderTool(); });
    tabs.append(button);
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (current === 'builder') return;
    const spec = names.find(item => item[0] === current);
    const values = {};
    for (const control of form.elements) if (control.name) values[control.name] = fieldValue(control);
    try {
      const output = await runExisting(spec[2], values);
      showResult(result, output);
      status.textContent = 'Done.';
    } catch (error) {
      status.textContent = error.message;
    }
  });
  renderTool();
}

const codeActions = [
  ['json-formatter', 'Format JSON'], ['json-minify', 'Minify JSON'], ['json-validate', 'Validate JSON'],
  ['json-sort', 'Sort JSON keys'], ['json-escape', 'Escape JSON string'], ['json-unescape', 'Unescape JSON string'],
  ['csv-to-json', 'CSV to JSON'], ['json-to-csv', 'JSON to CSV'], ['yaml-to-json', 'YAML to JSON'], ['json-to-yaml', 'JSON to YAML'],
  ['base64-encode', 'Base64 encode'], ['base64-decode', 'Base64 decode'], ['url-encode', 'URL encode'], ['url-decode', 'URL decode'],
  ['html-encode', 'HTML encode'], ['html-decode', 'HTML decode'], ['text-to-hex', 'Text to hex'], ['hex-to-text', 'Hex to text'],
  ['rot13', 'ROT13'], ['text-binary', 'Text and binary'], ['unicode-codepoints', 'Unicode code points'],
  ['jwt-decoder', 'Decode JWT'], ['timestamp-converter', 'Timestamp'], ['uuid-generator', 'UUID'],
  ['hash-generator', 'Hash text'], ['regex-tester', 'Regex'], ['diff-checker', 'Diff']
];

export function mountCodeWorkbench(root, files = [], tab = 'json-formatter') {
  root.classList.add('studio', 'code-workbench');
  const bar = el('div', 'studio-bar');
  const action = el('select');
  for (const [id, label] of codeActions) {
    const option = el('option', '', label);
    option.value = id;
    action.append(option);
  }
  if (codeActions.some(item => item[0] === tab)) action.value = tab;
  const open = el('input');
  open.type = 'file';
  const input = el('textarea', 'output-text');
  input.placeholder = 'Paste text or drop a file';
  const output = el('textarea', 'output-text');
  output.readOnly = true;
  const status = el('p', 'status', 'Choose an action, then Run.');
  const run = el('button', 'button primary', 'Run');
  run.type = 'button';
  const copy = el('button', 'button secondary', 'Copy');
  copy.type = 'button';
  const save = el('button', 'button secondary', 'Download');
  save.type = 'button';
  const csv = el('a', '', 'Open CSV Studio');
  csv.href = '#tool=csv-studio';
  bar.append(action, open, run, copy, save, csv);
  const panes = el('div', 'code-panes');
  panes.append(input, output);
  root.append(bar, panes, status);

  async function loadFile(file) {
    if (file) input.value = await file.text();
  }
  open.addEventListener('change', () => loadFile(open.files[0]));
  root.addEventListener('dragover', event => event.preventDefault());
  root.addEventListener('drop', event => { event.preventDefault(); loadFile(event.dataTransfer.files[0]); });
  if (files[0]) loadFile(files[0]);

  run.addEventListener('click', async () => {
    status.textContent = 'Working…';
    try {
      const id = action.value;
      const tool = toolById.get(id);
      const values = { text: input.value, before: input.value, after: input.value, files: [], mode: '2', algorithm: 'SHA-256', count: 1 };
      if (id === 'json-formatter') values.mode = '2';
      if (id === 'text-binary') values.mode = 'encode';
      const result = await tool.run(values);
      output.value = result.text || '';
      status.textContent = result.message || 'Done.';
    } catch (error) {
      status.textContent = error.message || 'That action could not finish.';
    }
  });
  copy.addEventListener('click', async () => { await navigator.clipboard.writeText(output.value); status.textContent = 'Copied.'; });
  save.addEventListener('click', () => download(new Blob([output.value], { type: 'text/plain' }), action.value + '.txt'));
}

export function mountDrawingStudio(root) {
  root.classList.add('studio');
  const tabs = el('div', 'studio-bar');
  tabs.setAttribute('role', 'toolbar');
  tabs.setAttribute('aria-label', 'Drawing Studio commands');
  const draw = el('button', 'button secondary', 'Draw');
  const vector = el('button', 'button secondary', 'Vector and SVG');
  const exportTop = el('button', 'button primary', 'Export');
  draw.type = vector.type = exportTop.type = 'button';
  draw.title = 'Open the drawing canvas';
  vector.title = 'Open vector shapes and SVG export';
  exportTop.title = 'Export from the current drawing mode (Ctrl+S)';
  const host = el('div', 'studio-fill');
  tabs.append(draw, vector, exportTop);
  root.append(tabs, host);
  let stopVector = () => {};
  function showDraw() {
    stopVector();
    host.replaceChildren();
    const frame = el('iframe', 'embed-frame embed-full');
    frame.title = 'Drawing Studio';
    frame.src = '../archive/magic-screen-2/';
    host.append(frame);
    draw.setAttribute('aria-pressed', 'true');
    vector.setAttribute('aria-pressed', 'false');
  }
  async function showVector() {
    host.replaceChildren();
    const { mountVector } = await import('./studio-tools.js?v=20261231-finish');
    stopVector = mountVector(host) || (() => {});
    draw.setAttribute('aria-pressed', 'false');
    vector.setAttribute('aria-pressed', 'true');
  }
  draw.addEventListener('click', showDraw);
  vector.addEventListener('click', showVector);
  exportTop.addEventListener('click', () => {
    const save = host.querySelector('.button.primary');
    if (save) save.click();
    else host.querySelector('iframe')?.contentWindow?.focus();
  });
  showDraw();
  return () => stopVector();
}

export const combinedTools = [
  { group: 'images', id: 'image-studio', title: 'Image', desc: 'Convert, resize, crop, rotate, compress, strip metadata, edit, or batch images. Search crop, resize, HEIC, TIFF.', glyph: 'IM', isNew: true, accept: 'image/*,.heic,.tif,.tiff', mount: (root, files) => mountImageStudio(root, files, root.dataset.tab || 'convert') },
  { group: 'pdf', id: 'pdf-pages', title: 'PDF Pages', desc: 'Merge, split, extract, reorder, delete, or rotate PDF pages with thumbnails.', glyph: 'PG', isNew: true, accept: '.pdf,application/pdf', mount: (root, files) => mountPdfPages(root, files, root.dataset.tab || 'merge') },
  { group: 'design', id: 'color-studio', title: 'Color and Gradient', desc: 'Gradient, palette, color picker, gradient builder, and contrast.', glyph: 'CG', isNew: true, mount: (root, files) => mountColorStudio(root, files, root.dataset.tab || 'gradient') },
  { group: 'developer', id: 'code-workbench', title: 'Code and Data', desc: 'JSON, CSV, YAML, encoders, hashes, regex, diff, JWT, time, and UUID.', glyph: 'CD', isNew: true, mount: (root, files) => mountCodeWorkbench(root, files, root.dataset.tab || 'json-formatter') }
];

export const redirects = {
  'image-convert': ['image-studio', 'convert'],
  'image-resize': ['image-studio', 'resize'],
  'image-crop': ['image-studio', 'crop'],
  'image-rotate': ['image-studio', 'rotate'],
  'image-compress': ['image-studio', 'compress'],
  'image-metadata-remove': ['image-studio', 'metadata'],
  'photo-editor': ['image-studio', 'edit'],
  'batch-images': ['image-studio', 'batch'],
  'pdf-merge': ['pdf-pages', 'merge'],
  'pdf-split': ['pdf-pages', 'split'],
  'pdf-extract': ['pdf-pages', 'extract'],
  'pdf-reorder': ['pdf-pages', 'reorder'],
  'pdf-delete': ['pdf-pages', 'delete'],
  'pdf-rotate': ['pdf-pages', 'rotate'],
  'gradient-generator': ['color-studio', 'gradient'],
  'palette-generator': ['color-studio', 'palette'],
  'color-tools': ['color-studio', 'picker'],
  'palette-builder': ['color-studio', 'builder'],
  'contrast-checker': ['color-studio', 'contrast'],
  'vector-sketcher': ['drawing-studio', 'vector'],
  'length-converter': ['unit-converter', ''],
  'weight-converter': ['unit-converter', ''],
  'temperature-converter': ['unit-converter', ''],
  'speed-converter': ['unit-converter', ''],
  'area-converter': ['unit-converter', ''],
  'volume-converter': ['unit-converter', ''],
  'data-converter': ['unit-converter', ''],
  'time-converter': ['unit-converter', ''],
  'pressure-converter': ['unit-converter', ''],
  'energy-converter': ['unit-converter', ''],
  'json-formatter': ['code-workbench', 'json-formatter'],
  'json-minify': ['code-workbench', 'json-minify'],
  'json-validate': ['code-workbench', 'json-validate'],
  'json-sort': ['code-workbench', 'json-sort'],
  'json-escape': ['code-workbench', 'json-escape'],
  'json-unescape': ['code-workbench', 'json-unescape'],
  'csv-to-json': ['code-workbench', 'csv-to-json'],
  'json-to-csv': ['code-workbench', 'json-to-csv'],
  'yaml-to-json': ['code-workbench', 'yaml-to-json'],
  'json-to-yaml': ['code-workbench', 'json-to-yaml'],
  'base64-encode': ['code-workbench', 'base64-encode'],
  'base64-decode': ['code-workbench', 'base64-decode'],
  'url-encode': ['code-workbench', 'url-encode'],
  'url-decode': ['code-workbench', 'url-decode'],
  'html-encode': ['code-workbench', 'html-encode'],
  'html-decode': ['code-workbench', 'html-decode'],
  'text-to-hex': ['code-workbench', 'text-to-hex'],
  'hex-to-text': ['code-workbench', 'hex-to-text'],
  'rot13': ['code-workbench', 'rot13'],
  'text-binary': ['code-workbench', 'text-binary'],
  'unicode-codepoints': ['code-workbench', 'unicode-codepoints'],
  'jwt-decoder': ['code-workbench', 'jwt-decoder'],
  'timestamp-converter': ['code-workbench', 'timestamp-converter'],
  'uuid-generator': ['code-workbench', 'uuid-generator'],
  'hash-generator': ['code-workbench', 'hash-generator'],
  'regex-tester': ['code-workbench', 'regex-tester'],
  'diff-checker': ['code-workbench', 'diff-checker']
};
