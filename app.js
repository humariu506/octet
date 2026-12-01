'use strict';
{
/* ============ utilitaires ============ */
const VERSION = '1.0';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inline = t => t.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
function fmt(s) {
  const parts = esc(s).split(/```\n?/);
  return parts.map((p, i) => i % 2 ? `<pre><code>${p.replace(/\n$/, '')}</code></pre>` : inline(p)).join('');
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DAY = 864e5;
const z2 = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${z2(d.getMonth() + 1)}-${z2(d.getDate())}`;
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / DAY);
const pct = x => Math.round(x * 100);
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[−–—]/g, '-').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/[’']/g, "'").replace(/\s+/g, '').replace(/\.$/, '');
function octPts(cx, cy, r) {
  return Array.from({ length: 8 }, (_, k) => { const a = Math.PI / 8 + k * Math.PI / 4; return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); }).join(' ');
}
const PALETTE = ['#00a86b', '#c2185b', '#3949ab', '#ef6c00', '#00838f', '#6d4c41'];

const IC = {
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.5 2c.6 3.6 4.9 5.6 4.9 10.6A5.4 5.4 0 0 1 12 18a5.4 5.4 0 0 1-5.4-5.3c0-2.6 1.4-4.2 2.6-5.4.2 1.7 1 2.8 2.2 3.3-.5-3.5.7-6.2 1.1-8.6z"/><path fill="currentColor" opacity=".55" d="M6 15.5A6 6 0 0 0 18 15.5 6 6 0 0 1 12 22a6 6 0 0 1-6-6.5z"/></svg>',
  check: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="currentColor"/><path d="m9 16.5 4.5 4.5L23 11.5" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cross: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="currentColor"/><path d="m11 11 10 10M21 11 11 21" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff7a00" d="M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.6z"/></svg>',
  target: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="#00a86b" stroke-width="2.4"/><circle cx="12" cy="12" r="5" fill="none" stroke="#00a86b" stroke-width="2.4"/><circle cx="12" cy="12" r="1.8" fill="#00a86b"/></svg>',
  brain: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#c2185b" d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 1 5 3 3 0 0 0 4 4 2 2 0 0 0 2-1V4a2 2 0 0 0-2-1zm6 0a2 2 0 0 0-2 1v15a2 2 0 0 0 2 1 3 3 0 0 0 4-4 3 3 0 0 0 1-5 3 3 0 0 0-2-5 3 3 0 0 0-3-3z"/></svg>'
};
const octIcon = (n, c = '#00a86b') => `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="${octPts(12, 13.2, 10.5)}" fill="#00794d"/><polygon points="${octPts(12, 12, 10.5)}" fill="${c}"/><text x="12" y="16" text-anchor="middle" font-size="${String(n).length > 1 ? 9 : 11}" font-weight="800" fill="#fff" font-family="inherit">${n}</text></svg>`;

/* ============ état persistant ============ */
const KEY = 'octet.v1';
let storageOK = true;
const fresh = () => ({
  v: 1, prog: {}, xp: {}, lessons: {}, sel: null, badges: {}, imported: [],
  streak: { cur: 0, best: 0, last: null },
  total: { xp: 0, ans: 0, ok: 0, lessons: 0, perfect: 0, packs: {} },
  set: { goal: 50, len: 8, sound: true, vibe: true }
});
function load() {
  const f = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return f;
    const d = JSON.parse(raw);
    return { ...f, ...d, streak: { ...f.streak, ...d.streak }, total: { ...f.total, ...d.total }, set: { ...f.set, ...d.set } };
  } catch (e) { storageOK = false; return f; }
}
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { storageOK = false; } }

/* ============ cours ============ */
let PACKS = [];
let loadErr = '';
const qkey = (p, q) => p.id + '/' + q.id;
const packColor = (p, i) => (/^#[0-9a-f]{6}$/i.test(p.couleur || '') ? p.couleur : PALETTE[i % PALETTE.length]);
const packShort = p => p.court || p.titre;
const packGlyph = p => ((p.titre || '').match(/CM\s?(\d+)/i) || [])[1] || (p.matiere || p.titre || '?')[0].toUpperCase();

function checkQ(q) {
  if (typeof q.q !== 'string' || !q.q.trim()) return 'texte « q » manquant';
  const arr = Array.isArray;
  switch (q.type) {
    case 'qcm': return arr(q.choix) && q.choix.length > 1 && Number.isInteger(q.rep) && q.rep >= 0 && q.rep < q.choix.length ? '' : '« choix » ou « rep » invalide';
    case 'multi': return arr(q.choix) && arr(q.rep) && q.rep.length && q.rep.every(i => Number.isInteger(i) && i >= 0 && i < q.choix.length) ? '' : '« choix » ou « rep » invalide';
    case 'vf': return typeof q.rep === 'boolean' ? '' : '« rep » doit valoir true ou false';
    case 'saisie': return arr(q.rep) && q.rep.length && q.rep.every(r => typeof r === 'string' || typeof r === 'number') ? '' : '« rep » doit être une liste de réponses acceptées';
    case 'trous': return arr(q.rep) && q.q.split('___').length - 1 === q.rep.length ? '' : 'le nombre de ___ doit égaler la taille de « rep »';
    case 'paires': return arr(q.paires) && q.paires.length >= 2 && q.paires.every(p => arr(p) && p.length === 2) ? '' : '« paires » doit contenir au moins 2 couples';
    case 'ordre': return arr(q.items) && q.items.length >= 2 ? '' : '« items » doit contenir au moins 2 étapes';
    case 'carte': return typeof q.rep === 'string' ? '' : '« rep » doit être un texte';
    default: return `type « ${q.type} » inconnu`;
  }
}
function validatePack(p) {
  const E = [];
  if (!p || typeof p !== 'object' || Array.isArray(p)) return ['Le contenu n\'est pas un objet JSON de pack.'];
  if (!p.id || !/^[a-z0-9_-]+$/i.test(p.id)) E.push('« id » manquant ou invalide (lettres, chiffres, tirets).');
  if (!p.titre) E.push('« titre » manquant.');
  if (!Array.isArray(p.unites) || !p.unites.length) E.push('« unites » doit être une liste non vide.');
  const ids = new Set();
  (Array.isArray(p.unites) ? p.unites : []).forEach((u, ui) => {
    if (!u || !u.titre) E.push(`Unité ${ui + 1} : « titre » manquant.`);
    if (!u || !Array.isArray(u.questions) || !u.questions.length) { E.push(`Unité ${ui + 1} : aucune question.`); return; }
    u.questions.forEach((q, qi) => {
      const w = `Unité ${ui + 1}, question ${qi + 1}`;
      if (!q || !q.id) E.push(w + ' : « id » manquant.');
      else if (ids.has(q.id)) E.push(w + ` : id « ${q.id} » en double.`);
      else ids.add(q.id);
      const m = q ? checkQ(q) : 'vide';
      if (m) E.push(w + ' : ' + m);
    });
  });
  return E;
}
async function loadPacks() {
  const out = [];
  loadErr = '';
  try {
    const r = await fetch('courses/index.json', { cache: 'no-cache' });
    const idx = await r.json();
    const files = Array.isArray(idx.cours) ? idx.cours : [];
    const res = await Promise.all(files.map(f => fetch('courses/' + f, { cache: 'no-cache' }).then(x => x.ok ? x.json() : null).catch(() => null)));
    res.forEach((p, i) => {
      if (!p) return;
      const e = validatePack(p);
      if (e.length) console.warn('Pack invalide', files[i], e); else out.push({ ...p, _builtin: true });
    });
  } catch (e) { loadErr = 'Les cours intégrés n\'ont pas pu être chargés (hors ligne ou fichier ouvert en local).'; }
  for (const p of S.imported) {
    if (validatePack(p).length) continue;
    const c = { ...p, _imported: true };
    const i = out.findIndex(x => x.id === p.id);
    if (i >= 0) out[i] = c; else out.push(c);
  }
  out.forEach((p, i) => { p._c = packColor(p, i); });
  PACKS = out;
  if (!PACKS.find(p => p.id === S.sel)) S.sel = PACKS[0]?.id || null;
}

/* ============ répétition espacée ============ */
const INT = [0, 1, 3, 7, 16, 35];          // jours avant la prochaine révision, par boîte
const MW = [0, .4, .6, .8, .9, 1];         // poids de maîtrise par boîte
function record(k, ok, first) {
  const now = Date.now();
  const s = S.prog[k] || (S.prog[k] = { b: 0, d: 0, s: 0, c: 0, w: 0, l: 0 });
  s.s++; s.l = now;
  if (ok) {
    s.c++;
    if (first) { s.b = Math.min(5, s.b + 1); s.d = now + INT[s.b] * DAY; } else s.d = now + 4 * 3600e3;
  } else { s.w++; s.b = 0; s.d = now; }
}
const itemsOf = (p, u) => u.questions.map(q => ({ p, u, q, k: qkey(p, q) }));
const allItems = () => PACKS.flatMap(p => p.unites.flatMap(u => itemsOf(p, u)));
function mastery(items) {
  if (!items.length) return 0;
  return items.reduce((a, it) => a + MW[S.prog[it.k]?.b || 0], 0) / items.length;
}
const isDue = it => { const s = S.prog[it.k]; return s && s.d <= Date.now(); };
function pick(items, n) {
  const now = Date.now();
  const score = it => {
    const s = S.prog[it.k];
    if (!s) return Math.random();
    if (s.d <= now) return 1 + Math.random();
    return 2 + s.b + Math.random();
  };
  return shuffle(items.map(it => [score(it), it]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]));
}
const unitKey = (p, u) => p.id + '/' + u.id;

