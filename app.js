'use strict';
/* Prediabetes Coach: guided food limits, a gym plan and habits, with sourced reading.
   Everything is stored on this device in localStorage. Educational only, not medical advice.
   Guidance content (limits, foods, sources) lives in data.js. */

const APP_VERSION = '2026-12-22.2';
const STORE_KEY = 'pdc.v1';
const SCREENS = ['today', 'food', 'workouts', 'learn'];
const DAY = 86400000;
const WARN_AT = 0.8;

/* ---------- state ---------- */
function fresh() { return { version: 1, created: Date.now(), acceptedNotice: false, sex: null, planStart: null, food: [], custom: [], workouts: [], habits: [], ex: [], lifts: [], holds: [] }; }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && s.version === 1) return Object.assign(fresh(), s);
  } catch (e) { /* fall through to a fresh start */ }
  return fresh();
}
let S = load();
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
const getFood = (id) => FOOD[id] || S.custom.find((c) => c.id === id);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- helpers ---------- */
const $ = (sel) => document.querySelector(sel);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M19 12l2-1-1-3-2 .2-1.2-1.2.2-2-3-1-1 2h-2l-1-2-3 1 .2 2L6 7.2 4 7 3 10l2 1v2l-2 1 1 3 2-.2 1.2 1.2-.2 2 3 1 1-2h2l1 2 3-1-.2-2 1.2-1.2 2 .2 1-3-2-1z"/></svg>';
function toast(msg, action) {
  const t = $('#toast');
  t.innerHTML = esc(msg) + (action ? ` <button class="toast-act" data-act="${action.act}" data-id="${esc(action.id)}">${esc(action.label)}</button>` : '');
  t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 4000);
}
function sheet(html) {
  const w = $('#sheet');
  if (!html) { w.hidden = true; w.innerHTML = ''; return; }
  w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; w.hidden = false;
}
const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const todayLabel = () => new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
const timeLabel = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const sourceLinks = (keys) => `<div class="sources"><div class="sources-h">Sources</div>${keys.map((k) => {
  const s = SOURCES[k];
  return `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}<span>${esc(s.org)}</span></a>`;
}).join('')}</div>`;

/* ---------- food math ---------- */
/* Each logged entry counts its food's carbs, unless grams were changed when it was logged:
   e.c = carbs typed in, e.s = added sugar chosen (sweetness buttons). Older entries may have only e.s,
   from when the app counted sugar; then the sugar part of the carbs is swapped for it. */
const baseCarbs = (f) => (f.carbs != null ? f.carbs : (f.sugar || 0) + (f.refined || 0) * 15); // older custom foods: 1 refined serving ≈ 15 g
function carbsOf(e, f) {
  if (e.c != null) return e.c;
  if (e.s != null) return Math.max(0, baseCarbs(f) - (f.sugar || 0) + e.s);
  return baseCarbs(f);
}
/* Added sugar within an entry: the chosen amount, else the food's sugar scaled with any carb change. */
function sugarOf(e, f) {
  if (e.s != null) return e.s;
  const s = f.sugar || 0, b = baseCarbs(f);
  return e.c != null && b ? Math.round((s * e.c) / b) : s;
}
function totalsFor(dayStart) {
  const t = { carbs: 0, sugar: 0, good: 0 };
  for (const e of S.food) {
    if (e.t < dayStart || e.t >= dayStart + DAY) continue;
    const f = getFood(e.f); if (!f) continue;
    t.carbs += carbsOf(e, f); t.sugar += sugarOf(e, f); if (f.good) t.good += 1;
  }
  return t;
}
const limitOf = (k) => LIMITS[k].amount(S.sex);
/* 'ok', 'near' or 'over'. */
function levelOf(k, v) {
  const lim = limitOf(k);
  if (v > lim) return 'over';
  if (v >= lim * WARN_AT) return 'near';
  return 'ok';
}
const fmt = (k, v) => `${Math.round(v)} g`;
function meter(k, v, past) {
  const L = LIMITS[k], lim = limitOf(k), lvl = levelOf(k, v);
  const pct = Math.min(100, (v / lim) * 100);
  return `<button class="meter ${lvl}" data-act="why" data-k="${k}">
    <div class="meter-top"><span>${esc(L.label)}</span><span>${esc(`${fmt(k, v)} of ${fmt(k, lim)}`)}</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div></button>`;
}
const sugarLine = (t, past) => `<p class="sugar-line ${t.sugar > SUGAR_GUIDE(S.sex) ? 'over' : ''}">Added sugar ${past ? 'that day' : 'today'}: <b>${Math.round(t.sugar)} g</b> <span>(counted in carbs; AHA advises under ${SUGAR_GUIDE(S.sex)} g)</span></p>`;
const meters = (t, past) => `<div class="meters">${meter('carbs', t.carbs, past)}${sugarLine(t, past)}</div>`;

function weekChart(endDay) {
  const d0 = endDay || startOfDay(Date.now()), lim = limitOf('carbs');
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = addDays(d0, -i); days.push({ d, v: totalsFor(d).carbs }); }
  const max = Math.max(lim * 1.5, ...days.map((x) => x.v));
  const bars = days.map((x) => {
    const lvl = levelOf('carbs', x.v);
    return `<div class="wk-col"><div class="wk-bar ${lvl}" style="height:${Math.round((x.v / max) * 100)}px" title="${x.v} g"></div>
      <span>${new Date(x.d).toLocaleDateString([], { weekday: 'narrow' })}</span></div>`;
  }).join('');
  return `<div class="card"><h2>Carbs, ${d0 === startOfDay(Date.now()) ? 'last 7 days' : `7 days to ${esc(shortDate(d0))}`}</h2>
    <div class="wk"><div class="wk-line" style="bottom:${22 + Math.round((lim / max) * 100)}px"></div>${bars}</div>
    <p class="small">Dashed line: your daily limit of ${lim} g.</p></div>`;
}

