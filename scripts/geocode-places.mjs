// Calcula as coordenadas dos lugares de src/data/places-more.js pelo endereço,
// usando o Photon (busca gratuita do OpenStreetMap). Roda antes do "vite build".
// Só aceita um resultado se a rua bater com a do endereço (ou o nome bater com o
// do lugar) e se estiver dentro do Rio — melhor não mostrar do que mostrar no lugar errado.
// Se a internet falhar, o build continua (os lugares sem coordenada só não aparecem).
import { writeFileSync } from "node:fs";
import { PLACES_MORE } from "../src/data/places-more.js";
import { GEO as PREVIOUS } from "../src/data/places-more.geo.js";

const OUT = new URL("../src/data/places-more.geo.js", import.meta.url);
const BBOX = "-43.8,-23.09,-43.09,-22.74";
const UA = "RamonGuia/1.0 (https://guiario.vercel.app)";
const STOP = new Set(["rua", "avenida", "av", "largo", "ladeira", "praca", "travessa", "estrada", "de", "da", "do", "dos", "das", "e", "hotel", "restaurante", "bar", "the", "rio", "janeiro"]);

const normalize = (s = "") => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const keyWords = (s) => normalize(s).split(" ").filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const inRio = (lat, lng) => lat >= -23.09 && lat <= -22.74 && lng >= -43.8 && lng <= -43.09;

