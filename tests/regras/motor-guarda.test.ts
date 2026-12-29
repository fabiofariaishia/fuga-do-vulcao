import { describe, expect, it } from 'vitest';
import { novoJogo } from '../../src/engine/motor';
import { REGRAS_PADRAO } from '../../src/shared/config';
import { MOTOR_PRONTO } from './motor-pronto';

describe('guarda dos testes pulados', () => {
  it.skipIf(MOTOR_PRONTO)('o motor ainda é esboço; se este teste falhar, ligue MOTOR_PRONTO', () => {
    expect(() => novoJogo({ ...REGRAS_PADRAO.aventura }, ['vermelho', 'verde'], 1)).toThrow();
  });
});