/* ---------- logging and alerts ---------- */
const MEAL_WINDOW = 90 * 60000; // entries within 90 minutes count as one meal
function logFood(id, carbs, sugar) {
  const f = getFood(id); if (!f) return;
  const d0 = startOfDay(Date.now());
  const before = totalsFor(d0);
  const entry = { id: uid(), t: Date.now(), f: id };
  if (sugar != null && f.levels && sugar !== (f.sugar || 0)) entry.s = sugar;
  if (carbs != null && carbs !== carbsOf(entry, f)) entry.c = carbs;
  S.food.push(entry); save();
  const after = totalsFor(d0);
  render();

  // Alert when this entry moved the day into a worse level.
  const rank = { ok: 0, near: 1, over: 2 };
  let hit = null;
  for (const k of LIMIT_KEYS) {
    const a = levelOf(k, before[k]), b = levelOf(k, after[k]);
    if (rank[b] > rank[a] && (!hit || rank[b] > rank[hit.lvl])) hit = { k, lvl: b };
  }
  if (hit) return showAlert(f, hit.k, hit.lvl, after);
  const mealMax = LIMITS.carbs.meal(S.sex);
  const meal = S.food.filter((e) => e.t > entry.t - MEAL_WINDOW && getFood(e.f)).reduce((n, e) => n + carbsOf(e, getFood(e.f)), 0);
  const note = meal > mealMax ? ` This meal is about ${Math.round(meal)} g of carbs, over the ~${mealMax} g per meal guide.` : '';
  if (f.good && !note) return toast(`Logged ${f.label.toLowerCase()}. Good choice.`, { act: 'undo', id: entry.id, label: 'Undo' });
  toast(`Logged ${f.label.toLowerCase()}.${note}`, { act: 'undo', id: entry.id, label: 'Undo' });
}
function showAlert(f, k, lvl, t) {
  const L = LIMITS[k], lim = limitOf(k);
  const title = lvl === 'over' ? `Over today's ${L.label.toLowerCase()} limit` : `Getting close on ${L.label.toLowerCase()}`;
  const status = `${fmt(k, t[k])} of ${fmt(k, lim)} today.`;
  const swap = f.swap && FOOD[f.swap] ? `<div class="swap"><b>Next time, try:</b> ${esc(FOOD[f.swap].label)} (${esc(FOOD[f.swap].serving)})</div>` : '';
  sheet(`<span class="pill ${lvl}">${lvl === 'over' ? 'Over limit' : 'Near limit'}</span>
    <h2>${esc(title)}</h2>
    <p><b>${esc(status)}</b> ${lvl === 'over' ? 'One day over is not a failure. What matters is the pattern across the week.' : 'Consider sticking to better choices for the rest of today.'}</p>
    <p>${esc(L.why(S.sex))}</p>
    ${f.note ? `<p>${esc(f.note)}</p>` : ''}
    ${swap}
    ${sourceLinks(L.sources)}
    <button class="btn primary" data-act="close">Got it</button>`);
}
function showWhy(k) {
  const L = LIMITS[k];
  sheet(`<h2>${esc(L.label)}</h2><p>${esc(L.why(S.sex))}</p>${sourceLinks(L.sources)}<button class="btn primary" data-act="close">Done</button>`);
}


/* ---------- workouts and habits ---------- */
const ui = { day: null, foodDay: null, foodTab: 'add', q: '', cal: { workouts: { open: false, at: null }, food: { open: false, at: null } } };
/* Calendar-safe day math (a plain 24h step drifts across daylight saving changes). */
const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); d.setHours(0, 0, 0, 0); return d.getTime(); };
const weekStartOf = (t) => addDays(t, -new Date(t).getDay());
const monthStartOf = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
const shortDate = (t) => new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });
/* The plan starts on the first day the app was used (or the first workout logged, if earlier).
   Weeks follow the calendar (Sunday to Saturday), the same weeks the calendar shows. */
function planStartDay() {
  const c = [S.planStart, S.created && startOfDay(S.created), ...S.workouts.map((w) => w.d)].filter(Boolean);
  return c.length ? Math.min(...c) : startOfDay(Date.now());
}
function planWeek() {
  const weeks = Math.round((weekStartOf(Date.now()) - weekStartOf(planStartDay())) / (7 * DAY));
  return Math.max(0, weeks) + 1;
}
const phaseOf = (w) => PHASES.find((p) => w >= p.from && w <= p.to) || PHASES[PHASES.length - 1];
const weekStart = () => weekStartOf(Date.now());
const sessionOn = (dayStart) => SESSIONS[WEEK[new Date(dayStart).getDay()]];
const sessionKeyOn = (dayStart) => WEEK[new Date(dayStart).getDay()];
const isDone = (dayStart) => S.workouts.some((w) => w.d === dayStart);
/* Strength days are a checklist: each exercise plus the cardio finisher. Cardio days are all or nothing. */
const exItems = (ses) => (ses.type === 'strength' ? [...ses.exercises, 'finisher'] : []);
const exChecked = (d, k) => isDone(d) || S.ex.some((x) => x.d === d && x.k === k);
function workoutFrac(d) {
  const ses = sessionOn(d);
  if (ses.type === 'rest') return null;
  if (isDone(d)) return 1;
  const items = exItems(ses);
  return items.length ? items.filter((k) => exChecked(d, k)).length / items.length : 0;
}
function markDone(d) {
  if (!S.planStart) S.planStart = startOfDay(Date.now());
  S.workouts = S.workouts.filter((x) => x.d !== d); S.workouts.push({ d, s: sessionKeyOn(d), t: Date.now() });
  S.ex = S.ex.filter((x) => x.d !== d);
  for (const k of sessionOn(d).exercises || []) keepWeight(d, k);
}
/* Weights, per exercise and day: S.lifts holds { d, k, w } in pounds. A day with no entry shows
   the last weight used before it, and finishing the exercise without changing it saves that same
   weight (marked auto, so unticking takes it back off). */
