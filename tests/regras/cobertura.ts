/**
 * Joga e confere milhares de passos: 2 a 4 jogadores, os 2 modos e as 64 combinações de ajudas,
 * repartidas em 8 arquivos para rodar em paralelo.
 */
import { setImmediate as respirar } from 'node:timers/promises';
import { describe, expect, it } from 'vitest';
import { CASAS } from '../../src/engine/trilha';
import { cerco, jogar, regrasDe, type Contagem, type Motor, type Partida } from './simulacao';

export const PARTES = 8;
/** Para uma rodada mais funda: SEMENTES=20 npx vitest run tests/regras */
const SEMENTES = Number(process.env.SEMENTES ?? 4);
/** Cada ajuda aparece ligada e desligada em todas as partes. */
const parteDe = (c: number) => (c ^ (c >> 3)) & 7;

/** Pisos por parte. Os tipos de casa vêm da trilha, para acompanhar o que mudar nela. */
function minimos(): Contagem {
  const pisos: Contagem = {};
  for (const { tipo } of CASAS) {
    if (tipo !== 'comum' && tipo !== 'inicio' && tipo !== 'barco') pisos[`casa:${tipo}`] = 50;
  }
  for (const c of ['botas', 'dadoDuplo', 'dadoEscolhido', 'troca', 'ima', 'banana', 'bolaDeFogo']) {
    pisos[`carta:${c}`] = 50;
  }
  pisos['carta:nemVem'] = 10;
  for (const e of ['terremoto', 'chuvaDeCartas', 'vento', 'erupcao']) pisos[`evento:${e}`] = 15;
  for (const d of ['escudo', 'nemVem', 'protecao']) pisos[`defesa:${d}`] = 10;
  for (const k of ['escorregou', 'macacoEntregou', 'cartaSumiu', 'correuDaLava', 'soltou', 'continuaPreso',
    'passouDoBarco', 'eliminado', 'bifurcacao', 'jogaDeNovo']) pisos[k] = 10;
  return pisos;
}

/** As partidas de uma combinação de ajudas: as comuns e as "de cerco", com a lava logo atrás. */
function partidas(c: number): Partida[] {
  const lista: Partida[] = [];
  for (const [m, modo] of (['aventura', 'rapido'] as const).entries()) {
    for (const jogadores of [2, 3, 4]) {
      const regras = regrasDe(modo, c);
      const base = c * 1000 + m * 100 + jogadores * 10;
      for (let k = 0; k < SEMENTES; k++) lista.push({ semente: 1 + base + k, jogadores, regras });
      for (let k = 0; k < SEMENTES; k++) lista.push({ semente: 500_000 + base + k, jogadores, regras, preparar: cerco });
    }
  }
  return lista;
}

export function cobrir(motor: Motor, parte: number): void {
  describe(`cobertura, parte ${parte + 1} de ${PARTES}`, { timeout: 60_000 }, () => {
    const contagem: Contagem = {};
    const combinacoes = Array.from({ length: 64 }, (_, c) => c).filter((c) => parteDe(c) === parte);

    it.each(combinacoes)('confere o motor com a combinação de ajudas %i', async (c) => {
      for (const partida of partidas(c)) {
        jogar(motor, partida, contagem);
        // Devolve a vez ao Node: sem isso o Vitest perde o contato com o processo.
        await respirar();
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