/* ============ XP, niveaux, séries ============ */
const todayXP = () => S.xp[dkey()] || 0;
const levelOf = xp => { let n = 1; while (50 * (n + 1) * n <= xp) n++; return n; };
const xpFor = n => 50 * n * (n - 1);
function streakNow() {
  if (!S.streak.last) return 0;
  return daysBetween(S.streak.last, dkey()) <= 1 ? S.streak.cur : 0;
}
function bumpStreak() {
  const t = dkey();
  if (S.streak.last === t) return false;
  const d = S.streak.last ? daysBetween(S.streak.last, t) : 99;
  S.streak.cur = d === 1 ? S.streak.cur + 1 : 1;
  S.streak.best = Math.max(S.streak.best, S.streak.cur);
  S.streak.last = t;
  return true;
}

/* ============ badges ============ */
const unitMasteries = () => PACKS.flatMap(p => p.unites.map(u => mastery(itemsOf(p, u))));
const BADGES = [
  { id: 'first', g: '1', t: 'Premier pas', d: 'Terminer une leçon', ok: () => S.total.lessons >= 1 },
  { id: 'perfect', g: '100%', t: 'Sans faute', d: 'Leçon sans erreur', ok: () => S.total.perfect >= 1 },
  { id: 'st3', g: '3j', t: 'Sur la lancée', d: 'Série de 3 jours', ok: () => S.streak.best >= 3 },
  { id: 'st7', g: '7j', t: 'Semaine pleine', d: 'Série de 7 jours', ok: () => S.streak.best >= 7 },
  { id: 'q100', g: '100', t: 'Centurion', d: '100 bonnes réponses', ok: () => S.total.ok >= 100 },
  { id: 'q500', g: '500', t: 'Machine à réviser', d: '500 bonnes réponses', ok: () => S.total.ok >= 500 },
  { id: 'kibi', g: 'Ki', t: 'Un kibi d\'XP', d: '1024 XP au total', ok: () => S.total.xp >= 1024 },
  { id: 'unit', g: '80%', t: 'Unité maîtrisée', d: 'Une unité à 80 %', ok: () => unitMasteries().some(m => m >= .8) },
  { id: 'course', g: 'CM', t: 'Cours bouclé', d: 'Un cours entier à 80 %', ok: () => PACKS.some(p => p.unites.every(u => mastery(itemsOf(p, u)) >= .8)) },
  { id: 'all', g: '★', t: 'Touche-à-tout', d: 'Une leçon dans chaque cours', ok: () => PACKS.length > 0 && PACKS.every(p => S.total.packs[p.id]) }
];
function newBadges() {
  const won = [];
  for (const b of BADGES) if (!S.badges[b.id] && b.ok()) { S.badges[b.id] = dkey(); won.push(b); }
  return won;
}
const badgeSVG = (on, g) => `<svg viewBox="0 0 64 64" aria-hidden="true"><polygon points="${octPts(32, 35, 28)}" fill="${on ? '#00794d' : 'var(--line)'}"/><polygon points="${octPts(32, 32, 28)}" fill="${on ? '#00a86b' : 'var(--soft)'}" stroke="${on ? 'none' : 'var(--line)'}" stroke-width="2"/><text x="32" y="37.5" text-anchor="middle" font-size="${g.length > 2 ? 13 : 17}" font-weight="800" fill="${on ? '#fff' : 'currentColor'}" font-family="inherit">${esc(g)}</text></svg>`;

/* ============ son & vibration ============ */
let AC;
function sound(kind) {
  if (!S.set.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime;
    const notes = { ok: [660, 990], bad: [196, 147], done: [523, 659, 784, 1047] }[kind];
    notes.forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain(), s = t + i * (kind === 'done' ? .11 : .09);
      o.type = kind === 'bad' ? 'triangle' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(kind === 'bad' ? .12 : .16, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + .22);
      o.connect(g).connect(AC.destination); o.start(s); o.stop(s + .25);
    });
  } catch (e) { /* audio indisponible */ }
}
const buzz = () => { if (S.set.vibe && navigator.vibrate) try { navigator.vibrate([50, 40, 50]); } catch (e) {} };