const liftOn = (d, k) => S.lifts.find((x) => x.d === d && x.k === k);
function lastLift(d, k) {
  let best = null;
  for (const x of S.lifts) if (x.k === k && x.d < d && (!best || x.d > best.d)) best = x;
  return best;
}
function keepWeight(d, k) {
  if (!(EXERCISES[k] || {}).load || liftOn(d, k)) return;
  const prev = lastLift(d, k);
  if (prev) S.lifts.push({ d, k, w: prev.w, auto: true });
}
const dropAutoWeights = (d, k) => { S.lifts = S.lifts.filter((x) => !(x.auto && x.d === d && (!k || x.k === k))); };
function setWeight(d, k, w) {
  S.lifts = S.lifts.filter((x) => !(x.d === d && x.k === k));
  if (Number.isFinite(w) && w > 0) S.lifts.push({ d, k, w: Math.min(2000, Math.round(w * 2) / 2) });
  save(); render();
}
const lbs = (w) => (Number.isInteger(w) ? String(w) : w.toFixed(1));
const LOAD_UNIT = { each: 'lb each', one: 'lb', stack: 'lb' };
function weightRow(d, k, canEdit) {
  const ex = EXERCISES[k]; if (!ex.load) return '';
  const own = liftOn(d, k), prev = lastLift(d, k), w = own ? own.w : prev ? prev.w : null;
  const unit = LOAD_UNIT[ex.load];
  const note = prev ? `Last time ${lbs(prev.w)} ${unit} · ${shortDate(prev.d)}` : 'First time: start light';
  if (!canEdit) return `<div class="wt"><span class="wt-note">${esc(prev ? note : 'No weight logged yet')}</span></div>`;
  return `<div class="wt"><button class="wt-step" data-act="wt" data-d="${d}" data-k="${k}" data-n="-5" aria-label="5 pounds less: ${esc(ex.name)}" ${w ? '' : 'disabled'}>−</button>
    <label class="wt-val${own && !own.auto ? ' set' : ''}"><input type="number" inputmode="decimal" min="0" step="0.5" placeholder="—" value="${w ? lbs(w) : ''}" data-act="wtset" data-d="${d}" data-k="${k}" aria-label="Weight for ${esc(ex.name)}"><span>${unit}</span></label>
    <button class="wt-step" data-act="wt" data-d="${d}" data-k="${k}" data-n="5" aria-label="5 pounds more: ${esc(ex.name)}">+</button>
    <span class="wt-note">${esc(note)}</span></div>`;
}
/* Hold times, per exercise and day: S.holds holds { d, k, s } in seconds. Unlike weights, a time is
   only ever saved when it is typed in, because it is a result and not a setting to carry over. */
