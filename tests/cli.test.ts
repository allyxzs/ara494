import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const raiz = new URL("..", import.meta.url).pathname;
const bin = join(raiz, "bin", "ara494");

function rodar(args: string[], env: Record<string, string> = {}): { saida: string; codigo: number } {
  const resultado = spawnSync(bin, args, {
    cwd: raiz, encoding: "utf8", env: { ...process.env, ...env },
  });
  return { saida: `${resultado.stdout}${resultado.stderr}`, codigo: resultado.status ?? 1 };
}

test("demo é determinística e traz os valores-âncora", () => {
  const a = rodar(["demo"]);
  const b = rodar(["demo"]);
  assert.equal(a.codigo, 0);
  assert.equal(a.saida, b.saida);
  assert.match(a.saida, /Manchetes recebidas: 11 · únicas: 10 · repetidas descartadas: 1/);
  assert.match(a.saida, /Links limpos de rastreadores: 3/);
  assert.match(a.saida, /Pregão por "chuva": 2 manchete\(s\)/);
  assert.match(a.saida, /127\.0\.0\.1:4940/);
});

test("help, --version e comando desconhecido", () => {
  assert.match(rodar(["help"]).saida, /ara494 buscar <url>/);
  assert.equal(rodar(["--version"]).saida.trim(), "ara494 1.0.0");
  assert.equal(rodar(["xilofone"]).codigo, 2);
  assert.equal(rodar(["ler"]).codigo, 2);
  assert.equal(rodar(["ler", "nao-existe-494.xml"]).codigo, 1);
  assert.equal(rodar(["buscar", "ftp://exemplo.com/feed"]).codigo, 2);
});

test("ler e analise um arquivo de exemplo", () => {
  const leitura = rodar(["ler", "exemplo/circuito-aberto.atom"]);
  assert.equal(leitura.codigo, 0);
  assert.match(leitura.saida, /Circuito Aberto \[atom\]/);
  assert.match(leitura.saida, /TECLADO MECÂNICO/);
  const analise = rodar(["analise", "exemplo/jornal-da-praca.xml"]);
  assert.match(analise.saida, /únicas: 4/);
});

test("guardar e manchetes usam a biblioteca local indicada", () => {
  const pasta = mkdtempSync(join(tmpdir(), "ara494-cli-"));
  try {
    const dados = join(pasta, "biblioteca.json");
    const guardado = rodar(["guardar", "exemplo/jornal-da-praca.xml"], { ARA494_DADOS: dados });
    assert.equal(guardado.codigo, 0);
    assert.match(guardado.saida, /4 manchete\(s\) nova\(s\)/);
    const lista = rodar(["manchetes", "--busca", "feira"], { ARA494_DADOS: dados });
    assert.match(lista.saida, /1 manchete\(s\)/);
    const vazio = rodar(["manchetes"], { ARA494_DADOS: join(pasta, "vazia.json") });
    assert.match(vazio.saida, /Biblioteca vazia/);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
});

test("grafico da CLI é idêntico ao assets/grafico.svg", () => {
  const svg = execFileSync(bin, ["grafico"], { cwd: raiz, encoding: "utf8" });
  const publicado = execFileSync("cat", [join(raiz, "assets", "grafico.svg")], { encoding: "utf8" });
  assert.equal(svg, publicado);
});
