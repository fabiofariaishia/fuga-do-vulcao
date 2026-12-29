import { describe, expect, it } from 'vitest';
import { BARCO } from '../../src/engine/trilha';
import type { Acao, Resultado } from '../../src/engine/tipos';
import { conferirPasso } from './comparador';
import { casaDe, montar } from './montar';
import { prever } from './oraculo';

const acao: Acao = { tipo: 'rolar' };
const buraco = casaDe('buraco', 4);
const antes = montar([{ casa: buraco - 2 }, { casa: 1 }]);
const certo = () => prever(antes, acao, [{ tipo: 'rolou', cor: 'vermelho', valores: [2] }]);
const conferir = (r: Resultado) => conferirPasso({ semente: 42, passo: 3 }, antes, acao, r);

describe('comparador', () => {
  it('não acusa o resultado certo, mesmo com detalhes livres do motor', () => {
    const r = certo();
    r.estado.semente = 999;
    r.estado.dados = [];
    for (const ev of r.eventos) if (ev.tipo === 'passouVez') ev.cor = 'verde';
    expect(conferir(r)).toBeNull();
  });

  it('aponta semente, passo, ação e o campo diferente', () => {
    const r = certo();
    r.estado.jogadores[0]!.casa = buraco;
    const d = conferir(r)!;
    expect(d).toContain('semente 42, passo 3');
    expect(d).toContain('{"tipo":"rolar"}');
    expect(d).toContain(`jogadores[0] (vermelho).casa: esperado ${buraco - 4}, veio ${buraco}`);
  });

  it('aponta evento que faltou e evento que sobrou', () => {
    const r = certo();
    r.eventos = r.eventos.filter((ev) => ev.tipo !== 'caiu');
    r.eventos.push({ tipo: 'ganhouEscudo', cor: 'verde' });
    const d = conferir(r)!;
    expect(d).toContain('faltou o evento caiu');
    expect(d).toContain('sobrou o evento ganhouEscudo');
  });

  it('aponta caminho errado e evento depois da vitória', () => {
    const r = certo();
    const moveu = r.eventos.find((ev) => ev.tipo === 'moveu')!;
    moveu.caminho = [9];
    expect(conferir(r)).toContain('caminho');

    const fim = montar([{ casa: BARCO - 2 }, {}]);
    const venceu = prever(fim, acao, [{ tipo: 'rolou', cor: 'vermelho', valores: [2] }]);
    venceu.eventos.push(venceu.eventos.splice(-2, 1)[0]!);
    expect(conferirPasso({ semente: 1, passo: 1 }, fim, acao, venceu)).toContain('venceu');
  });

  it('tolera o que o contrato deixa em aberto', () => {
    const r = certo();
    // Voo direto: o caminho pode trazer só o destino. Na casa que desmorona, `caiu` é opcional.
    for (const ev of r.eventos) if (ev.tipo === 'moveu' && ev.motivo === 'buraco') {
      Object.assign(ev, { andando: false, caminho: [ev.para] });
    }
    expect(conferir(r)).toBeNull();
    const d = casaDe('desmorona', 1);
    const e = montar([{ casa: d - 1 }, {}]);
    const sem = prever(e, acao, [{ tipo: 'rolou', cor: 'vermelho', valores: [1] }]);
    sem.eventos = sem.eventos.filter((ev) => ev.tipo !== 'caiu');
    expect(conferirPasso({ semente: 1, passo: 1 }, e, acao, sem)).toBeNull();
  });

  it('transforma ação ilegal e sorteio ausente em divergência', () => {
    const r = certo();
    expect(conferirPasso({ semente: 1, passo: 1 }, antes, { tipo: 'usarCarta', indice: 0 }, r)).toContain('ilegal');
    r.eventos = [];
    expect(conferir(r)).toContain('falta nos eventos');
  });
});
