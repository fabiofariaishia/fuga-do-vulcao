/** Balística da bola de fogo: a mesma conta serve ao motor, à mira e à animação. */
import type { PontoChao } from './tipos';
import { ALCANCE_MAXIMO, ALCANCE_MINIMO } from './trilha';

export function pontoDeQueda(angulo: number, forca: number): PontoChao {
  const a = (angulo * Math.PI) / 180;
  const r = ALCANCE_MINIMO + ((ALCANCE_MAXIMO - ALCANCE_MINIMO) * forca) / 100;
  const duas = (n: number) => Math.round(n * 100) / 100;
  return { x: duas(r * Math.cos(a)), z: duas(r * Math.sin(a)) };
}
