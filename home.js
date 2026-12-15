'use strict';
/* Today screen: an overall trend chart and a polar bear that shows how today is going.
   Uses state and helpers from app.js (S, totalsFor, levelOf, sessionOn, isDone, habitCount ...),
   which are all defined by the time these functions are called. */

const LIMIT_KEYS = ['sugar', 'drinks', 'refined'];
const TREND_DAYS = 14;   // days shown in the chart
const HISTORY_DAYS = 90; // days the outlook line is built from
const PROJECT_DAYS = 7;  // days projected forward

/* ---------- daily score ----------
   Food: each of the three limits scores 1 if under, 0.75 if near, 0 if over.
   Movement: the day's workout done = 1. Without it, walks after meals and sitting breaks give partial credit.
   On rest days the plan asks only for light movement, so it starts at 0.6.
   A past day with nothing logged scores 0.35: unknown, so it nudges the outlook up a little. */
function dayScore(d) {
  const d0 = startOfDay(Date.now()), isToday = d === d0;
  const ate = S.food.some((e) => e.t >= d && e.t < d + DAY);
  const t = totalsFor(d);
  const lv = LIMIT_KEYS.map((k) => levelOf(k, t[k]));
  const over = lv.includes('over');
  const food = (ate || isToday) ? lv.reduce((a, l) => a + (l === 'ok' ? 1 : l === 'near' ? 0.75 : 0), 0) / 3 : null;
  const ses = sessionOn(d), rest = ses.type === 'rest', done = isDone(d);
  const walks = habitCount('mealwalk', d), breaks = habitCount('breaksit', d);
  const bonus = walks * 0.2 + Math.min(breaks, 4) * 0.05;
  const move = done ? 1 : Math.min(rest ? 1 : 0.6, (rest ? 0.6 : 0) + bonus);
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
function streak(days) {
  let n = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    const x = days[i];
    if (x.score >= 0.8) n++;
    else if (x.isToday) continue; // today isn't over yet
    else break;
  }
  return n;
}
const a1cAt = (v) => (S.a1c ? `${(S.a1c + v).toFixed(1)}%` : '');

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
  const st = streak(days);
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
    <p class="tr-msg">${esc(msg)}${st >= 2 ? ` <b class="tr-streak">🔥 ${st}-day streak</b>` : ''}</p>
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
   Abs appear in pairs as the day's score rises (up to 8); below 35% the bear has a big round belly. */