/* ============ feuilles, dialogues, toasts ============ */
const scrim = $('#scrim');
let sheetClose = null;
function openSheet(html, onClose) {
  scrim.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  scrim.hidden = false;
  sheetClose = onClose || null;
  return scrim.firstElementChild;
}
function closeSheet() { scrim.hidden = true; scrim.innerHTML = ''; const f = sheetClose; sheetClose = null; if (f) f(); }
scrim.addEventListener('click', e => { if (e.target === scrim) closeSheet(); });
function ask(title, text, okLabel = 'Confirmer', danger = false) {
  return new Promise(res => {
    const sh = openSheet(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><button class="btn w ${danger ? 'red' : ''}" data-r="1">${esc(okLabel)}</button><button class="btn ghost w" data-r="0">Annuler</button>`, () => res(false));
    sh.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; sheetClose = null; closeSheet(); res(b.dataset.r === '1'); });
  });
}
let toastT;
function toast(msg, label, fn) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${label ? `<button>${esc(label)}</button>` : ''}`;
  if (label) t.querySelector('button').onclick = () => { fn(); t.classList.remove('on'); };
  t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), label ? 7000 : 2600);
}
async function copyText(txt, okMsg = 'Copié dans le presse-papiers') {
  try { await navigator.clipboard.writeText(txt); toast(okMsg); return true; }
  catch (e) {
    const sh = openSheet(`<h2>Copie manuelle</h2><p class="muted">La copie automatique est bloquée ici : sélectionne le texte puis copie-le.</p><textarea readonly>${esc(txt)}</textarea><button class="btn w" data-a="close">Fermer</button>`);
    const ta = sh.querySelector('textarea'); ta.focus(); ta.select();
    return false;
  }
}

/* ============ barre du haut ============ */
function renderTop() {
  const st = streakNow(), doneToday = S.streak.last === dkey();
  $('#tStreak').className = 'pill ' + (doneToday ? 'flame' : 'off');
  $('#tStreak').innerHTML = IC.flame + st;
  $('#tStreak').title = `Série : ${st} jour${st > 1 ? 's' : ''}${doneToday ? '' : ' — fais une leçon aujourd\'hui pour la prolonger'}`;
  const g = Math.min(1, todayXP() / S.set.goal), C = 2 * Math.PI * 14;
  $('#tGoal').innerHTML = `<span class="ring"><svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="14" fill="none" stroke="var(--line)" stroke-width="4"/><circle cx="17" cy="17" r="14" fill="none" stroke="${g >= 1 ? '#00a86b' : '#ff7a00'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(C * g).toFixed(1)} ${C.toFixed(1)}"/></svg><b>${pct(g)}%</b></span>`;
  $('#tGoal').title = `Objectif du jour : ${todayXP()} / ${S.set.goal} XP`;
  $('#tLevel').innerHTML = octIcon(levelOf(S.total.xp));
  $('#tLevel').title = `Niveau ${levelOf(S.total.xp)} · ${S.total.xp} XP`;
}

/* ============ vues ============ */
const TABS = ['parcours', 'revision', 'stats', 'cours'];
let tab = 'parcours';
function show(t) {
  tab = TABS.includes(t) ? t : 'parcours';
  TABS.forEach(x => {
    $('#v-' + x).hidden = x !== tab;
    const a = $(`[data-tab=${x}]`);
    if (x === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  renderTop();
  VIEW[tab]();
}
let installEvt = null;
const VIEW = {
  parcours() {
    const v = $('#v-parcours');
    if (!PACKS.length) { v.innerHTML = `<div class="empty"><h2>Aucun cours</h2><p>${esc(loadErr || 'Ajoute un cours depuis l\'onglet Cours.')}</p><a class="btn" href="#cours">Ajouter un cours</a></div>`; return; }
    const p = PACKS.find(x => x.id === S.sel) || PACKS[0];
    const items = p.unites.flatMap(u => itemsOf(p, u));
    const m = mastery(items), due = items.filter(isDue).length;
    const rec = p.unites.findIndex(u => mastery(itemsOf(p, u)) < .8);
    const offs = [0, 56, 84, 56, 0, -56, -84, -56];
    v.innerHTML = `
      ${installEvt ? `<div class="card rowb" style="margin-top:0"><div><h3>Installer Octet</h3><small class="muted">Accès direct depuis l'écran d'accueil, même hors ligne.</small></div><button class="btn sm" data-a="install">Installer</button></div>` : ''}
      <div class="chips" role="group" aria-label="Choisir un cours">${PACKS.map(x => `<button class="chip" style="--c:${x._c}" data-a="sel" data-p="${esc(x.id)}" aria-pressed="${x.id === p.id}"><i style="background:${x._c}"></i>${esc(packShort(x))}</button>`).join('')}</div>
      <div class="head" style="--c:${p._c}">
        <svg class="deco" viewBox="0 0 100 100" aria-hidden="true"><polygon points="${octPts(50, 50, 48)}" fill="#fff"/></svg>
        <small>${esc(p.matiere || '')}</small>
        <h2>${esc(p.titre)}</h2>
        <div class="row"><div class="bar"><i style="width:${pct(m)}%"></i></div><span>${pct(m)} % maîtrisé</span></div>
        <div class="row" style="margin-top:14px;flex-wrap:wrap">
          <button class="btn sm ghost" data-a="mix" data-p="${esc(p.id)}">Réviser tout le cours</button>
          ${due ? `<span>${due} à revoir</span>` : ''}
        </div>
      </div>
      <div class="path">${p.unites.map((u, i) => {
        const it = itemsOf(p, u), um = mastery(it), lv = Math.min(5, S.lessons[unitKey(p, u)] || 0);
        return `<button class="node" style="transform:translateX(${offs[i % 8]}px)" data-a="unit" data-u="${i}" aria-label="Unité ${i + 1} : ${esc(u.titre)}, ${pct(um)} % maîtrisé">
          ${i === rec ? '<span class="bubble">Commencer</span>' : ''}
          <span class="oct"><svg viewBox="0 0 86 86" aria-hidden="true"><polygon points="${octPts(43, 43, 41)}" fill="none" stroke="var(--line)" stroke-width="5" stroke-linejoin="round"/>${um > 0 ? `<polygon points="${octPts(43, 43, 41)}" fill="none" stroke="${p._c}" stroke-width="5" stroke-linejoin="round" pathLength="100" stroke-dasharray="${Math.max(1, pct(um))} 100"/>` : ''}<polygon points="${octPts(43, 48, 32)}" fill="#000" opacity=".25"/><polygon points="${octPts(43, 43, 32)}" fill="${p._c}"/><polygon points="${octPts(43, 40, 22)}" fill="#fff" opacity=".12"/></svg><b>${i + 1}</b>${um >= .8 ? `<span class="ok" style="color:#00a86b">${IC.check}</span>` : ''}</span>
          ${lv ? `<i class="lvl">niv. ${lv}</i>` : ''}
          <span>${esc(u.titre)}</span><em>${pct(um)} % · ${u.questions.length} questions</em>
        </button>`;
      }).join('')}</div>`;
  },
  revision() {
    const v = $('#v-revision');
    const all = allItems(), due = all.filter(isDue), errs = all.filter(it => { const s = S.prog[it.k]; return s && s.w > 0 && s.b <= 1; });
    v.innerHTML = `
      <h1>Révision</h1>
      <p class="muted">La répétition espacée te repropose chaque question au bon moment : le lendemain, puis 3, 7, 16 et 35 jours plus tard. Une erreur la renvoie au début.</p>
      <div class="card"><div class="rowb"><h3>À revoir maintenant</h3><b style="font-size:22px">${due.length}</b></div>
        <p class="muted">${due.length ? 'Questions arrivées à échéance, tous cours confondus.' : 'Rien à revoir pour l\'instant. Avance dans le parcours ou entraîne-toi librement.'}</p>
        <button class="btn w" data-a="due" ${due.length ? '' : 'disabled'}>Réviser ${Math.min(due.length, 12) || ''} questions</button></div>
      <div class="card"><div class="rowb"><h3>Mes erreurs récentes</h3><b style="font-size:22px">${errs.length}</b></div>
        <p class="muted">Les questions ratées que tu n'as pas encore bien réussies depuis.</p>
        <button class="btn ghost w" data-a="errs" ${errs.length ? '' : 'disabled'}>Retravailler mes erreurs</button></div>
      <h2 style="margin:22px 0 10px">Entraînement par cours</h2>
      <div class="list">${PACKS.map(p => {
        const it = p.unites.flatMap(u => itemsOf(p, u));
        return `<button class="item" style="--c:${p._c}" data-a="mix" data-p="${esc(p.id)}"><span class="sq">${esc(packGlyph(p))}</span><div><b>${esc(p.titre)}</b><small>${esc(p.matiere || '')} · ${pct(mastery(it))} % · ${it.filter(isDue).length} à revoir</small></div>${IC.chev}</button>`;
      }).join('')}</div>`;
  },
  stats() {
    const v = $('#v-stats');
    const xp = S.total.xp, lv = levelOf(xp), lo = xpFor(lv), hi = xpFor(lv + 1);
    const all = allItems(), boxes = [0, 0, 0, 0, 0, 0]; let unseen = 0;
    all.forEach(it => { const s = S.prog[it.k]; if (s) boxes[s.b]++; else unseen++; });
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * DAY); return { k: dkey(d), l: d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '') }; });
    const maxD = Math.max(S.set.goal, ...days.map(d => S.xp[d.k] || 0));
    const acc = S.total.ans ? pct(S.total.ok / S.total.ans) : 0;
    const boxLbl = ['Boîte 0 · à reprendre', 'Boîte 1 · revoir demain', 'Boîte 2 · 3 jours', 'Boîte 3 · 7 jours', 'Boîte 4 · 16 jours', 'Boîte 5 · 35 jours'];
    v.innerHTML = `
      <h1>Progrès</h1>
      <div class="card"><div class="rowb"><div class="rowb" style="justify-content:flex-start"><span style="width:46px;height:46px;display:block">${octIcon(lv)}</span><div><small class="muted">Niveau</small><h2>Niveau ${lv}</h2></div></div><b style="font-size:20px">${xp} XP</b></div>
        <div class="bar" style="margin-top:12px"><i style="width:${pct((xp - lo) / (hi - lo))}%"></i></div><small class="muted">${hi - xp} XP avant le niveau ${lv + 1}</small></div>
      <div class="grid2">
        <div class="stat"><span class="flame">${IC.flame}</span><div><b>${streakNow()} j</b><small>Série · record ${S.streak.best} j</small></div></div>
        <div class="stat">${IC.target}<div><b>${todayXP()} / ${S.set.goal}</b><small>XP aujourd'hui</small></div></div>
        <div class="stat">${IC.brain}<div><b>${boxes[3] + boxes[4] + boxes[5]} / ${all.length}</b><small>Questions bien ancrées</small></div></div>
        <div class="stat">${IC.bolt}<div><b>${acc} %</b><small>Précision · ${S.total.ans} réponses</small></div></div>
      </div>
      <div class="card"><h3>7 derniers jours</h3><div class="week">${days.map(d => { const x = S.xp[d.k] || 0; return `<div><b>${x || ''}</b><i class="${x ? '' : 'z'}" style="height:${Math.max(4, x / maxD * 100)}%"></i><small>${esc(d.l)}</small></div>`; }).join('')}</div></div>
      <div class="card"><h3>Ta mémoire (boîtes de Leitner)</h3><p class="muted" style="font-size:14px">Chaque bonne réponse fait monter la question d'une boîte, chaque erreur la renvoie en boîte 0.</p>
        <div class="list" style="gap:8px">${[['Jamais vues', unseen, 'var(--line)'], ...boxes.map((n, i) => [boxLbl[i], n, ['#e0244d', '#ff7a00', '#f5b800', '#7cc46b', '#00a86b', '#00794d'][i]])].map(([l, n, c]) => `<div><div class="rowb" style="font-size:14px;font-weight:700"><span>${l}</span><span>${n}</span></div><div class="bar" style="height:8px"><i style="width:${all.length ? n / all.length * 100 : 0}%;background:${c}"></i></div></div>`).join('')}</div></div>
      <div class="card"><h3>Par cours</h3><div class="list" style="gap:10px">${PACKS.map(p => { const m = mastery(p.unites.flatMap(u => itemsOf(p, u))); return `<div><div class="rowb" style="font-size:14px;font-weight:700"><span>${esc(packShort(p))}</span><span>${pct(m)} %</span></div><div class="bar"><i style="width:${pct(m)}%;background:${p._c}"></i></div></div>`; }).join('')}</div></div>
      <div class="card"><h3>Badges</h3><div class="badges">${BADGES.map(b => `<div class="badge ${S.badges[b.id] ? '' : 'no'}">${badgeSVG(!!S.badges[b.id], b.g)}${esc(b.t)}<br><small class="muted" style="font-weight:500">${esc(b.d)}</small></div>`).join('')}</div></div>
      <div class="card"><h3>Réglages</h3>
        <p style="font-weight:700;margin:10px 0 6px">Objectif quotidien</p>
        <div class="seg">${[20, 50, 100, 150].map(n => `<button data-a="goal" data-n="${n}" aria-pressed="${S.set.goal === n}">${n} XP</button>`).join('')}</div>
        <p style="font-weight:700;margin:14px 0 6px">Questions par leçon</p>
        <div class="seg">${[5, 8, 12, 16].map(n => `<button data-a="len" data-n="${n}" aria-pressed="${S.set.len === n}">${n}</button>`).join('')}</div>
        <label class="switch" style="margin-top:10px">Sons <input type="checkbox" data-set="sound" ${S.set.sound ? 'checked' : ''}></label>
        <label class="switch">Vibrations en cas d'erreur <input type="checkbox" data-set="vibe" ${S.set.vibe ? 'checked' : ''}></label>
      </div>
      <div class="card"><h3>Sauvegarde</h3>
        <p class="muted" style="font-size:14px">${storageOK ? 'Ta progression est enregistrée sur cet appareil, dans ce navigateur. Exporte-la pour la garder ou la passer sur un autre appareil.' : 'Le stockage local est bloqué ici : ta progression sera perdue à la fermeture. Exporte-la avant de partir.'}</p>
        <div class="list"><button class="btn ghost w" data-a="export">Exporter ma progression</button><button class="btn ghost w" data-a="importprog">Restaurer une sauvegarde</button><button class="link" data-a="reset">Remettre à zéro</button></div></div>`;
  },
  cours() {
    const v = $('#v-cours');
    const nq = PACKS.reduce((a, p) => a + p.unites.reduce((b, u) => b + u.questions.length, 0), 0);
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    v.innerHTML = `
      <h1>Cours</h1>
      <p class="muted">${PACKS.length} cours · ${nq} questions${loadErr ? ` · <span class="err-msg">${esc(loadErr)}</span>` : ''}</p>
      <div class="list">${PACKS.map(p => `<div class="item" style="--c:${p._c}"><span class="sq">${esc(packGlyph(p))}</span><div><b>${esc(p.titre)}</b><small>${esc(p.matiere || '')} · ${p.unites.length} unités · ${p.unites.reduce((a, u) => a + u.questions.length, 0)} questions${p._imported ? ' · importé' : ''}</small>${p.source ? `<small>Source : ${esc(p.source)}</small>` : ''}</div>${p._imported ? `<button class="btn sm ghost" data-a="delpack" data-p="${esc(p.id)}" aria-label="Retirer ce cours">Retirer</button>` : ''}</div>`).join('')}</div>
      <div class="card"><h3>Ajouter un cours</h3>
        <p class="muted" style="font-size:15px">Un cours est un fichier <code>.json</code> au format Octet. Pour en créer un :</p>
        <ol style="padding-left:20px;margin:8px 0 14px;font-size:15px">
          <li>donne le PDF du cours à Claude avec le prompt ci-dessous (ou demande-lui simplement « fais-moi un pack Octet ») ;</li>
          <li>récupère le fichier <code>.json</code> produit ;</li>
          <li>importe-le ici. Il apparaît aussitôt dans le parcours.</li>
        </ol>
        <div class="list">
          <button class="btn ghost w" data-a="prompt">Copier le prompt de génération</button>
          <label class="btn w" tabindex="0">Importer un fichier .json<input type="file" id="fileIn" accept=".json,application/json" hidden></label>
        </div>
        <details style="margin-top:10px"><summary>… ou coller le JSON directement</summary><textarea id="pasteIn" placeholder='{ "format": "octet-cours/1", … }'></textarea><button class="btn sm" data-a="paste" style="margin-top:8px">Importer le texte</button></details>
        <div id="impMsg" aria-live="polite"></div>
      </div>
      ${standalone ? '' : `<div class="card"><h3>Installer sur ton téléphone</h3>
        ${installEvt ? '<button class="btn w" data-a="install" style="margin:8px 0">Installer Octet</button>' : ''}
        <p style="font-size:15px"><b>Android (Chrome)</b> : menu ⋮ → « Installer l'application » ou « Ajouter à l'écran d'accueil ».</p>
        <p style="font-size:15px"><b>iPhone (Safari)</b> : bouton Partager → « Sur l'écran d'accueil ».</p>
        <p class="muted" style="font-size:14px">L'appli doit être servie en HTTPS (GitHub Pages, Netlify…) pour s'installer et fonctionner hors ligne.</p></div>`}
      <p class="muted" style="font-size:13px;text-align:center">Octet v${VERSION}</p>`;
    $('#fileIn').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      importPackText(await f.text());
      e.target.value = '';
    });
  }
};

