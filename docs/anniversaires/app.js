/* Tanjobi : carnet d'anniversaires hors connexion.
   Les données restent dans localStorage (clé tanjobi-v1), sur l'appareil. */
"use strict";
const KEY = "tanjobi-v1";
const TRIAL = document.documentElement.hasAttribute("data-essai"); // version de démonstration, sans téléchargement
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const KANJI = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];
const GROUPS = ["Famille", "Amis", "Travail", "Autre"];
const ALARMS = { week: ["Une semaine avant, à 9 h", "-P6DT15H"], eve: ["La veille, à 9 h", "-PT15H"], day: ["Le jour même, à 9 h", "PT9H"] };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const cap = s => s[0].toUpperCase() + s.slice(1);
const pad = (n, l = 2) => String(n).padStart(l, "0");

/* ---------- Dates ---------- */
const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysIn = (m, y) => (m === 2 ? (y && !leap(y) ? 28 : 29) : [4, 6, 9, 11].includes(m) ? 30 : 31);
const today = () => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; };
const utc = t => Date.UTC(t.y, t.m - 1, t.d);
/* Prochain anniversaire. Un 29 février se fête le 28 les années non bissextiles. */
function next(p, now = today()) {
  const on = y => ({ y, m: p.m, d: Math.min(p.d, daysIn(p.m, y)) });
  let t = on(now.y);
  if (utc(t) < utc(now)) t = on(now.y + 1);
  return { ...t, left: Math.round((utc(t) - utc(now)) / 864e5), age: p.y ? t.y - p.y : null };
}
const dayName = d => (d === 1 ? "1er" : String(d));
const dateText = p => `${dayName(p.d)} ${MONTHS[p.m - 1]}`;
const weekday = t => new Date(utc(t)).toLocaleDateString("fr-FR", { weekday: "long", timeZone: "UTC" });
const leftText = n => (n === 0 ? "Aujourd'hui" : n === 1 ? "Demain" : `${n} jours`);
const years = n => `${n} an${n > 1 ? "s" : ""}`;
const validDate = (d, m, y) => Number.isInteger(d) && Number.isInteger(m) && m >= 1 && m <= 12 && d >= 1 && d <= daysIn(m, y)
  && (y == null || (Number.isInteger(y) && y >= 1900 && Date.UTC(y, m - 1, d) <= utc(today())));

/* ---------- Données ---------- */
function clean(p) {
  if (!p || typeof p.name !== "string" || !p.name.trim()) return null;
  const y = p.y || null;
  if (!validDate(p.d, p.m, y)) return null;
  return { id: typeof p.id === "string" && p.id ? p.id : newId(), name: p.name.trim().slice(0, 80), nick: typeof p.nick === "string" ? p.nick.trim().slice(0, 40) : "", d: p.d, m: p.m, y,
    group: GROUPS.includes(p.group) ? p.group : "Autre", note: typeof p.note === "string" ? p.note.slice(0, 1000) : "",
    box: Number.isInteger(p.box) ? Math.max(0, Math.min(4, p.box)) : 0, sample: p.sample === true };
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
let people = [], alarms = ["week", "day"];
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "{}");
    people = (s.people || []).map(clean).filter(Boolean);
    if (Array.isArray(s.alarms)) alarms = s.alarms.filter(a => ALARMS[a]);
  } catch (e) { people = []; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ people, alarms })); return true; }
  catch (e) { toast("Impossible d'enregistrer sur cet appareil."); return false; }
}
const sorted = () => people.map(p => ({ p, n: next(p) })).sort((a, b) => a.n.left - b.n.left || a.p.name.localeCompare(b.p.name, "fr"));
const same = (a, b) => plain(a.name) === plain(b.name) && a.d === b.d && a.m === b.m && (!a.nick || !b.nick || plain(a.nick) === plain(b.nick));
const short = p => p.nick || p.name; // lanternes et titres
const full = p => p.name + (p.nick ? ` (${p.nick})` : ""); // là où deux homonymes doivent se distinguer
/* Une sauvegarde remet à jour les personnes déjà connues (même identifiant) au lieu de les dédoubler. */
function merge(list) {
  let added = 0, updated = 0;
  for (const p of list) {
    const i = people.findIndex(q => q.id === p.id);
    if (i >= 0) { if (JSON.stringify(people[i]) !== JSON.stringify(p)) { people[i] = p; updated++; } }
    else if (!people.some(q => same(p, q))) { people.push(p); added++; }
  }
  return { added, updated };
}

