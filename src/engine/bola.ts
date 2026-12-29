/** Balística da bola de fogo: a mesma conta serve ao motor, à mira e à animação. */
import type { PontoChao } from './tipos';
import { ALCANCE_MAXIMO, ALCANCE_MINIMO } from './trilha';

export function pontoDeQueda(angulo: number, forca: number): PontoChao {
  const a = (angulo * Math.PI) / 180;
  const r = ALCANCE_MINIMO + ((ALCANCE_MAXIMO - ALCANCE_MINIMO) * forca) / 100;
  const duas = (n: number) => Math.round(n * 100) / 100;
  return { x: duas(r * Math.cos(a)), z: duas(r * Math.sin(a)) };
}

/** Inverso de `pontoDeQueda`: o ângulo e a força que caem mais perto de `alvo`. */
export function miraPara(alvo: PontoChao): { angulo: number; forca: number } {
  const forca = (100 * (Math.hypot(alvo.x, alvo.z) - ALCANCE_MINIMO)) / (ALCANCE_MAXIMO - ALCANCE_MINIMO);
  const angulo = (Math.atan2(alvo.z, alvo.x) * 180) / Math.PI;
  return { angulo: (Math.round(angulo) + 360) % 360, forca: Math.min(100, Math.max(0, Math.round(forca))) };
}
