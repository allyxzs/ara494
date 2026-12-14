// Biblioteca local da banca: um único arquivo JSON na máquina do usuário.
// Sem conta, sem nuvem, sem sincronização — o arquivo é seu.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { juntarManchetes, type Feed, type Manchete } from "./feed.ts";

export interface Biblioteca {
  versao: 1;
  feeds: Feed[];
}

export function caminhoPadrao(): string {
  return process.env.ARA494_DADOS
    ? resolve(process.env.ARA494_DADOS)
    : resolve(process.cwd(), "ara494-biblioteca.json");
}

export function bibliotecaVazia(): Biblioteca {
  return { versao: 1, feeds: [] };
}

export function carregar(caminho: string): Biblioteca {
  if (!existsSync(caminho)) return bibliotecaVazia();
  const bruto = readFileSync(caminho, "utf8");
  let dados: unknown;
  try {
    dados = JSON.parse(bruto);
  } catch {
    throw new Error(`biblioteca ilegível (JSON inválido): ${caminho}`);
  }
  const obj = dados as Partial<Biblioteca>;
  if (!obj || !Array.isArray(obj.feeds)) {
    throw new Error(`biblioteca em formato inesperado: ${caminho}`);
  }
  return { versao: 1, feeds: obj.feeds as Feed[] };
}

export function salvar(caminho: string, biblioteca: Biblioteca): void {
  mkdirSync(dirname(caminho), { recursive: true });
  writeFileSync(caminho, `${JSON.stringify(biblioteca, null, 2)}\n`, "utf8");
}

/**
 * Acrescenta (ou atualiza) um feed na biblioteca, casando pelo título.
 * Manchetes já marcadas como lidas continuam lidas. Devolve quantas
 * manchetes novas entraram.
 */
export function guardarFeed(biblioteca: Biblioteca, feed: Feed): number {
  const antes = new Set(juntarManchetes(biblioteca.feeds).map((m) => m.id));
  const lidas = new Set(
    biblioteca.feeds.flatMap((f) => f.manchetes.filter((m) => m.lida).map((m) => m.id)));
  const copia: Feed = {
    ...feed,
    manchetes: feed.manchetes.map((m) => ({ ...m, lida: m.lida || lidas.has(m.id) })),
  };
  const indice = biblioteca.feeds.findIndex(
    (f) => f.titulo.toLowerCase() === feed.titulo.toLowerCase());
  if (indice >= 0) biblioteca.feeds[indice] = copia;
  else biblioteca.feeds.push(copia);
  const depois = juntarManchetes(biblioteca.feeds);
  return depois.filter((m) => !antes.has(m.id)).length;
}

export function marcarLida(biblioteca: Biblioteca, id: string, lida = true): Manchete | null {
  let achada: Manchete | null = null;
  for (const feed of biblioteca.feeds) {
    for (const manchete of feed.manchetes) {
      if (manchete.id === id) {
        manchete.lida = lida;
        achada = manchete;
      }
    }
  }
  return achada;
}
