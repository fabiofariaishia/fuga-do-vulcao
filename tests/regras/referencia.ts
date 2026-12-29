/**
 * Motor de mentira: o próprio oráculo com o acaso sorteado. Serve só para provar que a simulação,
 * os invariantes e os mínimos de cobertura funcionam; não é conferência de nada.
 */
import { pontoDeQueda } from '../../src/engine/bola';
import type { Acao, EstadoJogo, EventoGeral, TipoCarta } from '../../src/engine/tipos';
import { DESVIO_DA_MIRA, LAVA, SAIDA_RAPIDA } from '../../src/engine/trilha';
import { miraEm, montar } from './montar';
import { executar, legais, type Fonte } from './oraculo';
import { acaso, sortear, type Motor } from './simulacao';

const CARTAS: readonly TipoCarta[] = [
  'botas', 'dadoDuplo', 'dadoEscolhido', 'troca', 'ima', 'banana', 'bolaDeFogo', 'nemVem',
];
const EVENTOS: readonly EventoGeral[] = ['terremoto', 'chuvaDeCartas', 'vento', 'erupcao'];

function fonte(estado: EstadoJogo): { fonte: Fonte; semente: () => number } {
  const r = acaso(estado.semente);
  return {
    semente: () => Math.floor(r() * 4294967296),
    fonte: {
      dados: (n, escolhido) => Array.from({ length: n }, (_, i) =>
        i === 0 && escolhido !== null ? escolhido : 1 + Math.floor(r() * 6)),
      carta: () => sortear(r, CARTAS),
      eventoGeral: () => sortear(r, EVENTOS),
      erupcao: () => {
        const alvo = sortear(r, estado.jogadores.filter((j) => !j.eliminado));
        const { angulo, forca } = miraEm(alvo.casa);
        const desviado = (angulo + Math.floor(r() * 11) + 355) % 360;
        return { angulo: desviado, forca, impacto: pontoDeQueda(desviado, forca) };
      },
      cartaPerdida: (_c, mao) => sortear(r, mao),
      roubo: (_c, mao, ultimo) =>
        ({ carta: sortear(r, mao), para: ultimo.cartas.length < 3 ? ultimo.cor : null }),
      // Sem a ajuda da mira, um desviozinho.
      lance: (_c, mirado) => {
        if (estado.regras.miraAssistida) return mirado;
        const { x, z } = mirado.impacto;
        const d = (r() - 0.5) * DESVIO_DA_MIRA;
        return { ...mirado, impacto: { x: x + d, z: z + d } };
      },
    },
  };
}

export const referencia: Motor = {
  novoJogo(regras, cores, semente) {
    const rapido = regras.modo === 'rapido';
    const r = acaso(semente);
    return montar(
      cores.map((cor) => ({ cor, casa: rapido ? SAIDA_RAPIDA : 0, cartas: rapido ? [sortear(r, CARTAS)] : [] })),
      { rodadaDaLava: LAVA[regras.modo].inicio, semente }, { ...regras },
    );
  },
  aplicar(estado, acao) {
    const acasos = fonte(estado);
    const resultado = executar(estado, acao, acasos.fonte);
    resultado.estado.semente = acasos.semente();
    return resultado;
  },
  acoesLegais(estado): Acao[] {
    if (estado.fase === 'mirar' || estado.fase === 'fim') return [];
    const mao = estado.jogadores[estado.vez]!.cartas;
    // O motor de referência aceita exatamente o que lista.
    const { obrigatorias, opcionais } = legais(estado);
    return [...obrigatorias, ...opcionais].map((chave): Acao => {
      const [nome, extra] = chave.split(' ');
      if (nome === 'rolar') return { tipo: 'rolar' };
      if (nome === 'caminho') return { tipo: 'caminho', casa: Number(extra) };
      const indice = mao.indexOf(nome as TipoCarta);
      if (nome === 'dadoEscolhido') return { tipo: 'usarCarta', indice, valor: Number(extra) };
      if (extra) return { tipo: 'usarCarta', indice, alvo: extra as 'verde' };
      return { tipo: 'usarCarta', indice };
    });
  },
};
