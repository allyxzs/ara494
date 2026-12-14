<p align="center"><img src="assets/logo.svg" alt="Logo do ARA 494: toldo de banca sobre uma pilha de jornais" width="150"></p>

# ARA 494 · Leitor RSS

![Demonstração da banca do leitor em ação](assets/demo.gif)

> **Sua banca de jornal particular: manchetes sem rastreador, guardadas na sua máquina.**

O **Leitor RSS** é a banca de jornal da família ARA: um leitor de feeds
**RSS 2.0 e Atom** que roda 100% na sua máquina, em TypeScript sem nenhuma
dependência externa. Você traz os exemplares — de um arquivo, de um XML
colado ou, só quando você mandar, de uma URL — e a banca organiza as
manchetes em pilhas por feed, cadernos por categoria e uma edição do dia
com a manchete-mor em caixa-alta.

Nada de conta, nada de nuvem, nada de “recomendado para você”: os links
chegam **limpos de parâmetros de rastreio** (`utm_*`, `fbclid`, `gclid`…),
as manchetes repetidas são descartadas e tudo fica guardado num único
arquivo JSON local que é seu.

![Print da banca: toldo listrado, letreiro e a edição do dia](assets/print.png)

## O que a banca faz

- **Lê RSS 2.0 e Atom** com parser próprio (só biblioteca padrão do Node):
  CDATA, entidades numéricas e nomeadas, `dc:date`/`dc:creator`,
  `content:encoded`, link `alternate` do Atom, categorias por texto ou `term`.
- **Recusa feed perigoso**: XML com entidades declaradas (risco de XXE) não
  entra, e cada feed tem limite de 2 MB. HTML dos resumos vira texto puro —
  nenhum script de feed executa na sua banca.
- **Deduplica** manchetes pelo `guid`/`id` (ou link, ou título+data) e
  ordena a edição da mais recente para a mais antiga.
- **Limpa os links**: remove `utm_source`, `utm_medium`, `utm_campaign`,
  `fbclid`, `gclid`, `mc_cid` e outros rastreadores conhecidos, preservando
  o resto do endereço. O link original fica registrado para conferência.
- **Busca sem acento nem caixa** (“copias seguranca” acha “cópias de
  segurança”), com filtro por caderno (categoria), por pilha (feed) e por
  “ainda não lidas”.
- **Carimbo de Lida**: marque manchetes como lidas; o carimbo sobrevive à
  atualização do feed.
- **Biblioteca local** em `ara494-biblioteca.json` (ou no caminho da
  variável `ARA494_DADOS`). Sem sincronização: o arquivo é seu, copie e
  faça backup como quiser.

## Demonstração (offline, determinística)

A demo usa três feeds de exemplo embutidos — *Jornal da Praça* (RSS),
*Circuito Aberto* (Atom) e *Caderno de Ciências* (RSS) — com datas fixas.
Roda sem rede e produz sempre a mesma saída, inclusive num clone git:

```console
$ ./bin/ara494 demo
ARA 494 · LEITOR RSS — banca do leitor (demonstração offline)
Sua banca de jornal particular: manchetes sem rastreador, guardadas na sua máquina.

Feeds na banca: 3 (Jornal da Praça [rss]; Circuito Aberto [atom]; Caderno de Ciências [rss])
Manchetes recebidas: 11 · únicas: 10 · repetidas descartadas: 1
Links limpos de rastreadores: 3
Não lidas: 10 · tempo de leitura estimado: 2 min
Edição de 10/12/2026 13:30 UTC a 14/12/2026 12:00 UTC
Por caderno: Cidade 3 · Ciência 3 · Cultura 3 · Tecnologia 3 · Educação 2 · Meio ambiente 2 · Astronomia 1 · Hardware 1 · Privacidade 1 · Transporte 1
Por dia: 2026-12-10 1 · 2026-12-11 1 · 2026-12-12 3 · 2026-12-13 2 · 2026-12-14 3

MANCHETE DO DIA
  TECLADO MECÂNICO DE CÓDIGO ABERTO CHEGA À SEGUNDA EDIÇÃO
  O projeto publica esquemas, firmware e a lista de peças para montar em casa.
…
Pregão por "chuva": 2 manchete(s) — Telescópio do observatório registra chuva de meteoros; Horta escolar mede chuva com garrafa PET
Caderno Tecnologia: 3 manchete(s).
```

Valores conferidos: **11** manchetes recebidas, **10** únicas (1 repetida
de propósito no exemplo), **3** links limpos de rastreadores, manchete do
dia de **14/12/2026 12:00 UTC** e cerca de **2 min** de leitura. Os dias
são agrupados em UTC, como as datas são guardadas.

![Gráfico de manchetes por categoria](assets/grafico.svg)

O gráfico acima é gerado pelo próprio código (`./bin/ara494 grafico`) e
conferido byte a byte nos testes e no CI.

## Como rodar

Requisito: **Node ≥ 22** (o TypeScript roda com o suporte nativo a tipos
apagáveis do Node — sem build e sem instalar nada).

```bash
./bin/ara494 demo        # demonstração offline
./bin/ara494 serve       # banca em http://127.0.0.1:4940/
./bin/ara494 help        # todos os comandos
```

Com `make`: `make demo`, `make serve`, `make test`, `make check`,
`make grafico`, `make assets` (regenera print/GIF; requer Pillow).

### Linha de comando

```bash
./bin/ara494 ler exemplo/jornal-da-praca.xml      # lê um feed de arquivo
./bin/ara494 analise exemplo/circuito-aberto.atom # só as estatísticas
./bin/ara494 guardar exemplo/jornal-da-praca.xml  # guarda na biblioteca local
./bin/ara494 manchetes --busca chuva              # pregão na biblioteca
./bin/ara494 manchetes --categoria Tecnologia --nao-lidas
./bin/ara494 buscar https://exemplo.com/feed.xml  # rede SÓ nesta URL, a seu pedido
./bin/ara494 grafico > assets/grafico.svg
```

