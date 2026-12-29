import { describe, expect, it } from 'vitest';
import { BARCO, CASAS } from '../../src/engine/trilha';
import type { Acao, Evento, Resultado } from '../../src/engine/tipos';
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

  it('quem voa tem no caminho só o destino', () => {
    const voar = (caminho?: number[]) => {
      const r = certo();
      for (const ev of r.eventos) if (ev.tipo === 'moveu' && ev.motivo === 'buraco') {
        Object.assign(ev, { andando: false, caminho: caminho ?? [ev.para] });
      }
      return r;
    };
    expect(conferir(voar())).toBeNull();
    expect(conferir(voar([buraco - 1, buraco - 2, buraco - 3, buraco - 4]))).toContain('caminho');
  });

  it('não aceita caiu na casa que desmorona', () => {
    const d = casaDe('desmorona', 1);
    const e = montar([{ casa: d - 1 }, {}]);
    const r = prever(e, acao, [{ tipo: 'rolou', cor: 'vermelho', valores: [1] }]);
    r.eventos = r.eventos.filter((ev) => ev.tipo !== 'caiu');
    expect(conferirPasso({ semente: 1, passo: 1 }, e, acao, r)).toBeNull();
    r.eventos.splice(2, 0, { tipo: 'caiu', cor: 'vermelho', casa: d, efeito: 'desmorona' });
    expect(conferirPasso({ semente: 1, passo: 1 }, e, acao, r)).toContain('sobrou o evento caiu');
  });

  it('no fim não há passouVez nem eliminado do vencedor', () => {
    // A lava pega os dois juntos na virada da rodada.
    const e = montar([{ casa: 5 }, { casa: 3 }], { vez: 1, rodada: 30, lava: CASAS[5]!.avanco - 0.001 });
    const rolou: Evento = { tipo: 'rolou', cor: 'verde', valores: [1] };
    const limpo = () => {
      const r = prever(e, acao, [rolou]);
      r.eventos = r.eventos.filter((ev) => ev.tipo !== 'passouVez'
        && !(ev.tipo === 'eliminado' && ev.cor === r.estado.vencedor));
      return r;
    };
    const com = (extra: Evento) => {
      const r = limpo();
      r.eventos.splice(-1, 0, extra);
      return conferirPasso({ semente: 1, passo: 1 }, e, acao, r);
    };
    expect(limpo().estado.fase).toBe('fim');
    expect(conferirPasso({ semente: 1, passo: 1 }, e, acao, limpo())).toBeNull();
    expect(com({ tipo: 'passouVez', cor: 'vermelho' })).toContain('sobrou o evento passouVez');
    expect(com({ tipo: 'eliminado', cor: limpo().estado.vencedor! })).toContain('sobrou o evento eliminado');
  });

  it('transforma ação ilegal e sorteio ausente em divergência', () => {
    const r = certo();
    expect(conferirPasso({ semente: 1, passo: 1 }, antes, { tipo: 'usarCarta', indice: 0 }, r)).toContain('ilegal');
    r.eventos = [];
    expect(conferir(r)).toContain('falta nos eventos');
  });
});
