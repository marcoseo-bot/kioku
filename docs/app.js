/* Kioku 記憶 — appli d'entraînement de la mémoire, 100 % hors connexion.
   Données de progression : localStorage (clé kioku-v1) sur l'appareil. */
{
const K = window.KIOKU;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const view = $("#view");

/* ---------- Motifs japonais (SVG en data URI) ---------- */
const svgUrl = s => `url(data:image/svg+xml,${encodeURIComponent(s).replace(/['()]/g, c => "%" + c.charCodeAt(0).toString(16))})`;
const PAT = {
  seigaiha: [svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='40' height='20'><g fill='none' stroke='white' stroke-width='1.6'>${[18,13,8,3].map(r=>`<circle cx='20' cy='20' r='${r}'/><circle cx='0' cy='10' r='${r}'/><circle cx='40' cy='10' r='${r}'/>`).join("")}</g></svg>`), "40px 20px"],
  shippo: [svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'><g fill='none' stroke='white' stroke-width='1.6'><circle cx='0' cy='0' r='20'/><circle cx='40' cy='0' r='20'/><circle cx='0' cy='40' r='20'/><circle cx='40' cy='40' r='20'/><circle cx='20' cy='20' r='20'/></g></svg>`), "40px"],
  kikko: [svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='42' height='72'><path fill='none' stroke='white' stroke-width='1.6' d='M21 0l21 12v24L21 48 0 36V12zM21 48v24M0 12L0 0M42 12V0'/></svg>`), "42px 72px"],
  uroko: [svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='40' height='34'><path fill='white' d='M0 34L20 0l20 34z' opacity='.6'/></svg>`), "40px 34px"],
  ichimatsu: [svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'><path fill='white' d='M0 0h16v16H0zM16 16h16v16H16z' opacity='.55'/></svg>`), "32px"],
  mame: [svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24'><circle cx='6' cy='6' r='2.4' fill='white'/><circle cx='18' cy='18' r='2.4' fill='white'/></svg>`), "24px"],
  asanoha: [svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='40' height='70'><g fill='none' stroke='white' stroke-width='1.2'><path d='M20 0v70M0 11.5l40 23M0 34.5l40-23M0 35l40 23M0 58l40-23M20 0L0 35l20 35 20-35z'/></g></svg>`), "40px 70px"],
};
const SUBJ = {
  maths:      { n: "Mathématiques", k: "数", c: "#2f4a7a", p: "shippo" },
  francais:   { n: "Français",      k: "文", c: "#6d4f8c", p: "asanoha" },
  physique:   { n: "Physique",      k: "物", c: "#2f6f86", p: "kikko" },
  chimie:     { n: "Chimie",        k: "化", c: "#a86a1f", p: "kikko" },
  svt:        { n: "SVT",           k: "生", c: "#4f7136", p: "mame" },
  histoire:   { n: "Histoire",      k: "史", c: "#8a4529", p: "ichimatsu" },
  geographie: { n: "Géographie",    k: "地", c: "#2e746c", p: "ichimatsu" },
  politique:  { n: "Politique",     k: "政", c: "#6a3349", p: "uroko" },
  economie:   { n: "Économie",      k: "経", c: "#7d6620", p: "uroko" },
  anglais:    { n: "Anglais",       k: "英", c: "#1f5878", p: "seigaiha" },
  espagnol:   { n: "Espagnol",      k: "西", c: "#a63c27", p: "seigaiha" },
  japonais:   { n: "Japonais",      k: "日", c: "#9c1f36", p: "seigaiha" },
  actualite:  { n: "Actualité",     k: "新", c: "#44403a", p: "mame" },
};
const LANG = new Set(["anglais", "espagnol", "japonais"]);
const LV = ["", "Primaire", "Collège", "Lycée", "Licence", "Master", "Doctorat"];
const LVL = ["", "A1", "A2", "B1", "B2", "C1", "C2"];
const lvName = (s, l) => LANG.has(s) ? `${LVL[l]} · ${["","débutant","élémentaire","intermédiaire","avancé","autonome","maîtrise"][l]}` : LV[l];
const style = s => { const m = SUBJ[s] || SUBJ.actualite; const p = PAT[m.p]; return `--c:${m.c};--pat:${p[0]};--ps:${p[1]}`; };

/* ---------- Dates (locales) ---------- */
const pad = n => String(n).padStart(2, "0");
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dkey(new Date());
const parseD = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseD(k); d.setDate(d.getDate() + n); return dkey(d); };
const MOIS = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const JOURS = ["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];
const longDate = k => { const d = parseD(k); return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`; };

/* ---------- État ---------- */
const KEY = "kioku-v1";
const fresh = () => ({ v: 1, created: today(), levels: {}, placed: {}, cards: {}, days: {}, recent: {}, anecSeen: {}, dictees: {}, packs: [],
  settings: { perDay: 10, off: {} } });
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { S = fresh(); }
S.settings = Object.assign(fresh().settings, S.settings || {});
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Impossible d'enregistrer sur cet appareil."); } };
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* Packs importés (nouvelles questions, anecdotes, cours) */
for (const p of S.packs || []) {
  if (p.questions) K.questions.push(...p.questions.filter(q => !K.questions.some(x => x.i === q.i)));
  if (p.anecdotes) K.anecdotes.push(...p.anecdotes.filter(q => !K.anecdotes.some(x => x.i === q.i)));
  if (p.lessons) K.lessons.push(...p.lessons.filter(q => !K.lessons.some(x => x.i === q.i)));
}
const QI = {}; K.questions.forEach(q => QI[q.i] = q);
const AI = {}; K.anecdotes.forEach(a => AI[a.i] = a);
const level = s => S.levels[s] || 1;
const subjects = () => Object.keys(SUBJ).filter(s => !S.settings.off[s] && K.questions.some(q => q.s === s));

/* Une « carte » de révision est soit une question, soit le rappel d'une anecdote déjà lue */
const item = id => {
  if (QI[id]) return QI[id];
  if (AI[id]) { const a = AI[id]; return { i: id, s: "culture", l: 0, q: a.q.q, c: a.q.c, a: a.q.a, e: `${a.t}. ${a.x}`, src: a.src, anec: true }; }
  return null;
};
const subjMeta = s => s === "culture" ? { n: "Culture G · surprise", k: "豆", c: "#b4557a", p: "mame" } : SUBJ[s];
const styleOf = it => it.s === "culture" ? `--c:#b4557a;--pat:${PAT.mame[0]};--ps:${PAT.mame[1]}` : style(it.s);

/* ---------- Répétition espacée (boîtes de Leitner) ---------- */
const INTERVALS = [1, 2, 4, 8, 16, 35, 90, 180];
function grade(id, ok, given, ctx) {
  const t = today();
  const c = S.cards[id] || { box: 0, due: t, ok: 0, ko: 0, first: t };
  c.pb = c.box;
  if (ok) { c.box = Math.min(c.box + 1, INTERVALS.length - 1); c.ok++; } else { c.box = 0; c.ko++; }
  c.due = addDays(t, ok ? INTERVALS[c.box] : 1);
  c.last = t;
  S.cards[id] = c;
  const day = S.days[t] = S.days[t] || { plan: [], ans: {} };
  day.ans[id] = { ok, given: String(given ?? ""), ctx: ctx || "quiz" };
  const it = item(id);
  if (it && SUBJ[it.s] && ctx !== "test") adapt(it, ok);
  save();
}
/* Niveau qui s'adapte tout seul, sans pression */
function adapt(it, ok) {
  const s = it.s, l = level(s);
  if (it.l !== l) return;
  const r = S.recent[s] = (S.recent[s] || []).concat(ok ? 1 : 0).slice(-8);
  const n = r.length, good = r.reduce((a, b) => a + b, 0);
  const max = Math.max(...K.questions.filter(q => q.s === s).map(q => q.l));
  if (n >= 6 && good / n >= 0.8 && l < max) { S.levels[s] = l + 1; S.recent[s] = []; toast(`${SUBJ[s].k} ${SUBJ[s].n} : tu passes au niveau ${lvName(s, l + 1)} !`); }
  else if (n >= 6 && good / n <= 0.35 && l > 1) { S.levels[s] = l - 1; S.recent[s] = []; toast(`${SUBJ[s].n} : on consolide au niveau ${lvName(s, l - 1)}.`); }
}

/* ---------- Plan du jour ---------- */
function rng(seed) { let x = 0; for (const ch of seed) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
function shuffle(a, r = Math.random) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function anecdoteOf(t) {
  const day = S.days[t];
  if (day && day.anec) return AI[day.anec];
  const seen = new Set(Object.keys(S.anecSeen));
  const pool = shuffle(K.anecdotes, rng("anec" + S.created)).filter(a => !seen.has(a.i));
  const a = pool[0] || shuffle(K.anecdotes, rng(t))[0];
  return a;
}
function markAnecdote(t, a) {
  const day = S.days[t] = S.days[t] || { plan: [], ans: {} };
  if (!day.anec) { day.anec = a.i; }
  if (!S.anecSeen[a.i]) { S.anecSeen[a.i] = t; if (!S.cards[a.i]) S.cards[a.i] = { box: 1, due: addDays(t, 3), ok: 0, ko: 0, first: t }; }
  save();
}
function pickNew(s, n, used, r) {
  const l = level(s);
  const unseen = q => !S.cards[q.i] && !used.has(q.i) && q.s === s;
  for (const lv of [l, l - 1, l + 1, l - 2, l + 2]) {
    const pool = shuffle(K.questions.filter(q => q.l === lv && unseen(q)), r);
    if (pool.length) return pool.slice(0, n);
  }
  return [];
}
function buildPlan(t) {
  const day = S.days[t] = S.days[t] || { plan: [], ans: {} };
  if (day.plan.length) return day.plan;
  const r = rng(t + S.created), per = S.settings.perDay, subs = subjects();
  const due = Object.entries(S.cards).filter(([id, c]) => c.due <= t && item(id) && (!QI[id] || subs.includes(QI[id].s)))
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || a[1].box - b[1].box).map(([id]) => id);
  const plan = due.slice(0, Math.ceil(per * 0.6));
  const used = new Set(plan);
  let order = shuffle(subs, r), guard = 0;
  while (plan.length < per && guard++ < 60) {
    const s = order[guard % order.length];
    const q = pickNew(s, 1, used, r)[0];
    if (q) { plan.push(q.i); used.add(q.i); }
    if (guard > order.length * 3 && !q && plan.length >= due.length) { /* plus rien de neuf */ }
  }
  for (const id of due.slice(plan.length)) { if (plan.length >= per) break; if (!used.has(id)) plan.push(id); }
  day.plan = shuffle(plan, r);
  save();
  return day.plan;
}
const dayDone = t => { const d = S.days[t]; return !!(d && d.plan.length && d.plan.every(id => d.ans[id])); };
function streak() {
  let n = 0, t = today();
  if (!dayDone(t)) t = addDays(t, -1);
  while (dayDone(t)) { n++; t = addDays(t, -1); }
  return n;
}
const totalOk = () => Object.values(S.cards).reduce((a, c) => a + c.ok, 0);

/* ---------- Petites aides UI ---------- */
let toastT;
function toast(m) { const el = $("#toast"); el.textContent = m; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 3200); }
const srcHtml = src => src && src.length ? `<p class="src">Sources : ${src.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(" · ")}</p>` : "";
const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ぁ-んァ-ン一-龯]+/g, " ").trim();

