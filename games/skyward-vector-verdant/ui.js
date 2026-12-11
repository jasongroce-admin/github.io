import { Game, LEVELS, BOMB_DAMAGE, relayShielded } from './core.js?v=campaign1';
import { Renderer } from './visuals.js?v=campaign1';
import { FlightTouch } from './touch.js?v=touch1';

const $ = id => document.getElementById(id);
const canvas = $('gameCanvas');
const overlay = $('gameOverlay');
const content = $('overlayContent');
const STORAGE_KEY = 'skyward-vector-verdant-save-v1';
const mobileQuery=window.matchMedia('(max-width: 700px), (max-width: 950px) and (max-height: 540px), (pointer: coarse)');
const touchQuery=window.matchMedia('(any-pointer: coarse)');
const orientationQuery=window.matchMedia('(orientation: landscape)');
const root=document.documentElement;
let smallWindow=false;
const touchUI=()=>mobileQuery.matches||touchQuery.matches;
const desktopView=()=>!mobileQuery.matches;
const nativeFull=()=>document.fullscreenElement===$('flightDeck');
const mapMode=()=>!desktopView()||!smallWindow||nativeFull();

const pad = (value, length = 6) => String(Math.max(0, Math.floor(Number(value) || 0))).padStart(length, '0');
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
let save = {};
try { save = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch { /* Private browsing can disable storage. */ }
let difficulty = ['relaxed', 'arcade', 'veteran'].includes(save.difficulty) ? save.difficulty : 'arcade';
let unlocked = clamp(Number(save.unlocked) || 0, 0, LEVELS.length - 1);
let bestScore = Math.max(0, Number(save.bestScore) || 0);
// Desktop always starts with manual fire, including saves from older controls.
let autoFire = touchUI() && save.autoFire === true;
let stickSide=save.stickSide==='right'?'right':'left';
root.dataset.stickSide=stickSide;
let soundOn = false;
let audioContext;
const params = new URLSearchParams(location.search);
const sectorPreview = params.get('preview')==='1';
let selectedSector = sectorPreview ? clamp(Math.floor(Number(params.get('sector'))||1)-1,0,LEVELS.length-1):0;
let lastState = '';
let lastLevel = -1;
let toastTimer = 0;
let hudElapsed = 1;
let transitionDelay = 0;
const keys = new Set();
const touch = new FlightTouch();
const mouse = {fire: false, bomb: false};
let mouseMode = 'idle';
let ignoreEscapeUntil = 0;
let pointer = null;
let pointerId = null;

function persist() {
  if (!game.practice&&!game.preview) {
    bestScore = Math.max(bestScore, game.bestScore || 0, game.score || 0);
    unlocked = clamp(Math.max(unlocked, game.unlocked || 0), 0, LEVELS.length - 1);
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({bestScore, unlocked, difficulty, autoFire, stickSide}));
  } catch { /* Play remains available without persistent storage. */ }
}

