import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CameraDoJogo } from '../../src/scene/camera';
import { miraNaTela } from '../../src/scene/geometria';

const LARGURA = 1280;
const ALTURA = 800;

/** Arrasta, na tela, do vulcão até um ponto do chão no sentido `graus`. */
function arrastar(camera: CameraDoJogo, graus: number) {
  const naTela = (p: Vector3) => {
    const q = p.clone().project(camera.camera);
    return { x: ((q.x + 1) / 2) * LARGURA, y: ((1 - q.y) / 2) * ALTURA };
  };
  const a = (graus * Math.PI) / 180;
  return miraNaTela(camera.camera, { largura: LARGURA, altura: ALTURA }, naTela(new Vector3()), naTela(new Vector3(6 * Math.cos(a), 0, 6 * Math.sin(a))));
}

describe('mira pelo arrasto na tela', () => {
  it.each([0, 200])('com a vista girada em %i px, o tiro sai no sentido contrário ao arrasto no chão', (dx) => {
    const camera = new CameraDoJogo();
    camera.ajustar(LARGURA, ALTURA, { x: 0, y: 0, largura: LARGURA, altura: ALTURA });
    camera.orbitar(dx, 0);
    camera.camera.updateMatrixWorld();
    for (const graus of [30, 135, 260]) {
      const mira = arrastar(camera, graus);
      expect(mira.angulo).toBe((graus + 180) % 360);
      expect(Number.isInteger(mira.forca)).toBe(true);
      expect(mira.forca).toBeGreaterThan(0);
    }
  });
});
