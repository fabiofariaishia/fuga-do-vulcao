/** Robôs fácil (quase ao acaso) e médio (prioridades simples). */
import { sortear } from '../engine/aleatorio';
import { miraPara, pontoDeQueda } from '../engine/bola';
import { acoesLegais } from '../engine/motor';
import type { Acao, EstadoJogo, JogadorEstado } from '../engine/tipos';
import { CASAS, RAIO_DO_IMPACTO } from '../engine/trilha';
import { FALTA } from './avaliar';

/** Números do robô, tirados da semente sem gastá-la. */
function dados(e: EstadoJogo): () => number {
  let semente = (e.semente ^ 0x5bd1e995 ^ (e.lancamentos * 31 + e.vez)) >>> 0;
  return () => {
    const r = sortear(semente);
    semente = r.semente;
    return r.valor;
  };
}

const distancia = (a: number, b: number) =>
  Math.hypot(CASAS[a]!.x - CASAS[b]!.x, CASAS[a]!.z - CASAS[b]!.z);

export function escolherFacil(e: EstadoJogo): Acao {
  const sorte = dados(e);
  if (e.fase === 'mirar') {
    return { tipo: 'lancar', angulo: Math.floor(sorte() * 360), forca: Math.floor(sorte() * 101) };
  }
  const acoes = acoesLegais(e);
  // na vez, quase sempre só lança o dado; a carta que usa é qualquer uma
  if (e.fase === 'jogar' && (acoes.length === 1 || sorte() < 0.6)) return acoes[0]!;
  const opcoes = e.fase === 'jogar' ? acoes.slice(1) : acoes;
  return opcoes[Math.floor(sorte() * opcoes.length)]!;
}

/** Adversários do mais adiantado para o mais atrasado. */
function adversarios(e: EstadoJogo): JogadorEstado[] {
  const eu = e.jogadores[e.vez]!;
  return e.jogadores.filter((j) => j !== eu && !j.eliminado).sort((a, b) => FALTA[a.casa]! - FALTA[b.casa]!);
}

/** O adversário mais adiantado que dá para atingir sem se queimar. */
function presa(e: EstadoJogo): JogadorEstado | undefined {
  const eu = e.jogadores[e.vez]!;
  return adversarios(e).find((o) => !o.protegido && distancia(o.casa, eu.casa) > RAIO_DO_IMPACTO);
}

export function escolherMedio(e: EstadoJogo): Acao {
  const eu = e.jogadores[e.vez]!;
  const sorte = dados(e);
  if (e.fase === 'mirar') {
    const alvo = presa(e);
    // sem alvo: joga para o lado oposto ao dele mesmo
    const meu = CASAS[eu.casa]!;
    const { angulo, forca } = alvo ? miraPara(CASAS[alvo.casa]!) : miraPara(pontoDeQueda(miraPara(meu).angulo + 180, 100));
    // a mão não é perfeita
    return {
      tipo: 'lancar',
      angulo: (angulo + Math.round(sorte() * 8 - 4) + 360) % 360,
      forca: Math.min(100, Math.max(0, forca + Math.round(sorte() * 10 - 5))),
    };
  }
  const acoes = acoesLegais(e);
  // na bifurcação, o atalho
  if (e.fase === 'caminho') return acoes[acoes.length - 1]!;

  const [frente] = adversarios(e);
  const vantagem = frente ? FALTA[eu.casa]! - FALTA[frente.casa]! : 0;
  const carta = (nome: string, serve: (a: Extract<Acao, { tipo: 'usarCarta' }>) => boolean = () => true) =>
    acoes.find((a) => a.tipo === 'usarCarta' && eu.cartas[a.indice] === nome && serve(a));
  const atras = adversarios(e).some((o) => {
    const d = FALTA[o.casa]! - FALTA[eu.casa]!;
    return d > 0 && d <= 6;
  });
  return (
    carta('troca', (a) => vantagem >= 8 && a.alvo === frente!.cor) ??
    carta('dadoDuplo') ??
    carta('botas') ??
    carta('dadoEscolhido', (a) => a.valor === 6) ??
    carta('ima', (a) => a.alvo === frente!.cor) ??
    (presa(e) ? carta('bolaDeFogo') : undefined) ??
    (atras ? carta('banana') : undefined) ??
    acoes[0]!
  );
}
