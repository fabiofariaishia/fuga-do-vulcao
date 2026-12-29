import { describe, expect, it, vi } from 'vitest';
import type { Acao, EstadoJogo } from '../../src/engine/tipos';
import { estadoBase, FIM, montar } from './apoio';

const cartaBotas = (e: EstadoJogo): Acao[] => (e.fase === 'jogar' ? [{ tipo: 'rolar' }, { tipo: 'usarCarta', indice: 0 }] : []);

describe('Partida: fase jogar', () => {
  it('a pessoa lança pelo botão: salva, rola o dado e só então encena o resto', async () => {
    const p = montar({
      passos: [{
        ...FIM,
        eventos: [{ tipo: 'rolou', cor: 'vermelho', valores: [4, 2] }, { tipo: 'venceu', cor: 'vermelho' }],
      }],
    });
    await p.assentar();
    expect(p.pedido()).toMatchObject({ tipo: 'jogar' });
    p.partida.lancarDado();
    await p.fim;
    expect(p.acoes).toEqual([{ tipo: 'rolar' }]);
    const marcos = p.log.filter((l) => /^(salvar|rola|encena)/.test(l));
    expect(marcos).toEqual(['salvar', 'rola 4,2', 'encena venceu']);
    expect(p.salvos.at(-1)!.fase).toBe('fim');
    expect(p.vencedor()).toBe('vermelho');
    expect(p.sons.filter((s) => s === 'venceu')).toHaveLength(1);
  });

  it('tocar no dado também lança; fora dele, nada', async () => {
    const p = montar();
    await p.assentar();
    expect(p.partida.tocar(9, 9)).toBe(false);
    expect(p.partida.tocar(1, 1)).toBe(true);
    await p.fim;
    expect(p.acoes).toEqual([{ tipo: 'rolar' }]);
  });

  it('carta sem alvo só é usada depois de confirmar', async () => {
    const p = montar({
      inicial: estadoBase({}, ['botas', 'nemVem']),
      legais: cartaBotas,
      passos: [{ estado: { usouCarta: true } }, FIM],
    });
    await p.assentar();
    expect(p.pedido()).toMatchObject({ cartas: [{ indice: 0, usavel: true }, { indice: 1, usavel: false }] });
    p.partida.tocarCarta(0);
    await p.assentar();
    expect(p.acoes).toEqual([]);
    expect(p.pedido()).toMatchObject({ escolhida: 0 });
    p.partida.usarCarta();
    await p.assentar();
    expect(p.acoes).toEqual([{ tipo: 'usarCarta', indice: 0 }]);
  });

  it('carta com alvo: destaca quem pode e aceita o toque no explorador', async () => {
    const p = montar({
      inicial: estadoBase({}, ['ima']),
      legais: () => [{ tipo: 'rolar' }, { tipo: 'usarCarta', indice: 0, alvo: 'amarelo' }],
    });
    await p.assentar();
    p.partida.tocarCarta(0);
    expect(p.destaques().jogadores).toEqual(['amarelo']);
    p.partida.escolherAlvo('verde'); // não pode
    expect(p.partida.tocar(2, 0)).toBe(true);
    await p.fim;
    expect(p.acoes).toEqual([{ tipo: 'usarCarta', indice: 0, alvo: 'amarelo' }]);
    expect(p.destaques().jogadores).toEqual([]);
  });

  it('dado escolhido: oferece os valores; tocar na carta outra vez desiste', async () => {
    const p = montar({
      inicial: estadoBase({}, ['dadoEscolhido']),
      legais: () => [1, 2, 3, 4, 5, 6].map((valor) => ({ tipo: 'usarCarta', indice: 0, valor }) as Acao),
    });
    await p.assentar();
    p.partida.tocarCarta(0);
    expect(p.pedido()).toMatchObject({ escolhida: 0, valores: [1, 2, 3, 4, 5, 6] });
    p.partida.tocarCarta(0);
    expect(p.pedido()).toMatchObject({ escolhida: null, valores: [] });
    p.partida.tocarCarta(0);
    p.partida.escolherValor(5);
    await p.fim;
    expect(p.acoes).toEqual([{ tipo: 'usarCarta', indice: 0, valor: 5 }]);
  });
});

describe('Partida: fase caminho', () => {
  const legais = (): Acao[] => [{ tipo: 'caminho', casa: 15 }, { tipo: 'caminho', casa: 60 }];

  it('destaca as opções, diz qual é o atalho e espera o toque numa delas', async () => {
    const p = montar({ inicial: estadoBase({ fase: 'caminho' }), legais });
    await p.assentar();
    expect(p.destaques().casas).toEqual([15, 60]);
    expect(p.pedido()).toEqual({ tipo: 'caminho', opcoes: [{ casa: 15, curto: false }, { casa: 60, curto: true }] });
    expect(p.partida.tocar(7, 0)).toBe(false);
    expect(p.partida.tocar(60, 0)).toBe(true);
    await p.fim;
    expect(p.acoes).toEqual([{ tipo: 'caminho', casa: 60 }]);
    expect(p.destaques().casas).toEqual([]);
  });
});

