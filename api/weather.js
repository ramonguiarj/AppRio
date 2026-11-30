// Previsão do tempo de hoje no Rio, pelo Instituto Meteorológico da Noruega (MET Norway).
// Gratuito, sem chave e liberado para uso comercial (licença CC BY 4.0 — crédito no app).
// A resposta fica guardada na Vercel por 30 minutos.
const URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=-22.95&lon=-43.19";
const USER_AGENT = "RamonGuia/1.0 https://guiario.vercel.app";

const dayInRio = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(iso));
const hourInRio = (iso) => Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", hourCycle: "h23" }).format(new Date(iso)));
const isRain = (code = "") => /rain|sleet|snow|thunder|showers/.test(code);

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ erro: "Método não permitido." });
  }
  try {
    const response = await fetch(URL, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) return res.status(502).json({ erro: "Indisponível." });
    const data = await response.json();
    const series = data?.properties?.timeseries || [];
    if (!series.length) return res.status(502).json({ erro: "Indisponível." });

    const now = series[0];
    const today = dayInRio(now.time);
    const todays = series.filter((s) => dayInRio(s.time) === today);
    const temps = todays.map((s) => s.data?.instant?.details?.air_temperature).filter(Number.isFinite);
    // chuva no resto do dia (entre agora e 22h)
    const rest = todays.filter((s) => hourInRio(s.time) <= 22);
    const rainHours = rest.filter((s) => isRain(s.data?.next_1_hours?.summary?.symbol_code) || (s.data?.next_1_hours?.details?.precipitation_amount ?? 0) >= 0.5);
    const firstRain = rainHours[0];

    res.setHeader("Cache-Control", "public, max-age=900, s-maxage=1800, stale-while-revalidate=3600");
    return res.status(200).json({
      temp: Math.round(now.data?.instant?.details?.air_temperature),
      symbol: now.data?.next_1_hours?.summary?.symbol_code || now.data?.next_6_hours?.summary?.symbol_code || "",
      max: temps.length ? Math.round(Math.max(...temps)) : null,
      min: temps.length ? Math.round(Math.min(...temps)) : null,
      rainToday: rainHours.length >= 2,
      rainFrom: firstRain ? hourInRio(firstRain.time) : null,
      updatedAt: data?.properties?.meta?.updated_at || null,
    });
  } catch {
    return res.status(502).json({ erro: "Indisponível." });
  }
}
