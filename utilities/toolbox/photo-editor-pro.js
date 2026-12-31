import { BRUSH_PROFILES, previewBrush, profileFor, strokeBrush } from './brush-engine.js?v=20261231-finish';

const BRUSHES = ['Pencil', 'Pen', 'Marker', 'Airbrush', 'Chalk', 'Crayon', 'Watercolor', 'Ink brush', 'Spray', 'Charcoal', 'Oil', 'Calligraphy'];
const RECIPES = [
  ['ink', 'Ink', 'Pen', { size: 4, opacity: 100, flow: 90, hardness: 100, smoothing: 52 }],
  ['wash', 'Soft wash', 'Airbrush', { size: 72, opacity: 48, flow: 34, hardness: 10, smoothing: 38 }],
  ['marker', 'Marker', 'Marker', { size: 24, opacity: 78, flow: 88, hardness: 58, smoothing: 28 }],
  ['dry', 'Dry texture', 'Chalk', { size: 28, opacity: 84, flow: 58, hardness: 72, smoothing: 22 }]
];
const PALETTE = ['#4fc3f7', '#2f7cf6', '#ff66cc', '#ffd166', '#7cf29a', '#ffffff', '#ff8f66', '#111111'];
const PRESETS = [['free', 'Free crop'], ['1920x1080', 'Slide 1920 × 1080'], ['2550x3300', 'Flyer letter'], ['1080x1080', 'Instagram square'], ['1200x630', 'Website card']];

function makeCanvas(width, height) {
  const item = document.createElement('canvas');
  item.width = Math.max(1, Math.round(width));
  item.height = Math.max(1, Math.round(height));
  return item;
}

function cloneLayers(layers) {
  return layers.map(layer => {
    const copy = makeCanvas(layer.canvas.width, layer.canvas.height);
    copy.getContext('2d').drawImage(layer.canvas, 0, 0);
    return { name: layer.name, visible: layer.visible, opacity: layer.opacity, canvas: copy };
  });
}

