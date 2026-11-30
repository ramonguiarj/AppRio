// Lista mais lugares bem avaliados de cada categoria, direto do Google Places.
// A resposta fica guardada na Vercel por 7 dias, então o Google é consultado
// poucas vezes por semana (custo baixo), mas os dados se mantêm atualizados.
import { RIO_BOUNDS, googleFetch, neighborhoodOf, priceText, hoursOf, insideRio } from "./_google.js";

const BAIRROS_TURISTICOS = ["Copacabana", "Ipanema", "Leblon", "Botafogo", "Flamengo", "Centro", "Lapa", "Santa Teresa", "Barra da Tijuca"];

// Cada busca: q (texto), filtros mínimos e, se for o caso, subaba (sub) ou refeição (meals)
const PLANOS = {
  hospedagem: [
    ...["Copacabana", "Ipanema", "Leblon", "Botafogo", "Flamengo", "Centro", "Santa Teresa", "Barra da Tijuca", "Leme"].map((b) => ({ q: `hotel ${b}`, type: "lodging" })),
    { q: "pousada Santa Teresa", type: "lodging" },
    { q: "hostel Copacabana Ipanema", type: "lodging" },
    { q: "hostel Botafogo Centro Lapa", type: "lodging" },
  ].map((x) => ({ ...x, minRating: 4.3, minReviews: 100 })),
  alimentacao: [
    ...["Copacabana", "Ipanema", "Leblon", "Botafogo", "Centro", "Lapa", "Santa Teresa", "Urca", "Flamengo", "Jardim Botânico", "Barra da Tijuca"].map((b) => ({ q: `restaurante ${b}`, type: "restaurant", meals: ["almoco", "jantar"] })),
    { q: "churrascaria Rio de Janeiro", type: "restaurant", meals: ["almoco", "jantar"] },
    { q: "restaurante frutos do mar Zona Sul Rio", type: "restaurant", meals: ["almoco", "jantar"] },
    { q: "comida brasileira típica Rio de Janeiro", type: "restaurant", meals: ["almoco", "jantar"] },
    { q: "café da manhã brunch Zona Sul Rio", meals: ["cafe"] },
    { q: "padaria café Centro Rio de Janeiro", meals: ["cafe"] },
  ].map((x) => ({ ...x, minRating: 4.4, minReviews: 200 })),
  diversao: [
    { q: "roda de samba Rio de Janeiro" },
    { q: "samba ao vivo Lapa" },
    { q: "pagode ao vivo Rio de Janeiro" },
    { q: "bar com música ao vivo Botafogo" },
    { q: "bar com música ao vivo Copacabana" },
    { q: "bar com música ao vivo Ipanema Leblon" },
    { q: "boteco tradicional Centro Rio" },
    { q: "bar Botafogo" },
    { q: "bar Leblon" },
    { q: "rooftop bar Rio de Janeiro" },
    { q: "jazz bar bossa nova Rio de Janeiro" },
    { q: "casa de show Rio de Janeiro" },
  ].map((x) => ({ ...x, minRating: 4.3, minReviews: 150 })),
  turismo: [
    { q: "pontos turísticos Rio de Janeiro" },
    { q: "museu Rio de Janeiro" },
    { q: "mirante Rio de Janeiro" },
    { q: "igreja histórica Centro Rio de Janeiro" },
    { q: "parque Rio de Janeiro" },
    { q: "trilha Rio de Janeiro" },
    { q: "centro cultural Rio de Janeiro" },
    { q: "monumento histórico Rio de Janeiro" },
    { q: "pôr do sol Rio de Janeiro" },
  ].map((x) => ({ ...x, minRating: 4.4, minReviews: 300 })),
  praias: [
    { q: "praia Zona Sul Rio de Janeiro" },
    { q: "praia Barra da Tijuca Recreio" },
    { q: "praia Zona Oeste Rio de Janeiro Grumari Guaratiba" },
    { q: "praia Niterói Rio de Janeiro baía" },
    { q: "praia Ilha de Paquetá Ilha do Governador" },
    { q: "praia Rio de Janeiro" },
  ].map((x) => ({ ...x, type: "beach", minRating: 4.2, minReviews: 50 })),
  compras: [
    { q: "loja de souvenirs Rio de Janeiro", sub: "lembrancinhas" },
    { q: "loja de artesanato Rio de Janeiro", sub: "lembrancinhas" },
    { q: "feira de artesanato Rio de Janeiro", sub: "lembrancinhas" },
    { q: "loja de lembranças Copacabana Ipanema", sub: "lembrancinhas" },
    { q: "shopping center Zona Sul Rio de Janeiro", sub: "shopping", type: "shopping_mall" },
    { q: "shopping center Centro Barra Rio de Janeiro", sub: "shopping", type: "shopping_mall" },
  ].map((x) => ({ ...x, minRating: 4.2, minReviews: 100 })),
  servicos: [
    { q: "aeroporto Rio de Janeiro", sub: "aeroportos", type: "airport", minReviews: 500 },
    { q: "rodoviária Rio de Janeiro", sub: "rodoviarias", minReviews: 200 },
    { q: "hospital particular pronto socorro Zona Sul Rio", sub: "hospitais", type: "hospital" },
    { q: "hospital pronto socorro Centro Barra Rio", sub: "hospitais", type: "hospital" },
    { q: "casa de câmbio Copacabana Ipanema", sub: "cambio" },
    { q: "casa de câmbio Centro Botafogo Leblon", sub: "cambio" },
    { q: "farmácia 24 horas Copacabana Ipanema", sub: "farmacias", type: "pharmacy" },
    { q: "farmácia 24 horas Botafogo Centro Leblon", sub: "farmacias", type: "pharmacy" },
  ].map((x) => ({ minRating: 3.8, minReviews: 50, ...x })),
};

