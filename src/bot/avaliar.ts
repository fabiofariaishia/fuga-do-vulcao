/** Quanto uma posição vale para um explorador: usado só pelo robô difícil. */
import type { Cor } from '../shared/config';
import type { EstadoJogo, JogadorEstado } from '../engine/tipos';
import { BARCO, CASAS } from '../engine/trilha';

/** Casas que faltam até o barco, pelo caminho mais curto. */
export const FALTA: readonly number[] = (() => {
  const falta = CASAS.map(() => Infinity);
  falta[BARCO] = 0;
  for (let mudou = true; mudou; ) {
    mudou = false;
    for (const c of CASAS) {
      for (const p of c.proximas) {
        if (falta[p]! + 1 < falta[c.id]!) {
          falta[c.id] = falta[p]! + 1;
          mudou = true;
        }
      }
    }
  }
  return falta;
})();

export const VITORIA = 1000;

function posicao(e: EstadoJogo, j: JogadorEstado): number {
  let v = -FALTA[j.casa]! + 1.8 * j.cartas.length;
  if (j.escudo) v += 2;
  if (j.dadoDourado) v += 3;
  if (j.preso) v -= 3;
  if (e.lava >= 0) {
    const folga = (CASAS[j.casa]!.avanco - e.lava) * BARCO;
    if (folga < 7) v -= (7 - folga) * (e.regras.ninguemSai ? 0.5 : 4);
  }
  // cascas logo à frente atrapalham
  for (const b of e.bananas) {
    const ate = FALTA[j.casa]! - FALTA[b]!;
    if (ate > 0 && ate <= 6) v -= 0.6;
  }
  return v;
}

export function avaliar(e: EstadoJogo, cor: Cor): number {
  if (e.fase === 'fim') return e.vencedor === cor ? VITORIA : -VITORIA;
  const eu = e.jogadores.find((j) => j.cor === cor)!;
  if (eu.eliminado) return -VITORIA;
  const outros = e.jogadores.filter((j) => j !== eu && !j.eliminado).map((j) => posicao(e, j));
  const media = outros.reduce((a, b) => a + b, 0) / outros.length;
  return posicao(e, eu) - 0.7 * Math.max(...outros) - 0.3 * media;
}
