import { describe, expect, it } from 'vitest';
import { BARCO } from '../../src/engine/trilha';
import { avisoDaLava, lavaPerto, posicoes, textoDaVitoria } from '../../src/partida/placar';
import { explicar } from '../../src/partida/faixa';
import { estadoBase } from './apoio';

const com = (casas: number[], extra: object[] = []) => {
  const base = estadoBase();
  const cores = ['vermelho', 'verde', 'amarelo', 'azul'] as const;
  return { ...base, jogadores: casas.map((casa, i) => ({ ...base.jogadores[0]!, cor: cores[i]!, casa, ...extra[i] })) };
};

describe('posições na corrida', () => {
  it('pela distância andada, com empate dividindo o lugar e eliminado no fim', () => {
    const p = posicoes(com([10, 30, 10, 50], [{}, {}, {}, { eliminado: true }]));
    expect(Object.fromEntries(p)).toEqual({ verde: 1, vermelho: 2, amarelo: 2, azul: 4 });
  });

  it('casa do atalho vale pelo avanço, não pelo número', () => {
    // 60 é a primeira casa do atalho (entre a 14 e a 22)
    expect(posicoes(com([60, 30])).get('verde')).toBe(1);
  });

  it('quem venceu é o primeiro', () => {
    expect(posicoes({ ...com([59, 59]), vencedor: 'verde' }).get('verde')).toBe(1);
    expect(posicoes({ ...com([59, 59]), vencedor: 'verde' }).get('vermelho')).toBe(2);
  });
});

describe('texto da vitória', () => {
  it('quem está no barco chegou primeiro', () => {
    expect(textoDaVitoria({ ...com([BARCO, 3]), vencedor: 'vermelho' })).toBe('Chegou primeiro ao barco.');
  });

  it('fora do barco, a lava tirou os outros', () => {
    expect(textoDaVitoria({ ...com([30, 3], [{}, { eliminado: true }]), vencedor: 'vermelho' })).toBe(
      'A lava pegou os outros: venceu quem foi mais longe.',
    );
  });
});

describe('aviso da lava', () => {
  it.each([
    [{ rodada: 1, rodadaDaLava: 3 }, 'O vulcão acorda em 2 rodadas'],
    [{ rodada: 2, rodadaDaLava: 3 }, 'O vulcão acorda em 1 rodada'],
    [{ rodada: 3, rodadaDaLava: 3 }, 'O vulcão vai acordar!'],
    [{ lava: 0.1, rodadaDaLava: 3, rodada: 5 }, 'A lava está subindo!'],
    [{}, 'O vulcão acorda em 2 rodadas'],
  ])('%o', (mudancas, texto) => {
    expect(avisoDaLava(estadoBase(mudancas))).toBe(texto);
  });
});

describe('lava perto (tensão da música)', () => {
  // cada casa vale 1/59 do caminho
  const em = (casa: number, lava: number, extra: object = {}) => ({ ...com([casa, 0], [extra]), lava });

  it.each([
    ['vulcão calmo', em(3, -1), false],
    ['pessoa a 6 casas', em(16, 10 / 59), true],
    ['pessoa a 7 casas', em(17, 10 / 59), false],
    ['pessoa eliminada não conta', em(11, 10 / 59, { eliminado: true }), false],
  ])('%s', (_nome, estado, esperado) => {
    expect(lavaPerto(estado, ['vermelho'])).toBe(esperado);
  });

  it('robô perto da lava não liga a tensão', () => {
    expect(lavaPerto(em(40, 10 / 59), ['vermelho'])).toBe(false);
  });
});

describe('faixa de explicação', () => {
  const nome = (cor: string) => (cor === 'vermelho' ? 'Marina' : 'Robô');

  it('casa, carta e evento vêm do catálogo', () => {
    expect(explicar({ tipo: 'caiu', cor: 'vermelho', casa: 9, efeito: 'buraco' }, nome)?.titulo).toBe('Buraco');
    expect(explicar({ tipo: 'ganhouCarta', cor: 'vermelho', carta: 'botas' }, nome)?.titulo).toBe('Marina ganhou: Botas');
    expect(explicar({ tipo: 'usouCarta', cor: 'amarelo', carta: 'ima', alvo: 'vermelho' }, nome)?.titulo).toBe('Robô usou: Ímã');
    expect(explicar({ tipo: 'eventoGeral', evento: 'terremoto' }, nome)?.titulo).toBe('Terremoto');
  });

  it('bola de fogo diz quem foi atingido', () => {
    const bola = { tipo: 'bolaDeFogo', cor: 'vermelho', angulo: 0, forca: 0, impacto: { x: 0, z: 0 } } as const;
    expect(explicar({ ...bola, atingidos: ['amarelo'] }, nome)?.texto).toBe('Acertou: Robô!');
    expect(explicar({ ...bola, atingidos: [] }, nome)?.texto).toBe('Não acertou ninguém.');
  });

  it.each([
    [false, '3ª'],
    [true, '2ª'],
  ])('areia com castigos leves %s: diz que sai na %s tentativa', (leves, qual) => {
    const caiu = { tipo: 'caiu', cor: 'vermelho', casa: 21, efeito: 'areiaMovedica' } as const;
    const texto = explicar(caiu, nome, { castigosLeves: leves })!.texto;
    expect(texto).toContain(`na ${qual} tentativa`);
    expect(texto.length).toBeLessThanOrEqual(60);
  });

  it('chegada exata: avisa quando passa do barco', () => {
    expect(explicar({ tipo: 'passouDoBarco', cor: 'vermelho' }, nome)?.titulo).toBe('Quase lá!');
  });

  it('o que não precisa de explicação não abre faixa', () => {
    expect(explicar({ tipo: 'passouVez', cor: 'vermelho' }, nome)).toBeNull();
    expect(explicar({ tipo: 'caiu', cor: 'vermelho', casa: 1, efeito: 'comum' }, nome)).toBeNull();
  });
});