describe('Partida: mira', () => {
  const inicial = () => estadoBase({ fase: 'mirar' });

  it('retomada na mira entra na mira; arrastar ajusta e só o botão lança', async () => {
    const p = montar({ inicial: inicial() });
    await p.assentar();
    expect(p.log).toContain('entra na mira vermelho true');
    expect(p.partida.mirando).toBe(true);
    p.partida.arrastarMira({ x: 0, y: 0 }, { x: 90, y: 70 });
    await p.assentar();
    expect(p.pedido()).toEqual({ tipo: 'mirar', mira: { angulo: 90, forca: 70 } });
    expect(p.acoes).toEqual([]);
    p.partida.lancarBola();
    await p.fim;
    expect(p.acoes).toEqual([{ tipo: 'lancar', angulo: 90, forca: 70 }]);
    expect(p.log.indexOf('sai da mira')).toBeLessThan(p.log.findIndex((l) => l.startsWith('encena')));
    expect(p.partida.mirando).toBe(false);
  });

  it('girar dá a volta e a força fica entre 0 e 100, sempre inteiras', async () => {
    const p = montar({ inicial: inicial() });
    await p.assentar();
    p.partida.girarMira(-5);
    p.partida.definirForca(130.4);
    p.partida.lancarBola();
    await p.fim;
    expect(p.acoes).toEqual([{ tipo: 'lancar', angulo: 355, forca: 100 }]);
  });

  it('a força muda o som de esticar só quando muda o bastante', async () => {
    const p = montar({ inicial: inicial() });
    await p.assentar();
    p.partida.definirForca(52);
    p.partida.definirForca(70);
    p.partida.definirForca(71);
    expect(p.sons.filter((s) => s.startsWith('mira'))).toEqual(['mira 70']);
  });

  it('o robô mostra a mira antes de lançar', async () => {
    const p = montar({ inicial: estadoBase({ fase: 'mirar', vez: 1 }), robo: () => ({ tipo: 'lancar', angulo: 30, forca: 40 }) });
    await p.fim;
    const marcos = p.log.filter((l) => /^(entra|mira|salvar|sai)/.test(l));
    expect(marcos).toEqual(['entra na mira amarelo true', 'mira 30 40', 'salvar', 'sai da mira']);
    expect(p.pedidos.filter(Boolean)).toEqual([]);
  });
});

describe('Partida: robô, rede e avisos', () => {
  it('na vez do robô os comandos da tela não valem', async () => {
    const p = montar({ inicial: estadoBase({ vez: 1 }) });
    p.partida.lancarDado();
    await p.fim;
    expect(p.acoes).toEqual([{ tipo: 'rolar' }]);
    expect(p.sons).not.toContain('toque');
  });

  it('jogador remoto: espera a ação de fora, inclusive a que chega antes da hora', async () => {
    const p = montar({ opcoes: { remotos: ['vermelho'] }, passos: [{ estado: {} }, FIM] });
    await p.assentar();
    p.partida.lancarDado();
    await p.assentar();
    expect(p.acoes).toEqual([]);
    expect(p.pedidos.filter(Boolean)).toEqual([]);
    p.partida.receber({ tipo: 'rolar' });
    p.partida.receber({ tipo: 'rolar' });
    await p.fim;
    expect(p.acoes).toHaveLength(2);
  });

  it('ação recusada pelo motor é ignorada e a vez continua esperando', async () => {
    const p = montar({ opcoes: { remotos: ['vermelho'] } });
    await p.assentar();
    p.partida.receber({ tipo: 'caminho', casa: 999 });
    await p.assentar();
    expect(p.salvos).toEqual([]);
    p.partida.receber({ tipo: 'rolar' });
    await p.fim;
    expect(p.salvos).toHaveLength(1);
  });

  it('explica o que aconteceu no instante do evento', async () => {
    const p = montar({ passos: [{ ...FIM, eventos: [{ tipo: 'caiu', cor: 'vermelho', casa: 9, efeito: 'buraco' }] }] });
    await p.assentar();
    p.partida.lancarDado();
    await p.fim;
    expect(p.faixas.filter(Boolean)).toEqual(['Buraco']);
    expect(p.sons).toContain('caiu');
  });

  it('avisa quem começa só na partida nova e toca "sua vez" para a pessoa', async () => {
    const p = montar({ opcoes: { anunciar: true } });
    await p.assentar();
    expect(p.log).toContain('msg Marina começa!');
    expect(p.log[0]).toBe('posicionar');
    expect(p.sons).toEqual(['suaVez']);
  });
});

