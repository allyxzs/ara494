# Registro de mudanças — ARA 494 Leitor RSS

## 1.0.0 — 2026-12-14

- Primeira edição da banca: leitor RSS 2.0 e Atom 100% local, em TypeScript
  sem dependências (Node ≥ 22, type stripping nativo).
- Importação por arquivo, XML colado e — só a pedido explícito — por URL.
- Biblioteca local em JSON (`ara494-biblioteca.json` ou `ARA494_DADOS`),
  com manchetes lidas preservadas entre atualizações do feed.
- Deduplicação por guid/link, busca sem acento, filtro por caderno e feed,
  links limpos de parâmetros de rastreio (utm_*, fbclid, gclid…).
- Interface-objeto: banca de jornal com toldo listrado, pilhas de exemplares,
  manchete em caixa-alta, data de edição e carimbo de “Lida”.
- API JSON em 127.0.0.1:4940 com 200/400/404/405; demo offline determinística
  com três feeds de exemplo (11 manchetes recebidas, 10 únicas).
- Recusa de feeds com entidades XML declaradas (XXE) e limite de 2 MB por feed.
