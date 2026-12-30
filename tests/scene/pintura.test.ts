/** O que pesa num tablet é pintar o mesmo pixel várias vezes: estas contas seguram isso. */
import { Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { criarIlha, criarMar } from '../../src/scene/ilha';

const triangulos = (g: BufferGeometry) => {
  const p = g.getAttribute('position');
  return Array.from({ length: p.count / 3 }, (_, t) => [0, 1, 2].map((i) => new Vector3().fromBufferAttribute(p, t * 3 + i)));
};

describe('custo de pintura do cenário', () => {
  it('a ilha é desenhada de cima para baixo, para o que está escondido nem ser calculado', () => {
    const alturas = triangulos(criarIlha().geometry).map((v) => v[0]!.y + v[1]!.y + v[2]!.y);
    alturas.slice(1).forEach((y, i) => expect(y).toBeLessThanOrEqual(alturas[i]! + 1e-4));
  });

  it('o mar não pinta por baixo da ilha nem repete a cor de fundo', () => {
    let area = 0;
    for (const [a, b, c] of triangulos(criarMar().geometry)) {
      const meio = a!.clone().add(b!).add(c!).divideScalar(3);
      expect(Math.hypot(meio.x, meio.z)).toBeGreaterThan(10.8);
      area += b!.clone().sub(a!).cross(c!.clone().sub(a!)).length() / 2;
    }
    // os anéis em volta da ilha somam umas centenas; o antigo disco do mar aberto passava de 80 mil
    expect(area).toBeLessThan(600);
  });

  it('o mar é o último a ser desenhado, depois da ilha', () => {
    expect(criarIlha().renderOrder).toBeGreaterThan(0);
    expect(criarMar().renderOrder).toBeGreaterThan(criarIlha().renderOrder);
  });
});
