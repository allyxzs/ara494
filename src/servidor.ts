// Servidor local da banca: só 127.0.0.1:4940, API JSON com
// 200/400/404/405. A única saída de rede é POST /api/buscar, e só
// para a URL que a pessoa digitar e mandar buscar.

import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { guardarFeed, marcarLida, type Biblioteca } from "./biblioteca.ts";
import { estatisticas, filtrar, juntarManchetes, lerFeed, LIMITE_XML } from "./feed.ts";
import { pagina } from "./pagina.ts";

export const PORTA = 4940;
export const HOST = "127.0.0.1";

function responderJson(res: ServerResponse, status: number, corpo: unknown): void {
  const texto = JSON.stringify(corpo);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(texto),
    "Cache-Control": "no-store",
  });
  res.end(texto);
}

function erro(res: ServerResponse, status: number, mensagem: string): void {
  responderJson(res, status, { erro: mensagem });
}

async function lerCorpo(req: IncomingMessage): Promise<string> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    total += (pedaco as Buffer).length;
    if (total > LIMITE_XML + 65_536) throw new Error("corpo grande demais");
    pedacos.push(pedaco as Buffer);
  }
  return Buffer.concat(pedacos).toString("utf8");
}

async function lerJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const bruto = await lerCorpo(req);
  if (!bruto.trim()) return {};
  const dados = JSON.parse(bruto) as unknown;
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
    throw new Error("esperava um objeto JSON");
  }
  return dados as Record<string, unknown>;
}

export interface OpcoesServidor {
  biblioteca: Biblioteca;
  aoMudar?: (biblioteca: Biblioteca) => void;
  buscarUrl?: (url: string) => Promise<string>;
}

