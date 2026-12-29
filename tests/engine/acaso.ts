import { sortear } from '../../src/engine/aleatorio';
import { acoesLegais } from '../../src/engine/motor';
import type { Acao, EstadoJogo } from '../../src/engine/tipos';

export function acaoAoAcaso(e: EstadoJogo, semente: number): Acao {
  const a = sortear(semente);
  if (e.fase === 'mirar') {
    return { tipo: 'lancar', angulo: Math.floor(a.valor * 360), forca: Math.floor(sortear(a.semente).valor * 101) };
  }
  const acoes = acoesLegais(e);
  const acao = acoes[Math.floor(a.valor * acoes.length)];
  if (!acao) throw new Error(`travado na fase ${e.fase}`);
  return acao;
}
