// Gera uma página estática para cada lugar (em português, inglês e espanhol),
// páginas de lista por idioma, sitemap.xml e robots.txt — para o app aparecer
// nas buscas do Google. Roda depois do "vite build" (veja package.json).
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { PLACES } from "../src/data/places.js";
import { TOPICS } from "../src/data/topics.js";
import { translate, PLACE_TRANSLATIONS, TOPIC_BLURBS } from "../src/data/i18n.js";
import { TIP_TRANSLATIONS, translatePrice } from "../src/data/tips-i18n.js";
import { WHATSAPP_MESSAGES, whatsappLink } from "../src/data/guide.js";

const SITE = (process.env.SITE_URL || "https://guiario.vercel.app").replace(/\/$/, "");
const OUT = "dist";
if (!existsSync(OUT)) throw new Error("Rode o vite build antes (pasta dist não encontrada).");

const LANGS = {
  pt: { html: "pt-BR", og: "pt_BR", place: "lugar", list: "lugares", prefix: "" },
  en: { html: "en", og: "en_US", place: "place", list: "places", prefix: "/en" },
  es: { html: "es", og: "es_ES", place: "lugar", list: "lugares", prefix: "/es" },
};

const UI = {
  pt: { open: "Abrir no app RamonGuia", maps: "Ver no Google Maps", book: "Reservar passeio pelo WhatsApp", history: "Um pouco de história", price: "Preço", rating: "Avaliação", more: "Mais lugares em", all: "Todos os lugares do guia", siteTitle: "Guia do Rio de Janeiro", disclaimer: "Informações gerais: preços, horários e avaliações podem mudar. Confirme antes de sair.", allTitle: "Todos os lugares — Guia do Rio de Janeiro", allDesc: "Pontos turísticos, praias, onde comer, onde ficar, samba e serviços no Rio de Janeiro." },
  en: { open: "Open in the RamonGuia app", maps: "View on Google Maps", book: "Book a tour on WhatsApp", history: "A little history", price: "Price", rating: "Rating", more: "More places in", all: "All places in the guide", siteTitle: "Rio de Janeiro Guide", disclaimer: "General information: prices, hours and ratings may change. Confirm before you go.", allTitle: "All places — Rio de Janeiro Guide", allDesc: "Attractions, beaches, where to eat, where to stay, samba and services in Rio de Janeiro." },
  es: { open: "Abrir en la app RamonGuia", maps: "Ver en Google Maps", book: "Reservar paseo por WhatsApp", history: "Un poco de historia", price: "Precio", rating: "Valoración", more: "Más lugares en", all: "Todos los lugares de la guía", siteTitle: "Guía de Río de Janeiro", disclaimer: "Información general: precios, horarios y valoraciones pueden cambiar. Confirma antes de ir.", allTitle: "Todos los lugares — Guía de Río de Janeiro", allDesc: "Lugares de interés, playas, dónde comer, dónde dormir, samba y servicios en Río de Janeiro." },
};

const SCHEMA_TYPE = { hospedagem: "LodgingBusiness", alimentacao: "Restaurant", diversao: "BarOrPub", turismo: "TouristAttraction", praias: "Beach", compras: "Store", servicos: "LocalBusiness" };

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slugify = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

// slug único por lugar
const used = new Map();
const SLUG = new Map();
for (const p of PLACES) {
  let slug = slugify(p.name) || `lugar-${p.id}`;
  if (used.has(slug)) slug = `${slug}-${slugify(p.bairro) || p.id}`;
  if (used.has(slug)) slug = `${slug}-${p.id}`;
  used.set(slug, true);
  SLUG.set(p.id, slug);
}

const pathFor = (lang, p) => `${LANGS[lang].prefix}/${LANGS[lang].place}/${SLUG.get(p.id)}`;
const listPath = (lang) => `${LANGS[lang].prefix}/${LANGS[lang].list}`;
const fileFor = (path) => join(OUT, `${path.replace(/^\//, "")}.html`);

function text(lang, p, field) {
  if (lang === "pt") return p[field] || "";
  const custom = PLACE_TRANSLATIONS[lang]?.[p.id]?.[field];
  if (custom) return custom;
  if (field === "tip") return p[`tip_${lang}`] || TIP_TRANSLATIONS[lang]?.[p.id] || "";
  if (field === "price") return translatePrice(lang, p.price);
  return "";
}

