/** Cores e utilidades de geometria: tudo vira malhas fundidas com cor por vértice. */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Cor } from '../shared/config';

export function token(nome: string): Color {
  return new Color(getComputedStyle(document.documentElement).getPropertyValue(`--${nome}`).trim());
}

export const corDoJogador = (cor: Cor) => token(cor);

/** Prepara a geometria para ser fundida: sem índice, sem UV, com cor por vértice. */
export function pintar(geometria: BufferGeometry, cor: Color | string): BufferGeometry {
  const g = geometria.index ? geometria.toNonIndexed() : geometria;
  g.deleteAttribute('uv');
  const c = new Color(cor);
  const total = g.getAttribute('position').count;
  const cores = new Float32Array(total * 3);
  for (let i = 0; i < total; i++) c.toArray(cores, i * 3);
  g.setAttribute('color', new BufferAttribute(cores, 3));
  g.clearGroups();
  return g;
}

export function fundir(partes: BufferGeometry[]): BufferGeometry {
  const fundida = mergeGeometries(partes);
  partes.forEach((p) => p.dispose());
  return fundida;
}

/**
 * Reordena os triângulos do mais alto ao mais baixo. Visto de cima, o que está escondido embaixo
 * é recusado pela profundidade antes de gastar luz e sombra: o desenho é o mesmo, mais barato.
 */
export function deCimaParaBaixo(g: BufferGeometry): BufferGeometry {
  const posicao = g.getAttribute('position');
  const alturas = Array.from({ length: posicao.count / 3 }, (_, t) => posicao.getY(t * 3) + posicao.getY(t * 3 + 1) + posicao.getY(t * 3 + 2));
  const ordem = alturas.map((_, t) => t).sort((a, b) => alturas[b]! - alturas[a]!);
  for (const atributo of Object.values(g.attributes) as BufferAttribute[]) {
    const vertices = atributo.array;
    const porTriangulo = atributo.itemSize * 3;
    const copia = vertices.slice();
    ordem.forEach((de, para) => vertices.set(copia.subarray(de * porTriangulo, (de + 1) * porTriangulo), para * porTriangulo));
  }
  return g;
}

/** Sorteio repetível, só para a aparência: a ilha é sempre a mesma. */
export function acaso(semente: number): () => number {
  let s = semente;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

type XZ = readonly [number, number];

/** Polígono deitado em y, em leque a partir do centro. `contorno` no sentido de +x para +z. */
export function disco(centro: XZ, contorno: readonly XZ[], y: number, cor: Color | string): BufferGeometry {
  const posicoes: number[] = [];
  // área negativa: desenhado ao contrário, a face ficaria para baixo
  const area = contorno.reduce((s, [x, z], i) => {
    const [bx, bz] = contorno[(i + 1) % contorno.length]!;
    return s + x * bz - bx * z;
  }, 0);
  const pontos = area < 0 ? [...contorno].reverse() : contorno;
  pontos.forEach((a, i) => {
    const b = pontos[(i + 1) % pontos.length]!;
    posicoes.push(centro[0], y, centro[1], b[0], y, b[1], a[0], y, a[1]);
  });
  return plana(posicoes, cor);
}

/** Pontos de um círculo (ou estrela, alternando os raios) em volta de (x, z). */
export function circulo(x: number, z: number, raios: number | readonly number[], lados: number, giro = 0): XZ[] {
  const lista = typeof raios === 'number' ? [raios] : raios;
  return Array.from({ length: lados }, (_, i) => {
    const a = giro + (i / lados) * Math.PI * 2;
    const r = lista[i % lista.length]!;
    return [x + r * Math.cos(a), z + r * Math.sin(a)] as const;
  });
}

/** Fita plana em y ao longo dos pontos, com as emendas arredondadas. */
export function fita(pontos: readonly XZ[], largura: number, y: number, cor: Color | string): BufferGeometry {
  const posicoes: number[] = [];
  for (let i = 0; i + 1 < pontos.length; i++) {
    const [ax, az] = pontos[i]!;
    const [bx, bz] = pontos[i + 1]!;
    const c = Math.hypot(bx - ax, bz - az) || 1;
    const nx = (-(bz - az) / c) * (largura / 2);
    const nz = ((bx - ax) / c) * (largura / 2);
    posicoes.push(ax + nx, y, az + nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz);
    posicoes.push(ax + nx, y, az + nz, bx - nx, y, bz - nz, ax - nx, y, az - nz);
  }
  const partes = [plana(posicoes, cor)];
  pontos.forEach(([x, z]) => partes.push(disco([x, z], circulo(x, z, largura / 2, 8), y, cor)));
  return fundir(partes);
}

function plana(posicoes: number[], cor: Color | string): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(posicoes, 3));
  g.setAttribute('normal', new Float32BufferAttribute(posicoes.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return pintar(g, cor);
}

/** Cilindro (ou tronco de cone) ligando dois pontos. */
export function vara(de: Vector3, para: Vector3, raio: number, cor: Color | string, raioDoFim = raio, lados = 6): BufferGeometry {
  const sentido = para.clone().sub(de);
  const g = new CylinderGeometry(raioDoFim, raio, sentido.length(), lados);
  g.translate(0, sentido.length() / 2, 0);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), sentido.normalize()));
  g.translate(de.x, de.y, de.z);
  return pintar(g, cor);
}
