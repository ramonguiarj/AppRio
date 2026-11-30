import { useEffect, useMemo, useState } from "react";

// Busca mais lugares da categoria no OpenStreetMap (via /api/explore-places) e junta
// com a lista feita à mão, sem repetir lugares. Guarda o resultado no celular
// para funcionar sem internet e não consultar o servidor toda hora.
// Hotéis, restaurantes e bares ficam só com a lista feita à mão (o OSM não tem notas)
const CATEGORIES = new Set(["turismo", "praias", "compras", "servicos"]);
const CACHE_PREFIX = "apprio-explore-v2-";
const FRESH_MS = 24 * 60 * 60 * 1000;

function readCache(cat) {
  try {
    const data = JSON.parse(localStorage.getItem(CACHE_PREFIX + cat) || "null");
    if (data && Array.isArray(data.lugares)) return data;
  } catch {}
  return null;
}

function writeCache(cat, lugares) {
  try { localStorage.setItem(CACHE_PREFIX + cat, JSON.stringify({ t: Date.now(), lugares })); } catch {}
}

const normalize = (s = "") => String(s).toLocaleLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const STOP = new Set([
  "hotel", "hostel", "pousada", "restaurante", "bar", "boteco", "praia", "da", "de", "do", "dos", "das", "o", "a", "rio", "janeiro", "the", "e",
  "cafe", "padaria", "shopping", "hospital", "museu", "by", "and", "&",
  // nomes de bairro aparecem em muitos nomes e não identificam o lugar
  "copacabana", "ipanema", "leblon", "botafogo", "flamengo", "centro", "lapa", "santa", "teresa", "urca", "leme", "barra", "tijuca",
  "gavea", "lagoa", "jardim", "botanico", "laranjeiras", "catete", "gloria", "recreio", "sao", "conrado", "zona", "sul", "beach", "praia",
]);
const keyWords = (name) => normalize(name).split(" ").filter((w) => w.length > 2 && !STOP.has(w));

function distanceKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

// O lugar extra é o mesmo de um lugar da lista? (perto e com nome parecido)
export function isSamePlace(g, local) {
  const d = distanceKm(g, local);
  if (d > 0.6) return false;
  const a = normalize(g.name);
  const b = normalize(local.name);
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const wa = keyWords(g.name);
  const wb = new Set(keyWords(local.name));
  const shared = wa.filter((w) => wb.has(w)).length;
  return shared > 0 && (d < 0.25 || shared >= 2);
}

export function useExtraPlaces(category, curated) {
  const [byCat, setByCat] = useState(() => {
    const initial = {};
    for (const cat of CATEGORIES) { const c = readCache(cat); if (c) initial[cat] = c.lugares; }
    return initial;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!CATEGORIES.has(category)) return undefined;
    const cached = readCache(category);
    if (cached && Date.now() - cached.t < FRESH_MS) return undefined;
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/explore-places?categoria=${encodeURIComponent(category)}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("explore_failed"))))
      .then((data) => {
        const lugares = (data.lugares || []).filter((p) => p && typeof p.id === "string" && Number.isFinite(p.lat) && Number.isFinite(p.lng));
        writeCache(category, lugares);
        setByCat((prev) => ({ ...prev, [category]: lugares }));
      })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [category]);

  const extra = useMemo(() => {
    const list = byCat[category] || [];
    const local = curated.filter((p) => p.cat === category);
    return list.filter((g) => !local.some((l) => isSamePlace(g, l)));
  }, [byCat, category, curated]);

  const all = useMemo(() => Object.values(byCat).flat(), [byCat]);
  return { extra, all, loading };
}
