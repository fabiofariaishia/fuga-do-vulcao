/** ESBOÇO: da frente "regras". Confere um estado salvo; `null` se não servir. */
import type { ConfigPartida } from '../shared/config';
import type { EstadoJogo } from './tipos';

export function validarEstado(_config: ConfigPartida, _valor: unknown): EstadoJogo | null {
  throw new Error('não implementado');
}
