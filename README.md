# RamonGuia — App do turista

## Como publicar (Vercel, sem precisar instalar nada no computador)

1. Crie uma conta gratuita em https://github.com (se ainda não tiver).
2. Crie um novo repositório (botão "New repository"), dê um nome como `rio-guia-app`, e escolha "Public".
3. Na página do repositório, clique em "uploading an existing file" (ou "Add file" > "Upload files") e arraste TODOS os arquivos e pastas desta pasta (incluindo a pasta `src`) para dentro. Confirme o commit.
4. Crie uma conta gratuita em https://vercel.com (pode entrar direto com sua conta do GitHub).
5. Clique em "Add New" > "Project", selecione o repositório `rio-guia-app` que você acabou de criar.
6. A Vercel detecta automaticamente que é um projeto Vite/React — não precisa mudar nada. Clique em "Deploy".
7. Em ~1 minuto, a Vercel te dá um link tipo `rio-guia-app.vercel.app`. Esse é o link que você coloca na tag NFC do chaveiro e manda pros clientes.

Qualquer atualização que você quiser fazer depois: edite os arquivos direto no GitHub (ou peça pra mim gerar um novo `App.jsx`) e a Vercel republica sozinha.

## Onde mudar cada coisa

- **Lugares** (nome, bairro, preço, dica, nota): `src/data/places.js`
- **Dicas em inglês e espanhol, agenda traduzida**: `src/data/tips-i18n.js`
- **WhatsApp, mensagens prontas e roteiros prontos**: `src/data/guide.js`
  - Para o botão "Reservar" abrir uma página de reservas (ex.: Fluida), preencha `BOOKING_URL`.
- **Agenda da Diversão, dicas essenciais e transporte**: `src/data/guide.js`
- **Abas e subabas**: `src/data/topics.js`
- **Textos da tela nos 3 idiomas**: `src/data/i18n.js`
- **Logos**: `public/brand/` — **ícone do app**: `public/icons/`

## App instalável e estatísticas

- O app pode ser instalado na tela inicial do celular e abre sem internet (arquivos `public/manifest.webmanifest` e `public/sw.js`).
  Se mudar algo grande e quiser forçar todo mundo a baixar a versão nova, troque `VERSION` no `public/sw.js`.
- Estatísticas de visitas: no painel da Vercel, abra o projeto → aba **Analytics** → **Enable**.

## Mais lugares, horários e busca (tudo gratuito, sem chave)

O app não usa nenhum serviço pago. Os dados extras vêm do **OpenStreetMap** (© colaboradores do OpenStreetMap, licença ODbL):

- `api/explore-places.js` traz mais pontos turísticos (os que têm página na Wikidata), praias, shoppings,
  lojas de lembrancinhas, hospitais, farmácias 24h, câmbio, aeroportos e rodoviária. Hotéis, restaurantes
  e bares continuam só com a lista feita à mão, porque o OpenStreetMap não tem notas.
- `api/place-details.js` traz o horário de funcionamento (para "Aberto agora") quando a ficha é aberta.
- `api/search-places.js` busca lugares que não estão na lista, pelo Photon (busca do OpenStreetMap).
- As respostas ficam guardadas na Vercel por 30 dias (busca: 1 dia), para não sobrecarregar os servidores gratuitos.

## Páginas de cada lugar (Google)

- `scripts/build-place-pages.mjs` roda depois do build e gera uma página por lugar em
  português (`/lugar/...`), inglês (`/en/place/...`) e espanhol (`/es/lugar/...`),
  as listas `/lugares`, `/en/places`, `/es/lugares`, o `sitemap.xml` e o `robots.txt`.
- Se o app mudar de endereço, configure a variável `SITE_URL` na Vercel (ex.: `https://seudominio.com.br`).

## Previsão do tempo

- `api/weather.js` traz a previsão de hoje do MET Norway (gratuito, liberado para uso comercial, crédito no app).
  Se for chover, o app sugere o roteiro "Dia de chuva".

## Lugares premiados (adicionados à mão)

- `src/data/places-more.js`: hotéis, restaurantes e bares escolhidos por prêmios (Guia Michelin, Veja Rio
  Comer & Beber, Top 500 Bars), com endereço. Para adicionar um lugar, copie um item e troque os dados.
- As coordenadas são calculadas pelo endereço no build (`scripts/geocode-places.mjs`) e gravadas em
  `src/data/places-more.geo.js`. Lugar sem coordenada encontrada não aparece (o log do build mostra quais).