const topicLabel = (lang, cat) => translate(lang, TOPICS.find((t) => t.id === cat)?.label || cat);

function description(lang, p) {
  const parts = [text(lang, p, "tip"), text(lang, p, "historia")].filter(Boolean).join(" ");
  const base = parts || `${topicLabel(lang, p.cat)} — ${p.bairro}, Rio de Janeiro.`;
  return base.length > 158 ? `${base.slice(0, 155).replace(/\s+\S*$/, "")}...` : base;
}

const STYLE = `*{box-sizing:border-box}body{margin:0;background:#042F35;color:#E1DCC6;font-family:"Work Sans",system-ui,sans-serif;line-height:1.55}
main{max-width:720px;margin:0 auto;padding:20px}header{display:flex;align-items:center;gap:12px;margin-bottom:18px}header img{width:44px;height:44px;border-radius:50%}
header a{color:#E1DCC6;text-decoration:none;font-weight:700}h1{font-family:Fraunces,Georgia,serif;font-weight:600;font-size:28px;margin:6px 0}
.muted{color:rgba(225,220,198,.68);font-size:14px}.price{color:#E8B86D;font-weight:700}.card{background:#0C3A3E;border:1px solid rgba(225,220,198,.1);border-radius:14px;padding:16px;margin:14px 0}
.btn{display:block;text-align:center;padding:13px 16px;border-radius:12px;font-weight:700;text-decoration:none;margin-top:10px}.green{background:#76C339;color:#042F35}.wa{background:#25D366;color:#042F35}.ghost{border:1px solid rgba(225,220,198,.3);color:#E1DCC6}
h2{font-family:Fraunces,Georgia,serif;font-size:19px;margin:24px 0 8px}ul{padding-left:18px}li{margin:4px 0}a{color:#76C339}nav.langs a{margin-right:10px;font-size:13px}`;

function layout({ lang, title, desc, path, alternates, body, jsonLd }) {
  const L = LANGS[lang];
  const alt = Object.entries(alternates).map(([l, p]) => `<link rel="alternate" hreflang="${LANGS[l].html}" href="${SITE}${p}" />`).join("\n    ");
  return `<!doctype html>
<html lang="${L.html}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <link rel="canonical" href="${SITE}${path}" />
    ${alt}
    <link rel="alternate" hreflang="x-default" href="${SITE}${alternates.pt}" />
    <meta name="theme-color" content="#042F35" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="RamonGuia" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${SITE}${path}" />
    <meta property="og:image" content="${SITE}/icons/icon-512.png" />
    <meta property="og:locale" content="${L.og}" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Work+Sans:wght@400;600;700&display=swap" />
    <style>${STYLE}</style>
    ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>` : ""}
  </head>
  <body>
    <main>
      <header><img src="/brand/monogram.png" alt="" /><a href="/?lang=${lang}">RamonGuia — ${esc(UI[lang].siteTitle)}</a></header>
      <nav class="langs">${Object.entries(alternates).map(([l, p]) => (l === lang ? "" : `<a href="${p}" hreflang="${LANGS[l].html}">${l === "pt" ? "Português" : l === "en" ? "English" : "Español"}</a>`)).join("")}</nav>
      ${body}
      <p class="muted" style="margin-top:28px">${esc(UI[lang].disclaimer)}</p>
    </main>
  </body>
