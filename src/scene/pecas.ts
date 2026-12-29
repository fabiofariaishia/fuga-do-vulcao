/** Exploradores (duas malhas instanciadas: a parte da cor do jogador e o resto), sombras e marcadores. */
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CircleGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  InstancedMesh,
  LatheGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  Texture,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { fundir, pintar } from './materiais';

/** Aumento sobre o desenho original, para o boneco se ler num telefone. */
const PORTE = 1.22;
export const ALTURA_DO_EXPLORADOR = 1.48 * PORTE;
const maior = (g: BufferGeometry) => g.scale(PORTE, PORTE, PORTE);
export const TOTAL_DE_EXPLORADORES = 4;

function bola(r: number, x: number, y: number, z: number, cor: string, lados = 14): BufferGeometry {
  return pintar(new SphereGeometry(r, lados, lados - 4).translate(x, y, z), cor);
}

/** Chapéu caído para a nuca, para o rosto aparecer de cima. */
const paraTras = (g: BufferGeometry) => g.translate(0, -0.95, 0).rotateX(-0.38).translate(0, 0.95, 0);

/** Corpo, braços e chapéu: branco por vértice, tingido pela cor da instância. */
function roupa(): BufferGeometry {
  const corpo = [[0, 0.12], [0.24, 0.13], [0.32, 0.22], [0.31, 0.4], [0.24, 0.6], [0.15, 0.72], [0, 0.74]];
  return maior(fundir([
    pintar(new LatheGeometry(corpo.map(([x, y]) => new Vector2(x, y)), 18), '#ffffff'),
    bola(0.11, -0.32, 0.45, 0.02, '#ffffff', 10),
    bola(0.11, 0.32, 0.45, 0.02, '#ffffff', 10),
    paraTras(pintar(new CylinderGeometry(0.4, 0.42, 0.06, 20).translate(0, 1.18, 0), '#ffffff')),
    paraTras(pintar(new SphereGeometry(0.28, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.19, 0), '#ffffff')),
  ]));
}

function pele(): BufferGeometry {
  return maior(fundir([
    bola(0.29, 0, 0.95, 0, '#ffcf9e', 18),
    bola(0.075, -0.34, 0.36, 0.07, '#ffcf9e', 10),
    bola(0.075, 0.34, 0.36, 0.07, '#ffcf9e', 10),
    bola(0.05, -0.1, 0.99, 0.262, '#2a1c22', 8),
    bola(0.05, 0.1, 0.99, 0.262, '#2a1c22', 8),
    bola(0.055, 0, 0.9, 0.28, '#f0a878', 8),
    pintar(new TorusGeometry(0.085, 0.018, 5, 10, Math.PI).rotateZ(Math.PI).translate(0, 0.855, 0.262), '#7a3024'),
    paraTras(pintar(new CylinderGeometry(0.285, 0.29, 0.07, 18, 1, true).translate(0, 1.235, 0), '#fff8ec')),
    pintar(new CylinderGeometry(0.29, 0.29, 0.07, 18, 1, true).translate(0, 0.34, 0), '#5a3a22'),
    pintar(new BoxGeometry(0.11, 0.09, 0.05).translate(0, 0.34, 0.29), '#ffc21a'),
    pintar(new SphereGeometry(0.13, 10, 6).scale(1, 0.75, 1.3).translate(-0.14, 0.08, 0.05), '#5a3a22'),
    pintar(new SphereGeometry(0.13, 10, 6).scale(1, 0.75, 1.3).translate(0.14, 0.08, 0.05), '#5a3a22'),
  ]));
}

export interface Visual {
  posicao: Vector3;
  escala: number;
  /** Achatamento vertical usado no salto. */
  achatamento: number;
  /** Rotação em y e tombo para a frente. */
  giro: number;
  tombo: number;
  /** Altura do chão sob ele, para a sombra ficar no lugar durante o pulo. */
  chao: number;
}

const molde = new Object3D();
molde.rotation.order = 'YXZ';

function instanciada(geometria: BufferGeometry, material: MeshStandardMaterial | MeshBasicMaterial, total: number): InstancedMesh {
  const malha = new InstancedMesh(geometria, material, total);
  malha.instanceMatrix.setUsage(DynamicDrawUsage);
  malha.frustumCulled = false;
  return malha;
}

export class Exploradores {
  readonly malhas: InstancedMesh[];
  readonly visuais: Visual[];
  private corpos: InstancedMesh;
  private peles: InstancedMesh;
  private sombras: InstancedMesh;

