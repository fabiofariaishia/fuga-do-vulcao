/** O baralho: que carta sai e para quem. */
import { acaso, casasAFrente, vivos, type Contexto } from './contexto';
import { MAX_CARTAS, type JogadorEstado, type TipoCarta } from './tipos';

export const CARTAS: readonly TipoCarta[] = [
  'botas', 'dadoDuplo', 'dadoEscolhido', 'troca', 'ima', 'banana', 'bolaDeFogo', 'nemVem',
];
/** Pesos na mesma ordem de `CARTAS`. */
const PESOS = [18, 14, 10, 6, 12, 14, 14, 12];
const PESOS_ATRAS = [12, 20, 18, 18, 12, 4, 8, 8];
/** Tantas casas atrás do líder já conta como "atrás". */
const ATRAS = 6;

/** Sorteia uma carta; a que não cabe na mão é descartada. */
export function comprar(c: Contexto, j: JogadorEstado): void {
  const atras = c.e.regras.cartasParaQuemEstaAtras && vivos(c.e).some((o) => casasAFrente(o, j) >= ATRAS);
  const pesos = atras ? PESOS_ATRAS : PESOS;
  let resto = acaso(c) * pesos.reduce((a, b) => a + b, 0);
  const carta = CARTAS[pesos.findIndex((p) => (resto -= p) < 0)]!;
  if (j.cartas.length >= MAX_CARTAS) {
    c.eventos.push({ tipo: 'perdeuCarta', cor: j.cor, carta, para: null });
    return;
  }
  j.cartas.push(carta);
  c.eventos.push({ tipo: 'ganhouCarta', cor: j.cor, carta });
}
