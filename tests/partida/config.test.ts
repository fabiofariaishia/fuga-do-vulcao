import { describe, expect, it } from 'vitest';
import { lerConfig } from '../../src/partida/config';
import { AJUDAS, REGRAS_PADRAO, urlDaPartida, APARENCIA_PADRAO, type Aparencia, type ConfigPartida } from '../../src/shared/config';

const busca = (config: unknown) => `?config=${encodeURIComponent(JSON.stringify(config))}`;

const valida: ConfigPartida = {
  participantes: [
    { cor: 'azul', nome: 'Ana + Bia & Lu', avatar: '🦊', tipo: 'humano', aparencia: { ...APARENCIA_PADRAO } },
    { cor: 'verde', nome: 'Robô', avatar: '🤖', tipo: 'maquina', nivel: 'dificil', aparencia: { ...APARENCIA_PADRAO } },
  ],
  regras: { modo: 'rapido', ...AJUDAS.desafio, miraAssistida: true },
  semente: 42,
};

describe('lerConfig', () => {
  it('sem config: 1 humano e 3 máquinas na aventura, com as ajudas de família', () => {
    const { config, recusada } = lerConfig('');
    expect(recusada).toBe(false);
    expect(config.participantes.map((p) => p.tipo)).toEqual(['humano', 'maquina', 'maquina', 'maquina']);
    expect(config.regras).toEqual(REGRAS_PADRAO.aventura);
  });

  it('lê o que urlDaPartida gera, com as seis ajudas', () => {
    const url = urlDaPartida(valida);
    expect(lerConfig(url.slice(url.indexOf('?')))).toEqual({ config: valida, recusada: false });
  });

  it.each(Object.keys(AJUDAS.familia) as (keyof typeof AJUDAS.familia)[])('a ajuda %s é lida sozinha', (chave) => {
    const regras = { modo: 'aventura', ...AJUDAS.familia, [chave]: !AJUDAS.familia[chave] };
    expect(lerConfig(busca({ ...valida, regras })).config.regras).toEqual(regras);
  });

  it.each([
    ['JSON quebrado', '?config=%7Babc'],
    ['um só participante', busca({ ...valida, participantes: valida.participantes.slice(0, 1) })],
    ['cores repetidas', busca({ ...valida, participantes: [valida.participantes[0], valida.participantes[0]] })],
    ['cor inexistente', busca({ ...valida, participantes: [valida.participantes[0], { ...valida.participantes[1], cor: 'roxo' }] })],
    ['nenhum humano', busca({ ...valida, participantes: valida.participantes.map((p) => ({ ...p, tipo: 'maquina' })) })],
    ['modo inexistente', busca({ ...valida, regras: { ...valida.regras, modo: 'relampago' } })],
    ['não é objeto', busca(3)],
    ['grande demais', `?config=${'a'.repeat(9000)}`],
  ])('recusa %s e usa o padrão', (_nome, entrada) => {
    const { config, recusada } = lerConfig(entrada);
    expect(recusada).toBe(true);
    expect(config.participantes).toHaveLength(4);
  });

  it('apara textos longos, preenche nome e nível e ignora campos estranhos', () => {
    const { config } = lerConfig(
      busca({
        participantes: [
          { cor: 'vermelho', nome: '   ', avatar: 7, tipo: 'humano', extra: 1 },
          { cor: 'amarelo', nome: 'x'.repeat(80), avatar: '', tipo: 'maquina', nivel: 'impossivel' },
        ],
        regras: { modo: 'rapido', castigosLeves: 'sim', outra: true },
        semente: 'abc',
      }),
    );
    expect(config.participantes[0]).toEqual({ cor: 'vermelho', nome: 'Vermelho', avatar: '', tipo: 'humano', aparencia: APARENCIA_PADRAO });
    expect(config.participantes[1]!.nome).toHaveLength(14);
    expect(config.participantes[1]!.nivel).toBe('medio');
    expect(config.regras).toEqual(REGRAS_PADRAO.rapido);
    expect(config.semente).toBeUndefined();
  });
});

describe('aparência dos exploradores', () => {
  const pirata: Aparencia = { corpo: 'feminino', chapeu: 'pirata', blusa: 'florida', baixo: 'saiaPregas' };
  const ler = (aparencia: unknown) =>
    lerConfig(busca({ ...valida, participantes: [{ ...valida.participantes[0], aparencia }, valida.participantes[1]] }));

  it('a válida passa e sobrevive à revanche', () => {
    const { config, recusada } = ler(pirata);
    expect(recusada).toBe(false);
    expect(config.participantes[0]!.aparencia).toEqual(pirata);
    const url = urlDaPartida({ ...config, semente: undefined });
    expect(lerConfig(url.slice(url.indexOf('?'))).config.participantes[0]!.aparencia).toEqual(pirata);
  });

  it.each([
    ['ausente', undefined, APARENCIA_PADRAO],
    ['não é objeto', 'pirata', APARENCIA_PADRAO],
    ['com peça inexistente', { ...pirata, chapeu: 'coroa' }, { ...pirata, chapeu: APARENCIA_PADRAO.chapeu }],
    ['com peças faltando', { corpo: 'feminino' }, { ...APARENCIA_PADRAO, corpo: 'feminino' }],
  ])('%s: o que não serve vira o padrão, sem recusar a partida', (_nome, aparencia, esperada) => {
    const { config, recusada } = ler(aparencia);
    expect(recusada).toBe(false);
    expect(config.participantes[0]!.aparencia).toEqual(esperada);
  });
});
