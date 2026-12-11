// Contato do Ramon — usado nos botões de WhatsApp do app
export const WHATSAPP_NUMBER = "5521966626398";
// Se quiser que o botão "Reservar" abra uma página de reservas (ex.: Fluida),
// coloque o link aqui. Vazio = o botão abre o WhatsApp.
export const BOOKING_URL = "";

export function whatsappLink(message) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export const WHATSAPP_MESSAGES = {
  geral: {
    pt: "Olá, Ramon! Vim pelo app RamonGuia e quero saber mais sobre os passeios.",
    en: "Hi Ramon! I found you through the RamonGuia app and I'd like to know more about your tours.",
    es: "¡Hola, Ramon! Te encontré en la app RamonGuia y quiero saber más sobre los paseos.",
  },
  lugar: {
    pt: (nome) => `Olá, Ramon! Vi "${nome}" no app RamonGuia e quero reservar um passeio.`,
    en: (nome) => `Hi Ramon! I saw "${nome}" in the RamonGuia app and I'd like to book a tour.`,
    es: (nome) => `¡Hola, Ramon! Vi "${nome}" en la app RamonGuia y quiero reservar un paseo.`,
  },
  hotel: {
    pt: (nome) => `Olá, Ramon! Vi o app RamonGuia e vou ficar no "${nome}". Quero um passeio com busca no hotel.`,
    en: (nome) => `Hi Ramon! I found the RamonGuia app and I'm staying at "${nome}". I'd like a tour with hotel pickup.`,
    es: (nome) => `¡Hola, Ramon! Vi la app RamonGuia y me voy a quedar en "${nome}". Quiero un paseo con recogida en el hotel.`,
  },
  incluir: {
    pt: (nome) => `Olá, Ramon! Vi "${nome}" no app RamonGuia e quero incluir num passeio com você.`,
    en: (nome) => `Hi Ramon! I saw "${nome}" in the RamonGuia app and I'd like to include it in a tour with you.`,
    es: (nome) => `¡Hola, Ramon! Vi "${nome}" en la app RamonGuia y quiero incluirlo en un paseo contigo.`,
  },
  pronto: {
    pt: (titulo, lista) => `Olá, Ramon! Vi o roteiro "${titulo}" no app RamonGuia e quero fazer com você:\n${lista}`,
    en: (titulo, lista) => `Hi Ramon! I saw the "${titulo}" itinerary in the RamonGuia app and I'd like to do it with you:\n${lista}`,
    es: (titulo, lista) => `¡Hola, Ramon! Vi el itinerario "${titulo}" en la app RamonGuia y quiero hacerlo contigo:\n${lista}`,
  },
  roteiro: {
    pt: (lista) => `Olá, Ramon! Montei este roteiro no app RamonGuia e quero um passeio:\n${lista}`,
    en: (lista) => `Hi Ramon! I put together this itinerary in the RamonGuia app and I'd like a tour:\n${lista}`,
    es: (lista) => `¡Hola, Ramon! Armé este itinerario en la app RamonGuia y quiero un paseo:\n${lista}`,
  },
};

