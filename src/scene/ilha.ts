/** O cenário parado: mar, praia, selva, vulcão, templo, caverna, ponte de corda, cais e bandeja do dado. */
import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { CASAS } from '../engine/trilha';
import { LUGAR_DO_BARCO, LUGAR_DO_DADO, LUGAR_DO_TEMPLO, RAIO_DA_BASE_DO_VULCAO } from './geometria';
import { acaso, circulo, deCimaParaBaixo, disco, fita, fundir, pintar, vara } from './materiais';

type XZ = readonly [number, number];

/** Contorno ondulado da ilha, `folga` para dentro (negativa) ou para fora. */
function costa(folga: number, lados = 72): XZ[] {
  return Array.from({ length: lados }, (_, i) => {
    const a = (i / lados) * Math.PI * 2;
    const r = 11.9 + 0.34 * Math.sin(3 * a + 1) + 0.2 * Math.sin(7 * a) + folga;
    return [r * Math.cos(a), r * Math.sin(a)] as const;
  });
}

/** Faixa do mar entre duas distâncias da costa. */
function faixaDoMar(dentro: number, fora: number, cor: string): BufferGeometry[] {
  const [a, b] = [costa(dentro), costa(fora)];
  return a.map((p, i) => {
    const q = (i + 1) % a.length;
    const lados = [p, a[q]!, b[q]!, b[i]!];
    const centro: XZ = [lados.reduce((s, v) => s + v[0], 0) / 4, lados.reduce((s, v) => s + v[1], 0) / 4];
    return disco(centro, lados, -0.6, cor);
  });
}

/**
 * O mar não recebe luz e é desenhado por último, em anéis só onde aparece: nada de pintar por baixo
 * da ilha. O mar aberto é a própria cor de fundo do renderizador.
 */