/* ============ import / export ============ */
function importPackText(txt) {
  const box = $('#impMsg');
  let p;
  try { p = JSON.parse(txt.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); }
  catch (e) { box.innerHTML = `<p class="err-msg">Ce n'est pas du JSON valide : ${esc(e.message)}</p>`; return; }
  const errs = validatePack(p);
  if (errs.length) { box.innerHTML = `<p class="err-msg">Pack refusé :</p><ul class="err-msg" style="font-size:14px">${errs.slice(0, 10).map(x => `<li>${esc(x)}</li>`).join('')}${errs.length > 10 ? `<li>… et ${errs.length - 10} autres</li>` : ''}</ul>`; return; }
  const clean = JSON.parse(JSON.stringify(p));
  const i = S.imported.findIndex(x => x.id === p.id);
  const replaced = i >= 0 || PACKS.some(x => x.id === p.id);
  if (i >= 0) S.imported[i] = clean; else S.imported.push(clean);
  S.sel = p.id; save();
  loadPacks().then(() => {
    show('cours');
    const n = p.unites.reduce((a, u) => a + u.questions.length, 0);
    const nu = p.unites.length;
    $('#impMsg').innerHTML = `<p class="ok-msg">« ${esc(p.titre)} » ${replaced ? 'mis à jour' : 'ajouté'} : ${nu} unité${nu > 1 ? 's' : ''}, ${n} question${n > 1 ? 's' : ''}.${replaced ? ' Ta progression sur les questions existantes est conservée.' : ' Retrouve-le dans le Parcours.'}</p>`;
  });
}
const PROMPT = `Transforme le cours joint en pack de révision pour mon appli Octet (fiches façon Duolingo).
Réponds UNIQUEMENT par un JSON valide, sans texte autour, de la forme :
{"format":"octet-cours/1","id":"…","matiere":"…","titre":"CMx · …","court":"…","couleur":"#RRGGBB","source":"…","unites":[{"id":"u1","titre":"…","resume":"…","questions":[…]}]}

Champs du pack :
- id : identifiant unique en minuscules avec tirets (ex. reseaux-cm3)
- matiere : nom de la matière ; titre : « CMx · titre du cours » ; court : étiquette de 20 caractères max (ex. « Réseaux · CM3 »)
- couleur : une couleur foncée lisible avec du texte blanc ; source : nom du fichier PDF

Types de questions (chaque question a "id", "type", "q" et "expl") :
- qcm : "choix" (4 propositions) et "rep" = index de la bonne (0 = la première)
- multi : comme qcm, mais "rep" = liste des index corrects
- vf : "q" est une affirmation, "rep" = true ou false
- saisie : "rep" = liste des réponses acceptées (nombre, mot, formule courte), variantes d'écriture comprises
- trous : "q" contient ___ pour chaque trou, "rep" = mots attendus dans l'ordre, "intrus" = 2 ou 3 mots pièges
- paires : "paires" = 3 à 5 couples [gauche, droite] à associer
- ordre : "items" = 3 à 6 étapes dans le BON ordre (l'appli les mélange)
- carte : flashcard, "rep" = réponse complète (pas de "expl" nécessaire)

Règles :
- 3 à 6 unités qui suivent le plan du cours, 8 à 12 questions par unité ; ids "q1", "q2"… uniques dans tout le pack.
- Varie les types : environ 45 % qcm, 15 % vf, 15 % paires, 10 % saisie, le reste en ordre, trous, carte et multi.
- Chaque réponse doit être vérifiable dans le cours. Si le cours contient une coquille, corrige-la ou évite la question.
- "expl" : 1 ou 2 phrases qui expliquent pourquoi, comme un bon prof.
- Distracteurs plausibles ; jamais « toutes les réponses » ni « aucune ».
- Mise en forme possible : \`code\`, **gras**, \`\`\` pour un bloc de code, \\n pour un retour à la ligne. Maths en Unicode (x², ≤, Σ, xᵢ, 2ⁿ).
- N'utilise pas de guillemets droits dans les textes : écris « ».`;

