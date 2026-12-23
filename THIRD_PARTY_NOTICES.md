# Avisos de terceiros — BugTorrent

O código do BugTorrent é MIT (veja `LICENSE`), com nome, personagem e artes
do Robin Bug protegidos separadamente. As bibliotecas abaixo são de
terceiros, mantêm as próprias licenças e **não** estão cobertas pela licença
MIT do BugTorrent. Nenhuma biblioteca vem copiada neste repositório: elas são
baixadas pelo `npm ci` a partir do `package-lock.json`, e cada pacote traz o
seu texto de licença dentro de `node_modules`.

## Dependências diretas

| Componente | Versão | Uso | Licença |
|---|---|---|---|
| WebTorrent | 3.0.21 | Motor BitTorrent | MIT |
| parse-torrent | 11.0.24 | Ler arquivos `.torrent`/magnet | MIT |
| Fontes Chakra Petch, Inter e JetBrains Mono (@fontsource) | 5.3.0 | Interface | SIL Open Font License 1.1 (OFL-1.1) |
| Electron | 45.6.1 | Janela do aplicativo (build/runtime) | MIT |
| electron-builder | 26.18.0 | Gerar instalador (só build) | MIT |

## Dependências indiretas

O `package-lock.json` fixa 443 pacotes no total. Licenças declaradas neles:
principalmente MIT, ISC, Apache-2.0 e BSD (2/3-Clause), além de BlueOak-1.0.0,
OFL-1.1 (fontes), MPL-2.0, 0BSD, CC0-1.0, WTFPL e Python-2.0 em pacotes
pontuais. Antes da release pública, gerar a lista completa de avisos a partir
do build final e incluir os textos exigidos pelas licenças no pacote
distribuído (veja `docs/PENDENCIAS-PUBLICACAO.md`).

## Conteúdo

Este repositório **não** contém nenhum arquivo `.torrent`, link magnet,
tracker de conteúdo, indexador ou mídia de terceiros. Os únicos binários são
o ícone do aplicativo (`assets/icon.png`) e a arte do Robin Bug
(`src/renderer/robin-bug.webp`), que são do projeto e ficam fora da licença
MIT do código.
