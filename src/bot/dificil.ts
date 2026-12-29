/**
 * Robô difícil: experimenta cada jogada no próprio motor e fica com a de melhor valor esperado.
 * Nunca usa a `semente` da partida, para não "adivinhar" o dado.
 */
import { miraPara } from '../engine/bola';
import { acoesLegais, aplicar } from '../engine/motor';
import type { Acao, Casa, EstadoJogo } from '../engine/tipos';
import { ANTERIORES, CASAS } from '../engine/trilha';
import type { Cor } from '../shared/config';
import { avaliar } from './avaliar';

type Lance = Extract<Acao, { tipo: 'lancar' }>;

const simular = (e: EstadoJogo, acao: Acao, amostra: number) =>
  aplicar({ ...e, semente: 9973 * (amostra + 1) }, acao).estado;

/** Somas possíveis e quantas vezes cada uma sai. */
function somas(e: EstadoJogo): [number, number][] {
  const fixo = e.valorEscolhido;
  const faces = [1, 2, 3, 4, 5, 6];
  if (!e.jogadores[e.vez]!.dadoDourado) return fixo === null ? faces.map((v) => [v, 1]) : [[fixo, 1]];
  if (fixo !== null) return faces.map((v) => [fixo + v, 1]);
  return [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((v) => [v, 6 - Math.abs(v - 7)]);
}

/** Valor esperado de lançar o dado agora. */
function aoRolar(e: EstadoJogo, cor: Cor): number {
  let total = 0;
  let pesos = 0;
  for (const [soma, peso] of somas(e)) {
    // um só "dado" com a soma: o motor resolve a jogada sem sortear nada do que importa
    const jogadores = e.jogadores.map((j, i) => (i === e.vez ? { ...j, dadoDourado: false } : j));
    const preparado = { ...e, jogadores, valorEscolhido: soma };
    total += peso * valor(simular(preparado, { tipo: 'rolar' }, soma), cor, false);
    pesos += peso;
  }
  return total / pesos;
}

/** Valor de um estado, seguindo as decisões que ainda forem deste robô. */
function valor(e: EstadoJogo, cor: Cor, podeRolar: boolean): number {
  if (e.fase === 'fim' || e.jogadores[e.vez]!.cor !== cor) return avaliar(e, cor);
  if (e.fase === 'mirar') return melhorLance(e, cor).nota;
  if (e.fase === 'caminho') {
    return Math.max(...acoesLegais(e).map((a, i) => valor(simular(e, a, i), cor, true)));
  }
  // voltou a vez de rolar: depois de uma carta, ou porque ganhou outra jogada
  return podeRolar ? aoRolar(e, cor) : avaliar(e, cor) + 3;
}

/** A casa de cada adversário e as vizinhas dela. */
function alvos(e: EstadoJogo): Casa[] {
  const casas = new Set<number>();
  for (const j of e.jogadores) {
    if (j === e.jogadores[e.vez] || j.eliminado) continue;
    for (const id of [j.casa, ANTERIORES[j.casa], CASAS[j.casa]!.proximas[0]]) {
      if (id !== undefined) casas.add(id);
    }
  }
  return [...casas].map((id) => CASAS[id]!);
}

export function melhorLance(e: EstadoJogo, cor: Cor): { acao: Lance; nota: number } {
  const amostras = e.regras.miraAssistida ? 1 : 3;
  let melhor: { acao: Lance; nota: number } | null = null;
  // só interessa mirar perto de um adversário; quem lança nunca se atinge
  for (const alvo of alvos(e)) {
    const acao: Lance = { tipo: 'lancar', ...miraPara(alvo) };
    let nota = 0;
    for (let i = 0; i < amostras; i++) {
      nota += valor(simular(e, acao, i), cor, e.depoisDaMira === 'jogar') / amostras;
    }
    if (!melhor || nota > melhor.nota) melhor = { acao, nota };
  }
  return melhor!;
}

export function escolherDificil(e: EstadoJogo): Acao {
  const cor = e.jogadores[e.vez]!.cor;
  if (e.fase === 'mirar') return melhorLance(e, cor).acao;
  const acoes = acoesLegais(e);
  if (acoes.length === 1) return acoes[0]!;
  const notas = acoes.map((a, i) => {
    if (a.tipo === 'rolar') return aoRolar(e, cor);
    return valor(simular(e, a, i), cor, true);
  });
  return acoes[notas.indexOf(Math.max(...notas))]!;
}
