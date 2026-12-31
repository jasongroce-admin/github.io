export const BRUSH_PROFILES = {
  Pencil: { texture: 'pencil', spacing: 0.14, scatter: 0.04, deposit: 0.9, speedThin: 0.18, radiusMul: 0.85, blurb: 'Scratchy graphite' },
  Pen: { texture: 'pen', spacing: 0.06, scatter: 0, deposit: 1, speedThin: 0.22, radiusMul: 1, blurb: 'Smooth round ink' },
  Marker: { texture: 'marker', spacing: 0.16, scatter: 0, deposit: 0.58, speedThin: 0.05, radiusMul: 1.15, blurb: 'Flat translucent nib' },
  Airbrush: { texture: 'air', spacing: 0.05, scatter: 0.02, deposit: 0.16, speedThin: 0, radiusMul: 1.5, blurb: 'Soft mist' },
  Chalk: { texture: 'chalk', spacing: 0.28, scatter: 0.22, deposit: 0.8, speedThin: 0.08, radiusMul: 1, blurb: 'Dry square dust' },
  Crayon: { texture: 'crayon', spacing: 0.12, scatter: 0.03, deposit: 0.9, speedThin: 0.1, radiusMul: 1, blurb: 'Waxy streaks' },
  Watercolor: { texture: 'water', spacing: 0.2, scatter: 0.08, deposit: 0.32, speedThin: 0.12, radiusMul: 1.35, blurb: 'Blooms and a darker rim' },
  'Ink brush': { texture: 'ink', spacing: 0.07, scatter: 0, deposit: 1, speedThin: 0.72, radiusMul: 1, blurb: 'Wet pointed brush' },
  Spray: { texture: 'spray', spacing: 0.18, scatter: 0, deposit: 0.9, speedThin: 0, radiusMul: 1, blurb: 'Separate dots' },
  Charcoal: { texture: 'charcoal', spacing: 0.14, scatter: 0.06, deposit: 0.72, speedThin: 0.1, radiusMul: 1.15, blurb: 'Soft grit' },
  Oil: { texture: 'oil', spacing: 0.16, scatter: 0.02, deposit: 0.85, speedThin: 0.16, radiusMul: 1, blurb: 'Bristle streaks' },
  Calligraphy: { texture: 'chisel', spacing: 0.05, scatter: 0, deposit: 1, speedThin: 0.78, radiusMul: 1.2, blurb: 'Fixed broad nib' }
};

