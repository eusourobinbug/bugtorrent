# Pendências de publicação — BugTorrent

Estado: staging limpo pronto para criar o repositório `bugtorrent`
(código-fonte beta). **Sem release/download ainda.**

## Já feito neste pacote

- Só lista de permissão: `package.json`, `package-lock.json`, `src/`,
  `assets/icon.png`. Fora: `node_modules/`, `dist/` (instalador/portátil
  antigos), logs e qualquer `.torrent`/conteúdo.
- Conferido: sem busca/indexador de conteúdo, sem links para conteúdo
  protegido, sem magnet/.torrent embutido. O "Buscar" da interface filtra só
  a lista local do usuário. Placeholder de tracker trocado por exemplo
  fictício (`tracker.exemplo.org`).
- Hooks de teste removidos de `src/main.js` (`BT_DEBUG`/`BT_SHOT`/
  `BT_SHOT_JS`, que executavam JavaScript vindo de variável de ambiente).
- URL de `.torrent` endurecida em `src/engine.js`: só HTTPS público, sem
  endereços locais/privados, redirecionamento só para HTTPS, limite de
  10 MB e tempo limite de 20 s. (Antes: qualquer HTTP/HTTPS, sem limite.)
- README com avisos de uso autorizado, IP visível no enxame e semear =
  distribuir; status honesto beta/download em preparação.
- LICENSE MIT (marca/artes separadas), THIRD_PARTY_NOTICES, .gitignore.

## Antes da release (download)

1. Build limpo no Windows a partir deste staging (`npm ci` + `npm run dist`),
   sem reaproveitar o `dist/` antigo.
2. Teste real só com conteúdo autorizado: ISO oficial de Linux via torrent
   do site oficial e/ou arquivo próprio criado no app. Testar magnet,
   `.torrent` local, URL HTTPS, fila, limites, player, bandeja, associação
   magnet/.torrent e desinstalação.
3. Gerar lista completa de licenças de terceiros do build final e incluir os
   textos exigidos no pacote (fontes OFL-1.1 inclusive).
4. Hashes SHA-256 do instalador/portátil, notas de release em português e
   aviso de SmartScreen (sem assinatura digital por enquanto).
5. Capturas de tela sem nenhum conteúdo protegido na lista.
6. Só então divulgar (texto pronto em `divulgacao-bugtorrent-pronta.md`,
   fora do repositório), direcionando ao GitHub.
