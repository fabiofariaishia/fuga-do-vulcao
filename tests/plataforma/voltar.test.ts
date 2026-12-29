import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { aoVoltar } from '../../src/plataforma/voltar';

vi.mock('@capacitor/app', () => ({ App: { addListener: vi.fn(), minimizeApp: vi.fn() } }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: vi.fn() } }));

let janela: EventTarget;

function tecla(key: string, repeat = false): void {
  janela.dispatchEvent(Object.assign(new Event('keydown'), { key, repeat }));
}

/** Botão voltar do aparelho, chamando o ouvinte que foi registrado no plugin. */
function apertarVoltar(): void {
  const chamada = vi.mocked(App.addListener).mock.calls[0] as unknown as [string, () => void] | undefined;
  expect(chamada?.[0]).toBe('backButton');
  chamada?.[1]();
}

beforeEach(() => {
  vi.resetAllMocks();
  janela = new EventTarget();
  vi.stubGlobal('window', janela);
});

describe('aoVoltar no aparelho', () => {
  beforeEach(() => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
  });

  it('minimiza o app quando a página não trata o voltar', () => {
    const tratar = vi.fn(() => false);
    aoVoltar(tratar);
    apertarVoltar();
    expect(tratar).toHaveBeenCalledOnce();
    expect(App.minimizeApp).toHaveBeenCalledOnce();
  });

  it('não minimiza quando a página trata o voltar', () => {
    const tratar = vi.fn(() => true);
    aoVoltar(tratar);
    apertarVoltar();
    expect(tratar).toHaveBeenCalledOnce();
    expect(App.minimizeApp).not.toHaveBeenCalled();
  });
});

describe('aoVoltar no navegador', () => {
  beforeEach(() => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
  });

  it('usa a tecla Esc, uma vez por toque, sem tocar no plugin', () => {
    const tratar = vi.fn(() => false);
    aoVoltar(tratar);
    tecla('Enter');
    tecla('Escape');
    tecla('Escape', true);
    expect(tratar).toHaveBeenCalledOnce();
    expect(App.addListener).not.toHaveBeenCalled();
    expect(App.minimizeApp).not.toHaveBeenCalled();
  });
});
