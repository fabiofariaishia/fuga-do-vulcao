import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CameraDoJogo } from '../../src/scene/camera';
import { LUGAR_DO_DADO, RAIO_DA_BANDEJA } from '../../src/scene/geometria';

/** As quatro medidas das capturas e o tablet em pé. */
const TELAS = [[1280, 800], [800, 1280], [412, 915], [915, 412], [711, 1138]] as const;
const RESPIRO = 8;

describe('bandeja do dado', () => {
  it.each(TELAS)('em %ix%i aparece inteira, com respiro', (largura, altura) => {
    const camera = new CameraDoJogo();
    camera.ajustar(largura, altura, { x: 0, y: 0, largura, altura });
    camera.camera.updateMatrixWorld();
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const p = new Vector3(LUGAR_DO_DADO.x + RAIO_DA_BANDEJA * Math.cos(a), 0, LUGAR_DO_DADO.z + RAIO_DA_BANDEJA * Math.sin(a)).project(camera.camera);
      const [x, y] = [((p.x + 1) / 2) * largura, ((1 - p.y) / 2) * altura];
      expect(x).toBeGreaterThanOrEqual(RESPIRO);
      expect(x).toBeLessThanOrEqual(largura - RESPIRO);
      expect(y).toBeLessThanOrEqual(altura);
    }
  });
});
