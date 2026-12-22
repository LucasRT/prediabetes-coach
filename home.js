'use strict';
/* Today screen: an overall trend chart and a polar bear that shows how today is going.
   Uses state and helpers from app.js (S, totalsFor, levelOf, sessionOn, isDone, habitCount ...),
   which are all defined by the time these functions are called. */

const LIMIT_KEYS = ['carbs']; // the limits the app tracks (used by app.js too)
const TREND_DAYS = 14;   // days shown in the chart
const HISTORY_DAYS = 90; // days the outlook line is built from
const PROJECT_DAYS = 7;  // days projected forward

/* ---------- daily score ----------
   Food: each limit (now just carbs) scores 1 if under, 0.75 if near, 0 if over.
   Movement: the day's workout done = 1. Without it, walks after meals and sitting breaks give partial credit.
   On rest days the plan asks only for light movement, so it starts at 0.6.
   A past day with nothing logged scores 0.35: unknown, so it nudges the outlook up a little. */
function dayScore(d) {
  const d0 = startOfDay(Date.now()), isToday = d === d0;
  const ate = S.food.some((e) => e.t >= d && e.t < d + DAY);
  const t = totalsFor(d);
  const lv = LIMIT_KEYS.map((k) => levelOf(k, t[k]));
  const over = lv.includes('over');
  const food = (ate || isToday) ? lv.reduce((a, l) => a + (l === 'ok' ? 1 : l === 'near' ? 0.75 : 0), 0) / lv.length : null;
  const ses = sessionOn(d), rest = ses.type === 'rest', done = isDone(d);
  const walks = habitCount('mealwalk', d), breaks = habitCount('breaksit', d);
  const bonus = walks * 0.2 + Math.min(breaks, 4) * 0.05;
  const move = done ? 1 : Math.min(rest ? 1 : 0.6, (rest ? 0.6 : 0) + bonus + (workoutFrac(d) || 0));
  const logged = ate || done || walks > 0 || breaks > 0;
  const score = !logged && !isToday ? 0.35 : ((food === null ? 0.5 : food) + move) / 2;
  return { d, isToday, ate, food, over, foodMet: food !== null && !over, move, moveMet: move >= 1, rest, done, ses, walks, logged, score };
}

/* ---------- outlook ----------
   Not a measurement. A simple running line that drifts down on strong days and up on weak ones,
   so the direction reflects the pattern of the last weeks. */
const drift = (score) => 0.01 * (0.6 - score);
function outlook() {
  const d0 = startOfDay(Date.now());
  const first = Math.max(startOfDay(S.created || Date.now()), d0 - (HISTORY_DAYS - 1) * DAY);
  const days = [];
  let v = 0;
  for (let d = first; d <= d0; d += DAY) {
    const s = dayScore(d);
    v += drift(s.score);
    days.push(Object.assign(s, { v }));
  }
  const recent = days.slice(-7);
  const avg = recent.reduce((a, x) => a + x.score, 0) / recent.length;
  const proj = [];
  for (let i = 1; i <= PROJECT_DAYS; i++) proj.push({ d: d0 + i * DAY, v: v + drift(avg) * i });
  const shown = days.slice(-TREND_DAYS);
  const startV = shown.length > 1 ? shown[0].v - drift(shown[0].score) : 0;
  return { all: days, shown, proj, avg, startV, change: v - startV };
}
const a1cAt = (v) => (S.a1c ? `${(S.a1c + v).toFixed(1)}%` : '');

/* ---------- workout streaks ----------
   Counts workouts done in a row, following the plan. A planned rest day neither breaks the streak nor adds to it.
   Today only counts once its workout is done, and doesn't break the streak before the day is over. */
