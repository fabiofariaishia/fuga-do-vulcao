import { describe, expect, it, vi } from 'vitest';
import { ligarSomDosBotoes } from '../../src/ui/toque';

const efeitos = { definir: vi.fn(), toque: vi.fn(), suspender: vi.fn(), retomar: vi.fn() };
vi.mock('../../src/efeitos', () => ({ criarEfeitos: () => efeitos }));
vi.mock('../../src/ui/contexto', () => ({ ajustesSalvos: () => ({ som: true }) }));

/** Documento falso: o clique chega com um alvo que é, ou não, um botão. */
function documento() {
  const ouvintes = new Map<string, (e: unknown) => void>();
  const doc = { hidden: false, addEventListener: (tipo: string, f: (e: unknown) => void) => void ouvintes.set(tipo, f) };
  return {
    doc: doc as unknown as Document & { hidden: boolean },
    clicar: (botao: boolean) => ouvintes.get('click')?.({ target: { closest: () => (botao ? {} : null) } }),
    visibilidade: (oculto: boolean) => {
      doc.hidden = oculto;
      ouvintes.get('visibilitychange')?.({});
    },
  };
}

describe('som de toque nos menus', () => {
  it('só os botões fazem som, e ele para em segundo plano', () => {
    const d = documento();
    ligarSomDosBotoes(d.doc);
    d.clicar(false);
    expect(efeitos.toque).not.toHaveBeenCalled();
    d.clicar(true);
    expect(efeitos.toque).toHaveBeenCalledTimes(1);
    d.visibilidade(true);
    d.visibilidade(false);
    expect(efeitos.suspender).toHaveBeenCalledTimes(1);
    expect(efeitos.retomar).toHaveBeenCalledTimes(1);
  });
});
