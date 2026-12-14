import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  decodificarEntidades, estatisticas, filtrar, juntarManchetes, lerFeed,
  limparLink, normalizarData, textoPuro,
} from "../src/feed.ts";
import { FEEDS_EXEMPLO } from "../src/exemplo.ts";
import { gerarGrafico } from "../src/grafico.ts";

const feeds = FEEDS_EXEMPLO.map(({ xml }) => lerFeed(xml));

test("exemplo: 3 feeds, 11 recebidas, 10 únicas, 1 repetida", () => {
  assert.equal(feeds.length, 3);
  assert.deepEqual(feeds.map((f) => f.formato), ["rss", "atom", "rss"]);
  assert.equal(feeds.reduce((s, f) => s + f.manchetes.length, 0), 11);
  assert.equal(juntarManchetes(feeds).length, 10);
});

test("exemplo: valores-âncora das estatísticas", () => {
  const stats = estatisticas(feeds);
  assert.equal(stats.manchetes, 10);
  assert.equal(stats.linksLimpos, 3);
  assert.equal(stats.naoLidas, 10);
  assert.equal(stats.minutosDeLeitura, 2);
  assert.equal(stats.maisRecente, "2026-12-14T12:00:00.000Z");
  assert.equal(stats.maisAntiga, "2026-12-10T13:30:00.000Z");
  assert.deepEqual(stats.porDia, [
    { dia: "2026-12-10", total: 1 },
    { dia: "2026-12-11", total: 1 },
    { dia: "2026-12-12", total: 3 },
    { dia: "2026-12-13", total: 2 },
    { dia: "2026-12-14", total: 3 },
  ]);
  assert.equal(stats.porCategoria.find((c) => c.categoria === "Tecnologia")?.total, 3);
  assert.equal(stats.porCategoria.find((c) => c.categoria === "Cidade")?.total, 3);
});

test("manchete do dia é a mais recente (teclado, Atom)", () => {
  const [primeira] = juntarManchetes(feeds);
  assert.equal(primeira.titulo, "Teclado mecânico de código aberto chega à segunda edição");
  assert.equal(primeira.feed, "Circuito Aberto");
  assert.equal(primeira.autor, "Tomás Ribeiro");
});

test("arquivos de exemplo são idênticos aos feeds embutidos", () => {
  for (const { nome, xml } of FEEDS_EXEMPLO) {
    const doDisco = readFileSync(new URL(`../exemplo/${nome}`, import.meta.url), "utf8");
    assert.equal(doDisco, xml, nome);
  }
});

test("RSS: CDATA, HTML no resumo e entidades viram texto puro", () => {
  const feira = juntarManchetes(feeds).find((m) => m.titulo.startsWith("Feira livre"))!;
  assert.equal(feira.resumo, "Depois de dois meses de obra, as barracas voltam ao calçadão com 38 feirantes confirmados.");
  assert.equal(feira.link, "https://jornal-da-praca.exemplo/feira-livre");
  assert.match(feira.linkOriginal, /utm_source/);
});

test("limparLink tira rastreadores e preserva o resto", () => {
  assert.equal(
    limparLink("https://exemplo.com/a?utm_source=x&id=7&fbclid=y#topo"),
    "https://exemplo.com/a?id=7#topo");
  assert.equal(limparLink("não é url"), "não é url");
  assert.equal(limparLink("javascript:alert(1)"), "javascript:alert(1)");
});

test("entidades numéricas, hexadecimais e nomeadas", () => {
  assert.equal(decodificarEntidades("pra&#231;a &#xE7; &amp; caf&eacute;".replace("&eacute;", "é")), "praça ç & café");
  assert.equal(textoPuro("<p>Um <b>dois</b></p><script>alert(1)</script> três"), "Um dois três");
});

test("datas RFC 822 e ISO normalizam; inválida vira vazia", () => {
  assert.equal(normalizarData("Mon, 14 Dec 2026 07:30:00 -0300"), "2026-12-14T10:30:00.000Z");
  assert.equal(normalizarData("2026-12-14T09:00:00-03:00"), "2026-12-14T12:00:00.000Z");
  assert.equal(normalizarData("amanhã de manhã"), "");
  assert.equal(normalizarData(""), "");
});

test("Atom: link alternate vence o self; categoria vem do term", () => {
  const circuito = feeds[1];
  assert.equal(circuito.link, "https://circuito-aberto.exemplo/");
  assert.deepEqual(circuito.manchetes[0].categorias, ["Hardware", "Tecnologia"]);
});

test("busca ignora acento e caixa; categoria e feed filtram", () => {
  const todas = juntarManchetes(feeds);
  assert.equal(filtrar(todas, { busca: "CHUVA" }).length, 2);
  assert.equal(filtrar(todas, { busca: "copias seguranca" }).length, 1);
  assert.equal(filtrar(todas, { categoria: "tecnologia" }).length, 3);
  assert.equal(filtrar(todas, { feed: "jornal da praca" }).length, 4);
  assert.equal(filtrar(todas, { busca: "xilofone" }).length, 0);
});

test("feed inválido, vazio, grande ou com XXE é recusado", () => {
  assert.throws(() => lerFeed(""), /vazio/);
  assert.throws(() => lerFeed("<html><body>oi</body></html>"), /não reconhecido/);
  assert.throws(
    () => lerFeed('<?xml version="1.0"?><!DOCTYPE rss [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><rss><channel><title>&xxe;</title></channel></rss>'),
    /XXE/);
  assert.throws(() => lerFeed(`<rss>${"x".repeat(2_000_001)}</rss>`), /grande demais/);
});

test("item sem título, data ou guid ainda entra na banca", () => {
  const feed = lerFeed(`<rss version="2.0"><channel><title>Miúdo</title>
    <item><link>https://exemplo.com/nota</link><description>Só o resumo.</description></item>
  </channel></rss>`);
  assert.equal(feed.manchetes[0].titulo, "(sem título)");
  assert.equal(feed.manchetes[0].publicado, "");
  assert.ok(feed.manchetes[0].id.startsWith("m"));
});

test("gráfico é determinístico e bate com o arquivo publicado", () => {
  const svg = gerarGrafico(feeds);
  assert.equal(svg, gerarGrafico(feeds));
  const publicado = readFileSync(new URL("../assets/grafico.svg", import.meta.url), "utf8");
  assert.equal(svg, publicado);
  assert.match(svg, /MANCHETES POR CATEGORIA/);
  assert.match(svg, /10 manchetes únicas de 3 feeds/);
});