// Roteiros prontos (ids dos lugares em places.js, na ordem da visita).
// Revise e ajuste do seu jeito.
export const READY_ITINERARIES = [
  {
    id: "classico-1-dia",
    icon: "\u2600\uFE0F",
    title: { pt: "Rio clássico em 1 dia", en: "Classic Rio in 1 day", es: "Río clásico en 1 día" },
    desc: {
      pt: "Cristo pela manhã, Escadaria Selarón, almoço com vista na Urca e Pão de Açúcar no fim da tarde.",
      en: "Christ the Redeemer in the morning, Selarón Steps, lunch with a view in Urca and Sugarloaf in the late afternoon.",
      es: "Cristo por la mañana, Escalera Selarón, almuerzo con vista en Urca y Pan de Azúcar al final de la tarde.",
    },
    places: [60, 62, 49, 61],
  },
  {
    id: "centro-historico",
    icon: "\u{1F3DB}\uFE0F",
    title: { pt: "Centro histórico a pé", en: "Historic downtown on foot", es: "Centro histórico a pie" },
    desc: {
      pt: "Praça Mauá, museus, igrejas, café na Confeitaria Colombo e fim na Escadaria Selarón.",
      en: "Praça Mauá, museums, churches, coffee at Confeitaria Colombo and ending at the Selarón Steps.",
      es: "Praça Mauá, museos, iglesias, café en la Confeitaria Colombo y final en la Escalera Selarón.",
    },
    places: [69, 70, 74, 72, 201, 73, 62],
  },
  {
    id: "praia-por-do-sol",
    icon: "\u{1F3D6}\uFE0F",
    title: { pt: "Praia e pôr do sol", en: "Beach and sunset", es: "Playa y atardecer" },
    desc: {
      pt: "Café no Forte de Copacabana, praia em Copacabana e Ipanema e pôr do sol na Pedra do Arpoador.",
      en: "Coffee at Copacabana Fort, beach time in Copacabana and Ipanema and sunset at Arpoador Rock.",
      es: "Café en el Fuerte de Copacabana, playa en Copacabana e Ipanema y atardecer en la Piedra del Arpoador.",
    },
    places: [205, 90, 91, 65],
  },
  {
    id: "dia-de-chuva",
    icon: "\u2614",
    title: { pt: "Dia de chuva", en: "Rainy day", es: "Día de lluvia" },
    desc: {
      pt: "Programas cobertos: AquaRio, Museu do Amanhã, CCBB e café na Confeitaria Colombo.",
      en: "Indoor plans: AquaRio, Museum of Tomorrow, CCBB and coffee at Confeitaria Colombo.",
      es: "Planes bajo techo: AquaRio, Museo del Mañana, CCBB y café en la Confeitaria Colombo.",
    },
    places: [67, 69, 72, 201],
  },
];

export const AGENDA_DIVERSAO = [
  { dia: "Segunda", eventos: [
    { hora: "18h", local: "Pedra do Sal", bairro: "Saúde (Centro)", desc: "Roda de samba de rua histórica, a mais tradicional do Rio" },
  ]},
  { dia: "Terça", eventos: [
    { hora: "19h", local: "Pagode da Garagem", bairro: "Praça Tiradentes (Centro)", desc: "Roda de pagode animada, ótima pra dançar" },
    { hora: "20h", local: "Carioca da Gema", bairro: "Lapa", desc: "Samba ao vivo, casa tradicional desde os anos 2000" },
  ]},
  { dia: "Quarta", eventos: [
    { hora: "20h", local: "Beco do Rato", bairro: "Lapa", desc: "Samba e gafieira num dos becos mais boêmios da Lapa" },
    { hora: "21h", local: "Bip Bip", bairro: "Copacabana", desc: "Noite de bossa nova no bar-lenda da calçada" },
  ]},
  { dia: "Quinta", eventos: [
    { hora: "21h", local: "Fundição Progresso", bairro: "Lapa", desc: "Shows de samba e MPB no palco mais tradicional da Lapa" },
    { hora: "19h", local: "Quiosque Alalaô", bairro: "Ipanema (orla)", desc: "Samba do Orelhão, roda concorrida na praia" },
  ]},
  { dia: "Sexta", eventos: [
    { hora: "17h", local: "Armazém Senado", bairro: "Centro (perto da Lapa)", desc: "Happy hour com samba, point tradicional pra começar o fim de semana" },
    { hora: "18h", local: "Pedra do Sal", bairro: "Saúde (Centro)", desc: "A roda mais cheia da semana — chegue cedo" },
  ]},
  { dia: "Sábado", eventos: [
    { hora: "14h", local: "Armazém Senado", bairro: "Centro (perto da Lapa)", desc: "Samba de tarde, esquenta pra noite na Lapa" },
    { hora: "21h", local: "Beco do Rato", bairro: "Lapa", desc: "Samba e feijoada, casa cheia até tarde" },
  ]},
  { dia: "Domingo", eventos: [
    { hora: "19h", local: "Bip Bip", bairro: "Copacabana", desc: "Roda do Bip — clássico de domingo à noite" },
    { hora: "17h", local: "Samba da Volta", bairro: "Rua da Constituição (Centro)", desc: "Samba de rua pra fechar o fim de semana" },
  ]},
];

