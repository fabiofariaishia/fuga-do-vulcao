/**
 * Joga e confere milhares de passos: 2 a 4 jogadores, os 2 modos e as 64 combinações de ajudas,
 * repartidas em 4 arquivos para rodar em paralelo.
 */
import { describe, expect, it } from 'vitest';
import { CASAS } from '../../src/engine/trilha';
import { cerco, jogar, regrasDe, type Contagem, type Motor } from './simulacao';

export const PARTES = 4;
/** Para uma rodada mais funda: SEMENTES=20 npx vitest run tests/regras */
const SEMENTES = Number(process.env.SEMENTES ?? 4);
/** Cada ajuda aparece ligada e desligada em todas as partes. */
const parteDe = (c: number) => (c ^ (c >> 2) ^ (c >> 4)) & 3;

/** Pisos por parte. Os tipos de casa vêm da trilha, para acompanhar o que mudar nela. */
function minimos(): Contagem {
  const pisos: Contagem = {};
  for (const { tipo } of CASAS) {
    if (tipo !== 'comum' && tipo !== 'inicio' && tipo !== 'barco') pisos[`casa:${tipo}`] = 100;
  }
  for (const c of ['botas', 'dadoDuplo', 'dadoEscolhido', 'troca', 'ima', 'banana', 'bolaDeFogo']) {
    pisos[`carta:${c}`] = 100;
  }
  pisos['carta:nemVem'] = 20;
  for (const e of ['terremoto', 'chuvaDeCartas', 'vento', 'erupcao']) pisos[`evento:${e}`] = 30;
  for (const d of ['escudo', 'nemVem', 'protecao']) pisos[`defesa:${d}`] = 20;
  for (const k of ['escorregou', 'macacoEntregou', 'cartaSumiu', 'correuDaLava', 'soltou', 'continuaPreso',
    'passouDoBarco', 'eliminado', 'bifurcacao', 'jogaDeNovo']) pisos[k] = 20;
  return pisos;
}

export function cobrir(motor: Motor, parte: number): void {
  describe(`cobertura, parte ${parte + 1} de ${PARTES}`, { timeout: 60_000 }, () => {
    const contagem: Contagem = {};
    const combinacoes = Array.from({ length: 64 }, (_, c) => c).filter((c) => parteDe(c) === parte);

    it.each(combinacoes)('confere o motor com a combinação de ajudas %i', (c) => {
      for (const [m, modo] of (['aventura', 'rapido'] as const).entries()) {
        for (const jogadores of [2, 3, 4]) {
          for (let k = 0; k < SEMENTES; k++) {
            const semente = 1 + c * 1000 + m * 100 + jogadores * 10 + k;
            jogar(motor, { semente, jogadores, regras: regrasDe(modo, c) }, contagem);
          }
          for (let k = 0; k < SEMENTES; k++) {
            const semente = 500_000 + c * 1000 + m * 100 + jogadores * 10 + k;
            jogar(motor, { semente, jogadores, regras: regrasDe(modo, c), preparar: cerco }, contagem);
          }
        }
      }
    });

    it('passou pelo mínimo de cada casa, carta, evento e defesa', () => {
      const faltas = Object.entries(minimos())
        .filter(([k, min]) => (contagem[k] ?? 0) < min)
        .map(([k, min]) => `${k}: ${contagem[k] ?? 0} de ${min}`);
      if (process.env.CONTAGEM) console.log(parte + 1, JSON.stringify(contagem));
      expect(faltas).toEqual([]);
    });
  });
}
