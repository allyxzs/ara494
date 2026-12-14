// Gráfico da edição: manchetes por categoria, desenhado como recorte de
// jornal — papel creme, tinta preta, filetes e um vermelho de carimbo.
// Saída determinística: mesmos feeds, mesmos bytes.

import { estatisticas, type Feed } from "./feed.ts";

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function gerarGrafico(feeds: Feed[]): string {
  const stats = estatisticas(feeds);
  const linhas = stats.porCategoria;
  const largura = 820;
  const topo = 118;
  const alturaLinha = 34;
  const altura = topo + linhas.length * alturaLinha + 64;
  const maximo = Math.max(1, ...linhas.map((l) => l.total));
  const xRotulo = 56;
  const xBarra = 252;
  const larguraBarra = 430;

  const barras = linhas.map((linha, i) => {
    const y = topo + i * alturaLinha;
    const w = Math.round((linha.total / maximo) * larguraBarra);
    const cor = i === 0 ? "#a52a21" : "#22201c";
    return [
      `  <text x="${xRotulo}" y="${y + 17}" font-family="Georgia, 'Times New Roman', serif" font-size="16" fill="#22201c">${escapar(linha.categoria)}</text>`,
      `  <rect x="${xBarra}" y="${y + 2}" width="${w}" height="18" fill="${cor}"/>`,
      `  <text x="${xBarra + w + 12}" y="${y + 17}" font-family="Georgia, 'Times New Roman', serif" font-size="16" font-weight="bold" fill="#22201c">${linha.total}</text>`,
      `  <line x1="${xRotulo}" y1="${y + 28}" x2="${largura - 56}" y2="${y + 28}" stroke="#c9bfa8" stroke-width="1"/>`,
    ].join("\n");
  }).join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">
  <rect width="${largura}" height="${altura}" fill="#f4ecd9"/>
  <rect x="18" y="18" width="${largura - 36}" height="${altura - 36}" fill="none" stroke="#22201c" stroke-width="2"/>
  <rect x="24" y="24" width="${largura - 48}" height="${altura - 48}" fill="none" stroke="#22201c" stroke-width="0.75"/>
  <text x="${largura / 2}" y="58" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="15" letter-spacing="4" fill="#a52a21">ARA 494 · LEITOR RSS</text>
  <text x="${largura / 2}" y="92" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="30" font-weight="bold" fill="#22201c">MANCHETES POR CATEGORIA</text>
${barras}
  <text x="${largura / 2}" y="${altura - 34}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="14" font-style="italic" fill="#5a5344">${stats.manchetes} manchetes únicas de ${stats.feeds} feeds · ${stats.linksLimpos} links sem rastreadores · edição de exemplo, 100% offline</text>
</svg>
`;
}
