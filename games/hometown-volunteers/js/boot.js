// Starts one service. A service page runs this by itself. The front page can also call start() to open a service in place.
// The title picture and the menu come first. The town loads behind them, so there is something to look at and choose from right away.
const RANK = { fire: 'Volunteer Fire Department', police: 'Police Department', ems: 'Emergency Medical Service' };
export async function start(role) {
  if (role) { document.body.dataset.service = role; document.body.dataset.here = 1; document.body.className = 'title'; document.body.innerHTML = '<div id="still" aria-hidden="true"></div><div id="load"><p id="loadText">Getting the town ready</p><div class="bar"><i id="loadBar"></i></div></div>'; window.STILLS?.start(role); }
  try {
    let big; globalThis.hvBig = () => big ||= download(); // main.js asks for the big files once the calls are on the menu
    const r = await fetch('shell.html'); if (!r.ok) throw new Error('the page did not load all the way'); document.getElementById('load').insertAdjacentHTML('beforebegin', await r.text());
    document.getElementById('rank').textContent = RANK[document.body.dataset.service]; document.getElementById('menu').hidden = false;
    // Start works before the rest is here: the press is kept, and main.js does it as soon as it can.
    document.getElementById('go').onclick = () => { globalThis.hvGo = true; document.getElementById('load').classList.add('kept'); };
    await import('./main.js');
  } catch (e) { console.error(e); document.getElementById('loadText').textContent = 'The game could not start: ' + e.message + '. Check your connection and reload.'; }
}
// The five big files come first, with a count on screen, so a slow connection looks different from a slow computer.
// After this the browser hands them to the game from its own store.
const PBR = new URLSearchParams(location.search).get('pbr') === '1';
const SURF = PBR
  ? ['siding', 'shingle', 'brick', 'block', 'metal', 'asphalt', 'gravel', 'grass', 'bark', 'concrete', 'plaster', 'snow'].flatMap(n => ['basecolor', 'normal', 'orm', 'height'].map(m => `surfaces/pbr/${n}/${m}.ktx2`)).concat(['surfaces/pbr/sky.hdr'])
  : [...['siding', 'shingle', 'brick', 'block', 'metal', 'asphalt', 'gravel', 'grass', 'bark', 'concrete'].flatMap(n => [`surfaces/${n}.webp`, `surfaces/${n}_n.webp`])];
const BIG = ['people/body.data.json', 'people/wear.data.json', 'data/terrain.json', 'people/motion.data.json', 'data/kennard.json', ...SURF, 'surfaces/leaf.webp', 'surfaces/twig.webp'], SIZE = PBR ? 28e6 : 7.2e6;
async function download() {
  let got = 0; const t0 = performance.now(), say = document.getElementById('loadText'), bar = document.getElementById('loadBar'), show = () => { const k = Math.min(.99, got / SIZE), s = (performance.now() - t0) / 1000; if (s < .6) return; bar.style.width = k * 30 + '%'; say.textContent = (globalThis.G?.wantName ? `${G.wantName} opens when the town is ready. ` : '') + `Downloading the town: ${Math.round(k * 100)}%` + (s > 9 && k < .9 ? '. Your internet looks slow right now. It loads faster next time.' : ''); };
  const tick = setInterval(show, 250); try { await Promise.all(BIG.map(async u => { const r = await fetch(u); if (!r.ok) return; if (!r.body?.getReader) return void await r.arrayBuffer(); const d = r.body.getReader(); for (;;) { const { done, value } = await d.read(); if (done) break; got += value.length; } })); } finally { clearInterval(tick); }
}
if (document.body.dataset.service) start();
