import React, { useState, useMemo, useEffect } from "react";
import { useSmartSearch } from "./hooks/useSmartSearch.js";
import { useExtraPlaces } from "./hooks/useExtraPlaces.js";
import WeatherBar from "./components/WeatherBar.jsx";
import { openStatus, statusText, weekSchedule, hoursLabels } from "./lib/openingHours.js";
import { MapPin, Navigation, Star, Compass, Loader2, X, Sunrise, Sunset, Info, Map as MapIcon, List, MessageCircle, Share2 } from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { TOPICS, SUBTABS, CAT_ICON } from "./data/topics.js";
// Diversão: os gêneros musicais são subabas marcadas com "genre: true" em topics.js
const isGenre = (id) => Boolean(SUBTABS.diversao.find((s) => s.id === id)?.genre);
import { PLACES } from "./data/places.js";
import { AGENDA_DIVERSAO, ESSENTIALS, TRANSPORT_MODES } from "./data/guide.js";
import { Analytics } from "@vercel/analytics/react";
import { pageview } from "@vercel/analytics";
import { GUIDE_TRANSLATIONS, PLACE_TRANSLATIONS, translate, TOPIC_BLURBS } from "./data/i18n.js";
import { TIP_TRANSLATIONS, translatePrice, AGENDA_TRANSLATIONS } from "./data/tips-i18n.js";
import { READY_ITINERARIES, WHATSAPP_MESSAGES, BOOKING_URL, whatsappLink } from "./data/guide.js";

const LOGO_WORDMARK = "/brand/wordmark.jpg";
const LOGO_STAMP = "/brand/stamp.jpg";
const LOGO_MONOGRAM = "/brand/monogram.png";

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDist(km) {
  if (km < 1) return Math.round(km * 1000) + " m";
  return km.toFixed(1) + " km";
}

function WaveDivider() {
  return (
    <svg viewBox="0 0 240 16" preserveAspectRatio="none" style={{ width: "100%", height: 12, display: "block" }}>
      <path d="M0 8 Q 15 0, 30 8 T 60 8 T 90 8 T 120 8 T 150 8 T 180 8 T 210 8 T 240 8" fill="none" stroke="#76C339" strokeWidth="2.2" opacity="0.6" />
    </svg>
  );
}

// Ícone de pino customizado (emoji da categoria em cima de um pino verde) — evita depender
// dos ícones padrão do Leaflet, que costumam quebrar em builds com Vite.
const pinIconCache = new Map();
function makePinIcon(emoji) {
  if (pinIconCache.has(emoji)) return pinIconCache.get(emoji);
  const icon = L.divIcon({
    className: "",
    html:
      '<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;background:#76C339;' +
      'transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;' +
      'box-shadow:0 2px 6px rgba(0,0,0,0.4);border:2px solid #042F35;">' +
      '<span style="transform:rotate(45deg);font-size:14px;">' + emoji + "</span></div>",
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
  });
  pinIconCache.set(emoji, icon);
  return icon;
}

