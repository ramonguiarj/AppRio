// Horário de funcionamento de um lugar (para "Aberto agora"), pelo OpenStreetMap.
// Gratuito e sem chave. Dados © colaboradores do OpenStreetMap (licença ODbL).
// Recebe ?q=nome&lat=&lng= ou ?id=osm-n123 e procura o lugar com horário a até 150 m.
// A resposta fica guardada na Vercel por 30 dias.
import { overpass, elementCoords, insideRio, parseOpeningHours } from "./_osm.js";

const STOP = new Set(["hotel", "restaurante", "bar", "praia", "cafe", "da", "de", "do", "dos", "das", "rio", "janeiro", "the", "e", "o", "a"]);
const normalize = (s = "") => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const words = (s) => normalize(s).replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ erro: "Método não permitido." });
  }
  const id = typeof req.query?.id === "string" ? req.query.id.trim() : "";
  const q = typeof req.query?.q === "string" ? req.query.q.trim() : "";
  const lat = Number(req.query?.lat);
  const lng = Number(req.query?.lng);

  let query;
  let wanted = [];
  const idMatch = /^osm-([nwr])(\d{1,15})$/.exec(id);
  if (idMatch) {
    const type = { n: "node", w: "way", r: "relation" }[idMatch[1]];
    query = `[out:json][timeout:25];${type}(${idMatch[2]});out center tags;`;
  } else {
    if (q.length < 2 || q.length > 120 || !Number.isFinite(lat) || !Number.isFinite(lng) || !insideRio(lat, lng)) {
      return res.status(400).json({ erro: "Parâmetros inválidos." });
    }
    wanted = words(q);
    if (!wanted.length) wanted = [normalize(q)];
    query = `[out:json][timeout:25];nwr(around:150,${lat.toFixed(5)},${lng.toFixed(5)})["name"]["opening_hours"];out center tags;`;
  }

  try {
    const elements = await overpass(query);
    let best = null;
    for (const el of elements) {
      const t = el.tags || {};
      if (!t.opening_hours) continue;
      if (idMatch) { best = { el }; break; }
      const have = new Set(words(`${t.name || ""} ${t["name:pt"] || ""} ${t.brand || ""}`));
      const score = wanted.filter((w) => have.has(w)).length;
      if (score === 0) continue;
      const pos = elementCoords(el);
      const dist = pos ? (pos.lat - lat) ** 2 + (pos.lng - lng) ** 2 : 1;
      if (!best || score > best.score || (score === best.score && dist < best.dist)) best = { el, score, dist };
    }
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800");
    return res.status(200).json({ hours: best ? parseOpeningHours(best.el.tags.opening_hours) : null });
  } catch {
    return res.status(502).json({ erro: "Indisponível no momento." });
  }
}