const holdOn = (d, k) => S.holds.find((x) => x.d === d && x.k === k);
function lastHold(d, k) {
  let best = null;
  for (const x of S.holds) if (x.k === k && x.d < d && (!best || x.d > best.d)) best = x;
  return best;
}
function setHold(input) { // no redraw, so a tap that leaves the field still lands on what was tapped
  const d = Number(input.dataset.d), k = input.dataset.k, n = Math.round(parseFloat(input.value));
  const s = Number.isFinite(n) && n > 0 ? Math.min(3600, n) : null;
  S.holds = S.holds.filter((x) => !(x.d === d && x.k === k));
  if (s) S.holds.push({ d, k, s });
  save();
  input.value = s || ''; input.closest('.wt-val').classList.toggle('set', !!s);
}
function holdRow(d, k, canEdit) {
  const ex = EXERCISES[k]; if (!ex.hold) return '';
  const own = holdOn(d, k), prev = lastHold(d, k);
  const note = prev ? `Last time ${prev.s} sec · ${shortDate(prev.d)}` : 'Type in your longest hold';
  if (!canEdit) return `<div class="wt"><span class="wt-note">${esc(prev ? note : 'No time logged yet')}</span></div>`;
  return `<div class="wt"><label class="wt-val${own ? ' set' : ''}">Longest hold <input type="number" inputmode="numeric" min="1" max="3600" step="1" placeholder="—" value="${own ? own.s : ''}" data-act="holdset" data-d="${d}" data-k="${k}" aria-label="Longest hold in seconds: ${esc(ex.name)}"><span>sec</span></label>
    <span class="wt-note">${esc(note)}</span></div>`;
}
function toggleEx(d, k) {
  const ses = sessionOn(d), items = exItems(ses);
  if (isDone(d)) { // unticking one item of a finished workout: keep the others ticked
    S.workouts = S.workouts.filter((x) => x.d !== d);
    S.ex = S.ex.filter((x) => x.d !== d).concat(items.filter((i) => i !== k).map((i) => ({ d, k: i })));
    dropAutoWeights(d, k);
  } else if (S.ex.some((x) => x.d === d && x.k === k)) { S.ex = S.ex.filter((x) => !(x.d === d && x.k === k)); dropAutoWeights(d, k); }
  else { S.ex.push({ d, k }); keepWeight(d, k); }
  const all = items.every((i) => S.ex.some((x) => x.d === d && x.k === i));
  if (all && !isDone(d)) markDone(d);
  save(); render();
  if (all) toast('Every exercise done. Workout complete!');
}
const habitCount = (h, dayStart) => S.habits.filter((x) => x.h === h && x.t >= dayStart && x.t < dayStart + DAY).length;
function weekMinutes() {
  const ws = weekStart();
  let m = 0;
  for (const w of S.workouts) if (w.d >= ws) m += (SESSIONS[w.s] || {}).cardio || 0;
  for (const x of S.habits) if (x.t >= ws && x.h === 'mealwalk') m += 10;
  return m;
}
function minutesMeter() {
  const m = weekMinutes(), pct = Math.min(100, (m / WEEKLY_MINUTES) * 100);
  return `<button class="meter ${m >= WEEKLY_MINUTES ? 'done' : ''}" data-act="why-minutes">
    <div class="meter-top"><span>Activity this week</span><span>${m} of ${WEEKLY_MINUTES} min</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div></button>`;
}
function setsReps(ex, ph) {
  if (ex.timed) return `${ph.sets} sets`;
  return `${ph.sets} × ${ph.reps}`;
}
function sessionCard(dayStart, label) {
  const key = sessionKeyOn(dayStart), ses = SESSIONS[key], ph = phaseOf(planWeek());
  const d0 = startOfDay(Date.now());
  const isToday = dayStart === d0, done = isDone(dayStart);
  const canMark = ses.type !== 'rest' && dayStart <= d0;
  const dayName = label || (isToday ? 'Today' : new Date(dayStart).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' }));
  let body = '';
  if (ses.type === 'strength') {
    body = `<p class="small">Warm up 5 minutes on a bike or treadmill. Rest 60–90 seconds between sets.</p><div class="exlist">` +
      ses.exercises.map((k) => {
        const ex = EXERCISES[k];
        const tick = canMark ? `<button class="excheck${exChecked(dayStart, k) ? ' on' : ''}" data-act="excheck" data-d="${dayStart}" data-k="${k}" aria-pressed="${exChecked(dayStart, k)}" aria-label="Done: ${esc(ex.name)}">✓</button>` : '';
        return `<div class="ex-item"><details class="ex"><summary>${tick}<span class="ex-name">${esc(ex.name)}<small>▶ Watch how</small></span><b>${esc(setsReps(ex, ph))}</b><i class="chev" aria-hidden="true">›</i></summary>
          ${figSvg(k)}<p class="cue">${esc((FIGS[k] || {}).cue || '')}</p><p>${esc(ex.how)}</p>${ex.url ? `<a href="${esc(ex.url)}" target="_blank" rel="noopener">Photos and step-by-step guide (American Council on Exercise) ↗</a>` : ''}</details>${weightRow(dayStart, k, canMark)}${holdRow(dayStart, k, canMark)}</div>`;
      }).join('') + `</div>` + (canMark
      ? `<div class="ex-fin"><button class="excheck${exChecked(dayStart, 'finisher') ? ' on' : ''}" data-act="excheck" data-d="${dayStart}" data-k="finisher" aria-pressed="${exChecked(dayStart, 'finisher')}" aria-label="Done: cardio finisher">✓</button><span>Finish with ${ses.cardio} minutes of moderate cardio</span></div>
        <p class="small">Tick each one as you finish it. Every tick adds abs to today's bear. Weights start at what you used last time, so only change them when you go up or down.</p>`
      : `<p class="small">Finish with ${ses.cardio} minutes of moderate cardio.</p>`);
  } else {
    body = (ses.type === 'cardio' ? `${figSvg('treadmill')}<p class="cue">${esc(FIGS.treadmill.cue)}</p>` : '') + `<p>${esc(ses.how)}</p>`;
  }
  const btn = !canMark ? '' : done
    ? `<button class="btn done" data-act="undone" data-d="${dayStart}">Done ✓ · tap to undo</button>`
    : `<button class="btn primary" data-act="done" data-d="${dayStart}">Mark ${isToday ? "today's" : 'this'} workout done</button>`;
  return `<div class="card"><span class="pill">${esc(dayName)}</span><h2>${esc(ses.title)}</h2>${body}${btn}</div>`;
}
/* A calendar shared by Workouts and Food. Folded, it shows one week; open, a whole month.
   cell(d) returns { cls, mark } for each day. */
function calendar(kind, sel, cell, summary) {
  const c = ui.cal[kind], d0 = startOfDay(Date.now());
  const at = c.at || sel;
  let first, days, title;
  if (c.open) {
    const m0 = monthStartOf(at), m1 = monthStartOf(addDays(m0, 40));
    first = weekStartOf(m0);
    days = Math.round((weekStartOf(addDays(m1, -1)) - first) / DAY) + 7;
    title = new Date(m0).toLocaleDateString([], { month: 'long', year: 'numeric' });
  } else {
    first = weekStartOf(at); days = 7;
    title = `${shortDate(first)} – ${shortDate(addDays(first, 6))}`;
  }
  const month = new Date(monthStartOf(at)).getMonth();
  let grid = '';
  for (let i = 0; i < 7; i++) grid += `<span class="cal-dow">${new Date(addDays(first, i)).toLocaleDateString([], { weekday: 'narrow' })}</span>`;
  for (let i = 0; i < days; i++) {
    const d = addDays(first, i), x = cell(d);
    const cls = ['cal-day', x.cls, d === sel ? 'sel' : '', d === d0 ? 'today' : '', c.open && new Date(d).getMonth() !== month ? 'out' : ''].filter(Boolean).join(' ');
    grid += `<button class="${cls}" data-act="calpick" data-k="${kind}" data-d="${d}" ${x.off ? 'disabled' : ''}><span>${new Date(d).getDate()}</span><b>${x.mark || ''}</b></button>`;
  }
  const back = sel !== d0 ? `<button class="cal-link" data-act="caltoday" data-k="${kind}">Back to today</button>` : '';
  return `<div class="card cal">
    <div class="cal-head"><button class="cal-nav" data-act="calmove" data-k="${kind}" data-n="-1" aria-label="Earlier">‹</button>
      <b>${esc(title)}</b>
      <button class="cal-nav" data-act="calmove" data-k="${kind}" data-n="1" aria-label="Later">›</button>
      <button class="cal-toggle" data-act="caltoggle" data-k="${kind}">${c.open ? 'Week' : 'Month'}</button></div>
    <div class="cal-grid">${grid}</div>
    <div class="cal-foot"><span>${summary ? esc(summary(first, addDays(first, days))) : ''}</span>${back}</div></div>`;
}
function workoutCal(sel) {
  const d0 = startOfDay(Date.now());
  const short = { A: 'A', B: 'B', C: 'C', cardio: 'Cardio', long: 'Long', rest: 'Rest' };
  return calendar('workouts', sel, (d) => {
    const key = sessionKeyOn(d), done = isDone(d);
    const missed = !done && d < d0 && key !== 'rest' && d >= planStartDay();
    return { cls: done ? 'done' : missed ? 'missed' : '', mark: done ? '✓' : short[key] };
  }, (a, b) => {
    const n = S.workouts.filter((w) => w.d >= a && w.d < b).length;
    let m = 0;
    for (const w of S.workouts) if (w.d >= a && w.d < b) m += (SESSIONS[w.s] || {}).cardio || 0;
    for (const x of S.habits) if (x.t >= a && x.t < b && x.h === 'mealwalk') m += 10;
    return `${n} workout${n === 1 ? '' : 's'} done · ${m} active min`;
  });
}
function habitsCard() {
  const d0 = startOfDay(Date.now());
  return `<div class="card"><h2>Daily habits</h2>${HABITS.map((h) => {
    const n = habitCount(h.id, d0);
    return `<div class="habit"><button class="habit-info" data-act="why-habit" data-h="${h.id}"><span>${esc(h.label)}</span><small>${n} today · why?</small></button>
      <button class="count minus" data-act="habit-minus" data-h="${h.id}" aria-label="Remove one: ${esc(h.label)}" ${n ? '' : 'disabled'}>−</button>
      <button class="count ${n ? 'on' : ''}" data-act="habit" data-h="${h.id}" aria-label="Add one: ${esc(h.label)}" ${n >= h.max ? 'disabled' : ''}>+</button></div>`;
  }).join('')}</div>`;
}
function workoutsView() {
  if (!S.planStart) { S.planStart = startOfDay(Date.now()); save(); }
  const w = planWeek(), ph = phaseOf(w), d0 = startOfDay(Date.now());
  const sel = ui.day || d0;
  return header('Workouts') +
    `<div class="card"><span class="pill">Week ${w} · ${esc(ph.name)}</span><p>${esc(ph.effort)}</p><p class="small">Plan started ${esc(new Date(planStartDay()).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }))}. A new week starts each Sunday.</p>${minutesMeter()}</div>` +
    workoutCal(sel) + sessionCard(sel) + habitsCard() +
    `<div class="card"><h2>About this plan</h2><p>Three full-body strength days that never fall back to back, cardio on the days between, and never more than two days in a row off. That adds up to the 150 minutes a week the American Diabetes Association recommends, plus the 2 to 3 strength sessions both it and the American College of Sports Medicine advise. Weights start light and build over the first 5 weeks.</p>
      <p>New to the gym, or have joint, heart or other health issues? Check with your doctor first, and ask a trainer to check your form.</p>
      ${sourceLinks(['adaTargets', 'acsm', 'acsmSummary', 'pag'])}</div>`;
}

/* ---------- screens ---------- */
function header(title) {
  return `<div class="top"><div><div class="date">${esc(todayLabel())}</div><h1>${esc(title)}</h1></div>
    <button class="icon-btn" data-act="settings" aria-label="Settings">${GEAR}</button></div>`;
}

/* Worst limit level for a day, or '' when nothing was logged. */
function foodLevel(d) {
  if (!S.food.some((e) => e.t >= d && e.t < addDays(d, 1) && getFood(e.f))) return '';
  const t = totalsFor(d), rank = { ok: 0, near: 1, over: 2 };
  return LIMIT_KEYS.map((k) => levelOf(k, t[k])).reduce((a, b) => (rank[b] > rank[a] ? b : a), 'ok');
}
function foodCal(sel) {
  const d0 = startOfDay(Date.now()), dot = { ok: '●', near: '●', over: '●' };
  return calendar('food', sel, (d) => {
    const lvl = d <= d0 ? foodLevel(d) : '';
    return { cls: lvl ? 'f-' + lvl : '', mark: lvl ? dot[lvl] : '', off: d > d0 };
  }, (a, b) => {
    let logged = 0, ok = 0;
    for (let d = a; d < b && d <= d0; d = addDays(d, 1)) { const l = foodLevel(d); if (l) { logged++; if (l === 'ok') ok++; } }
    return logged ? `${ok} of ${logged} logged days within all limits` : 'No days logged here yet';
  });
}
function foodDayView() {
  const d0 = startOfDay(Date.now()), sel = ui.foodDay || d0;
  const head = sel === d0 ? '' : `<div class="card"><span class="pill">${esc(new Date(sel).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }))}</span>${meters(totalsFor(sel), true)}</div>`;
  return foodCal(sel) + head + foodLog(sel) + weekChart(sel);
}
function foodLog(day) {
  const d0 = day || startOfDay(Date.now()), isToday = d0 === startOfDay(Date.now());
  const items = S.food.filter((e) => e.t >= d0 && e.t < addDays(d0, 1) && getFood(e.f)).sort((a, b) => b.t - a.t);
  if (!items.length) return `<p class="small">${isToday ? 'Nothing logged today. Search for a food under Log food each time you have it.' : 'Nothing was logged on this day.'}</p>`;
  return `<div class="list">${items.map((e) => {
    const f = getFood(e.f);
    const c = carbsOf(e, f), g = sugarOf(e, f);
    const bits = [`${c} g carbs${e.c != null || e.s != null ? ' (edited)' : ''}`, g ? `${g} g sugar` : '', f.good ? 'better choice' : ''].filter(Boolean).join(' · ');
    return `<div class="row"><div class="text"><span class="title">${esc(f.label)}</span><span class="sub">${esc(timeLabel(e.t))} · ${esc(bits)}</span></div>
      <button class="icon-btn small" data-act="remove" data-id="${esc(e.id)}" aria-label="Remove ${esc(f.label)}">✕</button></div>`;
  }).join('')}</div>`;
}
const tagOf = (f) => [`${baseCarbs(f)} g carbs`, f.sugar ? `${f.sugar} g sugar` : '', f.good ? 'Better choice' : ''].filter(Boolean).join(' · ');
function foodTabs() {
  const d0 = startOfDay(Date.now());
  const n = S.food.filter((e) => e.t >= d0 && getFood(e.f)).length;
  const tabs = [['add', 'Log food'], ['log', `History${n ? ` (${n})` : ''}`]];
  return `<div class="seg">${tabs.map(([k, label]) => `<button data-act="foodtab" data-tab="${esc(k)}" aria-pressed="${ui.foodTab === k}">${esc(label)}</button>`).join('')}</div>`;
}

/* ---------- food search ---------- */
const norm = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}%]+/gu, ' ').trim();
const allFoods = () => [...FOODS, ...S.custom.filter((f) => !f.hidden)];
/* How often each food was logged in the last 60 days, so your usual foods rise to the top. */
function useCounts() {
  const since = Date.now() - 60 * DAY, n = {};
  for (const e of S.food) if (e.t >= since) n[e.f] = (n[e.f] || 0) + 1;
  return n;
}
/* Every word typed must appear in the name or the search words. An exact name ranks first, then
   names with a word starting with what you typed, then anywhere, then matches on search words only.
   Ties go to foods you log most, then to shorter (plainer) names. */
