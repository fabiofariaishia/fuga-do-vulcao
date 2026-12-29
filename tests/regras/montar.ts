/** Estados montados à mão para os testes do próprio oráculo. */
import { AJUDAS, CORES, type Ajudas } from '../../src/shared/config';
import type { EstadoJogo, JogadorEstado, TipoCasa } from '../../src/engine/tipos';
import { ALCANCE_MAXIMO, ALCANCE_MINIMO, BARCO, CASAS } from '../../src/engine/trilha';

export type Jogador = Partial<JogadorEstado>;

export function montar(
  jogadores: Jogador[], extra: Partial<EstadoJogo> = {}, ajudas: Partial<Ajudas> = {},
): EstadoJogo {
  return {
    regras: { modo: 'aventura', ...AJUDAS.desafio, ...ajudas },
    jogadores: jogadores.map((j, i) => ({
      cor: CORES[i]!, casa: 1, cartas: [], escudo: false, preso: false, tentativas: 0, perdeVez: 0,
      dadoDourado: false, protegido: false, eliminado: false, ...j,
    })),
    vez: 0, fase: 'jogar', passosRestantes: 0, depoisDaMira: 'passar', depoisDoCaminho: 'passar',
    usouCarta: false, valorEscolhido: null, dados: [], rodada: 1, rodadaDaLava: 8, lava: -1,
    desmoronadas: [], bananas: [], semente: 1, vencedor: null, lancamentos: 0,
    ...extra,
  };
}

/** Mira (ângulo e força inteiros) que cai o mais perto possível da casa. */
export function miraEm(casa: number): { angulo: number; forca: number } {
  const { x, z } = CASAS[casa]!;
  const angulo = (Math.round((Math.atan2(z, x) * 180) / Math.PI) + 360) % 360;
  const forca = Math.round(((Math.hypot(x, z) - ALCANCE_MINIMO) / (ALCANCE_MAXIMO - ALCANCE_MINIMO)) * 100);
  return { angulo, forca: Math.max(0, Math.min(100, forca)) };
}

/**
 * Casa da trilha principal com o tipo pedido (os tipos mudam de lugar: não fixe ids).
 * `antes` e `depois`: trechos sem bifurcação para chegar andando e seguir adiante.
 */
export function casaDe(tipo: TipoCasa, antes = 0, depois = 0, minimo = 0): number {
  const reto = (id: number) =>
    CASAS.slice(id - antes, id + depois).every((c) => c.proximas.length === 1);
  const casa = CASAS.slice(Math.max(antes, minimo), BARCO - depois).find((c) => c.tipo === tipo && reto(c.id));
  if (!casa) throw new Error(`não há casa ${tipo} com ${antes} antes e ${depois} depois`);
  return casa.id;
}

export const BIFURCACAO = CASAS.find((c) => c.proximas.length > 1)!.id;
export const ATALHO = CASAS[BIFURCACAO]!.proximas[1]!;
