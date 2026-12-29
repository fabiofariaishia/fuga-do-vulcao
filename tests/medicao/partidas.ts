/** Joga partidas inteiras entre robôs; serve aos testes e à medição. */
import { escolherAcao } from '../../src/bot/bot';
import { aplicar, novoJogo } from '../../src/engine/motor';
import type { EstadoJogo, Evento } from '../../src/engine/tipos';
import { CORES, REGRAS_PADRAO, type Cor, type Nivel, type Regras } from '../../src/shared/config';

export function jogarPartida(
  regras: Regras, niveis: Partial<Record<Cor, Nivel>>, semente: number,
  observar?: (e: EstadoJogo, eventos: Evento[]) => void,
): { inicio: EstadoJogo; fim: EstadoJogo } {
  const cores = CORES.filter((c) => niveis[c]);
  const inicio = novoJogo(regras, cores, semente);
  let e = inicio;
  for (let i = 0; e.fase !== 'fim'; i++) {
    if (i > 5000) throw new Error(`partida sem fim: semente ${semente}`);
    const r = aplicar(e, escolherAcao(e, niveis[e.jogadores[e.vez]!.cor]!));
    e = r.estado;
    observar?.(e, r.eventos);
  }
  return { inicio, fim: e };
}

/** Fração de vitórias de `a` contra `b`, dois a dois, alternando as cores. */
export function disputa(a: Nivel, b: Nivel, partidas: number, regras: Regras = REGRAS_PADRAO.aventura, desde = 0): number {
  let vitorias = 0;
  for (let s = desde; s < desde + partidas; s++) {
    const corDeA: Cor = s % 2 ? 'vermelho' : 'verde';
    const corDeB: Cor = s % 2 ? 'verde' : 'vermelho';
    if (jogarPartida(regras, { [corDeA]: a, [corDeB]: b }, s).fim.vencedor === corDeA) vitorias++;
  }
  return vitorias / partidas;
}