function searchFoods(q, limit = 30) {
  const nq = norm(q), words = nq.split(' ').filter(Boolean), uses = useCounts();
  if (!words.length) return [];
  const out = [];
  for (const f of allFoods()) {
    const name = norm(f.label), extra = norm(f.k);
    if (!words.every((w) => name.includes(w) || extra.includes(w))) continue;
    let rank;
    if (name === nq) rank = 0;
    else if ((' ' + name).includes(' ' + words[0])) rank = 1;
    else if (name.includes(words[0])) rank = 2;
    else rank = 3;
    const alias = rank === 3 && f.k ? f.k.split(' ').find((a) => words.some((w) => norm(a).includes(w))) : null;
    out.push({ f, rank, alias, uses: uses[f.id] || 0 });
  }
  out.sort((a, b) => a.rank - b.rank || b.uses - a.uses || a.f.label.length - b.f.label.length);
  return out.slice(0, limit);
}
/* With nothing typed: your most-logged foods, topped up with common ones. */
const STARTERS = ['whiterice', 'soda', 'coffeedrink', 'milkchoc', 'whitebread', 'noodles', 'eggs', 'chicken', 'veg', 'fruit', 'water', 'cookie'];
function usualFoods() {
  const uses = useCounts();
  const mine = Object.keys(uses).filter((id) => getFood(id) && !getFood(id).hidden).sort((a, b) => uses[b] - uses[a]).slice(0, 8);
  const ids = [...mine, ...STARTERS.filter((id) => !mine.includes(id))].slice(0, 10);
  return ids.map((id) => ({ f: getFood(id) }));
}
function resultRow({ f, alias }) {
  const tag = tagOf(f);
  const cls = f.good ? 'good' : (f.sugar || baseCarbs(f) >= 30) ? 'warn' : '';
  return `<button class="result" role="option" data-act="log" data-f="${esc(f.id)}">
    <span class="r-main"><span class="r-name">${esc(f.label)}${alias ? ` <span class="r-alias">${esc(alias)}</span>` : ''}</span><span class="r-serv">${esc(f.serving)}${f.custom ? ' · yours' : ''}</span></span>
    <span class="r-tag ${cls}">${esc(tag)}</span></button>`;
}
function foodResults(q) {
  const typed = norm(q);
  if (!typed) {
    const usual = usualFoods();
    return `<div class="r-head">${Object.keys(useCounts()).length ? 'Your usual foods' : 'Common foods'}</div>${usual.map(resultRow).join('')}`;
  }
  const hits = searchFoods(q);
  const add = `<button class="result add" data-act="custom" data-name="${esc(q.trim())}"><span class="r-main"><span class="r-name">+ Add “${esc(q.trim())}”</span><span class="r-serv">Not listed? Enter it once and it's saved for next time</span></span></button>`;
  if (!hits.length) return `<div class="r-empty">No match for “${esc(q.trim())}”.</div>${add}`;
  return hits.map(resultRow).join('') + add;
}
function foodSearch() {
  return `<div class="search">
    <input id="food-q" type="search" placeholder="Search foods, e.g. rice, soda, 饺子" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Search foods" aria-controls="food-results" value="${esc(ui.q)}">
    <div id="food-results" class="results" role="listbox">${foodResults(ui.q)}</div>
  </div>
  <p class="small">${FOODS.length} foods. Tap one to check its carbs and log it.</p>`;
}
/* After picking a food: show its carbs (with the added sugar inside them), which can be changed before
   logging. Starts at the amount you used last time for this food, else the typical amount. */
