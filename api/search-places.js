// Busca de lugares que não estão na lista do app.
// Usa o Photon (busca do OpenStreetMap feita pela Komoot): gratuito e sem chave.
// Dados © colaboradores do OpenStreetMap (licença ODbL).
const CATEGORIAS = new Set(["hospedagem", "alimentacao", "diversao", "turismo", "praias", "compras", "transporte", "servicos"]);
const IDIOMAS = new Set(["pt", "en", "es"]);
// oeste, sul, leste, norte (município do Rio)
const BBOX = "-43.8,-23.09,-43.09,-22.74";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ erro: "Método não permitido." });
  }

  const q = typeof req.query?.q === "string" ? req.query.q.trim() : "";
  const categoria = typeof req.query?.categoria === "string" ? req.query.categoria : "";
  const idioma = typeof req.query?.idioma === "string" ? req.query.idioma : "pt";

  if (q.length < 3 || q.length > 120) {
    return res.status(400).json({ erro: "A busca deve ter entre 3 e 120 caracteres." });
  }
  if (!CATEGORIAS.has(categoria) || !IDIOMAS.has(idioma)) {
    return res.status(400).json({ erro: "Categoria ou idioma inválido." });
  }

  try {
    const params = new URLSearchParams({ q, limit: "10", bbox: BBOX, lat: "-22.955", lon: "-43.19" });
    if (idioma === "en") params.set("lang", "en");
    const response = await fetch(`https://photon.komoot.io/api/?${params}`, {
      headers: { "User-Agent": "RamonGuia/1.0 (https://guiario.vercel.app)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return res.status(502).json({ erro: "Busca externa indisponível." });
    const data = await response.json();
    const lugares = (data.features || [])
      .filter((f) => f?.properties?.name && Array.isArray(f.geometry?.coordinates))
      .map((f) => {
        const p = f.properties;
        const [lng, lat] = f.geometry.coordinates;
        return {
          id: `osm-${String(p.osm_type || "N").toLowerCase()[0]}${p.osm_id}`,
          nome: p.name,
          endereco: [p.district || p.locality, p.city].filter(Boolean).join(", ") || "Rio de Janeiro",
          avaliacao: null,
          lat,
          lng,
          origem: "osm",
        };
      });
    // A mesma busca costuma se repetir; guarda por 1 dia
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return res.status(200).json({ lugares });
  } catch {
    return res.status(502).json({ erro: "Busca externa indisponível." });
  }
}