function exportProgress() {
  const data = JSON.stringify({ app: 'octet', exported: new Date().toISOString(), state: S });
  const sh = openSheet(`<h2>Exporter ma progression</h2><p class="muted">Garde ce texte (ou le fichier) en lieu sûr, puis utilise « Restaurer une sauvegarde » sur l'autre appareil.</p><textarea readonly>${esc(data)}</textarea><button class="btn w" data-x="copy">Copier</button><button class="btn ghost w" data-x="dl">Télécharger le fichier</button>`);
  sh.addEventListener('click', e => {
    const b = e.target.closest('[data-x]'); if (!b) return;
    if (b.dataset.x === 'copy') copyText(data, 'Sauvegarde copiée');
    else {
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = `octet-sauvegarde-${dkey()}.json`; document.body.appendChild(a); a.click(); a.remove(); toast('Téléchargement lancé'); }
      catch (err) { toast('Téléchargement impossible ici : utilise Copier'); }
    }
  });
}
function importProgress() {
  const sh = openSheet(`<h2>Restaurer une sauvegarde</h2><p class="muted">Colle le texte exporté. Ta progression actuelle sur cet appareil sera remplacée.</p><textarea id="restoreIn"></textarea><button class="btn w" data-x="go">Restaurer</button><p id="restoreMsg"></p>`);
  sh.addEventListener('click', async e => {
    if (!e.target.closest('[data-x=go]')) return;
    try {
      const d = JSON.parse($('#restoreIn').value);
      if (d.app !== 'octet' || !d.state || typeof d.state.prog !== 'object') throw new Error('format');
      const f = fresh();
      S = { ...f, ...d.state, streak: { ...f.streak, ...d.state.streak }, total: { ...f.total, ...d.state.total }, set: { ...f.set, ...d.state.set } };
      save(); closeSheet(); await loadPacks(); show(tab); toast('Progression restaurée');
    } catch (err) { $('#restoreMsg').innerHTML = '<span class="err-msg">Ce texte n\'est pas une sauvegarde Octet valide.</span>'; }
  });
}

/* ============ fiche d'unité ============ */
function answerHTML(q) {
  switch (q.type) {
    case 'qcm': return fmt(q.choix[q.rep]);
    case 'multi': return q.rep.map(i => '• ' + fmt(q.choix[i])).join('<br>');
    case 'vf': return q.rep ? 'Vrai' : 'Faux';
    case 'saisie': return fmt(q.rep[0]);
    case 'trous': return q.q.split('___').map((s, i) => fmt(s) + (i < q.rep.length ? `<b>${esc(q.rep[i])}</b>` : '')).join('');
    case 'paires': return q.paires.map(p => fmt(p[0]) + ' → ' + fmt(p[1])).join('<br>');
    case 'ordre': return q.items.map((t, i) => (i + 1) + '. ' + fmt(t)).join('<br>');
    case 'carte': return fmt(q.rep);
  }
  return '';
}
function openUnit(p, ui) {
  const u = p.unites[ui], it = itemsOf(p, u), m = mastery(it), due = it.filter(isDue).length, n = Math.min(S.set.len, it.length);
  const sh = openSheet(`
    <small style="color:${p._c};font-weight:800">Unité ${ui + 1} · ${esc(packShort(p))}</small>
    <h2>${esc(u.titre)}</h2>
    ${u.resume ? `<p class="muted">${esc(u.resume)}</p>` : ''}
    <div class="grid2"><div class="stat">${IC.brain}<div><b>${pct(m)} %</b><small>maîtrisé</small></div></div><div class="stat">${IC.target}<div><b>${it.length}</b><small>questions · ${due} à revoir</small></div></div></div>
    <button class="btn w" data-x="go">Leçon · ${n} questions</button>
    <button class="btn ghost w" data-x="fiche">Lire la fiche de l'unité</button>`);
  sh.addEventListener('click', e => {
    const b = e.target.closest('[data-x]'); if (!b) return;
    if (b.dataset.x === 'go') { closeSheet(); startLesson(pick(it, n), { title: u.titre, color: p._c, unit: unitKey(p, u), pack: p.id }); }
    else {
      closeSheet();
      openSheet(`<small style="color:${p._c};font-weight:800">Fiche · unité ${ui + 1}</small><h2>${esc(u.titre)}</h2><div class="fiche">${u.questions.map(q => `<article><p>${fmt(q.q)}</p><p class="a">${answerHTML(q)}</p>${q.expl ? `<p class="muted">${fmt(q.expl)}</p>` : ''}</article>`).join('')}</div><button class="btn w" data-a="close">Fermer</button>`);
    }
  });
}

