/**
 * Trilha fixa para os testes das regras: assim eles não mudam cada vez que o equilíbrio troca uma casa
 * de lugar. Só vale no arquivo de teste que a importa. A trilha de verdade é conferida em `trilha.test.ts`.
 */
import { CASAS, CIPO, LAVA } from '../../src/engine/trilha';
import type { Casa, TipoCasa } from '../../src/engine/tipos';

const CASAS_POR_TIPO: Partial<Record<TipoCasa, number[]>> = {
  inicio: [0],
  barco: [59],
  bau: [3, 10, 17, 28, 38, 45, 52, 65],
  catapulta: [5],
  cipo: [25],
  dadoDourado: [11],
  escudo: [19, 47],
  jogaDeNovo: [32],
  buraco: [6, 8, 9, 15, 18, 24, 29, 30, 33, 34, 36, 39, 40, 44, 48, 54, 56],
  areiaMovedica: [20, 21, 26, 37, 51, 55, 64],
  redemoinho: [50],
  desmorona: [27, 43, 60, 62],
  macaco: [16, 46, 63],
  vulcao: [7, 12, 23, 31, 35, 41, 49, 53, 57, 61],
  evento: [13, 42],
};

for (const casa of CASAS as Casa[]) casa.tipo = 'comum';
for (const [tipo, ids] of Object.entries(CASAS_POR_TIPO)) {
  for (const id of ids) (CASAS[id] as Casa).tipo = tipo as TipoCasa;
}
(CIPO as Record<number, number>)[25] = 33;
Object.assign(LAVA.aventura, { inicio: 13, passo: 2.3 });
