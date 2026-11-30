// Lugares adicionados em 30/11/2026 (parte 1), escolhidos por reconhecimento público:
// Guia Michelin Rio de Janeiro & São Paulo 2026 (restaurantes) e seleção de hotéis
// 2025/2026, Prêmio Veja Rio Comer & Beber 2026 e ranking Top 500 Bars 2025.
//
// As coordenadas (lat/lng) são calculadas pelo endereço na hora do build
// (scripts/geocode-places.mjs, com o Photon/OpenStreetMap) e ficam em places-more.geo.js.
// Lugar sem coordenada encontrada não aparece no app.
//
// "award" aparece em destaque no card. "tip_en"/"tip_es" são as traduções da dica.

const MICHELIN = {
  star2: { pt: "2 estrelas Michelin (2026)", en: "2 MICHELIN Stars (2026)", es: "2 estrellas MICHELIN (2026)" },
  star1: { pt: "1 estrela Michelin (2026)", en: "1 MICHELIN Star (2026)", es: "1 estrella MICHELIN (2026)" },
  bib: { pt: "Bib Gourmand Michelin (2026)", en: "MICHELIN Bib Gourmand (2026)", es: "Bib Gourmand MICHELIN (2026)" },
  key2: { pt: "2 Chaves Michelin", en: "2 MICHELIN Keys", es: "2 Llaves MICHELIN" },
  key1: { pt: "1 Chave Michelin", en: "1 MICHELIN Key", es: "1 Llave MICHELIN" },
  hotel: { pt: "Selecionado pelo Guia Michelin", en: "Selected by the MICHELIN Guide", es: "Seleccionado por la Guía MICHELIN" },
};
const veja = (pt, en, es) => ({ pt: `Veja Rio Comer & Beber 2026 · ${pt}`, en: `Veja Rio Comer & Beber 2026 · ${en}`, es: `Veja Rio Comer & Beber 2026 · ${es}` });
const top500 = { pt: "Top 500 Bars do mundo (2025)", en: "World's Top 500 Bars (2025)", es: "Top 500 Bars del mundo (2025)" };

