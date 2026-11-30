// Funções compartilhadas pelas rotas que consultam o Google Places (API nova).
// Arquivos começando com "_" não viram rota na Vercel.

export const RIO_BOUNDS = {
  rectangle: {
    low: { latitude: -23.09, longitude: -43.8 },
    high: { latitude: -22.74, longitude: -43.09 },
  },
};

export function insideRio(lat, lng) {
  return lat >= RIO_BOUNDS.rectangle.low.latitude && lat <= RIO_BOUNDS.rectangle.high.latitude
    && lng >= RIO_BOUNDS.rectangle.low.longitude && lng <= RIO_BOUNDS.rectangle.high.longitude;
}

export async function googleFetch(url, { apiKey, fieldMask, body, method = "POST" }) {
  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": fieldMask,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) throw new Error(`google_${response.status}`);
  return response.json();
}

// Bairro: o Google costuma mandar em "sublocality_level_1"; se não vier, tenta pelo endereço.
export function neighborhoodOf(place) {
  const comps = place.addressComponents || [];
  const pick = (type) => comps.find((c) => (c.types || []).includes(type))?.longText;
  const fromComps = pick("sublocality_level_1") || pick("sublocality") || pick("neighborhood");
  if (fromComps) return fromComps;
  const match = /-\s*([^,-]+),\s*Rio de Janeiro/i.exec(place.formattedAddress || "");
  return match ? match[1].trim() : "Rio de Janeiro";
}

export function priceText(place) {
  const start = Number(place.priceRange?.startPrice?.units);
  const end = Number(place.priceRange?.endPrice?.units);
  if (Number.isFinite(start) && start > 0 && Number.isFinite(end) && end > 0) return `R$ ${start}–${end} / pessoa (Google)`;
  if (Number.isFinite(start) && start > 0) return `A partir de R$ ${start} / pessoa (Google)`;
  return "";
}

// Só guarda o necessário pra calcular "aberto agora" no celular
export function hoursOf(place) {
  const periods = place.regularOpeningHours?.periods;
  if (!Array.isArray(periods) || periods.length === 0) return null;
  return periods.map((p) => ({
    o: p.open ? [p.open.day, p.open.hour ?? 0, p.open.minute ?? 0] : null,
    c: p.close ? [p.close.day, p.close.hour ?? 0, p.close.minute ?? 0] : null,
  }));
}