function lastEntry(id) {
  for (let i = S.food.length - 1; i >= 0; i--) if (S.food[i].f === id) return S.food[i];
  return null;
}
function pickSheet(id) {
  const f = getFood(id); if (!f) return;
  const last = lastEntry(id) || {}, c = carbsOf(last, f), s = sugarOf(last, f);
  sheet(`<h2>${esc(f.label)}</h2>
    <p class="small">${esc(f.serving)}${f.good ? ' · Better choice' : ''}</p>
    <form class="pickform" data-f="${esc(f.id)}" data-base="${baseCarbs(f)}" data-sugar="${f.sugar || 0}" data-levels="${f.levels ? 1 : ''}">
      <input type="hidden" name="s" value="${s}">
      ${f.levels ? `<div class="grams-label">Sweetness</div>
      <div class="levels">${SWEET_LEVELS.map((p) => { const ps = Math.round(((f.sugar || 0) * p) / 100); return `<button type="button" class="lvl" data-act="sweet" data-s="${ps}" aria-pressed="${s === ps}">${p}%</button>`; }).join('')}</div>` : ''}
      <div class="grams-label">Carbs</div>
      <div class="grams">
        <button type="button" class="wt-step" data-act="grams" data-n="-5" aria-label="5 grams less">−</button>
        <label class="grams-val"><input name="g" type="number" inputmode="numeric" min="0" max="500" step="1" value="${c}" aria-label="Carbs in grams"> g</label>
        <button type="button" class="wt-step" data-act="grams" data-n="5" aria-label="5 grams more">+</button>
      </div>
      <p class="grams-note">${gramsNote(pickStateFor(f, c, s))}</p>
      <button class="btn primary" type="submit">Log it</button>
    </form>
    <button class="btn" data-act="close">Cancel</button>`);
}
const SWEET_LEVELS = [0, 30, 50, 70, 100]; // the sugar levels most tea shops offer
/* What the note under the number says, from the form's current values. */
function pickStateFor(f, c, s) { return { base: baseCarbs(f), sugar: f.sugar || 0, levels: !!f.levels, c, s }; }
function pickStateOf(form) {
  const d = form.dataset, c = pickGrams(form), s = Number(form.elements.s.value) || 0;
  return { base: Number(d.base), sugar: Number(d.sugar), levels: !!d.levels, c, s };
}
function gramsNote(p) {
  const sug = p.levels ? p.s : p.base ? Math.round((p.sugar * p.c) / p.base) : p.sugar;
  const inside = sug ? `Includes about ${sug} g added sugar.` : 'No added sugar.';
  if (p.levels) return `${inside} 100% sweetness is about ${p.sugar} g.`;
  return p.c === p.base ? `${inside} Typical amount; change it if your label says otherwise.` : `${inside} Typical is ${p.base} g carbs.`;
}
function pickGrams(form) {
  const x = parseFloat(form.elements.g.value);
  return Number.isFinite(x) ? Math.max(0, Math.min(500, Math.round(x))) : 0;
}
function customSheet(name) {
  const mine = S.custom.filter((f) => !f.hidden);
  sheet(`<h2>Add your own food</h2>
    <form class="form">
      <label>Name<input name="label" required maxlength="40" placeholder="e.g. Iced mocha" value="${esc(name || '')}"></label>
      <label>Carbs, grams<input name="carbs" type="number" inputmode="decimal" min="0" max="500" step="1" placeholder="Label: Total Carbohydrate ___ g"><small>For reference: 1 cup cooked white rice is about 45 g, 1 slice of bread 13 g, a can of soda 39 g</small></label>
      <label>Added sugar within it, grams<input name="sugar" type="number" inputmode="decimal" min="0" max="500" step="1" placeholder="Optional. Label: Includes ___ g Added Sugars"></label>
      <label class="check"><input type="checkbox" name="good"> Better choice<small>Vegetables, fruit, whole grains, beans, fish, plain yogurt, water</small></label>
      <button class="btn primary" type="submit">Log it and save to my foods</button>
    </form>
    ${mine.length ? `<div class="section-title">Your saved foods</div><div class="list">${mine.map((f) => `<div class="row"><div class="text"><span class="title">${esc(f.label)}</span><span class="sub">${esc(tagOf(f))}</span></div><button class="icon-btn small" data-act="uncustom" data-id="${esc(f.id)}" aria-label="Remove ${esc(f.label)} from list">✕</button></div>`).join('')}</div>` : ''}
    <button class="btn" data-act="close">Cancel</button>`);
  setTimeout(() => { const i = document.querySelector('.form input[name=' + (name ? 'carbs' : 'label') + ']'); if (i) i.focus(); }, 50);
}
function saveCustom(form) {
  const v = (n) => form.elements[n];
  const label = v('label').value.trim(); if (!label) return;
  const num = (n, max) => { const x = parseFloat(v(n).value); return Number.isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : 0; };
  const sugar = num('sugar', 500);
  const f = { id: 'c_' + uid(), label, serving: 'Your entry', custom: true, carbs: Math.max(num('carbs', 500), sugar) };
  if (sugar) f.sugar = sugar;
  if (v('good').checked) f.good = true;
  f.group = f.sugar ? 'Sweets' : 'Other';
  S.custom.push(f); ui.q = ''; save(); sheet(); logFood(f.id);
}

