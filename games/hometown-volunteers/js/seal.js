// The Kennard Vol. Fire Department seal, redrawn line by line from the department's own printed one: red ring, KENNARD VFD,
// two crossed axes behind the cross, EST 1924, STATION 17, the five trade signs, and COURAGE COMMITMENT SERVICE.
// Drawn in a 1680 x 1680 space whose circle fills the square, so it stays sharp at any size.
const C = 840, INK = '#1d1412', RED = '#c6202c', GOLD = '#e2a045', TAN = '#d9b98c', CREAM = '#f6f3ea', NAVY = '#17214f', PI = Math.PI;
const BLOCK = '"Arial Black","Archivo Black",Arial,sans-serif', SLAB = '"Rockwell","Times New Roman",Times,serif', PLAIN = 'Arial,Helvetica,sans-serif';

const path = (g, P, close = true) => { g.beginPath(); for (const [i, p] of P.entries()) p.length === 2 ? i ? g.lineTo(...p) : g.moveTo(...p) : p.length === 4 ? g.quadraticCurveTo(...p) : g.bezierCurveTo(...p); if (close) g.closePath(); };
const paint = (g, fill, line, w = 6) => { if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
// Letters: outline first, face on top. Each word is fitted to the room it has on the real seal, whatever font is on hand.
const letter = (g, c, o) => { if (o.line) { g.strokeStyle = o.line; g.lineWidth = o.w; g.strokeText(c, 0, 0); } g.fillStyle = o.fill; g.fillText(c, 0, 0); };
function curved(g, word, r, from, to, o) { // degrees clockwise from straight up, or from straight down when o.low
  g.font = o.font; const L = [...word], W = L.map(c => g.measureText(c).width + (o.gap || 0)), all = W.reduce((a, b) => a + b) - (o.gap || 0), span = (to - from) * PI / 180, sx = span * r / all; let x = 0;
  L.forEach((c, i) => { const w = W[i] - (o.gap || 0), a = from * PI / 180 + (x + w / 2) / all * span; x += W[i]; g.save(); g.translate(C, C); g.rotate(o.low ? -a : a); g.translate(0, o.low ? r : -r); g.scale(sx, 1); letter(g, c, o); g.restore(); });
}
function straight(g, word, x, y, w, o) { g.font = o.font; g.save(); g.translate(x, y); g.scale(w / g.measureText(word).width, 1); letter(g, word, o); g.restore(); }

function axe(g) { // the one whose head is at the upper right
  path(g, [[1152, 462], [1108, 505], [1096, 562], [1000, 676], [1022, 700], [1158, 596], [1232, 505]]); paint(g, '#8a4a3c', INK); path(g, [[C - 12, C - 12 + 30], [C + 190, C - 178], [C + 208, C - 160], [C + 10, C + 38]]); paint(g, '#6d3526');
  path(g, [[668, 1006], [580, 1098], [548, 1150], [438, 1206], [402, 1240, 424, 1272], [470, 1294, 520, 1262], [562, 1196], [604, 1122], [690, 1030]]); paint(g, '#8a4a3c', INK);
  g.lineCap = 'round'; for (const q of [[[1150, 498], [1122, 560], [1050, 650]], [[1186, 506], [1146, 566], [1060, 652]], [[572, 1136], [520, 1210], [468, 1246]], [[590, 1152], [546, 1220]]]) { path(g, q, false); paint(g, null, INK, 7); }
  path(g, [[1230, 362], [1142, 440], [1160, 468], [1262, 516, 1312, 632], [1380, 584, 1418, 512], [1306, 462, 1230, 362]]); paint(g, RED, INK, 8); path(g, [[1312, 632], [1326, 668], [1412, 624, 1452, 532], [1418, 512], [1380, 584, 1312, 632]]); paint(g, '#eceae4', INK, 8);
}
function lobe(g) { // one arm of the cross, pointing up from the middle
  path(g, [[-150, -160], [-250, -262], [-268, -300, -236, -318], [-160, -334, -110, -376], [-56, -406, 0, -406], [56, -406, 110, -376], [160, -334, 236, -318], [268, -300, 250, -262], [150, -160]]); paint(g, RED, GOLD, 24);
}
// ---------- the signs. These are drawn in the close-up space of the middle, 1400 wide, centered on 700, 740 ----------
function hydrant(g) {
  path(g, [[225, 548], [250, 578, 282, 612], [286, 634], [276, 640], [276, 652], [306, 652], [326, 672], [326, 706], [306, 722], [280, 722], [280, 852], [300, 860], [304, 886], [262, 908, 218, 908], [174, 908, 134, 886], [138, 860], [160, 852], [160, 722], [140, 722], [118, 706], [118, 672], [140, 652], [170, 652], [170, 640], [158, 634], [164, 612], [200, 578, 225, 548]]); paint(g, NAVY, '#0b1130', 6);
  for (const x of [192, 220, 248]) { path(g, [[x, 672], [x, 846]], false); paint(g, null, '#4a5a9a', 5); } path(g, [[166, 640], [280, 640]], false); paint(g, null, '#4a5a9a', 5);
}
function ladder(g) {
  g.lineCap = 'round'; const a = [[1088, 492], [1150, 996]], b = [[1160, 484], [1226, 984]], at = (l, t) => [l[0][0] + (l[1][0] - l[0][0]) * t, l[0][1] + (l[1][1] - l[0][1]) * t]; for (let i = 0; i < 10; i++) { path(g, [at(a, .05 + i * .1), at(b, .05 + i * .1)], false); paint(g, null, INK, 9); } for (const l of [a, b]) { path(g, l, false); paint(g, null, INK, 15); }
  path(g, [[1200, 474], [1094, 996]], false); paint(g, null, INK, 13); path(g, [[1190, 520], [1207, 486], [1228, 506]], false); paint(g, null, INK, 11);
}
function mask(g) { // the face of an air pack
  path(g, [[582, 512], [600, 482, 646, 458], [712, 438, 782, 458], [828, 480, 850, 516], [846, 548, 802, 586], [770, 640, 716, 644], [660, 638, 634, 588], [590, 548, 582, 512]]); paint(g, '#b9b9b7', '#37322f', 10);
  for (const [x, y, r] of [[628, 526, -.62], [714, 494, 0], [800, 526, .62]]) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.ellipse(0, 0, 15, 32, 0, 0, 7); g.restore(); paint(g, CREAM, '#37322f', 8); } g.beginPath(); g.arc(714, 588, 35, 0, 7); paint(g, CREAM, '#37322f', 9);
}
function hazard(g) { const s = 59, d = [[0, -1, '#cf2733'], [1, 0, '#f2d02c'], [0, 1, '#ffffff'], [-1, 0, '#6f93cc']]; for (const [x, y, c] of d) { const X = 516 + x * s, Y = 740 + y * s; path(g, [[X, Y - s], [X + s, Y], [X, Y + s], [X - s, Y]]); paint(g, c, INK, 9); } }
function spreader(g) { // the rescue tool: two arms, a yoke and a handle
  for (const s of [-1, 1]) { const X = x => 924 + s * x; path(g, [[X(26), 590], [X(46), 640], [X(42), 752], [X(8), 752], [X(14), 640]]); paint(g, INK); path(g, [[X(26), 650], [X(32), 700], [X(24), 726], [X(20), 690]]); paint(g, CREAM); path(g, [[X(34), 742], [X(62), 752], [X(70), 800], [X(70), 836], [X(52), 836], [X(50), 796], [X(34), 778]]); paint(g, INK); }
  path(g, [[882, 742], [966, 742], [966, 800], [954, 800], [954, 844], [966, 866], [940, 852], [908, 852], [882, 866], [894, 844], [894, 800], [882, 800]]); paint(g, INK); path(g, [[892, 766], [956, 766], [956, 784], [892, 784]]); paint(g, CREAM);
}
function star(g) { // the star of life, with the staff and snake
  g.save(); g.translate(700, 938); g.beginPath(); const P = []; for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = Math.cos(a), s = Math.sin(a), R = (x, y) => [x * c - y * s, x * s + y * c]; P.push(R(-27, -47), R(-27, -104), R(27, -104), R(27, -47)); } path(g, P); paint(g, '#1e62b4', NAVY, 9);
  g.lineCap = 'round'; path(g, [[0, -84], [0, 84]], false); paint(g, null, '#ffffff', 9); g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, y = -58 + t * 122; g.lineTo(Math.sin(t * PI * 3) * (20 - t * 9), y); } paint(g, null, NAVY, 14); g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, y = -58 + t * 122; g.lineTo(Math.sin(t * PI * 3) * (20 - t * 9), y); } paint(g, null, '#ffffff', 7); g.restore();
}

