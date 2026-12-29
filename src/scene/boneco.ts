/**
 * O explorador: uma peça fundida com cor por vértice, usada pela cena e pela prévia das telas.
 * Desenho provisório: a interface já é a definitiva.
 */
import {
  BufferGeometry,
  CylinderGeometry,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  WebGLRenderer,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Aparencia, Cor } from '../shared/config';
import { HEX_COR } from '../ui/cores';
import { fundir, pintar } from './materiais';

/** Peça de pé em y = 0, de frente para +z. */
export function montarExplorador(cor: Cor, _aparencia: Aparencia): BufferGeometry {
  return fundir([
    pintar(new CylinderGeometry(0.22, 0.34, 0.75, 16).translate(0, 0.55, 0), HEX_COR[cor]),
    pintar(new SphereGeometry(0.34, 16, 12).translate(0, 1.2, 0), '#ffcf9e'),
    pintar(new CylinderGeometry(0.45, 0.45, 0.07, 20).translate(0, 1.45, 0), HEX_COR[cor]),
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
      const d = 4.9 / Math.min(1, camera.aspect * 1.35);
      camera.position.set(0, 1.05 + d * 0.34, d * 0.94);
      camera.lookAt(0, 1.05, 0);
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
