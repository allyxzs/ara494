import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { bibliotecaVazia, carregar, guardarFeed, marcarLida, salvar } from "../src/biblioteca.ts";
import { FEED_CIRCUITO, FEED_PRACA } from "../src/exemplo.ts";
import { juntarManchetes, lerFeed } from "../src/feed.ts";

test("guardar conta só manchetes novas e atualizar não duplica", () => {
  const biblioteca = bibliotecaVazia();
  assert.equal(guardarFeed(biblioteca, lerFeed(FEED_PRACA)), 4);
  assert.equal(guardarFeed(biblioteca, lerFeed(FEED_PRACA)), 0);
  assert.equal(guardarFeed(biblioteca, lerFeed(FEED_CIRCUITO)), 3);
  assert.equal(juntarManchetes(biblioteca.feeds).length, 7);
});

test("marcar lida sobrevive à atualização do mesmo feed", () => {
  const biblioteca = bibliotecaVazia();
  guardarFeed(biblioteca, lerFeed(FEED_PRACA));
  const [primeira] = juntarManchetes(biblioteca.feeds);
  assert.equal(marcarLida(biblioteca, primeira.id)?.lida, true);
  guardarFeed(biblioteca, lerFeed(FEED_PRACA));
  const deNovo = juntarManchetes(biblioteca.feeds).find((m) => m.id === primeira.id)!;
  assert.equal(deNovo.lida, true);
  assert.equal(marcarLida(biblioteca, "m00000000"), null);
});

test("salvar e carregar fazem a volta completa em JSON local", () => {
  const pasta = mkdtempSync(join(tmpdir(), "ara494-teste-"));
  try {
    const caminho = join(pasta, "sub", "biblioteca.json");
    const biblioteca = bibliotecaVazia();
    guardarFeed(biblioteca, lerFeed(FEED_CIRCUITO));
    salvar(caminho, biblioteca);
    const lida = carregar(caminho);
    assert.equal(lida.feeds.length, 1);
    assert.equal(lida.feeds[0].titulo, "Circuito Aberto");
    assert.equal(juntarManchetes(lida.feeds).length, 3);
    // Arquivo ausente = biblioteca vazia, sem erro.
    assert.deepEqual(carregar(join(pasta, "nao-existe.json")), { versao: 1, feeds: [] });
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
});
