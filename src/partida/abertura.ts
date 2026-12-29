/** De onde vem a partida ao abrir jogo.html: do save ou da URL. */
import { novoJogo } from '../engine/motor';
import type { EstadoJogo } from '../engine/tipos';
import type { ConfigPartida } from '../shared/config';
import { lerPartida, type DepositoPartida } from '../shared/retomada';
import { lerConfig } from './config';

export interface Abertura {
  config: ConfigPartida;
  estado: EstadoJogo;
  recusada: boolean;
  retomada: boolean;
}

/** `null`: pediram para continuar e não há partida válida. */
export function abrirPartida(busca: string, semente: () => number, d?: DepositoPartida): Abertura | null {
  if (new URLSearchParams(busca).has('retomar')) {
    const salva = lerPartida(d);
    return salva && { config: salva.config, estado: salva.estado, recusada: false, retomada: true };
  }
  const { config, recusada } = lerConfig(busca);
  const cores = config.participantes.map((p) => p.cor);
  // a semente nasce aqui fora: o motor não usa relógio nem Math.random
  const estado = novoJogo(config.regras, cores, config.semente ?? semente());
  return { config, estado, recusada, retomada: false };
}