function tone(frequency, duration, wave = 'triangle', volume = 0.04, endFrequency = frequency, delay = 0) {
  if (!soundOn || !audioContext || audioContext.state !== 'running') return;
  const now = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

function playSound(type, detail = {}) {
  if (!soundOn) return;
  if (type === 'shot') tone(840, .06, 'square', .013, 420);
  else if (type === 'bomb') tone(230, .18, 'sine', .07, 70);
  else if (type === 'shieldImpact') tone(250,.12,'triangle',.035,185);
  else if (type === 'reactorHit') tone(360,.12,'triangle',.055,510);
  else if (type === 'explosion') {tone(detail.boss ? 95 : 160, detail.boss ? .7 : .21, 'sawtooth', detail.boss ? .08 : .032, 25);}
  else if (type === 'hit') {tone(180, .36, 'sawtooth', .06, 35);}
  else if (type === 'pickup' || type === 'extraLife') {tone(520,.13,'sine',.06,780);tone(780,.18,'sine',.045,1040,.1);}
  else if (type === 'sectorClear' || type === 'victory') [440,554,659,880].forEach((note,i) => tone(note,.36,'triangle',.065,note,i*.12));
  else if (type === 'gameover') [330,247,165].forEach((note,i) => tone(note,.4,'triangle',.06,note*.9,i*.19));
}

const game = new Game({difficulty,sector:selectedSector,onEvent(type, detail) {
  playSound(type, detail);
  if(['sectorClear','victory'].includes(type)&&game.explosions.some(e=>e.kind==='boss')){
    transitionDelay=1.15;
    clearInputs();
  }
  if (['sectorClear', 'victory', 'gameover', 'sectorStart', 'extraLife'].includes(type)) {
    persist();
    hudElapsed = 1;
  }
  if (type === 'sectorStart') {
    if (game.practice) { toastTimer=0; $('sectorToast').classList.remove('visible'); return; }
    toastTimer = game.levelIndex===0?3.3:4.0;
    $('sectorToast').innerHTML = `<small>SECTOR ${pad(game.levelIndex + 1, 2)} / ${pad(LEVELS.length, 2)}</small>${escapeHtml(game.level.name.toUpperCase())}${game.levelIndex?'<small class="sector-tip">'+escapeHtml(game.level.tagline)+'</small>':''}`;
    $('sectorToast').classList.add('visible');
  }
}});
game.bestScore = bestScore;
game.unlocked = unlocked;
const renderer = new Renderer(canvas);
window.skyward = Object.freeze({game, renderer});
updateInputHint();

$('autoFire').checked = autoFire;
$('autoFire').addEventListener('change', event => {
  autoFire = event.target.checked;
  persist();
});

const emblem = `<svg class="overlay-emblem" viewBox="0 0 70 80" aria-hidden="true"><path d="M35 2 64 65 43 57 35 70 27 57 6 65Z"/><path class="accent" d="m35 21 9 35-9-6-9 6Z"/><path class="accent" d="m29 66 6 12 6-12-6 5Z"/></svg>`;
function primary(label, action) { return `<button class="primary-button" type="button" data-action="${action}">${label}<span aria-hidden="true">↗</span></button>`; }
function secondary(label, action) { return `<button class="secondary-button" type="button" data-action="${action}">${label}</button>`; }
function resultStats() {
  return `<div class="overlay-stats"><div><strong>${pad(game.stats.airKills, 2)}</strong><span>AIR TARGETS</span></div><div><strong>${pad(game.stats.groundKills, 2)}</strong><span>GROUND TARGETS</span></div><div><strong>${pad(game.lives, 2)}</strong><span>SHIPS LEFT</span></div></div>`;
}

function handSetting() {
  return `<label class="hand-setting">Touch stick side<select id="stickSide"><option value="left"${stickSide==='left'?' selected':''}>Left stick · right weapons</option><option value="right"${stickSide==='right'?' selected':''}>Right stick · left weapons</option></select></label>`;
}
function viewMenu(title=false) {
  const switchView=desktopView()?'<button type="button" class="text-button" data-action="smallWindow">Small Window</button>':'';
  const label=nativeFull()?'Exit full screen':'Full screen';
  return `<div class="menu-links"><button type="button" class="text-button" data-action="sound">${soundOn?'Sound on':'Sound off'}</button><button type="button" class="text-button" data-action="fullscreen">${label}</button>${switchView}${title?'<a href="../">All games</a><a href="../skyward-vector/">Arcade edition</a>':''}</div>`;
}
function updatePlayChrome(){
  const playing=game.state==='playing'&&overlay.hidden;
  $('touchDeck').hidden=!(playing&&touchUI()&&mapMode());
  $('mapPause').hidden=!playing;
  $('mapSmall').hidden=!desktopView()||!playing;
  $('mapTools').hidden=!overlay.hidden;
}
function renderOverlay() {
  const state = game.state;
  const visible = state !== 'playing' && transitionDelay <= 0;
  overlay.hidden = !visible;
  overlay.classList.toggle('title-screen', state === 'title');
  $('pauseButton').disabled = state !== 'playing' && state !== 'paused';
  $('pauseButton').innerHTML = state === 'paused' ? '▶ <span>RESUME</span> <kbd>P</kbd>' : 'Ⅱ <span>PAUSE</span> <kbd>P</kbd>';
  $('mobilePause').hidden = state !== 'playing';
  updatePlayChrome();
  if (!visible) {
    canvas.focus({preventScroll: true});
    return;
  }
  clearInputs();
  let markup = '';
  if (state === 'title') {
    const sectors = LEVELS.slice(0, sectorPreview?LEVELS.length:unlocked + 1).map((level, index) => `<option value="${index}"${index === selectedSector ? ' selected' : ''}>${pad(index+1,2)} · ${escapeHtml(level.name)}</option>`).join('');
    markup = `<div class="overlay-kicker">${sectorPreview?'VERDANT · PRACTICE BUILD':'VERDANT · THREE-SECTOR CAMPAIGN'}</div>${emblem}<h2 class="overlay-title" id="overlayTitle">CLEAR THE SKY.<span>STRIKE BELOW.</span></h2><p class="overlay-intro">${sectorPreview?'Choose any sector to try. These flights do not change campaign progress.':'Fly from the river valley through Copper Canyon and Frostline Pass.'}</p><div class="start-settings"><label for="difficultySelect">FLIGHT DIFFICULTY<select id="difficultySelect"><option value="relaxed"${difficulty==='relaxed'?' selected':''}>Relaxed · 6 ships</option><option value="arcade"${difficulty==='arcade'?' selected':''}>Arcade · 4 ships</option><option value="veteran"${difficulty==='veteran'?' selected':''}>Veteran · 3 ships</option></select></label><label class="sector-choice" for="sectorSelect">STARTING SECTOR<select id="sectorSelect">${sectors}</select></label></div>${handSetting()}${primary('BEGIN FLIGHT', 'start')}${secondary('PRACTICE BOSS', 'practice')}<p class="overlay-note">${touchUI() ? 'Steer with the stick. Tap or hold FIRE and BOMB.' : '<strong>CLICK THE FIELD</strong> to capture the mouse<br>Move mouse to fly · <strong>LEFT</strong> fires · <strong>RIGHT</strong> bombs<br><strong>ESC</strong> releases · Or WASD / arrows, Z / Space, X'}<br>Unlimited fire and bombs · Three sectors</p>${viewMenu(true)}`;
  } else if (state === 'paused') {
    markup = `<div class="overlay-kicker">${game.practice ? 'PRACTICE PAUSED' : 'FLIGHT SUSPENDED'}</div>${emblem}<h2 class="overlay-title" id="overlayTitle">HOLDING<span>POSITION.</span></h2><p class="overlay-intro">Sector ${pad(game.levelIndex + 1,2)} · ${escapeHtml(game.level.name)}<br>Your fleet is waiting for you.</p>${primary('RESUME FLIGHT', 'resume')}${secondary(game.practice?'RESTART PRACTICE':'RETRY THIS SECTOR', 'retry')}<label class="pause-autofire"><input id="pauseAutoFire" type="checkbox"${autoFire ? ' checked' : ''}> Air weapon autofire</label>${handSetting()}${viewMenu()}<button class="text-button" type="button" data-action="menu">RETURN TO FLIGHT MENU</button><p class="overlay-note">${touchUI() ? 'Stick to steer · FIRE for aircraft · BOMB for ground targets.' : 'Click field to capture · Move mouse to fly<br>LEFT fires · RIGHT bombs · ESC releases<br>Keyboard: WASD / arrows, Z / Space, X · P resumes'}</p>`;
  } else if (state === 'sectorClear') {
    const next = LEVELS[game.levelIndex + 1];
    markup = `<div class="overlay-kicker">${escapeHtml(game.level.bossName.toUpperCase())} DOWN</div><h2 class="overlay-title" id="overlayTitle">SECTOR<span>SECURED.</span></h2><p class="overlay-intro">${escapeHtml(game.level.name)} is clear.<br>Fleet bonus: <strong>+${game.lastBonus.toLocaleString()}</strong></p>${resultStats()}<div class="overlay-brief"><strong>UP NEXT · SECTOR ${pad(game.levelIndex+2,2)}</strong>${escapeHtml(next.name)}<br>${escapeHtml(next.tagline)}</div>${primary('NEXT SECTOR', 'next')}${secondary('RETURN TO FLIGHT MENU', 'menu')}<p class="overlay-note">${game.preview?'Preview only. Campaign progress is unchanged.':'Sector unlocked. Lost ships are replenished for the next flight.'}</p>`;
  } else if (game.practice && ['gameover','victory'].includes(state)) {
    const won=state==='victory';
    markup = `<div class="overlay-kicker">FORTRESS PRACTICE</div><h2 class="overlay-title" id="overlayTitle">${won?'FORTRESS<span>DOWN.</span>':'TRY THAT<span>AGAIN.</span>'}</h2><p class="overlay-intro">${won?'Ready for the full approach?':'Line up the gold sight with the reactor ring, then hold Bomb.'}</p>${resultStats()}${primary('PRACTICE AGAIN','practiceAgain')}${secondary('BEGIN FULL FLIGHT','restart')}<button class="text-button" type="button" data-action="menu">RETURN TO FLIGHT MENU</button><p class="overlay-note">Practice does not change your best score or progress.</p>`;
  } else if (state === 'gameover') {
    markup = `<div class="overlay-kicker">SIGNAL LOST</div><h2 class="overlay-title" id="overlayTitle">FLEET<span>DOWN.</span></h2><p class="overlay-intro">Sector ${pad(game.levelIndex+1,2)} · ${escapeHtml(game.level.name)}<br>The mission is still yours to finish.</p><div class="results-score">${pad(game.score)}</div><div class="results-label">FINAL SCORE</div>${resultStats()}${primary('RETRY THIS SECTOR', 'retry')}${secondary('RESTART CAMPAIGN', 'restart')}<button class="text-button" type="button" data-action="menu">RETURN TO FLIGHT MENU</button><p class="overlay-note">Retry restores this sector's starting score and equipment.<br>At least 3 ships on every retry.</p>`;
  } else if (state === 'victory') {
    markup = `<div class="overlay-kicker">TEST FLIGHT COMPLETE</div>${emblem}<h2 class="overlay-title" id="overlayTitle">SKIES<span>RECLAIMED.</span></h2><p class="overlay-intro">The Glacier Relay is down.<br>Frostline Pass is secure.</p><div class="results-score">${pad(game.score)}</div><div class="results-label">FLIGHT SCORE</div>${resultStats()}${primary('FLY AGAIN', 'restart')}${secondary('CHOOSE A SECTOR', 'menu')}<p class="overlay-note">${game.preview?'Preview only. Campaign progress is unchanged.':'Your best Verdant score is saved separately from Arcade.'}</p>`;
  }
  content.innerHTML = markup;
  requestAnimationFrame(() => {
    if (!overlay.hidden) content.querySelector('.primary-button')?.focus({preventScroll:true});
  });
}

content.addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  if (audioContext?.state === 'suspended' && soundOn) audioContext.resume().catch(() => {});
  if (action === 'start' || action === 'practice') {
    difficulty = $('difficultySelect').value;
    selectedSector = clamp(Number($('sectorSelect').value) || 0, 0, sectorPreview?LEVELS.length-1:unlocked);
    game.difficulty = difficulty;
    if(desktopView()&&!smallWindow&&!nativeFull())void enterFullScreen();
    if (action === 'practice') game.startPractice(selectedSector);
    else game.start(selectedSector,{preview:sectorPreview});
    persist();
  } else if (action === 'resume') game.resume();
  else if (action === 'retry') game.retrySector();
  else if (action === 'practiceAgain') game.startPractice(game.levelIndex);
  else if (action === 'next') game.nextSector();
  else if (action === 'restart') game.start(game.practice?game.levelIndex:0,{preview:sectorPreview});
  else if (action === 'fullscreen') { void toggleFullscreen(); return; }
  else if (action === 'smallWindow') { void enterSmallWindow(); return; }
  else if (action === 'sound') { void toggleSound(); return; }
  else if (action === 'menu') { persist(); game.reset(); game.levelIndex=selectedSector; }
  synchronize();
});
content.addEventListener('change', event => {
  if (event.target.id === 'pauseAutoFire') {
    autoFire = event.target.checked;
    $('autoFire').checked = autoFire;
    persist();
  } else if(event.target.id==='stickSide'){
    stickSide=event.target.value==='right'?'right':'left';
    root.dataset.stickSide=stickSide;
    resetTouch();persist();
  } else if (event.target.id === 'difficultySelect') {
    difficulty = event.target.value;
    persist();
  } else if (event.target.id === 'sectorSelect') {
    selectedSector=Number(event.target.value)||0;
    if(game.state==='title'){game.levelIndex=selectedSector;updateSector();}
  }
});

