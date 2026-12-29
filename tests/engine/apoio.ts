import { aplicar, novoJogo } from '../../src/engine/motor';
import type { EstadoJogo, Evento, JogadorEstado, TipoCarta } from '../../src/engine/tipos';
import { AJUDAS, CORES, type Ajudas, type Cor, type Modo } from '../../src/shared/config';

export function jogo(ajudas: Partial<Ajudas> = {}, n = 2, modo: Modo = 'aventura', semente = 1): EstadoJogo {
  return novoJogo({ modo, ...AJUDAS.familia, ...ajudas }, CORES.slice(0, n), semente);
}

/** Jogador de índice `i` na ordem de jogada. */
export function j(e: EstadoJogo, i: number): JogadorEstado {
  return e.jogadores[i]!;
}

export function por(e: EstadoJogo, i: number, casa: number, cartas: TipoCarta[] = []): void {
  Object.assign(j(e, i), { casa, cartas });
}

/** Lança o dado com o valor forçado. */
export function andar(e: EstadoJogo, valor: number) {
  return aplicar({ ...e, valorEscolhido: valor }, { tipo: 'rolar' });
}

export const doTipo = <T extends Evento['tipo']>(eventos: Evento[], tipo: T) =>
  eventos.filter((x): x is Extract<Evento, { tipo: T }> => x.tipo === tipo);

export const corDe = (e: EstadoJogo, i: number): Cor => j(e, i).cor;