/* ============ actions (délégation) ============ */
const ACT = {
  sel: el => { S.sel = el.dataset.p; save(); VIEW.parcours(); },
  unit: el => { const p = PACKS.find(x => x.id === S.sel); if (p) openUnit(p, +el.dataset.u); },
  mix: el => { const p = PACKS.find(x => x.id === el.dataset.p); if (!p) return; startLesson(pick(p.unites.flatMap(u => itemsOf(p, u)), Math.max(12, S.set.len)), { title: 'Révision · ' + packShort(p), color: p._c, pack: p.id }); },
  due: () => { const d = allItems().filter(isDue).sort((a, b) => S.prog[a.k].d - S.prog[b.k].d).slice(0, 12); if (d.length) startLesson(shuffle(d), { title: 'Révision du jour', color: '#00a86b' }); },
  errs: () => { const d = allItems().filter(it => { const s = S.prog[it.k]; return s && s.w > 0 && s.b <= 1; }).sort((a, b) => S.prog[b.k].l - S.prog[a.k].l).slice(0, 12); if (d.length) startLesson(shuffle(d), { title: 'Mes erreurs', color: '#e0244d' }); },
  goal: el => { S.set.goal = +el.dataset.n; save(); show('stats'); },
  len: el => { S.set.len = +el.dataset.n; save(); show('stats'); },
  export: exportProgress,
  importprog: importProgress,
  reset: async () => { if (await ask('Tout remettre à zéro ?', 'XP, séries, badges et progression seront effacés. Les cours importés et tes réglages sont conservés.', 'Remettre à zéro', true)) { const keep = { imported: S.imported, set: S.set, sel: S.sel }; S = { ...fresh(), ...keep }; save(); show('stats'); toast('Progression remise à zéro'); } },
  prompt: () => copyText(PROMPT, 'Prompt copié : colle-le dans Claude avec ton PDF'),
  paste: () => importPackText($('#pasteIn').value),
  delpack: async el => { const p = PACKS.find(x => x.id === el.dataset.p); if (!p) return; if (await ask('Retirer ce cours ?', `« ${p.titre} » sera retiré de l'appli. Ta progression sur ses questions est conservée si tu le réimportes.`, 'Retirer', true)) { S.imported = S.imported.filter(x => x.id !== p.id); save(); await loadPacks(); show('cours'); } },
  install: async () => { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (e) {} installEvt = null; show(tab); },
  close: () => closeSheet()
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (el && ACT[el.dataset.a]) { e.preventDefault(); ACT[el.dataset.a](el); }
});
document.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.set;
  if (k) { S.set[k] = e.target.checked; save(); }
});
$$('.tabs a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const t = a.dataset.tab; try { if (location.hash !== '#' + t) history.replaceState(null, '', '#' + t); } catch (err) {} show(t); window.scrollTo(0, 0); }));
window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (TABS.includes(t) && t !== tab) show(t); });

/* ============ moteur de leçon ============ */
const ov = $('#lesson'), fb = $('#fb');
let L = null, cur = null;
const PRAISE = ['Bien joué !', 'Excellent !', 'Parfait !', 'Exact !', 'Bravo !', 'Impeccable !', 'Tu gères !'];