export function seal(g, w) {
  g.save(); g.scale(w / 1680, w / 1680); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.fillStyle = RED; g.fillRect(0, 0, 1680, 1680); g.beginPath(); g.arc(C, C, 834, 0, 7); paint(g, RED, INK, 9); g.beginPath(); g.arc(C, C, 738, 0, 7); paint(g, CREAM, INK, 7);
  axe(g); g.save(); g.translate(2 * C, 0); g.scale(-1, 1); axe(g); g.restore();
  g.save(); g.translate(C, C); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2); lobe(g); g.restore(); } g.restore();
  g.save(); g.lineCap = 'butt'; for (const x of [-1, 1]) for (const y of [-1, 1]) { path(g, [[C + x * 150, C + y * 150], [C + x * 262, C + y * 262]], false); paint(g, null, '#6d3526', 7); } g.restore(); // the handles show between the arms
  g.beginPath(); g.arc(C, C, 214, 0, 7); paint(g, CREAM, GOLD, 24); g.save(); g.lineCap = 'butt'; for (const s of [-1, 1]) { path(g, [[C - 143, C - 143 * s], [C + 143, C + 143 * s]], false); paint(g, null, '#8f6a4a', 4); } g.restore();
  g.save(); g.translate(C, C); g.scale(.643, .643); g.translate(-700, -740); hydrant(g); ladder(g); mask(g); hazard(g); spreader(g); star(g); g.restore();
  const tan = { fill: TAN, line: INK }; curved(g, 'KENNARD', 646, -33.5, 33.5, { ...tan, w: 16, gap: 12, font: `900 122px ${BLOCK}` }); curved(g, 'VFD', 516, -17.5, 17.5, { ...tan, w: 14, gap: 22, font: `900 112px ${BLOCK}` });
  curved(g, 'STATION', 284, -38, 38, { fill: CREAM, line: INK, w: 13, gap: 7, font: `900 70px ${SLAB}` }); straight(g, 'EST', 252, C + 2, 158, { ...tan, w: 13, font: `900 116px ${SLAB}` }); straight(g, '1924', 1424, C + 2, 226, { ...tan, w: 13, font: `900 122px ${SLAB}` }); straight(g, '1', 776, 1172, 62, { fill: '#fff', line: INK, w: 15, font: `900 138px ${SLAB}` }); straight(g, '7', 900, 1172, 88, { fill: '#fff', line: INK, w: 15, font: `900 138px ${SLAB}` });
  const low = { fill: INK, low: true, gap: 5, font: `400 74px ${PLAIN}` }; curved(g, 'COURAGE', 652, -61, -31, low); curved(g, 'COMMITMENT', 652, -21, 21, low); curved(g, 'SERVICE', 652, 31, 57, low);
  g.restore();
}
