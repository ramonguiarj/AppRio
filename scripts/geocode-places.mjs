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

// O Photon e o Nominatim recusam (503/429) ou derrubam a conexão quando recebem pedidos rápidos demais.
// Por isso: um intervalo mínimo entre pedidos e novas tentativas com espera crescente.
let lastRequest = 0;
async function politeFetch(url, headers, label, timeoutMs) {
  for (let attempt = 0; ; attempt++) {
    const wait = lastRequest + 1100 - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequest = Date.now();
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
      if (r.ok) return r;
      if (![429, 502, 503, 504].includes(r.status) || attempt >= 4) throw new Error(`${label}_${r.status}`);
    } catch (err) {
      if (String(err.message).startsWith(label) || attempt >= 4) throw err;
    }
    await sleep(3000 * 2 ** attempt); // 3s, 6s, 12s, 24s
  }
}

async function photon(q) {
  const params = new URLSearchParams({ q, limit: "8", bbox: BBOX });
  const r = await politeFetch(`https://photon.komoot.io/api/?${params}`, { "User-Agent": UA }, "photon", 10000);
  return (await r.json()).features || [];
}

// Nominatim (OpenStreetMap): conhece números de porta interpolados que o Photon às vezes não acha.
// Política de uso: no máximo 1 pedido por segundo e com User-Agent identificado.
async function nominatim(params) {
  const q = new URLSearchParams({ ...params, format: "jsonv2", addressdetails: "1", limit: "5", countrycodes: "br", viewbox: BBOX, bounded: "1" });
  const r = await politeFetch(`https://nominatim.openstreetmap.org/search?${q}`, { "User-Agent": UA, "Accept-Language": "pt-BR" }, "nominatim", 15000);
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
  // "geoName": outro nome pelo qual o OpenStreetMap conhece o lugar (ex.: o salão onde a festa acontece)
  const nameWords = keyWords(place.geoName || place.name);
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
  const byName = await photon(`${place.geoName || place.name}, ${place.bairro}, Rio de Janeiro`);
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
  const nomName = await nominatim({ q: `${place.geoName || place.name}, ${place.bairro}, Rio de Janeiro` });
  const hitName = nomName.find((r) => {
    const have = new Set(keyWords(r.name || ""));
    return inRio(Number(r.lat), Number(r.lon)) && nameWords.length > 0 && nameWords.every((w) => have.has(w)) && (roadOk(r.address) || !r.address?.road);
  });
  if (hitName) return { coords: asCoords(hitName), how: "nome (Nominatim)" };
  return null;
}

const result = { ...PREVIOUS };
let ok = 0;
let failed = [];
for (const place of PLACES_MORE) {
  if (Number.isFinite(place.lat) && Number.isFinite(place.lng)) continue;
  try {
    const found = await locate(place);
    if (found) { result[place.id] = found.coords; ok++; console.log(`  ✓ ${place.name} (${found.how})`); }
    else {
      failed.push(place.name);
      // Pistas para conferir à mão: o que o Photon acha só pelo nome (sem bairro) e pela rua
      try {
        for (const q of [`${place.geoName || place.name}, Rio de Janeiro`, `${place.address}, Rio de Janeiro`]) {
          const hits = (await photon(q)).slice(0, 4).map((f) => { const p = f.properties || {}; const [lng, lat] = f.geometry?.coordinates || []; return `${p.name || "-"} | ${p.street || "-"} ${p.housenumber || ""} | ${p.district || p.suburb || p.city || "-"} | ${p.osm_type || ""}${p.osm_id || ""} | ${lat},${lng}`; });
          console.log(`    ? ${place.name} [${q}]: ${hits.join(" || ") || "nada"}`);
        }
      } catch {}
    }
  } catch (err) {
    failed.push(`${place.name} (${err.message})`);
  }
  await sleep(400);
}

const body = Object.entries(result).map(([id, [lat, lng]]) => `  ${id}: [${lat}, ${lng}],`).join("\n");
writeFileSync(OUT, `// Arquivo gerado por scripts/geocode-places.mjs durante o build. Não edite à mão.\n// id: [lat, lng]\nexport const GEO = {\n${body}\n};\n`);
console.log(`Coordenadas: ${ok} encontradas, ${failed.length} sem resultado.`);
if (failed.length) console.log(`  Sem coordenada (não aparecem no app): ${failed.join("; ")}`);