function clearInputs() {
  keys.clear();
  pointer = null;
  pointerId = null;
  resetTouch();
  mouse.fire = false;
  mouse.bomb = false;
  mouseMode = 'idle';
  canvas.style.cursor = '';
  if(document.pointerLockElement===canvas) document.exitPointerLock();
  updateInputHint();

}

function togglePause() {
  if (game.state === 'playing') game.pause();
  else if (game.state === 'paused') game.resume();
  synchronize();
}
$('pauseButton').addEventListener('click', togglePause);
$('mobilePause').addEventListener('click', togglePause);
$('mapPause').addEventListener('click', togglePause);
const interactive = element => element?.closest?.('button, a, input, select, textarea, [contenteditable="true"]');
window.addEventListener('keydown', event => {
  if (!overlay.hidden && event.key === 'Tab') {
    const focusable = [...content.querySelectorAll('button,select,input,a[href]')].filter(el => !el.disabled&&el.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {event.preventDefault();last?.focus();}
    else if (!event.shiftKey && document.activeElement === last) {event.preventDefault();first?.focus();}
    return;
  }
  const key = event.key.toLowerCase();
  if(key==='escape'&&performance.now()<ignoreEscapeUntil){event.preventDefault();return;}
  if (game.state === 'paused' && ['p','escape'].includes(key) && !event.target?.closest?.('select,input,textarea')) {
    event.preventDefault();if(!event.repeat) togglePause();return;
  }
  if (interactive(event.target)) return;
  if (['p','escape'].includes(key)) {event.preventDefault();if (!event.repeat) togglePause();return;}
  if (game.state !== 'playing') return;
  if (['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','z','x',' '].includes(key)) {
    event.preventDefault();
    keys.add(key);
  }
});
window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => {clearInputs();if(game.state === 'playing'){game.pause();synchronize();}});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {clearInputs();if(game.state === 'playing'){game.pause();synchronize();}}
});