const VIEWS = {
  today: () => header('Today') + streakCard() + trendCard() + bearCard(),
  food: () => header('Food') + meters(totalsFor(startOfDay(Date.now()))) +
    `<p class="small">Tap the bar to see where the limit comes from. Amounts are typical; check labels.</p>` +
    foodTabs() + (ui.foodTab === 'log' ? foodDayView() : foodSearch()),
  workouts: workoutsView,
  learn: () => header('Learn') +
    `<p class="small">Short, trustworthy reads behind everything in this app. Each opens the original source.</p>` +
    READING.map((g) => `<div class="section-title">${esc(g.title)}</div><div class="card"><p>${esc(g.intro)}</p>${sourceLinks(g.items).replace('<div class="sources-h">Sources</div>', '')}</div>`).join('') +
    `<p class="note">This app is for education and habit building. It is not medical advice. Talk to your doctor about your own targets and test results.</p>`
};

function render() {
  const screen = SCREENS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
  const keep = render.last === screen ? window.scrollY : 0;
  $('#app').innerHTML = VIEWS[screen]();
  document.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-current', b.dataset.go === screen ? 'page' : 'false'));
  window.scrollTo(0, keep); render.last = screen;
  startFigs();
}

/* ---------- first run ---------- */
function showNotice() {
  sheet(`<h2>Welcome</h2>
    <p>This app guides you through food limits, a gym plan and daily habits that research links to reversing prediabetes. Each recommendation links to its source.</p>
    <p>It is for education only and is not medical advice. Check with your doctor before starting a new exercise program, and follow their advice about your own numbers.</p>
    <p>Your data stays on this phone.</p>
    <p><b>One question:</b> carb guidance differs for men and women. Which should the app use?</p>
    <div class="choice"><button class="btn" data-act="sex" data-v="male">Male (${LIMITS.carbs.amount('male')} g)</button><button class="btn" data-act="sex" data-v="female">Female (${LIMITS.carbs.amount('female')} g)</button></div>`);
}

/* ---------- settings: backup, restore, reset ---------- */
function showSettings() {
  sheet(`<h2>Settings</h2>
    <p>Carb limit: <b>${limitOf('carbs')} g a day</b> (about ${LIMITS.carbs.meal(S.sex)} g per meal at most), based on Johns Hopkins guidance for ${S.sex === 'female' ? 'women' : 'men'}.</p>
    <button class="btn" data-act="sex-switch">Use the ${S.sex === 'female' ? `men's (${LIMITS.carbs.amount('male')} g)` : `women's (${LIMITS.carbs.amount('female')} g)`} limit instead</button>
    <label class="a1c">Your last A1C result, optional<span><input type="number" inputmode="decimal" min="4" max="14" step="0.1" placeholder="e.g. 6.0" value="${S.a1c || ''}" data-act="a1c"> %</span><small>Shows a rough estimate on the Today trend. Not a medical reading.</small></label>
    <p>Your data is stored only on this phone. Save a backup file now and then so you don't lose it.</p>
    <button class="btn" data-act="backup">Save a backup file</button>
    <label class="btn" style="display:flex;align-items:center;justify-content:center">Restore from a backup<input type="file" accept="application/json,.json" data-act="restore" hidden></label>
    <button class="btn" data-act="reset" style="color:var(--over)">Erase all data</button>
    <button class="btn" data-act="update">Check for updates</button>
    <p class="note">Version ${APP_VERSION}. Updating keeps your data.</p>
    <button class="btn primary" data-act="close">Done</button>`);
}
async function forceUpdate() {
  toast('Updating…');
  try {
    if ('serviceWorker' in navigator) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
  } catch (e) { /* reload anyway */ }
  location.replace(location.pathname + '?v=' + Date.now() + location.hash);
}
function backup() {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `prediabetes-coach-${new Date().toISOString().slice(0, 10)}.json`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function restore(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const s = JSON.parse(r.result);
      if (!s || s.version !== 1) throw new Error('bad');
      S = Object.assign(fresh(), s); save(); sheet(); render(); toast('Backup restored');
    } catch (e) { toast("That file isn't a backup from this app"); }
  };
  r.readAsText(file);
}

