/** Os robôs. Sempre devolvem uma jogada legal para o estado. */
import type { Acao, EstadoJogo } from '../engine/tipos';
import type { Nivel } from '../shared/config';
import { escolherDificil } from './dificil';
import { escolherFacil, escolherMedio } from './simples';

const ROBOS: Readonly<Record<Nivel, (e: EstadoJogo) => Acao>> = {
  facil: escolherFacil,
  medio: escolherMedio,
  dificil: escolherDificil,
};

export function escolherAcao(estado: EstadoJogo, nivel: Nivel): Acao {
  if (estado.fase === 'fim') throw new Error('a partida já acabou');
  return ROBOS[nivel](estado);
}
