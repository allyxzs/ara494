// ARA 494 Leitor RSS — núcleo: leitura de RSS 2.0 e Atom sem dependências.
//
// O XML é interpretado à mão, só com a biblioteca padrão: nada de parser
// externo, nada de rede. Entidades externas (XXE) são recusadas de cara,
// HTML dos resumos vira texto puro e parâmetros de rastreio saem dos links.

export interface Manchete {
  id: string;
  titulo: string;
  link: string;
  linkOriginal: string;
  publicado: string; // ISO 8601, ou "" quando o feed não informa data
  resumo: string;
  autor: string;
  categorias: string[];
  feed: string;
  lida: boolean;
}

export interface Feed {
  titulo: string;
  link: string;
  descricao: string;
  formato: "rss" | "atom";
  manchetes: Manchete[];
}

export interface Estatisticas {
  feeds: number;
  manchetes: number;
  lidas: number;
  naoLidas: number;
  linksLimpos: number;
  porCategoria: { categoria: string; total: number }[];
  porDia: { dia: string; total: number }[];
  porFeed: { feed: string; total: number }[];
  maisRecente: string;
  maisAntiga: string;
  minutosDeLeitura: number;
}

export const LIMITE_XML = 2_000_000; // 2 MB por feed importado

const RASTREADORES = new Set([
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
  "utm_id", "fbclid", "gclid", "dclid", "msclkid", "mc_cid", "mc_eid",
  "igshid", "_ga", "yclid", "rb_clickid",
]);

/** Remove parâmetros de rastreio conhecidos de um link. */
export function limparLink(bruto: string): string {
  const texto = bruto.trim();
  try {
    const url = new URL(texto);
    if (url.protocol !== "http:" && url.protocol !== "https:") return texto;
    for (const chave of [...url.searchParams.keys()]) {
      if (RASTREADORES.has(chave.toLowerCase())) url.searchParams.delete(chave);
    }
    return url.toString();
  } catch {
    return texto;
  }
}

/** Decodifica entidades XML/HTML comuns, numéricas e hexadecimais. */
export function decodificarEntidades(texto: string): string {
  return texto
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => seguro(String.fromCodePoint(parseInt(h, 16))))
    .replace(/&#(\d+);/g, (_, d) => seguro(String.fromCodePoint(Number(d))))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function seguro(s: string): string {
  return s;
}

/** HTML de resumo vira texto puro, com espaços normalizados. */
export function textoPuro(bruto: string): string {
  const semTags = bruto
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  return decodificarEntidades(semTags).replace(/\s+/g, " ").trim();
}

function semCdata(texto: string): string {
  return texto.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
}

/** Conteúdo textual da primeira tag `nome` dentro de `trecho` (ou ""). */
function tag(trecho: string, nome: string): string {
  const escapado = nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<${escapado}(?:\\s[^>]*)?>([\\s\\S]*?)</${escapado}>`, "i");
  const m = trecho.match(re);
  return m ? textoPuro(semCdata(m[1])) : "";
}

/** Como `tag`, mas preserva o miolo cru (para resumos com HTML). */
function tagCrua(trecho: string, nome: string): string {
  const escapado = nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<${escapado}(?:\\s[^>]*)?>([\\s\\S]*?)</${escapado}>`, "i");
  const m = trecho.match(re);
  return m ? semCdata(m[1]).trim() : "";
}

function todasTags(trecho: string, nome: string): string[] {
  const escapado = nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<${escapado}(?:\\s[^>]*)?>([\\s\\S]*?)</${escapado}>`, "gi");
  const saida: string[] = [];
  for (const m of trecho.matchAll(re)) {
    const valor = textoPuro(semCdata(m[1]));
    if (valor) saida.push(valor);
  }
  return saida;
}

function atributo(abertura: string, nome: string): string {
  const re = new RegExp(`${nome}\\s*=\\s*"([^"]*)"|${nome}\\s*=\\s*'([^']*)'`, "i");
  const m = abertura.match(re);
  return m ? decodificarEntidades(m[1] ?? m[2] ?? "") : "";
}

/** Datas RFC 822 (RSS) e ISO 8601 (Atom) viram ISO; inválida vira "". */
export function normalizarData(bruta: string): string {
  const texto = bruta.trim();
  if (!texto) return "";
  const instante = Date.parse(texto);
  if (Number.isNaN(instante)) return "";
  return new Date(instante).toISOString();
}

