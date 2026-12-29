import { describe, expect, it } from 'vitest';
import { criarTrava } from '../../src/partida/trava';

describe('trava do painel', () => {
  it('ignora escolhas por 350 ms depois de o painel mudar', () => {
    let agora = 1000;
    const trava = criarTrava(() => agora);
    expect(trava.livre()).toBe(true);
    trava.mudou();
    expect(trava.livre()).toBe(false);
    agora += 349;
    expect(trava.livre()).toBe(false);
    agora += 1;
    expect(trava.livre()).toBe(true);
  });
});
