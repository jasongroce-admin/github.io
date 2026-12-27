// Starts one service. A service page runs this by itself. The front page can also call start() to open a service in place.
export async function start(role) {
  if (role) { document.body.dataset.service = role; document.body.dataset.here = 1; document.body.innerHTML = '<div id="load"><div><h1>Hometown Volunteers</h1><p id="loadText">Getting the town ready</p><div class="bar"><i id="loadBar"></i></div></div></div>'; }
  try {
    await download();
    const r = await fetch('shell.html'); if (!r.ok) throw new Error('the page did not load all the way'); document.getElementById('load').insertAdjacentHTML('beforebegin', await r.text());
    await import('./main.js');
  } catch (e) { console.error(e); document.getElementById('loadText').textContent = 'The game could not start: ' + e.message + '. Check your connection and reload.'; }
}
// The five big files come first, with a count on screen, so a slow connection looks different from a slow computer.
// After this the browser hands them to the game from its own store.
const BIG = ['people/body.data.json', 'people/wear.data.json', 'data/terrain.json', 'people/motion.data.json', 'data/kennard.json', ...['siding', 'shingle', 'brick', 'block', 'metal', 'asphalt', 'gravel', 'grass', 'bark', 'concrete'].flatMap(n => [`surfaces/${n}.webp`, `surfaces/${n}_n.webp`]), 'surfaces/leaf.webp', 'surfaces/twig.webp'], SIZE = 7.2e6;
async function download() {
  let got = 0; const t0 = performance.now(), say = document.getElementById('loadText'), bar = document.getElementById('loadBar'), show = () => { const k = Math.min(.99, got / SIZE), s = (performance.now() - t0) / 1000; if (s < .6) return; bar.style.width = k * 30 + '%'; say.textContent = `Downloading the town: ${Math.round(k * 100)}%` + (s > 9 && k < .9 ? '. Your internet looks slow right now. It loads faster next time.' : ''); };
  const tick = setInterval(show, 250); try { await Promise.all(BIG.map(async u => { const r = await fetch(u); if (!r.ok) return; if (!r.body?.getReader) return void await r.arrayBuffer(); const d = r.body.getReader(); for (;;) { const { done, value } = await d.read(); if (done) break; got += value.length; } })); } finally { clearInterval(tick); }
}
if (document.body.dataset.service) start();