function startLesson(items, meta) {
  if (!items.length) return;
  L = { meta, queue: items.map(it => ({ ...it, tries: 0 })), total: items.length, done: 0, xp: 0, firstOk: 0, wrong: 0, combo: 0, maxCombo: 0, t0: Date.now(), state: 'ask', lv0: levelOf(S.total.xp), m0: meta.unit ? mastery(items[0] ? itemsOf(items[0].p, items[0].u) : []) : null };
  ov.innerHTML = `<div class="lt"><button class="x" id="lquit" aria-label="Quitter la leçon">${IC.close}</button><div class="bar"><i id="lbar" style="width:0%;background:${meta.color}"></i></div><div class="combo" id="lcombo"></div></div>
    <div class="lb" id="lbody"><div class="lw" id="lq"></div></div>
    <div class="lf" id="lfoot"></div>`;
  ov.hidden = false;
  document.body.style.overflow = 'hidden';
  $('#lquit').onclick = quitLesson;
  nextQuestion();
}
async function quitLesson() {
  if (!L) return;
  if (L.state === 'end' || await ask('Quitter la leçon ?', 'Tes réponses déjà données comptent pour la révision, mais l\'XP de cette leçon sera perdue.', 'Quitter', true)) closeLesson();
}
function closeLesson() {
  hideFb(); ov.hidden = true; ov.innerHTML = ''; L = null; cur = null; document.body.style.overflow = '';
  show(tab);
}
function updateTop() {
  $('#lbar').style.width = pct(L.done / L.total) + '%';
  $('#lcombo').innerHTML = L.combo >= 2 ? IC.flame + L.combo : '';
  $('#lcombo').title = L.combo >= 2 ? `${L.combo} bonnes réponses d'affilée` : '';
}
function setFoot(html) { $('#lfoot').innerHTML = html; }
function mainBtn(label, enabled, fn) {
  setFoot(`<button class="btn w" id="lmain" ${enabled ? '' : 'disabled'}>${esc(label)}</button>`);
  $('#lmain').onclick = fn;
}
const api = {
  ready: b => { const m = $('#lmain'); if (m) m.disabled = !b; },
  auto: () => doCheck(),
  submit: () => { const m = $('#lmain'); if (m && !m.disabled) doCheck(); }
};
function nextQuestion() {
  hideFb();
  if (!L.queue.length) return finish();
  cur = L.queue.shift();
  L.state = 'ask';
  const q = cur.q, retry = cur.tries > 0;
  const intro = { trous: 'Complète la phrase avec les bonnes étiquettes.', carte: 'Réponds de tête, puis retourne la carte.' }[q.type];
  $('#lq').innerHTML = `<p class="qtag" style="--c:${L.meta.color}"><i></i>${esc(cur.u.titre)}${retry ? ' · on retente !' : ''}</p>
    <div class="qtext">${intro ? esc(intro) : fmt(q.q)}</div><div id="qa"></div>`;
  $('#lbody').scrollTop = 0;
  const box = $('#qa');
  if (q.type === 'carte') {
    cur.r = R.carte(q, box);
    mainBtn('Retourner la carte', true, () => {
      cur.r.flip();
      setFoot(`<div class="two"><button class="btn red" id="lno">À revoir</button><button class="btn" id="lyes">Je savais</button></div>`);
      $('#lno').onclick = () => { L.state = 'fb'; onResult(false); };
      $('#lyes').onclick = () => { L.state = 'fb'; onResult(true); };
    });
  } else {
    mainBtn(q.type === 'paires' ? 'Associe toutes les paires' : 'Vérifier', false, () => doCheck());
    cur.r = R[q.type](q, box, api);
  }
  updateTop();
}
function doCheck() {
  if (!L || L.state !== 'ask') return;
  L.state = 'fb';
  const r = cur.r.check();
  onResult(r.ok, r.right, r.note, cur.q.type === 'saisie' && !r.ok);
}
function onResult(ok, right = '', note = '', canOverride = false) {
  const it = cur;
  it.tries++;
  const first = it.tries === 1;
  it.snap = S.prog[it.k] ? { ...S.prog[it.k] } : null;
  it.pc = L.combo;
  record(it.k, ok, first);
  let extra = note ? `<p><b>${esc(note)}</b></p>` : '';
  if (ok) {
    L.done++;
    L.xp += first ? 10 : 5;
    if (first) { L.firstOk++; L.combo++; L.maxCombo = Math.max(L.maxCombo, L.combo); if (L.combo % 5 === 0) { L.xp += 5; extra += `<p><b>${L.combo} bonnes réponses d'affilée : +5 XP bonus</b></p>`; } }
  } else {
    L.wrong++; L.combo = 0;
    if (it.tries < 3) L.queue.push(it); else L.done++;
  }
  S.total.ans++; if (ok) S.total.ok++;
  save();
  sound(ok ? 'ok' : 'bad'); if (!ok) buzz();
  updateTop();
  if (it.q.type === 'carte') { setTimeout(nextQuestion, 120); return; }
  showFb(ok, right, it.q.expl, extra, canOverride);
}
function showFb(ok, right, expl, extra, canOverride) {
  fb.className = 'fb on ' + (ok ? 'good' : 'bad');
  fb.firstElementChild.innerHTML = `<h3>${ok ? IC.check : IC.cross}${ok ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : 'Pas tout à fait…'}</h3>
    <div class="ex">${!ok && right ? `<b class="l">Bonne réponse :</b><div style="margin-bottom:6px">${right}</div>` : ''}${extra || ''}${expl ? `<p>${fmt(expl)}</p>` : ''}</div>
    ${canOverride ? '<button class="link" id="fbover">J\'avais juste (faute de frappe) : compter comme bon</button>' : ''}
    <button class="btn w" id="fbgo">Continuer</button>`;
  $('#lbody').style.paddingBottom = '55vh';
  $('#fbgo').onclick = nextQuestion;
  if (canOverride) $('#fbover').onclick = overrideOk;
  setFoot('');
  setTimeout(() => { const b = $('#fbgo'); if (b) b.focus({ preventScroll: true }); }, 60);
}
function hideFb() { fb.className = 'fb'; const lb = $('#lbody'); if (lb) lb.style.paddingBottom = ''; }
function overrideOk() {
  const it = cur;
  if (it.snap) S.prog[it.k] = it.snap; else delete S.prog[it.k];
  const ix = L.queue.lastIndexOf(it);
  if (ix >= 0) L.queue.splice(ix, 1); else L.done--;
  it.tries--; L.wrong--; L.combo = it.pc; S.total.ans--;
  onResult(true);
}
function finish() {
  L.state = 'end';
  const perfect = L.wrong === 0;
  if (perfect) L.xp += 10;
  const secs = Math.round((Date.now() - L.t0) / 1000);
  const acc = L.total ? L.firstOk / L.total : 0;
  S.total.xp += L.xp;
  S.xp[dkey()] = (S.xp[dkey()] || 0) + L.xp;
  S.total.lessons++;
  if (perfect) S.total.perfect++;
  if (L.meta.unit) S.lessons[L.meta.unit] = (S.lessons[L.meta.unit] || 0) + 1;
  if (L.meta.pack) S.total.packs[L.meta.pack] = (S.total.packs[L.meta.pack] || 0) + 1;
  const newDay = bumpStreak();
  const badges = newBadges();
  save();
  const lv = levelOf(S.total.xp);
  let mLine = '';
  if (L.meta.unit) {
    const [pid, uid] = [L.meta.pack, L.meta.unit.slice(L.meta.pack.length + 1)];
    const p = PACKS.find(x => x.id === pid), u = p && p.unites.find(x => x.id === uid);
    if (u) { const m1 = mastery(itemsOf(p, u)); mLine = `<div style="width:100%;max-width:440px"><div class="rowb" style="font-weight:700;font-size:14px"><span>Maîtrise de l'unité</span><span>${pct(L.m0)} % → ${pct(m1)} %</span></div><div class="bar"><i style="width:${pct(L.m0)}%;background:${L.meta.color}" id="mres" data-w="${pct(m1)}"></i></div></div>`; }
  }
  sound('done');
  const goalHit = todayXP() >= S.set.goal && todayXP() - L.xp < S.set.goal;
  ov.innerHTML = `<div class="res">
      <div class="hero"><svg viewBox="0 0 150 150" aria-hidden="true"><polygon points="${octPts(75, 82, 62)}" fill="#00794d"/><polygon points="${octPts(75, 75, 62)}" fill="${perfect ? '#00a86b' : L.meta.color}"/><polygon points="${octPts(75, 68, 44)}" fill="#fff" opacity=".14"/><text x="75" y="90" text-anchor="middle" font-size="44" font-weight="800" fill="#fff" font-family="inherit">${pct(acc)}%</text></svg></div>
      <h1>${perfect ? 'Leçon parfaite !' : acc >= .7 ? 'Leçon terminée !' : 'Bien tenu, on continue !'}</h1>
      <p class="muted" style="margin:0">${esc(L.meta.title)}</p>
      <div class="tri">
        <div style="--c:#ff7a00"><small>XP gagnée</small><b>+${L.xp}</b></div>
        <div style="--c:#00a86b"><small>Du 1er coup</small><b>${L.firstOk}/${L.total}</b></div>
        <div style="--c:#3949ab"><small>Temps</small><b>${Math.floor(secs / 60)}:${z2(secs % 60)}</b></div>
      </div>
      ${mLine}
      ${perfect ? '<p><b>+10 XP bonus sans faute</b></p>' : ''}
      ${newDay ? `<p class="flame" style="font-weight:800">Série : ${S.streak.cur} jour${S.streak.cur > 1 ? 's' : ''} !</p>` : ''}
      ${goalHit ? '<p class="ok-msg">Objectif du jour atteint !</p>' : ''}
      ${lv > L.lv0 ? `<p style="font-weight:800">Niveau ${lv} atteint !</p>` : ''}
      ${badges.map(b => `<div class="badge" style="display:flex;align-items:center;gap:10px;text-align:left">${badgeSVG(true, b.g)}<div><b>Nouveau badge : ${esc(b.t)}</b><br><small class="muted">${esc(b.d)}</small></div></div>`).join('')}
    </div>
    <div class="lf"><button class="btn w" id="lend">Continuer</button></div>`;
  requestAnimationFrame(() => setTimeout(() => { const m = $('#mres'); if (m) m.style.width = m.dataset.w + '%'; }, 250));
  $('#lend').onclick = closeLesson;
  $('#lend').focus();
}

