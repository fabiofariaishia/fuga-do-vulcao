/** O que só aparece em certos momentos: barco, fumaça, banana, macaco, carta, escudo, bolha, bola de fogo e mira. */
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RAIO_DO_IMPACTO } from '../engine/trilha';
import { CASAS } from '../engine/trilha';
import { CRATERA, LUGAR_DO_BARCO, pontoDoArco, TOPO_DA_CASA } from './geometria';
import { acaso, fundir, pintar, vara } from './materiais';

const molde = new Object3D();
const comCor = () => new MeshLambertMaterial({ vertexColors: true });
const semLuz = (opcoes: ConstructorParameters<typeof MeshBasicMaterial>[0] = {}) => new MeshBasicMaterial({ toneMapped: false, ...opcoes });

export function criarBarco(): Mesh {
  const casco = [[0, -0.55], [0.55, -0.45], [0.85, 0], [0.92, 0.3], [0.8, 0.34], [0.72, 0.16], [0, 0.14]];
  const vela = (largura: number, altura: number, x: number, y: number, cor: string) => {
    const g = new BufferGeometry().setFromPoints([
      new Vector3(x, y, 0), new Vector3(x + largura, y, 0.25), new Vector3(x, y + altura, 0),
    ]);
    g.computeVertexNormals();
    return pintar(g, cor);
  };
  const partes = [
    pintar(new LatheGeometry(casco.map(([x, y]) => new Vector2(x, y)), 20).scale(1.7, 1, 0.85), '#b4632c'),
    pintar(new TorusGeometry(0.9, 0.07, 6, 28).rotateX(Math.PI / 2).scale(1.7, 1, 0.85).translate(0, 0.32, 0), '#fff1d6'),
    vara(new Vector3(0, 0.1, 0), new Vector3(0, 3, 0), 0.075, '#6b4420'),
    vela(1.45, 2.3, 0.1, 0.65, '#fff8ec'),
    vela(-1.1, 1.8, -0.1, 0.65, '#ff5a3c'),
    pintar(new BoxGeometry(0.55, 0.28, 0.04).translate(0.3, 2.95, 0), '#ffc21a'),
  ];
  const barco = new Mesh(fundir(partes), new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  barco.position.set(LUGAR_DO_BARCO.x, -0.25, LUGAR_DO_BARCO.z);
  return barco;
}

/** Bolhas de fumaça sobre a cratera; só andam enquanto a cena já está se mexendo. */
export function criarFumaca() {
  const malha = new InstancedMesh(new DodecahedronGeometry(0.42, 1), new MeshLambertMaterial({ color: '#f1ece8', emissive: '#5a4a48' }), 6);
  malha.instanceMatrix.setUsage(DynamicDrawUsage);
  malha.frustumCulled = false;
  let tempo = 1400;
  const avancar = (ms: number) => {
    tempo += ms;
    for (let i = 0; i < 6; i++) {
      const k = (tempo / 5200 + i / 6) % 1;
      molde.position.set(CRATERA.x + k * 1.6 + Math.sin(i * 2 + k * 5) * 0.18, CRATERA.y + 0.15 + k * 1.9, CRATERA.z - k * 0.8);
      molde.rotation.set(i, i * 2 + k, 0);
      molde.scale.setScalar(Math.sin(Math.min(1, k * 1.15) * Math.PI) * (0.45 + k * 0.6));
      molde.updateMatrix();
      malha.setMatrixAt(i, molde.matrix);
    }
    malha.instanceMatrix.needsUpdate = true;
  };
  avancar(0);
  return { malha, avancar };
}

function instancias(geometria: BufferGeometry, material: MeshLambertMaterial | MeshBasicMaterial, total: number): InstancedMesh {
  const malha = new InstancedMesh(geometria, material, total);
  malha.instanceMatrix.setUsage(DynamicDrawUsage);
  malha.frustumCulled = false;
  malha.count = 0;
  malha.visible = false;
  return malha;
}

/** Coloca uma instância em cada ponto; sem pontos, não gasta chamada de desenho. */
export function espalhar(malha: InstancedMesh, pontos: Vector3[], escala = 1): void {
  molde.rotation.set(0, 0, 0);
  molde.scale.setScalar(escala);
  pontos.forEach((p, i) => {
    molde.position.copy(p);
    molde.updateMatrix();
    malha.setMatrixAt(i, molde.matrix);
  });
  malha.count = pontos.length;
  malha.visible = pontos.length > 0;
  malha.instanceMatrix.needsUpdate = true;
}

function cascaDeBanana(): BufferGeometry {
  const partes = [pintar(new SphereGeometry(0.14, 10, 8).scale(1, 0.8, 1).translate(0, 0.12, 0), '#ffe03d')];
  for (let i = 0; i < 4; i++) {
    const g = new ConeGeometry(0.13, 0.55, 6).scale(1, 1, 0.45).rotateX(Math.PI / 2).translate(0, 0.03, 0.3);
    partes.push(pintar(g.rotateY((i / 4) * Math.PI * 2 + 0.4), i % 2 ? '#ffd21a' : '#ffe86a'));
  }
  partes.push(vara(new Vector3(0, 0.15, 0), new Vector3(0.07, 0.36, 0), 0.05, '#6b4a12'));
  return fundir(partes);
}

export const criarBananas = () => instancias(cascaDeBanana(), comCor(), CASAS.length);

/** Distintivo de escudo ao lado de quem está protegido. */
export function criarEscudos(): InstancedMesh {
  const forma = (r: number, z: number, cor: string) =>
    pintar(new CylinderGeometry(r, r * 0.55, 0.09, 6).rotateX(Math.PI / 2).translate(0, 0, z), cor);
  return instancias(fundir([forma(0.24, 0, '#ffffff'), forma(0.17, 0.02, '#2478e8')]), semLuz({ vertexColors: true }), 4);
}

export function criarMacaco(): Mesh {
  const bola = (r: number, x: number, y: number, z: number, cor: string) =>
    pintar(new SphereGeometry(r, 14, 10).translate(x, y, z), cor);
  const [pelo, cara] = ['#8a4a22', '#f4c08a'];
  const partes = [
    bola(0.34, 0, 0.36, 0, pelo), bola(0.33, 0, 0.88, 0.02, pelo), bola(0.22, 0, 0.82, 0.19, cara),
    bola(0.15, -0.34, 0.95, 0, pelo), bola(0.15, 0.34, 0.95, 0, pelo), bola(0.08, -0.36, 0.95, 0.09, cara), bola(0.08, 0.36, 0.95, 0.09, cara),
    bola(0.055, -0.09, 0.92, 0.38, '#2a1c22'), bola(0.055, 0.09, 0.92, 0.38, '#2a1c22'),
    vara(new Vector3(-0.22, 0.5, 0.1), new Vector3(-0.55, 0.85, 0.2), 0.09, pelo),
    vara(new Vector3(0.22, 0.5, 0.1), new Vector3(0.55, 0.3, 0.3), 0.09, pelo),
    pintar(new TorusGeometry(0.3, 0.055, 6, 16, Math.PI * 1.5).rotateY(Math.PI / 2).translate(0, 0.4, -0.55), pelo),
  ];
  const macaco = new Mesh(fundir(partes), comCor());
  macaco.visible = false;
  return macaco;
}

export function criarCarta(): Mesh {
  const desenho = document.createElement('canvas');
  [desenho.width, desenho.height] = [128, 180];
  const c = desenho.getContext('2d')!;
  c.fillStyle = '#fff8ec';
  c.fillRect(0, 0, 128, 180);
  c.fillStyle = '#e8353b';
  c.fillRect(9, 9, 110, 162);
  c.fillStyle = '#ffc21a';
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 19 : 45;
    c.lineTo(64 + r * Math.cos(a), 92 + r * Math.sin(a));
  }
  c.fill();
  const textura = new CanvasTexture(desenho);
  textura.colorSpace = SRGBColorSpace;
  const carta = new Mesh(new BoxGeometry(0.75, 1.05, 0.04), semLuz({ map: textura }));
  carta.visible = false;
  return carta;
}