  constructor(cores: Color[], ambiente: Texture) {
    // brilho de brinquedo: área pequena na tela, pode usar o material físico
    const material = () => new MeshStandardMaterial({ roughness: 0.32, vertexColors: true, envMap: ambiente, envMapIntensity: 0.45 });
    this.corpos = instanciada(roupa(), material(), cores.length);
    this.peles = instanciada(pele(), material(), cores.length);
    this.sombras = instanciada(
      new CircleGeometry(0.54, 16).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ color: '#2a1c12', transparent: true, opacity: 0.32, depthWrite: false }),
      cores.length,
    );
    cores.forEach((cor, i) => this.corpos.setColorAt(i, cor));
    this.visuais = cores.map(() => ({ posicao: new Vector3(), escala: 1, achatamento: 1, giro: 0, tombo: 0, chao: 0 }));
    this.malhas = [this.sombras, this.corpos, this.peles];
  }

  /** `frente`: rotação em y que deixa o rosto virado para a câmera. */
  atualizar(frente: number): void {
    this.visuais.forEach((v, i) => {
      molde.position.copy(v.posicao);
      molde.rotation.set(v.tombo, frente + v.giro, 0);
      const largura = v.escala * (2 - v.achatamento);
      molde.scale.set(largura, v.escala * v.achatamento, largura);
      molde.updateMatrix();
      this.corpos.setMatrixAt(i, molde.matrix);
      this.peles.setMatrixAt(i, molde.matrix);
      molde.position.set(v.posicao.x, v.chao + 0.012, v.posicao.z);
      molde.rotation.set(0, 0, 0);
      molde.scale.setScalar(v.escala / (1 + Math.max(0, v.posicao.y - v.chao) * 0.35));
      molde.updateMatrix();
      this.sombras.setMatrixAt(i, molde.matrix);
    });
    for (const m of this.malhas) m.instanceMatrix.needsUpdate = true;
  }
}

export interface Marca {
  posicao: Vector3;
  escala: number;
  cor: Color;
  /** Destaque tocável: pulsa enquanto estiver ligado. */
  pulsa?: boolean;
}

/** Anéis no chão: a vez de quem joga, a bandeja do dado, casas e jogadores tocáveis. */
export class Aneis {
  readonly malha: InstancedMesh;
  private itens: Marca[] = [];

  constructor() {
    const anel = new TorusGeometry(0.6, 0.085, 6, 28).rotateX(Math.PI / 2);
    this.malha = instanciada(anel, new MeshBasicMaterial({ toneMapped: false }), 24);
    this.malha.count = 0;
  }

  get pulsando(): boolean {
    return this.itens.some((i) => i.pulsa);
  }

  definir(itens: Marca[]): void {
    this.itens = itens;
    this.malha.count = itens.length;
    itens.forEach((item, i) => this.malha.setColorAt(i, item.cor));
    if (this.malha.instanceColor) this.malha.instanceColor.needsUpdate = true;
    this.pulsar(0);
  }

  pulsar(tempo: number): void {
    const pulso = 1 + 0.14 * Math.sin(tempo / 150);
    this.itens.forEach((item, i) => {
      molde.position.copy(item.posicao);
      molde.rotation.set(0, 0, 0);
      molde.scale.setScalar(item.escala * (item.pulsa ? pulso : 1));
      molde.updateMatrix();
      this.malha.setMatrixAt(i, molde.matrix);
    });
    this.malha.instanceMatrix.needsUpdate = true;
  }
}

/** Setas apontando para baixo, sobre quem joga ou pode ser escolhido. */
export class Setas {
  readonly malha: InstancedMesh;

  constructor() {
    const seta = fundir([
      pintar(new ConeGeometry(0.4, 0.52, 14).rotateX(Math.PI).translate(0, 0.26, 0), '#ffffff'),
      pintar(new CylinderGeometry(0.15, 0.15, 0.3, 10).translate(0, 0.66, 0), '#ffffff'),
    ]);
    this.malha = instanciada(seta, new MeshBasicMaterial({ toneMapped: false }), TOTAL_DE_EXPLORADORES);
    this.malha.count = 0;
  }

  definir(itens: Marca[]): void {
    this.malha.count = itens.length;
    itens.forEach((item, i) => {
      molde.position.copy(item.posicao);
      molde.rotation.set(0, 0, 0);
      molde.scale.setScalar(item.escala);
      molde.updateMatrix();
      this.malha.setMatrixAt(i, molde.matrix);
      this.malha.setColorAt(i, item.cor);
    });
    this.malha.instanceMatrix.needsUpdate = true;
    if (this.malha.instanceColor) this.malha.instanceColor.needsUpdate = true;
  }
}
