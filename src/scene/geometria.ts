/** Onde cada coisa fica na ilha e as contas puras da cena. O vulcão fica em (0, 0); o chão em y = 0. */
import { Plane, Quaternion, Raycaster, Vector2, Vector3, type PerspectiveCamera } from 'three';
import { CASAS } from '../engine/trilha';
import type { Mira } from './contrato';
import type { Ponto, Tamanho } from './vista';

export const RAIO_DA_CASA = 0.62;
/** Face de cima das casas, onde os exploradores pisam. */
export const TOPO_DA_CASA = 0.3;
export const RAIO_DA_BASE_DO_VULCAO = 3.05;
export const RAIO_DO_EXPLORADOR = 0.6;
export const CRATERA = new Vector3(0, 3.35, 0);
/** No mar, à frente e à direita; recuada para o centro, para caber na tela em pé. */
export const LUGAR_DO_DADO = { x: 9, z: 10.9 };
/** Com a sombra dela no mar. */
export const RAIO_DA_BANDEJA = 1.95;
export const LUGAR_DO_BARCO = { x: 1.9, z: -13.1 };
export const LUGAR_DO_TEMPLO = { x: 6.25, z: -0.75 };

/** Com mais de um na casa, os lugares (x, z) e o tamanho de cada um. */
const ARRUMACOES: readonly { escala: number; lugares: readonly (readonly [number, number])[] }[] = [
  { escala: 1.35, lugares: [[0, 0]] },
  { escala: 1.1, lugares: [[-0.68, 0], [0.68, 0]] },
  { escala: 0.95, lugares: [[-0.6, -0.5], [0.6, -0.5], [0, 0.62]] },
  { escala: 0.88, lugares: [[-0.56, -0.72], [0.56, -0.72], [-0.56, 0.72], [0.56, 0.72]] },
];

export interface Lugar {
  x: number;
  y: number;
  z: number;
  escala: number;
}

/** Posição e tamanho de cada explorador, na ordem recebida; eliminado tem escala 0. */
export function arrumar(exploradores: readonly { casa: number; eliminado: boolean }[]): Lugar[] {
  return exploradores.map((e, i) => {
    const casa = CASAS[e.casa]!;
    const juntos = exploradores.flatMap((o, k) => (o.casa === e.casa && !o.eliminado ? [k] : []));
    if (e.eliminado) return { x: casa.x, y: TOPO_DA_CASA, z: casa.z, escala: 0 };
    const { escala, lugares } = ARRUMACOES[Math.min(juntos.length, ARRUMACOES.length) - 1]!;
    const [dx, dz] = lugares[juntos.indexOf(i) % lugares.length]!;
    return { x: casa.x + dx, y: TOPO_DA_CASA, z: casa.z + dz, escala };
  });
}

/** Parábola de `de` até `para`, `altura` acima da reta no meio do caminho. */
export function pontoDoArco(de: Vector3, para: Vector3, altura: number, t: number): Vector3 {
  const p = new Vector3().lerpVectors(de, para, t);
  p.y += 4 * altura * t * (1 - t);
  return p;
}

/** Ids das casas na ordem em que a lava as cobre. */
export const ORDEM_DA_LAVA: readonly number[] = [...CASAS].sort((a, b) => a.avanco - b.avanco || a.id - b.id).map((c) => c.id);

export function casasCobertas(lava: number): number {
  return lava < 0 ? 0 : ORDEM_DA_LAVA.filter((id) => CASAS[id]!.avanco <= lava + 1e-9).length;
}

/**
 * Estilingue: o tiro sai no sentido contrário ao arrasto, medido no chão;
 * a força vem do tamanho do arrasto na tela, para a perspectiva não distorcer.
 */
export function miraDoEstilingue(
  inicio: { x: number; z: number },
  atual: { x: number; z: number },
  arrasto: number,
  maximo: number,
): Mira {
  const dx = inicio.x - atual.x;
  const dz = inicio.z - atual.z;
  if (arrasto <= 0 || (dx === 0 && dz === 0)) return { angulo: 0, forca: 0 };
  const graus = Math.round((Math.atan2(dz, dx) * 180) / Math.PI);
  return { angulo: (graus + 360) % 360, forca: Math.min(100, Math.round((arrasto / maximo) * 100)) };
}

const CHAO = new Plane(new Vector3(0, 1, 0), 0);
const raio = new Raycaster();

/** Arrasto em px do canvas convertido em mira, com a câmera como está. */
export function miraNaTela(camera: PerspectiveCamera, tela: Tamanho, inicio: Ponto, atual: Ponto): Mira {
  const noChao = (p: Ponto) => {
    raio.setFromCamera(new Vector2((p.x / tela.largura) * 2 - 1, 1 - (p.y / tela.altura) * 2), camera);
    return raio.ray.intersectPlane(CHAO, new Vector3()) ?? new Vector3();
  };
  const arrasto = Math.hypot(atual.x - inicio.x, atual.y - inicio.y);
  return miraDoEstilingue(noChao(inicio), noChao(atual), arrasto, 0.3 * Math.min(tela.largura, tela.altura));
}

/** Direção de cada face no dado parado sem rotação (faces opostas somam 7). */
export const NORMAIS_DO_DADO: readonly Vector3[] = [
  new Vector3(0, 1, 0), // 1
  new Vector3(1, 0, 0), // 2
  new Vector3(0, 0, 1), // 3
  new Vector3(0, 0, -1), // 4
  new Vector3(-1, 0, 0), // 5
  new Vector3(0, -1, 0), // 6
];

/** Rotação que deixa a face pedida virada para cima. */
export function quaternionDaFace(valor: number): Quaternion {
  return new Quaternion().setFromUnitVectors(NORMAIS_DO_DADO[valor - 1]!, new Vector3(0, 1, 0));
}

export function faceParaCima(q: Quaternion): number {
  const alturas = NORMAIS_DO_DADO.map((n) => n.clone().applyQuaternion(q).y);
  return alturas.indexOf(Math.max(...alturas)) + 1;
}
