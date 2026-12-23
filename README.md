# BugTorrent 🐞

🎭 O Robin Bug cria. 🤖 O Bugzinho explica. 💻 Você usa de graça.

Cliente torrent **100% gratuito**, sem anúncios e sem versão "Pro", feito pelo
**Robin Bug — @eusourobinbug**. Meu plano maligno? Você não pagar nada.

> Aprendi uma coisa! Vem que eu te mostro. — Bugzinho

## Status atual: código-fonte em beta, download em preparação 🚧

O código-fonte do BugTorrent 1.0.0 está aqui, aberto e gratuito. O
**instalador e a versão portátil ainda não foram publicados**: eles vêm depois
de um build limpo a partir deste código, testes no Windows e hashes de
verificação. Quando estiver pronto e testado, o download aparece na página
**Releases** deste repositório — sem prometer data, para não entregar nada
quebrado.

## ⚠️ Uso legal e privacidade — leia antes

Torrent é uma tecnologia de distribuição de arquivos, usada legalmente por
projetos de software livre, distribuições Linux, arquivos públicos e
criadores que distribuem a própria obra. **O BugTorrent é só a ferramenta:
ele não tem busca, não tem indexador, não traz nenhum conteúdo embutido e não
indica onde achar conteúdo.** Você traz o arquivo `.torrent` ou o link magnet.

- **Use só conteúdo autorizado**: baixe e compartilhe apenas o que você tem
  direito de baixar e distribuir (software livre, ISO oficial de Linux,
  arquivos seus, obras em domínio público ou com licença que permita).
  Baixar ou distribuir obra protegida sem autorização é ilegal e é
  responsabilidade de quem faz isso.
- **Seu IP fica visível**: no enxame (swarm), os outros participantes veem o
  seu endereço IP — é assim que o BitTorrent funciona, em qualquer cliente.
  Não trate torrent como navegação anônima.
- **Semear é distribuir**: enquanto você semeia (seed), seu computador envia
  partes do arquivo para outras pessoas. Só semeie o que você pode distribuir.
- Confira a origem do `.torrent`/magnet antes de abrir, como faria com
  qualquer arquivo baixado da internet.

Exemplo de uso legítimo para testar: a ISO oficial de uma distribuição Linux
que ofereça download por torrent no site oficial dela, ou um arquivo seu,
criado com o "Criar torrent" do próprio BugTorrent.

## Recursos

- Abrir `.torrent`, colar link **magnet** (Ctrl+V em qualquer lugar),
  arrastar e soltar, URL HTTPS de `.torrent` ou info hash
- Janela ao adicionar: escolher pasta, **escolher quais arquivos baixar**,
  etiqueta, download sequencial
- **Assistir enquanto baixa**: player embutido com streaming direto do
  torrent, legendas `.srt`/`.vtt` do torrent ou do PC, botão para abrir no
  player externo (VLC)
- Tabela com colunas ordenáveis: progresso, status, seeds, pares,
  velocidades, tempo restante, razão, etiqueta; filtros e detalhes (mapa de
  peças, arquivos, pares, trackers, gráfico de velocidade)
- **Fila** de downloads, limite de velocidade global, **modo tartaruga** e
  **agendador** por dia e horário
- Parar de semear ao atingir uma razão, mover concluídos para outra pasta
- **Criar torrents** dos seus arquivos (com trackers, comentário e opção
  privado) e começar a semear
- DHT, PEX, descoberta local, UPnP/NAT-PMP, porta configurável
- Bandeja do sistema, notificação de conclusão, associação com links magnet
- Modo escuro e Modo Sol

## Para quem quer compilar

Precisa do [Node.js](https://nodejs.org) (LTS), no Windows:

```powershell
npm ci
npm start
```

Gerar o instalador e a versão portátil (ficam em `dist/`, fora do código):

```powershell
npm run dist
```

## Formatos do player embutido

Toca MP4, WebM, MKV (H.264/VP9 + AAC/Opus) e áudio (MP3, M4A, FLAC, OGG...).
AVI, ou MKV com H.265, AC3 ou DTS, não tocam no player embutido: use o botão
**Player externo** (o VLC toca o arquivo enquanto ele baixa).

## Atalhos

| Tecla | Ação |
|---|---|
| Ctrl+O | Abrir .torrent |
| Ctrl+U | Adicionar link magnet |
| Ctrl+N | Criar torrent |
| Ctrl+P | Ajustes |
| Ctrl+F | Buscar na sua lista |
| Ctrl+A | Selecionar todos |
| Del | Remover |
| Ctrl+V | Colar magnet |

## Licença

O código do BugTorrent é **MIT** — veja [`LICENSE`](LICENSE). O nome
BugTorrent/Robin Bug, o personagem e as artes não estão incluídos nessa
licença. Bibliotecas de terceiros mantêm as próprias licenças, listadas em
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

## Problemas e sugestões

Achou um erro ou tem uma ideia? Abra uma conversa na aba **Issues** deste
repositório. Sem vergonha de perguntar: ninguém nasce sabendo. 💙

🌎 Vamos fazer do mundo um BUG melhor!
