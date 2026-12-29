import { describe, expect, it } from 'vitest';
import { CASAS } from '../../src/engine/trilha';
import type { EstadoJogo } from '../../src/engine/tipos';
import { invariantes } from './invariantes';
import { casaDe, montar } from './montar';

const acusa = (e: EstadoJogo) => invariantes(e).join('; ');

describe('invariantes', () => {
  it('estado sadio não acusa nada', () => {
    expect(invariantes(montar([{ casa: casaDe('areiaMovedica'), preso: true, tentativas: 1 }, { casa: 8 }]))).toEqual([]);
  });

  it('acusa cada violação', () => {
    expect(acusa(montar([{ cartas: ['ima', 'ima', 'ima', 'ima'] }, {}]))).toContain('cartas');
    expect(acusa(montar([{ casa: 2 }, { casa: 20 }], { lava: CASAS[5]!.avanco }))).toContain('lava');
    expect(acusa(montar([{ casa: casaDe('comum'), preso: true }, {}]))).toContain('areia');
    expect(acusa(montar([{}, {}], { fase: 'fim' }))).toContain('vencedor');
    expect(acusa(montar([{}, { casa: 59 }]))).toContain('barco');
    expect(acusa(montar([{ eliminado: true }, {}]))).toContain('vez');
  });

  it('lava pegou todos juntos: o vencedor pode estar em casa coberta', () => {
    const fim = { fase: 'fim', vencedor: 'vermelho', lava: CASAS[9]!.avanco } as const;
    expect(invariantes(montar([{ casa: 8 }, { casa: 2, eliminado: true }], fim))).toEqual([]);
    expect(acusa(montar([{ casa: 8 }, { casa: 20 }], fim))).toContain('lava');
  });
});