function bearSvg(score) {
  const fat = score < 0.35;
  const pairs = fat ? 0 : Math.max(1, Math.min(4, Math.round(score * 4)));
  const flex = score >= 0.85, happy = score >= 0.5;
  const ink = '#2B2B33', fur = '#FBF8F1', shade = '#E9E2D4';
  const bodyRx = fat ? 58 : 46;
  let belly = '';
  if (fat) {
    const r = 40 + (0.35 - score) * 30;
    belly = `<g class="bear-belly"><ellipse cx="110" cy="158" rx="${r.toFixed(1)}" ry="${(r * 0.92).toFixed(1)}" fill="#fff" stroke="${ink}" stroke-width="2.5"/>
      <ellipse cx="${(110 - r * 0.35).toFixed(1)}" cy="${(158 - r * 0.4).toFixed(1)}" rx="9" ry="5" fill="#fff" opacity="0.9" transform="rotate(-30 ${(110 - r * 0.35).toFixed(1)} ${(158 - r * 0.4).toFixed(1)})"/>
      <path d="M106 162q4 5 8 0" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
  } else {
    const rows = pairs, h = 13, gap = 3, total = rows * h + (rows - 1) * gap, y0 = 150 - total / 2;
    let abs = '';
    for (let i = 0; i < rows; i++) {
      const y = y0 + i * (h + gap), w = 15 - i * 0.6;
      abs += `<rect x="${(109 - w).toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="5" class="ab" style="animation-delay:${i * 80}ms"/>
        <rect x="111" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="5" class="ab" style="animation-delay:${i * 80 + 40}ms"/>`;
    }
    belly = `<ellipse cx="110" cy="150" rx="32" ry="${(total / 2 + 12).toFixed(1)}" fill="#fff"/><g class="abs">${abs}</g>`;
  }
  const arms = flex
    ? `<path d="M${110 - bodyRx + 6} 128q-26 -6 -30 -32q-2 -14 10 -14q8 0 8 10q0 14 18 20" fill="${fur}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
       <path d="M${110 + bodyRx - 6} 128q26 -6 30 -32q2 -14 -10 -14q-8 0 -8 10q0 14 -18 20" fill="${fur}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
       <path d="M${110 - bodyRx - 12} 106q6 -10 14 -6" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/>
       <path d="M${110 + bodyRx + 12} 106q-6 -10 -14 -6" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="${110 - bodyRx + 2}" cy="${fat ? 150 : 148}" rx="12" ry="24" fill="${fur}" stroke="${ink}" stroke-width="2.5" transform="rotate(${fat ? 28 : 14} ${110 - bodyRx + 2} 148)"/>
       <ellipse cx="${110 + bodyRx - 2}" cy="${fat ? 150 : 148}" rx="12" ry="24" fill="${fur}" stroke="${ink}" stroke-width="2.5" transform="rotate(${fat ? -28 : -14} ${110 + bodyRx - 2} 148)"/>`;
  const mouth = happy
    ? `<path d="M103 92q7 8 14 0" stroke="${ink}" stroke-width="2.4" fill="${flex ? '#E46A7B' : 'none'}" stroke-linecap="round"/>`
    : `<path d="M103 95q3.5 -3 7 0t7 0" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const eyes = flex
    ? `<path d="M92 72q5 -6 10 0M118 72q5 -6 10 0" stroke="${ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
    : `<circle cx="97" cy="71" r="4" fill="${ink}"/><circle cx="123" cy="71" r="4" fill="${ink}"/><circle cx="98.4" cy="69.6" r="1.3" fill="#fff"/><circle cx="124.4" cy="69.6" r="1.3" fill="#fff"/>`;
  const sweat = fat ? `<path class="bear-sweat" d="M146 52q5 8 0 11q-5 -3 0 -11z" fill="#8CC8F0" stroke="${ink}" stroke-width="1.5"/>` : '';
  const sparkle = score >= 0.99 ? `<g class="bear-spark" fill="#FFD25E" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round">
      <path d="M38 52l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/><path d="M178 40l3 6 6 3-6 3-3 6-3-6-6-3 6-3z"/><path d="M186 120l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>` : '';
  return `<svg viewBox="0 0 220 220" class="bear${fat ? ' is-fat' : ''}${flex ? ' is-flex' : ''}" role="img" aria-label="Polar bear ${fat ? 'with a big belly' : `with ${pairs * 2} abs`}">
    <ellipse cx="110" cy="206" rx="70" ry="9" fill="#D7E9F5"/>
    <g class="bear-body">
      <ellipse cx="88" cy="198" rx="17" ry="10" fill="${fur}" stroke="${ink}" stroke-width="2.5"/>
      <ellipse cx="132" cy="198" rx="17" ry="10" fill="${fur}" stroke="${ink}" stroke-width="2.5"/>
      <ellipse cx="110" cy="152" rx="${bodyRx}" ry="${fat ? 50 : 52}" fill="${fur}" stroke="${ink}" stroke-width="2.5"/>
      ${belly}
      ${arms}
      <circle cx="82" cy="46" r="12" fill="${fur}" stroke="${ink}" stroke-width="2.5"/><circle cx="82" cy="46" r="5.5" fill="#F4C7CE"/>
      <circle cx="138" cy="46" r="12" fill="${fur}" stroke="${ink}" stroke-width="2.5"/><circle cx="138" cy="46" r="5.5" fill="#F4C7CE"/>
      <ellipse cx="110" cy="76" rx="38" ry="34" fill="${fur}" stroke="${ink}" stroke-width="2.5"/>
      <ellipse cx="110" cy="88" rx="17" ry="13" fill="${shade}"/>
      ${eyes}
      <ellipse cx="110" cy="83" rx="6.5" ry="4.5" fill="${ink}"/>
      ${mouth}
      ${happy ? '<ellipse cx="86" cy="86" rx="6" ry="3.5" fill="#F7B5C0" opacity="0.8"/><ellipse cx="134" cy="86" rx="6" ry="3.5" fill="#F7B5C0" opacity="0.8"/>' : ''}
      ${sweat}
    </g>
    ${sparkle}
  </svg>`;
}
function bearCard() {
  const x = dayScore(startOfDay(Date.now())), pct = Math.round(x.score * 100);
  const fat = x.score < 0.35, abs = fat ? 0 : Math.max(1, Math.min(4, Math.round(x.score * 4))) * 2;
  const title = fat ? 'Big belly day' : abs === 8 ? 'Eight-pack! Beast mode' : `${abs}-pack`;
  const line = fat ? 'Bear needs you. A walk or a workout gets the abs back.'
    : abs === 8 ? "You did it all today. Bear is proud of you."
      : abs >= 6 ? 'So close. One more push for the full eight-pack.'
        : 'Good start. Keep going to carve more abs.';
  const food = x.over ? ['miss', 'Over a food limit today', 'See food']
    : x.food < 1 ? ['part', 'Getting close on a food limit', 'See food']
      : ['met', x.ate ? 'Food on target so far' : 'No limits crossed yet', 'Log food'];
  const move = x.done ? ['met', `${x.ses.title}: done`, 'View']
    : x.rest ? [x.move >= 1 ? 'met' : 'part', x.walks ? `Rest day, ${x.walks} walk${x.walks > 1 ? 's' : ''} after meals` : 'Rest day: a walk after a meal helps', 'Habits']
      : [x.move > 0 ? 'part' : 'miss', `${x.ses.title}: not done yet`, 'Start'];
  const row = ([cls, text, btn], go) => `<div class="bear-row"><i class="mk ${cls}"></i><span>${esc(text)}</span><button class="chip" data-go="${go}">${esc(btn)}</button></div>`;
  return `<section class="card bear-card">
    <div class="bear-top"><div><div class="bear-kicker">Today's bear</div><div class="bear-title">${esc(title)}</div></div>
      <div class="ring" style="--p:${pct}"><b>${pct}%</b></div></div>
    <div class="bear-stage">${bearSvg(x.score)}</div>
    <p class="bear-line">${esc(line)}</p>
    ${row(food, 'food')}${row(move, 'workouts')}
  </section>`;
}
function showTrendDay(i) {
  const el = document.getElementById('trend-detail'), x = (trendCard.days || [])[i];
  if (!el || !x) return;
  el.innerHTML = trendDetail(x);
  document.querySelectorAll('.tr-col').forEach((b) => b.classList.toggle('sel', Number(b.dataset.i) === i));
}