/** Esfera translúcida: o clarão da explosão e a bolha da defesa. */
export function criarBolha(): Mesh<SphereGeometry, MeshBasicMaterial> {
  const bolha = new Mesh(new SphereGeometry(1, 24, 16), semLuz({ transparent: true, depthWrite: false }));
  bolha.visible = false;
  return bolha;
}

export function criarBolaDeFogo(): Mesh {
  const partes = [pintar(new DodecahedronGeometry(0.46, 1), '#ffd23a')];
  const sorte = acaso(7);
  for (let i = 0; i < 9; i++) {
    const v = new Vector3(sorte() - 0.5, sorte() - 0.5, sorte() - 0.5).normalize().multiplyScalar(0.36);
    partes.push(pintar(new DodecahedronGeometry(0.24).translate(v.x, v.y, v.z), i % 2 ? '#ff5a0a' : '#e8321a'));
  }
  const bola = new Mesh(fundir(partes), semLuz({ vertexColors: true }));
  bola.visible = false;
  return bola;
}

/** Corda do cipó, esticada de um ponto alto até o explorador. */
export function criarCipo() {
  const geometria = new CylinderGeometry(0.06, 0.06, 1, 6).translate(0, 0.5, 0);
  const malha = new Mesh(geometria, semLuz({ color: '#2f7a22' }));
  malha.visible = false;
  return {
    malha,
    ligar(de: Vector3, para: Vector3): void {
      const sentido = para.clone().sub(de);
      malha.position.copy(de);
      malha.scale.set(1, sentido.length(), 1);
      malha.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), sentido.normalize());
      malha.visible = true;
    },
  };
}

