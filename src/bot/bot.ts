/** ESBOÇO: da frente "regras". */
import type { Acao, EstadoJogo } from '../engine/tipos';
import type { Nivel } from '../shared/config';

export function escolherAcao(_estado: EstadoJogo, _nivel: Nivel): Acao {
  throw new Error('não implementado');
}
