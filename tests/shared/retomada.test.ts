import { describe, expect, it, vi } from 'vitest';
import type { EstadoJogo } from '../../src/engine/tipos';
import { abrirPartida } from '../../src/partida/abertura';
import { REGRAS_PADRAO, urlDaPartida, type ConfigPartida } from '../../src/shared/config';
import { apagarPartida, CHAVE_PARTIDA, lerPartida, salvarPartida, type DepositoPartida } from '../../src/shared/retomada';
import { estadoBase } from '../partida/apoio';

// o motor é de outra frente: aqui só importa o que a partida salva e devolve
vi.mock('../../src/engine/motor', () => ({
  novoJogo: (regras: unknown, cores: unknown[], semente: number) => ({ regras, cores, semente }),
}));
vi.mock('../../src/engine/validar', () => ({
  validarEstado: (_c: unknown, v: unknown) => (v && (v as { fase?: string }).fase !== 'fim' ? v : null),
}));

function deposito(inicial?: string) {
  const dados = new Map<string, string>(inicial === undefined ? [] : [[CHAVE_PARTIDA, inicial]]);
  const d: DepositoPartida = {
    getItem: (c) => dados.get(c) ?? null,
    setItem: (c, v) => void dados.set(c, v),
    removeItem: (c) => void dados.delete(c),
  };
  return { d, dados };
}

const config: ConfigPartida = {
  participantes: [
    { cor: 'vermelho', nome: 'Marina', avatar: '🦊', tipo: 'humano' },
    { cor: 'amarelo', nome: 'Robô Amarelo', avatar: '🤖', tipo: 'maquina', nivel: 'dificil' },
  ],
  regras: { ...REGRAS_PADRAO.rapido },
  semente: 7,
};

const gravado = (estado: unknown, extra: object = {}) =>
  JSON.stringify({ versao: 1, salvaEm: 1, config, estado, ...extra });

describe('salvar e ler', () => {
  it.each([
    ['jogar, com a carta já usada', { fase: 'jogar', usouCarta: true, valorEscolhido: 5 }],
    ['caminho das botas (depois ainda lança)', { fase: 'caminho', passosRestantes: 2, depoisDoCaminho: 'jogar', usouCarta: true }],
    ['caminho do dado (depois passa a vez)', { fase: 'caminho', passosRestantes: 4, depoisDoCaminho: 'passar', dados: [5] }],
    ['mirar da carta', { fase: 'mirar', depoisDaMira: 'jogar', usouCarta: true }],
    ['mirar da casa do vulcão', { fase: 'mirar', depoisDaMira: 'passar', dados: [3] }],
  ] as [string, Partial<EstadoJogo>][])('volta no mesmo ponto: %s', (_nome, mudancas) => {
    const estado = estadoBase({ rodada: 4, lava: 0.2, ...mudancas });
    const { d } = deposito();
    expect(salvarPartida(config, estado, d)).toBe(true);
    expect(abrirPartida('?retomar=1', () => 99, d)).toEqual({ config, estado, recusada: false, retomada: true });
  });

  it('apagar remove a partida', () => {
    const { d, dados } = deposito();
    salvarPartida(config, estadoBase(), d);
    expect(dados.size).toBe(1);
    apagarPartida(d);
    expect(dados.size).toBe(0);
  });

  it('se a gravação falhar, o save velho sai para não repetir jogadas', () => {
    const { d, dados } = deposito();
    salvarPartida(config, estadoBase(), d);
    d.setItem = () => {
      throw new Error('cheio');
    };
    expect(salvarPartida(config, estadoBase(), d)).toBe(false);
    expect(dados.size).toBe(0);
  });

  it('armazenamento bloqueado não lança erro', () => {
    const bloqueado = () => {
      throw new Error('bloqueado');
    };
    const d: DepositoPartida = { getItem: bloqueado, setItem: bloqueado, removeItem: bloqueado };
    expect(lerPartida(d)).toBeNull();
    expect(salvarPartida(config, estadoBase(), d)).toBe(false);
    expect(() => apagarPartida(d)).not.toThrow();
  });

  it.each([
    ['não é JSON', '{'],
    ['nulo', 'null'],
    ['outra versão', gravado(estadoBase(), { versao: 2 })],
    ['config inválida', gravado(estadoBase(), { config: { participantes: [] } })],
    ['estado recusado pelo motor', gravado(estadoBase({ fase: 'fim' }))],
  ])('descarta o save: %s', (_nome, texto) => {
    const { d, dados } = deposito(texto);
    expect(lerPartida(d)).toBeNull();
    expect(dados.size).toBe(0);
  });
});

describe('abrirPartida', () => {
  it('pela config, cria o jogo com as regras, as cores e a semente pedidas', () => {
    const a = abrirPartida(urlDaPartida(config).replace('jogo.html', ''), () => 99, deposito().d)!;
    expect(a).toMatchObject({ config, recusada: false, retomada: false });
    expect(a.estado).toEqual({ regras: config.regras, cores: ['vermelho', 'amarelo'], semente: 7 });
  });

  it('sem semente na config, sorteia uma', () => {
    expect(abrirPartida('', () => 99, deposito().d)!.estado.semente).toBe(99);
  });

  it('continuar sem partida válida devolve nulo', () => {
    expect(abrirPartida('?retomar=1', () => 99, deposito('lixo').d)).toBeNull();
  });
});