export function criarMar(): Mesh {
  const partes = [
    ...faixaDoMar(-0.3, 0.55, '#ffffff'),
    ...faixaDoMar(0.55, 1.1, '#35c6c8'),
    ...faixaDoMar(1.1, 1.35, '#b9efe6'),
    ...faixaDoMar(1.35, 2.6, '#22b4c6'),
    ...faixaDoMar(2.6, 4.4, '#149abf'),
  ];
  // marolas, paradas como num brinquedo
  const sorte = acaso(5);
  for (let i = 0; i < 90; i++) {
    const a = sorte() * Math.PI * 2;
    const r = 14.5 + sorte() * 20;
    const [x, z] = [r * Math.cos(a), r * Math.sin(a)];
    partes.push(fita([[x - 0.5, z], [x - 0.2, z - 0.16], [x + 0.1, z], [x + 0.4, z - 0.16]], 0.09, -0.56, '#5cc3d8'));
  }
  const mar = new Mesh(fundir(partes), new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  mar.renderOrder = 2;
  return mar;
}

/** Parede da costa, da beira do mar ao chão. */
function barranco(folga: number, deY: number, ateY: number, cor: string): BufferGeometry {
  const pontos = costa(folga);
  const partes = pontos.map((a, i) => {
    const b = pontos[(i + 1) % pontos.length]!;
    const g = new BufferGeometry().setFromPoints([
      new Vector3(a[0], deY, a[1]), new Vector3(a[0], ateY, a[1]), new Vector3(b[0], ateY, b[1]),
      new Vector3(a[0], deY, a[1]), new Vector3(b[0], ateY, b[1]), new Vector3(b[0], deY, b[1]),
    ]);
    g.computeVertexNormals();
    return pintar(g, cor);
  });
  return fundir(partes);
}

/** Perfil do vulcão: raio em cada altura. */
const PERFIL: readonly (readonly [number, number])[] = [
  [RAIO_DA_BASE_DO_VULCAO, 0], [2.45, 0.6], [1.9, 1.5], [1.45, 2.4], [1.18, 3.2], [1.0, 3.38], [0.86, 3.3], [0.78, 3.0],
];

/** Ponto na superfície do vulcão, para a lava escorrer por cima da rocha. */
export function pontoDaEncosta(angulo: number, y: number): Vector3 {
  let r = PERFIL[0]![0];
  for (let i = 0; i + 1 < 6; i++) {
    const [r0, y0] = PERFIL[i]!;
    const [r1, y1] = PERFIL[i + 1]!;
    if (y >= y0 && y <= y1) r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  r += 0.04;
  return new Vector3(r * Math.cos(angulo), y, r * Math.sin(angulo));
}

function vulcao(): BufferGeometry {
  const g = new LatheGeometry(PERFIL.map(([x, y]) => new Vector2(x, y)), 18).toNonIndexed();
  const p = g.getAttribute('position');
  const cores = new Float32Array(p.count * 3);
  const faixas = ['#5d8a3a', '#8a5a3e', '#74483a', '#5a3a36', '#3f2c30', '#2e2126'].map((c) => new Color(c));
  const sorte = acaso(31);
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const cor = faixas[Math.min(faixas.length - 1, Math.floor(y / 0.62))]!.clone().multiplyScalar(0.88 + sorte() * 0.24);
    for (let k = 0; k < 3; k++) cor.toArray(cores, (i + k) * 3);
  }
  const pintada = pintar(g, '#000000');
  pintada.getAttribute('color').array.set(cores);
  pintada.computeVertexNormals();
  return pintada;
}

function templo(): BufferGeometry[] {
  const { x, z } = LUGAR_DO_TEMPLO;
  const caixa = (l: number, a: number, p: number, dx: number, y: number, dz: number, cor: string) =>
    pintar(new BoxGeometry(l, a, p).translate(x + dx, y + a / 2, z + dz), cor);
  const partes = [caixa(1.7, 0.22, 1.5, 0, 0, 0, '#c9bfa8'), caixa(1.4, 0.2, 1.2, 0, 0.22, 0, '#ded5bd')];
  for (const dx of [-0.52, 0.52]) {
    for (const dz of [-0.4, 0.4]) {
      partes.push(pintar(new CylinderGeometry(0.11, 0.13, 0.95, 10).translate(x + dx, 0.9, z + dz), '#f3ecd9'));
    }
  }
  partes.push(caixa(1.5, 0.18, 1.3, 0, 1.37, 0, '#ded5bd'));
  partes.push(pintar(new ConeGeometry(1.05, 0.7, 4).rotateY(Math.PI / 4).translate(x, 1.9, z), '#e0662e'));
  partes.push(pintar(new SphereGeometry(0.16, 10, 8).translate(x, 2.34, z), '#ffc21a'));
  return partes;
}

function rocha(x: number, y: number, z: number, r: number, cor: string, achatada = 0.75): BufferGeometry {
  return pintar(new DodecahedronGeometry(r).scale(1, achatada, 1).rotateY(x * 7 + z).translate(x, y, z), cor);
}

/** O atalho de trás entra por dentro da encosta: chão escuro, pedras dos lados e bocas em arco. */
function caverna(): BufferGeometry[] {
  const caminho = [14, 60, 61, 62, 22].map((id) => CASAS[id]!);
  const partes = [fita(caminho.map((c) => [c.x, c.z] as const), 1.7, 0.045, '#4b3a3f')];
  const boca = (a: { x: number; z: number }, b: { x: number; z: number }) => {
    const [mx, mz] = [(a.x + b.x) / 2, (a.z + b.z) / 2];
    const c = Math.hypot(b.x - a.x, b.z - a.z);
    const [nx, nz] = [-(b.z - a.z) / c, (b.x - a.x) / c];
    for (let i = 0; i <= 8; i++) {
      const g = (i / 8) * Math.PI;
      const lado = Math.cos(g) * 1.05;
      partes.push(rocha(mx + nx * lado, Math.sin(g) * 1.6 + 0.15, mz + nz * lado, 0.47, i % 2 ? '#c2a68f' : '#a98c78', 1));
    }
    // o vão escuro da entrada, no chão
    partes.push(disco([mx, mz], circulo(mx, mz, 0.82, 16), 0.06, '#160d12'));
  };
  boca(caminho[0]!, caminho[1]!);
  boca(caminho[3]!, caminho[4]!);
  for (const id of [60, 61, 62]) {
    const c = CASAS[id]!;
    const r = Math.hypot(c.x, c.z);
    partes.push(rocha((c.x / r) * (r + 0.95), 0.2, (c.z / r) * (r + 0.95), 0.36, '#6d5a66'));
  }
  return partes;
}

/** O atalho da frente passa por cima de um lago, numa ponte de tábuas e cordas. */
function ponte(): BufferGeometry[] {
  const caminho = [36, 63, 64, 65, 44].map((id) => new Vector3(CASAS[id]!.x, 0, CASAS[id]!.z));
  const meio = caminho.slice(1, 4).map((p) => [p.x, p.z] as const);
  const partes = [fita(meio, 2.25, 0.042, '#1f9fc4'), fita(meio, 1.75, 0.047, '#4cc8d6')];
  for (let i = 0; i + 1 < caminho.length; i++) {
    const a = caminho[i]!;
    const b = caminho[i + 1]!;
    const sentido = b.clone().sub(a);
    const comprimento = sentido.length();
    sentido.normalize();
    const lado = new Vector3(-sentido.z, 0, sentido.x);
    for (let s = 0.2; s < comprimento; s += 0.3) {
      const c = a.clone().addScaledVector(sentido, s);
      const tabua = new BoxGeometry(0.22, 0.07, 1.15).rotateY(-Math.atan2(sentido.z, sentido.x)).translate(c.x, 0.085, c.z);
      partes.push(pintar(tabua, Math.round(s * 10) % 2 ? '#a8713c' : '#8d5a2e'));
    }
    for (const l of [-0.68, 0.68]) {
      const de = a.clone().addScaledVector(sentido, 0.5).addScaledVector(lado, l);
      const para = b.clone().addScaledVector(sentido, -0.5).addScaledVector(lado, l);
      const centro = de.clone().add(para).multiplyScalar(0.5).setY(0.34);
      for (const poste of [de, para]) partes.push(vara(poste.clone().setY(0), poste.clone().setY(0.66), 0.075, '#6b4420'));
      partes.push(vara(de.clone().setY(0.62), centro, 0.035, '#e8cf8f'), vara(centro, para.clone().setY(0.62), 0.035, '#e8cf8f'));
    }
  }
  return partes;
}

function cais(): BufferGeometry[] {
  const fim = CASAS[59]!;
  const partes: BufferGeometry[] = [];
  const passos = 9;
  for (let i = 1; i <= passos; i++) {
    const k = i / passos;
    const x = fim.x + (LUGAR_DO_BARCO.x - 1.1 - fim.x) * k;
    const z = fim.z + (LUGAR_DO_BARCO.z + 0.2 - fim.z) * k;
    partes.push(pintar(new BoxGeometry(1.1, 0.1, 0.27).rotateY(-0.24).translate(x, 0.02, z), i % 2 ? '#b98048' : '#9c6834'));
    if (i % 3 === 0) {
      for (const lado of [-0.56, 0.56]) partes.push(pintar(new CylinderGeometry(0.09, 0.09, 1, 8).translate(x + lado, -0.2, z), '#6b4420'));
    }
  }
  return partes;
}

/** Bandeja de madeira onde o dado descansa. */
function bandeja(): BufferGeometry[] {
  const { x, z } = LUGAR_DO_DADO;
  const perfil = [[0, -0.7], [1.55, -0.7], [1.72, -0.2], [1.7, 0.12], [1.55, 0.2], [1.4, 0.06], [0, 0.04]];
  return [pintar(new LatheGeometry(perfil.map(([a, b]) => new Vector2(a, b)), 32).translate(x, 0, z), '#c98d4b')];
}

/** Lugar livre para um enfeite de raio `r`: longe das casas e sem tapar nenhuma. */
function livre(x: number, z: number, r: number, altura: number): boolean {
  const distancia = Math.hypot(x, z);
  if (distancia < RAIO_DA_BASE_DO_VULCAO + r || distancia > 11.6 - r * 0.3) return false;
  if (Math.hypot(x - LUGAR_DO_TEMPLO.x, z - LUGAR_DO_TEMPLO.z) < 1.2 + r) return false;
  if (x < 3 && x > -1.5 && z < -10.3) return false;
  return CASAS.every((c) => {
    if (Math.hypot(c.x - x, c.z - z) < 0.75 + r) return false;
    // o que é alto não pode ficar logo à frente de uma casa
    return !(z > c.z && z - c.z < altura * 1.3 && Math.abs(c.x - x) < 0.85 + r);
  });
}

function palmeira(x: number, z: number, altura: number, giro: number): BufferGeometry[] {
  const base = new Vector3(x, 0, z);
  const meio = new Vector3(x + Math.cos(giro) * 0.12, altura * 0.55, z + Math.sin(giro) * 0.12);
  const topo = new Vector3(x + Math.cos(giro) * 0.35, altura, z + Math.sin(giro) * 0.35);
  const partes = [vara(base, meio, 0.15, '#8a5a30', 0.12), vara(meio, topo, 0.12, '#a06c3a', 0.09)];
  for (let i = 0; i < 6; i++) {
    const a = giro + (i / 6) * Math.PI * 2;
    const folha = new ConeGeometry(0.22, 1.05, 4).scale(1, 1, 0.25).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    folha.rotateX(0.3).rotateY(a).translate(topo.x, topo.y, topo.z);
    partes.push(pintar(folha, i % 2 ? '#2f9e44' : '#46b84a'));
  }
  partes.push(rocha(topo.x + 0.1, topo.y - 0.1, topo.z + 0.08, 0.12, '#6e4a22', 1));
  return partes;
}

function vegetacao(): BufferGeometry[] {
  const sorte = acaso(2026);
  const partes: BufferGeometry[] = [];
  const postos: XZ[] = [];
  const espalhar = (quantos: number, r: number, altura: number, criar: (x: number, z: number) => BufferGeometry[]) => {
    for (let feitos = 0, tentativas = 0; feitos < quantos && tentativas < 4000; tentativas++) {
      const a = sorte() * Math.PI * 2;
      const d = 3.2 + sorte() * 8.4;
      const [x, z] = [d * Math.cos(a), d * Math.sin(a)];
      if (!livre(x, z, r, altura) || postos.some(([px, pz]) => Math.hypot(px - x, pz - z) < r * 2)) continue;
      postos.push([x, z]);
      partes.push(...criar(x, z));
      feitos++;
    }
  };
  // baixas, para os exploradores serem o que mais aparece
  espalhar(20, 0.55, 1.6, (x, z) => palmeira(x, z, 1 + sorte() * 0.5, sorte() * 6.28));
  espalhar(16, 0.45, 0.6, (x, z) => [rocha(x, 0.18, z, 0.3 + sorte() * 0.22, '#9aa3a8'), rocha(x + 0.34, 0.08, z + 0.1, 0.18, '#7f8a92')]);
  espalhar(60, 0.3, 0.5, (x, z) => [
    rocha(x, 0.14, z, 0.3, '#2f8f3c', 0.8),
    rocha(x + 0.24, 0.1, z + 0.12, 0.2, '#4db04a', 0.8),
  ]);
  espalhar(30, 0.16, 0.2, (x, z) => {
    const cor = ['#ff5d8f', '#ffd43b', '#ffffff', '#ff8a1f'][Math.floor(sorte() * 4)]!;
    return [0, 1, 2].map((i) => rocha(x + Math.cos(i * 2.1) * 0.16, 0.09, z + Math.sin(i * 2.1) * 0.16, 0.085, cor, 1));
  });
  return partes;
}

/** Trilha de areia clara ligando as casas, para a ordem se ler de longe. */
function trilha(): BufferGeometry[] {
  return CASAS.flatMap((c) =>
    c.proximas.map((p) => fita([[c.x, c.z], [CASAS[p]!.x, CASAS[p]!.z]], 0.66, 0.03, '#e2bd74')),
  );
}

export function criarIlha(): Mesh {
  const partes: BufferGeometry[] = [
    barranco(0, -0.75, 0, '#e2b866'),
    disco([0, 0], costa(0), 0, '#ffe3a1'),
    disco([0, 0], costa(-0.55), 0.008, '#f7d488'),
    disco([0, 0], costa(-0.95), 0.016, '#57b947'),
    disco([0, 0], circulo(0, 0, [8.9, 8.3, 9.2, 8.5], 24), 0.02, '#4cab42'),
    disco([0, 0], circulo(0, 0, [3.7, 3.5, 3.9], 24), 0.024, '#6f9a3c'),
    ...trilha(),
    ...caverna(),
    ...ponte(),
    vulcao(),
    ...templo(),
    ...cais(),
    ...bandeja(),
    ...vegetacao(),
  ];
  // o disco do dado fica fora da ilha: sombra suave no mar
  partes.push(pintar(new CircleGeometry(1.95, 32).rotateX(-Math.PI / 2).translate(LUGAR_DO_DADO.x, -0.55, LUGAR_DO_DADO.z), '#0f87b3'));
  const malha = new Mesh(deCimaParaBaixo(fundir(partes)), new MeshLambertMaterial({ vertexColors: true }));
  // depois de casas, lava e bonecos, e antes do mar
  malha.renderOrder = 1;
  malha.castShadow = true;
  malha.receiveShadow = true;
  return malha;
}