describe('Partida: tensão da música', () => {
  it('reavalia ao retomar e depois de encenar, e desliga no fim', async () => {
    const perto = estadoBase({ lava: 0, jogadores: estadoBase().jogadores });
    const p = montar({ inicial: perto, passos: [{ estado: { lava: -1 } }, FIM] });
    await p.assentar();
    expect(p.log.filter((l) => l.startsWith('tensao'))).toEqual(['tensao true']);
    p.partida.lancarDado();
    await p.assentar();
    expect(p.log.filter((l) => l.startsWith('tensao'))).toEqual(['tensao true', 'tensao false']);
    p.partida.lancarDado();
    await p.fim;
    expect(p.log.filter((l) => l.startsWith('tensao')).at(-1)).toBe('tensao false');
  });
});

describe('Partida: todas as pessoas eliminadas', () => {
  const eliminada = () => {
    const base = estadoBase({ vez: 1 });
    return { ...base, jogadores: base.jogadores.map((j, i) => ({ ...j, eliminado: i === 0 })) };
  };

  it('"Sair" para a partida sem jogar mais nada', async () => {
    const p = montar({ inicial: eliminada(), verAteOFim: false });
    await p.fim;
    expect(p.log).toContain('sem pessoas');
    expect(p.acoes).toEqual([]);
    expect(p.vencedor()).toBe('');
  });

  it('"Ver até o fim" pergunta uma vez só e segue com os robôs', async () => {
    const jogadores = eliminada().jogadores;
    const p = montar({ inicial: eliminada(), passos: [{ estado: { jogadores } }, FIM] });
    await p.fim;
    expect(p.log.filter((l) => l === 'sem pessoas')).toHaveLength(1);
    expect(p.acoes).toHaveLength(2);
  });
});

describe('Partida: ligação com a cena', () => {
  it('a vitória soa uma vez, pelo aviso da cena, e vibra conforme quem venceu', async () => {
    const venceu = { estado: { fase: 'fim' as const, vencedor: 'vermelho' as const }, eventos: [{ tipo: 'venceu' as const, cor: 'vermelho' as const }] };
    const p = montar({ inicial: estadoBase({ vez: 1 }), passos: [venceu] });
    await p.fim;
    expect(p.sons.filter((s) => s === 'venceu')).toHaveLength(1);
    // o robô jogou, mas quem venceu é a pessoa
    expect(p.contextos.get('venceu')).toEqual({ humano: true });
  });

  // lenta, normal e rápida
  it.each([1.5, 1, 0.5])('ritmo %s: a faixa conta o resultado quando a bola cai, e o som dura o voo', async (fator) => {
    vi.useFakeTimers();
    const bola = { tipo: 'bolaDeFogo' as const, cor: 'vermelho' as const, angulo: 0, forca: 0, impacto: { x: 0, z: 0 }, atingidos: [] };
    const p = montar({ inicial: estadoBase({ fase: 'mirar' }), passos: [{ ...FIM, eventos: [bola] }], fator });
    await vi.advanceTimersByTimeAsync(10);
    p.partida.lancarBola();
    await vi.advanceTimersByTimeAsync(10_000);
    await p.fim;
    vi.useRealTimers();
    expect(p.contextos.get('bolaDeFogo')!.duracaoMs).toBe(1000 * fator);
    expect(p.instantes.faixa! - p.instantes.voo!).toBe(1000 * fator);
  });
});

describe('Partida: faixa e carta escolhida', () => {
  it('dispensar a faixa durante a animação não deixa esperando depois', async () => {
    const eventos = [{ tipo: 'caiu' as const, cor: 'vermelho' as const, casa: 9, efeito: 'buraco' as const }];
    const p = montar({ passos: [{ ...FIM, eventos }], dispensarNaAnimacao: true });
    await p.assentar();
    p.partida.lancarDado();
    await p.assentar();
    expect(p.vencedor()).toBe('vermelho');
  });

  it('largarCarta desfaz a escolha e apaga os destaques', async () => {
    const p = montar({
      inicial: estadoBase({}, ['ima']),
      legais: () => [{ tipo: 'rolar' }, { tipo: 'usarCarta', indice: 0, alvo: 'amarelo' }],
    });
    await p.assentar();
    p.partida.largarCarta();
    expect(p.partida.cartaEscolhida).toBe(false);
    p.partida.tocarCarta(0);
    expect(p.partida.cartaEscolhida).toBe(true);
    p.partida.largarCarta();
    expect(p.partida.cartaEscolhida).toBe(false);
    expect(p.destaques().jogadores).toEqual([]);
    expect(p.pedido()).toMatchObject({ tipo: 'jogar', escolhida: null });
    expect(p.acoes).toEqual([]);
  });
});
