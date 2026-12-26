// Starts one service. A service page runs this by itself. The front page can also call start() to open a service in place.
export async function start(role) {
  if (role) { document.body.dataset.service = role; document.body.dataset.here = 1; document.body.innerHTML = '<div id="load"><div><h1>Hometown Volunteers</h1><p id="loadText">Getting the town ready</p><div class="bar"><i id="loadBar"></i></div></div></div>'; }
  try {
    const r = await fetch('shell.html'); if (!r.ok) throw new Error('the page did not load all the way'); document.getElementById('load').insertAdjacentHTML('beforebegin', await r.text());
    await import('./main.js');
  } catch (e) { console.error(e); document.getElementById('loadText').textContent = 'The game could not start: ' + e.message + '. Check your connection and reload.'; }
}
if (document.body.dataset.service) start();