export const ESSENTIALS = [
  { icon: "\u{1F695}", title: "Locomoção", text: "Use apps de transporte (Uber/99) pra ir e voltar, principalmente à noite. É o jeito mais seguro e prático de andar pela cidade." },
  { icon: "\u{1F4B3}", title: "Câmbio e pagamento", text: "Cartão é aceito na maioria dos lugares. Leve algum dinheiro vivo pra praia e feirinhas." },
  { icon: "\u{1F31E}", title: "Sol e praia", text: "Use protetor solar, leve água e evite deixar pertences à vista na areia." },
  { icon: "\u{1F46E}", title: "Segurança", text: "Como em qualquer cidade grande, fique atento: evite exibir celular e joias caras na rua e prefira lugares movimentados." },
];

export const TRANSPORT_MODES = [
  { icon: "\u{1F687}", title: "Metrô", text: "Duas linhas (1 e 2) ligam a Zona Sul (Ipanema, Copacabana, Botafogo) ao Centro e à Zona Norte. Rápido, seguro e com ar-condicionado. Pague com o cartão RioCard ou aproximação (cartão de crédito/débito contactless)." },
  { icon: "\u{1F686}", title: "Trem (SuperVia)", text: "Liga o Centro (Central do Brasil) aos subúrbios e à Baixada Fluminense. Pouco usado por turistas, mas útil pra alguns passeios fora do circuito de praia." },
  { icon: "\u{1F68B}", title: "VLT", text: "O bondinho elétrico circula pelo Centro histórico (Praça Mauá, Candelária, Cinelândia). Ótimo pra conhecer o Centro a pé/de VLT combinados. Gratuito em alguns trechos." },
  { icon: "\u{1F68C}", title: "Ônibus", text: "Cobrem toda a cidade, mas o trajeto pode ser mais lento e menos previsível pra quem não conhece. Pague com RioCard ou dinheiro. Evite levar objetos de valor à mostra." },
  { icon: "\u{1F695}", title: "App Táxi.Rio", text: "App oficial da Prefeitura com taxistas cadastrados e tarifa da bandeirada da cidade — alternativa ao Uber/99, com preço tabelado. Bom pra ir a lugares que os apps comuns cobram mais caro." },
  { icon: "\u{1F697}", title: "Uber / 99", text: "As opções mais fáceis pra quem não conhece a cidade. Baixe o app, cadastre um cartão e peça a corrida direto do celular — dá pra acompanhar o trajeto e ver o preço antes de confirmar. Prefira sempre pedir de dentro de um estabelecimento à noite." },
  { icon: "\u{1F6F4}", title: "Patinete elétrico", text: "A Whoosh é a operadora mais comum pelo Centro e pela Zona Sul. Baixe o app, cadastre um cartão ou carregue créditos via Pix, escaneie o QR Code do guidão pra destravar e finalize numa área de estacionamento marcada no mapa do app. Uso liberado a partir de 18 anos; ande de preferência pela ciclovia." },
  { icon: "\u{1F6B2}", title: "Bike Itaú", text: "A bicicleta laranja compartilhada tem estações por toda a Zona Sul e o Centro — não precisa ser cliente Itaú. Baixe o app Bike Itaú, escolha o plano avulso, encontre a estação mais próxima e escaneie o QR Code no guidão pra desbloquear. Pode devolver em qualquer outra estação da cidade." },
];
