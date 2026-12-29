import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { criarVoltar, ligarVoltar } from '../../src/plataforma/voltar';

vi.mock('@capacitor/app', () => ({ App: { addListener: vi.fn(), minimizeApp: vi.fn() } }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: vi.fn() } }));

const montar = (dialogo: { close(): void } | null = null) => {
  const minimizar = vi.fn();
  return { minimizar, ...criarVoltar({ dialogoAberto: () => dialogo, minimizar }) };
};

describe('fila do voltar', () => {
  it('sem ninguém para atender, minimiza o app em vez de fechar', () => {
    const v = montar();
    v.voltar();
    expect(v.minimizar).toHaveBeenCalledTimes(1);
  });

  it('o último registrado atende primeiro, e sai da fila quando é largado', () => {
    const v = montar();
    const [tela, painel] = [vi.fn(), vi.fn()];
    v.aoVoltar(tela);
    const largar = v.aoVoltar(painel);
    v.voltar();
    expect([tela.mock.calls.length, painel.mock.calls.length]).toEqual([0, 1]);
    largar();
    largar();
    v.voltar();
    expect([tela.mock.calls.length, painel.mock.calls.length]).toEqual([1, 1]);
    expect(v.minimizar).not.toHaveBeenCalled();
  });

  it('um diálogo aberto fecha antes de qualquer outra coisa', () => {
    const dialogo = { close: vi.fn() };
    const v = montar(dialogo);
    const tela = vi.fn();
    v.aoVoltar(tela);
    v.voltar();
    expect(dialogo.close).toHaveBeenCalledTimes(1);
    expect(tela).not.toHaveBeenCalled();
  });
});

describe('ligação com o aparelho', () => {
  let janela: EventTarget;
  let dialogo: { close(): void } | null;
  const tecla = (key: string, repeat = false) =>
    janela.dispatchEvent(Object.assign(new Event('keydown'), { key, repeat }));

  beforeEach(() => {
    vi.resetAllMocks();
    janela = new EventTarget();
    dialogo = null;
    vi.stubGlobal('window', janela);
    vi.stubGlobal('document', { querySelector: () => dialogo });
  });

  it('no aparelho, o botão voltar passa pela fila e, sem ninguém, minimiza', () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    ligarVoltar();
    const chamada = vi.mocked(App.addListener).mock.calls[0] as unknown as [string, () => void] | undefined;
    expect(chamada?.[0]).toBe('backButton');
    chamada?.[1]();
    expect(App.minimizeApp).toHaveBeenCalledOnce();
  });

  it('no navegador, Esc faz o mesmo, uma vez por toque', () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
    const tratar = vi.fn();
    ligarVoltar()(tratar);
    tecla('Enter');
    tecla('Escape');
    tecla('Escape', true);
    expect(tratar).toHaveBeenCalledOnce();
    expect(App.addListener).not.toHaveBeenCalled();
  });

  it('com diálogo aberto, o Esc é só do navegador: nada é tratado duas vezes', () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
    const close = vi.fn();
    const tratar = vi.fn();
    ligarVoltar()(tratar);
    dialogo = { close };
    tecla('Escape');
    expect(tratar).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });
});