/* ---------- events ---------- */
document.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]');
  const go = e.target.closest('[data-go]');
  if (go && !act) { sheet(); location.hash = go.dataset.go; return; }
  if (!act) { if (e.target.id === 'sheet' && S.acceptedNotice && S.sex) sheet(); return; }
  const id = act.dataset.id;
  switch (act.dataset.act) {
    case 'sex': S.sex = act.dataset.v; S.acceptedNotice = true; save(); sheet(); render(); break;
    case 'sex-switch': S.sex = S.sex === 'female' ? 'male' : 'female'; save(); render(); showSettings(); break;
    case 'settings': showSettings(); break;
    case 'log': pickSheet(act.dataset.f); break;
    case 'sweet': { // keep the non-sugar carbs (milk, pearls), swap the sugar part
      const form = act.closest('form'), p = pickStateOf(form), s = Number(act.dataset.s);
      form.elements.s.value = s; form.elements.g.value = Math.max(0, p.c - p.s + s);
      form.elements.g.dispatchEvent(new Event('input', { bubbles: true })); break;
    }
    case 'grams': {
      const form = act.closest('form'), i = form.elements.g;
      i.value = Math.max(0, Math.min(500, pickGrams(form) + Number(act.dataset.n)));
      i.dispatchEvent(new Event('input', { bubbles: true })); break;
    }
    case 'foodtab': ui.foodTab = act.dataset.tab; render(); break;
    case 'custom': customSheet(act.dataset.name); break;
    case 'uncustom': { const f = getFood(id); f.hidden = true; save(); render(); customSheet(); break; }
    case 'habit-minus': {
      const d0 = startOfDay(Date.now());
      const mine = S.habits.filter((x) => x.h === act.dataset.h && x.t >= d0).sort((a, b) => b.t - a.t);
      if (mine.length) { S.habits = S.habits.filter((x) => x.id !== mine[0].id); save(); render(); $('#toast').hidden = true; }
      break;
    }
    case 'calpick': {
      const d = Number(act.dataset.d), k = act.dataset.k;
      if (k === 'food') ui.foodDay = d; else ui.day = d;
      ui.cal[k].at = d; render(); break;
    }
    case 'caltoday': { const k = act.dataset.k; if (k === 'food') ui.foodDay = null; else ui.day = null; ui.cal[k].at = null; render(); break; }
    case 'caltoggle': { const c = ui.cal[act.dataset.k]; c.open = !c.open; render(); break; }
    case 'calmove': {
      const k = act.dataset.k, c = ui.cal[k], n = Number(act.dataset.n);
      const at = c.at || (k === 'food' ? ui.foodDay : ui.day) || startOfDay(Date.now());
      if (c.open) { const m = new Date(monthStartOf(at)); m.setMonth(m.getMonth() + n); c.at = m.getTime(); } else c.at = addDays(at, 7 * n);
      render(); break;
    }
    case 'done': {
      const d = Number(act.dataset.d);
      markDone(d); save(); render();
      toast(weekMinutes() >= WEEKLY_MINUTES ? `Workout done. You've hit ${WEEKLY_MINUTES} minutes this week!` : 'Workout done. Nice work.');
      break;
    }
    case 'undone': { const d = Number(act.dataset.d); S.workouts = S.workouts.filter((x) => x.d !== d); S.ex = S.ex.filter((x) => x.d !== d); dropAutoWeights(d); save(); render(); break; }
    case 'excheck': e.preventDefault(); toggleEx(Number(act.dataset.d), act.dataset.k); break;
    case 'wt': {
      const d = Number(act.dataset.d), k = act.dataset.k, own = liftOn(d, k), prev = lastLift(d, k);
      const w = own ? own.w : prev ? prev.w : 0;
      setWeight(d, k, Math.max(0, w + Number(act.dataset.n))); break;
    }
    case 'why-bear': showBearWhy(); break;
    case 'habit': {
      S.habits.push({ id: uid(), t: Date.now(), h: act.dataset.h }); save(); render();
      const h = HABITS.find((x) => x.id === act.dataset.h);
      toast(`${h.label}: ${habitCount(h.id, startOfDay(Date.now()))} today`, { act: 'undo-habit', id: S.habits[S.habits.length - 1].id, label: 'Undo' });
      break;
    }
    case 'undo-habit': S.habits = S.habits.filter((x) => x.id !== id); save(); render(); $('#toast').hidden = true; break;
    case 'why-habit': {
      const h = HABITS.find((x) => x.id === act.dataset.h);
      sheet(`<h2>${esc(h.label)}</h2><p>${esc(h.why)}</p>${sourceLinks(h.sources)}<button class="btn primary" data-act="close">Done</button>`);
      break;
    }
    case 'why-minutes':
      sheet(`<h2>150 minutes a week</h2><p>The American Diabetes Association recommends at least 150 minutes a week of moderate activity for people with prediabetes, along with losing 5–7% of body weight if you're overweight. Spread it over at least 3 days, with no more than 2 days in a row off. Workouts and 10-minute walks after meals both count here.</p>${sourceLinks(['adaPrevent', 'adaTargets', 'pag'])}<button class="btn primary" data-act="close">Done</button>`);
      break;
    case 'why': showWhy(act.dataset.k); break;
    case 'trendday': showTrendDay(Number(act.dataset.i)); break;
    case 'why-trend': showTrendWhy(); break;
    case 'undo': case 'remove':
      S.food = S.food.filter((x) => x.id !== id); save(); render();
      if (act.dataset.act === 'undo') { $('#toast').hidden = true; } else toast('Removed');
      break;
    case 'backup': backup(); break;
    case 'update': forceUpdate(); break;
    case 'reset':
      if (act.dataset.confirm) { const sex = S.sex; S = fresh(); S.acceptedNotice = true; S.sex = sex; save(); sheet(); render(); toast('All data erased'); }
      else { act.dataset.confirm = '1'; act.textContent = 'Tap again to erase everything'; }
      break;
    case 'close': sheet(); break;
  }
});
document.addEventListener('submit', (e) => {
  if (e.target.matches('.form')) { e.preventDefault(); saveCustom(e.target); }
  if (e.target.matches('.pickform')) { e.preventDefault(); const p = pickStateOf(e.target); ui.q = ''; sheet(); logFood(e.target.dataset.f, p.c, p.levels ? p.s : null); }
});
document.addEventListener('toggle', (e) => { if (e.target.matches && e.target.matches('details.ex') && e.target.open) startFigs(); }, true);
document.addEventListener('change', (e) => {
  if (e.target.dataset.act === 'restore' && e.target.files[0]) restore(e.target.files[0]);
  if (e.target.dataset.act === 'wtset') setWeight(Number(e.target.dataset.d), e.target.dataset.k, parseFloat(e.target.value));
  if (e.target.dataset.act === 'holdset') setHold(e.target);
  if (e.target.dataset.act === 'a1c') {
    const v = parseFloat(e.target.value);
    S.a1c = Number.isFinite(v) && v >= 4 && v <= 14 ? Math.round(v * 10) / 10 : null; save(); render();
  }
});
/* Live search: only the results list is redrawn, so the keyboard stays open while typing. */
document.addEventListener('input', (e) => {
  if (e.target.name === 'g' && e.target.form && e.target.form.matches('.pickform')) {
    const form = e.target.form, p = pickStateOf(form);
    form.querySelector('.grams-note').textContent = gramsNote(p);
    form.querySelectorAll('.lvl').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.s) === p.s)));
    return;
  }
  if (e.target.id !== 'food-q') return;
  ui.q = e.target.value; $('#food-results').innerHTML = foodResults(ui.q);
});
document.addEventListener('keydown', (e) => {
  if (e.target.id !== 'food-q' || e.key !== 'Enter') return;
  e.preventDefault();
  const first = $('#food-results .result');
  if (first && norm(ui.q)) { e.target.blur(); first.click(); }
});
window.addEventListener('hashchange', render);

render();
if (!S.acceptedNotice || !S.sex) showNotice();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
