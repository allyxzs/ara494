#!/usr/bin/env node
// ARA 494 Leitor RSS — CLI da banca.
// Demo e testes 100% offline; rede só no comando `buscar <url>`,
// e só para a URL que a pessoa indicar.

import { readFileSync } from "node:fs";
import { FEEDS_EXEMPLO } from "./exemplo.ts";
import {
  estatisticas, filtrar, juntarManchetes, lerFeed,
  type Feed, type Manchete,
} from "./feed.ts";
import { caminhoPadrao, carregar, guardarFeed, salvar, type Biblioteca } from "./biblioteca.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA, HOST } from "./servidor.ts";

export const VERSAO = "1.0.0";

export function feedsExemplo(): Feed[] {
  return FEEDS_EXEMPLO.map(({ xml }) => lerFeed(xml));
}

function dataBr(iso: string): string {
  if (!iso) return "sem data";
  const d = new Date(iso);
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${d.getUTCFullYear()} ${hh}:${mi} UTC`;
}

function imprimirManchetes(manchetes: Manchete[], limite = 10): void {
  for (const m of manchetes.slice(0, limite)) {
    console.log(`  ${dataBr(m.publicado)} · ${m.feed}`);
    console.log(`    ${m.titulo.toUpperCase()}`);
    if (m.resumo) console.log(`    ${m.resumo}`);
    console.log(`    [${m.categorias.join(", ") || "geral"}] ${m.link}`);
  }
  if (manchetes.length > limite) {
    console.log(`  … e mais ${manchetes.length - limite} manchetes.`);
  }
}

function imprimirResumo(feeds: Feed[]): void {
  const stats = estatisticas(feeds);
  const bruto = feeds.reduce((soma, f) => soma + f.manchetes.length, 0);
  console.log(`Feeds na banca: ${stats.feeds} (${feeds.map((f) => `${f.titulo} [${f.formato}]`).join("; ")})`);
  console.log(`Manchetes recebidas: ${bruto} · únicas: ${stats.manchetes} · repetidas descartadas: ${bruto - stats.manchetes}`);
  console.log(`Links limpos de rastreadores: ${stats.linksLimpos}`);
  console.log(`Não lidas: ${stats.naoLidas} · tempo de leitura estimado: ${stats.minutosDeLeitura} min`);
  console.log(`Edição de ${dataBr(stats.maisAntiga)} a ${dataBr(stats.maisRecente)}`);
  console.log("Por caderno: " + stats.porCategoria.map((c) => `${c.categoria} ${c.total}`).join(" · "));
  console.log("Por dia: " + stats.porDia.map((d) => `${d.dia} ${d.total}`).join(" · "));
}

export function demo(): void {
  const feeds = feedsExemplo();
  const manchetes = juntarManchetes(feeds);
  console.log("ARA 494 · LEITOR RSS — banca do leitor (demonstração offline)");
  console.log("Sua banca de jornal particular: manchetes sem rastreador, guardadas na sua máquina.");
  console.log("");
  imprimirResumo(feeds);
  console.log("");
  console.log("MANCHETE DO DIA");
  const mor = manchetes[0];
  console.log(`  ${mor.titulo.toUpperCase()}`);
  console.log(`  ${mor.resumo}`);
  console.log("");
  console.log("EDIÇÃO COMPLETA (mais recentes primeiro)");
  imprimirManchetes(manchetes, manchetes.length);
  console.log("");
  const achadas = filtrar(manchetes, { busca: "chuva" });
  console.log(`Pregão por "chuva": ${achadas.length} manchete(s) — ${achadas.map((m) => m.titulo).join("; ")}`);
  const tecnologia = filtrar(manchetes, { categoria: "Tecnologia" });
  console.log(`Caderno Tecnologia: ${tecnologia.length} manchete(s).`);
  console.log("");
  console.log(`Banca aberta em http://${HOST}:${PORTA}/ com o comando: ara494 serve`);
}

const AJUDA = `ARA 494 · Leitor RSS ${VERSAO}
Sua banca de jornal particular: manchetes sem rastreador, guardadas na sua máquina.

Uso:
  ara494 demo                      demonstração offline com feeds de exemplo
  ara494 serve                     abre a banca em http://${HOST}:${PORTA}/
  ara494 ler <arquivo.xml>         lê um feed RSS/Atom de arquivo e mostra as manchetes
  ara494 analise <arquivo.xml>     estatísticas de um feed de arquivo
  ara494 guardar <arquivo.xml>     guarda o feed na biblioteca local (JSON)
  ara494 buscar <url>              busca o feed SÓ da URL indicada e guarda na biblioteca
  ara494 manchetes [--busca termo] [--categoria nome] [--nao-lidas]
                                   lista as manchetes da biblioteca local
  ara494 grafico                   imprime o SVG de manchetes por categoria (exemplo)
  ara494 help                      esta ajuda
  ara494 --version                 versão

Biblioteca local: ara494-biblioteca.json na pasta atual
(ou o caminho da variável ARA494_DADOS). Sem conta, sem nuvem:
a rede só é usada no comando buscar, para a URL que você indicar.`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

