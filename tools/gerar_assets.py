#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) a partir da saída
real de `./bin/ara494 demo` — a banca desenhada com os números de verdade.

Uso: python3 tools/gerar_assets.py   (requer Pillow)
"""

import subprocess
import textwrap
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
LARGURA, ALTURA = 820, 460

PAPEL = (244, 236, 217)
PAPEL_ESCURO = (231, 220, 192)
TINTA = (34, 32, 28)
VERMELHO = (165, 42, 33)
CREME = (241, 229, 203)
PAREDE = (57, 70, 62)
MADEIRA = (122, 85, 50)
MADEIRA_CLARA = (169, 124, 76)
CINZA = (90, 83, 68)


def fonte(nome: str, tamanho: int) -> ImageFont.FreeTypeFont:
    caminhos = [
        f"/usr/share/fonts/truetype/dejavu/{nome}",
        f"/usr/share/fonts/truetype/liberation/{nome}",
    ]
    for caminho in caminhos:
        if Path(caminho).exists():
            return ImageFont.truetype(caminho, tamanho)
    return ImageFont.load_default()


SERIF = "DejaVuSerif.ttf"
SERIF_B = "DejaVuSerif-Bold.ttf"
SERIF_I = "DejaVuSerif-Italic.ttf"


def saida_demo() -> list[str]:
    resultado = subprocess.run(
        [str(RAIZ / "bin" / "ara494"), "demo"],
        capture_output=True, text=True, check=True, cwd=RAIZ,
    )
    return resultado.stdout.splitlines()


def manchetes_da_demo(linhas: list[str]) -> list[str]:
    """Títulos em caixa-alta da edição completa, na ordem da demo."""
    titulos = []
    dentro = False
    for linha in linhas:
        if linha.startswith("EDIÇÃO COMPLETA"):
            dentro = True
            continue
        if dentro:
            if linha.startswith("Pregão"):
                break
            texto = linha.strip()
            if texto and texto == texto.upper() and len(texto) > 12 and "UTC" not in texto:
                titulo = texto.title()
                for pequena in (" De ", " Do ", " Da ", " À ", " No ", " Na ", " E ", " Sem ", " Com "):
                    titulo = titulo.replace(pequena, pequena.lower())
                titulos.append(titulo)
    return titulos


def desenhar(linhas: list[str], quantas: int) -> Image.Image:
    img = Image.new("RGB", (LARGURA, ALTURA), PAREDE)
    d = ImageDraw.Draw(img)

    # calçada
    for x in range(0, LARGURA, 118):
        d.line([(x, 0), (x, ALTURA)], fill=(46, 58, 51), width=2)

    # toldo listrado com borda ondulada
    for i, x in enumerate(range(0, LARGURA, 54)):
        cor = VERMELHO if i % 2 == 0 else CREME
        d.rectangle([x, 0, x + 54, 52], fill=cor)
        d.pieslice([x, 34, x + 54, 74], 0, 180, fill=cor)
    d.rectangle([0, 52, LARGURA, 56], fill=(0, 0, 0))

    # letreiro
    d.rectangle([196, 76, 624, 150], fill=PAPEL, outline=TINTA, width=3)
    d.rectangle([202, 82, 618, 144], outline=TINTA, width=1)
    d.text((410, 92), "A R A   4 9 4", font=fonte(SERIF_B, 13), fill=VERMELHO, anchor="ma")
    d.text((410, 108), "BANCA DO LEITOR", font=fonte(SERIF_B, 34), fill=TINTA, anchor="ma")

    # jornal aberto sobre o balcão
    d.rectangle([86, 168, 734, 404], fill=PAPEL, outline=(201, 191, 168), width=1)
    d.line([(104, 186), (716, 186)], fill=TINTA, width=3)
    d.line([(104, 191), (716, 191)], fill=TINTA, width=1)
    d.text((104, 196), "EDIÇÃO DE SEGUNDA-FEIRA, 14 DE DEZEMBRO DE 2026",
           font=fonte(SERIF_B, 12), fill=TINTA)
    d.text((716, 196), "SEM RASTREADOR", font=fonte(SERIF_B, 12), fill=VERMELHO, anchor="ra")

    titulos = manchetes_da_demo(linhas)
    if titulos:
        manchete = titulos[0].upper()
        quebrada = textwrap.wrap(manchete, width=30)
        y = 222
        for parte in quebrada[:2]:
            d.text((410, y), parte, font=fonte(SERIF_B, 24), fill=TINTA, anchor="ma")
            y += 29
        d.line([(104, y + 4), (716, y + 4)], fill=TINTA, width=1)
        d.line([(104, y + 8), (716, y + 8)], fill=TINTA, width=3)

    # colunas de manchetes (reveladas quadro a quadro no GIF)
    restantes = titulos[1:1 + quantas]
    colunas = [restantes[0::2], restantes[1::2]]
    for indice, coluna in enumerate(colunas):
        x = 110 if indice == 0 else 428
        y = 306
        for titulo in coluna[:2]:
            for parte in textwrap.wrap(titulo, width=30)[:2]:
                d.text((x, y), parte, font=fonte(SERIF_B, 14), fill=TINTA)
                y += 17
            d.line([(x, y + 2), (x + 282, y + 2)], fill=(201, 191, 168), width=1)
            y += 12
    d.line([(410, 300), (410, 396)], fill=(201, 191, 168), width=1)

    # balcão de madeira + números reais da demo
    d.rectangle([0, 404, LARGURA, ALTURA], fill=MADEIRA)
    d.rectangle([0, 404, LARGURA, 412], fill=MADEIRA_CLARA)
    for x in range(0, LARGURA, 92):
        d.line([(x, 412), (x, ALTURA)], fill=(95, 63, 36), width=2)
    resumo = next((l for l in linhas if l.startswith("Manchetes recebidas")), "")
    limpos = next((l for l in linhas if l.startswith("Links limpos")), "")
    d.text((410, 420), f"{resumo}   ·   {limpos}".strip(" ·"),
           font=fonte(SERIF_B, 14), fill=CREME, anchor="ma")
    d.text((410, 442), "127.0.0.1:4940 · RSS e Atom · guardado na sua máquina",
           font=fonte(SERIF_I, 13), fill=(216, 205, 178), anchor="ma")
    return img


def main() -> None:
    linhas = saida_demo()
    total = len(manchetes_da_demo(linhas)) - 1
    print_img = desenhar(linhas, total)
    print_img.save(RAIZ / "assets" / "print.png")

    quadros = [desenhar(linhas, n) for n in range(0, total + 1)]
    quadros.append(quadros[-1])  # segura a edição completa no fim
    quadros[0].save(
        RAIZ / "assets" / "demo.gif",
        save_all=True,
        append_images=quadros[1:],
        duration=[500] * (len(quadros) - 1) + [2200],
        loop=0,
    )
    print(f"print.png e demo.gif gerados ({LARGURA}x{ALTURA}, {len(quadros)} quadros)")


if __name__ == "__main__":
    main()