function canvasPosition(event) {
  const rect = canvas.getBoundingClientRect();
  const v=renderer.viewport;
  return {x:clamp((event.clientX-rect.left-(v?.x||0))/(v?.scale||rect.width/480),game.flight.left,game.flight.right),y:clamp((event.clientY-rect.top-(v?.y||0))/(v?.scale||rect.height/720),48,700)};
}
canvas.addEventListener('pointerdown', event => {
  // Mouse buttons use mouse events below: pointerdown/up only report the first/last
  // pressed button, so they cannot reliably detect right-click while dragging left.
  if (game.state !== 'playing' || event.pointerType === 'mouse' || (mapMode()&&touchUI())) return;
  event.preventDefault();
  canvas.focus({preventScroll:true});
  canvas.setPointerCapture(event.pointerId);
  pointerId = event.pointerId;
  pointer = canvasPosition(event);
});
canvas.addEventListener('pointermove', event => {
  if (event.pointerId !== pointerId) return;
  event.preventDefault();pointer = canvasPosition(event);
});
const endPointer = event => {if(event.pointerId === pointerId){pointerId=null;pointer=null;}};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('lostpointercapture', endPointer);
canvas.addEventListener('contextmenu', event => event.preventDefault());

function updateInputHint(){
  $('inputHint').textContent = mouseMode==='locked'
    ? 'MOUSE STEERS · LEFT FIRE · RIGHT BOMB · ESC RELEASE'
    : mouseMode==='cursor'
      ? 'MOUSE FOLLOWS · LEFT FIRE · RIGHT BOMB · ESC RELEASE'
      : touchUI() ? 'STICK TO FLY · TAP OR HOLD WEAPONS' : 'CLICK FIELD TO CAPTURE MOUSE · ESC RELEASE';
}
function cursorFallback(){
  if(game.state!=='playing'||mouseMode!=='requesting')return;
  mouseMode='cursor';pointer={x:game.player.x,y:game.player.y};
  canvas.style.cursor='crosshair';updateInputHint();
}
function captureMouse(){
  autoFire=false;$('autoFire').checked=false;persist();
  mouse.fire=false;mouse.bomb=false;
  mouseMode='requesting';pointer={x:game.player.x,y:game.player.y};
  if(!canvas.requestPointerLock){cursorFallback();return;}
  try{
    const request=canvas.requestPointerLock();
    // Older browsers signal completion only with pointerlockchange/error.
    if(request?.catch)request.catch(cursorFallback);
  }catch{cursorFallback();}
}
document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===canvas){
    if(game.state!=='playing'||mouseMode!=='requesting'){
      document.exitPointerLock();return;
    }
    mouseMode='locked';mouse.fire=false;mouse.bomb=false;
    pointer={x:game.player.x,y:game.player.y};updateInputHint();
  }else if(mouseMode==='locked'){
    // Escape can unlock before its keydown is delivered. Do not let that same
    // key immediately resume the pause screen that lock loss just opened.
    ignoreEscapeUntil=performance.now()+250;
    clearInputs();if(game.state==='playing'){game.pause();synchronize();}
  }
});
document.addEventListener('pointerlockerror',cursorFallback);
canvas.addEventListener('mousedown', event => {
  if(game.state !== 'playing' || ![0,2].includes(event.button)) return;
  event.preventDefault();
  canvas.focus({preventScroll:true});
  if(!['locked','cursor'].includes(mouseMode)){
    if(event.button===0&&mouseMode!=='requesting')captureMouse();
    return; // The capture click never fires or drops a bomb.
  }
  if(event.button === 0){
    mouse.fire = true;
    game.fireAir();
  }else{
    mouse.bomb = true;
    game.dropBomb(); // A quick right-click still drops a bomb between animation frames.
  }
});
function releaseMouseButtons(event){
  mouse.fire = mouse.fire && !!(event.buttons & 1);
  mouse.bomb = mouse.bomb && !!(event.buttons & 2);
}
window.addEventListener('mousemove', event => {
  releaseMouseButtons(event);
  if(game.state!=='playing')return;
  if(mouseMode==='locked'&&document.pointerLockElement===canvas){
    const rect=canvas.getBoundingClientRect();
    const target=pointer||game.player;
    pointer={x:clamp(target.x+event.movementX/(renderer.viewport?.scale||rect.width/480),game.flight.left,game.flight.right),y:clamp(target.y+event.movementY/(renderer.viewport?.scale||rect.height/720),155,684)};
  }else if(mouseMode==='cursor'&&event.target===canvas){
    pointer=canvasPosition(event);
  }
});
window.addEventListener('mouseup', releaseMouseButtons);

