// Mais lugares por categoria, vindos do OpenStreetMap (gratuito, sem chave).
// Dados © colaboradores do OpenStreetMap (licença ODbL).
// A resposta fica guardada na Vercel por 30 dias.
//
// Só para categorias em que o OSM é confiável sem avaliações: pontos turísticos
// (os que têm página na Wikidata), praias, compras e serviços. Hotéis,
// restaurantes e bares continuam só com a lista feita à mão, porque o OSM não
// tem notas e o app mostraria lugares sem saber se são bons.
import { PLACES } from "../src/data/places.js";
import { RIO_BBOX, overpass, elementCoords, elementId, insideRio, parseOpeningHours } from "./_osm.js";

const CITY = RIO_BBOX.join(",");
// Zona Sul, Centro e Barra — onde o turista mais circula
const TOURIST = [-23.03, -43.4, -22.88, -43.15].join(",");

const QUERIES = {
  turismo: `
    nwr["tourism"~"^(attraction|museum|viewpoint|gallery|aquarium|zoo)$"]["name"]["wikidata"](${CITY});
    nwr["historic"~"^(monument|fort|castle|church|memorial|building|ruins)$"]["name"]["wikidata"](${CITY});
    nwr["leisure"~"^(park|garden|nature_reserve)$"]["name"]["wikidata"](${CITY});
    nwr["amenity"~"^(theatre|arts_centre|planetarium)$"]["name"]["wikidata"](${CITY});`,
  praias: `
    nwr["natural"="beach"]["name"](${CITY});`,
  compras: `
    nwr["shop"="mall"]["name"](${CITY});
    nwr["shop"~"^(gift|souvenir|craft|art)$"]["name"](${TOURIST});
    nwr["amenity"="marketplace"]["name"](${TOURIST});`,
  servicos: `
    nwr["aeroway"="aerodrome"]["iata"](${CITY});
    nwr["amenity"="bus_station"]["name"~"Rodovi",i](${CITY});
    nwr["amenity"="hospital"]["name"]["emergency"!="no"](${TOURIST});
    nwr["amenity"="pharmacy"]["opening_hours"="24/7"](${TOURIST});
    nwr["amenity"="bureau_de_change"]["name"](${TOURIST});`,
};

function subOf(cat, t) {
  if (cat === "turismo") return t.tourism === "viewpoint" ? "por-do-sol" : "cultura";
  if (cat === "compras") return t.shop === "mall" ? "shopping" : "lembrancinhas";
  if (cat === "servicos") {
    if (t.aeroway) return "aeroportos";
    if (t.amenity === "bus_station") return "rodoviarias";
    if (t.amenity === "hospital") return "hospitais";
    if (t.amenity === "pharmacy") return "farmacias";
    if (t.amenity === "bureau_de_change") return "cambio";
  }
  return undefined;
}

// Bairro: usa o do OSM; se não tiver, o bairro mais próximo entre os lugares da lista
const CENTROIDS = (() => {
  const acc = new Map();
  for (const p of PLACES) {
    if (!p.bairro || /[/(]/.test(p.bairro)) continue;
    const a = acc.get(p.bairro) || { lat: 0, lng: 0, n: 0 };
    a.lat += p.lat; a.lng += p.lng; a.n += 1;
    acc.set(p.bairro, a);
  }
  return [...acc.entries()].map(([bairro, a]) => ({ bairro, lat: a.lat / a.n, lng: a.lng / a.n }));
})();
function nearestBairro(lat, lng) {
  let best = null;
  for (const c of CENTROIDS) {
    const d = (c.lat - lat) ** 2 + ((c.lng - lng) * Math.cos((lat * Math.PI) / 180)) ** 2;
    if (!best || d < best.d) best = { d, bairro: c.bairro };
  }
  // mais de ~1,5 km do bairro conhecido mais próximo: não arrisca
  return best && best.d < 0.0002 ? best.bairro : "Rio de Janeiro";
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ erro: "Método não permitido." });
  }
  const categoria = typeof req.query?.categoria === "string" ? req.query.categoria : "";
  if (!Object.hasOwn(QUERIES, categoria)) {
    // Categoria sem lista extra: resposta vazia, guardada por bastante tempo
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=2592000");
    return res.status(200).json({ categoria, lugares: [] });
  }

  try {
    const elements = await overpass(`[out:json][timeout:60];(${QUERIES[categoria]});out center tags;`);
    const vistos = new Set();
    const lugares = [];
    for (const el of elements) {
      const t = el.tags || {};
      const name = (t["name:pt"] || t.name || "").trim();
      const pos = elementCoords(el);
      if (!name || !pos || !insideRio(pos.lat, pos.lng)) continue;
      if (t.disused || t["disused:amenity"] || t.abandoned) continue;
      const key = `${name.toLowerCase()}|${pos.lat.toFixed(3)}|${pos.lng.toFixed(3)}`;
      if (vistos.has(key)) continue;
      vistos.add(key);
      const sub = subOf(categoria, t);
      lugares.push({
        id: elementId(el),
        name: name.slice(0, 120),
        cat: categoria,
        ...(sub ? { sub } : {}),
        bairro: (t["addr:suburb"] || nearestBairro(pos.lat, pos.lng)).slice(0, 60),
        lat: Math.round(pos.lat * 1e6) / 1e6,
        lng: Math.round(pos.lng * 1e6) / 1e6,
        rating: 0,
        hours: parseOpeningHours(t.opening_hours),
        origem: "osm",
      });
    }
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800");
    return res.status(200).json({ categoria, atualizadoEm: new Date().toISOString(), lugares: lugares.slice(0, 250) });
  } catch {
    return res.status(502).json({ erro: "Indisponível no momento." });
  }
}