</html>
`;
}

function placePage(lang, p) {
  const ui = UI[lang];
  const tip = text(lang, p, "tip");
  const historia = text(lang, p, "historia");
  const price = text(lang, p, "price");
  const title = `${p.name} — ${p.bairro}, Rio de Janeiro | RamonGuia`;
  const alternates = Object.fromEntries(Object.keys(LANGS).map((l) => [l, pathFor(l, p)]));
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([p.name, p.address, p.bairro, "Rio de Janeiro"].filter(Boolean).join(", "))}`;
  const others = PLACES.filter((o) => o.cat === p.cat && o.id !== p.id).sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 8);
  const body = `
      <p class="muted">${esc(topicLabel(lang, p.cat))} · ${esc(p.bairro)}</p>
      <h1>${esc(p.name)}</h1>
      ${p.rating ? `<p class="muted">${esc(ui.rating)}: ★ ${p.rating}${Number.isFinite(p.reviews) ? ` (${p.reviews.toLocaleString(LANGS[lang].html)} Google)` : ""}</p>` : ""}
      ${p.award ? `<p class="price">🏅 ${esc(p.award[lang] || p.award.pt)}</p>` : ""}
      ${p.address ? `<p class="muted">${esc(p.address)} · ${esc(p.bairro)}, Rio de Janeiro</p>` : ""}
      ${price ? `<p class="price">${esc(ui.price)}: ${esc(price)}</p>` : ""}
      ${p.priceUrl ? `<p class="muted"><a href="${esc(p.priceUrl)}" rel="nofollow noopener" target="_blank">${lang === "en" ? "Official ticket website" : lang === "es" ? "Sitio oficial de entradas" : "Site oficial de ingressos"} ↗</a></p>` : ""}
      ${tip ? `<p>${esc(tip)}</p>` : ""}
      ${historia ? `<div class="card"><strong>${esc(ui.history)}</strong><p style="margin:6px 0 0">${esc(historia)}</p></div>` : ""}
      <a class="btn green" href="/?lugar=${p.id}&amp;lang=${lang}">${esc(ui.open)}</a>
      <a class="btn ghost" href="${maps}" target="_blank" rel="noopener">${esc(ui.maps)}</a>
      ${p.cat === "turismo" || p.cat === "praias" ? `<a class="btn wa" href="${esc(whatsappLink(WHATSAPP_MESSAGES.lugar[lang](p.name)))}" target="_blank" rel="noopener">${esc(ui.book)}</a>` : ""}
      <h2>${esc(ui.more)} ${esc(topicLabel(lang, p.cat))}</h2>
      <ul>${others.map((o) => `<li><a href="${pathFor(lang, o)}">${esc(o.name)}</a> <span class="muted">· ${esc(o.bairro)}</span></li>`).join("")}</ul>
      <p><a href="${listPath(lang)}">${esc(ui.all)}</a></p>`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": SCHEMA_TYPE[p.cat] || "Place",
    name: p.name,
    description: [tip, historia].filter(Boolean).join(" ") || undefined,
    geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng },
    address: { "@type": "PostalAddress", addressLocality: "Rio de Janeiro", addressRegion: "RJ", addressCountry: "BR", streetAddress: p.address ? `${p.address} - ${p.bairro}` : p.bairro },
    url: `${SITE}${pathFor(lang, p)}`,
  };
  return layout({ lang, title, desc: description(lang, p), path: pathFor(lang, p), alternates, body, jsonLd });
}

function listPage(lang) {
  const ui = UI[lang];
  const alternates = Object.fromEntries(Object.keys(LANGS).map((l) => [l, listPath(l)]));
  const groups = TOPICS.filter((t) => PLACES.some((p) => p.cat === t.id)).map((t) => {
    const items = PLACES.filter((p) => p.cat === t.id).sort((a, b) => a.name.localeCompare(b.name, LANGS[lang].html));
    const blurb = lang === "pt" ? t.blurb : TOPIC_BLURBS[lang]?.[t.id] || "";
    return `<h2>${t.icon} ${esc(translate(lang, t.label))}</h2>${blurb ? `<p class="muted">${esc(blurb)}</p>` : ""}<ul>${items.map((p) => `<li><a href="${pathFor(lang, p)}">${esc(p.name)}</a> <span class="muted">· ${esc(p.bairro)}</span></li>`).join("")}</ul>`;
  }).join("");
  const body = `<h1>${esc(ui.all)}</h1><a class="btn green" href="/?lang=${lang}">${esc(ui.open)}</a>${groups}`;
  return layout({ lang, title: `${ui.allTitle} | RamonGuia`, desc: ui.allDesc, path: listPath(lang), alternates, body, jsonLd: null });
}

function write(path, html) {
  const file = fileFor(path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

const urls = [`${SITE}/`];
for (const lang of Object.keys(LANGS)) {
  write(listPath(lang), listPage(lang));
  urls.push(`${SITE}${listPath(lang)}`);
  for (const p of PLACES) {
    write(pathFor(lang, p), placePage(lang, p));
    urls.push(`${SITE}${pathFor(lang, p)}`);
  }
}

const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`);
writeFileSync(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Páginas de lugares geradas: ${urls.length - 1} (sitemap em ${SITE}/sitemap.xml)`);
