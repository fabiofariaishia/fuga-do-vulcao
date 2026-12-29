import { describe, expect, it } from 'vitest';
import { escolherAcao } from '../../src/bot/bot';
import { aplicar, novoJogo } from '../../src/engine/motor';
import type { EstadoJogo } from '../../src/engine/tipos';
import { abrirPartida } from '../../src/partida/abertura';
import { APARENCIA_PADRAO, REGRAS_PADRAO, urlDaPartida, type ConfigPartida } from '../../src/shared/config';
import { apagarPartida, CHAVE_PARTIDA, lerPartida, salvarPartida, type DepositoPartida } from '../../src/shared/retomada';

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
    { cor: 'vermelho', nome: 'Marina', avatar: '🦊', tipo: 'humano', aparencia: { corpo: 'feminino', chapeu: 'pirata', blusa: 'colete', baixo: 'saia' } },
    { cor: 'amarelo', nome: 'Robô Amarelo', avatar: '🤖', tipo: 'maquina', nivel: 'dificil', aparencia: { ...APARENCIA_PADRAO } },
  ],
  regras: { ...REGRAS_PADRAO.rapido },
  semente: 7,
};

const nova = () => novoJogo(config.regras, ['vermelho', 'amarelo'], 7);

/** Primeiro estado, em partidas de robôs com o motor de verdade, que satisfaz a condição. */
function ate(condicao: (e: EstadoJogo) => boolean): EstadoJogo {
  for (let semente = 1; semente < 200; semente++) {
    let e = novoJogo(config.regras, ['vermelho', 'amarelo'], semente);
    for (let i = 0; i < 600 && e.fase !== 'fim'; i++) {
      if (condicao(e)) return e;
      e = aplicar(e, escolherAcao(e, 'medio')).estado;
    }
  }
  throw new Error('nenhuma partida chegou ao estado pedido');
}

/** A versão vem de um save de verdade: ela sobe quando a trilha muda. */
const versaoAtual = (): number => {
  const { d, dados } = deposito();
  salvarPartida(config, nova(), d);
  return (JSON.parse(dados.get(CHAVE_PARTIDA)!) as { versao: number }).versao;
};

const gravado = (estado: unknown, extra: object = {}) =>
  JSON.stringify({ versao: versaoAtual(), salvaEm: 1, config, estado, ...extra });

describe('salvar e ler', () => {
  it.each([
    ['jogar', (e: EstadoJogo) => e.fase === 'jogar' && e.lancamentos > 6],
    ['jogar, com a carta já usada', (e: EstadoJogo) => e.fase === 'jogar' && e.usouCarta],
    ['caminho do dado', (e: EstadoJogo) => e.fase === 'caminho' && e.depoisDoCaminho === 'passar'],
    ['mirar da casa do vulcão', (e: EstadoJogo) => e.fase === 'mirar' && e.depoisDaMira === 'passar'],
    ['mirar da carta', (e: EstadoJogo) => e.fase === 'mirar' && e.depoisDaMira === 'jogar'],
  ])('volta no mesmo ponto e segue igual: %s', (_nome, condicao) => {
    const estado = ate(condicao);
    const { d } = deposito();
    expect(salvarPartida(config, estado, d)).toBe(true);
    const aberta = abrirPartida('?retomar=1', () => 99, d)!;
    expect(aberta).toEqual({ config, estado, recusada: false, retomada: true });
    const acao = escolherAcao(estado, 'medio');
    expect(aplicar(aberta.estado, acao)).toEqual(aplicar(estado, acao));
  });

  it('apagar remove a partida', () => {
    const { d, dados } = deposito();
    salvarPartida(config, nova(), d);
    expect(dados.size).toBe(1);
    apagarPartida(d);
    expect(dados.size).toBe(0);
  });

  it('se a gravação falhar, o save velho sai para não repetir jogadas', () => {
    const { d, dados } = deposito();
    salvarPartida(config, nova(), d);
    d.setItem = () => {
      throw new Error('cheio');
    };
    expect(salvarPartida(config, nova(), d)).toBe(false);
    expect(dados.size).toBe(0);
  });

  it('armazenamento bloqueado não lança erro', () => {
    const bloqueado = () => {
      throw new Error('bloqueado');
    };
    const d: DepositoPartida = { getItem: bloqueado, setItem: bloqueado, removeItem: bloqueado };
    expect(lerPartida(d)).toBeNull();
    expect(salvarPartida(config, nova(), d)).toBe(false);
    expect(() => apagarPartida(d)).not.toThrow();
  });

  it.each([
    ['não é JSON', '{'],
    ['nulo', 'null'],
    ['versão anterior, de outra trilha', gravado(nova(), { versao: versaoAtual() - 1 })],
    ['config inválida', gravado(nova(), { config: { participantes: [] } })],
    ['estado recusado pelo motor', gravado({ ...nova(), vez: 9 })],
  ])('descarta o save: %s', (_nome, texto) => {
    const { d, dados } = deposito(texto);
    expect(lerPartida(d)).toBeNull();
    expect(dados.size).toBe(0);
  });
});

describe('abrirPartida', () => {
  it('pela config, cria o jogo com as regras e a semente pedidas', () => {
    const a = abrirPartida(urlDaPartida(config).replace('jogo.html', ''), () => 99, deposito().d)!;
    expect(a).toEqual({ config, estado: nova(), recusada: false, retomada: false });
  });

  it('sem semente na config, sorteia uma', () => {
    const a = abrirPartida('', () => 99, deposito().d)!;
    expect(a.estado).toEqual(novoJogo(a.config.regras, a.config.participantes.map((p) => p.cor), 99));
  });

  it('continuar sem partida válida devolve nulo', () => {
    expect(abrirPartida('?retomar=1', () => 99, deposito('lixo').d)).toBeNull();
  });
});