function workoutStreaks() {
  const d0 = startOfDay(Date.now());
  let current = 0, longest = 0;
  for (let d = planStartDay(); d <= d0; d = addDays(d, 1)) {
    if (isDone(d)) longest = Math.max(longest, ++current);
    else if (d < d0 && sessionOn(d).type !== 'rest') current = 0;
  }
  return { current, longest };
}
/* A comic-book explosion: spikes of uneven length around an ellipse, the same shape every time. */
function burstPath(spikes, rx, ry, inner) {
  const reach = [1, 0.86, 0.95, 0.82, 1, 0.9, 0.84];
  const pts = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? inner : reach[(i / 2) % reach.length];
    pts.push(`${(80 + Math.cos(a) * rx * r).toFixed(1)} ${(70 + Math.sin(a) * ry * r).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}
function streakBurst(kind, n, word, label) {
  const size = n > 999 ? 36 : n > 99 ? 46 : 58;
  return `<div class="burst ${kind}${n ? '' : ' zero'}" role="img" aria-label="${esc(label)}: ${n}">
    <svg viewBox="0 0 160 140" class="burst-svg" aria-hidden="true">
      <g class="burst-back"><path d="${burstPath(14, 78, 68, 0.7)}"/></g>
      <g class="burst-front"><path d="${burstPath(12, 62, 54, 0.74)}"/></g>
      <g class="burst-bits"><circle cx="14" cy="26" r="4"/><circle cx="147" cy="110" r="4.5"/><circle cx="19" cy="117" r="3"/><circle cx="145" cy="24" r="3"/></g>
      <text class="burst-num" x="80" y="72" font-size="${size}" text-anchor="middle" dominant-baseline="central">${n}</text>
      ${n ? `<text class="burst-word" x="80" y="19" text-anchor="middle" transform="rotate(-7 80 19)">${esc(word)}</text>` : ''}
    </svg>
    <span class="burst-label">${esc(label)}</span></div>`;
}
function streakCard() {
  const { current, longest } = workoutStreaks();
  return `<section class="card streaks">
    <div class="streak-pair">${streakBurst('now', current, 'BOOM!', 'Current streak')}${streakBurst('best', longest, 'POW!', 'Longest streak')}</div>
    <p class="streak-note">Workouts in a row. Rest days don't break it.</p>
  </section>`;
}

/* ---------- trend card ---------- */
function trendCard() {
  const o = outlook(), days = o.shown, n = days.length;
  const W = 340, H = 150, padL = 10, padR = 10, top = 22, bot = 16;
  const slots = n + PROJECT_DAYS;
  const step = (W - padL - padR) / Math.max(1, slots - 1);
  const xs = (i) => padL + i * step;
  const vals = [o.startV, ...days.map((x) => x.v), ...o.proj.map((x) => x.v)];
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const span = Math.max(0.08, hi - lo), mid = (lo + hi) / 2;
  lo = mid - span / 2; hi = mid + span / 2;
  const ys = (v) => top + ((hi - v) / (hi - lo)) * (H - top - bot); // drawn like A1C: a falling line is good

  // Smooth path through points (Catmull-Rom to Bezier).
  const smooth = (pts) => pts.map((p, i) => {
    if (i === 0) return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    const p0 = pts[i - 2] || pts[i - 1], p1 = pts[i - 1], p3 = pts[i + 1] || p;
    const c1 = [p1[0] + (p[0] - p0[0]) / 6, p1[1] + (p[1] - p0[1]) / 6];
    const c2 = [p[0] - (p3[0] - p1[0]) / 6, p[1] - (p3[1] - p1[1]) / 6];
    return `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  }).join('');
  const pts = days.map((x, i) => [xs(i), ys(x.v)]);
  if (n === 1) pts.unshift([xs(0) - step * 0.0001, ys(o.startV)]);
  const line = smooth(pts);
  const last = pts[pts.length - 1];
  const area = `${line}L${last[0].toFixed(1)} ${H}L${pts[0][0].toFixed(1)} ${H}Z`;
  const projPts = [last, ...o.proj.map((p, i) => [xs(n + i), ys(p.v)])];
  const projLine = smooth(projPts);
  const projEnd = projPts[projPts.length - 1];

  // Headline.
  const ch = o.change, dn = ch < -0.004, up = ch > 0.004;
  const projDown = drift(o.avg) < 0;
  const head = dn ? 'Trending down' : up ? 'Trending up' : 'Holding steady';
  const arrow = dn ? '↘' : up ? '↗' : '→';
  const msg = dn ? 'Your blood sugar outlook is improving. Keep it going!'
    : up ? 'A few strong days will turn this around. You can do it.'
      : n < 3 ? 'Log food and workouts each day and your trend will take shape.' : 'Stack a few strong days to push it down.';
  const fig = S.a1c ? `<div class="tr-a1c"><b>≈ ${esc(a1cAt(days[n - 1].v))}</b><span>est. A1C</span></div>` : '';

  // Per-day markers: food and movement rows.
  const mark = (x, kind) => {
    if (!x.logged && !x.isToday) return '<i class="mk none"></i>';
    if (kind === 'food') {
      if (x.food === null) return '<i class="mk none"></i>';
      return `<i class="mk ${x.over ? 'miss' : x.food < 1 ? 'part' : 'met'}"></i>`;
    }
    return `<i class="mk ${x.moveMet ? 'met' : x.move > 0 ? 'part' : 'miss'}"></i>`;
  };
  const cols = days.map((x, i) => `<button class="tr-col${x.isToday ? ' today' : ''}" data-act="trendday" data-i="${i}" style="left:${(xs(i) / W * 100).toFixed(2)}%">
      ${mark(x, 'food')}${mark(x, 'move')}<span>${new Date(x.d).toLocaleDateString([], { weekday: 'narrow' })}</span></button>`).join('');
  trendCard.days = days;

  return `<section class="trend">
    <div class="tr-top">
      <div><div class="tr-kicker">Blood sugar outlook</div><div class="tr-head"><span class="tr-arrow ${dn ? 'good' : up ? 'bad' : ''}">${arrow}</span>${head}</div></div>
      ${fig}
    </div>
    <p class="tr-msg">${esc(msg)}</p>
    <div class="tr-plot">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="tr-svg" aria-hidden="true">
        <defs>
          <linearGradient id="trFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        </defs>
        <path d="${area}" fill="url(#trFill)"/>
        <path d="${projLine}" class="tr-proj" vector-effect="non-scaling-stroke"/>
        <path d="${line}" class="tr-line" vector-effect="non-scaling-stroke"/>
      </svg>
      <i class="tr-dot" style="left:${(last[0] / W * 100).toFixed(2)}%;top:${(last[1] / H * 100).toFixed(2)}%"></i>
      <span class="tr-tag${projDown ? ' below' : ''}" style="left:${(projEnd[0] / W * 100).toFixed(2)}%;top:${(projEnd[1] / H * 100).toFixed(2)}%">${projDown ? 'next week ↘' : 'next week'}</span>
    </div>
    <div class="tr-rows"><div class="tr-lbl"><span>Food</span><span>Move</span></div><div class="tr-cols">${cols}</div></div>
    <div class="tr-detail" id="trend-detail">${trendDetail(days[n - 1])}</div>
    <div class="tr-legend"><span><i class="mk met"></i>On target</span><span><i class="mk part"></i>Partly</span><span><i class="mk miss"></i>Missed</span><span><i class="mk none"></i>Not logged</span></div>
    <button class="tr-why" data-act="why-trend">Lower is better · how is this worked out?</button>
  </section>`;
}
function trendDetail(x) {
  const when = x.isToday ? 'Today' : new Date(x.d).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  if (!x.logged && !x.isToday) return `<b>${esc(when)}</b> · nothing logged`;
  const food = x.food === null ? 'food not logged' : x.over ? 'food over a limit' : x.food < 1 ? 'food near a limit' : 'food on target';
  const move = x.done ? 'workout done' : x.rest ? (x.walks ? 'rest day + walks' : 'rest day') : x.move > 0 ? 'some movement' : 'workout missed';
  return `<b>${esc(when)}</b> · ${food} · ${move} · ${Math.round(x.score * 100)}%`;
}
function showTrendWhy() {
  sheet(`<h2>How the outlook works</h2>
    <p>Each day gets a score from your food limits and your movement. Strong days push the line down, weak days push it up, and the dashed part shows where next week heads if you keep up your last 7 days.</p>
    <p>A1C (average blood sugar over about 3 months) falls when people with prediabetes eat better, move more and lose some weight, and that is the direction this line shows. It is <b>not</b> a measurement or a medical prediction. Only a blood test tells you your real A1C.</p>
    ${S.a1c ? `<p>Starting A1C you entered: <b>${S.a1c.toFixed(1)}%</b>. The estimate shifts from there by at most a few tenths over months, and is only a rough guide.</p>` : '<p>You can enter your last A1C result in Settings to see a rough estimate next to the line.</p>'}
    ${sourceLinks(['adaPrevent'])}
    <button class="btn primary" data-act="close">Got it</button>`);
}

