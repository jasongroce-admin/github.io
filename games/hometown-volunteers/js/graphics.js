// Graphics tiers for the shared town. Low and Medium keep today's textures.
// High and Ultra download only their own KTX2 set.
const KEY = 'hv-gfx-tier';
export const TIERS = ['low', 'medium', 'high', 'ultra'];
export const TIER_INFO = {
  auto: { name: 'Auto', line: 'Recommended. Picks a tier for this computer.' },
  low: { name: 'Low', line: 'Today’s picture, lighter for a basic laptop or phone.' },
  medium: { name: 'Medium', line: 'Today’s picture, with sharper texture filtering.' },
  high: { name: 'High', line: 'New scanned surfaces, mostly 512, with 1K on roads and near walls.' },
  ultra: { name: 'Ultra', line: '1K scans where they read, plus near-surface depth.' }
};

const Q = new URLSearchParams(location.search);

export function gpuInfo() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return { renderer: 'no WebGL', vendor: '' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const vendor = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    return { renderer: String(renderer || ''), vendor: String(vendor || '') };
  } catch {
    return { renderer: '', vendor: '' };
  }
}

export function detectTier(info = gpuInfo()) {
  const r = (info.renderer + ' ' + info.vendor).toLowerCase();
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const mobile = /android|iphone|ipad|mobile|adreno|mali|powervr/.test(r) || matchMedia('(pointer: coarse)').matches;
  const intel = /intel|uhd|iris|hd graphics/.test(r);
  const apu = /radeon graphics|amd radeon\(tm\) graphics|vega \d|renoir|cezanne|raphael/.test(r) && !/rx\s?\d|radeon rx/.test(r);
  const discrete = /rtx|gtx|rx\s?\d|radeon rx|apple m[1-9].*(pro|max|ultra)|apple m[2-9]/.test(r);
  const apple = /apple m/.test(r);
  if (mobile || (intel && mem <= 4) || (apu && mem <= 8 && cores <= 8)) return mem <= 4 || cores <= 4 ? 'low' : 'medium';
  if (intel || apu) return 'medium';
  if (/rtx\s?40|rtx\s?50|rx\s?7|apple m.*(max|ultra)/.test(r) && mem >= 8 && cores >= 8) return 'ultra';
  if (discrete || apple) return 'high';
  if (mem <= 4 || cores <= 4) return 'low';
  return 'medium';
}

export function savedChoice() {
  const q = (Q.get('gfx') || '').toLowerCase();
  if (q === 'auto' || TIERS.includes(q)) return q;
  try { const s = localStorage.getItem(KEY); if (s === 'auto' || TIERS.includes(s)) return s; } catch { }
  return 'auto';
}

export function saveChoice(choice) {
  try { localStorage.setItem(KEY, choice); } catch { }
}

export function resolveTier(choice = savedChoice()) {
  return choice === 'auto' ? detectTier() : choice;
}

export function usesScans(tier) { return tier === 'high' || tier === 'ultra'; }

export function tierLabel(choice, tier, info = gpuInfo()) {
  if (choice !== 'auto') return TIER_INFO[tier].name;
  const gpu = info.renderer.replace(/^ANGLE \(|\)$/g, '').split(',')[0] || 'this computer';
  return `Auto – ${TIER_INFO[tier].name} for your ${gpu}`;
}

export function showToast(text) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.hidden = false;
  t.textContent = text;
  clearTimeout(showToast.tid);
  showToast.tid = setTimeout(() => { t.hidden = true; }, 5200);
}

export function textureFiles(tier) {
  if (!usesScans(tier)) {
    return ['siding', 'shingle', 'brick', 'block', 'metal', 'asphalt', 'gravel', 'grass', 'bark', 'concrete']
      .flatMap(n => [`surfaces/${n}.webp`, `surfaces/${n}_n.webp`]);
  }
  const hero = new Set(['asphalt', 'concrete', 'gravel', 'grass', 'siding', 'brick', 'block']);
  const names = ['siding', 'shingle', 'brick', 'block', 'metal', 'asphalt', 'gravel', 'grass', 'bark', 'concrete'];
  return names.flatMap(n => {
    const size = tier === 'ultra' || hero.has(n) ? '1k' : '512';
    return ['basecolor', 'normal', 'orm', 'height'].map(m => `surfaces/pbr/${size}/${n}/${m}.ktx2`);
  });
}