/* ---------- Bonsaï qui fleurit ---------- */
function treeSvg(n) {
  const r = rng("bonsai");
  const pts = [];
  const clusters = [[150, 95, 70], [95, 120, 45], [215, 125, 48], [150, 60, 40], [70, 85, 30], [235, 85, 32]];
  for (let i = 0; i < 150; i++) { const [cx, cy, rad] = clusters[i % clusters.length]; const a = r() * 6.283, d = Math.sqrt(r()) * rad; pts.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.6]); }
  const shown = Math.min(n, pts.length);
  const flowers = pts.slice(0, shown).map(([x, y], i) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(i * 37) % 72})">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="2.6" ry="4.4" cy="-4" transform="rotate(${a})" fill="${i % 4 ? "#f2b8c6" : "#e98aa5"}"/>`).join("")}<circle r="1.6" fill="#c23b2a"/></g>`).join("");
  return `<svg viewBox="0 0 300 270" role="img" aria-label="Un cerisier bonsaï avec ${shown} fleurs">
  <circle cx="232" cy="56" r="26" fill="var(--shu)" opacity=".9"/>
  <g fill="none" stroke="var(--ink)" stroke-linecap="round">
   <path d="M150 232 C140 200 168 185 152 160 C140 140 120 138 100 125" stroke-width="12"/>
   <path d="M152 162 C165 140 190 135 212 128" stroke-width="9"/>
   <path d="M150 170 C155 130 148 110 150 70" stroke-width="7"/>
   <path d="M104 125 C90 112 80 100 72 88" stroke-width="5"/><path d="M200 130 C215 110 225 100 236 88" stroke-width="5"/>
  </g>
  <g fill="var(--ink)" opacity=".1">${clusters.map(([x, y, rr]) => `<ellipse cx="${x}" cy="${y}" rx="${rr}" ry="${rr * 0.55}"/>`).join("")}</g>
  ${flowers}
  <path d="M85 232 h130 l-12 26 h-106z" fill="var(--shu)"/><rect x="78" y="226" width="144" height="10" rx="3" fill="var(--ink)"/>
  </svg>`;
}

