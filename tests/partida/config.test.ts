import { describe, expect, it } from 'vitest';
import { lerConfig } from '../../src/partida/config';
import { AJUDAS, REGRAS_PADRAO, urlDaPartida, type ConfigPartida } from '../../src/shared/config';

const busca = (config: unknown) => `?config=${encodeURIComponent(JSON.stringify(config))}`;

const valida: ConfigPartida = {
  participantes: [
    { cor: 'azul', nome: 'Ana + Bia & Lu', avatar: '🦊', tipo: 'humano' },
    { cor: 'verde', nome: 'Robô', avatar: '🤖', tipo: 'maquina', nivel: 'dificil' },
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
    ['modo inexistente', busca({ ...valida, regras: { ...valida.regras, modo: 'classico' } })],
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
    expect(config.participantes[0]).toEqual({ cor: 'vermelho', nome: 'Vermelho', avatar: '', tipo: 'humano' });
    expect(config.participantes[1]!.nome).toHaveLength(14);
    expect(config.participantes[1]!.nivel).toBe('medio');
    expect(config.regras).toEqual(REGRAS_PADRAO.rapido);
    expect(config.semente).toBeUndefined();
  });
});
