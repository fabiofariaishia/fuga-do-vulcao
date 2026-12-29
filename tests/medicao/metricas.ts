/** As medidas de ritmo e equilíbrio, usadas por `balanco.ts`. */
import { aplicar } from '../../src/engine/motor';
import type { EstadoJogo } from '../../src/engine/tipos';
import { BARCO, CASAS } from '../../src/engine/trilha';
import { escolherAcao } from '../../src/bot/bot';
import { FALTA } from '../../src/bot/avaliar';
import { CORES, type Cor, type Nivel, type Regras } from '../../src/shared/config';
import { jogarPartida } from './partidas';

export const SEGUNDOS_POR_VEZ = 7;
export const quantil = (v: number[], q: number) => [...v].sort((a, b) => a - b)[Math.floor(q * (v.length - 1))]!;
export const media = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
export const pc = (v: number) => `${(100 * v).toFixed(1)}%`;
const minutos = (lancamentos: number) => (lancamentos * SEGUNDOS_POR_VEZ) / 60;

export function medirRitmo(regras: Regras, jogadores: number, partidas: number, nivel: Nivel = 'medio') {
  const niveis = Object.fromEntries(CORES.slice(0, jogadores).map((c) => [c, nivel]));
  const lancamentos: number[] = [];
  const rodadas: number[] = [];
  const trocas: number[] = [];
  const bolas: number[] = [];
  const porPosicao = Array<number>(jogadores).fill(0);
  let comEliminado = 0;
  let pelaLava = 0;
  for (let s = 0; s < partidas; s++) {
    let lider: Cor | null = null;
    let t = 0;
    let b = 0;
    let eliminou = false;
    let decidiu = false;
    const { inicio, fim } = jogarPartida(regras, niveis, s, (e, eventos) => {
      b += eventos.filter((x) => x.tipo === 'bolaDeFogo').length;
      if (eventos.some((x) => x.tipo === 'eliminado')) {
        eliminou = true;
        decidiu ||= e.fase === 'fim';
      }
      const vivos = e.jogadores.filter((j) => !j.eliminado);
      const menor = Math.min(...vivos.map((j) => FALTA[j.casa]!));
      const primeiros = vivos.filter((j) => FALTA[j.casa] === menor);
      // só conta quando alguém passa a liderar sozinho
      if (primeiros.length === 1 && primeiros[0]!.cor !== lider) {
        if (lider) t++;
        lider = primeiros[0]!.cor;
      }
    });
    lancamentos.push(fim.lancamentos);
    rodadas.push(fim.rodada);
    trocas.push(t);
    bolas.push(b);
    if (eliminou) comEliminado++;
    if (decidiu) pelaLava++;
    porPosicao[inicio.jogadores.findIndex((j) => j.cor === fim.vencedor)]!++;
  }
  return {
    'min mediana': +minutos(quantil(lancamentos, 0.5)).toFixed(1),
    'min p90': +minutos(quantil(lancamentos, 0.9)).toFixed(1),
    lancamentos: +media(lancamentos).toFixed(1),
    rodadas: +media(rodadas).toFixed(1),
    'trocas de líder': +media(trocas).toFixed(1),
    'bolas de fogo': +media(bolas).toFixed(1),
    'vitórias por ordem': porPosicao.map((v) => +((100 * v) / partidas).toFixed(1)),
    'com eliminado': pc(comEliminado / partidas),
    'decidida pela lava': pc(pelaLava / partidas),
  };
}

/** Lançamentos que um explorador sozinho gasta, a partir de `estado`, até passar de `meta`. */
function corrida(estado: EstadoJogo, meta: number): number {
  let e = estado;
  const cor = e.jogadores[e.vez]!.cor;
  let n = 0;
  for (let i = 0; i < 200 && e.fase !== 'fim'; i++) {
    const eu = e.jogadores.find((j) => j.cor === cor)!;
    if (FALTA[eu.casa]! <= BARCO - meta && CASAS[eu.casa]!.id < BARCO) break;
    const acao = e.jogadores[e.vez]!.cor === cor ? escolherAcao(e, 'medio') : ({ tipo: 'rolar' } as const);
    if (e.jogadores[e.vez]!.cor === cor && acao.tipo === 'rolar') n++;
    e = aplicar(e, acao).estado;
    // os outros não jogam: a vez volta direto
    if (e.fase === 'jogar') e = { ...e, vez: e.jogadores.findIndex((j) => j.cor === cor), rodada: 1 };
  }
  return n;
}

/**
 * Nas bifurcações de partidas reais, repete a corrida pelos dois lados com o mesmo acaso, até 4 casas
 * depois do encontro. Devolve a fração em que o atalho chega antes (empate vale meio).
 */
export function medirAtalhos(regras: Regras, partidas: number) {
  const nota = new Map<number, [number, number]>();
  const niveis = Object.fromEntries(CORES.map((c) => [c, 'medio' as Nivel]));
  for (let s = 0; s < partidas; s++) {
    let antes: EstadoJogo | null = null;
    jogarPartida(regras, niveis, s, (e) => {
      if (e.fase !== 'caminho' || antes === e) return;
      antes = e;
      const casa = e.jogadores[e.vez]!.casa;
      const meta = (casa === 14 ? 22 : 44) + 4;
      const [principal, atalho] = CASAS[casa]!.proximas as [number, number];
      const pelo = (lado: number) => corrida(aplicar(e, { tipo: 'caminho', casa: lado }).estado, meta);
      const d = pelo(principal) - pelo(atalho);
      const n = nota.get(casa) ?? [0, 0];
      nota.set(casa, [n[0] + (d > 0 ? 1 : d === 0 ? 0.5 : 0), n[1] + 1]);
    });
  }
  return Object.fromEntries([...nota].map(([casa, [v, n]]) => [`atalho da casa ${casa}`, pc(v / n)]));
}
