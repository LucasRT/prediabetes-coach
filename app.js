'use strict';
/* Prediabetes Coach: guided food limits, a gym plan and habits, with sourced reading.
   Everything is stored on this device in localStorage. Educational only, not medical advice. */

const STORE_KEY = 'pdc.v1';
const SCREENS = ['today', 'food', 'workouts', 'learn'];

/* ---------- state ---------- */
function fresh() { return { version: 1, created: Date.now(), acceptedNotice: false, food: [], workouts: [], habits: [] }; }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && s.version === 1) return Object.assign(fresh(), s);
  } catch (e) { /* fall through to a fresh start */ }
  return fresh();
}
let S = load();
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

/* ---------- helpers ---------- */
const $ = (sel) => document.querySelector(sel);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M19 12l2-1-1-3-2 .2-1.2-1.2.2-2-3-1-1 2h-2l-1-2-3 1 .2 2L6 7.2 4 7 3 10l2 1v2l-2 1 1 3 2-.2 1.2 1.2-.2 2 3 1 1-2h2l1 2 3-1-.2-2 1.2-1.2 2 .2 1-3-2-1z"/></svg>';
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2400);
}
function sheet(html) {
  const w = $('#sheet');
  if (!html) { w.hidden = true; w.innerHTML = ''; return; }
  w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; w.hidden = false;
}
const today = () => new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });

/* ---------- screens ---------- */
function header(title) {
  return `<div class="top"><div><div class="date">${esc(today())}</div><h1>${esc(title)}</h1></div>
    <button class="icon-btn" data-act="settings" aria-label="Settings">${GEAR}</button></div>`;
}
const soon = (title, text, step) => `<div class="card"><span class="pill">Coming in step ${step}</span><h2>${esc(title)}</h2><p>${esc(text)}</p></div>`;

const VIEWS = {
  today: () => header('Today') +
    soon('Food limits', 'A daily summary of sweets, sugary drinks and refined carbs against evidence-based limits, with a warning as you get close.', 2) +
    soon("Today's workout", 'Your session from a ready-made weekly gym plan, plus habits like a short walk after meals.', 3),
  food: () => header('Food') +
    soon('Log what you eat', 'One-tap logging for foods like chocolate, white rice and soda, with preset limits from the American Heart Association, USDA and American Diabetes Association.', 2),
  workouts: () => header('Workouts') +
    soon('Your weekly gym plan', 'About 150 minutes of moderate cardio and 2 to 3 strength days a week, with instructions and gradual progression.', 3),
  learn: () => header('Learn') +
    soon('Reading list', 'Short, trustworthy articles on prediabetes, food and exercise, linked to their sources.', 4) +
    `<p class="note">This app is for education and habit building. It is not medical advice. Talk to your doctor about your own targets and test results.</p>`
};

function render() {
  const screen = SCREENS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
  $('#app').innerHTML = VIEWS[screen]();
  document.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-current', b.dataset.go === screen ? 'page' : 'false'));
  window.scrollTo(0, 0);
}

/* ---------- first run notice ---------- */
function showNotice() {
  sheet(`<h2>Welcome</h2>
    <p>This app guides you through food limits, a gym plan and daily habits that research links to reversing prediabetes. Each recommendation links to its source.</p>
    <p>It is for education only and is not medical advice. Check with your doctor before starting a new exercise program, and follow their advice about your own numbers.</p>
    <p>Your data stays on this phone.</p>
    <button class="btn primary" data-act="accept">I understand</button>`);
}

/* ---------- settings: backup, restore, reset ---------- */
function showSettings() {
  sheet(`<h2>Settings</h2>
    <p>Your data is stored only on this phone. Save a backup file now and then so you don't lose it.</p>
    <button class="btn" data-act="backup">Save a backup file</button>
    <label class="btn" style="display:flex;align-items:center;justify-content:center">Restore from a backup<input type="file" accept="application/json,.json" data-act="restore" hidden></label>
    <button class="btn" data-act="reset" style="color:var(--over)">Erase all data</button>
    <button class="btn primary" data-act="close">Done</button>`);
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
  const go = e.target.closest('[data-go]');
  if (go) { location.hash = go.dataset.go; return; }
  const act = e.target.closest('[data-act]');
  if (!act) { if (e.target.id === 'sheet' && S.acceptedNotice) sheet(); return; }
  switch (act.dataset.act) {
    case 'accept': S.acceptedNotice = true; save(); sheet(); break;
    case 'settings': showSettings(); break;
    case 'backup': backup(); break;
    case 'reset':
      if (act.dataset.confirm) { S = fresh(); S.acceptedNotice = true; save(); sheet(); render(); toast('All data erased'); }
      else { act.dataset.confirm = '1'; act.textContent = 'Tap again to erase everything'; }
      break;
    case 'close': sheet(); break;
  }
});
document.addEventListener('change', (e) => { if (e.target.dataset.act === 'restore' && e.target.files[0]) restore(e.target.files[0]); });
window.addEventListener('hashchange', render);

render();
if (!S.acceptedNotice) showNotice();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