async function photon(q, tries = 3) {
  const params = new URLSearchParams({ q, limit: "8", bbox: BBOX });
  let r;
  for (let i = 1; ; i++) {
    try {
      r = await fetch(`https://photon.komoot.io/api/?${params}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(15000 * i) });
      if (r.status >= 500 && i < tries) { await sleep(2000 * i); continue; }
      break;
    } catch (err) {
      if (i >= tries) throw err;
      await sleep(2000 * i);
    }
  }
  if (!r.ok) throw new Error(`photon_${r.status}`);
  return (await r.json()).features || [];
}

// Nominatim (OpenStreetMap): conhece números de porta interpolados que o Photon às vezes não acha.
// Política de uso: no máximo 1 pedido por segundo e com User-Agent identificado.
async function nominatim(params) {
  const q = new URLSearchParams({ ...params, format: "jsonv2", addressdetails: "1", limit: "5", countrycodes: "br", viewbox: BBOX, bounded: "1" });
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${q}`, { headers: { "User-Agent": UA, "Accept-Language": "pt-BR" }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`nominatim_${r.status}`);
  return r.json();
}

function pick(features, check) {
  for (const f of features) {
    const [lng, lat] = f.geometry?.coordinates || [];
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !inRio(lat, lng)) continue;
    if (check(f.properties || {})) return [Math.round(lat * 1e6) / 1e6, Math.round(lng * 1e6) / 1e6];
  }
  return null;
}

async function locate(place) {
  const [street, number] = place.address.split(",").map((s) => s.trim());
  const streetWords = keyWords(street);
  const nameWords = keyWords(place.name);
  // 1) pelo endereço: a rua tem que bater; de preferência o número também
  const byAddress = await photon(`${street} ${number || ""}, ${place.bairro}, Rio de Janeiro`);
  const sameStreet = (p) => {
    const have = new Set(keyWords(`${p.street || ""} ${p.name || ""}`));
    return streetWords.length > 0 && streetWords.every((w) => have.has(w));
  };
  const exact = pick(byAddress, (p) => sameStreet(p) && number && String(p.housenumber || "").split(/[^0-9]/)[0] === number.replace(/\D/g, ""));
  if (exact) return { coords: exact, how: "endereço exato" };
  // número vizinho na mesma rua (diferença de até 30: mesmo quarteirão)
  const wanted = Number(String(number || "").replace(/\D/g, ""));
  const near = Number.isFinite(wanted) && wanted > 0 && pick(byAddress, (p) => {
    const n = Number(String(p.housenumber || "").split(/[^0-9]/)[0]);
    return sameStreet(p) && Number.isFinite(n) && n > 0 && Math.abs(n - wanted) <= 30;
  });
  if (near) return { coords: near, how: "número vizinho" };
  // 2) pelo nome do lugar: nome tem que bater e a rua também
  await sleep(400);
  const byName = await photon(`${place.name}, ${place.bairro}, Rio de Janeiro`);
  const sameName = pick(byName, (p) => {
    const have = new Set(keyWords(p.name || ""));
    return nameWords.length > 0 && nameWords.every((w) => have.has(w)) && (sameStreet(p) || !p.street);
  });
  if (sameName) return { coords: sameName, how: "nome" };
  // 3) Nominatim pelo endereço: rua e número têm que bater
  const asCoords = (r) => [Math.round(Number(r.lat) * 1e6) / 1e6, Math.round(Number(r.lon) * 1e6) / 1e6];
  const roadOk = (a = {}) => {
    const have = new Set(keyWords(a.road || ""));
    return streetWords.length > 0 && streetWords.every((w) => have.has(w));
  };
  const numberOk = (a = {}) => number && String(a.house_number || "").split(/[^0-9]/)[0] === number.replace(/\D/g, "");
  await sleep(1100);
  const nomAddr = await nominatim({ street: `${number || ""} ${street}`.trim(), city: "Rio de Janeiro" });
  const hitAddr = nomAddr.find((r) => inRio(Number(r.lat), Number(r.lon)) && roadOk(r.address) && numberOk(r.address));
  if (hitAddr) return { coords: asCoords(hitAddr), how: "endereço exato (Nominatim)" };
  // 4) Nominatim pelo nome: nome tem que bater e a rua também
  await sleep(1100);
  const nomName = await nominatim({ q: `${place.name}, ${place.bairro}, Rio de Janeiro` });
  const hitName = nomName.find((r) => {
    const have = new Set(keyWords(r.name || ""));
    return inRio(Number(r.lat), Number(r.lon)) && nameWords.length > 0 && nameWords.every((w) => have.has(w)) && (roadOk(r.address) || !r.address?.road);
  });
  if (hitName) return { coords: asCoords(hitName), how: "nome (Nominatim)" };
  return null;
}

// Coordenadas já encontradas em builds anteriores (publicadas pelo próprio site em /geo-cache.json).
// Assim o build só procura o que ainda falta e não perde nada se o serviço de mapas estiver lento.
const SITE = process.env.SITE_URL || "https://guiario.vercel.app";
let LIVE = {};
try {
  const r = await fetch(`${SITE}/geo-cache.json`, { signal: AbortSignal.timeout(10000) });
  if (r.ok) LIVE = await r.json();
} catch { /* sem cache: procura tudo */ }
const ids = new Set(PLACES_MORE.map((p) => String(p.id)));
const valid = (c) => Array.isArray(c) && c.length === 2 && inRio(c[0], c[1]);
const result = {};
for (const [id, c] of Object.entries({ ...LIVE, ...PREVIOUS })) if (ids.has(id) && valid(c)) result[id] = c;
console.log(`Coordenadas já conhecidas: ${Object.keys(result).length}`);
let ok = 0;
let failed = [];
for (const place of PLACES_MORE) {
  if (Number.isFinite(place.lat) && Number.isFinite(place.lng)) continue;
  if (result[place.id]) continue;
  try {
    const found = await locate(place);
    if (found) { result[place.id] = found.coords; ok++; console.log(`  ✓ ${place.name} (${found.how})`); }
    else { failed.push(place.name); }
  } catch (err) {
    failed.push(`${place.name} (${err.message})`);
  }
  await sleep(400);
}

const body = Object.entries(result).map(([id, [lat, lng]]) => `  ${id}: [${lat}, ${lng}],`).join("\n");
writeFileSync(new URL("../public/geo-cache.json", import.meta.url), JSON.stringify(result));
writeFileSync(OUT, `// Coordenadas dos lugares de places-more.js (cache). O build completa as que faltam.\n// id: [lat, lng]\nexport const GEO = {\n${body}\n};\n`);
console.log(`Coordenadas: ${ok} encontradas, ${failed.length} sem resultado.`);
if (failed.length) console.log(`  Sem coordenada (não aparecem no app): ${failed.join("; ")}`);
