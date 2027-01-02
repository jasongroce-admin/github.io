// Starts one service. The menu comes first. The town loads behind it.
import { resolveTier, savedChoice, saveChoice, textureFiles, usesScans } from './graphics.js';

const RANK = { fire: 'Volunteer Fire Department', police: 'Police Department', ems: 'Emergency Medical Service' };
const CORE = ['people/body.data.json', 'people/wear.data.json', 'data/terrain.json', 'people/motion.data.json', 'data/kennard.json', 'surfaces/leaf.webp', 'surfaces/twig.webp'];

export async function start(role) {
  if (role) {
    document.body.dataset.service = role;
    document.body.dataset.here = 1;
    document.body.className = 'title';
    document.body.innerHTML = '<div id="still" aria-hidden="true"></div><div id="load"><div class="loadAnim" aria-hidden="true"><i></i></div><p id="loadText">Getting the town ready</p><div class="bar"><i id="loadBar"></i></div></div>';
    window.STILLS?.start(role);
  }
  try {
    let big;
    globalThis.hvBig = () => big ||= download();
    const r = await fetch('shell.html');
    if (!r.ok) throw new Error('the page did not load all the way');
    document.getElementById('load').insertAdjacentHTML('beforebegin', await r.text());
    document.getElementById('rank').textContent = RANK[document.body.dataset.service];
    document.getElementById('menu').hidden = false;
    document.getElementById('go').onclick = () => {
      globalThis.hvGo = true;
      const load = document.getElementById('load');
      load.classList.add('kept', 'play');
      document.getElementById('loadText').textContent = 'Loading the whole town – please be patient';
    };
    wireStartGraphics();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
    globalThis.hvBig();
    await import('./main.js');
  } catch (e) {
    console.error(e);
    document.getElementById('loadText').textContent = 'The game could not start: ' + e.message + '. Check your connection and reload.';
  }
}

function wireStartGraphics() {
  const sel = document.getElementById('gfxStart');
  if (!sel) return;
  sel.value = savedChoice();
  sel.onchange = () => {
    saveChoice(sel.value);
    globalThis.hvTier = resolveTier(sel.value);
    globalThis.hvTierPicked?.();
  };
}

function tierNow() { return globalThis.hvTier || resolveTier(savedChoice()); }

async function download() {
  const tier = tierNow();
  globalThis.hvTier = tier;
  const files = [...CORE, ...textureFiles(tier)];
  const SIZE = usesScans(tier) ? (tier === 'ultra' ? 28e6 : 22e6) : 7.2e6;
  let got = 0;
  const t0 = performance.now(), say = document.getElementById('loadText'), bar = document.getElementById('loadBar');
  const show = () => {
    const k = Math.min(.99, got / SIZE), s = (performance.now() - t0) / 1000;
    if (bar) bar.style.width = Math.round(k * 100) + '%';
    if (!say) return;
    const load = document.getElementById('load');
    if (load?.classList.contains('play') || load?.classList.contains('kept')) {
      say.textContent = 'Loading the whole town – please be patient';
    } else if (s > .6) {
      say.textContent = `Getting the town ready: ${Math.round(k * 100)}%`;
    }
  };
  const tick = setInterval(show, 250);
  try {
    await Promise.all(files.map(async u => {
      try {
        const r = await fetch(u); if (!r.ok) return;
        if (!r.body?.getReader) return void await r.arrayBuffer();
        const d = r.body.getReader();
        for (;;) { const { done, value } = await d.read(); if (done) break; got += value.length; }
      } catch { /* a missing surface falls through to the game loader */ }
    }));
  } finally { clearInterval(tick); if (bar) bar.style.width = '100%'; }
}

globalThis.hvTierPicked = () => { globalThis.hvBig = null; globalThis.hvBig = () => download(); download(); };
if (document.body.dataset.service) start();