/* ---------- Vues ---------- */
const routes = {};
function go(h) { if (location.hash === "#" + h) render(); else location.hash = h; }
function render() {
  const h = (location.hash || "#accueil").slice(1);
  const [name, ...rest] = h.split("-");
  const arg = rest.join("-");
  (routes[name] || routes.accueil)(arg);
  document.querySelectorAll(".tabs a").forEach(a => a.classList.toggle("on", a.dataset.t === (name === "matiere" || name === "lecon" || name === "test" ? "cours" : name === "dictee" ? "dictees" : name)));
  window.scrollTo(0, 0);
}
addEventListener("hashchange", render);

routes.accueil = () => {
  const t = today(), plan = buildPlan(t), day = S.days[t], done = plan.filter(id => day.ans[id]).length;
  const a = anecdoteOf(t); markAnecdote(t, a);
  const n = totalOk(), st = streak(), untested = subjects().filter(s => !S.placed[s]);
  const dueTomorrow = Object.values(S.cards).filter(c => c.due <= addDays(t, 1)).length;
  view.innerHTML = `
  <section class="hero">
    <div>
      <p class="date">${longDate(t)}</p>
      <h1>${dayDone(t) ? "お疲れさま。<br>C'est fait pour aujourd'hui." : done ? "On continue ?" : "Dix questions,<br>un thé, et c'est tout."}</h1>
      <p class="big muted">${dayDone(t) ? "Ta mémoire travaille pendant que tu dors. Reviens demain." : `${plan.length - done} question${plan.length - done > 1 ? "s" : ""} t'attend${plan.length - done > 1 ? "ent" : ""} : des révisions et des nouveautés, toutes matières mélangées.`}</p>
      <div class="row" style="margin-top:14px">
        ${dayDone(t) ? `<a class="btn" href="#calendrier">Revoir mes réponses</a><a class="btn ghost" href="#entrainement">Encore un peu ?</a>` : `<a class="btn shu big" href="#quiz">${done ? "Reprendre" : "Commencer"} · ${done}/${plan.length}</a>`}
      </div>
      <div class="stats">
        <div><b>${st}</b><span>jour${st > 1 ? "s" : ""} d'affilée</span></div>
        <div><b>${n}</b><span>bonnes réponses</span></div>
        <div><b>${Object.keys(S.cards).length}</b><span>notions en mémoire</span></div>
      </div>
    </div>
    <div class="tree">${treeSvg(n)}<div class="cap">Une fleur par bonne réponse</div></div>
  </section>
  <article class="card anec">
    <div class="cat">豆知識 · Le saviez-vous ? · ${esc(a.cat)}</div>
    <h3 style="margin-top:6px">${esc(a.t)}</h3><p>${esc(a.x)}</p>${srcHtml(a.src)}
    <p class="small muted">Une question surprise sur cette anecdote reviendra dans quelques jours.</p>
  </article>
  ${untested.length ? `<article class="card"><h3>Tests de niveau</h3><p class="muted">Pour que l'appli démarre à ton niveau dans chaque matière. Quelques minutes chacun, tu peux les faire au fil des jours.</p>
    <div class="row">${untested.map(s => `<a class="btn ghost" style="${style(s)}" href="#test-${s}"><b style="font-family:var(--serif);color:var(--c)">${SUBJ[s].k}</b> ${SUBJ[s].n}</a>`).join("")}</div></article>` : ""}
  <p class="small muted">${dueTomorrow} révision${dueTomorrow > 1 ? "s" : ""} prévue${dueTomorrow > 1 ? "s" : ""} d'ici demain.</p>`;
};