/* ---------- Lecture d'une liste collée ou d'un fichier de contacts ---------- */
function parseLine(line) {
  const names = MONTHS.map(plain);
  const flat = plain(line.normalize("NFC")); // même longueur que la ligne en NFC, hors ligatures
  const src = line.normalize("NFC");
  let hit = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(flat), d, m, y = null;
  if (hit) { y = +hit[1]; m = +hit[2]; d = +hit[3]; }
  else if ((hit = /(\d{1,2})\s*[\/.\-]\s*(\d{1,2})(?:\s*[\/.\-]\s*(\d{4}|\d{2}))?(?!\d)/.exec(flat))) { d = +hit[1]; m = +hit[2]; if (hit[3]) y = +hit[3]; }
  else if ((hit = new RegExp(`(\\d{1,2})(?:er)?\\s+(${names.join("|")})(?:\\s+(\\d{4}))?`).exec(flat))) { d = +hit[1]; m = names.indexOf(hit[2]) + 1; if (hit[3]) y = +hit[3]; }
  else return null;
  if (y !== null && y < 100) { const c = today().y; y += 2000; if (y > c) y -= 100; }
  const name = (src.slice(0, hit.index) + " " + src.slice(hit.index + hit[0].length)).replace(/^[\s:;,|=\-–—()]+|[\s:;,|=\-–—()]+$/g, "").replace(/\s+/g, " ");
  return clean({ name, d, m, y });
}
function parseText(text) {
  const ok = [], bad = [];
  for (const l of text.split(/\r?\n/)) { if (!l.trim()) continue; const p = parseLine(l); if (p) ok.push(p); else bad.push(l.trim()); }
  return { ok, bad };
}
function parseVcf(text) {
  const out = [];
  const lines = text.replace(/^[^\r\n]*QUOTED-PRINTABLE[^\r\n]*(?:=\r?\n[^\r\n]*)+/gim, x => x.replace(/=\r?\n/g, "")).replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  let c = null;
  for (const l of lines) {
    if (/^BEGIN:VCARD/i.test(l)) c = {};
    else if (/^END:VCARD/i.test(l)) { const p = c && c.b && clean({ name: c.fn || "", ...c.b }); if (p) out.push(p); c = null; }
    else if (c) {
      const i = l.indexOf(":"); if (i < 0) continue;
      const head = l.slice(0, i).toUpperCase(); let val = l.slice(i + 1);
      const key = head.split(";")[0].replace(/^.*\./, "");
      if (key === "FN") {
        if (head.includes("QUOTED-PRINTABLE")) { try { val = decodeURIComponent(val.replace(/%/g, "%25").replace(/=([0-9A-F]{2})/gi, "%$1")); } catch (e) { /* texte gardé tel quel */ } }
        c.fn = val.replace(/\\([,;\\])/g, "$1");
      } else if (key === "BDAY") {
        const b = /^(\d{4}|--)-?(\d{2})-?(\d{2})/.exec(val.trim());
        if (b) { const y = b[1] === "--" || b[1] === "1604" ? null : +b[1]; c.b = { y, m: +b[2], d: +b[3] }; }
      }
    }
  }
  return out;
}

