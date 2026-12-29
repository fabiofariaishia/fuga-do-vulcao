/** Uma ação em andamento: o estado (já copiado) que vai sendo alterado e os eventos que saem. */
import type { Cor } from '../shared/config';
import { sortear } from './aleatorio';
import type { EstadoJogo, Evento, JogadorEstado, TipoCasa } from './tipos';
import { BARCO, CASAS } from './trilha';

export interface Contexto {
  e: EstadoJogo;
  eventos: Evento[];
}

export function copiar(e: EstadoJogo): EstadoJogo {
  return {
    ...e,
    regras: { ...e.regras },
    jogadores: e.jogadores.map((j) => ({ ...j, cartas: [...j.cartas] })),
    dados: [...e.dados],
    desmoronadas: [...e.desmoronadas],
    bananas: [...e.bananas],
  };
}

/** Número em [0, 1), avançando a semente do estado. */
export function acaso({ e }: Contexto): number {
  const r = sortear(e.semente);
  e.semente = r.semente;
  return r.valor;
}

export const inteiro = (c: Contexto, n: number) => Math.floor(acaso(c) * n);
export const avanco = (j: JogadorEstado) => CASAS[j.casa]!.avanco;
/** Distância em casas entre o avanço de dois jogadores. */
export const casasAFrente = (a: JogadorEstado, b: JogadorEstado) => (avanco(a) - avanco(b)) * BARCO;
export const vivos = (e: EstadoJogo) => e.jogadores.filter((j) => !j.eliminado);
export const daCor = (e: EstadoJogo, cor: Cor | undefined) => e.jogadores.find((j) => j.cor === cor);

/** Do primeiro ao último: por avanço; no empate, está atrás quem joga depois. */
export const classificacao = (e: EstadoJogo) => vivos(e).sort((a, b) => avanco(b) - avanco(a));
export const lider = (e: EstadoJogo) => classificacao(e)[0]!;
export const ultimo = (e: EstadoJogo) => classificacao(e).at(-1)!;

/** Tipo que vale agora: casa desmoronada é `buraco`. */
export function tipoAtual(e: EstadoJogo, casa: number): TipoCasa {
  return e.desmoronadas.includes(casa) ? 'buraco' : CASAS[casa]!.tipo;
}

export function vencer(c: Contexto, j: JogadorEstado): void {
  Object.assign(c.e, { vencedor: j.cor, fase: 'fim', passosRestantes: 0, valorEscolhido: null });
  c.eventos.push({ tipo: 'venceu', cor: j.cor });
}