/* ----- Session de questions (quiz du jour, entraînement, test, revoir) ----- */
let session = null;
function startSession(ids, mode, opts = {}) { session = { ids, i: 0, mode, ok: 0, answered: false, ...opts }; showQ(); }
routes.quiz = () => {
  const t = today(), plan = buildPlan(t), day = S.days[t];
  const left = plan.filter(id => !day.ans[id]);
  if (!left.length) return go("accueil");
  startSession(left, "jour", { total: plan.length, offset: plan.length - left.length });
};
routes.entrainement = () => {
  const r = Math.random, used = new Set(), ids = [];
  for (const s of shuffle(subjects(), r)) { const q = pickNew(s, 1, used, r)[0]; if (q) { ids.push(q.i); used.add(q.i); } if (ids.length >= 5) break; }
  if (!ids.length) { toast("Tu as vu toutes les questions disponibles. Bravo !"); return go("accueil"); }
  startSession(ids, "bonus");
};
function showQ() {
  const s = session, id = s.ids[s.i], it = item(id);
  if (!it) { s.i++; return s.i < s.ids.length ? showQ() : endSession(); }
  const m = subjMeta(it.s), total = s.total || s.ids.length, pos = (s.offset || 0) + s.i;
  s.answered = false;
  const order = it.c ? (s.order = shuffle(it.c.map((_, i) => i))) : null;
  view.innerHTML = `<div style="${styleOf(it)}">
    <div class="qhead"><span class="chip"><b>${m.k}</b>${esc(m.n)}${it.l ? " · " + esc(lvName(it.s, it.l)) : ""}</span>
    <span class="muted small">${pos + 1} / ${total}${S.cards[id] && s.mode !== "test" ? " · révision" : ""}</span></div>
    <div class="progress"><i style="width:${(pos / total) * 100}%"></i></div>
    <div class="card"><p class="qtext">${esc(it.q)}</p>
    ${it.c ? `<div class="choices">${order.map(k => `<button data-k="${k}">${esc(it.c[k])}</button>`).join("")}</div>`
      : `<form id="tf" class="row" autocomplete="off"><input id="ti" aria-label="Ta réponse" placeholder="Ta réponse" style="flex:1 1 200px"><button class="primary">Valider</button></form>`}
    <div id="fb"></div></div>
    <p class="row"><a class="btn ghost" href="#accueil">Pause</a>${s.mode === "test" ? `<span class="muted small">Test de niveau : réponds sans chercher, « je ne sais pas » compte aussi.</span><button class="ghost" id="idk">Je ne sais pas</button>` : ""}</p></div>`;
  if (it.c) view.querySelectorAll(".choices button").forEach(b => b.onclick = () => answer(+b.dataset.k));
  else { const f = $("#tf"); f.onsubmit = e => { e.preventDefault(); answer($("#ti").value); }; $("#ti").focus(); }
  const idk = $("#idk"); if (idk) idk.onclick = () => answer(null);
}
function answer(v) {
  const s = session; if (s.answered) return; s.answered = true;
  const id = s.ids[s.i], it = item(id);
  let ok, given, right;
  if (it.c) { ok = v === it.a; given = v === null ? "je ne sais pas" : it.c[v]; right = it.c[it.a];
    view.querySelectorAll(".choices button").forEach(b => { b.disabled = true; const k = +b.dataset.k; if (k === it.a) b.classList.add("good"); else if (k === v) b.classList.add("bad"); });
  } else { given = v === null ? "je ne sais pas" : v; ok = v !== null && it.a.some(x => norm(x) === norm(v)); right = it.a[0]; const f = $("#tf"); if (f) f.querySelectorAll("input,button").forEach(e => e.disabled = true); }
  if (ok) s.ok++;
  grade(id, ok, given, s.mode === "test" ? "test" : s.mode);
  if (s.mode === "test") s.res.push({ l: it.l, ok });
  const encour = ok ? ["Bien vu !", "Exact.", "Parfait.", "Oui !", "Juste."][s.i % 5] : "Pas cette fois.";
  $("#fb").innerHTML = `<div class="feedback"><p class="v ${ok ? "ok" : "no"}">${ok ? "○" : "×"} ${encour}</p>
    ${ok ? "" : `<p>Réponse : <b>${esc(right)}</b>${it.c ? "" : ` <span class="muted small">(tu as écrit « ${esc(given)} »)</span>`}</p>`}
    <p>${esc(it.e)}</p>${srcHtml(it.src)}
    ${!ok ? `<p class="small muted">${s.mode === "test" ? "" : "Elle reviendra demain, puis de plus en plus espacée quand tu la réussiras."}</p>` : ""}
    <div class="row">${!ok && !it.c && v ? `<button class="ghost" id="typo">J'avais juste (faute de frappe)</button>` : ""}<button class="primary" id="next">${s.i + 1 < s.ids.length ? "Suivant" : "Terminer"}</button></div></div>`;
  $("#next").onclick = () => { s.i++; s.i < s.ids.length ? showQ() : endSession(); };
  $("#next").focus({ preventScroll: true });
  const ty = $("#typo"); if (ty) ty.onclick = () => { const c = S.cards[id]; c.ko--; c.box = c.pb || 0; if (S.recent[it.s] && s.mode !== "test") S.recent[it.s].pop(); if (s.mode === "test") s.res.pop(), s.res.push({ l: it.l, ok: true }); grade(id, true, given, s.mode === "test" ? "test" : s.mode); s.ok++; ty.remove(); toast("Corrigé, compté juste."); };
  $("#fb").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function endSession() {
  const s = session;
  if (s.mode === "test") return endTest();
  const t = today();
  const msg = s.mode === "jour" && dayDone(t) ? "C'est fait pour aujourd'hui" : "Session terminée";
  view.innerHTML = `<div class="card" style="text-align:center">
    <div class="done-k">${s.ok >= s.ids.length / 2 ? "花" : "芽"}</div>
    <h2>${msg}</h2>
    <p class="big">${s.ok} bonne${s.ok > 1 ? "s" : ""} réponse${s.ok > 1 ? "s" : ""} sur ${s.ids.length}.</p>
    <p class="muted">${s.ok >= s.ids.length / 2 ? "Ton cerisier a pris quelques fleurs." : "Ce qui a coincé reviendra demain : c'est en se trompant qu'on retient le mieux."}</p>
    <div class="row" style="justify-content:center;margin-top:12px"><a class="btn primary" href="#accueil">Accueil</a><a class="btn ghost" href="#calendrier">Voir dans le calendrier</a><a class="btn ghost" href="#entrainement">5 de plus</a></div></div>`;
}

/* ----- Tests de niveau ----- */
routes.test = s => {
  if (!SUBJ[s]) return go("cours");
  const r = Math.random, ids = [];
  const levels = [...new Set(K.questions.filter(q => q.s === s).map(q => q.l))].sort((a, b) => a - b);
  session = null;
  view.innerHTML = `<div class="band" style="${style(s)}"><span class="k">${SUBJ[s].k}</span><h2>Test de niveau · ${SUBJ[s].n}</h2>
   <p>On commence très simple et ça monte doucement. Le test s'arrête dès que ça devient difficile. Pas de note : il sert juste à régler ton point de départ.</p>
   <button class="btn solid" id="go">C'est parti</button></div>`;
  $("#go").onclick = () => {
    const byL = levels.map(l => shuffle(K.questions.filter(q => q.s === s && q.l === l), r).slice(0, 3).map(q => q.i));
    startSession(byL[0], "test", { subj: s, byL, li: 0, levels, res: [], passed: 0 });
  };
};
function endTest() {
  const s = session, lvl = s.levels[s.li], res = s.res.filter(x => x.l === lvl);
  const good = res.filter(x => x.ok).length, pass = good >= Math.ceil(res.length * 2 / 3);
  if (pass) s.passed = lvl;
  if (pass && s.li + 1 < s.byL.length) {
    s.li++; s.ids = s.byL[s.li]; s.i = 0;
    toast(`Niveau ${lvName(s.subj, lvl)} validé, on monte d'un cran.`);
    return showQ();
  }
  const start = Math.max(1, s.passed || 1);
  S.levels[s.subj] = start; S.placed[s.subj] = today(); S.recent[s.subj] = []; save();
  view.innerHTML = `<div class="band" style="${style(s.subj)}"><span class="k">${SUBJ[s.subj].k}</span>
   <h2>Ton point de départ en ${SUBJ[s.subj].n}</h2><p class="big"><b>${lvName(s.subj, start)}</b></p>
   <p>${s.passed ? "Tu as validé les niveaux jusqu'à celui-ci. On consolide ici, et le niveau montera tout seul quand tu réussiras bien." : "On part des bases, c'est parfait pour reconstruire solidement."} Les questions ratées reviendront dans tes révisions.</p>
   <div class="row"><a class="btn solid" href="#matiere-${s.subj}">Voir les cours</a><a class="btn" href="#accueil">Accueil</a></div></div>`;
}

/* ----- Cours ----- */
routes.cours = () => {
  view.innerHTML = `<h1>学 Cours</h1><p class="muted">Des fiches courtes, une idée forte par fiche. Choisis une matière.</p>
  <div class="grid">${Object.keys(SUBJ).filter(s => !S.settings.off[s]).map(s => `<a class="subj" style="${style(s)}" href="#matiere-${s}"><span class="k">${SUBJ[s].k}</span><span class="n">${SUBJ[s].n}</span><span class="lv">${S.placed[s] ? lvName(s, level(s)) : "Test de niveau à faire"}</span></a>`).join("")}</div>`;
};
let lvTab = {};
routes.matiere = s => {
  if (!SUBJ[s]) return go("cours");
  const m = SUBJ[s], ls = K.lessons.filter(x => x.s === s), cur = lvTab[s] || level(s);
  const lvls = [...new Set(ls.map(x => x.l).concat(K.questions.filter(q => q.s === s).map(q => q.l)))].sort((a, b) => a - b);
  const qs = K.questions.filter(q => q.s === s), known = qs.filter(q => S.cards[q.i] && S.cards[q.i].box >= 2).length;
  view.innerHTML = `<div class="band" style="${style(s)}"><span class="k">${m.k}</span><h1>${m.n}</h1>
    <p>Niveau actuel : <b>${lvName(s, level(s))}</b>${S.placed[s] ? "" : " (test pas encore fait)"} · ${known}/${qs.length} questions bien ancrées</p>
    <div class="row"><a class="btn solid" href="#test-${s}">${S.placed[s] ? "Refaire le test" : "Faire le test de niveau"}</a><button class="btn" id="pr">5 questions de ${m.n.toLowerCase()}</button>${s === "francais" ? `<a class="btn" href="#dictees">書 Dictées</a>` : ""}</div></div>
    <div class="lvtabs" role="tablist">${lvls.map(l => `<button role="tab" class="${l === cur ? "on" : ""}" data-l="${l}" style="${style(s)}">${lvName(s, l)}</button>`).join("")}</div>
    <div class="card lessons">${ls.filter(x => x.l === cur).map(x => `<a href="#lecon-${x.i}"><span>${esc(x.t)}</span><span class="muted">›</span></a>`).join("") || `<p class="muted">Pas encore de fiche à ce niveau : les questions sont là, et de nouvelles fiches arriveront avec les prochains packs.</p>`}</div>`;
  view.querySelectorAll(".lvtabs button").forEach(b => b.onclick = () => { lvTab[s] = +b.dataset.l; routes.matiere(s); });
  $("#pr").onclick = () => {
    const due = qs.filter(q => S.cards[q.i] && S.cards[q.i].due <= today()).map(q => q.i);
    const ids = due.slice(0, 2).concat(pickNew(s, 5, new Set(due), Math.random).map(q => q.i)).slice(0, 5);
    if (!ids.length) return toast("Tu as déjà vu toutes les questions de cette matière !");
    startSession(ids, "matiere");
  };
};
routes.lecon = id => {
  const x = K.lessons.find(l => l.i === id); if (!x) return go("cours");
  const qs = K.questions.filter(q => q.s === x.s && q.l === x.l);
  view.innerHTML = `<p><a href="#matiere-${x.s}" class="muted">‹ ${SUBJ[x.s].n}</a></p>
  <div class="band" style="${style(x.s)}"><span class="k">${SUBJ[x.s].k}</span><span class="tag" style="color:#fff;border-color:#fff8">${lvName(x.s, x.l)}</span><h1 style="margin-top:8px">${esc(x.t)}</h1></div>
  <article class="card lesson" style="${style(x.s)}">${x.b}${srcHtml(x.src)}</article>
  ${qs.length ? `<button class="primary" id="lq">Tester ce niveau (${Math.min(5, qs.length)} questions)</button>` : ""}`;
  const b = $("#lq"); if (b) b.onclick = () => startSession(shuffle(qs).slice(0, 5).map(q => q.i), "lecon");
};

/* ----- Calendrier ----- */
let calM = null, calSel = null;
routes.calendrier = () => {
  const t = today(); if (!calM) calM = t.slice(0, 7); if (!calSel) calSel = t;
  const [y, m] = calM.split("-").map(Number), first = new Date(y, m - 1, 1), nd = new Date(y, m, 0).getDate();
  const off = (first.getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < off; i++) cells.push(`<button class="x" tabindex="-1" aria-hidden="true"></button>`);
  for (let d = 1; d <= nd; d++) {
    const k = `${y}-${pad(m)}-${pad(d)}`, day = S.days[k], n = day ? Object.keys(day.ans).length : 0;
    const cl = n === 0 ? "" : n < 5 ? "l1" : n < 10 ? "l2" : "l3";
    cells.push(`<button data-k="${k}" class="${cl} ${k === t ? "today" : ""} ${k === calSel ? "sel" : ""}" aria-label="${longDate(k)}, ${n} réponses">${d}${dayDone(k) ? "<i>●</i>" : ""}</button>`);
  }
  const sel = S.days[calSel];
  const ans = sel ? Object.entries(sel.ans) : [];
  const a = sel && sel.anec ? AI[sel.anec] : null;
  view.innerHTML = `<h1>暦 Calendrier</h1>
  <div class="card"><div class="row" style="justify-content:space-between"><button class="ghost" id="pm" aria-label="Mois précédent">‹</button><h3 style="margin:0">${MOIS[m - 1]} ${y}</h3><button class="ghost" id="nm" aria-label="Mois suivant">›</button></div>
  <div class="cal" style="margin-top:10px">${["L","M","M","J","V","S","D"].map(j => `<div class="h">${j}</div>`).join("")}${cells.join("")}</div>
  <div class="legend" style="margin-top:10px"><i></i> rien <i style="background:color-mix(in srgb,var(--shu) 18%,var(--paper))"></i> un peu <i style="background:color-mix(in srgb,var(--shu) 40%,var(--paper))"></i> bien <i style="background:var(--shu)"></i> 10 et + · ● quiz du jour fini</div></div>
  <div class="card"><h2>${longDate(calSel)}</h2>
  ${a ? `<p><span class="tag">豆知識</span> <b>${esc(a.t)}</b><br><span class="muted">${esc(a.x)}</span></p>` : ""}
  ${ans.length ? `<ul class="hist">${ans.map(([id, r]) => { const it = item(id); if (!it) return ""; const right = it.c ? it.c[it.a] : it.a[0];
     return `<li><span class="${r.ok ? "ok" : "no"}">${r.ok ? "○" : "×"}</span> <b>${esc(it.q)}</b><br><span class="small">Réponse : <b>${esc(right)}</b>${r.ok ? "" : ` · toi : ${esc(r.given)}`}</span> <span class="tag">${esc(subjMeta(it.s).n)}</span></li>`; }).join("")}</ul>
     <button class="primary" id="rv">Revoir ces ${ans.length} questions</button>` : `<p class="muted">Aucune question ce jour-là.</p>`}</div>`;
  $("#pm").onclick = () => { const d = new Date(y, m - 2, 1); calM = dkey(d).slice(0, 7); routes.calendrier(); };
  $("#nm").onclick = () => { const d = new Date(y, m, 1); calM = dkey(d).slice(0, 7); routes.calendrier(); };
  view.querySelectorAll(".cal button[data-k]").forEach(b => b.onclick = () => { calSel = b.dataset.k; routes.calendrier(); });
  const rv = $("#rv"); if (rv) rv.onclick = () => startSession(shuffle(ans.map(([id]) => id)), "revoir");
};

/* ----- Le saviez-vous ----- */
routes.savoir = () => {
  const seen = Object.entries(S.anecSeen).sort((a, b) => b[1].localeCompare(a[1]));
  const left = K.anecdotes.filter(a => !S.anecSeen[a.i]).length;
  view.innerHTML = `<h1>豆 Le saviez-vous ?</h1><p class="muted">Toutes les anecdotes déjà découvertes. Chacune revient plus tard sous forme de question surprise.</p>
  <p><button class="primary" id="more" ${left ? "" : "disabled"}>Une de plus (${left} à découvrir)</button></p>
  ${seen.map(([id, d]) => { const a = AI[id]; return a ? `<article class="card anec"><div class="cat">${esc(a.cat)} · ${longDate(d)}</div><h3 style="margin-top:6px">${esc(a.t)}</h3><p>${esc(a.x)}</p>${srcHtml(a.src)}</article>` : ""; }).join("")}`;
  $("#more").onclick = () => { const a = shuffle(K.anecdotes.filter(x => !S.anecSeen[x.i]))[0]; if (!a) return; S.anecSeen[a.i] = today(); S.cards[a.i] = S.cards[a.i] || { box: 1, due: addDays(today(), 3), ok: 0, ko: 0, first: today() }; save(); routes.savoir(); };
};

/* ----- Dictées ----- */
routes.dictees = () => {
  view.innerHTML = `<div class="band" style="${style("francais")}"><span class="k">書</span><h1>Dictées</h1><p>Écoute le texte en entier, puis groupe par groupe (la ponctuation est dictée). Écris, puis corrige : l'appli te montre chaque différence.</p></div>
  <div class="card lessons">${K.dictees.map(d => { const r = S.dictees[d.i]; return `<a href="#dictee-${d.i}"><span>${esc(d.t)} <span class="tag">${LV[d.l]}</span></span><span class="muted small">${r ? `faite le ${longDate(r.date)} · ${r.err} faute${r.err > 1 ? "s" : ""}` : "›"}</span></a>`; }).join("")}</div>
  <div class="card"><h3>Dictées lues par de vraies voix</h3><p class="muted small">En ligne, pour varier les voix et les textes.</p>${K.dicteeSites.map(([n, u, d]) => `<p><a href="${u}" target="_blank" rel="noopener"><b>${esc(n)}</b></a> · ${esc(d)}</p>`).join("")}</div>
  <p class="src">Voix : Piper, modèle « Siwis » (corpus SIWIS, université d'Édimbourg, licence CC BY 4.0).</p>`;
};
routes.dictee = id => {
  const d = K.dictees.find(x => x.i === id); if (!d) return go("dictees");
  const segs = d.text.split("/").map(x => x.trim()), full = segs.join(" ");
  const KEYD = "kioku-dictee-" + id;
  view.innerHTML = `<p><a href="#dictees" class="muted">‹ Dictées</a></p>
  <div class="band" style="${style("francais")}"><span class="k">書</span><span class="tag" style="color:#fff;border-color:#fff8">${LV[d.l]}</span><h1 style="margin-top:8px">${esc(d.t)}</h1></div>
  <div class="card"><h3>1. Écoute le texte en entier</h3><audio id="full" controls preload="none" src="audio/${id}-full.mp3" style="width:100%"></audio>
  <h3 style="margin-top:16px">2. Groupe par groupe</h3><p class="small muted">Touche un numéro pour l'écouter (autant de fois que tu veux). « Suivant » enchaîne.</p>
  <div class="segs">${segs.map((_, i) => `<button data-i="${i}">${i + 1}</button>`).join("")}</div>
  <div class="row"><button class="ghost" id="rep">Répéter</button><button class="primary" id="nx">Suivant</button>
  <label class="row small muted" style="gap:6px">Vitesse <select id="sp" style="width:auto"><option value="0.85">lente</option><option value="1" selected>normale</option></select></label></div>
  <audio id="seg" preload="none"></audio></div>
  <div class="card"><h3>3. Écris</h3><textarea id="dt" spellcheck="false" autocorrect="off" autocapitalize="sentences" placeholder="Écris la dictée ici…"></textarea>
  <div class="row" style="margin-top:10px"><button class="shu" id="corr">Corriger</button></div><div id="res"></div></div>`;
  const seg = $("#seg"), ta = $("#dt"); let cur = -1;
  try { ta.value = localStorage.getItem(KEYD) || ""; } catch (e) {}
  ta.oninput = () => { try { localStorage.setItem(KEYD, ta.value); } catch (e) {} };
  const play = i => { cur = i; view.querySelectorAll(".segs button").forEach(b => b.classList.toggle("on", +b.dataset.i === i)); seg.src = `audio/${id}-${pad(i + 1)}.mp3`; seg.playbackRate = +$("#sp").value; seg.play().catch(() => toast("Touche à nouveau pour lancer le son.")); };
  view.querySelectorAll(".segs button").forEach(b => b.onclick = () => play(+b.dataset.i));
  $("#rep").onclick = () => play(Math.max(cur, 0));
  $("#nx").onclick = () => play(Math.min(cur + 1, segs.length - 1));
  $("#corr").onclick = () => {
    const { html, err } = diffWords(full, ta.value);
    S.dictees[id] = { date: today(), err }; save();
    $("#res").innerHTML = `<div class="feedback"><p class="v ${err ? "no" : "ok"}">${err ? `${err} faute${err > 1 ? "s" : ""}` : "○ Zéro faute, bravo !"}</p>
     <p class="small muted">En vert ce qu'il fallait écrire, barré en rouge ce que tu as écrit à la place.</p><p class="diff">${html}</p>
     <h3>Les pièges de cette dictée</h3><ul>${d.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul>${srcHtml(d.src)}</div>`;
  };
};
function diffWords(ref, mine) {
  const tok = s => s.replace(/’/g, "'").match(/[\p{L}\p{N}'-]+|[.,;:!?«»]/gu) || [];
  const a = tok(ref), b = tok(mine), n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0, err = 0, pend = [];
  const flush = () => { if (pend.length) { err += Math.max(pend.filter(p => p[0] === "d").length, pend.filter(p => p[0] === "i").length); pend.forEach(p => out.push(p[0] === "d" ? `<del>${esc(p[1])}</del>` : `<ins>${esc(p[1])}</ins>`)); pend = []; } };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { flush(); out.push(`<span class="w">${esc(a[i])}</span>`); i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { pend.push(["d", b[j]]); j++; }
    else { pend.push(["i", a[i]]); i++; }
  }
  const tail = []; while (pend.length && pend[pend.length - 1][0] === "i") tail.unshift(pend.pop()[1]);
  flush();
  if (tail.length) out.push(`<span class="muted">[… ${tail.length} mot${tail.length > 1 ? "s" : ""} pas encore écrit${tail.length > 1 ? "s" : ""}]</span>`);
  return { html: out.join(" ").replace(/ (<span class="w">[.,;:!?»]<\/span>)/g, "$1"), err };
}

/* ----- Réglages ----- */
routes.reglages = () => {
  view.innerHTML = `<h1>設定 Réglages</h1>
  <div class="card"><h3>Matières actives</h3><p class="small muted">Les matières décochées ne sont plus proposées dans le quiz du jour.</p>
   ${Object.keys(SUBJ).map(s => `<label class="switch"><span><b style="font-family:var(--serif)">${SUBJ[s].k}</b> ${SUBJ[s].n} <span class="muted small">· ${lvName(s, level(s))}</span></span><input type="checkbox" data-s="${s}" ${S.settings.off[s] ? "" : "checked"}></label>`).join("")}</div>
  <div class="card"><h3>Questions par jour</h3><select id="pd">${[5, 10, 15, 20].map(n => `<option ${n === S.settings.perDay ? "selected" : ""}>${n}</option>`).join("")}</select><p class="small muted">S'applique à partir de demain.</p></div>
  <div class="card"><h3>Rappel quotidien à 9 h</h3><p class="small">Ajoute un rappel à ton agenda (téléphone ou PC) : il sonnera chaque jour à 9 h.</p><button class="primary" id="ics">Télécharger le rappel (.ics)</button></div>
  <div class="card"><h3>Synchroniser PC et téléphone</h3><p class="small">Ta progression est enregistrée sur cet appareil. Pour la transférer : exporte ici, puis importe le fichier sur l'autre appareil.</p>
   <div class="row"><button class="primary" id="exp">Exporter ma progression</button><label class="btn ghost">Importer une progression<input type="file" id="imp" accept=".json,application/json" hidden></label></div></div>
  <div class="card"><h3>Ajouter un pack de contenu</h3><p class="small">Demande à Claude un pack (actualité, nouvelles questions, nouveaux cours) et importe le fichier ici.</p>
   <label class="btn ghost">Importer un pack<input type="file" id="pack" accept=".json,application/json" hidden></label>
   <p class="small muted">${(S.packs || []).length} pack(s) installé(s) · ${K.questions.length} questions · ${K.anecdotes.length} anecdotes · ${K.lessons.length} fiches.</p></div>
  <div class="card"><details><summary>Recommencer de zéro</summary><p class="small">Efface toute ta progression sur cet appareil.</p><button class="ghost" id="rst">Tout effacer</button></details></div>
  <p class="src">Méthode : répétition espacée (boîtes de Leitner) et test de rappel actif. Voir <a href="https://fr.wikipedia.org/wiki/R%C3%A9p%C3%A9tition_espac%C3%A9e" target="_blank" rel="noopener">répétition espacée</a> et <a href="https://fr.wikipedia.org/wiki/Courbe_de_l%27oubli" target="_blank" rel="noopener">courbe de l'oubli</a>.</p>`;
  view.querySelectorAll("[data-s]").forEach(c => c.onchange = () => { if (c.checked) delete S.settings.off[c.dataset.s]; else S.settings.off[c.dataset.s] = 1; save(); });
  $("#pd").onchange = e => { S.settings.perDay = +e.target.value; save(); toast("C'est noté."); };
  $("#exp").onclick = () => download(`kioku-progression-${today()}.json`, JSON.stringify(S), "application/json");
  $("#ics").onclick = () => download("kioku-rappel-9h.ics", ics(), "text/calendar");
  $("#imp").onchange = e => readFile(e.target.files[0], o => { if (!o.cards) throw 0; S = Object.assign(fresh(), o); save(); toast("Progression importée."); render(); });
  $("#pack").onchange = e => readFile(e.target.files[0], o => { if (!o.questions && !o.anecdotes && !o.lessons) throw 0; S.packs = (S.packs || []).filter(p => p.id !== o.id).concat(o); save(); toast("Pack installé."); setTimeout(() => location.reload(), 600); });
  $("#rst").onclick = () => { const b = $("#rst"); if (b.dataset.sure) { S = fresh(); save(); toast("Tout est effacé."); go("accueil"); } else { b.dataset.sure = 1; b.textContent = "Sûr ? Touche encore pour confirmer"; } };
};
function readFile(f, cb) { if (!f) return; const r = new FileReader(); r.onload = () => { try { cb(JSON.parse(r.result)); } catch (e) { toast("Ce fichier n'est pas reconnu."); } }; r.readAsText(f); }
function download(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
function ics() {
  const d = today().replace(/-/g, ""), url = location.href.split("#")[0];
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kioku//FR", "BEGIN:VEVENT", `UID:kioku-rappel-${d}@kioku`, `DTSTAMP:${d}T000000Z`,
    `DTSTART:${d}T090000`, `DTEND:${d}T091500`, "RRULE:FREQ=DAILY", "SUMMARY:記憶 Kioku · 10 questions du jour",
    `DESCRIPTION:Ton quiz du jour t'attend. ${url}`, "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", "DESCRIPTION:Kioku · 10 questions", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}

/* ---------- Démarrage ---------- */
render();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
}
