/**
 * O explorador: uma peça fundida com cor por vértice, usada pela cena e pela prévia das telas.
 * As roupas usam só tons da cor do jogador; o que muda entre as opções é a forma e a estampa.
 */
import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  LatheGeometry,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Aparencia, Cor } from '../shared/config';
import { HEX_COR } from '../ui/cores';
import { fundir, pintar, vara } from './materiais';

const PELE = '#ffcf9e';
const CABELO = '#6b3b1f';
const OLHO = '#2a1c22';
const BRANCO = '#fff8ec';
const SAPATO = '#4a2e1c';
const BOCHECHA = '#f59a7a';
/** Cores que não são do jogador: pele, cabelo, olhos, detalhes, sapato e bochecha. */
export const NEUTROS: readonly string[] = [PELE, CABELO, OLHO, BRANCO, SAPATO, BOCHECHA];

interface Tons {
  cor: Cor;
  base: Color;
  claro: Color;
  escuro: Color;
}

type Cores = Color | string;

const bola = (r: number, x: number, y: number, z: number, cor: Cores, lados = 12) =>
  pintar(new SphereGeometry(r, lados, Math.max(6, lados - 4)).translate(x, y, z), cor);

const tubo = (topo: number, pe: number, deY: number, ateY: number, cor: Cores, lados = 16, x = 0, z = 0) =>
  pintar(new CylinderGeometry(topo, pe, ateY - deY, lados).translate(x, (deY + ateY) / 2, z), cor);

const caixa = (l: number, a: number, p: number, x: number, y: number, z: number, cor: Cores) =>
  pintar(new BoxGeometry(l, a, p).translate(x, y, z), cor);

const giro = (perfil: readonly (readonly [number, number])[], cor: Cores, lados = 18, de = 0, ate = Math.PI * 2) =>
  pintar(new LatheGeometry(perfil.map(([r, y]) => new Vector2(r, y)), lados, de, ate), cor);

/** O símbolo da cor (o mesmo das telas), deitado em z = 0 e de frente para +z. */
function simbolo(cor: Cor, raio: number): BufferGeometry {
  const lados = { vermelho: 16, verde: 3, amarelo: 4, azul: 4 }[cor];
  const inicio = { vermelho: 0, verde: Math.PI / 2, amarelo: Math.PI / 4, azul: 0 }[cor];
  return new CircleGeometry(raio, lados, inicio);
}

/** Disco branco com o símbolo, virado para onde `inclinar` mandar. */
function selo(t: Tons, raio: number, inclinar: number, y: number, z: number): BufferGeometry[] {
  const disco = new CircleGeometry(raio, 16);
  return [pintar(disco, BRANCO), pintar(simbolo(t.cor, raio * 0.74).translate(0, 0, 0.006), t.base)].map((g) =>
    g.rotateX(inclinar).translate(0, y, z),
  );
}

function pernas(): BufferGeometry[] {
  return [-0.17, 0.17].flatMap((x) => [
    tubo(0.1, 0.09, 0.1, 0.66, PELE, 10, x),
    pintar(new SphereGeometry(0.14, 12, 8).scale(1, 0.72, 1.35).translate(x, 0.1, 0.05), SAPATO),
  ]);
}

/** Bermudas e saias: do quadril para baixo. */
function parteDeBaixo(t: Tons, baixo: Aparencia['baixo']): BufferGeometry[] {
  const cintura = tubo(0.3, 0.31, 0.76, 0.88, t.escuro);
  if (baixo === 'bermuda') {
    return [cintura, ...[-0.17, 0.17].map((x) => tubo(0.17, 0.17, 0.48, 0.8, t.escuro, 12, x))];
  }
  if (baixo === 'bermudaBolsos') {
    return [
      cintura,
      ...[-0.17, 0.17].flatMap((x) => [
        tubo(0.17, 0.16, 0.3, 0.8, t.escuro, 12, x),
        caixa(0.14, 0.22, 0.24, x * 2.3, 0.5, 0.02, t.claro),
        caixa(0.16, 0.06, 0.26, x * 2.3, 0.63, 0.02, t.base),
      ]),
    ];
  }
  if (baixo === 'saia') {
    return [cintura, giro([[0.5, 0.42], [0.31, 0.82]], t.escuro), giro([[0.53, 0.38], [0.5, 0.44]], t.claro)];
  }
  // pregas: gomos alternados em dois tons, com a barra em bico
  return [
    cintura,
    ...Array.from({ length: 14 }, (_, i) =>
      giro(
        [[i % 2 ? 0.56 : 0.47, i % 2 ? 0.42 : 0.38], [0.3, 0.83]],
        i % 2 ? t.claro : t.escuro,
        2,
        (i / 14) * Math.PI * 2,
        Math.PI / 7,
      ),
    ),
  ];
}

