// Funções compartilhadas para consultar o OpenStreetMap (gratuito, sem chave).
// Arquivos começando com "_" não viram rota na Vercel.
// Dados © colaboradores do OpenStreetMap (licença ODbL).

const OVERPASS_SERVERS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const USER_AGENT = "RamonGuia/1.0 (https://guiario.vercel.app)";

// Município do Rio: sul, oeste, norte, leste
export const RIO_BBOX = [-23.09, -43.8, -22.74, -43.09];

export function insideRio(lat, lng) {
  return lat >= RIO_BBOX[0] && lat <= RIO_BBOX[2] && lng >= RIO_BBOX[1] && lng <= RIO_BBOX[3];
}

export async function overpass(query) {
  let lastError;
  for (const server of OVERPASS_SERVERS) {
    try {
      const response = await fetch(server, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": USER_AGENT },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(40000),
      });
      if (!response.ok) throw new Error(`overpass_${response.status}`);
      const data = await response.json();
      return data.elements || [];
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("overpass_failed");
}

export const elementCoords = (el) => (el.type === "node" ? { lat: el.lat, lng: el.lon } : el.center ? { lat: el.center.lat, lng: el.center.lon } : null);
export const elementId = (el) => `osm-${el.type[0]}${el.id}`;

// ---------- Horário de funcionamento (campo opening_hours do OSM) ----------
// Entende os formatos mais comuns ("Mo-Fr 09:00-18:00; Sa 10:00-14:00", "24/7",
// "Th-Sa 18:00-02:00", "Su off"). Se aparecer algo que não dá pra ler com
// segurança (feriados, meses, nascer do sol...), devolve null: melhor não
// mostrar horário do que mostrar errado.
const DAYS = { Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6 };

function parseDays(spec) {
  const days = new Set();
  for (const part of spec.split(",")) {
    const range = part.trim().match(/^(Mo|Tu|We|Th|Fr|Sa|Su)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))?$/);
    if (!range) return null;
    const start = DAYS[range[1]];
    const end = range[2] ? DAYS[range[2]] : start;
    for (let d = start; ; d = (d + 1) % 7) { days.add(d); if (d === end) break; }
  }
  return days;
}

function parseTimes(spec) {
  const spans = [];
  for (const part of spec.split(",")) {
    const m = part.trim().match(/^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const open = Number(m[1]) * 60 + Number(m[2]);
    let close = Number(m[3]) * 60 + Number(m[4]);
    if (open > 24 * 60 || close > 48 * 60) return null;
    if (close <= open) close += 24 * 60; // passa da meia-noite
    spans.push([open, close]);
  }
  return spans;
}

export function parseOpeningHours(raw) {
  if (typeof raw !== "string") return null;
  const text = raw.trim();
  if (!text || text.length > 300) return null;
  if (text === "24/7") return [{ o: [0, 0, 0], c: null }];
  const week = Array.from({ length: 7 }, () => null); // null = sem regra
  for (const ruleRaw of text.split(";")) {
    const rule = ruleRaw.trim();
    if (!rule) continue;
    if (/^(PH|SH)\b/.test(rule)) continue; // feriados: o app já avisa que o horário pode mudar
    let m = rule.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)(?:,(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)*)\s+(.+)$/);
    let days;
    let times;
    if (m) { days = parseDays(m[1]); times = m[2].trim(); }
    else { days = new Set([0, 1, 2, 3, 4, 5, 6]); times = rule; }
    if (!days) return null;
    if (/^(off|closed)$/i.test(times)) { for (const d of days) week[d] = []; continue; }
    if (times === "00:00-24:00" || times === "24/7") { for (const d of days) week[d] = [[0, 24 * 60]]; continue; }
    const spans = parseTimes(times);
    if (!spans) return null;
    for (const d of days) week[d] = spans;
  }
  if (week.every((d) => d === null)) return null;
  if (week.every((d) => d && d.length === 1 && d[0][0] === 0 && d[0][1] >= 24 * 60)) return [{ o: [0, 0, 0], c: null }];
  const periods = [];
  week.forEach((spans, day) => {
    for (const [open, close] of spans || []) {
      const closeDay = (day + Math.floor(close / (24 * 60))) % 7;
      const closeMin = close % (24 * 60);
      periods.push({ o: [day, Math.floor(open / 60), open % 60], c: [closeDay, Math.floor(closeMin / 60), closeMin % 60] });
    }
  });
  return periods.length ? periods : null;
}
