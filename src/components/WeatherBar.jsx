import React, { useEffect, useState } from "react";

// Aviso do tempo de hoje no topo do app (dados: MET Norway, via /api/weather).
const CACHE_KEY = "apprio-weather-v1";
const CACHE_MS = 30 * 60 * 1000;

const TEXT = {
  pt: { today: "Hoje no Rio", max: "máx", min: "mín", rain: "Previsão de chuva hoje", from: "a partir das", rainCta: "Ver roteiro de dia de chuva", credit: "Previsão: MET Norway" },
  en: { today: "Today in Rio", max: "high", min: "low", rain: "Rain expected today", from: "from", rainCta: "See the rainy-day itinerary", credit: "Forecast: MET Norway" },
  es: { today: "Hoy en Río", max: "máx", min: "mín", rain: "Se espera lluvia hoy", from: "desde las", rainCta: "Ver itinerario para día de lluvia", credit: "Pronóstico: MET Norway" },
};

const CONDITIONS = [
  { test: /thunder/, icon: "⛈️", pt: "Chuva com trovoadas", en: "Thunderstorms", es: "Tormentas" },
  { test: /heavyrain/, icon: "🌧️", pt: "Chuva forte", en: "Heavy rain", es: "Lluvia fuerte" },
  { test: /rain|sleet|showers/, icon: "🌦️", pt: "Chuva", en: "Rain", es: "Lluvia" },
  { test: /fog/, icon: "🌫️", pt: "Neblina", en: "Fog", es: "Niebla" },
  { test: /^cloudy/, icon: "☁️", pt: "Nublado", en: "Cloudy", es: "Nublado" },
  { test: /partlycloudy/, icon: "⛅", pt: "Parcialmente nublado", en: "Partly cloudy", es: "Parcialmente nublado" },
  { test: /fair/, icon: "🌤️", pt: "Poucas nuvens", en: "Mostly clear", es: "Poco nublado" },
  { test: /clearsky_night/, icon: "🌙", pt: "Céu limpo", en: "Clear sky", es: "Despejado" },
  { test: /clearsky/, icon: "☀️", pt: "Ensolarado", en: "Sunny", es: "Soleado" },
];

export default function WeatherBar({ language, onRainyDay }) {
  const [weather, setWeather] = useState(() => {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      return c && Date.now() - c.t < CACHE_MS ? c.data : null;
    } catch { return null; }
  });

  useEffect(() => {
    if (weather) return undefined;
    const controller = new AbortController();
    fetch("/api/weather", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !Number.isFinite(data.temp)) return;
        setWeather(data);
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), data })); } catch {}
      })
      .catch(() => {});
    return () => controller.abort();
  }, [weather]);

  if (!weather) return null;
  const T = TEXT[language] || TEXT.pt;
  const cond = CONDITIONS.find((c) => c.test.test(weather.symbol || "")) || null;
  const label = cond ? cond[language] || cond.pt : "";

  return (
    <div role="status" style={{ margin: "14px 20px 0", background: "#0C3A3E", borderRadius: 14, padding: "12px 14px", border: `1px solid ${weather.rainToday ? "rgba(78,165,255,0.45)" : "rgba(225,220,198,0.1)"}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span aria-hidden="true" style={{ fontSize: 24, lineHeight: 1 }}>{cond?.icon || "🌡️"}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>
            {T.today}: {weather.temp}°C{label ? ` · ${label}` : ""}
          </div>
          {weather.max !== null && weather.min !== null && (
            <div style={{ fontSize: 12, color: "rgba(225,220,198,0.65)", marginTop: 2 }}>{T.max} {weather.max}° · {T.min} {weather.min}°</div>
          )}
        </div>
      </div>
      {weather.rainToday && (
        <div style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12.5, color: "#9CC8FF", fontWeight: 600 }}>
            ☔ {T.rain}{Number.isFinite(weather.rainFrom) ? ` (${T.from} ${weather.rainFrom}h)` : ""}
          </span>
          <button type="button" onClick={onRainyDay} style={{ border: 0, borderRadius: 9, padding: "8px 12px", background: "#4EA5FF", color: "#042F35", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{T.rainCta}</button>
        </div>
      )}
      <div style={{ marginTop: 6, fontSize: 10, color: "rgba(225,220,198,0.4)" }}>{T.credit}</div>
    </div>
  );
}
