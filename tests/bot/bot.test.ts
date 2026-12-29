import { describe, expect, it } from 'vitest';
import { escolherAcao } from '../../src/bot/bot';
import { miraPara } from '../../src/engine/bola';
import { acoesLegais, aplicar, novoJogo } from '../../src/engine/motor';
import { CASAS } from '../../src/engine/trilha';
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

  it('difícil não lança em si mesmo quando não há alvo livre', () => {
    const e = jogo();
    por(e, 0, 30);
    por(e, 1, 30);
    e.jogadores[1]!.protegido = true;
    e.fase = 'mirar';
    const acao = escolherAcao(e, 'dificil');
    expect(acao).not.toMatchObject(miraPara(CASAS[30]!));
    expect(atingidos(aplicar(e, acao).eventos)).not.toContain(e.jogadores[0]!.cor);
  });

  it('não usa o dado real para decidir', () => {
    const e = jogo();
    por(e, 0, 20, ['dadoDuplo']);
    const acoes = new Set([1, 2, 3, 4, 5].map((semente) => JSON.stringify(escolherAcao({ ...e, semente }, 'dificil'))));
    expect(acoes.size).toBe(1);
  });

  it('difícil vence médio e médio vence fácil acima do acaso', () => {
    expect(disputa('medio', 'facil', 200)).toBeGreaterThan(0.58);
    expect(disputa('dificil', 'medio', 200)).toBeGreaterThan(0.55);
  }, 50000);
});