/* ---------- polar bear ----------
   Every day starts with a plain bear: no abs, no belly.
   Abs are earned: workout progress (each ticked exercise on strength days, all or nothing on cardio days,
   walks after meals on rest days) and better food choices.
   Eating badly takes them away and then grows a belly: near the carb limit costs 2, over it costs 4. */
const BEAR = { maxAbs: 8, moveAbs: 5, restWalkAbs: 3, goodAbs: 3, near: 2, over: 4, maxBelly: 6 };
function bearState(d) {
  const ses = sessionOn(d), t = totalsFor(d);
  let moveAbs = 0, moveText;
  if (ses.type === 'rest') {
    const walks = habitCount('mealwalk', d);
    moveAbs = Math.min(BEAR.restWalkAbs, walks);
    moveText = walks ? `Rest day, ${walks} walk${walks > 1 ? 's' : ''} after meals` : 'Rest day: each walk after a meal adds an ab';
  } else if (ses.type === 'strength') {
    const items = exItems(ses), n = items.filter((k) => exChecked(d, k)).length;
    moveAbs = Math.round((n / items.length) * BEAR.moveAbs);
    moveText = `${ses.title}: ${n} of ${items.length} done`;
  } else {
    const done = isDone(d);
    moveAbs = done ? BEAR.moveAbs : 0;
    moveText = `${ses.title}: ${done ? 'done' : 'not done yet'}`;
  }
  const good = S.food.filter((e) => e.t >= d && e.t < d + DAY && (getFood(e.f) || {}).good).length;
  const goodAbs = Math.min(BEAR.goodAbs, good);
  const bad = LIMIT_KEYS.map((k) => ({ k, lvl: levelOf(k, t[k]) })).filter((x) => x.lvl !== 'ok');
  const penalty = bad.reduce((a, x) => a + (x.lvl === 'over' ? BEAR.over : BEAR.near), 0);
  const net = moveAbs + goodAbs - penalty;
  return {
    ses, moveAbs, moveText, moveFull: moveAbs >= (ses.type === 'rest' ? BEAR.restWalkAbs : BEAR.moveAbs), good, goodAbs, bad, penalty,
    abs: Math.max(0, Math.min(BEAR.maxAbs, net)), belly: net < 0 ? Math.min(BEAR.maxBelly, -net) : 0
  };
}
function bearSvg(abs, belly) {
  const fat = belly > 0, flex = abs >= 7, happy = abs >= 3, worried = belly >= 3;
  const ink = '#2B2B33', fur = '#FBF8F1', shade = '#E9E2D4';
  const bodyRx = fat ? 46 + belly * 2.5 : 46;
  let tummy = '';
  if (fat) {
    const r = 26 + belly * 4;
    tummy = `<g class="bear-belly"><ellipse cx="110" cy="158" rx="${r.toFixed(1)}" ry="${(r * 0.92).toFixed(1)}" fill="#fff" stroke="${ink}" stroke-width="2.5"/>
      <ellipse cx="${(110 - r * 0.35).toFixed(1)}" cy="${(158 - r * 0.4).toFixed(1)}" rx="${(4 + belly).toFixed(1)}" ry="${(2.5 + belly * 0.4).toFixed(1)}" fill="#F3EEE4" transform="rotate(-30 ${(110 - r * 0.35).toFixed(1)} ${(158 - r * 0.4).toFixed(1)})"/>
      <path d="M106 162q4 5 8 0" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
  } else {
    const rows = Math.max(1, Math.ceil(abs / 2)), h = 13, gap = 3, total = rows * h + (rows - 1) * gap, y0 = 150 - total / 2;
    let pack = '';
    for (let i = 0; i < Math.ceil(abs / 2); i++) {
      const y = y0 + i * (h + gap), w = 15 - i * 0.6, single = i * 2 + 1 === abs;
      pack += single
        ? `<rect x="${(110 - w / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="5" class="ab" style="animation-delay:${i * 80}ms"/>`
        : `<rect x="${(109 - w).toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="5" class="ab" style="animation-delay:${i * 80}ms"/>
           <rect x="111" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="5" class="ab" style="animation-delay:${i * 80 + 40}ms"/>`;
    }
    tummy = `<ellipse cx="110" cy="150" rx="32" ry="${(abs ? total / 2 + 12 : 26).toFixed(1)}" fill="#fff"/><g class="abs">${pack}</g>`;
  }
  const arms = flex
    ? `<path d="M${110 - bodyRx + 6} 128q-26 -6 -30 -32q-2 -14 10 -14q8 0 8 10q0 14 18 20" fill="${fur}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
       <path d="M${110 + bodyRx - 6} 128q26 -6 30 -32q2 -14 -10 -14q-8 0 -8 10q0 14 -18 20" fill="${fur}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
       <path d="M${110 - bodyRx - 12} 106q6 -10 14 -6" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/>
       <path d="M${110 + bodyRx + 12} 106q-6 -10 -14 -6" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="${110 - bodyRx + 2}" cy="148" rx="12" ry="24" fill="${fur}" stroke="${ink}" stroke-width="2.5" transform="rotate(${fat ? 28 : 14} ${110 - bodyRx + 2} 148)"/>
       <ellipse cx="${110 + bodyRx - 2}" cy="148" rx="12" ry="24" fill="${fur}" stroke="${ink}" stroke-width="2.5" transform="rotate(${fat ? -28 : -14} ${110 + bodyRx - 2} 148)"/>`;
  const mouth = happy
    ? `<path d="M103 92q7 8 14 0" stroke="${ink}" stroke-width="2.4" fill="${flex ? '#E46A7B' : 'none'}" stroke-linecap="round"/>`
    : worried ? `<path d="M103 95q3.5 -3 7 0t7 0" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
      : `<path d="M105 93h10" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`;
  const eyes = flex
    ? `<path d="M92 72q5 -6 10 0M118 72q5 -6 10 0" stroke="${ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
    : `<circle cx="97" cy="71" r="4" fill="${ink}"/><circle cx="123" cy="71" r="4" fill="${ink}"/><circle cx="98.4" cy="69.6" r="1.3" fill="#fff"/><circle cx="124.4" cy="69.6" r="1.3" fill="#fff"/>`;
  const sweat = worried ? `<path class="bear-sweat" d="M146 52q5 8 0 11q-5 -3 0 -11z" fill="#8CC8F0" stroke="${ink}" stroke-width="1.5"/>` : '';
  const sparkle = abs >= BEAR.maxAbs ? `<g class="bear-spark" fill="#FFD25E" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round">
      <path d="M38 52l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/><path d="M178 40l3 6 6 3-6 3-3 6-3-6-6-3 6-3z"/><path d="M186 120l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>` : '';
  return `<svg viewBox="0 0 220 220" class="bear${fat ? ' is-fat' : ''}${flex ? ' is-flex' : ''}" role="img" aria-label="Polar bear ${fat ? 'with a big belly' : abs ? `with ${abs} abs` : 'with a plain tummy'}">
    <ellipse cx="110" cy="206" rx="70" ry="9" fill="#D7E9F5"/>
    <g class="bear-body">
      <ellipse cx="88" cy="198" rx="17" ry="10" fill="${fur}" stroke="${ink}" stroke-width="2.5"/>
      <ellipse cx="132" cy="198" rx="17" ry="10" fill="${fur}" stroke="${ink}" stroke-width="2.5"/>
      <g class="bear-squish">
        <ellipse cx="110" cy="152" rx="${bodyRx.toFixed(1)}" ry="${fat ? 50 : 52}" fill="${fur}" stroke="${ink}" stroke-width="2.5"/>
        <g class="bear-tummy">${tummy}</g>
      </g>
      ${arms}
      <g class="bear-head">
      <circle cx="82" cy="46" r="12" fill="${fur}" stroke="${ink}" stroke-width="2.5"/><circle cx="82" cy="46" r="5.5" fill="#F4C7CE"/>
      <circle cx="138" cy="46" r="12" fill="${fur}" stroke="${ink}" stroke-width="2.5"/><circle cx="138" cy="46" r="5.5" fill="#F4C7CE"/>
      <ellipse cx="110" cy="76" rx="38" ry="34" fill="${fur}" stroke="${ink}" stroke-width="2.5"/>
      <ellipse cx="110" cy="88" rx="17" ry="13" fill="${shade}"/>
      <g class="face-day">${eyes}</g>
      <path class="face-rub" d="M91 73q6 -7 12 0M117 73q6 -7 12 0" stroke="${ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <ellipse cx="110" cy="83" rx="6.5" ry="4.5" fill="${ink}"/>
      <g class="face-day">${mouth}</g>
      <path class="face-rub" d="M101 91q9 13 18 0z" fill="#E46A7B" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
      <g class="${happy ? '' : 'face-rub'}"><ellipse cx="86" cy="86" rx="6" ry="3.5" fill="#F7B5C0" opacity="0.8"/><ellipse cx="134" cy="86" rx="6" ry="3.5" fill="#F7B5C0" opacity="0.8"/></g>
      <g class="face-day">${sweat}</g>
      </g>
    </g>
    ${sparkle}
    <g class="bear-fx"></g>
    <ellipse class="bear-hit" cx="110" cy="150" rx="${(bodyRx + 6).toFixed(1)}" ry="56" fill="transparent"/>
  </svg>`;
}
function bearCard() {
  const b = bearState(startOfDay(Date.now()));
  const title = b.belly ? (b.belly >= 4 ? 'Big belly day' : 'Little belly') : !b.abs ? 'No abs yet' : b.abs >= BEAR.maxAbs ? 'Eight-pack! Beast mode' : `${b.abs}-pack`;
  const line = b.belly ? 'Bear ate too many carbs. A workout or a better choice wins the abs back.'
    : !b.abs ? 'Every day starts fresh. Tick off exercises and pick better foods to earn abs.'
      : b.abs >= BEAR.maxAbs ? 'Full eight-pack. Bear is proud of you.'
        : b.abs >= 5 ? 'Looking strong. Keep going for the full eight-pack.'
          : 'Abs are showing. Keep stacking them.';
  const badge = b.belly ? `<div class="abs-badge bad"><b>Belly</b><span>+${b.belly}</span></div>` : `<div class="abs-badge"><b>${b.abs}</b><span>of ${BEAR.maxAbs} abs</span></div>`;
  const row = (cls, text, pts, btn, go) => `<div class="bear-row"><i class="mk ${cls}"></i><span>${esc(text)}</span><em class="${pts.startsWith('−') ? 'neg' : ''}">${esc(pts)}</em>${btn ? `<button class="chip" data-go="${go}">${esc(btn)}</button>` : ''}</div>`;
  const moveCls = b.moveFull ? 'met' : b.moveAbs ? 'part' : 'none';
  const names = { carbs: 'carb' };
  return `<section class="card bear-card">
    <div class="bear-top"><div><div class="bear-kicker">Today's bear</div><div class="bear-title">${esc(title)}</div></div>${badge}</div>
    <div class="bear-stage">${bearSvg(b.abs, b.belly)}</div>
    ${localStorage.getItem('pdc-bear-rubbed') ? '' : '<div class="bear-hint">Psst, rub the bear\'s tummy</div>'}
    <p class="bear-line">${esc(line)}</p>
    ${row(moveCls, b.moveText, `+${b.moveAbs}`, b.moveFull ? '' : b.ses.type === 'rest' ? 'Walk' : 'Go', 'workouts')}
    ${row(b.good ? 'met' : 'none', b.good ? `${b.good} better food choice${b.good > 1 ? 's' : ''}` : 'Log a better food choice', `+${b.goodAbs}`, 'Food', 'food')}
    ${b.bad.map((x) => row('miss', `${x.lvl === 'over' ? 'Over' : 'Near'} the ${names[x.k]} limit`, `−${x.lvl === 'over' ? BEAR.over : BEAR.near}`, '', '')).join('')}
    <button class="bear-why" data-act="why-bear">How the bear works</button>
  </section>`;
}
function showBearWhy() {
  sheet(`<h2>How the bear works</h2>
    <p>Every day the bear starts with a plain tummy: no abs, no belly.</p>
    <p><b>Earn abs by moving.</b> On strength days, tick each exercise as you finish it, and the cardio at the end. The more you tick, the more abs, up to ${BEAR.moveAbs}. Cardio days are all or nothing: mark the workout done for ${BEAR.moveAbs} abs. On rest days, each walk after a meal adds one, up to ${BEAR.restWalkAbs}.</p>
    <p><b>Earn abs by eating well.</b> Each better choice you log adds one, up to ${BEAR.goodAbs}.</p>
    <p><b>Eating badly costs abs.</b> Getting near a daily limit takes away ${BEAR.near}, going over takes away ${BEAR.over}. When the abs run out, the bear grows a belly instead.</p>
    <button class="btn primary" data-act="close">Got it</button>`);
}
function showTrendDay(i) {
  const el = document.getElementById('trend-detail'), x = (trendCard.days || [])[i];
  if (!el || !x) return;
  el.innerHTML = trendDetail(x);
  document.querySelectorAll('.tr-col').forEach((b) => b.classList.toggle('sel', Number(b.dataset.i) === i));
}

