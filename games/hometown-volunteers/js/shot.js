// Fixed comparison shots. ?shot=street|road|station|snow places a locked camera
// so before and after pictures use the same view, weather and resolution.
import { station } from './station.js';

export const SHOTS = {
  street: {
    name: 'Street with houses and lawns',
    wx: 'clear',
    x: 8.4, z: 33.5, y: 2.35,
    lx: 24.2, ly: 1.7, lz: 24.2,
    fov: 52
  },
  road: {
    name: 'Broad Street asphalt',
    wx: 'clear',
    x: 34.0, z: 9.2, y: 1.85,
    lx: 8.0, ly: 0.45, lz: 1.4,
    fov: 50
  },
  station: {
    name: 'Fire station interior',
    wx: 'clear',
    indoor: true,
    x: -3300 + 6.3, z: -3560 + 10.4, y: 1.68,
    lx: -3300 + 6.2, ly: 1.35, lz: -3560 + 3.2,
    fov: 58
  },
  snow: {
    name: 'Snowy street exterior',
    wx: 'snow',
    x: 8.4, z: 33.5, y: 2.35,
    lx: 24.2, ly: 1.7, lz: 24.2,
    fov: 52
  }
};

const Q0 = new URLSearchParams(location.search);
export const shotId = () => Q0.get('shot');
export const pbrOn = () => Q0.get('pbr') === '1';

export function prepareShotRenderer(G) {
  if (!shotId()) return;
  G.dpr = 1;
  G.renderer.setPixelRatio(1);
  G.renderer.setSize(1920, 1080, false);
  G.renderer.domElement.style.width = '1920px';
  G.renderer.domElement.style.height = '1080px';
  G.cam.aspect = 1920 / 1080;
  G.cam.updateProjectionMatrix();
  G.blur = false;
  document.body.dataset.film = '1';
  document.body.dataset.shot = shotId();
}

export function applyShot(G) {
  const id = shotId(), S = SHOTS[id];
  if (!S) return;
  G.shot = S;
  G.shotLock = true;
  G.wx.set(S.wx);
  if (S.indoor) {
    const R = station(G);
    G.built = G.built || [];
    G.built.push(R);
    G.setRoom(R);
    G.pbrDressRoom?.(R);
    G.me.root.visible = false;
    G.op.root.visible = false;
  } else {
    G.me.root.visible = false;
    G.op.root.visible = false;
  }
  for (const c of G.traffic?.cars || []) { c.dead = true; if (c.o) c.o.visible = false; }
  placeShotCam(G);
  G.shotFrames = 0;
}

export function placeShotCam(G) {
  const S = G.shot; if (!S) return;
  const T = G.town?.terrain;
  const ground = S.indoor ? 0 : (T ? T.h(S.x, S.z) : 0);
  const lookG = S.indoor ? 0 : (T ? T.h(S.lx, S.lz) : 0);
  G.cam.position.set(S.x, ground + S.y, S.z);
  G.cam.lookAt(S.lx, lookG + S.ly, S.lz);
  G.cam.fov = S.fov;
  G.cam.near = S.indoor ? 0.06 : 0.12;
  G.cam.far = S.indoor ? 200 : 6000;
  G.cam.updateProjectionMatrix();
  G.cam.updateMatrixWorld();
}

export function tickShot(G) {
  if (!G.shot) return;
  placeShotCam(G);
  G.shotFrames = (G.shotFrames || 0) + 1;
  if (G.shotFrames === 8) {
    G.shotFrozen = true;
    G.time = 12;
    window.SHOT_READY = true;
    window.SHOT_INFO = {
      id: shotId(),
      pbr: pbrOn(),
      wx: G.wx?.now || G.shot.wx,
      width: G.renderer.domElement.width,
      height: G.renderer.domElement.height,
      cam: G.cam.position.toArray(),
      fov: G.cam.fov
    };
  }
}
