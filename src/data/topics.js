export const TOPICS = [
  { id: "sobre", label: "Passeios com o Ramon", icon: "\u{1F4F8}", blurb: "Passeios guiados e ensaios fotográficos com o Ramon. Fale direto com ele pelo WhatsApp." },
  { id: "hospedagem", label: "Hospedagem", icon: "\u{1F3E8}", blurb: "Hotéis muito bem avaliados no Centro histórico e na Zona Sul, com faixa de preço estimada." },
  { id: "alimentacao", label: "Alimentação", icon: "\u{1F37D}\uFE0F", blurb: "Do café da manhã ao jantar — restaurantes premiados, avaliados entre 3 e 5 estrelas no Google." },
  { id: "diversao", label: "Diversão", icon: "\u{1F3B6}", blurb: "Samba, pagode, forró, rock, eletrônica e mais: escolha o gênero e veja onde ouvir ao vivo." },
  { id: "turismo", label: "Pontos Turísticos", icon: "\u26F0\uFE0F", blurb: "Os clássicos do Rio, com preço do ingresso e um resumo da história de cada um." },
  { id: "praias", label: "Praias", icon: "\u{1F3D6}\uFE0F", blurb: "Todas as praias do Rio, da Zona Sul à Barra e ao litoral oeste." },
  { id: "compras", label: "Compras", icon: "\u{1F6CD}\uFE0F", blurb: "Lembrancinhas em Saara e Uruguaiana, e os shoppings do Centro e da Zona Sul." },
  { id: "transporte", label: "Transporte", icon: "\u{1F687}", blurb: "Como se locomover pela cidade: metrô, trem, VLT, ônibus e app de táxi." },
  { id: "servicos", label: "Serviços", icon: "\u{1F3E5}", blurb: "Aeroportos, rodoviária, hospitais e casas de câmbio no Centro e na Zona Sul." },
];

export const SUBTABS = {
  diversao: [
    { id: "todos", label: "Todos" },
    { id: "agenda", label: "Agenda da semana" },
    // Gêneros musicais: cada lugar de diversão tem "genres" com um ou mais destes ids.
    // Só entra gênero com pelo menos 2 lugares conferidos.
    { id: "samba", label: "Samba", genre: true },
    { id: "pagode", label: "Pagode", genre: true },
    { id: "choro", label: "Choro", genre: true },
    { id: "mpb", label: "MPB e bossa nova", genre: true },
    { id: "jazz", label: "Jazz e blues", genre: true },
    { id: "rock", label: "Rock", genre: true },
    { id: "forro", label: "Forró", genre: true },
    { id: "funk", label: "Funk e ritmos latinos", genre: true },
    { id: "eletronica", label: "Eletrônica", genre: true },
  ],
  alimentacao: [
    { id: "todos", label: "Todos" },
    { id: "cafe", label: "Café da manhã" },
    { id: "almoco", label: "Almoço" },
    { id: "jantar", label: "Jantar" },
  ],
  turismo: [
    { id: "todos", label: "Todos" },
    { id: "nascer", label: "Nascer do sol" },
    { id: "por-do-sol", label: "Pôr do sol" },
    { id: "cultura", label: "Cultura e história" },
  ],
  servicos: [
    { id: "todos", label: "Todos" },
    { id: "aeroportos", label: "Aeroportos" },
    { id: "rodoviarias", label: "Rodoviária" },
    { id: "hospitais", label: "Hospitais" },
    { id: "cambio", label: "Câmbio" },
    { id: "farmacias", label: "Farmácias" },
  ],
  compras: [
    { id: "todos", label: "Todos" },
    { id: "lembrancinhas", label: "Lembrancinhas" },
    { id: "shopping", label: "Shoppings" },
  ],
};

export const CAT_ICON = {
  hospedagem: "\u{1F3E8}", alimentacao: "\u{1F374}", diversao: "\u{1F3B6}", turismo: "\u{1F5FB}",
  praias: "\u{1F3D6}\uFE0F", servicos: "\u{1F3E5}", compras: "\u{1F6CD}\uFE0F",
};
