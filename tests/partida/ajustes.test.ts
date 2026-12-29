import { afterEach, describe, expect, it, vi } from 'vitest';
import { aplicarAjustes } from '../../src/partida/ajustes';
import { AJUSTES_PADRAO, type Ajustes } from '../../src/ui/armazenamento';

afterEach(() => vi.unstubAllGlobals());

describe('aplicarAjustes', () => {
  it.each([
    [true, 'sim'],
    [false, 'nao'],
  ])('reduzir movimento %s marca a página e chega à cena e aos sons', (reduzirMovimento, marca) => {
    const dataset: Record<string, string> = {};
    vi.stubGlobal('document', { documentElement: { dataset } });
    const ajustes: Ajustes = { ...AJUSTES_PADRAO, som: false, velocidade: 'rapida', reduzirMovimento };
    const cena = { definirRitmo: vi.fn() };
    const efeitos = { definir: vi.fn() };
    aplicarAjustes(ajustes, { cena, efeitos });
    expect(dataset.reduzir).toBe(marca);
    expect(cena.definirRitmo).toHaveBeenCalledWith(ajustes);
    expect(efeitos.definir).toHaveBeenCalledWith(ajustes);
  });
});

describe('aplicarAjustes com música', () => {
  it('leva os ajustes também à música', () => {
    vi.stubGlobal('document', { documentElement: { dataset: {} } });
    const musica = { definir: vi.fn() };
    aplicarAjustes(AJUSTES_PADRAO, { cena: { definirRitmo: vi.fn() }, efeitos: { definir: vi.fn() }, musica });
    expect(musica.definir).toHaveBeenCalledWith(AJUSTES_PADRAO);
  });
});