/* ---------- Agenda ---------- */
const stamp = t => `${pad(t.y, 4)}${pad(t.m)}${pad(t.d)}`;
const after = t => { const d = new Date(utc(t) + 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
const rule = p => (p.m === 2 && p.d === 29 ? "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1" : "FREQ=YEARLY");
const title = p => `Anniversaire de ${full(p)}${p.y ? ` (${p.y})` : ""}`;
function gcal(p) {
  const t = next(p);
  return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: title(p), dates: `${stamp(t)}/${stamp(after(t))}`, recur: "RRULE:" + rule(p) });
}
function fold(line) { // 75 octets au plus par ligne (RFC 5545)
  const enc = new TextEncoder(); let out = "", n = 0;
  for (const ch of line) { const b = enc.encode(ch).length; if (n + b > 74) { out += "\r\n "; n = 1; } out += ch; n += b; }
  return out;
}
function ics() {
  const t = s => s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
  const now = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tanjobi//FR", "CALSCALE:GREGORIAN"];
  for (const p of people) {
    const n = next(p);
    L.push("BEGIN:VEVENT", `UID:${p.id}@tanjobi`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${stamp(n)}`, `DTEND;VALUE=DATE:${stamp(after(n))}`,
      "RRULE:" + rule(p), "SUMMARY:" + t(title(p)), "TRANSP:TRANSPARENT");
    for (const a of alarms) L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + t(title(p)), "TRIGGER:" + ALARMS[a][1], "END:VALARM");
    L.push("END:VEVENT");
  }
  return [...L, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
function download(name, type, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/* ---------- Écrans ---------- */
let search = "", group = "", quiz = null;
const lamp = ({ p, n }) => {
  const lit = n.left === 0, f = lit ? "#ffd27a" : "#d8342b", s = lit ? "#e9a93c" : "#a51f22", ink = lit ? "#7a1613" : "#fff";
  return `<button class="lamp" data-do="edit" data-id="${esc(p.id)}">
  <svg viewBox="0 0 120 168" aria-hidden="true"><path d="M60 0V18" stroke="#120d2b" stroke-width="3"/>
  <ellipse cx="60" cy="82" rx="59" ry="66" fill="#ffb45e" opacity=".22"/>
  <path d="M36 28H84C120 50 120 112 84 136H36C0 112 0 50 36 28Z" fill="${f}"/>
  <path d="M84 28C120 50 120 112 84 136H70C100 112 100 50 70 28Z" fill="${s}" opacity=".65"/>
  <path d="M24 38Q60 47 96 38M13 58Q60 68 107 58M9 82Q60 93 111 82M13 106Q60 117 107 106M24 126Q60 135 96 126" fill="none" stroke="${s}" stroke-width="1.6"/>
  <path d="M36 17H84V29H36ZM36 135H84V146H36Z" fill="#120d2b"/><path d="M60 146V168M54 146V161M66 146V161" stroke="#ffd27a" stroke-width="2.4"/>
  <text x="60" y="${lit ? 100 : 92}" font-size="${lit ? 50 : n.left > 99 ? 40 : 48}" fill="${ink}">${lit ? "祝" : n.left}</text>
  ${lit ? "" : `<text x="60" y="113" font-size="16" fill="${ink}">jour${n.left > 1 ? "s" : ""}</text>`}</svg>
  <strong>${esc(short(p))}</strong><span>${lit ? "Aujourd'hui" : dateText(p)}</span></button>`;
};
const row = ({ p, n }) => `<button class="who" data-do="edit" data-id="${esc(p.id)}"><b>${n.d}</b><span><strong>${esc(full(p))}</strong>
  <small>${cap(weekday(n))}${n.age > 0 ? `, ${n.left ? "aura" : "a"} ${years(n.age)}` : ""}${p.sample ? ", exemple" : ""}</small>${p.note ? `<small>${esc(p.note)}</small>` : ""}</span>
  <em class="${n.left <= 14 ? "near" : ""}">${leftText(n.left)}<small>Modifier</small></em></button>`;
function listHtml() {
  const q = plain(search.trim());
  const l = sorted().filter(({ p }) => (!group || p.group === group) && (!q || plain(full(p) + " " + p.note).includes(q)));
  if (!l.length) return `<p class="soft">Personne ne correspond à cette recherche.</p>`;
  let last = "", h = "";
  for (const x of l) { const k = `${cap(MONTHS[x.n.m - 1])} ${x.n.y}`; if (k !== last) { h += `<h3 class="mon">${k}</h3>`; last = k; } h += row(x); }
  return h;
}
const samples = `<button data-do="sample">Essayer avec des exemples</button>`;
const views = {
  prochains() {
    const l = sorted();
    if (!l.length) return `<div class="sky"><div class="rope" aria-hidden="true">${[["Famille", 7], ["Amis", 21], ["Travail", 45]].map(([name, left]) =>
      lamp({ p: { id: "", name, d: 1, m: 1 }, n: { left } }).replace(/<span>.*?<\/span>/, "").replace("<button", "<div").replace("</button>", "</div>").replace(/ data-do="edit" data-id=""/, "")).join("")}</div>
      <div><h1>Note ton premier anniversaire</h1><p>Chaque personne aura sa lanterne, avec le nombre de jours restants.</p>
      <div class="row"><button class="main" data-do="add">Ajouter quelqu'un</button><a class="btn" style="color:#fff" href="#options">Importer une liste</a></div></div></div>
      <div class="wrap"><p class="soft">Tu veux d'abord voir ce que ça donne ? Les exemples s'effacent en un clic.</p>${samples}</div>`;
    const t = l.filter(x => x.n.left === 0), f = l[0];
    const names = new Intl.ListFormat("fr").format(t.map(x => short(x.p)));
    const head = t.length ? `C'est l'anniversaire de ${esc(names)}` : `${esc(short(f.p))}, ${f.n.left === 1 ? "demain" : `dans ${f.n.left} jours`}`;
    const aged = t.filter(x => x.n.age > 0).map(x => t.length > 1 ? `${short(x.p)} a ${years(x.n.age)}` : years(x.n.age) + " aujourd'hui").join(", ");
    const sub = t.length ? esc(aged) : `${cap(weekday(f.n))} ${dateText(f.n)}${f.n.age > 0 ? `, pour ses ${years(f.n.age)}` : ""}`;
    return `<div class="sky"><div class="rope">${l.slice(0, 5).map(lamp).join("")}</div><div><h1>${head}</h1>${sub ? `<p>${sub}</p>` : ""}</div></div>
      <div class="wrap">${people.some(p => p.sample) ? `<div class="row" style="margin:0 0 18px"><span class="soft">Tu regardes des exemples.</span><button data-do="unsample">Effacer les exemples</button></div>` : ""}
      <div class="tools"><input id="q" type="search" placeholder="Chercher un nom" aria-label="Chercher un nom" value="${esc(search)}">
      <select id="g" aria-label="Groupe"><option value="">Tous</option>${GROUPS.map(g => `<option${g === group ? " selected" : ""}>${g}</option>`).join("")}</select></div>
      <div id="list">${listHtml()}</div></div>`;
  },
  annee() {
    const now = today();
    return `<div class="wrap"><h1>L'année en un coup d'œil</h1><div class="year">${MONTHS.map((m, i) => {
      const l = people.filter(p => p.m === i + 1).sort((a, b) => a.d - b.d);
      return `<section class="${now.m === i + 1 ? "now" : ""}"><h2>${cap(m)}<span aria-hidden="true">${KANJI[i]}</span></h2>${l.map(p =>
        `<button data-do="edit" data-id="${esc(p.id)}"><b>${p.d}</b>${esc(full(p))}</button>`).join("") || `<span class="soft">Personne</span>`}</section>`;
    }).join("")}</div></div>`;
  },
  memoire() {
    if (people.length < 2) return `<div class="wrap quiz"><h1>Retiens les dates par cœur</h1><p>Le petit jeu te demande qui est né quand. Ajoute au moins deux personnes pour commencer.</p><div class="row"><button class="main" data-do="add">Ajouter quelqu'un</button>${samples}</div></div>`;
    if (!quiz || !people.some(p => p.id === quiz.id)) quiz = ask();
    const q = quiz, p = people.find(x => x.id === q.id), known = people.filter(x => x.box >= 3).length;
    return `<div class="wrap quiz"><p class="soft">${known} date${known > 1 ? "s" : ""} bien retenue${known > 1 ? "s" : ""} sur ${people.length}</p>
      <h1>${q.who ? `Qui fête son anniversaire le ${dateText(p)} ?` : `Quand est l'anniversaire de ${esc(full(p))} ?`}</h1>
      <div class="ans">${q.opts.map((o, i) => `<button data-do="ans" data-i="${i}" ${q.pick == null ? "" : "disabled"} class="${q.pick == null ? "" : i === q.good ? "good" : i === q.pick ? "bad" : ""}">${esc(o)}</button>`).join("")}</div>
      ${q.pick == null ? "" : `<p role="status"><strong>${q.pick === q.good ? "Bien vu." : `C'est ${q.who ? esc(full(p)) : `le ${dateText(p)}`}.`}</strong> ${q.pick === q.good ? "Cette date reviendra moins souvent." : "Cette date reviendra bientôt."}</p><button class="main" data-do="next">Question suivante</button>`}</div>`;
  },
  options() {
    return `<div class="wrap opts"><h1>Options</h1>
    <section><h2>Être prévenu</h2><p>L'appli ne peut pas sonner quand elle est fermée. C'est ton agenda qui te préviendra, chaque année.</p>
      ${Object.entries(ALARMS).map(([k, a]) => `<label class="ck"><input type="checkbox" id="al-${k}" data-al="${k}" ${alarms.includes(k) ? "checked" : ""}>${a[0]}</label>`).join("")}
      <div class="row"><button class="main" data-do="ics" ${people.length && !TRIAL ? "" : "disabled"}>Créer le fichier pour mon agenda</button></div>
      <p class="soft">${TRIAL ? "Indisponible dans cette version d'essai. " : ""}Sur iPhone, ouvre le fichier. Pour Google Agenda, importe-le depuis un ordinateur (Paramètres, puis Importer et exporter). Google peut remplacer ces rappels par ceux de ton agenda : vérifie ses notifications pour les événements sur la journée.</p></section>
    <section><h2>Importer une liste</h2><p>Une personne par ligne, avec ou sans l'année.</p>
      <textarea id="paste" rows="5" aria-label="Liste à importer" placeholder="Léa 12/03/1994&#10;Papa 3 juillet"></textarea>
      <label for="pg">Groupe de ces personnes</label><select id="pg">${GROUPS.map(g => `<option>${g}</option>`).join("")}</select>
      <div class="row"><button class="main" data-do="paste">Importer la liste</button></div>
      <p>Ou choisis un fichier : tes contacts (.vcf) ou une sauvegarde Tanjobi (.json).</p>
      <input type="file" id="file" aria-label="Fichier à importer" accept=".vcf,.json,text/vcard,text/x-vcard,application/json"></section>
    <section><h2>Sauvegarde</h2><p>Tes dates restent sur cet appareil et ne sont envoyées nulle part. Enregistre une sauvegarde pour les passer sur un autre, ou pour ne pas les perdre.</p>
      <div class="row"><button data-do="export" ${people.length && !TRIAL ? "" : "disabled"}>Enregistrer une sauvegarde</button><button class="del" style="margin:0" data-do="wipe" ${people.length ? "" : "disabled"}>Tout effacer</button></div></section></div>`;
  }
};
function render() {
  const v = views[location.hash.slice(1)] ? location.hash.slice(1) : "prochains";
  $("view").innerHTML = views[v]();
  document.querySelectorAll(".tabs a").forEach(a => (a.hash === "#" + v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
}

/* ---------- Jeu ---------- */
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function ask(prev) {
  const pool = people.filter(p => p.id !== prev);
  const w = pool.map(p => 1 / 2 ** p.box); // une date ratée revient plus souvent
  let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
  while (i < pool.length - 1 && (r -= w[i]) > 0) i++;
  const p = pool[i], right = dateText(p);
  const others = [...new Set(people.filter(x => dateText(x) !== right && full(x) !== full(p)).map(full))];
  const who = others.length >= 2 && Math.random() < 0.4;
  let wrong;
  if (who) wrong = shuffle(others).slice(0, 3);
  else {
    const set = new Set(shuffle(people.map(dateText).filter(t => t !== right)).slice(0, 2));
    while (set.size < 3) { const m = 1 + Math.floor(Math.random() * 12), t = dateText({ m, d: 1 + Math.floor(Math.random() * 28) }); if (t !== right) set.add(t); }
    wrong = [...set];
  }
  const good = who ? full(p) : right, opts = shuffle([good, ...wrong]);
  return { id: p.id, who, opts, good: opts.indexOf(good), pick: null };
}

/* ---------- Actions ---------- */
let undo = null, timer = 0;
function toast(msg, back) {
  clearTimeout(timer); undo = back || null;
  $("toast").innerHTML = `<span>${esc(msg)}</span>${back ? `<button data-do="undo">Annuler</button>` : ""}`;
  timer = setTimeout(() => { $("toast").textContent = ""; undo = null; }, back ? 9000 : 5000);
}
function change(msg, fn) { // toute modification groupée peut être annulée
  const before = structuredClone(people);
  fn(); if (!save()) { people = before; render(); return; }
  render(); toast(msg, () => { people = before; save(); render(); });
}
let editing = null;
function open(p) {
  editing = p ? p.id : null;
  $("dlg-t").textContent = p ? `Modifier ${short(p)}` : "Ajouter un anniversaire";
  $("f-name").value = p ? p.name : ""; $("f-nick").value = p ? p.nick : ""; $("f-day").value = p ? p.d : ""; $("f-month").value = p ? p.m : "";
  $("f-year").value = p && p.y ? p.y : ""; $("f-group").value = p ? p.group : "Famille"; $("f-note").value = p ? p.note : "";
  $("f-err").textContent = ""; $("f-del").hidden = $("f-gcal").hidden = !p;
  if (p) $("f-gcal").href = gcal(p);
  $("dlg").showModal(); if (!p) $("f-name").focus();
}
const plural = (n, s) => `${n} ${s}${n > 1 ? "s" : ""}`;
function imported(list, bad = 0) {
  if (!list.length) return toast("Je n'ai trouvé aucun anniversaire à importer.");
  const tail = bad ? `, ${plural(bad, "ligne")} non comprise${bad > 1 ? "s" : ""}` : "";
  const before = structuredClone(people); const { added: n, updated: u } = merge(list);
  if (!save()) { people = before; return; }
  render(); const did = [n && `${plural(n, "anniversaire")} ajouté${n > 1 ? "s" : ""}`, u && `${u} mis à jour`].filter(Boolean).join(", ");
  toast(`${did || "Déjà dans ta liste"}${tail}.`, did ? () => { people = before; save(); render(); } : null);
}
const acts = {
  add: () => open(null),
  edit: b => { const p = people.find(x => x.id === b.dataset.id); if (p) open(p); },
  close: () => $("dlg").close(),
  del() { const p = people.find(x => x.id === editing); $("dlg").close(); if (p) change(`${p.name} supprimé de la liste.`, () => { people = people.filter(x => x !== p); }); },
  undo() { const f = undo; $("toast").textContent = ""; undo = null; if (f) f(); },
  sample() {
    const base = utc(today());
    const mk = [["Mamie Rose", 0, 80, "Famille", ""], ["Léa", 6, 30, "Amis", "Un livre de cuisine, ou une place de concert"], ["Karim", 23, 41, "Travail", ""], ["Papa", 58, 62, "Famille", "Des gants de jardin"], ["Inès", 131, 8, "Famille", ""], ["Tom", 214, null, "Amis", ""]];
    change("Exemples ajoutés.", () => { for (const [name, off, age, g, note] of mk) { const d = new Date(base + off * 864e5);
      const p = clean({ name, d: d.getUTCDate(), m: d.getUTCMonth() + 1, y: age && d.getUTCFullYear() - age, group: g, note, sample: true }); if (p) people.push(p); } });
  },
  unsample: () => change("Exemples effacés.", () => { people = people.filter(p => !p.sample); }),
  wipe: () => change("Tout est effacé.", () => { people = []; }),
  ans(b) { const p = people.find(x => x.id === quiz.id); quiz.pick = +b.dataset.i; p.box = quiz.pick === quiz.good ? Math.min(4, p.box + 1) : 0; save(); render(); },
  next() { quiz = ask(quiz.id); render(); },
  ics: () => download("anniversaires.ics", "text/calendar", ics()),
  export: () => download("tanjobi-sauvegarde.json", "application/json", JSON.stringify({ app: "tanjobi", people }, null, 1)),
  paste() { const { ok, bad } = parseText($("paste").value), left = bad.join("\n"), g = $("pg").value; ok.forEach(p => { p.group = g; }); imported(ok, bad.length); if ($("paste")) $("paste").value = left; }
};
document.addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (b && !b.disabled) acts[b.dataset.do](b); else if (e.target === $("dlg") && !$("f-name").value) $("dlg").close(); });
$("form").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("f-name").value.trim(), d = +$("f-day").value, m = +$("f-month").value, ys = $("f-year").value.trim(), y = ys ? +ys : null;
  const err = !name ? "Il manque le nom." : !d || !m ? "Il manque le jour ou le mois." : ys && !/^\d{4}$/.test(ys) ? "L'année doit avoir quatre chiffres." : !validDate(d, m, y) ? "Cette date n'existe pas, ou elle est dans le futur." : "";
  $("f-err").textContent = err; if (err) return;
  const old = people.find(x => x.id === editing);
  const p = clean({ ...(old || {}), name, nick: $("f-nick").value, d, m, y, group: $("f-group").value, note: $("f-note").value.trim(), sample: false, box: old && old.d === d && old.m === m ? old.box : 0 });
  const before = people; people = old ? people.map(x => (x === old ? p : x)) : [...people, p];
  if (!save()) { people = before; return; }
  $("dlg").close(); quiz = null; render(); const twin = people.some(x => x !== p && plain(full(x)) === plain(full(p)));
  toast(twin ? `Tu as déjà quelqu'un du nom de ${full(p)}. Un surnom aidera à les distinguer.` : old ? "Modification enregistrée." : `${short(p)} est dans ta liste.`);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
});
document.addEventListener("input", e => {
  if (e.target.id === "q") { search = e.target.value; $("list").innerHTML = listHtml(); }
  if (e.target.id === "g") { group = e.target.value; $("list").innerHTML = listHtml(); }
  if (e.target.dataset.al) { alarms = Object.keys(ALARMS).filter(k => $("al-" + k).checked); save(); }
});
document.addEventListener("change", async e => {
  if (e.target.id !== "file" || !e.target.files[0]) return;
  const text = await e.target.files[0].text();
  if (/BEGIN:VCARD/i.test(text)) return imported(parseVcf(text));
  try { const j = JSON.parse(text); imported((Array.isArray(j.people) ? j.people : []).map(clean).filter(Boolean)); } catch (x) { toast("Ce fichier n'est ni un fichier de contacts, ni une sauvegarde."); }
});
$("f-day").innerHTML = `<option value="">–</option>` + Array.from({ length: 31 }, (_, i) => `<option>${i + 1}</option>`).join("");
$("f-month").innerHTML = `<option value="">–</option>` + MONTHS.map((m, i) => `<option value="${i + 1}">${cap(m)}</option>`).join("");
$("f-group").innerHTML = GROUPS.map(g => `<option>${g}</option>`).join("");
addEventListener("hashchange", () => { render(); scrollTo(0, 0); });
/* Le compte à rebours suit le changement de jour quand l'appli reste ouverte. */
let shown = utc(today());
document.addEventListener("visibilitychange", () => { if (!document.hidden && utc(today()) !== shown) { shown = utc(today()); render(); } });
load(); render();
if (!TRIAL && "serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
