'use strict';
/* Animated side-view stick figures for each exercise. Each figure moves between pose a and pose b.
   Joints: head, sh (shoulder), el (elbow), ha (hand), hip, kn (knee), an (ankle); kn2/an2 = far leg (optional).
   Props: static SVG (benches, machines) plus moving items tied to joints. */

const FIGS = {
  gobletSquat: {
    a: { head: [100, 26], sh: [100, 38], el: [110, 52], ha: [108, 40], hip: [100, 70], kn: [100, 96], an: [100, 122] },
    b: { head: [98, 48], sh: [92, 60], el: [104, 72], ha: [106, 60], hip: [76, 92], kn: [106, 96], an: [100, 122] },
    db: ['ha'], cue: 'Hips back and down, chest up'
  },
  dbBench: {
    a: { head: [62, 80], sh: [76, 84], el: [78, 66], ha: [78, 48], hip: [124, 84], kn: [148, 86], an: [152, 122] },
    b: { head: [62, 80], sh: [76, 84], el: [94, 90], ha: [82, 72], hip: [124, 84], kn: [148, 86], an: [152, 122] },
    db: ['ha'], props: '<rect x="50" y="90" width="90" height="6" rx="2"/><path d="M60 96v26M130 96v26"/>', cue: 'Lower slowly to the chest, press up'
  },
  cableRow: {
    a: { head: [80, 44], sh: [78, 56], el: [98, 62], ha: [118, 66], hip: [74, 88], kn: [102, 78], an: [126, 86] },
    b: { head: [74, 44], sh: [72, 56], el: [56, 70], ha: [82, 74], hip: [74, 88], kn: [102, 78], an: [126, 86] },
    cable: [[164, 70]], props: '<rect x="56" y="92" width="34" height="6" rx="2"/><path d="M73 98v24M132 74v26M164 40v82"/>', cue: 'Squeeze shoulder blades, sit tall'
  },
  plank: {
    a: { head: [156, 90], sh: [142, 98], el: [142, 120], ha: [162, 120], hip: [100, 102], kn: [74, 108], an: [48, 114] },
    b: { head: [156, 89], sh: [142, 97], el: [142, 120], ha: [162, 120], hip: [100, 100], kn: [74, 107], an: [48, 114] },
    toeDown: true, cue: 'Straight line, brace and hold', speed: 0.5
  },
  rdl: {
    a: { head: [100, 26], sh: [100, 38], el: [100, 56], ha: [101, 72], hip: [100, 70], kn: [101, 96], an: [100, 122] },
    b: { head: [124, 54], sh: [112, 60], el: [112, 80], ha: [112, 100], hip: [80, 72], kn: [96, 97], an: [100, 122] },
    db: ['ha'], cue: 'Push hips back, flat back'
  },
  pulldown: {
    a: { head: [90, 46], sh: [90, 58], el: [93, 38], ha: [95, 20], hip: [90, 90], kn: [116, 88], an: [116, 120] },
    b: { head: [92, 46], sh: [90, 58], el: [84, 76], ha: [98, 62], hip: [90, 90], kn: [116, 88], an: [116, 120] },
    bar: ['ha'], cable: [[95, 2]], props: '<rect x="74" y="94" width="32" height="6" rx="2"/><path d="M90 100v22M108 82h18"/>', cue: 'Pull to upper chest, elbows down'
  },
  shoulderPress: {
    a: { head: [86, 44], sh: [85, 56], el: [96, 70], ha: [94, 52], hip: [85, 88], kn: [110, 90], an: [112, 120] },
    b: { head: [86, 44], sh: [85, 56], el: [92, 38], ha: [92, 18], hip: [85, 88], kn: [110, 90], an: [112, 120] },
    db: ['ha'], props: '<rect x="70" y="92" width="34" height="6" rx="2"/><path d="M72 92V36M86 98v24"/>', cue: 'Press overhead, ribs down'
  },
  birdDog: {
    a: { head: [144, 80], sh: [130, 88], el: [130, 104], ha: [130, 120], hip: [86, 88], kn: [86, 120], an: [60, 120], el2: [128, 104], ha2: [128, 120], kn2: [84, 120], an2: [58, 120] },
    b: { head: [144, 80], sh: [130, 88], el: [149, 85], ha: [168, 82], hip: [86, 88], kn: [62, 89], an: [36, 88], el2: [128, 104], ha2: [128, 120], kn2: [84, 120], an2: [58, 120] },
    cue: 'Reach long, keep hips level'
  },
  legPress: {
    a: { head: [36, 60], sh: [46, 70], el: [58, 90], ha: [70, 100], hip: [72, 96], kn: [88, 72], an: [112, 80] },
    b: { head: [36, 60], sh: [46, 70], el: [58, 90], ha: [70, 100], hip: [72, 96], kn: [100, 82], an: [130, 70] },
    plate: ['an'], props: '<path d="M74 100L38 66M60 102v20M30 122h150"/>', cue: 'Push through the whole foot'
  },
  pushUp: {
    a: { head: [162, 80], sh: [150, 86], el: [150, 103], ha: [150, 120], hip: [100, 99], kn: [75, 107], an: [50, 114] },
    b: { head: [162, 102], sh: [148, 106], el: [134, 112], ha: [150, 120], hip: [100, 110], kn: [75, 113], an: [50, 116] },
    toeDown: true, cue: 'Body straight, chest to the floor'
  },
  bentRow: {
    a: { head: [126, 52], sh: [116, 58], el: [116, 76], ha: [116, 94], hip: [84, 70], kn: [98, 96], an: [100, 122] },
    b: { head: [126, 52], sh: [116, 58], el: [98, 62], ha: [102, 80], hip: [84, 70], kn: [98, 96], an: [100, 122] },
    db: ['ha'], cue: 'Pull to hips, flat back'
  },
  treadmill: {
    a: { head: [100, 22], sh: [99, 34], el: [108, 48], ha: [118, 52], el2: [92, 50], ha2: [86, 62], hip: [98, 66], kn: [108, 88], an: [114, 112], kn2: [92, 90], an2: [80, 110] },
    b: { head: [100, 22], sh: [99, 34], el: [92, 50], ha: [86, 62], el2: [108, 48], ha2: [118, 52], hip: [98, 66], kn: [92, 90], an: [80, 110], kn2: [108, 88], an2: [114, 112] },
    props: '<path d="M44 120L160 108M150 109L160 60h14M160 60l-6 -2"/>', cue: 'Brisk pace: you can talk but not sing', speed: 2.2
  },
  carry: {
    a: { head: [100, 26], sh: [100, 38], el: [100, 55], ha: [100, 72], hip: [100, 70], kn: [108, 96], an: [112, 122], kn2: [94, 96], an2: [86, 122] },
    b: { head: [100, 26], sh: [100, 38], el: [100, 55], ha: [100, 72], hip: [100, 70], kn: [94, 96], an: [86, 122], kn2: [108, 96], an2: [112, 122] },
    db: ['ha'], cue: 'Walk tall, shoulders back'
  }
};

