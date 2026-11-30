// Horário de funcionamento de um lugar (para "Aberto agora").
// Recebe o id do Google (?id=) ou nome + coordenadas (?q=&lat=&lng=).
// A resposta fica guardada na Vercel por 30 dias.
import { googleFetch, hoursOf, insideRio } from "./_google.js";

const FIELDS = ["id", "regularOpeningHours", "rating", "userRatingCount", "googleMapsUri", "businessStatus"];

function shape(place) {
  return {
    id: place.id || null,
    hours: hoursOf(place),
    rating: place.rating ?? null,
    reviews: place.userRatingCount ?? null,
    mapsUri: place.googleMapsUri || null,
    status: place.businessStatus || null,
  };
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ erro: "Método não permitido." });
  }
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) return res.status(503).json({ erro: "Indisponível." });

  const id = typeof req.query?.id === "string" ? req.query.id.trim() : "";
  const q = typeof req.query?.q === "string" ? req.query.q.trim() : "";
  const lat = Number(req.query?.lat);
  const lng = Number(req.query?.lng);

  try {
    let place = null;
    if (id) {
      if (!/^[A-Za-z0-9_-]{10,300}$/.test(id)) return res.status(400).json({ erro: "Id inválido." });
      place = await googleFetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, {
        apiKey, method: "GET", fieldMask: FIELDS.join(","),
      });
    } else {
      if (q.length < 2 || q.length > 120 || !Number.isFinite(lat) || !Number.isFinite(lng) || !insideRio(lat, lng)) {
        return res.status(400).json({ erro: "Parâmetros inválidos." });
      }
      const data = await googleFetch("https://places.googleapis.com/v1/places:searchText", {
        apiKey,
        fieldMask: FIELDS.map((f) => `places.${f}`).join(","),
        body: {
          textQuery: q,
          languageCode: "pt-BR",
          regionCode: "BR",
          pageSize: 1,
          locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: 400 } },
        },
      });
      place = data.places?.[0] || null;
    }
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800");
    return res.status(200).json(place ? shape(place) : { id: null, hours: null });
  } catch {
    return res.status(502).json({ erro: "Indisponível." });
  }
}
