import { describe, expect, it } from 'vitest';
import { escolherAcao } from '../../src/bot/bot';
import { acoesLegais, aplicar, novoJogo } from '../../src/engine/motor';
import type { Evento } from '../../src/engine/tipos';
import { AJUDAS, CORES, type Nivel } from '../../src/shared/config';
import { jogo, por } from '../engine/apoio';
import { disputa } from '../medicao/partidas';

const NIVEIS: Nivel[] = ['facil', 'medio', 'dificil'];

describe('robôs', () => {
  it('só faz jogadas legais e decide em menos de 30 ms em média', () => {
    for (const nivel of NIVEIS) {
      let tempo = 0;
      let decisoes = 0;
      for (let s = 0; s < 6; s++) {
        let e = novoJogo({ modo: 'aventura', ...AJUDAS[s % 2 ? 'familia' : 'desafio'] }, [...CORES], s);
        for (let i = 0; i < 2000 && e.fase !== 'fim'; i++) {
          const t = performance.now();
          const acao = escolherAcao(e, nivel);
          tempo += performance.now() - t;
          decisoes++;
          if (e.fase !== 'mirar') expect(acoesLegais(e)).toContainEqual(acao);
          e = aplicar(e, acao).estado;
        }
        expect(e.fase).toBe('fim');
      }
      expect(tempo / decisoes).toBeLessThan(30);
    }
  });

  const atingidos = (eventos: Evento[]) => eventos.flatMap((x) => (x.tipo === 'bolaDeFogo' ? x.atingidos : []));

  it('difícil acerta o líder sem se atingir', () => {
    const e = jogo({}, 3);
    por(e, 0, 30);
    por(e, 1, 31);
    por(e, 2, 12);
    e.fase = 'mirar';
    const r = aplicar(e, escolherAcao(e, 'dificil'));
    expect(atingidos(r.eventos)).toEqual([e.jogadores[1]!.cor]);
  });

  it('difícil prefere o alvo sem proteção', () => {
    const e = jogo({}, 3);
    por(e, 0, 30);
    por(e, 1, 40);
    por(e, 2, 20);
    e.jogadores[1]!.protegido = true;
    e.fase = 'mirar';
    expect(atingidos(aplicar(e, escolherAcao(e, 'dificil')).eventos)).toEqual([e.jogadores[2]!.cor]);
  });

  it('nenhum robô lê a semente', () => {
    for (let s = 0; s < 4; s++) {
      let e = novoJogo({ modo: 'rapido', ...AJUDAS.familia }, [...CORES], s);
      for (let i = 0; i < 60 && e.fase !== 'fim'; i++) {
        const semSemente = { ...e, semente: undefined } as unknown as typeof e;
        for (const nivel of NIVEIS) {
          const acao = escolherAcao(e, nivel);
          expect(escolherAcao(semSemente, nivel)).toEqual(acao);
          expect(escolherAcao({ ...e, semente: e.semente + 77 }, nivel)).toEqual(acao);
        }
        e = aplicar(e, escolherAcao(e, 'medio')).estado;
      }
    }
  });

  it('difícil vence médio e médio vence fácil acima do acaso', () => {
    expect(disputa('medio', 'facil', 200)).toBeGreaterThan(0.58);
    expect(disputa('dificil', 'medio', 200)).toBeGreaterThan(0.55);
  }, 50000);
});
