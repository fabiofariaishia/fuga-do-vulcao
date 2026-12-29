import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CASAS } from '../../src/engine/trilha';
import {
  arrumar, casasCobertas, faceParaCima, miraDoEstilingue, ORDEM_DA_LAVA, pontoDoArco, quaternionDaFace,
  RAIO_DA_BASE_DO_VULCAO, RAIO_DA_CASA, RAIO_DO_EXPLORADOR,
} from '../../src/scene/geometria';

const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

describe('geometria da ilha', () => {
  it('as casas não se sobrepõem nem entram no vulcão', () => {
    expect(RAIO_DA_CASA).toBeGreaterThan(0.4);
    CASAS.forEach((a, i) => {
      expect(Math.hypot(a.x, a.z) - RAIO_DA_CASA).toBeGreaterThan(RAIO_DA_BASE_DO_VULCAO);
      CASAS.slice(i + 1).forEach((b) => expect(dist(a, b)).toBeGreaterThanOrEqual(2 * RAIO_DA_CASA));
    });
  });

  it('até 4 exploradores na mesma casa ficam legíveis, sem se sobrepor', () => {
    for (const n of [1, 2, 3, 4]) {
      const lugares = arrumar(Array.from({ length: n }, () => ({ casa: 8, eliminado: false })));
      lugares.forEach((a, i) => {
        expect(a.escala).toBeGreaterThanOrEqual(n === 1 ? 1.3 : 0.85);
        expect(dist(a, CASAS[8]!)).toBeLessThanOrEqual(0.95);
        lugares.slice(i + 1).forEach((b) => {
          expect(dist(a, b)).toBeGreaterThanOrEqual(RAIO_DO_EXPLORADOR * (a.escala + b.escala) - 1e-9);
        });
      });
    }
  });

  it('quem está sozinho fica no meio da casa e o eliminado some', () => {
    const [a, b] = arrumar([{ casa: 8, eliminado: false }, { casa: 8, eliminado: true }]);
    expect(a).toMatchObject({ x: CASAS[8]!.x, z: CASAS[8]!.z });
    expect(a!.escala).toBeGreaterThan(1);
    expect(b!.escala).toBe(0);
  });

  it('o arco sai do ponto de partida, sobe e cai exatamente no destino', () => {
    const de = new Vector3(0, 3, 0);
    const para = new Vector3(5.2, 0.2, -3.1);
    expect(pontoDoArco(de, para, 4, 0).distanceTo(de)).toBeCloseTo(0);
    expect(pontoDoArco(de, para, 4, 1).distanceTo(para)).toBeCloseTo(0);
    expect(pontoDoArco(de, para, 4, 0.5).y).toBeCloseTo(1.6 + 4);
  });

  it('o estilingue lança para o lado contrário do arrasto, em inteiros', () => {
    const zero = { x: 0, z: 0 };
    expect(miraDoEstilingue(zero, { x: -2, z: 0 }, 100, 200)).toEqual({ angulo: 0, forca: 50 });
    expect(miraDoEstilingue(zero, { x: 0, z: -2 }, 200, 200)).toEqual({ angulo: 90, forca: 100 });
    expect(miraDoEstilingue(zero, { x: 0, z: 3 }, 900, 200)).toEqual({ angulo: 270, forca: 100 });
    // 359,7 graus arredonda para 0, nunca 360
    expect(miraDoEstilingue(zero, { x: -100, z: 0.5 }, 33.4, 200)).toEqual({ angulo: 0, forca: 17 });
  });

  it('sem arrasto a mira é zero', () => {
    expect(miraDoEstilingue({ x: 1, z: 1 }, { x: 1, z: 1 }, 0, 200)).toEqual({ angulo: 0, forca: 0 });
  });

  it('a lava cobre as casas em ordem de avanço, contando os atalhos', () => {
    expect(ORDEM_DA_LAVA).toHaveLength(CASAS.length);
    ORDEM_DA_LAVA.slice(1).forEach((id, i) => expect(CASAS[id]!.avanco).toBeGreaterThanOrEqual(CASAS[ORDEM_DA_LAVA[i]!]!.avanco));
    expect(casasCobertas(-1)).toBe(0);
    expect(casasCobertas(0)).toBe(1);
    expect(casasCobertas(1)).toBe(CASAS.length);
    const meio = ORDEM_DA_LAVA.slice(0, casasCobertas(CASAS[61]!.avanco));
    expect(meio).toContain(61);
    expect(meio).not.toContain(30);
  });

  it('o dado para com a face sorteada para cima', () => {
    for (let v = 1; v <= 6; v++) {
      const q = quaternionDaFace(v);
      expect(faceParaCima(q)).toBe(v);
      const girado = q.clone().premultiply(quaternionDaFace(1).setFromAxisAngle(new Vector3(0, 1, 0), 0.7));
      expect(faceParaCima(girado)).toBe(v);
    }
  });
});