const INICIO_DA_SETA = new Vector3(0, 4, 0);
const PONTOS_DO_ARCO = 18;
export const ALTURA_DO_TIRO = 3.2;

/** Seta saindo do vulcão; com ajuda, também o arco e o círculo do impacto. */
export function criarMira() {
  const seta = new Mesh(
    fundir([
      pintar(new BoxGeometry(0.72, 0.14, 0.42).translate(0.36, 0, 0), '#ffffff'),
      pintar(new ConeGeometry(0.6, 0.6, 4).rotateZ(-Math.PI / 2).scale(1, 0.35, 1).translate(1, 0, 0), '#ffffff'),
    ]),
    semLuz({ vertexColors: true, depthTest: false }),
  );
  const marcador = new Mesh(new SphereGeometry(0.36, 16, 12), semLuz({ color: '#ffffff', depthTest: false }));
  marcador.position.copy(INICIO_DA_SETA);
  const arco = instancias(new SphereGeometry(0.17, 10, 8), semLuz({ color: '#ffffff', depthTest: false }), PONTOS_DO_ARCO);
  const alvo = new Mesh(
    fundir([
      pintar(new TorusGeometry(RAIO_DO_IMPACTO, 0.13, 6, 48).rotateX(Math.PI / 2), '#ffffff'),
      pintar(new TorusGeometry(RAIO_DO_IMPACTO * 0.55, 0.09, 6, 36).rotateX(Math.PI / 2), '#ff3b1f'),
      pintar(new SphereGeometry(0.2, 12, 8), '#ff3b1f'),
    ]),
    semLuz({ vertexColors: true, depthTest: false }),
  );
  const grupo = new Group();
  grupo.add(seta, marcador, arco, alvo);
  grupo.children.forEach((o) => (o.renderOrder = 5));
  grupo.visible = false;
  const fraco = new Color('#ffe03d');
  const forte = new Color('#ff2d12');

  return {
    grupo,
    mostrar(angulo: number, forca: number, queda: Vector3 | null): void {
      const a = (angulo * Math.PI) / 180;
      const comprimento = 2.4 + (forca / 100) * 4.2;
      seta.position.set(Math.cos(a) * 0.3, INICIO_DA_SETA.y, Math.sin(a) * 0.3);
      seta.rotation.y = -a;
      seta.scale.set(comprimento / 1.3, 1, 1);
      seta.material.color.copy(fraco).lerp(forte, forca / 100);
      // com ajuda a seta seria redundante com o arco
      seta.visible = !queda;
      alvo.visible = !!queda;
      if (queda) {
        alvo.position.set(queda.x, TOPO_DA_CASA + 0.2, queda.z);
        espalhar(
          arco,
          Array.from({ length: PONTOS_DO_ARCO }, (_, i) =>
            pontoDoArco(CRATERA, alvo.position, ALTURA_DO_TIRO, (i + 1) / (PONTOS_DO_ARCO + 1)),
          ),
        );
      } else espalhar(arco, []);
      grupo.visible = true;
    },
  };
}