const userIcon = L.divIcon({
  className: "",
  html: '<div style="width:16px;height:16px;border-radius:50%;background:#4EA5FF;border:3px solid rgba(78,165,255,0.4);"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

// Recentraliza o mapa quando a categoria ou a localização do usuário mudam
function MapAutoFit({ items, coords }) {
  const map = useMap();
  React.useEffect(() => {
    const pts = items.map((p) => [p.lat, p.lng]);
    if (coords) pts.push([coords.lat, coords.lng]);
    if (pts.length === 0) return;
    if (pts.length === 1) {
      map.setView(pts[0], 14);
    } else {
      map.fitBounds(pts, { padding: [30, 30], maxZoom: 15 });
    }
  }, [items, coords, map]);
  return null;
}

function MapView({ items, coords, onSelect }) {
  const center = items.length > 0 ? [items[0].lat, items[0].lng] : [-22.9519, -43.2105];
  return (
    <div style={{ width: "100%", height: 380, borderRadius: 16, overflow: "hidden", border: "1px solid rgba(118,195,57,0.25)" }}>
      <MapContainer center={center} zoom={12} style={{ width: "100%", height: "100%" }} scrollWheelZoom={true}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapAutoFit items={items} coords={coords} />
        {coords && (
          <Marker position={[coords.lat, coords.lng]} icon={userIcon}>
            <Popup>Você está aqui</Popup>
          </Marker>
        )}
        {items.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={makePinIcon(CAT_ICON[p.cat])} eventHandlers={{ click: () => onSelect(p) }}>
            <Popup>
              <strong>{p.name}</strong>
              <br />
              {p.bairro}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

// Ordenação ponderada: combina nota e número de avaliações (média bayesiana),
// pra um lugar com 4,9 e 5 avaliações não passar na frente de um 4,7 com 3.000.
const PRIOR_RATING = 4.3;
const PRIOR_WEIGHT = 200;
const DEFAULT_REVIEWS = 300; // lugares selecionados à mão, sem contagem salva
function rankScore(p) {
  const rating = Number(p.rating || 0);
  // lugares premiados (Michelin, Veja Rio...) sem nota do Google ficam junto dos bem avaliados
  if (!rating) return p.award ? (/estrela|Chave/.test(p.award.pt) ? 4.9 : 4.75) : 0;
  const reviews = Number.isFinite(p.reviews) ? p.reviews : DEFAULT_REVIEWS;
  return (reviews * rating + PRIOR_WEIGHT * PRIOR_RATING) / (reviews + PRIOR_WEIGHT);
}

function mapsLink(p) {
  const query = [p.name, p.address, p.bairro, "Rio de Janeiro"].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

// Lugares extras do OpenStreetMap (id em texto, ex.: "osm-n123") viajam no link do roteiro em "extra"
const isExtraId = (id) => typeof id === "string" && /^osm-[nwr]\d{1,15}$/.test(id);
const isValidId = (id) => Number.isInteger(id) || isExtraId(id);
function snapshot(p) {
  return { id: p.id, name: p.name, cat: p.cat, bairro: p.bairro, lat: p.lat, lng: p.lng, rating: p.rating || 0, ...(Number.isFinite(p.reviews) ? { reviews: p.reviews } : {}), ...(p.price ? { price: p.price } : {}), ...(p.hours ? { hours: p.hours } : {}), origem: "osm" };
}
function encodeExtra(places) {
  const data = JSON.stringify(places.map((p) => [p.id, p.name, p.bairro, p.lat, p.lng, p.cat, p.rating || 0]));
  const bytes = new TextEncoder().encode(data);
  let bin = ""; bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeExtra(raw) {
  try {
    const bin = atob(raw.replace(/-/g, "+").replace(/_/g, "/"));
    const json = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    return JSON.parse(json)
      .filter((x) => Array.isArray(x) && isExtraId(x[0]) && typeof x[1] === "string" && Number.isFinite(x[3]) && Number.isFinite(x[4]))
      .slice(0, 20)
      .map(([id, name, bairro, lat, lng, cat, rating]) => ({ id, name: name.slice(0, 120), bairro: String(bairro || "").slice(0, 120), lat, lng, cat: String(cat || ""), rating: Number(rating) || 0, origem: "osm" }));
  } catch { return []; }
}
function readSharedItinerary() {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("roteiro") || "";
    const extras = decodeExtra(params.get("extra") || "");
    // ids separados por "-" (os do OSM também têm "-", ex.: "osm-n123")
    const ids = (raw.match(/osm-[nwr]\d{1,15}|\d+/g) || []).map((x) => (/^\d+$/.test(x) ? Number(x) : x)).filter(isValidId);
    const places = [...new Set(ids)].map((id) => (Number.isInteger(id) ? PLACES.find((p) => p.id === id) : extras.find((e) => e.id === id))).filter(Boolean);
    return places.slice(0, 20);
  } catch { return []; }
}

// Horários buscados em /api/place-details ficam guardados no celular por 7 dias
const HOURS_CACHE_KEY = "apprio-hours-v1";
const HOURS_TTL = 7 * 24 * 60 * 60 * 1000;
function readHoursCache() {
  try {
    const all = JSON.parse(localStorage.getItem(HOURS_CACHE_KEY) || "{}");
    const now = Date.now();
    return Object.fromEntries(Object.entries(all).filter(([, v]) => v && now - v.t < HOURS_TTL));
  } catch { return {}; }
}

const formatCount = (n, lang) => Number(n).toLocaleString(lang === "pt" ? "pt-BR" : lang);

export default function RioGuideApp() {
  const [language, setLanguage] = useState(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("lang");
      if (["pt", "en", "es"].includes(fromUrl)) return fromUrl;
      return ["pt", "en", "es"].includes(localStorage.getItem("apprio-language")) ? localStorage.getItem("apprio-language") : "pt";
    }
    catch { return "pt"; }
  });
  const tx = (text) => translate(language, text);
  // Conta cada toque no WhatsApp como uma visita à página "/whatsapp/<origem>" no Vercel Analytics (grátis).
  const countWhatsapp = (origem) => { try { pageview({ route: "/whatsapp/[origem]", path: `/whatsapp/${origem}` }); } catch {} };
  const [activeTopic, setActiveTopic] = useState("turismo");
  const [activeTab, setActiveTab] = useState("explorar");
  const [savedIds, setSavedIds] = useState(() => { try { return JSON.parse(localStorage.getItem("apprio-saved-places") || "[]").filter(isValidId); } catch { return []; } });
  const [savedExtra, setSavedExtra] = useState(() => { try { const v = JSON.parse(localStorage.getItem("apprio-saved-extra") || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; } });
  const [activeSub, setActiveSub] = useState("todos");
  const [coords, setCoords] = useState(null);
  const [locStatus, setLocStatus] = useState("idle");
  // Link direto pra um lugar (vindo das páginas de cada lugar): /?lugar=60
  const [selected, setSelected] = useState(() => {
    try {
      const id = Number(new URLSearchParams(window.location.search).get("lugar"));
      return Number.isInteger(id) ? PLACES.find((p) => p.id === id) || null : null;
    } catch { return null; }
  });
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.has("lugar") && !url.searchParams.has("lang")) return;
      if (selected) { setActiveTopic(selected.cat); }
      url.searchParams.delete("lugar"); url.searchParams.delete("lang");
      window.history.replaceState(null, "", url);
    } catch {}
  }, []);
  const [showIntro, setShowIntro] = useState(true);
  const [view, setView] = useState("lista");
  const [searchText, setSearchText] = useState("");
  const [filterNeighborhood, setFilterNeighborhood] = useState("");
  const [highRatingOnly, setHighRatingOnly] = useState(false);
  const [onlyWithPrice, setOnlyWithPrice] = useState(false);
  const [priceBand, setPriceBand] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const extraPlaces = useExtraPlaces(activeTopic, PLACES);
  const placeById = (id) => (Number.isInteger(id) ? PLACES.find((p) => p.id === id) : savedExtra[id] || extraPlaces.all.find((p) => p.id === id));
  const savedPlaces = useMemo(() => savedIds.map(placeById).filter(Boolean), [savedIds, savedExtra, extraPlaces.all]);
  const toggleSaved = (place) => {
    const id = place.id;
    if (!isValidId(id)) return;
    if (!savedIds.includes(id) && isExtraId(id)) setSavedExtra((prev) => ({ ...prev, [id]: snapshot(place) }));
    setSavedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };
  const moveSaved = (id, offset) => setSavedIds((prev) => { const from = prev.indexOf(id); const to = from + offset; if (from < 0 || to < 0 || to >= prev.length) return prev; const next = [...prev]; [next[from], next[to]] = [next[to], next[from]]; return next; });
  const itineraryRoute = savedPlaces.length === 1 ? `https://www.google.com/maps/search/?api=1&query=${savedPlaces[0].lat},${savedPlaces[0].lng}` : savedPlaces.length > 1 ? `https://www.google.com/maps/dir/?api=1&origin=${savedPlaces[0].lat},${savedPlaces[0].lng}&destination=${savedPlaces[savedPlaces.length - 1].lat},${savedPlaces[savedPlaces.length - 1].lng}${savedPlaces.length > 2 ? `&waypoints=${savedPlaces.slice(1, -1).map((p) => `${p.lat},${p.lng}`).join("%7C")}` : ""}` : "";
  const guideCopy = (kind, index, field, fallback) => GUIDE_TRANSLATIONS[language]?.[kind]?.[index]?.[field] || fallback;
  const placeText = (place, field) => {
    const custom = PLACE_TRANSLATIONS[language]?.[place.id]?.[field];
    if (custom) return custom;
    if (field === "tip") return (language !== "pt" && place[`tip_${language}`]) || TIP_TRANSLATIONS[language]?.[place.id] || place.tip;
    if (field === "price") return translatePrice(language, place.price);
    return place[field];
  };
  const agendaDay = (d) => AGENDA_TRANSLATIONS.days[language]?.[d] || d;
  const agendaDesc = (d) => AGENDA_TRANSLATIONS.desc[language]?.[d] || d;
  const [sharedPlaces, setSharedPlaces] = useState(readSharedItinerary);
  const [shareStatus, setShareStatus] = useState("");
  const clearSharedParam = () => { try { const url = new URL(window.location.href); url.searchParams.delete("roteiro"); url.searchParams.delete("extra"); window.history.replaceState(null, "", url); } catch {} };
  const acceptShared = () => {
    const extras = sharedPlaces.filter((p) => isExtraId(p.id));
    if (extras.length) setSavedExtra((prev) => ({ ...prev, ...Object.fromEntries(extras.map((p) => [p.id, snapshot(p)])) }));
    setSavedIds((prev) => [...prev, ...sharedPlaces.map((p) => p.id).filter((id) => !prev.includes(id))]);
    setSharedPlaces([]); clearSharedParam(); setActiveTab("roteiro");
  };
  const dismissShared = () => { setSharedPlaces([]); clearSharedParam(); };
  const applyReadyItinerary = (it) => { setSavedIds((prev) => [...prev, ...it.places.filter((id) => !prev.includes(id))]); };
  const itineraryWhatsapp = whatsappLink(WHATSAPP_MESSAGES.roteiro[language](savedPlaces.map((p, i) => `${i + 1}. ${p.name} (${p.bairro})`).join("\n")));
  const shareItinerary = async () => {
    const extras = savedPlaces.filter((p) => isExtraId(p.id));
    const url = `${window.location.origin}/?roteiro=${savedPlaces.map((p) => p.id).join("-")}${extras.length ? `&extra=${encodeExtra(extras)}` : ""}`;
    const title = language === "en" ? "My Rio itinerary" : language === "es" ? "Mi itinerario en Río" : "Meu roteiro no Rio";
    try {
      if (navigator.share) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url);
      setShareStatus(tx("Link copiado!"));
      setTimeout(() => setShareStatus(""), 2500);
    } catch (err) {
      if (err?.name !== "AbortError") { window.prompt(tx("Compartilhar roteiro"), url); }
    }
  };
  const [installPrompt, setInstallPrompt] = useState(null);
  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);
  const installApp = async () => { if (!installPrompt) return; installPrompt.prompt(); try { await installPrompt.userChoice; } catch {} setInstallPrompt(null); };
  useEffect(() => {
    if (!selected) return;
    const onKey = (e) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);
  useEffect(() => { try { localStorage.setItem("apprio-saved-places", JSON.stringify(savedIds)); } catch {} }, [savedIds]);
  useEffect(() => {
    // guarda só os lugares extras que ainda estão no roteiro
    const keep = Object.fromEntries(Object.entries(savedExtra).filter(([id]) => savedIds.includes(id)));
    try { localStorage.setItem("apprio-saved-extra", JSON.stringify(keep)); } catch {}
  }, [savedExtra, savedIds]);

  // ----- Aberto agora -----
  const [hoursCache, setHoursCache] = useState(readHoursCache);
  const [onlyOpenNow, setOnlyOpenNow] = useState(false);
  const [showWeek, setShowWeek] = useState(false);
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setClock(Date.now()), 60000); return () => clearInterval(t); }, []);
  const hoursKey = (p) => String(p.id);
  const hoursOfPlace = (p) => p.hours || hoursCache[hoursKey(p)]?.hours || null;
  const placeOpenStatus = (p) => { const h = hoursOfPlace(p); return h ? openStatus(h, new Date(clock)) : null; };
  useEffect(() => {
    setShowWeek(false);
    if (!selected || selected.hours || hoursCache[hoursKey(selected)]) return undefined;
    const controller = new AbortController();
    const params = isExtraId(selected.id)
      ? new URLSearchParams({ id: selected.id })
      : new URLSearchParams({ q: `${selected.name} ${selected.bairro || ""}`.trim(), lat: String(selected.lat), lng: String(selected.lng) });
    fetch(`/api/place-details?${params}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setHoursCache((prev) => {
          const next = { ...prev, [hoursKey(selected)]: { t: Date.now(), hours: data.hours || null, reviews: data.reviews ?? null } };
          try { localStorage.setItem(HOURS_CACHE_KEY, JSON.stringify(next)); } catch {}
          return next;
        });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [selected]);
  const searchBase = useMemo(() => [...PLACES, ...extraPlaces.extra].filter((p) => p.cat === activeTopic && (activeTopic !== "alimentacao" || activeSub === "todos" || (p.meals || []).includes(activeSub)) && (!["turismo", "servicos", "compras"].includes(activeTopic) || activeSub === "todos" || p.sub === activeSub) && (activeTopic !== "diversao" || !isGenre(activeSub) || (p.genres || []).includes(activeSub))), [activeTopic, activeSub, extraPlaces.extra]);
  const search = useSmartSearch(searchBase, activeTopic, language);
  const neighborhoods = useMemo(() => [...new Set([...searchBase, ...search.results].map((p) => p.bairro).filter(Boolean))].sort((a, b) => a.localeCompare(b, language)), [searchBase, search.results, language]);
  const setAppLanguage = (value) => { setLanguage(value); try { localStorage.setItem("apprio-language", value); } catch {} };
  useEffect(() => { setSearchText(""); setFilterNeighborhood(""); search.buscar(""); }, [activeTopic, activeSub]);
  useEffect(() => { if (searchText.trim()) search.buscar(searchText); }, [language]);

  const requestLocation = () => {
    if (!navigator.geolocation) { setLocStatus("error"); return; }
    setLocStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocStatus("ok"); },
      () => setLocStatus("error"),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const changeTopic = (id) => { setActiveTopic(id); setActiveSub("todos"); };

  const list = useMemo(() => {
    let items = search.results.filter((p) => p.cat === activeTopic);
    if (filterNeighborhood) items = items.filter((p) => p.bairro === filterNeighborhood);
    if (highRatingOnly) items = items.filter((p) => Number(p.rating || 0) >= 4.5);
    if (onlyWithPrice) items = items.filter((p) => Boolean(p.price));
    if (onlyOpenNow) items = items.filter((p) => placeOpenStatus(p)?.open);
    if (priceBand) items = items.filter((p) => { const text = String(p.price || ""); if (/gr[aá]tuit[oa]|gr[aá]tis/i.test(text)) return priceBand === "under100"; const matches = [...text.matchAll(/R\$\s*([\d.]+(?:,\d{1,2})?)/gi)]; if (!matches.length) return false; const minimum = Math.min(...matches.map((m) => Number(m[1].replace(/\./g, "").replace(",", ".")))); return priceBand === "under100" ? minimum < 100 : priceBand === "100to500" ? minimum >= 100 && minimum <= 500 : minimum > 500; });
    if (activeTopic === "alimentacao" && activeSub !== "todos") {
      items = items.filter((p) => p.meals && p.meals.includes(activeSub));
    }
    if ((activeTopic === "turismo" || activeTopic === "servicos" || activeTopic === "compras") && activeSub !== "todos") {
      items = items.filter((p) => p.sub === activeSub);
    }
    // Diversão: filtro por gênero musical
    if (activeTopic === "diversao" && isGenre(activeSub)) {
      items = items.filter((p) => (p.genres || []).includes(activeSub));
    }
    if (coords) {
      return items.map((p) => ({ ...p, dist: haversine(coords.lat, coords.lng, p.lat, p.lng) })).sort((a, b) => a.dist - b.dist);
    }
    // Em Alimentação > Todos, os cafés vêm depois dos restaurantes de almoço e jantar.
    const onlyCafe = (p) => activeTopic === "alimentacao" && activeSub === "todos" && Array.isArray(p.meals) && p.meals.length > 0 && p.meals.every((m) => m === "cafe");
    return [...items].sort((a, b) => (onlyCafe(a) - onlyCafe(b)) || (rankScore(b) - rankScore(a)));
  }, [activeTopic, activeSub, coords, search.results, filterNeighborhood, highRatingOnly, onlyWithPrice, priceBand, onlyOpenNow, hoursCache, clock]);

  const currentTopic = TOPICS.find((t) => t.id === activeTopic);
  const subtabs = SUBTABS[activeTopic];

  const openFromMap = (p) => {
    if (coords) {
      setSelected({ ...p, dist: haversine(coords.lat, coords.lng, p.lat, p.lng) });
    } else {
      setSelected(p);
    }
  };

  return (
    <div lang={language === "pt" ? "pt-BR" : language} style={{ minHeight: "100vh", maxWidth: 760, margin: "0 auto", background: "#042F35", fontFamily: "'Work Sans', sans-serif", color: "#E1DCC6", paddingBottom: 96 }}>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: #042F35; }
        @keyframes spin { from { transform: rotate(0deg);} to { transform: rotate(360deg);} }
        .chip { border: 1px solid rgba(225,220,198,0.25); background: transparent; color: #E1DCC6; padding: 8px 14px; border-radius: 999px; font-family: 'Work Sans', sans-serif; font-size: 13px; font-weight: 500; white-space: nowrap; cursor: pointer; transition: all 0.15s ease; flex-shrink: 0; }
        .chip.active { background: #76C339; border-color: #76C339; color: #042F35; font-weight: 700; }
        .subchip { border: 1px solid rgba(225,220,198,0.18); background: rgba(225,220,198,0.05); color: #E1DCC6; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 500; white-space: nowrap; cursor: pointer; flex-shrink: 0; }
        .subchip.active { background: #E1DCC6; color: #042F35; font-weight: 700; border-color: #E1DCC6; }
        .card { background: #0C3A3E; border-radius: 14px; padding: 16px; margin-bottom: 12px; border: 1px solid rgba(225,220,198,0.08); cursor: pointer; }
        .card:active { transform: scale(0.99); }
        .locBtn { background: #76C339; color: #042F35; border: none; border-radius: 12px; padding: 12px 16px; font-weight: 700; font-size: 14px; display: flex; align-items: center; gap: 8px; cursor: pointer; width: 100%; justify-content: center; font-family: 'Work Sans', sans-serif; }
        .viewToggle { display: flex; background: rgba(225,220,198,0.06); border-radius: 10px; padding: 3px; gap: 3px; }
        .viewBtn { border: none; background: transparent; color: rgba(225,220,198,0.6); padding: 7px 12px; border-radius: 8px; font-size: 12px; font-weight: 700; display: flex; align-items: center; gap: 5px; cursor: pointer; }
        .viewBtn.active { background: #76C339; color: #042F35; }
        .scrollRow::-webkit-scrollbar { display: none; }
        .bottomNav { position: fixed; z-index: 40; left: 0; right: 0; bottom: 0; max-width: 760px; margin: 0 auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 9px 10px calc(9px + env(safe-area-inset-bottom)); background: rgba(4,47,53,0.97); border-top: 1px solid rgba(225,220,198,0.14); backdrop-filter: blur(12px); }
        .bottomNav button { position: relative; border: 0; background: transparent; color: rgba(225,220,198,0.62); display: flex; flex-direction: column; align-items: center; gap: 4px; font: 600 10px "Work Sans", sans-serif; padding: 3px 2px; cursor: pointer; }
        .bottomNav button.active { color: #76C339; }
        :focus-visible { outline: 3px solid #E8B86D !important; outline-offset: 2px; }
         .card[role="button"]:focus-visible { outline: 3px solid #E8B86D; outline-offset: 2px; }
      `}</style>

      {/* Top bar with brand */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "20px 20px 0" }}>
        <img src={LOGO_MONOGRAM} alt="RV" style={{ width: 52, height: 52, borderRadius: "50%", objectFit: "cover" }} />
        <img src={LOGO_WORDMARK} alt="RamonGuia" style={{ height: 48, objectFit: "contain", flex: 1, minWidth: 0 }} />
        <div role="group" aria-label={language === "en" ? "Choose language" : language === "es" ? "Elegir idioma" : "Escolher idioma"} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {[{ code: "pt", flag: "🇧🇷", label: "Português" }, { code: "en", flag: "🇺🇸", label: "English" }, { code: "es", flag: "🇪🇸", label: "Español" }].map((item) => (
            <button key={item.code} type="button" onClick={() => setAppLanguage(item.code)} aria-label={item.label} aria-pressed={language === item.code} title={item.label} style={{ width: 38, height: 38, padding: 0, borderRadius: 10, border: language === item.code ? "2px solid #76C339" : "1px solid rgba(225,220,198,0.25)", background: language === item.code ? "rgba(118,195,57,0.14)" : "#0C3A3E", fontSize: 21, lineHeight: 1, cursor: "pointer" }}>
              {item.flag}
            </button>
          ))}
        </div>
      </div>

      {sharedPlaces.length > 0 && (
        <div role="region" aria-label={tx("Roteiro compartilhado com você")} style={{ margin: "18px 20px 0", background: "#0C3A3E", borderRadius: 16, padding: 16, border: "1px solid #E8B86D" }}>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{tx("Roteiro compartilhado com você")}</div>
          <p style={{ margin: "0 0 12px", fontSize: 13, lineHeight: 1.5, color: "rgba(225,220,198,0.8)" }}>{sharedPlaces.map((p) => p.name).join(" → ")}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={acceptShared} style={{ flex: 1, border: 0, borderRadius: 10, padding: "10px 12px", background: "#76C339", color: "#042F35", fontWeight: 700, cursor: "pointer" }}>{tx("Adicionar ao meu roteiro")}</button>
            <button type="button" onClick={dismissShared} style={{ border: "1px solid rgba(225,220,198,0.25)", borderRadius: 10, padding: "10px 12px", background: "transparent", color: "#E1DCC6", fontWeight: 600, cursor: "pointer" }}>{tx("Agora não")}</button>
          </div>
        </div>
      )}

      {activeTab === "explorar" && <WeatherBar language={language} onRainyDay={() => { setActiveTab("roteiro"); setTimeout(() => document.getElementById("roteiro-dia-de-chuva")?.scrollIntoView({ behavior: "smooth", block: "center" }), 80); }} />}

      {showIntro && activeTab === "explorar" && (
        <div style={{ margin: "18px 20px 0", background: "#0C3A3E", borderRadius: 16, padding: 20, position: "relative", border: "1px solid rgba(118,195,57,0.25)" }}>
          <button onClick={() => setShowIntro(false)} aria-label={language === "en" ? "Close welcome message" : language === "es" ? "Cerrar bienvenida" : "Fechar mensagem de boas-vindas"} style={{ position: "absolute", top: 12, right: 12, background: "rgba(225,220,198,0.1)", border: "none", borderRadius: "50%", width: 26, height: 26, color: "#E1DCC6", cursor: "pointer" }}>
            <X size={14} />
          </button>
          <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
            <img src={LOGO_STAMP} alt={language === "en" ? "Welcome to Rio" : language === "es" ? "Bienvenido a Río" : "Bem-vindo ao Rio"} style={{ width: 52, borderRadius: 8, flexShrink: 0 }} />
            <div>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600, marginBottom: 4 }}>{tx("Primeira vez no Rio?")}</div>
              <p style={{ fontSize: 13, lineHeight: 1.5, color: "rgba(225,220,198,0.75)", margin: 0 }}>
                {tx("Esse é o seu roteiro com o que há de melhor e mais seguro pra descobrir a cidade como um carioca. Escolha um tópico abaixo pra começar.")}
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === "explorar" && activeTopic !== "sobre" && (
        <div style={{ margin: "12px 20px 0", background: "#0C3A3E", borderRadius: 16, padding: 16, border: "1px solid rgba(37,211,102,0.4)" }}>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 600, marginBottom: 4 }}>📸 {tx("Passeio guiado com fotos")}</div>
          <p style={{ margin: "0 0 12px", fontSize: 13, lineHeight: 1.5, color: "rgba(225,220,198,0.78)" }}>{tx("O Ramon é guia e fotógrafo no Rio. Ele monta o passeio com você e te busca no hotel.")}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <a href={whatsappLink(WHATSAPP_MESSAGES.geral[language])} onClick={() => countWhatsapp("inicio")} target="_blank" rel="noreferrer" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 11, padding: "10px 12px", background: "#25D366", color: "#042F35", textDecoration: "none", fontWeight: 700, fontSize: 13.5 }}><MessageCircle size={15} /> WhatsApp</a>
            <button type="button" onClick={() => changeTopic("sobre")} style={{ flex: 1, borderRadius: 11, padding: "10px 12px", border: "1px solid rgba(225,220,198,0.25)", background: "transparent", color: "#E1DCC6", fontWeight: 700, fontSize: 13.5, cursor: "pointer" }}>{tx("Ver passeios")}</button>
          </div>
        </div>
      )}

      {(activeTab === "explorar" || activeTab === "mapa") && <div style={{ marginTop: 22 }}><WaveDivider /></div>}

      {(activeTab === "explorar" || activeTab === "mapa") && <div style={{ padding: "16px 20px 4px" }}>
        {locStatus !== "ok" ? (
          <button className="locBtn" onClick={requestLocation}>
            {locStatus === "loading" ? (<><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> {tx("Localizando...")}</>) : (<><Navigation size={16} /> {tx("Usar minha localização para ver distâncias")}</>)}
          </button>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#76C339", fontSize: 13, fontWeight: 600, padding: "8px 4px" }}>
            <MapPin size={15} /> {tx("Mostrando distâncias a partir da sua localização")}
          </div>
        )}
        {locStatus === "error" && <p style={{ color: "#E27D60", fontSize: 12, marginTop: 8 }}>{tx("Não consegui acessar sua localização. Ative a permissão de GPS e tente de novo.")}</p>}
      </div>}

      {(activeTab === "explorar" || activeTab === "mapa") && <><div className="scrollRow" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "12px 20px" }}>
        {TOPICS.filter((t) => activeTab !== "mapa" || (t.id !== "sobre" && t.id !== "transporte")).map((t) => (
          <button key={t.id} className={"chip " + (activeTopic === t.id ? "active" : "")} onClick={() => changeTopic(t.id)}>{t.icon} {tx(t.label)}</button>
        ))}
      </div>

      {activeTab === "explorar" && currentTopic && (
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, padding: "0 20px", margin: "4px 0 4px" }}>
          <p style={{ margin: 0, fontSize: 13, color: "rgba(225,220,198,0.6)", flex: 1 }}>{language === "pt" ? currentTopic.blurb : TOPIC_BLURBS[language]?.[activeTopic] || translate(language, currentTopic.label)}</p>
          {activeTopic !== "sobre" && activeTopic !== "transporte" && !(activeTopic === "diversao" && activeSub === "agenda") && (
            <div className="viewToggle">
              <button className={"viewBtn " + (view === "lista" ? "active" : "")} onClick={() => setView("lista")}><List size={13} /> {tx("Lista")}</button>
              <button className={"viewBtn " + (view === "mapa" ? "active" : "")} onClick={() => setView("mapa")}><MapIcon size={13} /> {tx("Mapa")}</button>
            </div>
          )}
        </div>
      )}

      {activeTab === "explorar" && activeTopic === "sobre" && (
        <div style={{ padding: "10px 20px" }}>
          <div style={{ background: "#0C3A3E", borderRadius: 16, padding: 20, border: "1px solid rgba(118,195,57,0.25)", marginBottom: 16 }}>
            <img src={LOGO_MONOGRAM} alt="Ramon Viana" style={{ width: 56, height: 56, borderRadius: "50%", objectFit: "cover", marginBottom: 12 }} />
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 19, fontWeight: 600, marginBottom: 6 }}>{tx("Ramon Viana — Guia e Fotógrafo")}</div>
            <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "rgba(225,220,198,0.75)", margin: "0 0 16px" }}>
              {tx("Passeios guiados e ensaios fotográficos pelos pontos mais bonitos do Rio. Veja pacotes, fotos e feche seu passeio direto no site.")}
            </p>
            <a
              href="https://ramonguiarj.com"
              target="_blank" rel="noreferrer"
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "#76C339", color: "#042F35", padding: "13px 16px", borderRadius: 12, fontWeight: 700, fontSize: 14, textDecoration: "none" }}
            >
              <Navigation size={15} /> {tx("Abrir ramonguiarj.com")}
            </a>
            <a
              href={whatsappLink(WHATSAPP_MESSAGES.geral[language])}
              onClick={() => countWhatsapp("passeios")}
              target="_blank" rel="noreferrer"
              style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "#25D366", color: "#042F35", padding: "13px 16px", borderRadius: 12, fontWeight: 700, fontSize: 14, textDecoration: "none" }}
            >
              <MessageCircle size={16} /> {tx("Falar com o Ramon no WhatsApp")}
            </a>
          </div>

          <div style={{ borderRadius: 16, overflow: "hidden", border: "1px solid rgba(225,220,198,0.12)", height: 480, background: "#0C3A3E" }}>
            <iframe
              src="https://ramonguiarj.com"
              title="RamonGuia"
              loading="lazy"
              style={{ width: "100%", height: "100%", border: "none" }}
            />
          </div>
          <p style={{ fontSize: 11, color: "rgba(225,220,198,0.4)", marginTop: 8 }}>
            {tx('Se a prévia acima não carregar, use o botão "Abrir ramonguiarj.com" para ver o site completo.')}
          </p>
        </div>
      )}

      {activeTab === "explorar" && activeTopic === "transporte" && (
        <div style={{ padding: "10px 20px" }}>
          {TRANSPORT_MODES.map((m, i) => (
            <div key={i} style={{ background: "#0C3A3E", borderRadius: 14, padding: 16, marginBottom: 12, border: "1px solid rgba(225,220,198,0.08)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <span style={{ fontSize: 20 }}>{m.icon}</span>
                <span style={{ fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 600 }}>{guideCopy("transport", i, "title", m.title)}</span>
              </div>
              <p style={{ fontSize: 13, lineHeight: 1.5, color: "rgba(225,220,198,0.78)", margin: 0 }}>{guideCopy("transport", i, "text", m.text)}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === "explorar" && activeTopic === "diversao" && activeSub === "agenda" && (
        <div style={{ padding: "10px 20px" }}>
          {AGENDA_DIVERSAO.map((d, i) => (
            <div key={i} style={{ marginBottom: 16 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, fontWeight: 600, color: "#76C339", marginBottom: 8 }}>{agendaDay(d.dia)}</div>
              {d.eventos.map((e, j) => (
                <div key={j} style={{ background: "#0C3A3E", borderRadius: 14, padding: 14, marginBottom: 8, border: "1px solid rgba(225,220,198,0.08)" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{e.local}</span>
                    <span style={{ fontSize: 12.5, color: "#E8B86D", fontWeight: 600 }}>{e.hora}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "rgba(225,220,198,0.55)", marginBottom: 4 }}>{e.bairro}</div>
                  <p style={{ fontSize: 13, lineHeight: 1.4, color: "rgba(225,220,198,0.75)", margin: 0 }}>{agendaDesc(e.desc)}</p>
                </div>
              ))}
            </div>
          ))}
          <p style={{ fontSize: 11, color: "rgba(225,220,198,0.4)", marginTop: 4 }}>
            {tx("Programação sujeita a mudanças — confira sempre nas redes da casa antes de sair.")}
          </p>
        </div>
      )}

      {activeTab !== "roteiro" && activeTab !== "dicas" && activeTopic !== "sobre" && activeTopic !== "transporte" && subtabs && (
        <div className="scrollRow" style={{ display: "flex", gap: 6, overflowX: "auto", padding: "6px 20px 4px" }}>
          {subtabs.filter((s) => (activeTab !== "mapa" || s.id !== "agenda") && !s.genre).map((s) => (
            <button key={s.id} className={"subchip " + (activeSub === s.id ? "active" : "")} onClick={() => setActiveSub(s.id)}>
              {s.id === "nascer" && <Sunrise size={11} style={{ marginRight: 4, verticalAlign: -1 }} />}
              {s.id === "por-do-sol" && <Sunset size={11} style={{ marginRight: 4, verticalAlign: -1 }} />}
              {tx(s.label)}
            </button>
          ))}
        </div>
      )}
      {activeTab !== "roteiro" && activeTab !== "dicas" && activeTopic === "diversao" && (
        <div className="scrollRow" role="group" aria-label={tx("Gênero")} style={{ display: "flex", gap: 6, overflowX: "auto", padding: "4px 20px 4px", alignItems: "center" }}>
          <span style={{ fontSize: 11, color: "rgba(225,220,198,0.6)", whiteSpace: "nowrap", flexShrink: 0 }}>🎵 {tx("Gênero")}</span>
          {SUBTABS.diversao.filter((s) => s.genre).map((s) => (
            <button key={s.id} type="button" aria-pressed={activeSub === s.id} className={"subchip " + (activeSub === s.id ? "active" : "")} onClick={() => setActiveSub(activeSub === s.id ? "todos" : s.id)}>
              {tx(s.label)}
            </button>
          ))}
        </div>
      )}

      </>}
      {activeTab === "roteiro" ? (<div style={{ padding: "18px 20px" }}>
        <h2 style={{ margin: "0 0 6px", fontFamily: "'Fraunces', serif" }}>{language === "en" ? "My itinerary" : language === "es" ? "Mi itinerario" : "Meu roteiro"}</h2>
        <p style={{ color: "rgba(225,220,198,0.75)", fontSize: 13, lineHeight: 1.5, margin: "0 0 14px" }}>{savedPlaces.length ? tx("Reordene os lugares com as setas. A rota abre no Google Maps.") : language === "en" ? "Save a few places while exploring to build your route." : language === "es" ? "Guarda algunos lugares mientras exploras para crear tu ruta." : "Salve alguns lugares durante a exploração para montar sua rota."}</p>
        {savedPlaces.length === 0 ? <div className="card">{language === "en" ? "Your itinerary is empty. Explore places and save some." : language === "es" ? "Tu itinerario está vacío. Explora lugares y guarda algunos." : "Seu roteiro está vazio. Explore lugares e salve alguns."}<button onClick={() => setActiveTab("explorar")} style={{ display: "block", marginTop: 12, border: 0, borderRadius: 9, padding: "10px 12px", background: "#76C339", color: "#042F35", fontWeight: 700 }}>{language === "en" ? "Explore places" : language === "es" ? "Explorar lugares" : "Explorar lugares"}</button></div> : <>
          {savedPlaces.map((p, i) => <div key={p.id} className="card" style={{ display: "flex", alignItems: "center", gap: 10, cursor: "default" }}>
            <div style={{ width: 28, height: 28, flexShrink: 0, borderRadius: 99, display: "grid", placeItems: "center", background: "#76C339", color: "#042F35", fontSize: 12, fontWeight: 700 }}>{i + 1}</div>
            <button onClick={() => setSelected(p)} style={{ flex: 1, minWidth: 0, textAlign: "left", border: 0, padding: 0, background: "transparent", color: "#E1DCC6", cursor: "pointer" }}><strong>{p.name}</strong><div style={{ color: "rgba(225,220,198,0.72)", marginTop: 4, fontSize: 12 }}>{p.bairro}{p.price ? " · " + placeText(p, "price") : ""}</div></button>
            <div style={{ display: "grid", gap: 3 }}>
              <button type="button" aria-label={language === "en" ? "Move up" : language === "es" ? "Subir" : "Mover para cima"} disabled={i === 0} onClick={() => moveSaved(p.id, -1)} style={{ minWidth: 34, minHeight: 30, borderRadius: 7, border: "1px solid rgba(225,220,198,0.25)", background: "#042F35", color: i === 0 ? "rgba(225,220,198,0.4)" : "#E1DCC6", cursor: i === 0 ? "default" : "pointer" }}>↑</button>
              <button type="button" aria-label={language === "en" ? "Move down" : language === "es" ? "Bajar" : "Mover para baixo"} disabled={i === savedPlaces.length - 1} onClick={() => moveSaved(p.id, 1)} style={{ minWidth: 34, minHeight: 30, borderRadius: 7, border: "1px solid rgba(225,220,198,0.25)", background: "#042F35", color: i === savedPlaces.length - 1 ? "rgba(225,220,198,0.4)" : "#E1DCC6", cursor: i === savedPlaces.length - 1 ? "default" : "pointer" }}>↓</button>
              <button type="button" aria-label={language === "en" ? "Remove place" : language === "es" ? "Quitar lugar" : "Remover lugar"} onClick={() => toggleSaved(p)} style={{ minWidth: 34, minHeight: 30, borderRadius: 7, border: "1px solid rgba(225,220,198,0.25)", background: "#042F35", color: "#E1DCC6", cursor: "pointer" }}>×</button>
            </div>
          </div>)}
          {itineraryRoute && <a href={itineraryRoute} target="_blank" rel="noreferrer" style={{ display: "flex", justifyContent: "center", marginTop: 8, borderRadius: 12, padding: 13, background: "#76C339", color: "#042F35", textDecoration: "none", fontWeight: 700 }}>{tx("Abrir rota do roteiro")} ↗</a>}
          <button type="button" onClick={shareItinerary} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8, borderRadius: 12, padding: 12, border: "1px solid rgba(225,220,198,0.25)", background: "transparent", color: "#E1DCC6", fontWeight: 700, fontSize: 14, cursor: "pointer" }}><Share2 size={15} /> {tx("Compartilhar roteiro")}</button>
          {shareStatus && <p role="status" style={{ margin: "6px 0 0", fontSize: 12, color: "#76C339", textAlign: "center" }}>{shareStatus}</p>}
          <div style={{ marginTop: 16, background: "#0C3A3E", borderRadius: 14, padding: 16, border: "1px solid rgba(37,211,102,0.4)" }}>
            <p style={{ margin: "0 0 12px", fontSize: 13, lineHeight: 1.5 }}>{tx("Quer um passeio guiado por esses lugares? Mande o roteiro pro Ramon e ele monta tudo com você.")}</p>
            <a href={itineraryWhatsapp} onClick={() => countWhatsapp("meu-roteiro")} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 12, padding: 13, background: "#25D366", color: "#042F35", textDecoration: "none", fontWeight: 700, fontSize: 14 }}><MessageCircle size={16} /> {tx("Enviar roteiro pro Ramon no WhatsApp")}</a>
          </div>
        </>}
        <h3 style={{ margin: "26px 0 4px", fontFamily: "'Fraunces', serif", fontSize: 18 }}>{tx("Roteiros prontos")}</h3>
        <p style={{ margin: "0 0 12px", fontSize: 12.5, lineHeight: 1.5, color: "rgba(225,220,198,0.7)" }}>{tx("Sugestões de roteiro com lugares deste guia. Toque pra salvar e ajustar do seu jeito.")}</p>
        {READY_ITINERARIES.map((it) => {
          const done = it.places.every((id) => savedIds.includes(id));
          return <div key={it.id} id={`roteiro-${it.id}`} className="card" style={{ cursor: "default" }}>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 600 }}>{it.icon} {it.title[language] || it.title.pt}</div>
            <p style={{ margin: "6px 0 10px", fontSize: 13, lineHeight: 1.5, color: "rgba(225,220,198,0.78)" }}>{it.desc[language] || it.desc.pt}</p>
            <div style={{ fontSize: 12, color: "rgba(225,220,198,0.6)", marginBottom: 10 }}>{it.places.length} {tx("lugares")}: {it.places.map((id) => PLACES.find((p) => p.id === id)?.name).filter(Boolean).join(" → ")}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button type="button" disabled={done} onClick={() => applyReadyItinerary(it)} style={{ border: 0, borderRadius: 9, padding: "9px 12px", background: done ? "rgba(118,195,57,0.25)" : "#76C339", color: "#042F35", fontWeight: 700, cursor: done ? "default" : "pointer" }}>{done ? "✓" : tx("Usar este roteiro")}</button>
              <a href={whatsappLink(WHATSAPP_MESSAGES.pronto[language](it.title[language] || it.title.pt, it.places.map((id, i) => { const p = PLACES.find((x) => x.id === id); return p ? `${i + 1}. ${p.name}` : null; }).filter(Boolean).join("\n")))} onClick={() => countWhatsapp(`roteiro-${it.id}`)} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 6, borderRadius: 9, padding: "9px 12px", background: "#25D366", color: "#042F35", fontWeight: 700, fontSize: 13.5, textDecoration: "none" }}><MessageCircle size={14} /> {tx("Fazer com o Ramon")}</a>
            </div>
          </div>;
        })}
      </div>) : activeTab === "dicas" ? (<div style={{ padding: "18px 20px" }}><h2 style={{ margin: "0 0 8px", fontFamily: "'Fraunces', serif" }}>{tx("Dicas essenciais pra quem chega agora")}</h2>{installPrompt && <button type="button" onClick={installApp} style={{ width: "100%", margin: "0 0 12px", border: 0, borderRadius: 12, padding: 12, background: "#E8B86D", color: "#042F35", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>📲 {tx("Instalar o app")}</button>}<p>{tx("Informações gerais: preços, horários e avaliações podem mudar. Confirme os detalhes diretamente com o estabelecimento antes de sair.")}</p><p style={{ fontSize: 12, lineHeight: 1.5, color: "rgba(225,220,198,0.76)" }}>{tx("As faixas de hospedagem e alimentação são estimativas para planejamento e variam por data, ocupação e consumo.")}</p>{ESSENTIALS.map((e, i) => <div key={i} className="card"><span style={{ fontWeight: 700 }}>{e.icon} {guideCopy("essentials", i, "title", e.title)}</span><div style={{ marginTop: 6, lineHeight: 1.5, color: "rgba(225,220,198,0.78)" }}>{guideCopy("essentials", i, "text", e.text)}</div></div>)}{TRANSPORT_MODES.map((m,i)=><div key={i} className="card"><span style={{ fontWeight: 700 }}>{m.icon} {guideCopy("transport", i, "title", m.title)}</span><div style={{ marginTop: 6, lineHeight: 1.5, color: "rgba(225,220,198,0.78)" }}>{guideCopy("transport", i, "text", m.text)}</div></div>)}<div style={{ marginTop: 8, background: "#0C3A3E", borderRadius: 14, padding: 16, border: "1px solid rgba(37,211,102,0.4)" }}><p style={{ margin: "0 0 12px", fontSize: 13 }}>{tx("Precisa de ajuda com seu roteiro? Fale com o Ramon.")}</p><a href={whatsappLink(WHATSAPP_MESSAGES.geral[language])} onClick={() => countWhatsapp("dicas")} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 12, padding: 13, background: "#25D366", color: "#042F35", textDecoration: "none", fontWeight: 700, fontSize: 14 }}><MessageCircle size={16} /> {tx("Falar com o Ramon no WhatsApp")}</a></div><p style={{ marginTop: 16, fontSize: 12.5 }}><a href={language === "en" ? "/en/places" : language === "es" ? "/es/lugares" : "/lugares"} style={{ color: "#76C339" }}>{language === "en" ? "See all places in the guide" : language === "es" ? "Ver todos los lugares de la guía" : "Ver todos os lugares do guia"}</a></p></div>) : (activeTopic === "sobre" || activeTopic === "transporte" || (activeTopic === "diversao" && activeSub === "agenda")) ? null : <><div style={{ padding: "10px 20px 0" }}><input type="search" value={searchText} maxLength={120} onChange={(e) => { setSearchText(e.target.value); search.buscar(e.target.value); }} placeholder={tx("Buscar por nome, bairro ou tipo...")} aria-label={tx("Buscar por nome, bairro ou tipo...")} style={{ width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(225,220,198,0.2)", background: "#0C3A3E", color: "#E1DCC6", fontSize: 14 }} />{search.carregando && <p role="status" style={{ fontSize: 12 }}>{tx("Localizando...")}</p>}{search.erro && <p role="alert" style={{ color: "#E27D60", fontSize: 12 }}>{search.erro}</p>}{extraPlaces.loading && <p role="status" style={{ fontSize: 12, color: "rgba(225,220,198,0.65)" }}>{tx("Carregando mais lugares...")}</p>}{search.origem === "externo" && <p style={{ color: "#E8B86D", fontSize: 12 }}>{language === "en" ? "OpenStreetMap data. Confirm current details before visiting." : language === "es" ? "Datos de OpenStreetMap. Confirma los detalles antes de ir." : "Dados do OpenStreetMap. Confirme as informações antes de visitar."}</p>}</div>
        <div style={{ padding: "8px 20px 0" }}>
          <button type="button" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 2px", border: 0, background: "transparent", color: "#76C339", fontWeight: 700, cursor: "pointer" }}>
            <span>{showFilters ? tx("Ocultar filtros") : tx("Mostrar filtros")}</span><span aria-hidden="true">{showFilters ? "−" : "+"}</span>
          </button>
          {showFilters && <div style={{ display: "grid", gap: 9, padding: "10px 12px 12px", background: "#0C3A3E", borderRadius: 12, marginBottom: 8 }}>
            <label style={{ display: "grid", gap: 5, fontSize: 12, color: "#E1DCC6" }}>
              {language === "en" ? "Neighborhood" : language === "es" ? "Barrio" : "Bairro"}
              <select value={filterNeighborhood} onChange={(e) => setFilterNeighborhood(e.target.value)} style={{ width: "100%", padding: 9, borderRadius: 8, background: "#042F35", color: "#E1DCC6", border: "1px solid rgba(225,220,198,0.3)" }}>
                <option value="">{tx("Qualquer bairro")}</option>{neighborhoods.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label style={{ display: "grid", gap: 5, fontSize: 12, color: "#E1DCC6" }}>{tx("Faixa de preço")}
              <select value={priceBand} onChange={(e) => setPriceBand(e.target.value)} style={{ width: "100%", padding: 9, borderRadius: 8, background: "#042F35", color: "#E1DCC6", border: "1px solid rgba(225,220,198,0.3)" }}>
                <option value="">{tx("Qualquer faixa")}</option><option value="under100">{tx("Até R$ 100")}</option><option value="100to500">{tx("R$ 100 a R$ 500")}</option><option value="over500">{tx("Mais de R$ 500")}</option>
              </select>
            </label>
            <p style={{ margin: 0, fontSize: 11, lineHeight: 1.4, color: "rgba(225,220,198,0.76)" }}>{tx("Os valores são estimativas e podem variar. Confirme antes de sair.")}</p>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, cursor: "pointer" }}><input type="checkbox" checked={highRatingOnly} onChange={(e) => setHighRatingOnly(e.target.checked)} />{tx("Avaliação 4,5 ou mais")}</label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, cursor: "pointer" }}><input type="checkbox" checked={onlyWithPrice} onChange={(e) => setOnlyWithPrice(e.target.checked)} />{tx("Somente locais com preço informado")}</label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, cursor: "pointer" }}><input type="checkbox" checked={onlyOpenNow} onChange={(e) => setOnlyOpenNow(e.target.checked)} />{tx("Aberto agora (quando o horário é conhecido)")}</label>
            {(filterNeighborhood || highRatingOnly || onlyWithPrice || priceBand || onlyOpenNow) && <button type="button" onClick={() => { setFilterNeighborhood(""); setHighRatingOnly(false); setOnlyWithPrice(false); setPriceBand(""); setOnlyOpenNow(false); }} style={{ justifySelf: "start", border: 0, background: "transparent", color: "#76C339", fontWeight: 700, cursor: "pointer" }}>{tx("Limpar filtros")}</button>}
          </div>}
        </div>
        {view === "mapa" ? (
        <div style={{ padding: "10px 20px" }}>
          <MapView items={list} coords={coords} onSelect={openFromMap} />
          <p style={{ fontSize: 11, color: "rgba(225,220,198,0.4)", marginTop: 8 }}>{tx("Toque em um pino pra ver o nome no mapa, ou nele na lista pra ver todos os detalhes.")} {coords ? tx("O ponto azul indica sua localização.") : ""}</p>
        </div>
      ) : (
        <div style={{ padding: "10px 20px" }}>
          {list.length === 0 && !search.carregando ? <div><p style={{ fontSize: 14, opacity: 0.75 }}>{language === "en" ? "No results found." : language === "es" ? "No se encontraron resultados." : "Nenhum resultado encontrado."}</p>{searchText.trim() && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(searchText.trim() + ", Rio de Janeiro")}`} target="_blank" rel="noreferrer" style={{ color: "#76C339", fontWeight: 700, fontSize: 13 }}>{language === "en" ? "Search on Google Maps" : language === "es" ? "Buscar en Google Maps" : "Buscar no Google Maps"} ↗</a>}</div> : list.map((p) => (
            <div className="card" key={p.id} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(p); } }} onClick={() => setSelected(p)}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 17, fontWeight: 600 }}>{p.name}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4, color: "rgba(225,220,198,0.6)", fontSize: 12.5 }}>
                    <MapPin size={12} /> {p.bairro}
                  </div>
                  {p.price && (
                    <div style={{ marginTop: 3, fontSize: 11.5, color: "#E8B86D", fontWeight: 600 }}>{placeText(p, "price")}</div>
                  )}
                  {p.award && (
                    <div style={{ marginTop: 6, display: "inline-block", fontSize: 11, fontWeight: 700, color: "#042F35", background: "#E8B86D", borderRadius: 6, padding: "2px 7px" }}>🏅 {p.award[language] || p.award.pt}</div>
                  )}
                </div>
                <div style={{ textAlign: "right", marginLeft: 10 }}>
                  {p.rating > 0 && <div style={{ display: "flex", alignItems: "center", gap: 3, color: "#76C339", fontSize: 13, fontWeight: 700 }}>
                    <Star size={12} fill="#76C339" /> {p.rating}
                  </div>}
                  {p.dist !== undefined && <div style={{ color: "#E1DCC6", fontSize: 12.5, fontWeight: 600, marginTop: 4 }}>{formatDist(p.dist)}</div>}
                </div>
              </div>
              {(Number.isFinite(p.reviews) || placeOpenStatus(p)) && (
                <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: "4px 12px", fontSize: 12, color: "rgba(225,220,198,0.6)" }}>
                  {placeOpenStatus(p) && <span style={{ fontWeight: 700, color: placeOpenStatus(p).open ? "#76C339" : "#E27D60" }}>{statusText(placeOpenStatus(p), language, new Date(clock))}</span>}
                  {Number.isFinite(p.reviews) && <span>{formatCount(p.reviews, language)} {tx("avaliações no Google")}</span>}
                </div>
              )}
            </div>
          ))}
          {list.some((p) => p.origem === "osm") && <p style={{ fontSize: 11, color: "rgba(225,220,198,0.5)", marginTop: 4 }}>{language === "en" ? "Extra places and opening hours: © OpenStreetMap contributors." : language === "es" ? "Lugares extra y horarios: © colaboradores de OpenStreetMap." : "Lugares extras e horários: © colaboradores do OpenStreetMap."}</p>}
        </div>)}
      </>}



      {selected && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(4,47,53,0.88)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }} onClick={() => setSelected(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="place-title" style={{ background: "#0C3A3E", width: "100%", maxWidth: 760, maxHeight: "90vh", overflowY: "auto", borderRadius: "20px 20px 0 0", padding: 24, paddingBottom: "calc(24px + env(safe-area-inset-bottom))", position: "relative" }} onClick={(e) => e.stopPropagation()}>
            <button autoFocus type="button" aria-label={tx("Fechar")} onClick={() => setSelected(null)} style={{ position: "absolute", top: 16, right: 16, background: "rgba(225,220,198,0.1)", border: "none", borderRadius: "50%", width: 30, height: 30, color: "#E1DCC6", cursor: "pointer" }}>
              <X size={16} />
            </button>
            <div id="place-title" style={{ fontFamily: "'Fraunces', serif", fontSize: 22, fontWeight: 600, marginBottom: 6, paddingRight: 36 }}>{selected.name}</div>
            <div style={{ color: "rgba(225,220,198,0.6)", fontSize: 13, marginBottom: selected.price || selected.award ? 4 : 14 }}>{selected.bairro}{selected.address ? ` · ${selected.address}` : ""}</div>
            {selected.award && <div style={{ display: "inline-block", margin: "2px 0 10px", fontSize: 12, fontWeight: 700, color: "#042F35", background: "#E8B86D", borderRadius: 6, padding: "3px 8px" }}>🏅 {selected.award[language] || selected.award.pt}</div>}
            {selected.price && (
              <div style={{ color: "#E8B86D", fontSize: 13, fontWeight: 700, marginBottom: 14 }}>{placeText(selected, "price")}</div>
            )}
            {selected.priceCheckedOn && <p style={{ margin: "-6px 0 10px", fontSize: 11, color: "rgba(225,220,198,0.76)" }}>{tx("Página oficial consultada em")} {selected.priceCheckedOn}. {tx("O valor pode mudar; confirme antes de comprar.")}</p>}
            {selected.priceUrl && <a href={selected.priceUrl} target="_blank" rel="noreferrer" style={{ display: "block", margin: "0 0 14px", color: "#76C339", fontSize: 12, fontWeight: 700, textDecoration: "underline" }}>{tx("Consultar preço no site oficial")} ↗</a>}
            {(selected.rating > 0 || selected.dist !== undefined) && <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginBottom: 14 }}>
              {selected.rating > 0 && <div style={{ display: "flex", alignItems: "center", gap: 4, color: "#76C339", fontWeight: 700 }}>
                <Star size={14} fill="#76C339" /> {selected.rating}{Number.isFinite(selected.reviews) && <span style={{ color: "rgba(225,220,198,0.6)", fontWeight: 500, fontSize: 12.5 }}>&nbsp;({formatCount(selected.reviews, language)} {tx("avaliações no Google")})</span>}
              </div>}
              {selected.dist !== undefined && (
                <div style={{ display: "flex", alignItems: "center", gap: 4, color: "#E1DCC6", fontWeight: 700 }}>
                  <Compass size={14} /> {formatDist(selected.dist)} {tx("de você")} <span style={{ color: "rgba(225,220,198,0.6)", fontWeight: 500, fontSize: 12 }}>({tx("em linha reta")})</span>
                </div>
              )}
            </div>}
            {placeOpenStatus(selected) && (
              <div style={{ marginBottom: 14 }}>
                <button type="button" aria-expanded={showWeek} onClick={() => setShowWeek((v) => !v)} style={{ display: "flex", alignItems: "center", gap: 8, border: 0, padding: 0, background: "transparent", cursor: "pointer", fontSize: 13.5, fontWeight: 700, color: placeOpenStatus(selected).open ? "#76C339" : "#E27D60" }}>
                  {statusText(placeOpenStatus(selected), language, new Date(clock))} <span aria-hidden="true" style={{ color: "rgba(225,220,198,0.6)", fontWeight: 500 }}>{showWeek ? "▴" : "▾"}</span>
                </button>
                {showWeek && (
                  <div style={{ marginTop: 8, background: "rgba(225,220,198,0.06)", borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#76C339", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 6 }}>{hoursLabels(language).title}</div>
                    {weekSchedule(hoursOfPlace(selected), language).map((d) => (
                      <div key={d.day} style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 12.5, padding: "2px 0", color: "rgba(225,220,198,0.85)" }}>
                        <span style={{ textTransform: "capitalize" }}>{d.label}</span><span>{d.text}</span>
                      </div>
                    ))}
                    <div style={{ marginTop: 6, fontSize: 11, color: "rgba(225,220,198,0.55)" }}>{hoursLabels(language).source}</div>
                  </div>
                )}
              </div>
            )}
            {Array.isArray(selected.genres) && selected.genres.length > 0 && <p style={{ fontSize: 12.5, color: "#E8B86D", margin: "0 0 8px" }}>🎵 {selected.genres.map((g) => tx(SUBTABS.diversao.find((s) => s.id === g)?.label || g)).join(" · ")}</p>}
            {placeText(selected, "tip") && <p style={{ fontSize: 14, lineHeight: 1.5, color: "#E1DCC6", marginBottom: selected.historia ? 10 : 16 }}>{placeText(selected, "tip")}</p>}
            {selected.historia && (
              <div style={{ background: "rgba(225,220,198,0.06)", borderRadius: 10, padding: 12, marginBottom: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#76C339", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 4 }}>{tx("Um pouco de história")}</div>
                <p style={{ fontSize: 13, lineHeight: 1.5, color: "rgba(225,220,198,0.8)", margin: 0 }}>{placeText(selected, "historia")}</p>
              </div>
            )}
            {isValidId(selected.id) && <button onClick={() => toggleSaved(selected)} style={{ marginTop: 10, width: "100%", border: "1px solid rgba(225,220,198,0.25)", background: "rgba(225,220,198,0.06)", color: "#E1DCC6", padding: "11px 14px", borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>{savedIds.includes(selected.id) ? (language === "en" ? "Remove from my itinerary" : language === "es" ? "Quitar de mi itinerario" : "Remover do meu roteiro") : (language === "en" ? "Save to my itinerary" : language === "es" ? "Guardar en mi itinerario" : "Salvar no meu roteiro")}</button>}
            <a
              href={mapsLink(selected)}
              target="_blank" rel="noreferrer"
              style={{ marginTop: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "#76C339", color: "#042F35", padding: "12px 16px", borderRadius: 12, fontWeight: 700, fontSize: 14, textDecoration: "none" }}
            >
              <Navigation size={15} /> {tx("Ver rota no Google Maps")}
            </a>
            {!selected.price && (selected.cat === "hospedagem" || selected.cat === "alimentacao") && (
              <a href={`https://www.google.com/search?q=${encodeURIComponent(`${selected.name} ${selected.bairro || ""} Rio de Janeiro ${selected.cat === "hospedagem" ? "diária" : "cardápio preço"}`)}`} target="_blank" rel="noreferrer" style={{ display: "block", marginTop: 10, color: "#76C339", fontSize: 12.5, fontWeight: 700, textAlign: "center", textDecoration: "underline" }}>{tx("Consultar preços")} ↗</a>
            )}
            {(selected.cat === "turismo" || selected.cat === "praias") && (
              <a
                href={BOOKING_URL || whatsappLink(WHATSAPP_MESSAGES.lugar[language](selected.name))}
                onClick={() => countWhatsapp(selected.cat)}
                target="_blank" rel="noreferrer"
                style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "#25D366", color: "#042F35", padding: "12px 16px", borderRadius: 12, fontWeight: 700, fontSize: 14, textDecoration: "none" }}
              >
                <MessageCircle size={16} /> {tx("Reservar passeio pelo WhatsApp")}
              </a>
            )}
            {["hospedagem", "alimentacao", "diversao", "compras"].includes(selected.cat) && (
              <a
                href={whatsappLink((selected.cat === "hospedagem" ? WHATSAPP_MESSAGES.hotel : WHATSAPP_MESSAGES.incluir)[language](selected.name))}
                onClick={() => countWhatsapp(selected.cat)}
                target="_blank" rel="noreferrer"
                style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "#25D366", color: "#042F35", padding: "12px 16px", borderRadius: 12, fontWeight: 700, fontSize: 14, textDecoration: "none" }}
              >
                <MessageCircle size={16} /> {tx(selected.cat === "hospedagem" ? "Passeio com busca no hotel pelo WhatsApp" : "Incluir num passeio com o Ramon")}
              </a>
            )}
          </div>
        </div>
      )}
      <nav className="bottomNav" aria-label={language === "en" ? "Main navigation" : language === "es" ? "Navegación principal" : "Navegação principal"}>
        {[
          { id: "explorar", icon: <Compass size={19} />, label: language === "en" ? "Explore" : "Explorar" },
          { id: "mapa", icon: <MapIcon size={19} />, label: language === "en" ? "Map" : "Mapa" },
          { id: "roteiro", icon: <List size={19} />, label: language === "en" ? "My itinerary" : language === "es" ? "Mi ruta" : "Meu roteiro" },
          { id: "dicas", icon: <Info size={19} />, label: language === "en" ? "Tips" : language === "es" ? "Consejos" : "Dicas" }
        ].map((item) => <button key={item.id} type="button" className={activeTab === item.id ? "active" : ""} aria-current={activeTab === item.id ? "page" : undefined} onClick={() => { setActiveTab(item.id); if (item.id === "mapa") { setView("mapa"); if (activeTopic === "sobre" || activeTopic === "transporte") changeTopic("turismo"); if (activeSub === "agenda") setActiveSub("todos"); } if (item.id === "explorar") setView("lista"); }}>
          {item.icon}<span>{item.label}</span>{item.id === "roteiro" && savedIds.length > 0 && <span style={{ position: "absolute", top: 0, right: 12, background: "#76C339", color: "#042F35", borderRadius: 99, minWidth: 15, height: 15, fontSize: 9, lineHeight: "15px" }}>{savedIds.length}</span>}
        </button>)}
      </nav>
      <Analytics />
    </div>
  );
}