/* ---------- belly rub ----------
   Press, drag or rub the bear's tummy. The tummy follows the finger like jelly and springs back with a wobble.
   Rub long enough and the bear giggles: eyes squeeze shut, cheeks blush and little hearts float up. */
const RUB = { k: 240, damp: 8.5, reach: 16, tickleAt: 90 };
const rub = { svg: null, x: 0, y: 0, vx: 0, vy: 0, p: 0, vp: 0, tx: 0, ty: 0, tp: 0, drag: null, tickle: 0, heartAt: 0, raf: 0, last: 0, calmTimer: 0 };
function rubStep(now) {
  const svg = rub.svg;
  if (!svg || !svg.isConnected) { rub.svg = null; rub.raf = 0; return; }
  const dt = Math.min(0.033, (now - (rub.last || now)) / 1000) || 0.016;
  rub.last = now;
  for (const [v, t, vel] of [['x', 'tx', 'vx'], ['y', 'ty', 'vy'], ['p', 'tp', 'vp']]) {
    rub[vel] += (-RUB.k * (rub[v] - rub[t]) - RUB.damp * rub[vel]) * dt;
    rub[v] += rub[vel] * dt;
  }
  rub.tickle = Math.max(0, rub.tickle - (rub.drag ? 25 : 120) * dt);
  const { x, y, p } = rub;
  // The body stays planted at the feet and leans and squashes; the white tummy patch slides further, like a water balloon.
  const sx = 1 + p * 0.06 + Math.abs(x) * 0.002, sy = 1 - p * 0.07 + y * 0.002;
  svg.querySelector('.bear-squish').setAttribute('transform', `translate(110 200) skewX(${(x * 0.9).toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(-110 -200) translate(${(x * 0.25).toFixed(2)} ${(y * 0.15).toFixed(2)})`);
  svg.querySelector('.bear-tummy').setAttribute('transform', `translate(${(x * 0.45).toFixed(2)} ${(y * 0.4 + p * 2).toFixed(2)})`);
  const head = svg.querySelector('.bear-head');
  head.setAttribute('transform', `translate(${(-x * 0.12).toFixed(2)} ${(p * 3 - y * 0.08).toFixed(2)})`);
  const resting = !rub.drag && [x, y, p, rub.vx, rub.vy, rub.vp].every((n) => Math.abs(n) < 0.02);
  if (resting) {
    svg.querySelector('.bear-squish').removeAttribute('transform');
    svg.querySelector('.bear-tummy').removeAttribute('transform');
    head.removeAttribute('transform');
    rub.raf = 0; rub.last = 0;
    return;
  }
  rub.raf = requestAnimationFrame(rubStep);
}
function rubKick() { if (!rub.raf) { rub.last = 0; rub.raf = requestAnimationFrame(rubStep); } }
function rubPoint(e) {
  const r = rub.svg.getBoundingClientRect(), s = 220 / r.width;
  return { x: (e.clientX - r.left) * s, y: (e.clientY - r.top) * s };
}
function rubHeart() {
  const fx = rub.svg.querySelector('.bear-fx');
  const h = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const x = 110 + (Math.random() - 0.5) * 70, y = 120 + Math.random() * 30;
  h.setAttribute('d', `M${x} ${y}c-3-5-11-4-11 2c0 5 6 8 11 13c5-5 11-8 11-13c0-6-8-7-11-2z`);
  h.setAttribute('class', 'bear-heart');
  h.style.setProperty('--dx', `${((Math.random() - 0.5) * 30).toFixed(1)}px`);
  fx.appendChild(h);
  setTimeout(() => h.remove(), 1300);
}
function rubTickled(on) {
  rub.svg.classList.toggle('is-tickled', on);
  if (on && !localStorage.getItem('pdc-bear-rubbed')) {
    localStorage.setItem('pdc-bear-rubbed', '1');
    const hint = rub.svg.closest('.bear-card')?.querySelector('.bear-hint');
    if (hint) { hint.classList.add('gone'); setTimeout(() => hint.remove(), 450); }
  }
}
document.addEventListener('pointerdown', (e) => {
  const hit = e.target.closest && e.target.closest('.bear-hit');
  if (!hit) return;
  e.preventDefault();
  if (rub.svg !== hit.ownerSVGElement) { rub.x = rub.y = rub.p = rub.vx = rub.vy = rub.vp = rub.tickle = 0; }
  rub.svg = hit.ownerSVGElement;
  const pt = rubPoint(e);
  rub.drag = { id: e.pointerId, x0: pt.x, y0: pt.y, lx: pt.x, ly: pt.y };
  rub.tp = 1; rub.tx = rub.ty = 0;
  clearTimeout(rub.calmTimer);
  try { rub.svg.setPointerCapture(e.pointerId); } catch (_) { /* older Safari */ }
  if (navigator.vibrate) navigator.vibrate(8);
  rubKick();
});
document.addEventListener('pointermove', (e) => {
  const d = rub.drag;
  if (!d || e.pointerId !== d.id || !rub.svg) return;
  const pt = rubPoint(e), dx = pt.x - d.x0, dy = pt.y - d.y0, dist = Math.hypot(dx, dy);
  // Rubber band: the further you pull, the harder it resists.
  const pull = dist ? (RUB.reach * Math.tanh(dist / (RUB.reach * 1.6))) / dist : 0;
  rub.tx = dx * pull; rub.ty = dy * pull;
  rub.tickle = Math.min(RUB.tickleAt * 2, rub.tickle + Math.hypot(pt.x - d.lx, pt.y - d.ly));
  d.lx = pt.x; d.ly = pt.y;
  if (rub.tickle >= RUB.tickleAt) {
    if (!rub.svg.classList.contains('is-tickled')) { rubTickled(true); if (navigator.vibrate) navigator.vibrate([10, 40, 10]); }
    const now = performance.now();
    if (now - rub.heartAt > 280) { rub.heartAt = now; rubHeart(); }
  }
  rubKick();
});
function rubEnd(e) {
  const d = rub.drag;
  if (!d || e.pointerId !== d.id) return;
  rub.drag = null;
  rub.tx = rub.ty = rub.tp = 0;
  rub.vp -= 6; // a little boing on release
  if (rub.svg) {
    const svg = rub.svg;
    rub.calmTimer = setTimeout(() => { if (rub.svg === svg) rubTickled(false); }, 1100);
  }
  rubKick();
}
document.addEventListener('pointerup', rubEnd);
document.addEventListener('pointercancel', rubEnd);
// iOS Safari ignores touch-action on SVG shapes, so stop the page scrolling while a finger is on the tummy.
document.addEventListener('touchstart', (e) => { if (e.target.closest && e.target.closest('.bear-hit')) e.preventDefault(); }, { passive: false });
