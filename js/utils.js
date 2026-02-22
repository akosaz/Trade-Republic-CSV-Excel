/* ===================== Helper & Locale ===================== */
const $ = (id) => document.getElementById(id);
const log = (m) => {
  const t = new Date().toISOString().slice(11, 19);
  console.log(`[${t}] ${m}`);
  const debugEl = $("debug");
  if (debugEl) {
    const escaped = String(m).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    debugEl.innerHTML += `[${t}] ${escaped.replace(/\n/g, '<br>')}<br>`;
    debugEl.scrollTop = debugEl.scrollHeight;
  }
};
window.debugLog = log;

let pdf = null;

const strip = (s = "") =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

const month = {
  // German
  Jan: 0, Januar: 0,
  Feb: 1, Februar: 1,
  Mär: 2, März: 2, Mrz: 2, Marz: 2, Maerz: 2,
  Apr: 3, April: 3,
  Mai: 4,
  Jun: 5, Juni: 5,
  Jul: 6, Juli: 6,
  Aug: 7, August: 7,
  Sep: 8, Sept: 8, September: 8,
  Okt: 9, Oktober: 9,
  Nov: 10, November: 10,
  Dez: 11, Dezember: 11,
  // Italian (abbrev and full)
  Gen: 0, Gennaio: 0,
  Febb: 1, Febbraio: 1,
  Mar: 2, Marzo: 2,
  Aprile: 3,
  Mag: 4, Maggio: 4,
  Giu: 5, Giugno: 5,
  Lug: 6, Luglio: 6,
  Ago: 7, Agosto: 7,
  Set: 8, Sett: 8, Settembre: 8,
  Ott: 9, Ottobre: 9,
  Novembre: 10,
  Dic: 11, Dicembre: 11,
};

function monthIndex(name) {
  if (!name) return undefined;
  const key = name.replace(/\.$/, '');
  if (month[key] !== undefined) return month[key];
  const titleCase = key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();
  return month[titleCase];
}

// Money field keys for formatting
const moneyKeys = [
  "incoming",
  "outgoing",
  "balance",
  "price",
  "amount",
  "zahlungseingang",
  "zahlungsausgang",
  "saldo",
  "kurs",
  "betrag",
  "pricePerUnit",
  "marketValueEUR",
];

/* ===================== Common Parsing Functions ===================== */

function parseEuropeanNumber(str) {
  if (!str || typeof str !== 'string') return null;
  const cleanStr = str.replace(/\s|\u202f/g, '').replace(/\./g, '').replace(',', '.');
  const v = Number(cleanStr);
  return Number.isFinite(v) ? v : null;
}

function parseGermanDate(value) {
  if (!value) return null;
  const m = value.match(/(\d{1,2})\s+([^\s.]+)\.?\s+(\d{4})/);
  if (!m) return null;
  const day = parseInt(m[1], 10);
  const year = parseInt(m[3], 10);
  const mi = monthIndex(m[2]);
  if (mi == null || !Number.isInteger(day) || !Number.isInteger(year)) return null;
  return new Date(year, mi, day);
}

function groupItemsIntoLines(items, eps = 1, { textKey = 'text', descending = true } = {}) {
  const rows = new Map();
  for (const it of items) {
    const y = Math.round(it.y / eps) * eps;
    if (!rows.has(y)) rows.set(y, []);
    rows.get(y).push(it);
  }
  const sortFn = descending ? (a, b) => b - a : (a, b) => a - b;
  const lines = [];
  for (const y of [...rows.keys()].sort(sortFn)) {
    const row = rows.get(y).sort((a, b) => a.x - b.x);
    lines.push({ y, items: row, text: row.map(r => r[textKey]).join(' ').trim() });
  }
  return lines;
}

/* ===================== PDF.js Init ===================== */
pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.11.338/pdf.worker.min.js";