const FIELD_MASK = [
  "places.id", "places.displayName", "places.location", "places.formattedAddress", "places.addressComponents",
  "places.rating", "places.userRatingCount", "places.priceRange", "places.regularOpeningHours", "places.businessStatus",
].join(",");

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ erro: "Método não permitido." });
  }
  const categoria = typeof req.query?.categoria === "string" ? req.query.categoria : "";
  const plano = Object.hasOwn(PLANOS, categoria) ? PLANOS[categoria] : null;
  if (!plano) return res.status(400).json({ erro: "Categoria inválida." });

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) return res.status(503).json({ erro: "Busca externa indisponível." });

  const resultados = await Promise.allSettled(plano.map((busca) => googleFetch("https://places.googleapis.com/v1/places:searchText", {
    apiKey,
    fieldMask: FIELD_MASK,
    body: {
      textQuery: busca.q,
      languageCode: "pt-BR",
      regionCode: "BR",
      pageSize: 20,
      minRating: Math.floor(busca.minRating * 2) / 2, // o Google só aceita múltiplos de 0,5
      locationRestriction: RIO_BOUNDS,
      ...(busca.type ? { includedType: busca.type } : {}),
    },
  }).then((data) => ({ busca, places: data.places || [] }))));

  const vistos = new Map();
  let falhas = 0;
  for (const r of resultados) {
    if (r.status !== "fulfilled") { falhas++; continue; }
    const { busca, places } = r.value;
    for (const place of places) {
      const lat = place.location?.latitude;
      const lng = place.location?.longitude;
      const rating = Number(place.rating || 0);
      const reviews = Number(place.userRatingCount || 0);
      if (!place.id || !Number.isFinite(lat) || !Number.isFinite(lng) || !insideRio(lat, lng)) continue;
      if (place.businessStatus && place.businessStatus !== "OPERATIONAL") continue;
      if (rating < busca.minRating || reviews < busca.minReviews) continue;
      const anterior = vistos.get(place.id);
      if (anterior) {
        // mesmo lugar achado em duas buscas: junta as refeições
        if (busca.meals) anterior.meals = [...new Set([...(anterior.meals || []), ...busca.meals])];
        continue;
      }
      vistos.set(place.id, {
        id: place.id,
        name: place.displayName?.text || "",
        cat: categoria,
        ...(busca.sub ? { sub: busca.sub } : {}),
        ...(busca.meals ? { meals: busca.meals } : {}),
        bairro: neighborhoodOf(place),
        lat: Math.round(lat * 1e6) / 1e6,
        lng: Math.round(lng * 1e6) / 1e6,
        rating,
        reviews,
        price: priceText(place),
        hours: hoursOf(place),
        origem: "google",
      });
    }
  }

  if (falhas === resultados.length) return res.status(502).json({ erro: "Busca externa indisponível." });

  const lugares = [...vistos.values()].filter((p) => p.name);
  // Guarda na Vercel por 30 dias; depois atualiza em segundo plano
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=2592000, stale-while-revalidate=604800");
  return res.status(200).json({ categoria, atualizadoEm: new Date().toISOString(), lugares });
}
