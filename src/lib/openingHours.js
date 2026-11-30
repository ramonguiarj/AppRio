// "Aberto agora": calcula pelo horário do Rio (America/Sao_Paulo) a partir dos
// períodos de funcionamento (vindos do OpenStreetMap). Cada período: { o: [dia, hora, min], c: [dia, hora, min] | null }
// dia 0 = domingo.

const WEEK = 7 * 24 * 60;
const toMin = ([d, h, m]) => d * 1440 + h * 60 + m;

export function nowInRio(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23",
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, minute: day * 1440 + Number(get("hour")) * 60 + Number(get("minute")) };
}

export function isAlwaysOpen(periods) {
  return periods.length === 1 && !periods[0].c && periods[0].o && toMin(periods[0].o) === 0;
}

const pad = (n) => String(n).padStart(2, "0");
const hhmm = ([, h, m]) => `${pad(h)}:${pad(m)}`;

// Retorna { open, always, changeAt: [dia,h,m] | null } ou null se não houver dados
export function openStatus(periods, date = new Date()) {
  if (!Array.isArray(periods) || periods.length === 0) return null;
  if (isAlwaysOpen(periods)) return { open: true, always: true, changeAt: null };
  const now = nowInRio(date).minute;
  let next = null;
  for (const p of periods) {
    if (!p.o || !p.c) continue;
    const start = toMin(p.o);
    let end = toMin(p.c);
    if (end <= start) end += WEEK;
    for (const shift of [0, WEEK]) {
      const t = now + shift;
      if (t >= start && t < end) return { open: true, always: false, changeAt: p.c };
    }
    const wait = (start - now + WEEK) % WEEK;
    if (!next || wait < next.wait) next = { wait, at: p.o };
  }
  return { open: false, always: false, changeAt: next ? next.at : null };
}

const LABELS = {
  pt: { open: "Aberto agora", closed: "Fechado agora", always: "Aberto 24 horas", closes: "fecha às", opens: "abre", at: "às", tomorrow: "amanhã", closedDay: "Fechado", title: "Horário de funcionamento", source: "Horários do OpenStreetMap; podem mudar em feriados." },
  en: { open: "Open now", closed: "Closed now", always: "Open 24 hours", closes: "closes at", opens: "opens", at: "at", tomorrow: "tomorrow", closedDay: "Closed", title: "Opening hours", source: "Hours from OpenStreetMap; may change on holidays." },
  es: { open: "Abierto ahora", closed: "Cerrado ahora", always: "Abierto las 24 horas", closes: "cierra a las", opens: "abre", at: "a las", tomorrow: "mañana", closedDay: "Cerrado", title: "Horario", source: "Horarios de OpenStreetMap; pueden cambiar en feriados." },
};
export const hoursLabels = (lang) => LABELS[lang] || LABELS.pt;

function dayName(day, lang, style = "long") {
  // 4 de janeiro de 2026 foi um domingo
  const date = new Date(Date.UTC(2026, 0, 4 + day, 12));
  const locale = lang === "pt" ? "pt-BR" : lang;
  return new Intl.DateTimeFormat(locale, { weekday: style, timeZone: "UTC" }).format(date);
}

export function statusText(status, lang, date = new Date()) {
  if (!status) return "";
  const L = hoursLabels(lang);
  if (status.always) return L.always;
  if (!status.changeAt) return status.open ? L.open : L.closed;
  const today = nowInRio(date).day;
  const day = status.changeAt[0];
  let when = "";
  if (day !== today) when = day === (today + 1) % 7 ? `${L.tomorrow} ` : `${dayName(day, lang, "short")} `;
  if (status.open) return `${L.open} · ${L.closes} ${hhmm(status.changeAt)}`;
  return `${L.closed} · ${L.opens} ${when}${L.at} ${hhmm(status.changeAt)}`.replace(/ +/g, " ");
}

// Lista de segunda a domingo: [{ day, label, text }]
export function weekSchedule(periods, lang) {
  if (!Array.isArray(periods) || periods.length === 0) return [];
  const L = hoursLabels(lang);
  const order = [1, 2, 3, 4, 5, 6, 0];
  if (isAlwaysOpen(periods)) return order.map((d) => ({ day: d, label: dayName(d, lang), text: L.always }));
  return order.map((d) => {
    const ranges = periods
      .filter((p) => p.o && p.o[0] === d)
      .sort((a, b) => toMin(a.o) - toMin(b.o))
      .map((p) => (p.c ? `${hhmm(p.o)}–${hhmm(p.c)}` : `${hhmm(p.o)}–`));
    return { day: d, label: dayName(d, lang), text: ranges.length ? ranges.join(", ") : L.closedDay };
  });
}