function blocos(xml: string, nome: string): string[] {
  const re = new RegExp(`<${nome}(?:\\s[^>]*)?>([\\s\\S]*?)</${nome}>`, "gi");
  return [...xml.matchAll(re)].map((m) => m[1]);
}

/** Identificador estável de uma manchete: guid, senão link, senão título+data. */
export function idDaManchete(guid: string, link: string, titulo: string, publicado: string): string {
  const base = guid || link || `${titulo}|${publicado}`;
  let h = 5381;
  for (let i = 0; i < base.length; i++) h = ((h << 5) + h + base.charCodeAt(i)) >>> 0;
  return `m${h.toString(16).padStart(8, "0")}`;
}

function montarManchete(parcial: {
  guid: string; titulo: string; link: string; publicado: string;
  resumo: string; autor: string; categorias: string[]; feed: string;
}): Manchete {
  const link = limparLink(parcial.link);
  return {
    id: idDaManchete(parcial.guid, link, parcial.titulo, parcial.publicado),
    titulo: parcial.titulo || "(sem título)",
    link,
    linkOriginal: parcial.link.trim(),
    publicado: parcial.publicado,
    resumo: parcial.resumo,
    autor: parcial.autor,
    categorias: [...new Set(parcial.categorias)].sort((a, b) => a.localeCompare(b, "pt-BR")),
    feed: parcial.feed,
    lida: false,
  };
}

function lerRss(xml: string): Feed {
  const canal = blocos(xml, "channel")[0] ?? xml;
  // O cabeçalho do canal é o que vem antes do primeiro <item>.
  const cabecalho = canal.split(/<item(?:\s[^>]*)?>/i)[0];
  const titulo = tag(cabecalho, "title") || "(feed sem título)";
  const manchetes = blocos(xml, "item").map((item) => montarManchete({
    guid: tag(item, "guid"),
    titulo: tag(item, "title"),
    link: tag(item, "link"),
    publicado: normalizarData(tag(item, "pubDate") || tag(item, "dc:date") || tag(item, "date")),
    resumo: textoPuro(tagCrua(item, "description") || tagCrua(item, "content:encoded")),
    autor: tag(item, "author") || tag(item, "dc:creator"),
    categorias: todasTags(item, "category"),
    feed: titulo,
  }));
  return {
    titulo,
    link: limparLink(tag(cabecalho, "link")),
    descricao: tag(cabecalho, "description"),
    formato: "rss",
    manchetes,
  };
}

function linkAtom(trecho: string): string {
  const aberturas = [...trecho.matchAll(/<link\b[^>]*\/?>/gi)].map((m) => m[0]);
  let reserva = "";
  for (const abertura of aberturas) {
    const href = atributo(abertura, "href");
    if (!href) continue;
    const rel = atributo(abertura, "rel").toLowerCase();
    if (rel === "" || rel === "alternate") return href;
    if (!reserva) reserva = href;
  }
  return reserva || tag(trecho, "link");
}

function lerAtom(xml: string): Feed {
  const cabecalho = xml.split(/<entry(?:\s[^>]*)?>/i)[0];
  const titulo = tag(cabecalho, "title") || "(feed sem título)";
  const manchetes = blocos(xml, "entry").map((entrada) => {
    const autorBloco = blocos(entrada, "author")[0] ?? "";
    const categorias = [...entrada.matchAll(/<category\b[^>]*\/?>/gi)]
      .map((m) => atributo(m[0], "term") || atributo(m[0], "label"))
      .filter(Boolean);
    return montarManchete({
      guid: tag(entrada, "id"),
      titulo: tag(entrada, "title"),
      link: linkAtom(entrada),
      publicado: normalizarData(tag(entrada, "published") || tag(entrada, "updated")),
      resumo: textoPuro(tagCrua(entrada, "summary") || tagCrua(entrada, "content")),
      autor: tag(autorBloco, "name") || tag(entrada, "author"),
      categorias,
      feed: titulo,
    });
  });
  return {
    titulo,
    link: limparLink(linkAtom(cabecalho)),
    descricao: tag(cabecalho, "subtitle"),
    formato: "atom",
    manchetes,
  };
}

/**
 * Interpreta um feed RSS 2.0 ou Atom a partir do texto XML.
 * Lança Error com mensagem em português quando o conteúdo não serve.
 */
