import { describe, expect, it } from 'vitest';
import { APARENCIA_PADRAO, BLUSAS, CHAPEUS, CORPOS, PARTES_DE_BAIXO, type Aparencia } from '../../src/shared/config';
import { aparenciasDosRobos, lerAparencia, sortearAparencia } from '../../src/ui/aparencia';

const outra: Aparencia = { corpo: 'feminino', chapeu: 'pirata', blusa: 'florida', baixo: 'saia' };
const distintos = (lista: Aparencia[], campo: keyof Aparencia) => new Set(lista.map((a) => a[campo])).size;

describe('lerAparencia', () => {
  it('aceita uma aparência válida e devolve cópia sem campos a mais', () => {
    expect(lerAparencia({ ...outra, extra: 1 })).toEqual(outra);
  });

  it.each([undefined, null, 'saia', 7, []])('usa o padrão quando não há aparência: %s', (v) => {
    expect(lerAparencia(v)).toEqual(APARENCIA_PADRAO);
  });

  it('troca só o campo inválido pelo padrão', () => {
    expect(lerAparencia({ ...outra, chapeu: 'coroa', baixo: 3 })).toEqual({ ...outra, chapeu: 'explorador', baixo: 'bermuda' });
  });
});

describe('sortearAparencia', () => {
  it('sorteia cada campo entre as opções do contrato', () => {
    expect(sortearAparencia(APARENCIA_PADRAO, () => 0.999)).toEqual({ corpo: CORPOS[1], chapeu: CHAPEUS[3], blusa: BLUSAS[3], baixo: PARTES_DE_BAIXO[3] });
  });

  it('nunca devolve a mesma roupa, mesmo que o dado repita', () => {
    const nova = sortearAparencia(APARENCIA_PADRAO, () => 0);
    expect(nova).not.toEqual(APARENCIA_PADRAO);
    expect(lerAparencia(nova)).toEqual(nova);
  });
});

describe('aparenciasDosRobos', () => {
  it('não repete chapéu, blusa nem parte de baixo, inclusive contra a pessoa', () => {
    const todos = [outra, ...aparenciasDosRobos(3, [outra])];
    for (const campo of ['chapeu', 'blusa', 'baixo'] as const) expect(distintos(todos, campo), campo).toBe(4);
    expect(todos.filter((a) => a.corpo === 'feminino')).toHaveLength(2);
  });

  it('quando as opções acabam, repete por igual', () => {
    const todos = [outra, outra, ...aparenciasDosRobos(2, [outra, outra])];
    expect(distintos(todos, 'chapeu')).toBe(3);
    expect(todos.filter((a) => a.corpo === 'masculino')).toHaveLength(2);
  });

  it('é sempre a mesma para a mesma montagem (o cartão mostra o que vai para o jogo)', () => {
    expect(aparenciasDosRobos(3, [outra])).toEqual(aparenciasDosRobos(3, [outra]));
  });
});