export const PLACES_MORE = [
  // ---------- HOSPEDAGEM ----------
  { id: 300, name: "Copacabana Palace, A Belmond Hotel", cat: "hospedagem", bairro: "Copacabana", address: "Avenida Atlântica, 1702", award: MICHELIN.key2,
    tip: "Ícone de 1923 na orla de Copacabana, com piscina famosa e restaurantes premiados", tip_en: "A 1923 icon on Copacabana's seafront, with a famous pool and award-winning restaurants", tip_es: "Un ícono de 1923 frente a la playa de Copacabana, con su famosa piscina y restaurantes premiados" },
  { id: 301, name: "Hotel Santa Teresa Rio MGallery", cat: "hospedagem", bairro: "Santa Teresa", address: "Rua Almirante Alexandrino, 660", award: MICHELIN.key1,
    tip: "Casarão histórico cercado de natureza no bairro boêmio de Santa Teresa", tip_en: "Historic mansion surrounded by greenery in bohemian Santa Teresa", tip_es: "Casona histórica rodeada de naturaleza en el bohemio barrio de Santa Teresa" },
  { id: 302, name: "Janeiro Hotel", cat: "hospedagem", bairro: "Leblon", address: "Avenida Delfim Moreira, 696", award: MICHELIN.hotel,
    tip: "De frente para a praia do Leblon, design moderno e vista aberta para o mar", tip_en: "Facing Leblon Beach, with modern design and open ocean views", tip_es: "Frente a la playa de Leblon, con diseño moderno y vista abierta al mar" },
  { id: 303, name: "Hotel Fasano Rio de Janeiro", cat: "hospedagem", bairro: "Ipanema", address: "Avenida Vieira Souto, 80", award: MICHELIN.hotel,
    tip: "Na orla de Ipanema, com rooftop e o restaurante italiano Gero", tip_en: "On Ipanema's seafront, with a rooftop and the Italian restaurant Gero", tip_es: "En la playa de Ipanema, con azotea y el restaurante italiano Gero" },
  { id: 304, name: "Hotel Arpoador", cat: "hospedagem", bairro: "Ipanema", address: "Rua Francisco Otaviano, 177", award: MICHELIN.hotel,
    tip: "No começo de Ipanema, colado ao Arpoador, com bar de praia e vista para o mar", tip_en: "At the start of Ipanema, next to Arpoador, with a beach bar and ocean views", tip_es: "Al inicio de Ipanema, junto al Arpoador, con bar de playa y vista al mar" },
  { id: 305, name: "La Suite by Dussol", cat: "hospedagem", bairro: "Joatinga", address: "Rua Jackson Figueiredo, 501", award: MICHELIN.hotel,
    tip: "Pousada de luxo com 7 quartos, duas piscinas e vista para a praia da Joatinga", tip_en: "A 7-room luxury guesthouse with two pools and views of Joatinga Beach", tip_es: "Posada de lujo de 7 habitaciones, dos piscinas y vista a la playa de Joatinga" },
  { id: 306, name: "Chez Georges", cat: "hospedagem", bairro: "Santa Teresa", address: "Ladeira do Meireles, 90", award: MICHELIN.hotel,
    tip: "Hotel boutique de 7 suítes em prédio modernista dos anos 70, com piscina e terraço", tip_en: "A 7-suite boutique hotel in a 1970s modernist building, with pool and roof terrace", tip_es: "Hotel boutique de 7 suites en un edificio modernista de los años 70, con piscina y terraza" },

  // ---------- ALIMENTAÇÃO: Guia Michelin 2026 ----------
  { id: 320, name: "Lasai", cat: "alimentacao", meals: ["jantar"], bairro: "Humaitá", address: "Largo dos Leões, 35", award: MICHELIN.star2,
    tip: "Cozinha autoral com vegetais como protagonistas; balcão de frente para a cozinha", tip_en: "Chef-driven cooking starring vegetables, with a counter facing the kitchen", tip_es: "Cocina de autor con los vegetales como protagonistas y barra frente a la cocina" },
  { id: 321, name: "Oro", cat: "alimentacao", meals: ["jantar"], bairro: "Leblon", address: "Avenida General San Martin, 889", award: MICHELIN.star2,
    tip: "Menus degustação do chef Felipe Bronze com a brasa como protagonista; só com reserva", tip_en: "Chef Felipe Bronze's tasting menus centered on live fire; reservations only", tip_es: "Menús degustación del chef Felipe Bronze centrados en la brasa; solo con reserva" },
  { id: 322, name: "Madame Olympe", cat: "alimentacao", meals: ["jantar"], bairro: "Leblon", address: "Rua Conde de Bernadotte, 26", award: MICHELIN.star1,
    tip: "Nova estrela de 2026, da chef Jessica Trindade (Chef do Ano Veja Rio 2026)", tip_en: "New star in 2026, led by chef Jessica Trindade (Veja Rio Chef of the Year 2026)", tip_es: "Nueva estrella en 2026, de la chef Jessica Trindade (Chef del Año Veja Rio 2026)" },
  { id: 323, name: "Casa 201", cat: "alimentacao", meals: ["jantar"], bairro: "Jardim Botânico", address: "Rua Lopes Quintas, 201", award: MICHELIN.star1,
    tip: "Cozinha francesa contemporânea; também premiado como melhor francês pela Veja Rio 2026", tip_en: "Contemporary French cooking; also named best French restaurant by Veja Rio 2026", tip_es: "Cocina francesa contemporánea; también elegido mejor francés por Veja Rio 2026" },
  { id: 324, name: "Mee", cat: "alimentacao", meals: ["jantar"], bairro: "Copacabana", address: "Avenida Atlântica, 1702", award: MICHELIN.star1,
    tip: "Pan-asiático dentro do Copacabana Palace", tip_en: "Pan-Asian restaurant inside the Copacabana Palace", tip_es: "Restaurante panasiático dentro del Copacabana Palace" },
  { id: 325, name: "Oseille", cat: "alimentacao", meals: ["jantar"], bairro: "Ipanema", address: "Rua Joana Angélica, 155", award: MICHELIN.star1,
    tip: "Cozinha criativa com herança da família Troisgros; tem mesa do chef", tip_en: "Creative cooking with Troisgros family heritage; chef's table available", tip_es: "Cocina creativa con herencia de la familia Troisgros; mesa del chef" },
  { id: 326, name: "Oteque", cat: "alimentacao", meals: ["jantar"], bairro: "Botafogo", address: "Rua Conde de Irajá, 581", award: MICHELIN.star1,
    tip: "Salão de tijolos aparentes e balcão de frente para a cozinha; só no jantar", tip_en: "Exposed-brick dining room and a counter facing the kitchen; dinner only", tip_es: "Salón de ladrillo visto y barra frente a la cocina; solo cenas" },
  { id: 327, name: "Maria e o Boi", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Ipanema", address: "Rua Maria Quitéria, 111", award: MICHELIN.bib,
    tip: "Carnes e cozinha brasileira de várias regiões, em clima rústico e acolhedor", tip_en: "Meats and Brazilian cooking from across the country, in a cozy rustic setting", tip_es: "Carnes y cocina brasileña de varias regiones, en un ambiente rústico y acogedor" },
  { id: 328, name: "Artigiano", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Ipanema", address: "Avenida Epitácio Pessoa, 204", award: MICHELIN.bib,
    tip: "Massas italianas artesanais, pioneiro da boa cozinha italiana no Rio", tip_en: "Handmade Italian pasta, a pioneer of fine Italian cooking in Rio", tip_es: "Pastas italianas artesanales, pionero de la buena cocina italiana en Río" },
  { id: 329, name: "Didier", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Jardim Botânico", address: "Avenida Alexandre Ferreira, 66", award: MICHELIN.bib,
    tip: "Cozinha francesa clássica feita com ingredientes brasileiros", tip_en: "Classic French cooking made with Brazilian ingredients", tip_es: "Cocina francesa clásica con ingredientes brasileños" },
  { id: 330, name: "Koral", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Ipanema", address: "Rua Barão da Torre, 446", award: MICHELIN.bib,
    tip: "Novo Bib Gourmand de 2026, boa comida a preço justo em Ipanema", tip_en: "New Bib Gourmand in 2026: great food at a fair price in Ipanema", tip_es: "Nuevo Bib Gourmand en 2026: buena comida a precio justo en Ipanema" },
  { id: 331, name: "Miam Miam", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Botafogo", address: "Rua General Góis Monteiro, 34", award: MICHELIN.bib,
    tip: "Comida afetiva brasileira, casa querida de Botafogo há duas décadas", tip_en: "Brazilian comfort food, a Botafogo favorite for two decades", tip_es: "Comida casera brasileña, un clásico de Botafogo desde hace dos décadas" },
  { id: 332, name: "Pici Trattoria", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Ipanema", address: "Rua Barão da Torre, 348", award: MICHELIN.bib,
    tip: "Trattoria italiana com massas frescas", tip_en: "Italian trattoria with fresh pasta", tip_es: "Trattoria italiana con pasta fresca" },
  { id: 333, name: "Sult", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Botafogo", address: "Rua Fernandes Guimarães, 77", award: MICHELIN.bib,
    tip: "Ingredientes brasileiros com influência italiana, em ambiente simples", tip_en: "Brazilian ingredients with Italian influence, in a simple setting", tip_es: "Ingredientes brasileños con influencia italiana, en un ambiente sencillo" },

  // ---------- ALIMENTAÇÃO: Veja Rio Comer & Beber 2026 ----------
  { id: 340, name: "Mr. Lam", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Lagoa", address: "Rua Maria Angélica, 21", award: veja("Melhor asiático", "Best Asian", "Mejor asiático"),
    tip: "Cozinha asiática refinada perto da Lagoa", tip_en: "Refined Asian cooking near the Lagoa", tip_es: "Cocina asiática refinada cerca de la Lagoa" },
  { id: 341, name: "Rufino Parrilla", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Leblon", address: "Rua Tubira, 43", award: veja("Melhor carne", "Best steakhouse", "Mejor carne"),
    tip: "Parrilla com cortes na brasa no Leblon", tip_en: "Parrilla with wood-fired cuts in Leblon", tip_es: "Parrilla con cortes a la brasa en Leblon" },
  { id: 342, name: "Rudä", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Ipanema", address: "Rua Garcia d'Ávila, 118", award: veja("Melhor brasileiro", "Best Brazilian", "Mejor brasileño"),
    tip: "Cozinha brasileira contemporânea em Ipanema", tip_en: "Contemporary Brazilian cooking in Ipanema", tip_es: "Cocina brasileña contemporánea en Ipanema" },
  { id: 343, name: "Gero", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Ipanema", address: "Avenida Vieira Souto, 80", award: veja("Melhor italiano", "Best Italian", "Mejor italiano"),
    tip: "Italiano clássico do grupo Fasano, dentro do hotel em Ipanema", tip_en: "Classic Italian by the Fasano group, inside the hotel in Ipanema", tip_es: "Italiano clásico del grupo Fasano, dentro del hotel en Ipanema" },
  { id: 344, name: "San Omakase", cat: "alimentacao", meals: ["jantar"], bairro: "Leblon", address: "Rua Conde de Bernadotte, 26", award: veja("Melhor japonês", "Best Japanese", "Mejor japonés"),
    tip: "Omakase japonês no balcão, sequência escolhida pelo chef", tip_en: "Japanese omakase at the counter, with a chef-selected sequence", tip_es: "Omakase japonés en la barra, con secuencia elegida por el chef" },
  { id: 345, name: "Satyricon", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Ipanema", address: "Rua Barão da Torre, 192", award: veja("Melhor peixes e frutos do mar", "Best seafood", "Mejor pescados y mariscos"),
    tip: "Peixes e frutos do mar, um clássico de Ipanema", tip_en: "Fish and seafood, an Ipanema classic", tip_es: "Pescados y mariscos, un clásico de Ipanema" },
  { id: 346, name: "Ferro e Farinha", cat: "alimentacao", meals: ["jantar"], bairro: "Botafogo", address: "Rua Arnaldo Quintela, 23", award: veja("Melhor pizzaria", "Best pizzeria", "Mejor pizzería"),
    tip: "Pizzaria premiada em Botafogo", tip_en: "Award-winning pizzeria in Botafogo", tip_es: "Pizzería premiada en Botafogo" },
  { id: 347, name: "Rancho Português", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Ipanema", address: "Rua Maria Quitéria, 136", award: veja("Melhor português", "Best Portuguese", "Mejor portugués"),
    tip: "Bacalhau e clássicos da cozinha portuguesa", tip_en: "Codfish and classic Portuguese dishes", tip_es: "Bacalao y clásicos de la cocina portuguesa" },
  { id: 348, name: "ORG", cat: "alimentacao", meals: ["almoco", "jantar"], bairro: "Barra da Tijuca", address: "Avenida Olegário Maciel, 175", award: veja("Melhor vegetariano", "Best vegetarian", "Mejor vegetariano"),
    tip: "Cozinha vegetariana na Barra da Tijuca", tip_en: "Vegetarian cooking in Barra da Tijuca", tip_es: "Cocina vegetariana en Barra da Tijuca" },
  { id: 349, name: "Mimo Café", cat: "alimentacao", meals: ["cafe"], bairro: "Flamengo", address: "Rua Senador Vergueiro, 93", award: veja("Melhor café", "Best café", "Mejor café"),
    tip: "Café premiado no Flamengo, bom para o café da manhã", tip_en: "Award-winning café in Flamengo, good for breakfast", tip_es: "Café premiado en Flamengo, ideal para el desayuno" },
  { id: 350, name: "The Slow Bakery", cat: "alimentacao", meals: ["cafe"], bairro: "Botafogo", address: "Rua General Polidoro, 25", award: veja("Melhor pão", "Best bread", "Mejor pan"),
    tip: "Padaria artesanal premiada, ótima para o café da manhã", tip_en: "Award-winning artisan bakery, great for breakfast", tip_es: "Panadería artesanal premiada, ideal para el desayuno" },

  // ---------- DIVERSÃO (bares) ----------
  { id: 360, name: "Liz Cocktails & Co", cat: "diversao", bairro: "Leblon", address: "Rua Dias Ferreira, 679", award: top500,
    tip: "Coquetelaria clássica; melhor carta de drinques pela Veja Rio 2026", tip_en: "Classic cocktails; best cocktail list by Veja Rio 2026", tip_es: "Coctelería clásica; mejor carta de tragos según Veja Rio 2026" },
  { id: 361, name: "Elena", cat: "diversao", bairro: "Jardim Botânico", address: "Rua Pacheco Leão, 758", award: top500,
    tip: "Bar e restaurante charmoso no Horto; premiado pela harmonização com cerveja (Veja Rio 2026)", tip_en: "Charming bar and restaurant in the Horto; awarded for beer pairing (Veja Rio 2026)", tip_es: "Bar y restaurante con encanto en el Horto; premiado por su maridaje con cerveza (Veja Rio 2026)" },
  { id: 362, name: "Nosso", cat: "diversao", bairro: "Ipanema", address: "Rua Maria Quitéria, 91", award: top500,
    tip: "Bar e restaurante em três andares, com coquetéis bem feitos e clima descontraído", tip_en: "Bar and restaurant over three floors, with well-made cocktails and a relaxed vibe", tip_es: "Bar y restaurante en tres pisos, con buenos cócteles y ambiente relajado" },
  { id: 363, name: "Eleninha", cat: "diversao", bairro: "Jardim Botânico", address: "Rua Pacheco Leão, 780", award: veja("Bar para ir a dois", "Best bar for a date", "Bar para ir en pareja"),
    tip: "Barzinho intimista, bom para um encontro a dois", tip_en: "Intimate little bar, great for a date", tip_es: "Barcito íntimo, ideal para una cita" },
  { id: 364, name: "Jurema", cat: "diversao", bairro: "Lapa", address: "Rua Morais e Vale, 47", award: veja("Melhor cozinha de bar", "Best bar food", "Mejor cocina de bar"),
    tip: "Petiscos caprichados para começar a noite na Lapa", tip_en: "Excellent bar snacks to start a night in Lapa", tip_es: "Excelentes picadas para empezar la noche en Lapa" },
  { id: 365, name: "Delirium Café Rio", cat: "diversao", bairro: "Ipanema", address: "Rua Barão da Torre, 183", award: veja("Melhor carta de cervejas", "Best beer list", "Mejor carta de cervezas"),
    tip: "Centenas de rótulos de cerveja, com foco nas belgas", tip_en: "Hundreds of beers, with a focus on Belgian labels", tip_es: "Cientos de cervezas, con foco en las belgas" },
  { id: 366, name: "Libô", cat: "diversao", bairro: "Botafogo", address: "Rua Conde de Irajá, 90", award: { pt: "Sommelière do Ano · Veja Rio 2026", en: "Sommelier of the Year · Veja Rio 2026", es: "Sommelière del Año · Veja Rio 2026" },
    tip: "Bar de vinhos da sommelière Maíra Freire", tip_en: "Wine bar by sommelier Maíra Freire", tip_es: "Bar de vinos de la sommelière Maíra Freire" },
];
