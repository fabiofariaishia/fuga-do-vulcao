import { describe, expect, it } from 'vitest';
import type { Nivel } from '../../src/shared/config';
import { disputa } from '../medicao/partidas';

/** Em lotes, para devolver a vez ao Node entre eles. As partidas são sempre as mesmas. */
async function vitorias(a: Nivel, b: Nivel, partidas: number): Promise<number> {
  const LOTE = 100;
  let total = 0;
  for (let desde = 0; desde < partidas; desde += LOTE) {
    total += disputa(a, b, LOTE, undefined, desde) * LOTE;
    await new Promise((pronto) => setImmediate(pronto));
  }
  return total / partidas;
}

// Medido com 4000 partidas (docs/regras.md): difícil x médio 62 %, médio x fácil 60 %.
describe('níveis dos robôs', () => {
  it('médio vence fácil', async () => {
    expect(await vitorias('medio', 'facil', 2000)).toBeGreaterThan(0.57);
  }, 300000);

  it('difícil vence médio', async () => {
    expect(await vitorias('dificil', 'medio', 800)).toBeGreaterThan(0.58);
  }, 300000);
});
