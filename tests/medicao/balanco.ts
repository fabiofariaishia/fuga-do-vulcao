/**
 * Mede o ritmo e o equilíbrio do jogo. Cada parte roda em menos de 1 minuto e elas podem ir em paralelo:
 *   npx vite-node tests/medicao/balanco.ts ritmo|estilos|duelos|atalhos [partidas]
 */
import { AJUDAS, REGRAS_PADRAO, type Estilo, type Modo } from '../../src/shared/config';
import { medirAtalhos, medirRitmo, pc } from './metricas';
import { disputa } from './partidas';

const [parte = 'ritmo', quantas] = process.argv.slice(2);
const partidas = Number(quantas ?? 2000);
const modos: Modo[] = ['aventura', 'rapido'];
const mostrar = (...linha: unknown[]) => console.log(...linha.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))));

if (parte === 'ritmo') {
  for (const modo of modos) {
    for (const n of [4, 3, 2]) mostrar(modo, `${n} médios, família`, medirRitmo(REGRAS_PADRAO[modo], n, partidas));
  }
} else if (parte === 'estilos') {
  for (const modo of modos) {
    for (const estilo of ['criancas', 'desafio'] as Estilo[]) {
      mostrar(modo, `4 médios, ${estilo}`, medirRitmo({ modo, ...AJUDAS[estilo] }, 4, partidas));
    }
  }
} else if (parte === 'duelos') {
  for (const [a, b] of [['medio', 'facil'], ['dificil', 'medio'], ['dificil', 'facil']] as const) {
    mostrar(`${a} x ${b}`, pc(disputa(a, b, partidas)));
  }
} else {
  for (const modo of modos) mostrar(modo, medirAtalhos(REGRAS_PADRAO[modo], Math.min(partidas, 400)));
}