Códigos de saída: `0` sucesso, `1` falha de leitura/busca, `2` uso errado.

### A banca na web

`./bin/ara494 serve` abre a banca **só em `127.0.0.1:4940`** — ninguém de
fora alcança. Se a biblioteca local estiver vazia, a banca abre com os
feeds de exemplo (sem gravar nada); ao importar ou marcar lidas, grava na
biblioteca local.

Na página você encontra o toldo listrado, as **pilhas de exemplares**
(clique numa pilha para filtrar por feed), a **edição do dia** com data,
manchete-mor em caixa-alta e colunas de notícias, o **pregão** de busca,
o carimbo de **Lida** e a mesa de **entrega de exemplares**: arquivo do
seu computador, XML colado ou URL — esta última só é buscada quando você
clica em “Buscar nesta URL”, e só aquela URL. Fontes do sistema, CSS
desenhado à mão, nenhum recurso externo: a página funciona offline.

### API JSON

| Método | Rota | O que faz |
| --- | --- | --- |
| GET | `/` | a banca (HTML) |
| GET | `/api/saude` | `{ ok, agente: 494, nome, porta: 4940 }` |
| GET | `/api/feeds` | pilhas da banca, com contagem de manchetes |
| GET | `/api/manchetes?q=&categoria=&feed=&naoLidas=1&limite=100` | edição filtrada |
| GET | `/api/estatisticas` | totais, por caderno, por dia, por feed |
| POST | `/api/importar` | `{ "xml": "…" }` importa um feed |
| POST | `/api/buscar` | `{ "url": "https://…" }` busca **só** esta URL |
| POST | `/api/lida` | `{ "id": "m…", "lida": true }` carimba a manchete |

Respostas: `200` sucesso, `400` pedido inválido (JSON quebrado, XML que
não é feed, `limite` fora de 1–500, URL não http/https), `404` rota ou
manchete inexistente, `405` método errado (com cabeçalho `Allow`).

```bash
curl 'http://127.0.0.1:4940/api/manchetes?q=chuva'
curl -X POST http://127.0.0.1:4940/api/importar \
  -H 'Content-Type: application/json' \
  -d '{"xml":"<rss version=\"2.0\"><channel><title>Meu jornal</title></channel></rss>"}'
```

## Privacidade, sem letra miúda

- Demo, testes, leitura de arquivo e a página da banca são **100% offline**.
- A **única** saída de rede é o comando `buscar <url>` (ou o botão
  equivalente na página): busca somente a URL que você indicar, com
  `User-Agent` honesto (`ARA494-LeitorRSS/1.0 (local)`), timeout de 15 s e
  limite de 2 MB. Nenhum outro endereço é contatado, nunca.
- Sem conta, sem telemetria, sem cookies, sem fontes ou CDN externos.
- Os links das manchetes são limpos de rastreadores antes de você clicar.

## Testes

```bash
node --test tests/*.test.ts   # ou: make test
```

A suíte cobre o parser RSS/Atom (CDATA, entidades, datas, XXE, limite de
tamanho), deduplicação, limpeza de links, busca sem acento, biblioteca
local (guardar/atualizar/lidas/JSON), a API completa (200/400/404/405,
importar, buscar simulado sem rede, marcar lida) e a CLI (demo
determinística rodada duas vezes, códigos de saída, gráfico idêntico ao
`assets/grafico.svg` publicado).

## Estrutura

```
ara494/
├── bin/ara494                  lançador (sh → node src/main.ts)
├── src/
│   ├── main.ts                 CLI: demo, serve, ler, guardar, buscar…
│   ├── feed.ts                 parser RSS/Atom, dedupe, busca, estatísticas
│   ├── biblioteca.ts           biblioteca local em JSON
│   ├── servidor.ts             servidor 127.0.0.1:4940 e API JSON
│   ├── pagina.ts               a banca de jornal (HTML/CSS/JS à mão)
│   ├── grafico.ts              SVG de manchetes por categoria
│   └── exemplo.ts              feeds de exemplo embutidos (demo offline)
├── exemplo/                    os mesmos feeds, para leitura por arquivo
├── tests/                      feed, biblioteca, servidor e CLI
├── tools/gerar_assets.py       print.png e demo.gif a partir da demo real
├── assets/                     logo.svg, grafico.svg, print.png, demo.gif
├── Makefile · package.json · CHANGELOG.md · LICENSE
└── .github/workflows/ci.yml    CI em ubuntu-24.04, Node 22
```

## Limitações honestas

- O parser é próprio e propositalmente enxuto: cobre RSS 2.0 e Atom do dia
  a dia, mas feeds com extensões exóticas (mídia, `media:content`, podcasts
  com enclosures) mostram só título, resumo, link e categorias.
- Não há atualização automática nem agendamento: a banca só busca quando
  você manda. É de propósito — privacidade primeiro.
- A busca por URL segue redirecionamentos do endereço indicado e aceita o
  que ele devolver como feed; confira a URL antes de mandar buscar.
- Datas sem fuso no feed são interpretadas como o Node as entende; o
  agrupamento “por dia” é em UTC.
- A biblioteca é um JSON único, sem trava de concorrência: não rode duas
  bancas gravando no mesmo arquivo ao mesmo tempo.
- Sem imagens dos feeds na página: a banca é tipográfica, como jornal
  impresso — e assim nenhum rastreador de imagem entra.

## Licença

MIT © 2026 allyxzs — veja [LICENSE](LICENSE).