/* Rendered clips (Lucas's Lemo-Opuscar library, ai-film/exercise-demos) in media/<key>.mp4 with a poster JPG.
   The stick-figure poses above are kept as the fallback if a clip is missing. */
const CLIPS = ['gobletSquat', 'dbBench', 'cableRow', 'plank', 'rdl', 'pulldown', 'shoulderPress', 'birdDog', 'legPress', 'pushUp', 'bentRow', 'carry', 'treadmill'];
function figSvg(key) {
  const f = FIGS[key]; if (!f) return '';
  if (CLIPS.includes(key)) {
    return `<video class="clip" src="media/${key}.mp4" poster="media/${key}.jpg" autoplay muted loop playsinline preload="metadata" aria-label="Demo: ${esc(f.cue)}"></video>`;
  }
  return `<svg class="fig" viewBox="20 0 170 130" data-fig="${key}" role="img" aria-label="Animated demo: ${esc(f.cue)}">
    <g class="fig-static">${f.props || ''}<path d="M20 122.5h170"/></g><g class="fig-live"></g></svg>`;
}

function drawFig(svg, t) {
  const f = FIGS[svg.dataset.fig]; if (!f) return;
  const p = {};
  for (const k in f.a) p[k] = [f.a[k][0] + (f.b[k][0] - f.a[k][0]) * t, f.a[k][1] + (f.b[k][1] - f.a[k][1]) * t];
  const L = (a, b) => `M${p[a][0].toFixed(1)} ${p[a][1].toFixed(1)}L${p[b][0].toFixed(1)} ${p[b][1].toFixed(1)}`;
  let back = '';
  if (p.kn2) back += `<path class="far" d="${L('hip', 'kn2')}${L('kn2', 'an2')}${f.toeDown || p.an2[1] === p.kn2[1] ? '' : `M${p.an2[0]} ${p.an2[1]}h9`}"/>`;
  if (p.el2) back += `<path class="far" d="${L('sh', 'el2')}${L('el2', 'ha2')}"/>`;
  const foot = f.toeDown ? `M${p.an[0].toFixed(1)} ${p.an[1].toFixed(1)}l3 7` : `M${p.an[0].toFixed(1)} ${p.an[1].toFixed(1)}h10`;
  let extra = '';
  (f.cable || []).forEach((c) => { extra += `<path class="cable" d="M${p.ha[0].toFixed(1)} ${p.ha[1].toFixed(1)}L${c[0]} ${c[1]}"/>`; });
  (f.db || []).forEach((j) => { extra += `<rect class="db" x="${(p[j][0] - 8).toFixed(1)}" y="${(p[j][1] - 3.5).toFixed(1)}" width="16" height="7" rx="2"/>`; });
  (f.bar || []).forEach((j) => { extra += `<path class="bar" d="M${(p[j][0] - 22).toFixed(1)} ${p[j][1].toFixed(1)}h44"/>`; });
  (f.plate || []).forEach((j) => { extra += `<path class="bar" d="M${(p[j][0] + 3).toFixed(1)} ${(p[j][1] - 16).toFixed(1)}l6 30"/>`; });
  const body = `<path class="limb" d="${L('sh', 'hip')}${L('hip', 'kn')}${L('kn', 'an')}${foot}${L('sh', 'el')}${L('el', 'ha')}"/>
    <circle class="headc" cx="${p.head[0].toFixed(1)}" cy="${p.head[1].toFixed(1)}" r="8"/>`;
  svg.querySelector('.fig-live').innerHTML = back + extra + body;
}

/* One loop animates every figure on screen; it stops when none are visible. */
function animateFigs() {
  const figs = [...document.querySelectorAll('svg.fig')].filter((s) => s.getClientRects().length);
  if (!figs.length) { animateFigs.on = false; return; }
  animateFigs.on = true;
  const now = performance.now() / 1000;
  figs.forEach((svg) => {
    const f = FIGS[svg.dataset.fig];
    const phase = (now * (f.speed || 1) / 3) % 1; // 3 seconds per rep
    drawFig(svg, (1 - Math.cos(phase * 2 * Math.PI)) / 2);
  });
  requestAnimationFrame(animateFigs);
}
function startFigs() {
  document.querySelectorAll('video.clip').forEach((v) => { if (v.getClientRects().length && v.paused) v.play().catch(() => {}); });
  if (!animateFigs.on) requestAnimationFrame(animateFigs);
}
