/** Robôs fácil (quase ao acaso) e médio (prioridades simples). */
import { sortear } from '../engine/aleatorio';
import { miraPara, pontoDeQueda } from '../engine/bola';
import { acoesLegais } from '../engine/motor';
import type { Acao, EstadoJogo, JogadorEstado } from '../engine/tipos';
import { CASAS } from '../engine/trilha';
import { FALTA } from './avaliar';

/** Quantas vezes cada um se lembra das cartas e o quanto a mão do médio treme (graus e força). */
const USA_CARTA = { facil: 0.05, medio: 0.35 };
const TREMOR = { angulo: 16, forca: 22 };

/** Números do robô, tirados só do que está à vista: a `semente` da partida não é lida. */
function dados(e: EstadoJogo): () => number {
  let semente = e.jogadores.reduce((h, j) => Math.imul(h ^ (j.casa * 7 + j.cartas.length), 0x01000193), 0x811c9dc5);
  semente = (semente ^ (e.lancamentos * 8191 + e.rodada * 131 + e.vez)) >>> 0;
  return () => {
    const r = sortear(semente);
    semente = r.semente;
    return r.valor;
  };
}

export function escolherFacil(e: EstadoJogo): Acao {
  const sorte = dados(e);
  if (e.fase === 'mirar') {
    return { tipo: 'lancar', angulo: Math.floor(sorte() * 360), forca: Math.floor(sorte() * 101) };
  }
  const acoes = acoesLegais(e);
  // na vez, quase sempre só lança o dado; a carta que usa é qualquer uma
  if (e.fase === 'jogar' && (acoes.length === 1 || sorte() >= USA_CARTA.facil)) return acoes[0]!;
  const opcoes = e.fase === 'jogar' ? acoes.slice(1) : acoes;
  return opcoes[Math.floor(sorte() * opcoes.length)]!;
}

/** Adversários do mais adiantado para o mais atrasado. */
function adversarios(e: EstadoJogo): JogadorEstado[] {
  const eu = e.jogadores[e.vez]!;
  return e.jogadores.filter((j) => j !== eu && !j.eliminado).sort((a, b) => FALTA[a.casa]! - FALTA[b.casa]!);
}

/** O adversário mais adiantado que não está protegido. */
function presa(e: EstadoJogo): JogadorEstado | undefined {
  return adversarios(e).find((o) => !o.protegido);
}

export function escolherMedio(e: EstadoJogo): Acao {
  const eu = e.jogadores[e.vez]!;
  const sorte = dados(e);
  if (e.fase === 'mirar') {
    const alvo = presa(e);
    // sem alvo: joga para o lado oposto ao dele mesmo
    const { angulo, forca } = miraPara(
      alvo ? CASAS[alvo.casa]! : pontoDeQueda(miraPara(CASAS[eu.casa]!).angulo + 180, 100));
    // a mão não é perfeita
    return {
      tipo: 'lancar',
      angulo: (angulo + Math.round(sorte() * 2 * TREMOR.angulo - TREMOR.angulo) + 360) % 360,
      forca: Math.min(100, Math.max(0, forca + Math.round(sorte() * 2 * TREMOR.forca - TREMOR.forca))),
    };
  }
  const acoes = acoesLegais(e);
  // na bifurcação, o caminho principal, que conhece
  if (e.fase === 'caminho') return acoes[0]!;

  if (sorte() >= USA_CARTA.medio) return acoes[0]!;
  const [frente] = adversarios(e);
  const vantagem = frente ? FALTA[eu.casa]! - FALTA[frente.casa]! : 0;
  const carta = (nome: string, serve: (a: Extract<Acao, { tipo: 'usarCarta' }>) => boolean = () => true) =>
    acoes.find((a) => a.tipo === 'usarCarta' && eu.cartas[a.indice] === nome && serve(a));
  const atras = adversarios(e).some((o) => {
    const d = FALTA[o.casa]! - FALTA[eu.casa]!;
    return d > 0 && d <= 6;
  });
  return (
    carta('troca', (a) => vantagem >= 8 && a.alvo === presa(e)?.cor) ??
    carta('dadoDuplo') ??
    carta('botas') ??
    carta('dadoEscolhido', (a) => a.valor === 6) ??
    carta('ima', (a) => a.alvo === presa(e)?.cor) ??
    (presa(e) ? carta('bolaDeFogo') : undefined) ??
    (atras ? carta('banana') : undefined) ??
    acoes[0]!
  );
}