async function principal(argv: string[]): Promise<number> {
  const [comando, ...resto] = argv;
  switch (comando) {
    case undefined:
    case "demo":
      demo();
      return 0;
    case "help":
    case "--help":
    case "-h":
      console.log(AJUDA);
      return 0;
    case "--version":
    case "-v":
    case "version":
      console.log(`ara494 ${VERSAO}`);
      return 0;
    case "grafico":
      process.stdout.write(gerarGrafico(feedsExemplo()));
      return 0;
    case "serve": {
      const caminho = caminhoPadrao();
      const biblioteca = carregar(caminho);
      if (biblioteca.feeds.length === 0) {
        biblioteca.feeds = feedsExemplo();
        console.log("Biblioteca vazia: a banca abre com os feeds de exemplo (nada foi gravado).");
      } else {
        console.log(`Biblioteca local: ${caminho} (${biblioteca.feeds.length} feeds)`);
      }
      servir(biblioteca, (b: Biblioteca) => {
        try { salvar(caminho, b); } catch { /* banca segue aberta mesmo sem gravar */ }
      });
      return 0;
    }
    case "ler":
    case "scan":
    case "analise": {
      const arquivo = resto[0];
      if (!arquivo) {
        console.error(`uso: ara494 ${comando} <arquivo.xml>`);
        return 2;
      }
      let feed: Feed;
      try {
        feed = lerFeed(readFileSync(arquivo, "utf8"));
      } catch (e) {
        console.error(`não consegui ler ${arquivo}: ${(e as Error).message}`);
        return 1;
      }
      console.log(`${feed.titulo} [${feed.formato}] — ${feed.descricao}`);
      imprimirResumo([feed]);
      if (comando !== "analise") {
        console.log("");
        imprimirManchetes(juntarManchetes([feed]), 20);
      }
      return 0;
    }
    case "guardar": {
      const arquivo = resto[0];
      if (!arquivo) {
        console.error("uso: ara494 guardar <arquivo.xml>");
        return 2;
      }
      try {
        const feed = lerFeed(readFileSync(arquivo, "utf8"));
        const caminho = caminhoPadrao();
        const biblioteca = carregar(caminho);
        const novas = guardarFeed(biblioteca, feed);
        salvar(caminho, biblioteca);
        console.log(`Guardado: ${feed.titulo} — ${novas} manchete(s) nova(s) em ${caminho}`);
        return 0;
      } catch (e) {
        console.error(`não consegui guardar: ${(e as Error).message}`);
        return 1;
      }
    }
    case "buscar": {
      const url = resto[0];
      if (!url) {
        console.error("uso: ara494 buscar <url>  (busca só desta URL, a seu pedido)");
        return 2;
      }
      let destino: URL;
      try {
        destino = new URL(url);
        if (destino.protocol !== "http:" && destino.protocol !== "https:") throw new Error("protocolo");
      } catch {
        console.error(`URL inválida (esperava http:// ou https://): ${url}`);
        return 2;
      }
      try {
        console.log(`Buscando só de ${destino.toString()} …`);
        const resposta = await fetch(destino, {
          headers: { "User-Agent": "ARA494-LeitorRSS/1.0 (local)" },
          signal: AbortSignal.timeout(15_000),
        });
        if (!resposta.ok) throw new Error(`o endereço respondeu HTTP ${resposta.status}`);
        const feed = lerFeed(await resposta.text());
        const caminho = caminhoPadrao();
        const biblioteca = carregar(caminho);
        const novas = guardarFeed(biblioteca, feed);
        salvar(caminho, biblioteca);
        console.log(`Guardado: ${feed.titulo} — ${novas} manchete(s) nova(s) em ${caminho}`);
        return 0;
      } catch (e) {
        console.error(`não consegui buscar: ${(e as Error).message}`);
        return 1;
      }
    }
    case "manchetes": {
      const caminho = caminhoPadrao();
      const biblioteca = carregar(caminho);
      if (biblioteca.feeds.length === 0) {
        console.log(`Biblioteca vazia (${caminho}). Guarde um feed com: ara494 guardar exemplo/jornal-da-praca.xml`);
        return 0;
      }
      const achadas = filtrar(juntarManchetes(biblioteca.feeds), {
        busca: opcao(resto, "--busca"),
        categoria: opcao(resto, "--categoria"),
        somenteNaoLidas: resto.includes("--nao-lidas"),
      });
      console.log(`${achadas.length} manchete(s) na biblioteca:`);
      imprimirManchetes(achadas, 30);
      return 0;
    }
    default:
      console.error(`comando desconhecido: ${comando}\n\n${AJUDA}`);
      return 2;
  }
}

const executadoDireto = process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop() ?? "");
if (executadoDireto) {
  principal(process.argv.slice(2)).then((codigo) => {
    if (codigo !== 0) process.exitCode = codigo;
  });
}