/* ============ rendus par type de question ============ */
function choices(q, box, multi) {
  const ord = shuffle(q.choix.map((_, i) => i)), sel = new Set();
  box.innerHTML = `${multi ? '<p class="qtag">Plusieurs réponses possibles</p>' : ''}<div class="opts">${ord.map((i, n) => `<button class="opt" data-i="${i}" aria-pressed="false"><span class="k">${n + 1}</span><span>${fmt(q.choix[i])}</span></button>`).join('')}</div>`;
  const btns = $$('.opt', box);
  btns.forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    if (multi) { if (sel.has(i)) sel.delete(i); else sel.add(i); } else { sel.clear(); sel.add(i); }
    btns.forEach(x => x.setAttribute('aria-pressed', sel.has(+x.dataset.i)));
    api.ready(sel.size > 0);
  });
  return {
    key: n => btns[n] && btns[n].click(),
    check() {
      const good = new Set(multi ? q.rep : [q.rep]);
      const ok = sel.size === good.size && [...sel].every(i => good.has(i));
      btns.forEach(b => { const i = +b.dataset.i; b.disabled = true; b.setAttribute('aria-pressed', 'false'); if (good.has(i)) b.classList.add('good'); else if (sel.has(i)) b.classList.add('bad'); });
      return { ok, right: [...good].map(i => fmt(q.choix[i])).join('<br>') };
    }
  };
}
const R = {
  qcm: (q, box) => choices(q, box, false),
  multi: (q, box) => choices(q, box, true),
  vf(q, box) {
    let v = null;
    box.innerHTML = '<div class="vf"><button class="opt" data-v="1" aria-pressed="false">Vrai</button><button class="opt" data-v="0" aria-pressed="false">Faux</button></div>';
    const btns = $$('.opt', box);
    btns.forEach(b => b.onclick = () => { v = b.dataset.v === '1'; btns.forEach(x => x.setAttribute('aria-pressed', x === b)); api.ready(true); });
    return {
      key: n => btns[n] && btns[n].click(),
      check() {
        const ok = v === q.rep;
        btns.forEach(b => { const bv = b.dataset.v === '1'; b.disabled = true; b.setAttribute('aria-pressed', 'false'); if (bv === q.rep) b.classList.add('good'); else if (bv === v) b.classList.add('bad'); });
        return { ok, right: q.rep ? 'Vrai' : 'Faux' };
      }
    };
  },
  saisie(q, box) {
    box.innerHTML = '<input class="answer" type="text" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Ta réponse" aria-label="Ta réponse">';
    const inp = $('input', box);
    inp.oninput = () => api.ready(inp.value.trim() !== '');
    setTimeout(() => inp.focus({ preventScroll: true }), 80);
    return {
      check() {
        const a = norm(inp.value);
        const ok = q.rep.some(r => norm(r) === a);
        inp.disabled = true;
        inp.style.borderColor = ok ? 'var(--em)' : 'var(--red)';
        return { ok, right: q.rep.map(r => `<code>${esc(r)}</code>`).slice(0, 2).join(' ou ') };
      }
    };
  },
  trous(q, box) {
    const parts = q.q.split('___');
    const words = shuffle([...q.rep, ...(q.intrus || [])].map((w, i) => ({ w: String(w), i })));
    const fill = q.rep.map(() => null);
    box.innerHTML = `<div class="sent">${parts.map((s, i) => fmt(s) + (i < q.rep.length ? `<span class="blank" data-b="${i}" role="button" tabindex="0" aria-label="Trou ${i + 1}">&nbsp;</span>` : '')).join('')}</div>
      <div class="tiles">${words.map((t, j) => `<button class="tile" data-t="${j}">${esc(t.w)}</button>`).join('')}</div>`;
    const blanks = $$('.blank', box), tiles = $$('.tile', box);
    const draw = () => {
      blanks.forEach((b, i) => { const t = fill[i]; b.textContent = t === null ? ' ' : words[t].w; b.classList.toggle('f', t !== null); });
      tiles.forEach((t, j) => t.classList.toggle('used', fill.includes(j)));
      api.ready(fill.every(x => x !== null));
    };
    let locked = false;
    tiles.forEach((t, j) => t.onclick = () => { if (locked) return; const e = fill.indexOf(null); if (e >= 0 && !fill.includes(j)) { fill[e] = j; draw(); } });
    blanks.forEach((b, i) => b.onclick = () => { if (locked) return; fill[i] = null; draw(); });
    return {
      check() {
        locked = true;
        const ok = fill.every((t, i) => words[t].w === String(q.rep[i]));
        blanks.forEach((b, i) => { b.style.borderColor = words[fill[i]].w === String(q.rep[i]) ? 'var(--em)' : 'var(--red)'; });
        return { ok, right: answerHTML(q) };
      }
    };
  },
  paires(q, box) {
    const n = q.paires.length;
    const Lo = shuffle([...Array(n).keys()]), Ro = shuffle([...Array(n).keys()]);
    box.innerHTML = `<div class="pairs"><div class="col">${Lo.map(i => `<button class="tile" data-s="l" data-i="${i}">${fmt(q.paires[i][0])}</button>`).join('')}</div><div class="col">${Ro.map(i => `<button class="tile" data-s="r" data-i="${i}">${fmt(q.paires[i][1])}</button>`).join('')}</div></div>`;
    let sl = null, sr = null, matched = 0, mistakes = 0;
    const tiles = $$('.tile', box);
    const usedR = new Set();
    tiles.forEach(t => t.onclick = () => {
      if (t.classList.contains('done')) return;
      if (t.dataset.s === 'l') { if (sl) sl.classList.remove('sel'); sl = sl === t ? null : t; } else { if (sr) sr.classList.remove('sel'); sr = sr === t ? null : t; }
      if (sl) sl.classList.add('sel'); if (sr) sr.classList.add('sel');
      if (sl && sr) {
        const a = sl, b = sr; sl = sr = null;
        a.classList.remove('sel'); b.classList.remove('sel');
        if (q.paires[+a.dataset.i][1] === q.paires[+b.dataset.i][1] && !usedR.has(b)) {
          usedR.add(b); a.classList.add('done'); b.classList.add('done'); a.disabled = b.disabled = true; matched++;
          if (matched === n) setTimeout(api.auto, 250);
        } else {
          mistakes++; a.classList.add('bad'); b.classList.add('bad'); sound('bad');
          setTimeout(() => { a.classList.remove('bad'); b.classList.remove('bad'); }, 450);
        }
      }
    });
    return { check: () => ({ ok: mistakes === 0, right: answerHTML(q), note: mistakes ? `${mistakes} erreur${mistakes > 1 ? 's' : ''} d'association : on reverra cette question.` : '' }) };
  },
  ordre(q, box) {
    const n = q.items.length;
    let ord = shuffle([...Array(n).keys()]);
    if (ord.every((v, i) => v === i)) ord = ord.reverse();
    const seq = [];
    box.innerHTML = `<div class="zone" id="zone"></div><div class="bank">${ord.map(i => `<button class="tile" data-i="${i}">${fmt(q.items[i])}</button>`).join('')}</div>`;
    const zone = $('#zone', box), bank = $$('.bank .tile', box);
    let locked = false;
    const draw = () => {
      zone.innerHTML = seq.map((i, p) => `<button class="tile" data-i="${i}"><b>${p + 1}.</b> ${fmt(q.items[i])}</button>`).join('');
      bank.forEach(b => b.classList.toggle('used', seq.includes(+b.dataset.i)));
      $$('.tile', zone).forEach(t => t.onclick = () => { if (locked) return; seq.splice(seq.indexOf(+t.dataset.i), 1); draw(); });
      api.ready(seq.length === n);
    };
    bank.forEach(b => b.onclick = () => { if (locked) return; const i = +b.dataset.i; if (!seq.includes(i)) { seq.push(i); draw(); } });
    draw();
    return {
      check() {
        locked = true;
        const ok = seq.every((v, i) => v === i);
        $$('.tile', zone).forEach((t, p) => { t.style.borderColor = +t.dataset.i === p ? 'var(--em)' : 'var(--red)'; });
        return { ok, right: answerHTML(q) };
      }
    };
  },
  carte(q, box) {
    box.innerHTML = `<div class="flash"><div style="font-size:19px;font-weight:700">${fmt(q.q)}</div><div class="v" hidden>${fmt(q.rep)}${q.expl ? `<p class="muted">${fmt(q.expl)}</p>` : ''}</div></div>`;
    return { flip: () => { $('.v', box).hidden = false; } };
  }
};

/* ============ clavier ============ */
document.addEventListener('keydown', e => {
  if (!scrim.hidden) { if (e.key === 'Escape') closeSheet(); return; }
  if (!L || ov.hidden) return;
  const inInput = document.activeElement && document.activeElement.tagName === 'INPUT';
  if (e.key === 'Enter') {
    e.preventDefault();
    if (fb.classList.contains('on')) { const b = $('#fbgo'); if (b) b.click(); }
    else { const m = $('#lmain') || $('#lend'); if (m && !m.disabled) m.click(); }
    return;
  }
  if (e.key === 'Escape') { quitLesson(); return; }
  if (!inInput && L.state === 'ask' && /^[1-9]$/.test(e.key) && cur && cur.r && cur.r.key) cur.r.key(+e.key - 1);
});

/* ============ installation & hors ligne ============ */
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!L) show(tab); });
window.addEventListener('appinstalled', () => { installEvt = null; toast('Octet est installé'); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  try {
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast('Nouvelle version disponible', 'Recharger', () => location.reload()); });
      });
    }).catch(() => {});
  } catch (e) { /* pas de service worker ici */ }
}

/* ============ démarrage ============ */
(async () => {
  await loadPacks();
  save();
  const t = location.hash.slice(1);
  show(TABS.includes(t) ? t : 'parcours');
  if (!storageOK) toast('Stockage bloqué : pense à exporter ta progression');
})();
}
