import { describe, expect, it } from 'vitest';
import { aplicar } from '../../src/engine/motor';
import { validarEstado } from '../../src/engine/validar';
import type { EstadoJogo } from '../../src/engine/tipos';
import { CORES, type ConfigPartida } from '../../src/shared/config';
import { jogo, por } from './apoio';

const config = (e: EstadoJogo): ConfigPartida => ({
  participantes: CORES.slice(0, 2).map((cor) => ({ cor, nome: cor, avatar: '', tipo: 'humano' })),
  regras: e.regras,
});
const copia = (e: EstadoJogo) => JSON.parse(JSON.stringify(e));

describe('validarEstado', () => {
  it('aceita um estado do motor depois de ida e volta em JSON', () => {
    let e = jogo();
    for (let i = 0; i < 4 && e.fase === 'jogar'; i++) e = aplicar(e, { tipo: 'rolar' }).estado;
    expect(validarEstado(config(e), copia(e))).toEqual(e);
  });

  const adulteracoes: [string, (v: any) => void][] = [
    ['casa inexistente', (v) => { v.jogadores[0].casa = 99; }],
    ['carta desconhecida', (v) => { v.jogadores[0].cartas = ['bomba']; }],
    ['cartas demais', (v) => { v.jogadores[0].cartas = ['botas', 'botas', 'botas', 'botas']; }],
    ['cor trocada', (v) => { v.jogadores[0].cor = v.jogadores[1].cor; }],
    ['vez fora', (v) => { v.vez = 2; }],
    ['fase', (v) => { v.fase = 'xyz'; }],
    ['caminho sem bifurcação', (v) => { v.fase = 'caminho'; v.passosRestantes = 2; }],
    ['vencedor sem fim', (v) => { v.vencedor = v.jogadores[0].cor; }],
    ['lava', (v) => { v.lava = 2; }],
    ['regras diferentes', (v) => { v.regras.ninguemSai = false; }],
    ['semente', (v) => { v.semente = 'a'; }],
    ['eliminado com ninguém sai', (v) => { v.jogadores[1].eliminado = true; }],
    ['banana fora', (v) => { v.bananas = [200]; }],
    ['sem jogadores', (v) => { v.jogadores = null; }],
    ['preso fora da areia', (v) => { v.jogadores[0].preso = true; }],
    ['sem depoisDoCaminho', (v) => { delete v.depoisDoCaminho; }],
    ['sem rodadaDaLava', (v) => { delete v.rodadaDaLava; }],
    ['lava além da casa 57', (v) => { v.lava = 58 / 59; }],
  ];
  it.each(adulteracoes)('recusa: %s', (_nome, mudar) => {
    const e = jogo();
    por(e, 0, 5);
    const v = copia(e);
    const cfg = config(copia(e));
    mudar(v);
    expect(validarEstado(cfg, v)).toBeNull();
  });

  it('recusa lixo', () => {
    const cfg = config(jogo());
    for (const v of [null, 1, 'x', [], {}]) expect(validarEstado(cfg, v)).toBeNull();
  });
});