export function mountPhotoEditor(root, files = []) {
  root.classList.add('studio');
  root.replaceChildren();
  const menus = document.createElement('div');
  menus.className = 'studio-bar';
  menus.setAttribute('role', 'menubar');
  menus.setAttribute('aria-label', 'Editor menus');
  const rail = document.createElement('div');
  rail.className = 'studio-rail';
  const stage = document.createElement('div');
  stage.className = 'studio-canvas-wrap';
  const side = document.createElement('aside');
  side.className = 'studio-side';
  const layout = document.createElement('div');
  layout.className = 'studio-layout';
  layout.append(rail, stage, side);
  const status = document.createElement('p');
  status.className = 'status';
  status.textContent = 'Open a photo, paste one, or start from a blank canvas.';
  const empty = document.createElement('p');
  empty.className = 'drop-open canvas-empty';
  empty.textContent = 'Drop an image here or click Open';
  empty.addEventListener('click', () => file.click());
  stage.append(empty);
  root.append(menus, layout, status);

  const view = makeCanvas(1280, 720);
  view.tabIndex = 0;
  stage.append(view);
  const vctx = view.getContext('2d');

  let layers = [];
  let active = 0;
  let tool = 'Brush';
  let history = [];
  let future = [];
  let drawing = false;
  let last = null;
  let start = null;
  let crop = null;
  let selection = null;
  let clipboard = null;
  let hue = 0;
  let strokeState = { leftover: 0, dist: 0, speed: 0, pressure: 1, rng: Math.random };
  let lastTime = 0;
  const settings = {
    color: '#4fc3f7', size: 18, opacity: 92, flow: 90, hardness: 80, smoothing: 30,
    spacing: 8, scatter: 0, jitter: 0, brush: 'Pen', tip: 'Round', symmetry: 'none',
    effect: 'none', glow: 0, paper: 'ink', brightness: 100, contrast: 100, saturation: 100,
    warmth: 0, filter: 'none', preset: 'free', shape: 'rect', arrow: 'simple', zoom: 100
  };

  const button = (label, action) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'button secondary';
    item.textContent = label;
    item.addEventListener('click', action);
    return item;
  };

  function snapshot() {
    history.push(cloneLayers(layers));
    if (history.length > 40) history.shift();
    future = [];
  }

  function restore(state) {
    layers = cloneLayers(state);
    active = Math.max(0, Math.min(active, layers.length - 1));
    paint();
    renderLayers();
  }

  function addLayer(name, source) {
    const layer = makeCanvas(view.width, view.height);
    if (source) layer.getContext('2d').drawImage(source, 0, 0, view.width, view.height);
    layers.push({ name, visible: true, opacity: 1, canvas: layer });
    active = layers.length - 1;
  }

  function current() { return layers[active]; }

  function shiftedColor() {
    if (!hue) return settings.color;
    const value = settings.color.replace('#', '');
    const r = parseInt(value.slice(0, 2), 16) / 255;
    const g = parseInt(value.slice(2, 4), 16) / 255;
    const b = parseInt(value.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0;
    const l = (max + min) / 2;
    const d = max - min;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (d) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    h = (h + hue + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    const rgb = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return '#' + rgb.map(channel => Math.round((channel + m) * 255).toString(16).padStart(2, '0')).join('');
  }

  function symmetryPoints(x, y) {
    const points = [[x, y]];
    const w = view.width, h = view.height;
    const mode = settings.symmetry;
    if (mode === 'mirror' || mode === 'quad' || mode === 'kaleido') points.push([w - x, y]);
    if (mode === 'mirror-y') points.push([x, h - y]);
    if (mode === 'quad' || mode === 'kaleido') points.push([x, h - y], [w - x, h - y]);
    const radial = mode === 'radial' ? 6 : mode === 'radial8' ? 8 : mode === 'kaleido' ? 6 : 0;
    if (radial) {
      points.length = 0;
      for (let i = 0; i < radial; i++) {
        const angle = (Math.PI * 2 * i) / radial;
        const dx = x - w / 2, dy = y - h / 2;
        points.push([w / 2 + dx * Math.cos(angle) - dy * Math.sin(angle), h / 2 + dx * Math.sin(angle) + dy * Math.cos(angle)]);
      }
    }
    return points;
  }

  function stroke(from, to) {
    const layer = current();
    if (!layer) return;
    const ctx = layer.canvas.getContext('2d');
    if (tool === 'Blur') {
      const x = Math.max(0, Math.min(from.x, to.x) - settings.size);
      const y = Math.max(0, Math.min(from.y, to.y) - settings.size);
      const w = Math.min(view.width - x, Math.abs(to.x - from.x) + settings.size * 2);
      const h = Math.min(view.height - y, Math.abs(to.y - from.y) + settings.size * 2);
      if (w < 1 || h < 1) return;
      ctx.save();
      ctx.filter = 'blur(2px)';
      ctx.drawImage(layer.canvas, 0, 0);
      ctx.restore();
      return;
    }
    const smooth = settings.smoothing / 100;
    const end = {
      x: from.x + (to.x - from.x) * (1 - smooth * 0.35),
      y: from.y + (to.y - from.y) * (1 - smooth * 0.35)
    };
    const starts = symmetryPoints(from.x, from.y);
    const ends = symmetryPoints(end.x, end.y);
    const brushSettings = {
      ...settings,
      color: shiftedColor(),
      tool: tool === 'Eraser' ? 'eraser' : tool === 'Smudge' ? 'smudge' : 'brush'
    };
    starts.forEach((point, index) => {
      const finish = ends[index] || [end.x, end.y];
      strokeBrush(ctx, { x: point[0], y: point[1] }, { x: finish[0], y: finish[1] }, brushSettings, strokeState);
    });
  }

  function paintBrushSheet() {
    snapshot();
    settings.paper = 'white';
    const paper = side.querySelector('[name=paper]');
    if (paper) paper.value = 'white';
    view.width = 980;
    view.height = 720;
    layers = [];
    addLayer('Background');
    addLayer('Brushes');
    const ctx = current().canvas.getContext('2d');
    ctx.fillStyle = '#1c1612';
    ctx.font = '600 16px Segoe UI, sans-serif';
    BRUSHES.forEach((name, index) => {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const x = 36 + col * 310;
      const y = 48 + row * 168;
      ctx.fillStyle = '#1c1612';
      ctx.fillText(name, x, y);
      const state = { leftover: 0, dist: 0, speed: 0.2, pressure: 1, rng: Math.random };
      const brushSettings = {
        brush: name, tip: 'Round', size: 28, opacity: 100, flow: 92, hardness: 74,
        spacing: 8, scatter: 0, jitter: 0, color: '#1d4f91', effect: 'none', glow: 0, tool: 'brush'
      };
      strokeBrush(ctx, { x: x, y: y + 78 }, { x: x + 90, y: y + 28 }, brushSettings, state);
      strokeBrush(ctx, { x: x + 90, y: y + 28 }, { x: x + 180, y: y + 86 }, brushSettings, state);
      strokeBrush(ctx, { x: x + 180, y: y + 86 }, { x: x + 270, y: y + 36 }, brushSettings, state);
    });
    paint();
    renderLayers();
    status.textContent = 'Brush sheet: one stroke for each brush.';
  }

  function drawArrow(ctx, from, to) {
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const head = Math.max(12, settings.size);
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = shiftedColor();
    ctx.lineWidth = settings.arrow === 'thick' ? Math.max(6, settings.size / 2) : Math.max(2, settings.size / 4);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    if (settings.arrow === 'double') {
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(from.x + head * Math.cos(angle + Math.PI - Math.PI / 6), from.y + head * Math.sin(angle + Math.PI - Math.PI / 6));
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - head * Math.cos(angle - Math.PI / 6), to.y - head * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(to.x - head * Math.cos(angle + Math.PI / 6), to.y - head * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function applyLayerFilter(kind) {
    const layer = current();
    if (!layer) return;
    snapshot();
    const ctx = layer.canvas.getContext('2d');
    const data = ctx.getImageData(0, 0, layer.canvas.width, layer.canvas.height);
    const pixels = data.data;
    for (let i = 0; i < pixels.length; i += 4) {
      if (kind === 'gray') {
        const y = pixels[i] * 0.3 + pixels[i + 1] * 0.59 + pixels[i + 2] * 0.11;
        pixels[i] = pixels[i + 1] = pixels[i + 2] = y;
      } else if (kind === 'invert') {
        pixels[i] = 255 - pixels[i];
        pixels[i + 1] = 255 - pixels[i + 1];
        pixels[i + 2] = 255 - pixels[i + 2];
      } else if (kind === 'poster') {
        pixels[i] = Math.round(pixels[i] / 64) * 64;
        pixels[i + 1] = Math.round(pixels[i + 1] / 64) * 64;
        pixels[i + 2] = Math.round(pixels[i + 2] / 64) * 64;
      }
    }
    ctx.putImageData(data, 0, 0);
    if (kind === 'soften') {
      ctx.filter = 'blur(2px)';
      ctx.drawImage(layer.canvas, 0, 0);
      ctx.filter = 'none';
    }
    paint();
  }

  function paperColor() {
    return { cream: '#f4efe4', white: '#ffffff', ink: '#0d2a66', clear: '#00000000' }[settings.paper] || '#0d2a66';
  }

  function paint() {
    vctx.save();
    vctx.clearRect(0, 0, view.width, view.height);
    vctx.fillStyle = paperColor();
    vctx.fillRect(0, 0, view.width, view.height);
    vctx.filter = `brightness(${settings.brightness}%) contrast(${settings.contrast}%) saturate(${settings.saturation}%)`;
    for (const layer of layers) {
      if (!layer.visible) continue;
      vctx.globalAlpha = layer.opacity;
      vctx.drawImage(layer.canvas, 0, 0);
    }
    vctx.filter = 'none';
    vctx.globalAlpha = 1;
    if (settings.warmth) {
      vctx.fillStyle = settings.warmth > 0 ? `rgba(255,160,60,${Math.min(0.28, settings.warmth / 200)})` : `rgba(60,140,255,${Math.min(0.28, -settings.warmth / 200)})`;
      vctx.fillRect(0, 0, view.width, view.height);
    }
    if (crop) {
      vctx.strokeStyle = '#fff';
      vctx.setLineDash([6, 4]);
      vctx.strokeRect(crop.x, crop.y, crop.w, crop.h);
      vctx.setLineDash([]);
    }
    if (selection) {
      vctx.strokeStyle = '#4fc3f7';
      vctx.strokeRect(selection.x, selection.y, selection.w, selection.h);
    }
    vctx.restore();
    view.style.width = Math.round(view.width * settings.zoom / 100) + 'px';
  }

  function renderLayers() {
    const list = side.querySelector('[data-layers]');
    list.replaceChildren(...layers.map((layer, index) => {
      const row = document.createElement('div');
      row.className = 'layer-row' + (index === active ? ' active' : '');
      const eye = document.createElement('button');
      eye.type = 'button';
      eye.textContent = layer.visible ? '●' : '○';
      eye.setAttribute('aria-label', 'Toggle ' + layer.name);
      eye.addEventListener('click', event => {
        event.stopPropagation();
        layer.visible = !layer.visible;
        paint();
        renderLayers();
      });
      const name = document.createElement('span');
      name.textContent = layer.name;
      name.title = 'Double-click to rename';
      name.addEventListener('dblclick', event => {
        event.stopPropagation();
        const next = prompt('Layer name', layer.name);
        if (next) { layer.name = next.slice(0, 40); renderLayers(); }
      });
      const opacity = document.createElement('input');
      opacity.type = 'range';
      opacity.min = '0';
      opacity.max = '100';
      opacity.value = String(Math.round(layer.opacity * 100));
      opacity.addEventListener('input', () => { layer.opacity = Number(opacity.value) / 100; paint(); });
      row.append(eye, name, opacity);
      row.addEventListener('click', () => { active = index; renderLayers(); });
      return row;
    }).reverse());
  }

  function pointer(event) {
    const box = view.getBoundingClientRect();
    return {
      x: (event.clientX - box.left) * (view.width / box.width),
      y: (event.clientY - box.top) * (view.height / box.height)
    };
  }

  let spaceHeld = false;
  let panning = false;
  let panStart = null;
  let pinch = null;
  const pointers = new Map();
  const applyZoom = next => {
    settings.zoom = Math.max(10, Math.min(200, Math.round(next)));
    const zoom = side.querySelector('[name=zoom]');
    if (zoom) zoom.value = settings.zoom;
    paint();
  };
  view.addEventListener('pointerdown', event => {
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: settings.zoom };
      drawing = false;
      return;
    }
    if (spaceHeld || event.button === 1) {
      panning = true;
      panStart = { x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop };
      view.setPointerCapture(event.pointerId);
      return;
    }
    view.setPointerCapture(event.pointerId);
    const point = pointer(event);
    drawing = true;
    last = point;
    start = point;
    lastTime = event.timeStamp;
    strokeState = { leftover: 0, dist: 0, speed: 0, pressure: event.pressure > 0 ? event.pressure : 1, rng: Math.random };
    if (tool === 'Crop' || tool === 'Select') {
      if (tool === 'Crop') crop = { x: point.x, y: point.y, w: 1, h: 1 };
      else selection = { x: point.x, y: point.y, w: 1, h: 1 };
    } else if (tool === 'Fill') {
      snapshot();
      const ctx = current().canvas.getContext('2d');
      ctx.fillStyle = shiftedColor();
      ctx.fillRect(0, 0, view.width, view.height);
    } else if (tool === 'Text') {
      const text = prompt('Text to place', 'Title');
      if (text) {
        snapshot();
        const ctx = current().canvas.getContext('2d');
        ctx.fillStyle = shiftedColor();
        ctx.font = '700 64px Georgia, serif';
        ctx.fillText(text, point.x, point.y);
      }
    } else if (tool === 'Pick') {
      const pixel = vctx.getImageData(Math.max(0, point.x), Math.max(0, point.y), 1, 1).data;
      settings.color = '#' + [...pixel.slice(0, 3)].map(value => value.toString(16).padStart(2, '0')).join('');
      side.querySelector('[name=color]').value = settings.color;
    } else {
      snapshot();
    }
    paint();
  });
  view.addEventListener('pointermove', event => {
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.distance) applyZoom(pinch.zoom * (distance / pinch.distance));
      return;
    }
    if (panning && panStart) {
      stage.scrollLeft = panStart.left - (event.clientX - panStart.x);
      stage.scrollTop = panStart.top - (event.clientY - panStart.y);
      return;
    }
    if (!drawing) return;
    const point = pointer(event);
    if (tool === 'Crop' && crop) {
      crop.w = point.x - crop.x;
      crop.h = point.y - crop.y;
    } else if (tool === 'Select' && selection) {
      selection.w = point.x - selection.x;
      selection.h = point.y - selection.y;
    } else if (['Brush', 'Eraser', 'Blur', 'Smudge'].includes(tool)) {
      const elapsed = Math.max(8, event.timeStamp - lastTime);
      const speed = Math.hypot(point.x - last.x, point.y - last.y) / elapsed;
      strokeState.speed = Math.min(1, speed / 1.8);
      strokeState.pressure = event.pressure > 0 ? event.pressure : 1;
      lastTime = event.timeStamp;
      stroke(last, point);
      last = point;
    }
    paint();
  });
  view.addEventListener('pointerup', event => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    if (panning) { panning = false; panStart = null; return; }
    if (!drawing) return;
    drawing = false;
    const point = pointer(event);
    if ((tool === 'Shape' || tool === 'Arrow') && start && current()) {
      const ctx = current().canvas.getContext('2d');
      if (tool === 'Arrow') drawArrow(ctx, start, point);
      else {
        ctx.strokeStyle = shiftedColor();
        ctx.lineWidth = Math.max(2, settings.size / 3);
        if (settings.shape === 'ellipse') {
          ctx.beginPath();
          ctx.ellipse((start.x + point.x) / 2, (start.y + point.y) / 2, Math.abs(point.x - start.x) / 2, Math.abs(point.y - start.y) / 2, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (settings.shape === 'line') {
          ctx.beginPath();
          ctx.moveTo(start.x, start.y);
          ctx.lineTo(point.x, point.y);
          ctx.stroke();
        } else ctx.strokeRect(start.x, start.y, point.x - start.x, point.y - start.y);
      }
    }
    paint();
  });

  async function openFile(file) {
    if (!file) return;
    let bitmap;
    try {
      if (/\.(heic|heif)$/i.test(file.name) || /heic|heif/.test(file.type)) {
        const { decodeHeic } = await import('./heic.js?v=20261231-finish');
        bitmap = await decodeHeic(file);
      } else bitmap = await createImageBitmap(file);
    }
    catch (error) {
      status.textContent = error.message || 'This image could not be opened.';
      return;
    }
    view.width = bitmap.width;
    view.height = bitmap.height;
    layers = [];
    addLayer('Background', null);
    current().canvas.getContext('2d').drawImage(bitmap, 0, 0);
    addLayer('Paint', null);
    history = [];
    future = [];
    settings.zoom = Math.min(100, Math.round(90000 / bitmap.width));
    empty.hidden = true;
    paint();
    renderLayers();
    status.textContent = file.name + ' · ' + bitmap.width + ' × ' + bitmap.height;
  }

  function composite() {
    paint();
    const out = makeCanvas(view.width, view.height);
    out.getContext('2d').drawImage(view, 0, 0);
    return out;
  }

  function exportImage(type) {
    composite().toBlob(blob => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'photo-editor-pro.' + (type === 'image/jpeg' ? 'jpg' : type.split('/')[1]);
      link.click();
    }, type, 0.92);
  }

  function saveProject() {
    const payload = {
      width: view.width,
      height: view.height,
      paper: settings.paper,
      layers: layers.map(layer => ({ name: layer.name, visible: layer.visible, opacity: layer.opacity, image: layer.canvas.toDataURL('image/png') }))
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'photo-editor-pro.json';
    link.click();
  }

  async function loadProject(file) {
    const payload = JSON.parse(await file.text());
    view.width = payload.width;
    view.height = payload.height;
    settings.paper = payload.paper || settings.paper;
    layers = [];
    for (const layer of payload.layers || []) {
      const image = new Image();
      image.src = layer.image;
      await image.decode();
      addLayer(layer.name, image);
      current().visible = layer.visible !== false;
      current().opacity = layer.opacity ?? 1;
    }
    history = [];
    empty.hidden = true;
    paint();
    renderLayers();
    status.textContent = 'Project loaded.';
  }

  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'image/*,.heic,.tif,.tiff,.json';
  file.hidden = true;
  file.addEventListener('change', () => {
    const chosen = file.files[0];
    if (!chosen) return;
    if (chosen.name.endsWith('.json')) loadProject(chosen).catch(error => { status.textContent = error.message; });
    else openFile(chosen);
  });

  const camera = document.createElement('input');
  camera.type = 'file';
  camera.accept = 'image/*';
  camera.capture = 'environment';
  camera.hidden = true;
  camera.addEventListener('change', () => openFile(camera.files[0]));

  const menuButton = (label, items) => {
    const wrap = document.createElement('div');
    const trigger = button(label, () => {
      const open = wrap.querySelector('.menu-list');
      const next = open.hidden;
      menus.querySelectorAll('.menu-list').forEach(list => { list.hidden = true; });
      open.hidden = !next;
    });
    trigger.setAttribute('aria-haspopup', 'menu');
    const list = document.createElement('div');
    list.className = 'menu-list';
    list.hidden = true;
    list.setAttribute('role', 'menu');
    for (const [text, action, hint] of items) {
      const item = button(text, () => { list.hidden = true; action(); });
      if (hint) item.title = text + ' (' + hint + ')';
      list.append(item);
    }
    wrap.append(trigger, list);
    return wrap;
  };
  const startNew = () => {
    view.width = 1280;
    view.height = 720;
    layers = [];
    addLayer('Background');
    addLayer('Paint');
    history = [];
    empty.hidden = true;
    paint();
    renderLayers();
  };
  const fitView = () => {
    settings.zoom = Math.max(10, Math.min(100, Math.round((stage.clientWidth - 24) / view.width * 100)));
    const zoom = side.querySelector('[name=zoom]');
    if (zoom) zoom.value = settings.zoom;
    paint();
  };
  const copyCanvas = async () => {
    const blob = await new Promise(resolve => composite().toBlob(resolve));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    status.textContent = 'Copied the canvas.';
  };
  const pasteCanvas = async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find(name => name.startsWith('image/'));
        if (!type) continue;
        await openFile(new File([await item.getType(type)], 'pasted.png', { type }));
        return;
      }
    } catch { /* Clipboard image access can be blocked. */ }
    if (clipboard && current()) {
      snapshot();
      current().canvas.getContext('2d').putImageData(clipboard, selection?.x || 20, selection?.y || 20);
      paint();
    }
  };
  menus.append(
    menuButton('File', [
      ['New', startNew, 'Ctrl+N'],
      ['Open', () => file.click(), 'Ctrl+O'],
      ['Camera', () => camera.click()],
      ['Save project', saveProject],
      ['Export PNG', () => exportImage('image/png'), 'Ctrl+S'],
      ['Export JPEG', () => exportImage('image/jpeg')],
      ['Export WebP', () => exportImage('image/webp')],
      ['Print', () => window.print(), 'Ctrl+P']
    ]),
    menuButton('Edit', [
      ['Undo', () => { if (!history.length) return; future.push(cloneLayers(layers)); restore(history.pop()); }, 'Ctrl+Z'],
      ['Redo', () => { if (!future.length) return; history.push(cloneLayers(layers)); restore(future.pop()); }, 'Ctrl+Y'],
      ['Copy', copyCanvas, 'Ctrl+C'],
      ['Paste', pasteCanvas, 'Ctrl+V']
    ]),
    menuButton('Image', [
      ['Brush sheet', paintBrushSheet],
      ['Apply crop', () => side.querySelector('[data-apply-crop]')?.click()]
    ]),
    menuButton('Layer', [
      ['Add layer', () => side.querySelector('[data-add-layer]')?.click()],
      ['Duplicate layer', () => side.querySelector('[data-dup-layer]')?.click()],
      ['Delete layer', () => side.querySelector('[data-del-layer]')?.click()]
    ]),
    menuButton('View', [
      ['Zoom in', () => { settings.zoom = Math.min(200, settings.zoom + 10); paint(); }, 'Scroll'],
      ['Zoom out', () => { settings.zoom = Math.max(10, settings.zoom - 10); paint(); }, 'Scroll'],
      ['Fit', fitView, 'Ctrl+0'],
      ['Full screen', () => stage.requestFullscreen?.()]
    ])
  );
  const exportTop = button('Export', () => exportImage('image/png'));
  exportTop.className = 'button primary';
  exportTop.title = 'Export PNG (Ctrl+S)';
  menus.append(exportTop, file, camera);

  const toolHints = { Move: 'V', Crop: 'C', Select: 'M', Brush: 'B', Eraser: 'E', Blur: 'R', Smudge: 'Shift+R', Text: 'T', Shape: 'U', Arrow: 'A', Fill: 'G', Pick: 'I' };
  for (const name of ['Move', 'Crop', 'Select', 'Brush', 'Eraser', 'Blur', 'Smudge', 'Text', 'Shape', 'Arrow', 'Fill', 'Pick']) {
    const item = button(name, () => {
      tool = name;
      [...rail.children].forEach(child => child.setAttribute('aria-pressed', String(child.textContent === name)));
    });
    item.title = name + ' (' + toolHints[name] + ')';
    item.setAttribute('aria-pressed', String(name === tool));
    rail.append(item);
  }

  side.innerHTML = `
    <label>Recipe <select name="recipe"><option value="">Custom</option>${RECIPES.map(([key, name]) => `<option value="${key}">${name}</option>`).join('')}</select></label>
    <div class="brush-picker" data-brushes></div>
    <label>Tip <select name="tip"><option>Fine</option><option>Hard</option><option>Med</option><option>Soft</option><option>Broad</option><option selected>Round</option><option>Needle</option><option>Square</option><option>Chisel</option></select></label>
    <label>Size <input name="size" type="range" min="1" max="120" value="18"></label>
    <label>Opacity <input name="opacity" type="range" min="5" max="100" value="92"></label>
    <label>Flow <input name="flow" type="range" min="10" max="100" value="90"></label>
    <label>Hardness <input name="hardness" type="range" min="0" max="100" value="80"></label>
    <label>Smoothing <input name="smoothing" type="range" min="0" max="100" value="30"></label>
    <label>Spacing <input name="spacing" type="range" min="1" max="40" value="8"></label>
    <label>Scatter <input name="scatter" type="range" min="0" max="40" value="0"></label>
    <label>Jitter <input name="jitter" type="range" min="0" max="40" value="0"></label>
    <label>Color <input name="color" type="color" value="#4fc3f7"></label>
    <div class="preset-row" data-palette></div>
    <label>Hue shift <input name="hue" type="range" min="0" max="360" value="0"></label>
    <label>Glow <input name="glow" type="range" min="0" max="40" value="0"></label>
    <label>Stroke effect <select name="effect"><option value="none">None</option><option value="glow">Glow</option><option value="rainbow">Rainbow</option><option value="ember">Ember</option><option value="glitter">Glitter</option></select></label>
    <label>Symmetry <select name="symmetry"><option value="none">Off</option><option value="mirror">Mirror</option><option value="mirror-y">Mirror Y</option><option value="quad">Quad</option><option value="radial">Radial 6</option><option value="radial8">Radial 8</option><option value="kaleido">Kaleido</option></select></label>
    <label>Paper <select name="paper"><option value="ink">Ink</option><option value="cream">Cream</option><option value="white">White</option><option value="clear">Clear</option></select></label>
    <label>Shape <select name="shape"><option value="rect">Rectangle</option><option value="ellipse">Ellipse</option><option value="line">Line</option></select></label>
    <label>Arrow <select name="arrow"><option value="simple">Simple</option><option value="double">Double</option><option value="thick">Thick</option></select></label>
    <label>Brightness <input name="brightness" type="range" min="40" max="160" value="100"></label>
    <label>Contrast <input name="contrast" type="range" min="40" max="180" value="100"></label>
    <label>Saturation <input name="saturation" type="range" min="0" max="200" value="100"></label>
    <label>Warmth <input name="warmth" type="range" min="-40" max="40" value="0"></label>
    <label>Zoom <input name="zoom" type="range" min="20" max="200" value="100"></label>
    <label>Crop preset <select name="preset">${PRESETS.map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select></label>
    <div class="studio-tools"></div>
    <strong>Layers</strong>
    <div data-layers></div>`;

  const picker = side.querySelector('[data-brushes]');
  function renderBrushPicker() {
    picker.replaceChildren(...BRUSHES.map(name => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'brush-choice';
      item.setAttribute('aria-pressed', String(settings.brush === name));
      const canvas = document.createElement('canvas');
      canvas.width = 72;
      canvas.height = 28;
      previewBrush(canvas, name, '#1d4f91');
      const label = document.createElement('span');
      label.textContent = name;
      item.append(canvas, label);
      item.title = profileFor(name).blurb;
      item.addEventListener('click', () => {
        settings.brush = name;
        const profile = profileFor(name);
        settings.spacing = Math.round(profile.spacing * 50);
        settings.scatter = Math.round(profile.scatter * 80);
        const spacing = side.querySelector('[name=spacing]');
        const scatter = side.querySelector('[name=scatter]');
        if (spacing) spacing.value = settings.spacing;
        if (scatter) scatter.value = settings.scatter;
        renderBrushPicker();
      });
      return item;
    }));
  }
  renderBrushPicker();

  const palette = side.querySelector('[data-palette]');
  for (const color of PALETTE) {
    const swatch = document.createElement('button');
    swatch.type = 'button';
    swatch.className = 'button secondary';
    swatch.style.background = color;
    swatch.style.width = '28px';
    swatch.setAttribute('aria-label', 'Use ' + color);
    swatch.addEventListener('click', () => {
      settings.color = color;
      side.querySelector('[name=color]').value = color;
    });
    palette.append(swatch);
  }

  const addLayerButton = button('Add layer', () => { snapshot(); addLayer('Layer ' + (layers.length + 1)); renderLayers(); paint(); });
  addLayerButton.dataset.addLayer = '';
  addLayerButton.title = 'Add layer';
  const dupLayerButton = button('Duplicate layer', () => {
    snapshot();
    const copy = makeCanvas(view.width, view.height);
    copy.getContext('2d').drawImage(current().canvas, 0, 0);
    layers.splice(active + 1, 0, { name: current().name + ' copy', visible: true, opacity: current().opacity, canvas: copy });
    active += 1;
    renderLayers();
    paint();
  });
  dupLayerButton.dataset.dupLayer = '';
  dupLayerButton.title = 'Duplicate layer';
  const delLayerButton = button('Delete layer', () => {
    if (layers.length < 2) return;
    snapshot();
    layers.splice(active, 1);
    active = Math.max(0, active - 1);
    renderLayers();
    paint();
  });
  delLayerButton.dataset.delLayer = '';
  delLayerButton.title = 'Delete layer';
  const applyCropButton = button('Apply crop', () => {
    if (!crop) return;
    snapshot();
    const x = Math.min(crop.x, crop.x + crop.w), y = Math.min(crop.y, crop.y + crop.h);
    const w = Math.max(1, Math.abs(crop.w)), h = Math.max(1, Math.abs(crop.h));
    for (const layer of layers) {
      const next = makeCanvas(w, h);
      next.getContext('2d').drawImage(layer.canvas, x, y, w, h, 0, 0, w, h);
      layer.canvas = next;
    }
    view.width = w;
    view.height = h;
    crop = null;
    paint();
  });
  applyCropButton.dataset.applyCrop = '';
  applyCropButton.title = 'Apply crop';
  side.querySelector('.studio-tools').append(
    addLayerButton, dupLayerButton, delLayerButton,
    Object.assign(button('Layer up', () => {
      if (active >= layers.length - 1) return;
      snapshot();
      [layers[active], layers[active + 1]] = [layers[active + 1], layers[active]];
      active += 1;
      renderLayers();
      paint();
    }), { title: 'Move layer up' }),
    Object.assign(button('Gray', () => applyLayerFilter('gray')), { title: 'Gray filter' }),
    Object.assign(button('Invert', () => applyLayerFilter('invert')), { title: 'Invert colors' }),
    Object.assign(button('Poster', () => applyLayerFilter('poster')), { title: 'Posterize' }),
    Object.assign(button('Soften', () => applyLayerFilter('soften')), { title: 'Soften' }),
    applyCropButton,
    Object.assign(button('Clear layer', () => { snapshot(); current().canvas.getContext('2d').clearRect(0, 0, view.width, view.height); paint(); }), { title: 'Clear layer' })
  );

  side.addEventListener('input', event => {
    const name = event.target.name;
    if (!name) return;
    if (name === 'recipe') {
      const recipe = RECIPES.find(item => item[0] === event.target.value);
      if (!recipe) return;
      settings.brush = recipe[2];
      Object.assign(settings, recipe[3]);
      renderBrushPicker();
      for (const key of ['size', 'opacity', 'flow', 'hardness', 'smoothing']) side.querySelector(`[name=${key}]`).value = settings[key];
      return;
    }
    if (name === 'hue') hue = Number(event.target.value);
    else settings[name] = event.target.type === 'range' ? Number(event.target.value) : event.target.value;
    if (name === 'preset' && settings.preset.includes('x')) {
      const [w, h] = settings.preset.split('x').map(Number);
      crop = { x: 0, y: 0, w: Math.min(view.width, w), h: Math.min(view.height, Math.min(view.width, w) * (h / w)) };
    }
    paint();
  });

  const chooseTool = name => {
    tool = name;
    [...rail.children].forEach(child => child.setAttribute('aria-pressed', String(child.textContent === name)));
  };
  const onKeyDown = event => {
    if (event.target.closest?.('input, textarea, select')) return;
    const key = event.key.toLowerCase();
    const ctrl = event.ctrlKey || event.metaKey;
    if (event.key === ' ') { event.preventDefault(); spaceHeld = true; stage.classList.add('panning'); }
    const shortcuts = { b: 'Brush', e: 'Eraser', v: 'Move', c: 'Crop', m: 'Select', t: 'Text', u: 'Shape', a: 'Arrow', g: 'Fill', i: 'Pick', r: event.shiftKey ? 'Smudge' : 'Blur' };
    if (!ctrl && shortcuts[key]) chooseTool(shortcuts[key]);
    if (ctrl && key === 'o') { event.preventDefault(); file.click(); }
    if (ctrl && key === 'n') { event.preventDefault(); startNew(); }
    if (ctrl && key === 's') { event.preventDefault(); exportImage('image/png'); }
    if (ctrl && key === '0') { event.preventDefault(); fitView(); }
    if (ctrl && key === 'z') { event.preventDefault(); future.push(cloneLayers(layers)); if (history.length) restore(history.pop()); }
    if (ctrl && (key === 'y' || (event.shiftKey && key === 'z'))) { event.preventDefault(); if (future.length) { history.push(cloneLayers(layers)); restore(future.pop()); } }
    if (ctrl && key === 'c' && selection && current()) {
      clipboard = current().canvas.getContext('2d').getImageData(Math.min(selection.x, selection.x + selection.w), Math.min(selection.y, selection.y + selection.h), Math.max(1, Math.abs(selection.w)), Math.max(1, Math.abs(selection.h)));
    }
    if (ctrl && key === 'v') { event.preventDefault(); pasteCanvas(); }
  };
  const onKeyUp = event => {
    if (event.key === ' ') { spaceHeld = false; stage.classList.remove('panning'); }
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  stage.addEventListener('wheel', event => {
    event.preventDefault();
    applyZoom(settings.zoom + (event.deltaY < 0 ? 8 : -8));
  }, { passive: false });
  document.addEventListener('click', event => {
    if (!menus.contains(event.target)) menus.querySelectorAll('.menu-list').forEach(list => { list.hidden = true; });
  });
  const onEditKeys = event => {
    if (event.target.closest?.('input, textarea, select')) return;
    const key = event.key.toLowerCase();
    const ctrl = event.ctrlKey || event.metaKey;
    if (ctrl && key === 'd' && selection && current()) {
      event.preventDefault();
      clipboard = current().canvas.getContext('2d').getImageData(selection.x, selection.y, Math.max(1, Math.abs(selection.w)), Math.max(1, Math.abs(selection.h)));
      snapshot();
      current().canvas.getContext('2d').putImageData(clipboard, selection.x + 12, selection.y + 12);
      paint();
    }
    if (key === 'delete' && selection && current()) {
      snapshot();
      current().canvas.getContext('2d').clearRect(selection.x, selection.y, selection.w, selection.h);
      paint();
    }
  };
  window.addEventListener('keydown', onEditKeys);
  root.tabIndex = 0;
  root.addEventListener('paste', event => {
    const item = [...(event.clipboardData?.items || [])].find(entry => entry.type.startsWith('image/'));
    if (item) openFile(item.getAsFile());
  });
  stage.addEventListener('dragover', event => event.preventDefault());
  stage.addEventListener('drop', event => {
    event.preventDefault();
    if (event.dataTransfer.files[0]) openFile(event.dataTransfer.files[0]);
  });

  addLayer('Background');
  addLayer('Paint');
  paint();
  renderLayers();
  if (files[0]) openFile(files[0]);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('keydown', onEditKeys);
  };
}