const stick=$('flightStick');
function resetTouch(){
  touch.clear();
  stick?.classList.remove('engaged');
  stick?.style.setProperty('--jx','0px');
  stick?.style.setProperty('--jy','0px');
  $('touchFire').classList.remove('held');
  $('touchBomb').classList.remove('held');
}
const capture=(element,id)=>{try{element.setPointerCapture(id);}catch{/* A retired pointer need not be captured. */}};
function steer(event){
  if(touch.steer!==event.pointerId)return;
  const r=stick.getBoundingClientRect(),radius=r.width*.36;
  const x=(event.clientX-r.left-r.width/2)/radius,y=(event.clientY-r.top-r.height/2)/radius;
  touch.moveStick(event.pointerId,x,y);
  stick.style.setProperty('--jx',`${touch.x*radius}px`);stick.style.setProperty('--jy',`${touch.y*radius}px`);
}
stick.addEventListener('pointerdown',event=>{
  if(game.state!=='playing'||event.button!==0||!touch.beginStick(event.pointerId))return;
  event.preventDefault();capture(stick,event.pointerId);stick.classList.add('engaged');steer(event);
});
stick.addEventListener('pointermove',steer);
for(const name of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(name,event=>{
  if(!touch.endStick(event.pointerId))return;
  stick.classList.remove('engaged');stick.style.setProperty('--jx','0px');stick.style.setProperty('--jy','0px');
});
stick.addEventListener('contextmenu',event=>event.preventDefault());
for (const [id, type] of [['touchFire','fire'],['touchBomb','bomb']]) {
  const button=$(id);
  button.addEventListener('pointerdown', event => {
    if(game.state!=='playing'||event.button!==0||!touch.press(type,event.pointerId,performance.now()))return;
    event.preventDefault();capture(button,event.pointerId);button.classList.add('held');
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,event=>{
    if(touch.release(type,event.pointerId,name!=='pointerup'))button.classList.remove('held');
  });
  button.addEventListener('click',event=>{
    // Keyboard and assistive-technology activation don't send a pointerdown.
    if(game.state==='playing'&&event.detail===0)touch.tap(type,performance.now());
  });
  button.addEventListener('contextmenu',event=>event.preventDefault());
}

async function toggleSound() {
  soundOn = !soundOn;
  if (soundOn) {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw new Error('Web Audio unavailable');
      if (!audioContext) audioContext = new Audio();
      await audioContext.resume();
      tone(660,.13,'sine',.04,880);
    } catch {soundOn = false;}
  }
  $('soundButton').setAttribute('aria-pressed', String(soundOn));
  $('soundButton').title = soundOn ? 'Turn sound off' : 'Turn sound on';
  $('soundLabel').textContent = soundOn ? 'SOUND ON' : 'SOUND OFF';
  if (game.state==='playing')canvas.focus({preventScroll:true});
  else renderOverlay();
}
$('soundButton').addEventListener('click',toggleSound);
function layout(){
  root.classList.toggle('map-mode',mapMode());
  root.classList.toggle('touch-ui',touchUI());
  const active=nativeFull();
  $('mapExpand').textContent=active?'Exit full screen':'Full screen';
  $('mapExpand').setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen');
  $('fullscreenButton').title='Enter fullscreen';
  canvas.setAttribute('aria-label',touchUI()&&mapMode()?'Skyward Vector playfield. Steer with the flight stick. Tap or hold Fire or Bomb. Open Menu to pause.':'Skyward Vector playfield. Click to capture the mouse. Left fires, right bombs. On the keyboard use arrows or WASD to move, Space to fire, X to bomb, and Escape to pause.');
  const box=$('screenFrame').getBoundingClientRect();
  renderer.setViewport(mapMode()?box.width:0,mapMode()?box.height:0);
  game.setFlightView(renderer.viewport);
  if (pointer) pointer.x=clamp(pointer.x,game.flight.left,game.flight.right);
  updatePlayChrome();
}
function refreshView(){
  layout();
  if(game.state!=='playing')renderOverlay();
  else canvas.focus({preventScroll:true});
}
async function enterFullScreen(){
  smallWindow=false;
  layout();
  try {
    // Called within Begin Flight or Full screen's user gesture. An embedded
    // browser may refuse: the edge-to-edge viewport mode still works.
    if(!nativeFull()&&document.fullscreenEnabled&&$('flightDeck').requestFullscreen)await $('flightDeck').requestFullscreen();
  } catch { /* Keep the full-window map if native fullscreen is unavailable. */ }
  refreshView();
}
async function toggleFullscreen(){
  if(!nativeFull()){await enterFullScreen();return;}
  try{await document.exitFullscreen();}catch{}
  refreshView();
}
async function enterSmallWindow(){
  if(!desktopView())return;
  smallWindow=true;
  try{if(nativeFull())await document.exitFullscreen();}catch{smallWindow=false;}
  refreshView();
}
$('fullscreenButton').addEventListener('click',enterFullScreen);
$('mapExpand').addEventListener('click',toggleFullscreen);
$('mapSmall').addEventListener('click',enterSmallWindow);
document.addEventListener('fullscreenchange',refreshView);
for(const query of [mobileQuery,touchQuery,orientationQuery])query.addEventListener('change',()=>{clearInputs();layout();if(game.state!=='playing')renderOverlay();});
new ResizeObserver(layout).observe($('screenFrame'));
layout();

function updateHud() {
  $('scoreValue').textContent = pad(game.score);
  $('mobileScore').textContent = pad(game.score);
  $('bestValue').textContent = pad(Math.max(bestScore, game.bestScore));
  const ships = Math.max(0, game.lives || 0);
  $('livesValue').textContent = ships > 5 ? `▰ × ${ships}` : (Array(ships).fill('▰').join(' ') || '—');
  $('livesValue').setAttribute('aria-label', `${ships} ships remaining`);
  $('mobileLives').textContent = `▰ × ${ships}`;
  $('mobileLives').setAttribute('aria-label', `${ships} ships remaining`);
  $('weaponValue').textContent = ['MK I','MK II','MK III'][clamp((game.player.weapon || 1)-1,0,2)];
  $('mobileWeapon').textContent = $('weaponValue').textContent;
  $('mobileHud').hidden = !['playing','paused'].includes(game.state);
  const shielded = !!game.player.shield;
  $('shieldIndicator').classList.toggle('active',shielded);
  $('shieldIndicator').lastElementChild.textContent = shielded ? 'SHIELD ONLINE' : 'FLIGHT SYSTEMS READY';
  const progress = clamp(game.time / game.level.duration, 0, 1) * 100;
  $('progressValue').textContent = `${pad(progress,2)}%`;
  $('progressFill').style.width = `${progress}%`;
  const boss = game.boss;
  $('bossHits').textContent = boss ? `${Math.ceil(boss.hp/BOMB_DAMAGE)} HITS LEFT` : 'HULL';
  $('bossStrip').hidden = !boss || game.state !== 'playing';
  if (boss) {
    const r=game.reticle;
    const ready=Math.hypot(r.x-boss.x,r.y+game.level.scrollSpeed*.44-boss.y)<game.reactorRadius;
    const shield=relayShielded(boss,{lead:.44,difficulty:game.difficulty});
    const instruction=shield?'SHIELD UP · WAIT FOR GOLD':ready?'IN RANGE · HOLD BOMB':r.y-boss.y>game.reactorRadius?'MOVE UP · LINE UP THE SIGHT':'LINE UP THE GOLD SIGHT';
    $('bossName').textContent = game.levelIndex?`${game.level.bossName.toUpperCase()} · ${instruction}`:instruction;
    $('bossFill').style.width = `${clamp(boss.hp / boss.maxHp,0,1)*100}%`;
  }
}

function updateSector() {
  const level = game.level;
  $('sectorCounter').textContent = `SECTOR ${pad(game.levelIndex+1,2)} / ${pad(LEVELS.length,2)}`;
  $('sectorLabel').textContent = `SECTOR ${pad(game.levelIndex+1,2)}`;
  $('sectorName').textContent = level.name;
  $('sectorTagline').textContent = level.tagline;
  $('sectorList').innerHTML = LEVELS.map((item,index) => `<li class="${index===game.levelIndex?'current':index<game.levelIndex?'complete':index>unlocked?'locked':''}"${index===game.levelIndex?' aria-current="step"':''}><span>${pad(index+1,2)}</span>${escapeHtml(item.name)}${index<game.levelIndex?'<i aria-label="Complete">✓</i>':''}</li>`).join('');
}

function synchronize() {
  if (game.levelIndex !== lastLevel) {lastLevel=game.levelIndex;updateSector();}
  if (game.state !== lastState) {
    lastState=game.state;
    renderOverlay();
    const status = {title:'STANDBY',playing:'FLIGHT ACTIVE',paused:'HOLDING POSITION',sectorClear:'SECTOR SECURED',gameover:'SIGNAL LOST',victory:'TEST FLIGHT COMPLETE'}[game.state] || 'STANDBY';
    $('screenStatus').textContent = game.practice && game.state==='playing' ? 'PRACTICE' : status;
    document.querySelector('.screen-telemetry').classList.toggle('playing', game.state==='playing');
    updateSector();
    updateHud();
  }
}

let lastTime = 0;
function frame(now) {
  const dt = lastTime ? Math.min(.05,Math.max(0,(now-lastTime)/1000)) : 0;
  lastTime = now;
  const shotsBefore=game.stats.shots,bombsBefore=game.stats.bombs;
  game.update(dt, {
      dx: touch.x + Number(keys.has('arrowright') || keys.has('d')) - Number(keys.has('arrowleft') || keys.has('a')),
      dy: touch.y + Number(keys.has('arrowdown') || keys.has('s')) - Number(keys.has('arrowup') || keys.has('w')),
      fire: autoFire || touch.active('fire',now) || mouse.fire || keys.has('z') || keys.has(' '),
      bomb: touch.active('bomb',now) || mouse.bomb || keys.has('x'),
      pointer,
    });
  if(game.stats.shots>shotsBefore)touch.consume('fire');
  if(game.stats.bombs>bombsBefore)touch.consume('bomb');
  if (transitionDelay>0){transitionDelay=Math.max(0,transitionDelay-dt);if(transitionDelay===0)renderOverlay();}
  if (game.state === 'playing') {
    if (toastTimer > 0) {toastTimer-=dt;if(toastTimer<=0)$('sectorToast').classList.remove('visible');}
  }
  renderer.draw(game, now / 1000);
  synchronize();
  hudElapsed += dt;
  if (hudElapsed >= .08) {updateHud();hudElapsed=0;}
  requestAnimationFrame(frame);
}
synchronize();
requestAnimationFrame(frame);
window.addEventListener('pagehide', persist);