export function lerFeed(xmlBruto: string): Feed {
  if (typeof xmlBruto !== "string" || !xmlBruto.trim()) {
    throw new Error("feed vazio: nenhum XML para ler");
  }
  if (xmlBruto.length > LIMITE_XML) {
    throw new Error(`feed grande demais: ${xmlBruto.length} caracteres (limite ${LIMITE_XML})`);
  }
  // XXE e afins: entidade declarada não entra na banca.
  if (/<!ENTITY/i.test(xmlBruto) || /<!DOCTYPE[^>]*\[/i.test(xmlBruto)) {
    throw new Error("feed recusado: declara entidades XML (risco de XXE)");
  }
  const xml = xmlBruto.replace(/^\uFEFF/, "");
  if (/<feed(?:\s[^>]*)?>/i.test(xml) && /<entry(?:\s[^>]*)?>/i.test(xml) || /<feed[\s>][^]*xmlns\s*=\s*"http:\/\/www\.w3\.org\/2005\/Atom"/i.test(xml)) {
    return lerAtom(xml);
  }
  if (/<rss(?:\s[^>]*)?>/i.test(xml) || /<channel(?:\s[^>]*)?>/i.test(xml) || /<rdf:RDF/i.test(xml)) {
    return lerRss(xml);
  }
  if (/<feed(?:\s[^>]*)?>/i.test(xml)) return lerAtom(xml);
  throw new Error("formato não reconhecido: esperava RSS 2.0 (<rss>/<channel>) ou Atom (<feed>)");
}

/** Junta feeds removendo manchetes repetidas (mesmo id) e ordena por data. */
export function juntarManchetes(feeds: Feed[]): Manchete[] {
  const vistas = new Map<string, Manchete>();
  for (const feed of feeds) {
    for (const manchete of feed.manchetes) {
      if (!vistas.has(manchete.id)) vistas.set(manchete.id, manchete);
    }
  }
  return [...vistas.values()].sort((a, b) =>
    (b.publicado || "").localeCompare(a.publicado || "") ||
    a.titulo.localeCompare(b.titulo, "pt-BR"));
}

export interface Filtro {
  busca?: string;
  categoria?: string;
  feed?: string;
  somenteNaoLidas?: boolean;
}

function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function filtrar(manchetes: Manchete[], filtro: Filtro): Manchete[] {
  const busca = filtro.busca ? semAcento(filtro.busca.trim()) : "";
  return manchetes.filter((m) => {
    if (filtro.categoria && !m.categorias.some((c) => semAcento(c) === semAcento(filtro.categoria!))) return false;
    if (filtro.feed && semAcento(m.feed) !== semAcento(filtro.feed)) return false;
    if (filtro.somenteNaoLidas && m.lida) return false;
    if (busca) {
      const palheiro = semAcento(`${m.titulo} ${m.resumo} ${m.autor} ${m.categorias.join(" ")} ${m.feed}`);
      if (!busca.split(/\s+/).every((termo) => palheiro.includes(termo))) return false;
    }
    return true;
  });
}

export function estatisticas(feeds: Feed[]): Estatisticas {
  const manchetes = juntarManchetes(feeds);
  const contar = (chaves: (m: Manchete) => string[]) => {
    const mapa = new Map<string, number>();
    for (const m of manchetes) for (const k of chaves(m)) mapa.set(k, (mapa.get(k) ?? 0) + 1);
    return [...mapa.entries()]
      .map(([chave, total]) => ({ chave, total }))
      .sort((a, b) => b.total - a.total || a.chave.localeCompare(b.chave, "pt-BR"));
  };
  const datas = manchetes.map((m) => m.publicado).filter(Boolean).sort();
  const palavras = manchetes.reduce(
    (soma, m) => soma + `${m.titulo} ${m.resumo}`.split(/\s+/).filter(Boolean).length, 0);
  return {
    feeds: feeds.length,
    manchetes: manchetes.length,
    lidas: manchetes.filter((m) => m.lida).length,
    naoLidas: manchetes.filter((m) => !m.lida).length,
    linksLimpos: manchetes.filter((m) => m.link !== m.linkOriginal).length,
    porCategoria: contar((m) => m.categorias).map(({ chave, total }) => ({ categoria: chave, total })),
    porDia: contar((m) => (m.publicado ? [m.publicado.slice(0, 10)] : []))
      .map(({ chave, total }) => ({ dia: chave, total }))
      .sort((a, b) => a.dia.localeCompare(b.dia)),
    porFeed: contar((m) => [m.feed]).map(({ chave, total }) => ({ feed: chave, total })),
    maisRecente: datas.length ? datas[datas.length - 1] : "",
    maisAntiga: datas.length ? datas[0] : "",
    minutosDeLeitura: manchetes.length ? Math.max(1, Math.ceil(palavras / 180)) : 0,
  };
}