const TIP_SCALE = { Fine: 0.52, Hard: 0.88, Med: 1, Soft: 1.16, Broad: 1.7, Round: 1.05, Needle: 0.38, Square: 1.2, Chisel: 1.4 };

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function rgba(color, alpha) {
  const value = color.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16) || 0;
  const g = parseInt(value.slice(2, 4), 16) || 0;
  const b = parseInt(value.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

function shiftHue(color, degrees) {
  if (!degrees) return color;
  const value = color.replace('#', '');
  let r = parseInt(value.slice(0, 2), 16) / 255;
  let g = parseInt(value.slice(2, 4), 16) / 255;
  let b = parseInt(value.slice(4, 6), 16) / 255;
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
  h = (h + degrees + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  const rgb = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + rgb.map(channel => Math.round((channel + m) * 255).toString(16).padStart(2, '0')).join('');
}

function mix(color, other, amount) {
  const parse = hex => {
    const value = hex.replace('#', '');
    return [0, 2, 4].map(index => parseInt(value.slice(index, index + 2), 16) || 0);
  };
  const a = parse(color), b = parse(other);
  return '#' + a.map((channel, index) => Math.round(channel + (b[index] - channel) * amount).toString(16).padStart(2, '0')).join('');
}

let scratch;
function scratchPad(size) {
  if (!scratch) scratch = document.createElement('canvas');
  const edge = Math.ceil(Math.max(8, size));
  if (scratch.width < edge || scratch.height < edge) {
    scratch.width = edge;
    scratch.height = edge;
  }
  const ctx = scratch.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, edge, edge);
  return { canvas: scratch, ctx, edge };
}

export function softStamp(ctx, x, y, radius, hardness, alpha, color, squash = 1, angle = 0) {
  if (radius < 0.35 || alpha <= 0.004) return;
  const hard = clamp(hardness, 0, 1);
  const core = hard * 0.9;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, squash);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  gradient.addColorStop(0, rgba(color, alpha));
  if (core > 0.04) gradient.addColorStop(core, rgba(color, alpha));
  const fade = core + (1 - core) * 0.3;
  if (fade < 0.96) gradient.addColorStop(fade, rgba(color, alpha * (0.1 + hard * 0.15)));
  gradient.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stampTexture(ctx, profile, dab) {
  const { x, y, size, hardness, alpha, color, angle, rng } = dab;
  const hard = clamp(hardness, 0, 1);
  switch (profile.texture) {
    case 'pencil': {
      const spread = (1 - hard) * size * 0.42;
      const marks = 2 + Math.round(size / 7);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = color;
      for (let i = 0; i < marks; i++) {
        const ox = (rng() * 2 - 1) * spread;
        const oy = (rng() * 2 - 1) * spread;
        const tilt = angle + (rng() * 2 - 1) * (0.7 * (1.15 - hard));
        const length = size * (0.22 + rng() * 0.38) * (0.55 + hard * 0.5);
        ctx.globalAlpha = alpha * (0.28 + rng() * 0.55) * (0.45 + hard * 0.55);
        ctx.lineWidth = Math.max(0.6, size * (0.04 + (1 - hard) * 0.035));
        ctx.beginPath();
        ctx.moveTo(x + ox - Math.cos(tilt) * length * 0.5, y + oy - Math.sin(tilt) * length * 0.5);
        ctx.lineTo(x + ox + Math.cos(tilt) * length * 0.5, y + oy + Math.sin(tilt) * length * 0.5);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    case 'pen':
      softStamp(ctx, x, y, size / 2 * profile.radiusMul, hard, alpha, color);
      return;
    case 'marker':
      softStamp(ctx, x, y, size / 2 * profile.radiusMul, hard * 0.92, alpha, color, 0.34, -0.5);
      return;
    case 'air':
      softStamp(ctx, x, y, size / 2 * profile.radiusMul, hard * 0.42, alpha, color);
      return;
    case 'chalk': {
      const grains = 7 + Math.round(size / 3);
      ctx.save();
      ctx.fillStyle = color;
      for (let i = 0; i < grains; i++) {
        if (rng() < (1 - hard) * 0.55) continue;
        const ox = (rng() * 2 - 1) * size * 0.48;
        const oy = (rng() * 2 - 1) * size * 0.48;
        const grain = Math.max(0.8, size * (0.05 + rng() * 0.09));
        ctx.globalAlpha = alpha * (0.3 + rng() * 0.65);
        ctx.fillRect(x + ox, y + oy, grain, grain * (0.55 + rng() * 0.7));
      }
      ctx.restore();
      return;
    }
    case 'crayon': {
      const edge = Math.ceil(size * 1.3) + 4;
      const pad = scratchPad(edge);
      const mid = edge / 2;
      const strokes = 3 + Math.round(size / 8);
      pad.ctx.strokeStyle = color;
      pad.ctx.lineCap = 'round';
      for (let i = 0; i < strokes; i++) {
        if (rng() < (1 - hard) * 0.28) continue;
        const offset = (i - (strokes - 1) / 2) * size * 0.09;
        const length = size * (0.35 + rng() * 0.4);
        pad.ctx.globalAlpha = alpha * (0.45 + rng() * 0.5);
        pad.ctx.lineWidth = Math.max(1, size * (0.08 + hard * 0.05));
        pad.ctx.beginPath();
        pad.ctx.moveTo(mid + offset - Math.cos(angle) * length, mid - Math.sin(angle) * length);
        pad.ctx.lineTo(mid + offset + Math.cos(angle) * length * 0.3, mid + Math.sin(angle) * length * 0.3);
        pad.ctx.stroke();
      }
      pad.ctx.globalCompositeOperation = 'destination-out';
      const holes = 4 + Math.round((1 - hard) * 8);
      for (let i = 0; i < holes; i++) {
        pad.ctx.globalAlpha = 0.45 + rng() * 0.5;
        pad.ctx.fillStyle = '#000';
        pad.ctx.fillRect(rng() * edge, rng() * edge, 1 + rng() * 2.2, 1 + rng() * 2.2);
      }
      ctx.drawImage(pad.canvas, 0, 0, edge, edge, x - mid, y - mid, edge, edge);
      return;
    }
    case 'water': {
      const wash = shiftHue(color, (rng() * 2 - 1) * 10);
      const rim = shiftHue(mix(color, '#1c1612', 0.18), (rng() * 2 - 1) * 6);
      softStamp(ctx, x, y, size / 2 * profile.radiusMul, 0.05 + hard * 0.2, alpha * 0.85, wash);
      softStamp(ctx, x + (rng() * 2 - 1) * size * 0.08, y + (rng() * 2 - 1) * size * 0.08, size * 0.28, 0.15, alpha * 0.9, wash);
      if (rng() < 0.45) softStamp(ctx, x + (rng() * 2 - 1) * size * 0.35, y + (rng() * 2 - 1) * size * 0.35, size * 0.18, 0, alpha * 0.7, wash);
      ctx.save();
      ctx.strokeStyle = rim;
      ctx.globalAlpha = alpha * (0.18 + hard * 0.15);
      ctx.lineWidth = Math.max(1, size * 0.04);
      ctx.beginPath();
      ctx.arc(x, y, size * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    case 'ink':
      softStamp(ctx, x, y, Math.max(0.6, size / 2 * profile.radiusMul), 0.2 + hard * 0.78, alpha, color);
      if (rng() < 0.14) {
        const drops = 2 + Math.floor(rng() * 3);
        for (let i = 0; i < drops; i++) {
          const tilt = angle + (rng() * 2 - 1) * 0.8;
          const dist = size * (0.35 + rng() * 0.7);
          softStamp(ctx, x + Math.cos(tilt) * dist, y + Math.sin(tilt) * dist, size * (0.035 + rng() * 0.05), 0.8, alpha * 0.7, color);
        }
      }
      return;
    case 'spray': {
      const dots = Math.round(8 + size * 0.55);
      const radius = size / 2 * profile.radiusMul;
      for (let i = 0; i < dots; i++) {
        const tilt = rng() * Math.PI * 2;
        const dist = Math.sqrt(rng()) * radius;
        const dot = Math.max(0.45, size * (0.012 + (1 - hard) * 0.028) * (0.45 + rng()));
        softStamp(ctx, x + Math.cos(tilt) * dist, y + Math.sin(tilt) * dist, dot, 0.2 + hard * 0.75, alpha * (0.35 + rng() * 0.65), color);
      }
      return;
    }
    case 'charcoal': {
      const edge = Math.ceil(size * profile.radiusMul) + 6;
      const pad = scratchPad(edge);
      const mid = edge / 2;
      softStamp(pad.ctx, mid, mid, size / 2 * profile.radiusMul * 0.92, hard * 0.38, alpha, color);
      pad.ctx.globalCompositeOperation = 'destination-out';
      const grit = 6 + Math.round(size / 6);
      for (let i = 0; i < grit; i++) {
        pad.ctx.globalAlpha = 0.25 + rng() * 0.55;
        pad.ctx.fillStyle = '#000';
        pad.ctx.beginPath();
        pad.ctx.arc(rng() * edge, rng() * edge, 1 + rng() * size * 0.08, 0, Math.PI * 2);
        pad.ctx.fill();
      }
      ctx.drawImage(pad.canvas, 0, 0, edge, edge, x - mid, y - mid, edge, edge);
      return;
    }
    case 'oil': {
      softStamp(ctx, x, y, size * 0.46, 0.15 + hard * 0.35, alpha * 0.7, color);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = color;
      for (let i = -4; i <= 4; i++) {
        const offset = i * size * 0.07;
        const ox = Math.cos(angle + Math.PI / 2) * offset;
        const oy = Math.sin(angle + Math.PI / 2) * offset;
        const length = size * (0.16 + (1 - Math.abs(i) / 5) * 0.12);
        ctx.globalAlpha = alpha * (0.25 + (1 - Math.abs(i) / 5) * 0.55);
        ctx.lineWidth = Math.max(1.1, size * 0.07 * (0.4 + hard * 0.6));
        ctx.beginPath();
        ctx.moveTo(x + ox - Math.cos(angle) * length, y + oy - Math.sin(angle) * length);
        ctx.lineTo(x + ox + Math.cos(angle) * length, y + oy + Math.sin(angle) * length);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    case 'chisel':
      softStamp(ctx, x, y, size / 2 * profile.radiusMul, 0.78 + hard * 0.2, alpha, color, 0.16, Math.PI / 4);
      return;
    default:
      softStamp(ctx, x, y, size / 2, hard, alpha, color);
  }
}

export function profileFor(name) {
  return BRUSH_PROFILES[name] || BRUSH_PROFILES.Pen;
}

export function strokeBrush(ctx, from, to, settings, state) {
  const profile = profileFor(settings.brush);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 0.05) return;
  const speed = clamp(state.speed || 0, 0, 1);
  const pressure = state.pressure || 1;
  const tip = TIP_SCALE[settings.tip] || 1;
  const spacingScale = (settings.spacing || 8) / 8;
  let gap = Math.max(1.2, settings.size * profile.spacing * spacingScale);
  if (distance / gap > 80) gap = distance / 80;
  const angle = Math.atan2(dy, dx);
  const scatter = (profile.scatter + (settings.scatter || 0) / 80) * settings.size;
  let traveled = state.leftover || 0;
  const rng = state.rng || Math.random;
  while (traveled <= distance) {
    const t = traveled / distance;
    const size = Math.max(1, settings.size * tip * pressure * (1 - profile.speedThin * speed));
    const x = from.x + dx * t + (rng() * 2 - 1) * scatter;
    const y = from.y + dy * t + (rng() * 2 - 1) * scatter;
    let color = settings.color;
    if (settings.effect === 'rainbow') color = `hsl(${(state.dist || 0) * 0.65} 90% 62%)`;
    if (settings.jitter) color = shiftHue(color, (rng() * 2 - 1) * settings.jitter);
    if (settings.effect === 'ember') color = mix(color, '#ff4d1a', 0.28 + rng() * 0.45);
    const alpha = clamp((settings.opacity / 100) * (settings.flow / 100) * profile.deposit, 0, 1);
    if (settings.tool === 'eraser') {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      softStamp(ctx, x, y, size * 0.7, settings.hardness / 100, settings.flow / 100, '#ffffff');
      ctx.restore();
    } else if (settings.tool === 'smudge') {
      smudgeStamp(ctx, from, { x, y }, size, settings);
    } else {
      stampTexture(ctx, profile, {
        x, y, size, hardness: settings.hardness / 100, alpha, color, angle, rng
      });
      if (settings.effect === 'glow' || settings.glow) {
        softStamp(ctx, x, y, size * 0.9, 0.02, alpha * 0.25, color);
      }
      if (settings.glow) softStamp(ctx, x, y, size * (0.7 + settings.glow / 40), 0.01, 0.12, color);
      if (settings.effect === 'glitter' && rng() < 0.38) {
        softStamp(ctx, x + (rng() * 2 - 1) * size * 0.45, y + (rng() * 2 - 1) * size * 0.45, Math.max(0.7, size * 0.04), 0.95, Math.min(1, alpha + 0.25), '#fff4d2');
      }
    }
    state.dist = (state.dist || 0) + gap;
    traveled += gap;
  }
  state.leftover = traveled - distance;
}

function smudgeStamp(ctx, from, to, size, settings) {
  const radius = Math.max(2, Math.round(size * 0.55));
  const sx = clamp(Math.round(from.x - radius), 0, ctx.canvas.width - 1);
  const sy = clamp(Math.round(from.y - radius), 0, ctx.canvas.height - 1);
  const width = Math.min(radius * 2, ctx.canvas.width - sx);
  const height = Math.min(radius * 2, ctx.canvas.height - sy);
  if (width < 1 || height < 1) return;
  const sample = ctx.getImageData(sx, sy, width, height);
  const pad = scratchPad(Math.max(width, height));
  pad.ctx.putImageData(sample, 0, 0);
  ctx.save();
  ctx.globalAlpha = clamp(settings.flow / 140, 0.15, 0.85);
  ctx.beginPath();
  ctx.arc(to.x, to.y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(pad.canvas, 0, 0, width, height, to.x - width / 2, to.y - height / 2, width, height);
  ctx.restore();
}

export function previewBrush(canvas, name, color = '#1c1612') {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f4efe4';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const state = { leftover: 0, dist: 0, speed: 0.15, pressure: 1, rng: Math.random };
  const settings = {
    brush: name, tip: 'Round', size: 11, opacity: 100, flow: 90, hardness: 72,
    spacing: 8, scatter: 0, jitter: 0, color, effect: 'none', glow: 0, tool: 'brush'
  };
  strokeBrush(ctx, { x: 4, y: canvas.height * 0.68 }, { x: canvas.width * 0.38, y: 4 }, settings, state);
  strokeBrush(ctx, { x: canvas.width * 0.38, y: 4 }, { x: canvas.width - 4, y: canvas.height * 0.42 }, settings, state);
}
