import { describe, expect, it } from 'vitest';
import * as motor from '../../src/engine/motor';
import { CASAS } from '../../src/engine/trilha';
import { montar } from './montar';
import { MOTOR_PRONTO } from './motor-pronto';
import { tipoEm } from './oraculo';
import { conferirAcoes, conferirInicio, conferirOnline } from './propriedades';

describe.skipIf(!MOTOR_PRONTO)('motor real', () => {
  conferirInicio(motor);
  conferirAcoes(motor);
  conferirOnline(motor);

  it('tipoAtual: casa desmoronada vira buraco', () => {
    const e = montar([{}, {}], { desmoronadas: [CASAS.find((c) => c.tipo === 'desmorona')!.id] });
    for (const c of CASAS) expect(motor.tipoAtual(e, c.id)).toBe(tipoEm(e, c.id));
  });
});
