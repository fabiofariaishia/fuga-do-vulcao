/** Exploradores em lote, sombras e marcadores. O desenho do boneco está em `boneco.ts`. */
import {
  BatchedMesh,
  BufferGeometry,
  Color,
  CircleGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  InstancedMesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  TorusGeometry,
  Vector3,
} from 'three';
import { pintar } from './materiais';

export const ALTURA_DO_EXPLORADOR = 2.4;
export const TOTAL_DE_EXPLORADORES = 4;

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
  readonly malhas: (InstancedMesh | BatchedMesh)[];
  readonly visuais: Visual[];
  /** Cada um tem sua forma; o lote desenha os quatro numa chamada só. */
  private lote: BatchedMesh;
  private ids: number[];
  private sombras: InstancedMesh;

  constructor(modelos: BufferGeometry[], material: MeshStandardMaterial) {
    const vertices = modelos.reduce((soma, m) => soma + m.getAttribute('position').count, 0);
    this.lote = new BatchedMesh(modelos.length, vertices, 0, material);
    this.lote.perObjectFrustumCulled = false;
    this.lote.sortObjects = false;
    this.lote.frustumCulled = false;
    this.ids = modelos.map((m) => this.lote.addInstance(this.lote.addGeometry(m)));
    modelos.forEach((m) => m.dispose());
    this.sombras = instanciada(
      new CircleGeometry(0.62, 18).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ color: '#2a1c12', transparent: true, opacity: 0.34, depthWrite: false }),
      this.ids.length,
    );
    this.visuais = this.ids.map(() => ({ posicao: new Vector3(), escala: 1, achatamento: 1, giro: 0, tombo: 0, chao: 0 }));
    this.malhas = [this.sombras, this.lote];
  }

  /** `frente`: rotação em y que deixa o rosto virado para a câmera. */
  atualizar(frente: number): void {
    this.visuais.forEach((v, i) => {
      molde.position.copy(v.posicao);
      molde.rotation.set(v.tombo, frente + v.giro, 0);
      const largura = v.escala * (2 - v.achatamento);
      molde.scale.set(largura, v.escala * v.achatamento, largura);
      molde.updateMatrix();
      this.lote.setMatrixAt(this.ids[i]!, molde.matrix);
      molde.position.set(v.posicao.x, v.chao + 0.012, v.posicao.z);
      molde.rotation.set(0, 0, 0);
      molde.scale.setScalar(v.escala / (1 + Math.max(0, v.posicao.y - v.chao) * 0.35));
      molde.updateMatrix();
      this.sombras.setMatrixAt(i, molde.matrix);
    });
    this.sombras.instanceMatrix.needsUpdate = true;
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
    // triângulo chato, inclinado para a câmera: um cone visto de cima pareceria um segundo chapéu
    const seta = pintar(
      new CylinderGeometry(0.55, 0.55, 0.18, 3).rotateX(Math.PI / 2).translate(0, 0.55, 0).rotateX(-0.6),
      '#ffffff',
    );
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