const TRONCO: readonly (readonly [number, number])[] = [[0.33, 0.84], [0.34, 0.96], [0.31, 1.12], [0.25, 1.27], [0.14, 1.36], [0, 1.38]];

/** Raio do tronco na altura `y`, para pôr a estampa sobre ele. */
function raioDoTronco(y: number): number {
  for (let i = 0; i + 1 < TRONCO.length; i++) {
    const [r0, y0] = TRONCO[i]!;
    const [r1, y1] = TRONCO[i + 1]!;
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return 0;
}

function blusa(t: Tons, modelo: Aparencia['blusa']): BufferGeometry[] {
  const gola = pintar(new TorusGeometry(0.17, 0.035, 6, 16).rotateX(Math.PI / 2).translate(0, 1.34, 0), BRANCO);
  const distintivo = selo(t, 0.11, -0.28, 1.12, 0.335);
  const manga = modelo === 'colete' ? t.claro : t.base;
  const bracos = [-1, 1].flatMap((lado) => [
    vara(new Vector3(lado * 0.24, 1.24, 0), new Vector3(lado * 0.43, 0.98, 0.04), 0.11, manga, 0.085, 8),
    bola(0.085, lado * 0.47, 0.9, 0.05, PELE, 10),
  ]);
  if (modelo === 'listrada') {
    const faixas = [0.84, 0.93, 1.02, 1.11, 1.2, 1.29, 1.38];
    return [
      ...faixas.slice(1).map((ate, i) => {
        const de = faixas[i]!;
        const topo = ate >= 1.38 ? 0.1 : raioDoTronco(ate);
        return giro([[raioDoTronco(de), de], [topo, ate]], i % 2 ? t.claro : t.base);
      }),
      ...bracos, gola, ...distintivo,
    ];
  }
  if (modelo === 'colete') {
    // camisa clara com o colete escuro aberto na frente
    const colete = TRONCO.slice(0, 5).map(([r, y]) => [r + 0.035, y] as const);
    return [
      giro(TRONCO, t.claro), ...bracos, giro(colete, t.escuro, 18, 0.55, Math.PI * 2 - 1.1),
      ...[-0.19, 0.19].map((x) => caixa(0.1, 0.09, 0.06, x, 0.98, 0.32, BRANCO)),
      gola, ...selo(t, 0.11, -0.28, 1.12, 0.33),
    ];
  }
  const tronco = [giro(TRONCO, t.base), ...bracos, gola, ...distintivo];
  if (modelo === 'lisa') return tronco;
  // florida: flores graúdas em volta
  const flores = [[0.75, 0.96], [-0.75, 1.0], [1.7, 1.16], [-1.7, 1.12], [2.6, 0.97], [-2.6, 1.15], [3.14, 1.0], [0.55, 1.22], [-0.55, 1.24]];
  return [
    ...tronco,
    ...flores.flatMap(([a, y]) => {
      const r = raioDoTronco(y!) + 0.01;
      const por = (g: BufferGeometry) => g.rotateY(a!).translate(Math.sin(a!) * r, y!, Math.cos(a!) * r);
      const petalas = Array.from({ length: 5 }, (_, i) => {
        const p = (i / 5) * Math.PI * 2;
        return pintar(por(new CircleGeometry(0.042, 8).translate(Math.cos(p) * 0.05, Math.sin(p) * 0.05, 0.004)), BRANCO);
      });
      return [...petalas, pintar(por(new CircleGeometry(0.032, 8).translate(0, 0, 0.012)), t.escuro)];
    }),
  ];
}

function cabeca(t: Tons, corpo: Aparencia['corpo']): BufferGeometry[] {
  const partes = [
    bola(0.36, 0, 1.68, 0, PELE, 18),
    bola(0.058, -0.13, 1.71, 0.335, OLHO, 8),
    bola(0.058, 0.13, 1.71, 0.335, OLHO, 8),
    bola(0.06, -0.21, 1.6, 0.285, BOCHECHA, 8),
    bola(0.06, 0.21, 1.6, 0.285, BOCHECHA, 8),
    pintar(new TorusGeometry(0.09, 0.02, 5, 10, Math.PI).rotateZ(Math.PI).translate(0, 1.6, 0.34), OLHO),
    // o cabelo cobre a nuca e o alto, deixando o rosto
    pintar(new SphereGeometry(0.385, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58).rotateX(-0.75).translate(0, 1.69, -0.01), CABELO),
  ];
  if (corpo === 'feminino') {
    // marias-chiquinhas com laço: aparecem por fora de qualquer chapéu
    for (const lado of [-1, 1]) {
      partes.push(
        pintar(new SphereGeometry(0.14, 12, 9).scale(1, 1.35, 1).rotateZ(lado * 0.35).translate(lado * 0.43, 1.5, -0.03), CABELO),
        bola(0.07, lado * 0.37, 1.66, 0, t.claro, 8),
      );
    }
  } else {
    // topete
    partes.push(pintar(new ConeGeometry(0.12, 0.24, 8).rotateX(1.2).translate(0.05, 1.98, 0.27), CABELO));
  }
  return partes;
}

/** Chapéus, montados em volta do alto da cabeça e caídos para a nuca, para o rosto aparecer de cima. */
function chapeu(t: Tons, modelo: Aparencia['chapeu']): BufferGeometry[] {
  const partes: BufferGeometry[] = [];
  const domo = (r: number, y: number, cor: Cores, altura = 1) =>
    pintar(new SphereGeometry(r, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, altura, 1).translate(0, y, 0), cor);
  if (modelo === 'explorador') {
    const caqui = t.base.clone().lerp(new Color('#ffffff'), 0.12);
    partes.push(
      tubo(0.44, 0.47, 1.9, 1.96, caqui, 22), domo(0.31, 1.96, caqui), tubo(0.315, 0.32, 1.96, 2.04, t.escuro, 18),
      bola(0.05, 0, 2.28, 0, t.escuro, 8), ...selo(t, 0.13, -0.75, 2.2, 0.245),
    );
  } else if (modelo === 'palha') {
    // aba larga e plana de palha, com a copa baixa de topo reto
    partes.push(
      tubo(0.535, 0.535, 1.89, 1.93, t.claro, 24),
      // trançado: anéis escuros na aba
      ...[0.51, 0.39].map((r) => pintar(new TorusGeometry(r, 0.022, 4, 24).rotateX(Math.PI / 2).translate(0, 1.932, 0), t.escuro)),
      tubo(0.23, 0.27, 1.93, 2.17, t.claro, 14), tubo(0.272, 0.285, 1.95, 2.05, t.base, 14),
      ...selo(t, 0.14, -Math.PI / 2, 2.176, 0),
    );
  } else if (modelo === 'bone') {
    partes.push(
      domo(0.385, 1.83, t.base, 0.92), tubo(0.388, 0.388, 1.83, 1.9, t.escuro, 18),
      pintar(new CylinderGeometry(0.29, 0.29, 0.06, 14, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.15).translate(0, 1.87, 0.24), t.escuro),
      bola(0.055, 0, 2.19, 0, BRANCO, 8), ...selo(t, 0.14, -0.7, 2.09, 0.29),
    );
  } else {
    // chapéu de pirata: aba alta em meia-lua na frente e atrás, com pontas e a caveira
    const noite = t.base.clone().multiplyScalar(0.2);
    const meiaLua = (raio: number, alto: number, z: number, cor: Cores) =>
      pintar(
        new CylinderGeometry(raio, raio, 0.06, 20, 1, false, Math.PI / 2, Math.PI)
          .rotateX(Math.PI / 2)
          .scale(1, alto, 1)
          .translate(0, 1.92, z),
        cor,
      );
    partes.push(
      tubo(0.4, 0.42, 1.89, 1.95, noite, 18), domo(0.3, 1.93, noite, 1.1),
      meiaLua(0.5, 0.8, 0.24, noite), meiaLua(0.5, 0.8, -0.2, noite),
      ...[-1, 1].map((l) => pintar(new ConeGeometry(0.07, 0.2, 8).rotateZ(-l * 1.2).translate(l * 0.45, 1.97, 0.21), t.claro)),
      bola(0.095, 0, 2.14, 0.29, BRANCO, 10), bola(0.026, -0.036, 2.15, 0.38, OLHO, 6), bola(0.026, 0.036, 2.15, 0.38, OLHO, 6),
      ...[-1, 1].map((l) => caixa(0.3, 0.05, 0.04, 0, 0, 0, BRANCO).rotateZ(l * 0.45).translate(0, 2.02, 0.29)),
      ...selo(t, 0.1, -Math.PI / 2 + 0.15, 2.29, -0.03),
    );
  }
  // tombado para trás em torno do alto da cabeça
  return partes.map((g) => g.translate(0, -1.75, 0).rotateX(-0.3).translate(0, 1.79, -0.02));
}

/** Peça de pé em y = 0, de frente para +z, com pouco menos de 2,5 de altura. */
export function montarExplorador(cor: Cor, aparencia: Aparencia): BufferGeometry {
  const base = new Color(HEX_COR[cor]);
  const t: Tons = { cor, base, claro: base.clone().lerp(new Color('#ffffff'), 0.3), escuro: base.clone().multiplyScalar(0.42) };
  return fundir([
    ...pernas(),
    ...parteDeBaixo(t, aparencia.baixo),
    ...blusa(t, aparencia.blusa),
    ...cabeca(t, aparencia.corpo),
    ...chapeu(t, aparencia.chapeu),
  ]);
}

/** Brilho de brinquedo: área pequena na tela, pode usar o material físico. */
export function materialDoExplorador(reflexo: Texture): MeshStandardMaterial {
  return new MeshStandardMaterial({ vertexColors: true, roughness: 0.34, envMap: reflexo, envMapIntensity: 0.45 });
}

export interface Previa {
  mostrar(cor: Cor, aparencia: Aparencia): void;
  /** Depois de o canvas mudar de tamanho ou voltar a aparecer. */
  redesenhar(): void;
  descartar(): void;
}

/** Um explorador sozinho, que gira com o arrasto e fica parado quando ninguém mexe. Fundo transparente. */
export function criarPrevia(canvas: HTMLCanvasElement): Previa {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const cena = new Scene();
  const gerador = new PMREMGenerator(renderer);
  const reflexo = gerador.fromScene(new RoomEnvironment(), 0.04).texture;
  gerador.dispose();
  const sol = new DirectionalLight(0xfff0d2, 1.9);
  sol.position.set(-3, 6, 5);
  cena.add(new HemisphereLight(0xfff6e4, 0x3f7a8c, 2.1), sol);

  const material = materialDoExplorador(reflexo);
  const boneco = new Mesh(new BufferGeometry(), material);
  boneco.visible = false;
  boneco.rotation.y = 0.35;
  cena.add(boneco);

  const camera = new PerspectiveCamera(28, 1, 0.1, 50);
  let quadro = 0;
  let largura = 0;
  let altura = 0;
  const desenhar = () => {
    quadro = 0;
    const [l, a] = [canvas.clientWidth, canvas.clientHeight];
    if (!l || !a) return;
    if (l !== largura || a !== altura) {
      [largura, altura] = [l, a];
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(l, a, false);
      camera.aspect = l / a;
      // cabe na altura e, em quadro estreito, na largura
      const d = 6 / Math.min(1, camera.aspect * 1.5);
      camera.position.set(0, 1.2 + d * 0.3, d * 0.95);
      camera.lookAt(0, 1.2, 0);
      camera.updateProjectionMatrix();
    }
    renderer.render(cena, camera);
  };
  const redesenhar = () => {
    quadro ||= requestAnimationFrame(desenhar);
  };

  let ultimoX: number | null = null;
  const aoApertar = (e: PointerEvent) => {
    ultimoX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  const aoMover = (e: PointerEvent) => {
    if (ultimoX === null) return;
    boneco.rotation.y += (e.clientX - ultimoX) * 0.012;
    ultimoX = e.clientX;
    redesenhar();
  };
  const aoSoltar = () => (ultimoX = null);
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', aoApertar);
  canvas.addEventListener('pointermove', aoMover);
  canvas.addEventListener('pointerup', aoSoltar);
  canvas.addEventListener('pointercancel', aoSoltar);
  canvas.addEventListener('webglcontextrestored', redesenhar);
  const observador = new ResizeObserver(redesenhar);
  observador.observe(canvas);

  return {
    mostrar(cor, aparencia) {
      boneco.geometry.dispose();
      boneco.geometry = montarExplorador(cor, aparencia);
      boneco.visible = true;
      redesenhar();
    },
    redesenhar,
    descartar() {
      cancelAnimationFrame(quadro);
      observador.disconnect();
      canvas.removeEventListener('pointerdown', aoApertar);
      canvas.removeEventListener('pointermove', aoMover);
      canvas.removeEventListener('pointerup', aoSoltar);
      canvas.removeEventListener('pointercancel', aoSoltar);
      canvas.removeEventListener('webglcontextrestored', redesenhar);
      boneco.geometry.dispose();
      material.dispose();
      reflexo.dispose();
      renderer.dispose();
    },
  };
}
