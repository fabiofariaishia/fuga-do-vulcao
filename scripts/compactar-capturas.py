"""Reduz os PNGs das capturas a uma paleta de 256 cores.
Uso: python scripts/compactar-capturas.py [--pasta nome em docs] [prefixos]"""
import sys
from pathlib import Path
from PIL import Image

argumentos = sys.argv[1:]
nome = 'telas'
if argumentos[:1] == ['--pasta']:
    nome, argumentos = argumentos[1], argumentos[2:]
pasta = Path(__file__).resolve().parent.parent / 'docs' / nome
for arquivo in pasta.glob('*.png'):
    if argumentos and not arquivo.name.startswith(tuple(argumentos)):
        continue
    imagem = Image.open(arquivo)
    if imagem.mode != 'P':
        imagem.convert('RGB').quantize(colors=256, method=Image.Quantize.MEDIANCUT).save(arquivo, optimize=True)
