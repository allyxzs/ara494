// A banca de jornal: toldo listrado, pilhas de exemplares no balcão,
// manchete em caixa-alta e data de edição — tudo desenhado à mão em
// CSS/SVG, fontes do sistema, nenhum recurso externo. Funciona offline;
// a única rede possível é a URL de feed que a própria pessoa digitar.

export function pagina(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 494 · Leitor RSS — Banca do Leitor</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; color: #22201c;
    font-family: Georgia, "Times New Roman", Times, serif;
    background:
      repeating-linear-gradient(90deg, rgba(0,0,0,.16) 0 2px, transparent 2px 118px),
      repeating-linear-gradient(0deg, rgba(0,0,0,.14) 0 2px, transparent 2px 74px),
      linear-gradient(180deg, #46524a 0, #39463e 55%, #2e3a33 100%);
    min-height: 100vh;
  }
  .toldo {
    height: 92px;
    background: repeating-linear-gradient(90deg, #a52a21 0 54px, #f1e5cb 54px 108px);
    box-shadow: 0 14px 22px rgba(0,0,0,.45);
    position: relative;
  }
  .toldo::after {
    content: ""; position: absolute; left: 0; right: 0; bottom: -18px; height: 18px;
    background:
      radial-gradient(circle at 27px -4px, transparent 24px, #a52a21 25px);
    background-size: 108px 18px; background-repeat: repeat-x;
    opacity: .92;
  }
  .letreiro {
    max-width: 1080px; margin: 34px auto 0; padding: 10px 22px 14px;
    background: #f4ecd9; border: 3px solid #22201c; outline: 1px solid #f4ecd9; outline-offset: 5px;
    text-align: center; box-shadow: 0 10px 24px rgba(0,0,0,.4);
  }
  .letreiro .ara { letter-spacing: .45em; font-size: 12px; color: #a52a21; font-weight: bold; }
  .letreiro h1 { margin: 2px 0 0; font-size: clamp(34px, 6vw, 58px); letter-spacing: .06em; text-transform: uppercase; }
  .letreiro p { margin: 2px 0 0; font-style: italic; color: #5a5344; }
  main { max-width: 1080px; margin: 26px auto 0; padding: 0 16px; }
  .balcao {
    background:
      repeating-linear-gradient(90deg, rgba(0,0,0,.22) 0 2px, transparent 2px 92px),
      linear-gradient(180deg, #8a623d, #6f4c2c 70%, #5d3f24);
    border-top: 10px solid #a97c4c;
    padding: 26px 22px 34px; margin-top: 30px;
    box-shadow: 0 -6px 18px rgba(0,0,0,.35), inset 0 2px 0 rgba(255,235,200,.35);
  }
  .pilhas { display: flex; flex-wrap: wrap; gap: 22px; justify-content: center; }
  .pilha {
    width: 218px; min-height: 128px; padding: 14px 16px; cursor: pointer; text-align: left;
    background: #f7f0dd; border: 1px solid #b9ac8f; font: inherit; color: inherit;
    box-shadow: 3px 3px 0 #e7dcc0, 6px 6px 0 #d9cba6, 9px 9px 0 #c8b78f, 12px 14px 18px rgba(0,0,0,.4);
    transform: rotate(-1.2deg); transition: transform .15s ease;
  }
  .pilha:nth-child(2n) { transform: rotate(1.1deg); }
  .pilha:nth-child(3n) { transform: rotate(-.5deg); }
  .pilha:hover { transform: rotate(0) translateY(-4px); }
  .pilha.ativa { outline: 3px solid #a52a21; outline-offset: 3px; }
  .pilha .formato { font-size: 11px; letter-spacing: .3em; color: #a52a21; font-weight: bold; text-transform: uppercase; }
  .pilha .nome { display: block; font-size: 21px; font-weight: bold; line-height: 1.15; margin: 6px 0; }
  .pilha .qtd { font-style: italic; color: #5a5344; font-size: 14px; }
  .jornal {
    background:
      linear-gradient(90deg, rgba(0,0,0,.05), transparent 6%, transparent 94%, rgba(0,0,0,.06)),
      #f4ecd9;
    border: 1px solid #c9bfa8; box-shadow: 0 18px 34px rgba(0,0,0,.45);
    padding: 26px clamp(18px, 4vw, 48px) 34px; margin-top: 34px;
  }
  .edicao {
    display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    border-top: 4px double #22201c; border-bottom: 1px solid #22201c;
    padding: 7px 2px; font-size: 13px; letter-spacing: .14em; text-transform: uppercase;
  }
  .edicao b { color: #a52a21; }
  .manchete-mor { text-align: center; padding: 22px 8px 6px; border-bottom: 3px double #22201c; }
  .manchete-mor .chapeu { letter-spacing: .35em; font-size: 12px; color: #a52a21; font-weight: bold; text-transform: uppercase; }
  .manchete-mor h2 { margin: 8px auto; font-size: clamp(30px, 5.4vw, 52px); line-height: 1.04; text-transform: uppercase; max-width: 820px; }
  .manchete-mor p { max-width: 680px; margin: 8px auto 16px; font-size: 18px; line-height: 1.45; color: #3d382e; }
  .pregao {
    display: flex; flex-wrap: wrap; gap: 10px; align-items: end; margin: 20px 0 4px;
    border: 2px solid #22201c; padding: 14px 16px; background: #efe4c9;
  }
  .pregao label { font-size: 12px; letter-spacing: .22em; text-transform: uppercase; font-weight: bold; display: block; margin-bottom: 5px; }
  .pregao input[type="search"], .pregao select, .entrega input[type="url"], .entrega textarea {
    font: inherit; background: #fbf6e8; border: 1px solid #8d8168; padding: 9px 11px; color: #22201c;
  }
  .pregao input[type="search"] { width: min(340px, 78vw); }
  button.acao {
    font: inherit; font-weight: bold; letter-spacing: .08em; text-transform: uppercase; font-size: 13px;
    background: #22201c; color: #f4ecd9; border: 2px solid #22201c; padding: 9px 16px; cursor: pointer;
  }
  button.acao:hover { background: #a52a21; border-color: #a52a21; }
  button.acao.claro { background: transparent; color: #22201c; }
  button.acao.claro:hover { color: #a52a21; border-color: #a52a21; }
  .colunas { columns: 2 320px; column-gap: 38px; column-rule: 1px solid #c9bfa8; margin-top: 14px; }
  article.nota { break-inside: avoid; padding: 14px 2px 16px; border-bottom: 1px solid #c9bfa8; position: relative; }
  article.nota .secao { font-size: 11px; letter-spacing: .3em; text-transform: uppercase; color: #a52a21; font-weight: bold; }
  article.nota h3 { margin: 5px 0 6px; font-size: 22px; line-height: 1.18; }
  article.nota h3 a { color: inherit; text-decoration: none; }
  article.nota h3 a:hover { text-decoration: underline; text-decoration-color: #a52a21; }
  article.nota .linha-fina { margin: 0 0 8px; line-height: 1.5; color: #3d382e; }
  article.nota .assinatura { font-size: 13px; font-style: italic; color: #5a5344; }
  article.nota .rodape { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; gap: 10px; }
  .carimbo {
    position: absolute; right: 6px; top: 34px; transform: rotate(-9deg);
    border: 3px double #a52a21; color: #a52a21; padding: 2px 12px;
    letter-spacing: .35em; font-weight: bold; font-size: 15px; text-transform: uppercase;
    opacity: .85; pointer-events: none; background: rgba(244,236,217,.55);
  }
  .tabela-precos {
    display: flex; flex-wrap: wrap; gap: 0; margin-top: 24px; border: 2px solid #22201c; text-align: center;
  }
  .tabela-precos div { flex: 1 1 130px; padding: 12px 8px; border-right: 1px solid #c9bfa8; }
  .tabela-precos div:last-child { border-right: 0; }
  .tabela-precos b { display: block; font-size: 30px; }
  .tabela-precos span { font-size: 11px; letter-spacing: .22em; text-transform: uppercase; color: #5a5344; }
  .entrega { margin-top: 26px; border: 2px dashed #8d8168; padding: 18px; background: #efe4c9; }
  .entrega h2 { margin: 0 0 4px; font-size: 22px; text-transform: uppercase; letter-spacing: .06em; }
  .entrega p { margin: 4px 0 14px; color: #3d382e; line-height: 1.5; }
  .entrega .linha { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; align-items: center; }
  .entrega input[type="url"] { flex: 1 1 320px; }
  .entrega textarea { width: 100%; min-height: 92px; resize: vertical; }
  #recado { min-height: 22px; font-style: italic; color: #a52a21; margin-top: 10px; }
  footer { text-align: center; color: #d8cdb2; padding: 26px 16px 40px; font-style: italic; }
  .vazio { text-align: center; font-style: italic; padding: 34px 10px; color: #5a5344; font-size: 18px; }
</style>
</head>
<body>
<div class="toldo" aria-hidden="true"></div>
<header class="letreiro">
  <div class="ara">A R A &nbsp; 4 9 4</div>
  <h1>Banca do Leitor</h1>
  <p>Leitor RSS local — manchetes sem rastreador, guardadas na sua máquina.</p>
</header>

<main>
  <section class="balcao" aria-label="Pilhas de jornais por feed">
    <div class="pilhas" id="pilhas"></div>
  </section>

  <section class="jornal" aria-label="Edição do dia">
    <div class="edicao">
      <span id="data-edicao">Edição de hoje</span>
      <span><b>Preço:</b> grátis, sem cadastro</span>
      <span id="total-edicao"></span>
    </div>

    <div class="manchete-mor" id="manchete-mor"></div>

    <form class="pregao" id="pregao">
      <div>
        <label for="busca">Pregão — buscar nas manchetes</label>
        <input type="search" id="busca" placeholder="ex.: praça, teclado, chuva">
      </div>
      <div>
        <label for="categoria">Caderno</label>
        <select id="categoria"><option value="">Todos os cadernos</option></select>
      </div>
      <button class="acao" type="submit">Apregoar</button>
      <button class="acao claro" type="button" id="limpar">Limpar</button>
    </form>

    <div class="colunas" id="colunas"></div>
    <div class="vazio" id="vazio" hidden>Nenhuma manchete nesta pilha. Tente outro pregão.</div>

    <div class="tabela-precos" id="numeros"></div>

    <section class="entrega" aria-label="Entregar um feed novo na banca">
      <h2>Entrega de exemplares</h2>
      <p>Traga um feed <b>RSS ou Atom</b> de um arquivo do seu computador ou cole o XML.
      A banca só sai para a rua se <b>você</b> mandar buscar uma URL — e só aquela URL.</p>
      <div class="linha">
        <input type="file" id="arquivo" accept=".xml,.atom,.rss,text/xml,application/xml">
        <button class="acao claro" type="button" id="colar">Importar XML colado</button>
      </div>
      <textarea id="xml" placeholder="Cole aqui o XML do feed…"></textarea>
      <div class="linha" style="margin-top:12px">
        <input type="url" id="url" placeholder="https://exemplo.com/feed.xml (só busca se você clicar)">
        <button class="acao" type="button" id="buscar">Buscar nesta URL</button>
      </div>
      <div id="recado" role="status"></div>
    </section>
  </section>
</main>
<footer>ARA 494 · Leitor RSS — roda só em 127.0.0.1:4940, sem conta, sem nuvem, sem rastreadores.</footer>

<script>
var estado = { feed: "", busca: "", categoria: "" };

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function dataCurta(iso) {
  if (!iso) return "sem data";
  var d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) +
    " · " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
}
function recado(texto) { document.getElementById("recado").textContent = texto; }

function carregar() {
  var params = new URLSearchParams();
  if (estado.feed) params.set("feed", estado.feed);
  if (estado.busca) params.set("q", estado.busca);
  if (estado.categoria) params.set("categoria", estado.categoria);
  Promise.all([
    fetch("/api/feeds").then(function (r) { return r.json(); }),
    fetch("/api/manchetes?" + params.toString()).then(function (r) { return r.json(); }),
    fetch("/api/estatisticas").then(function (r) { return r.json(); })
  ]).then(function (partes) {
    desenharPilhas(partes[0].feeds);
    desenharEdicao(partes[1].manchetes, partes[2]);
    desenharCadernos(partes[2].porCategoria);
  }).catch(function () { recado("A banca não respondeu. O servidor local está de pé?"); });
}

function desenharPilhas(feeds) {
  var caixa = document.getElementById("pilhas");
  caixa.innerHTML = "";
  feeds.forEach(function (f) {
    var b = document.createElement("button");
    b.className = "pilha" + (estado.feed === f.titulo ? " ativa" : "");
    b.innerHTML = '<span class="formato">' + esc(f.formato) + '</span>' +
      '<span class="nome">' + esc(f.titulo) + '</span>' +
      '<span class="qtd">' + f.manchetes + " manchetes na pilha" +
      (estado.feed === f.titulo ? " · clique para soltar" : "") + "</span>";
    b.addEventListener("click", function () {
      estado.feed = estado.feed === f.titulo ? "" : f.titulo;
      carregar();
    });
    caixa.appendChild(b);
  });
}

function desenharCadernos(categorias) {
  var sel = document.getElementById("categoria");
  var atual = estado.categoria;
  sel.innerHTML = '<option value="">Todos os cadernos</option>';
  categorias.forEach(function (c) {
    var o = document.createElement("option");
    o.value = c.categoria;
    o.textContent = c.categoria + " (" + c.total + ")";
    sel.appendChild(o);
  });
  sel.value = atual;
}

function desenharEdicao(manchetes, stats) {
  var mor = document.getElementById("manchete-mor");
  var colunas = document.getElementById("colunas");
  document.getElementById("vazio").hidden = manchetes.length > 0;
  document.getElementById("total-edicao").textContent =
    manchetes.length + (manchetes.length === 1 ? " manchete" : " manchetes");
  if (stats.maisRecente) {
    var d = new Date(stats.maisRecente);
    document.getElementById("data-edicao").textContent = "Edição de " +
      d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  }
  if (manchetes.length) {
    var primeira = manchetes[0];
    mor.innerHTML = '<div class="chapeu">' + esc(primeira.feed) + " · " +
      esc(primeira.categorias.join(" · ") || "geral") + "</div>" +
      "<h2>" + esc(primeira.titulo) + "</h2>" +
      "<p>" + esc(primeira.resumo) + "</p>";
  } else {
    mor.innerHTML = '<div class="chapeu">Banca vazia</div><h2>Sem manchetes por aqui</h2>';
  }
  colunas.innerHTML = "";
  manchetes.forEach(function (m) {
    var art = document.createElement("article");
    art.className = "nota";
    var titulo = m.link
      ? '<a href="' + esc(m.link) + '" target="_blank" rel="noopener noreferrer">' + esc(m.titulo) + "</a>"
      : esc(m.titulo);
    art.innerHTML =
      '<div class="secao">' + esc(m.categorias.join(" · ") || m.feed) + "</div>" +
      "<h3>" + titulo + "</h3>" +
      '<p class="linha-fina">' + esc(m.resumo) + "</p>" +
      '<div class="assinatura">' + esc(m.feed) +
        (m.autor ? " · " + esc(m.autor) : "") + " · " + dataCurta(m.publicado) + "</div>" +
      '<div class="rodape"><span class="assinatura">' +
        (m.link !== m.linkOriginal ? "link limpo de rastreadores" : "") + "</span>" +
        '<button class="acao claro" type="button">' + (m.lida ? "Desmarcar" : "Marcar lida") + "</button></div>" +
      (m.lida ? '<div class="carimbo">Lida</div>' : "");
    art.querySelector("button").addEventListener("click", function () {
      fetch("/api/lida", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: m.id, lida: !m.lida })
      }).then(carregar);
    });
    colunas.appendChild(art);
  });
  document.getElementById("numeros").innerHTML =
    "<div><b>" + stats.feeds + "</b><span>feeds na banca</span></div>" +
    "<div><b>" + stats.manchetes + "</b><span>manchetes únicas</span></div>" +
    "<div><b>" + stats.naoLidas + "</b><span>ainda não lidas</span></div>" +
    "<div><b>" + stats.linksLimpos + "</b><span>links sem rastreador</span></div>" +
    "<div><b>" + stats.minutosDeLeitura + " min</b><span>de leitura</span></div>";
}

document.getElementById("pregao").addEventListener("submit", function (e) {
  e.preventDefault();
  estado.busca = document.getElementById("busca").value.trim();
  estado.categoria = document.getElementById("categoria").value;
  carregar();
});
document.getElementById("limpar").addEventListener("click", function () {
  estado = { feed: "", busca: "", categoria: "" };
  document.getElementById("busca").value = "";
  carregar();
});

function importarXml(xml) {
  fetch("/api/importar", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ xml: xml })
  }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
    .then(function (res) {
      recado(res.ok
        ? "Exemplar entregue: " + res.j.feed + " (" + res.j.novas + " manchetes novas)."
        : "Não deu para importar: " + (res.j.erro || "XML inválido"));
      if (res.ok) carregar();
    });
}
document.getElementById("arquivo").addEventListener("change", function (e) {
  var arquivo = e.target.files[0];
  if (!arquivo) return;
  arquivo.text().then(importarXml);
});
document.getElementById("colar").addEventListener("click", function () {
  var xml = document.getElementById("xml").value.trim();
  if (xml) importarXml(xml); else recado("Cole o XML do feed primeiro.");
});
document.getElementById("buscar").addEventListener("click", function () {
  var url = document.getElementById("url").value.trim();
  if (!url) { recado("Digite a URL do feed que você quer buscar."); return; }
  recado("Indo buscar só nesta URL…");
  fetch("/api/buscar", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: url })
  }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
    .then(function (res) {
      recado(res.ok
        ? "Exemplar entregue: " + res.j.feed + " (" + res.j.novas + " manchetes novas)."
        : "Não deu para buscar: " + (res.j.erro || "falha de rede"));
      if (res.ok) carregar();
    });
});

carregar();
</script>
</body>
</html>
`;
}