async function buscarDeVerdade(url: string): Promise<string> {
  const resposta = await fetch(url, {
    headers: { "User-Agent": "ARA494-LeitorRSS/1.0 (local)", Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
    signal: AbortSignal.timeout(15_000),
    redirect: "follow",
  });
  if (!resposta.ok) throw new Error(`o endereço respondeu HTTP ${resposta.status}`);
  const texto = await resposta.text();
  if (texto.length > LIMITE_XML) throw new Error("feed grande demais");
  return texto;
}

export function criarServidor(opcoes: OpcoesServidor): Server {
  const { biblioteca } = opcoes;
  const buscarUrl = opcoes.buscarUrl ?? buscarDeVerdade;
  const mudou = () => { if (opcoes.aoMudar) opcoes.aoMudar(biblioteca); };

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", `http://${HOST}:${PORTA}`);
      const caminho = url.pathname;
      const metodo = (req.method ?? "GET").toUpperCase();

      const rotasGet = ["/", "/api/saude", "/api/feeds", "/api/manchetes", "/api/estatisticas"];
      const rotasPost = ["/api/importar", "/api/buscar", "/api/lida"];
      if (!rotasGet.includes(caminho) && !rotasPost.includes(caminho)) {
        return erro(res, 404, `rota não encontrada: ${caminho}`);
      }
      if (rotasGet.includes(caminho) && metodo !== "GET") {
        res.setHeader("Allow", "GET");
        return erro(res, 405, `método ${metodo} não permitido em ${caminho}; use GET`);
      }
      if (rotasPost.includes(caminho) && metodo !== "POST") {
        res.setHeader("Allow", "POST");
        return erro(res, 405, `método ${metodo} não permitido em ${caminho}; use POST`);
      }

      if (caminho === "/") {
        const html = pagina();
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Length": Buffer.byteLength(html),
          "Cache-Control": "no-store",
        });
        return res.end(html);
      }

      if (caminho === "/api/saude") {
        return responderJson(res, 200, { ok: true, agente: 494, nome: "Leitor RSS", porta: PORTA });
      }

      if (caminho === "/api/feeds") {
        return responderJson(res, 200, {
          feeds: biblioteca.feeds.map((f) => ({
            titulo: f.titulo, link: f.link, descricao: f.descricao,
            formato: f.formato, manchetes: juntarManchetes([f]).length,
          })),
        });
      }

      if (caminho === "/api/estatisticas") {
        return responderJson(res, 200, estatisticas(biblioteca.feeds));
      }

      if (caminho === "/api/manchetes") {
        const limiteBruto = url.searchParams.get("limite");
        let limite = 100;
        if (limiteBruto !== null) {
          limite = Number(limiteBruto);
          if (!Number.isInteger(limite) || limite < 1 || limite > 500) {
            return erro(res, 400, "limite deve ser um inteiro entre 1 e 500");
          }
        }
        const naoLidas = url.searchParams.get("naoLidas");
        if (naoLidas !== null && naoLidas !== "1" && naoLidas !== "0") {
          return erro(res, 400, "naoLidas deve ser 1 ou 0");
        }
        const todas = filtrar(juntarManchetes(biblioteca.feeds), {
          busca: url.searchParams.get("q") ?? undefined,
          categoria: url.searchParams.get("categoria") ?? undefined,
          feed: url.searchParams.get("feed") ?? undefined,
          somenteNaoLidas: naoLidas === "1",
        });
        return responderJson(res, 200, {
          total: todas.length,
          manchetes: todas.slice(0, limite),
        });
      }

      // Daqui para baixo, só POST.
      let corpo: Record<string, unknown>;
      try {
        corpo = await lerJson(req);
      } catch (e) {
        return erro(res, 400, `JSON inválido: ${(e as Error).message}`);
      }

      if (caminho === "/api/importar") {
        if (typeof corpo.xml !== "string" || !corpo.xml.trim()) {
          return erro(res, 400, 'campo "xml" é obrigatório (texto do feed RSS/Atom)');
        }
        try {
          const feed = lerFeed(corpo.xml);
          const novas = guardarFeed(biblioteca, feed);
          mudou();
          return responderJson(res, 200, { feed: feed.titulo, formato: feed.formato, novas });
        } catch (e) {
          return erro(res, 400, (e as Error).message);
        }
      }

      if (caminho === "/api/buscar") {
        if (typeof corpo.url !== "string" || !corpo.url.trim()) {
          return erro(res, 400, 'campo "url" é obrigatório');
        }
        let destino: URL;
        try {
          destino = new URL(corpo.url.trim());
        } catch {
          return erro(res, 400, "url inválida");
        }
        if (destino.protocol !== "http:" && destino.protocol !== "https:") {
          return erro(res, 400, "só busco endereços http:// ou https://");
        }
        try {
          const xml = await buscarUrl(destino.toString());
          const feed = lerFeed(xml);
          const novas = guardarFeed(biblioteca, feed);
          mudou();
          return responderJson(res, 200, { feed: feed.titulo, formato: feed.formato, novas });
        } catch (e) {
          return erro(res, 400, `não consegui buscar o feed: ${(e as Error).message}`);
        }
      }

      if (caminho === "/api/lida") {
        if (typeof corpo.id !== "string" || !corpo.id) {
          return erro(res, 400, 'campo "id" é obrigatório');
        }
        if (corpo.lida !== undefined && typeof corpo.lida !== "boolean") {
          return erro(res, 400, 'campo "lida" deve ser true ou false');
        }
        const manchete = marcarLida(biblioteca, corpo.id, corpo.lida !== false);
        if (!manchete) return erro(res, 404, `manchete não encontrada: ${corpo.id}`);
        mudou();
        return responderJson(res, 200, { id: manchete.id, lida: manchete.lida });
      }

      return erro(res, 404, `rota não encontrada: ${caminho}`);
    } catch (e) {
      return erro(res, 400, (e as Error).message);
    }
  });
}

export function servir(biblioteca: Biblioteca, aoMudar?: (b: Biblioteca) => void): Server {
  const servidor = criarServidor({ biblioteca, aoMudar });
  servidor.listen(PORTA, HOST, () => {
    console.log(`ARA 494 Leitor RSS — banca aberta em http://${HOST}:${PORTA}/ (Ctrl+C fecha a banca)`);
  });
  return servidor;
}
