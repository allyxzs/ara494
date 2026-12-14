import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test from "node:test";
import { bibliotecaVazia, guardarFeed } from "../src/biblioteca.ts";
import { FEED_CIENCIAS, FEED_PRACA } from "../src/exemplo.ts";
import { lerFeed } from "../src/feed.ts";
import { criarServidor } from "../src/servidor.ts";

async function comServidor(fn: (base: string) => Promise<void>): Promise<void> {
  const biblioteca = bibliotecaVazia();
  guardarFeed(biblioteca, lerFeed(FEED_PRACA));
  // buscarUrl injetado: teste de "buscar" sem tocar a rede.
  const servidor = criarServidor({
    biblioteca,
    buscarUrl: async (url) => {
      if (url.includes("ciencias")) return FEED_CIENCIAS;
      throw new Error("endereço fora do ar (simulado)");
    },
  });
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const porta = (servidor.address() as AddressInfo).port;
  try {
    await fn(`http://127.0.0.1:${porta}`);
  } finally {
    servidor.closeAllConnections();
    await new Promise<void>((resolve) => servidor.close(() => resolve()));
  }
}

test("GET / serve a banca e /api/saude responde 200", async () => {
  await comServidor(async (base) => {
    const pagina = await fetch(`${base}/`);
    assert.equal(pagina.status, 200);
    const html = await pagina.text();
    assert.match(html, /Banca do Leitor/);
    assert.match(html, /toldo/);
    assert.doesNotMatch(html, /https?:\/\/cdn|fonts\.googleapis/);

    const saude = await fetch(`${base}/api/saude`);
    assert.equal(saude.status, 200);
    assert.deepEqual(await saude.json(), { ok: true, agente: 494, nome: "Leitor RSS", porta: 4940 });
  });
});

test("feeds, manchetes com filtro e estatísticas", async () => {
  await comServidor(async (base) => {
    const feeds = await (await fetch(`${base}/api/feeds`)).json();
    assert.equal(feeds.feeds.length, 1);
    assert.equal(feeds.feeds[0].manchetes, 4);

    const todas = await (await fetch(`${base}/api/manchetes`)).json();
    assert.equal(todas.total, 4);
    const busca = await (await fetch(`${base}/api/manchetes?q=feira`)).json();
    assert.equal(busca.total, 1);
    const caderno = await (await fetch(`${base}/api/manchetes?categoria=Cidade`)).json();
    assert.equal(caderno.total, 3);

    const stats = await (await fetch(`${base}/api/estatisticas`)).json();
    assert.equal(stats.manchetes, 4);
    assert.equal(stats.linksLimpos, 2);
  });
});

test("400 em limite inválido, JSON quebrado e XML ruim", async () => {
  await comServidor(async (base) => {
    assert.equal((await fetch(`${base}/api/manchetes?limite=0`)).status, 400);
    assert.equal((await fetch(`${base}/api/manchetes?limite=abc`)).status, 400);
    assert.equal((await fetch(`${base}/api/manchetes?naoLidas=talvez`)).status, 400);

    const quebrado = await fetch(`${base}/api/importar`, { method: "POST", body: "{ops" });
    assert.equal(quebrado.status, 400);

    const semXml = await fetch(`${base}/api/importar`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
    });
    assert.equal(semXml.status, 400);

    const xmlRuim = await fetch(`${base}/api/importar`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ xml: "<html>não é feed</html>" }),
    });
    assert.equal(xmlRuim.status, 400);
  });
});

test("404 em rota desconhecida e manchete inexistente; 405 em método errado", async () => {
  await comServidor(async (base) => {
    assert.equal((await fetch(`${base}/api/nada`)).status, 404);
    const lida = await fetch(`${base}/api/lida`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: "m00000000" }),
    });
    assert.equal(lida.status, 404);

    const delete_ = await fetch(`${base}/api/feeds`, { method: "DELETE" });
    assert.equal(delete_.status, 405);
    assert.equal(delete_.headers.get("allow"), "GET");
    const getPost = await fetch(`${base}/api/importar`);
    assert.equal(getPost.status, 405);
    assert.equal(getPost.headers.get("allow"), "POST");
  });
});

test("importar, marcar lida e buscar (simulado) fecham o ciclo", async () => {
  await comServidor(async (base) => {
    const importado = await fetch(`${base}/api/importar`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ xml: FEED_CIENCIAS }),
    });
    assert.equal(importado.status, 200);
    assert.deepEqual(await importado.json(), { feed: "Caderno de Ciências", formato: "rss", novas: 3 });

    const manchetes = await (await fetch(`${base}/api/manchetes?limite=1`)).json();
    const id = manchetes.manchetes[0].id;
    const marcada = await fetch(`${base}/api/lida`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, lida: true }),
    });
    assert.deepEqual(await marcada.json(), { id, lida: true });
    const naoLidas = await (await fetch(`${base}/api/manchetes?naoLidas=1`)).json();
    assert.equal(naoLidas.total, 6);

    const buscado = await fetch(`${base}/api/buscar`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://ciencias.exemplo/feed.xml" }),
    });
    assert.equal(buscado.status, 200);
    assert.equal((await buscado.json()).novas, 0);

    const protocolo = await fetch(`${base}/api/buscar`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "file:///etc/passwd" }),
    });
    assert.equal(protocolo.status, 400);
  });
});
