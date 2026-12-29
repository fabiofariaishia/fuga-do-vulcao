import { describe, expect, it } from 'vitest';
import { miraPara, pontoDeQueda } from '../../src/engine/bola';
import { acoesLegais, aplicar, novoJogo } from '../../src/engine/motor';
import { BARCO, CASAS, INICIO, SAIDA_RAPIDA } from '../../src/engine/trilha';
import { MAX_CARTAS, type EstadoJogo } from '../../src/engine/tipos';
import { AJUDAS, CORES } from '../../src/shared/config';
import { andar, corDe, doTipo, j, jogo, por } from './apoio';

const mirarEm = (casa: number) => miraPara(CASAS[casa]!);
const lancarEm = (e: EstadoJogo, casa: number) => aplicar(e, { tipo: 'lancar', ...mirarEm(casa) });
const carta = (e: EstadoJogo, extra: { alvo?: (typeof CORES)[number]; valor?: number } = {}) =>
  aplicar(e, { tipo: 'usarCarta', indice: 0, ...extra });
const temCarta = (e: EstadoJogo) => acoesLegais(e).some((a) => a.tipo === 'usarCarta');

describe('início', () => {
  it('sorteia quem começa, mantendo a ordem da mesa', () => {
    const primeiros = new Set<string>();
    for (let s = 0; s < 80; s++) {
      const e = novoJogo({ modo: 'aventura', ...AJUDAS.familia }, [...CORES], s);
      const ordem = e.jogadores.map((x) => x.cor);
      const i = CORES.indexOf(ordem[0]!);
      expect(ordem).toEqual([...CORES.slice(i), ...CORES.slice(0, i)]);
      primeiros.add(ordem[0]!);
    }
    expect(primeiros.size).toBe(4);
  });

  it('aventura começa no templo sem cartas; rápido, adiantado e com uma carta', () => {
    const a = jogo();
    expect(a.jogadores.map((x) => [x.casa, x.cartas.length])).toEqual([[INICIO, 0], [INICIO, 0]]);
    expect([a.vez, a.rodada, a.lava, a.fase]).toEqual([0, 1, -1, 'jogar']);
    const r = jogo({}, 2, 'rapido');
    expect(r.jogadores.map((x) => [x.casa, x.cartas.length])).toEqual([[SAIDA_RAPIDA, 1], [SAIDA_RAPIDA, 1]]);
  });

  it('recusa menos de 2 jogadores ou cor repetida', () => {
    const regras = { modo: 'aventura' as const, ...AJUDAS.familia };
    expect(() => novoJogo(regras, ['azul'], 1)).toThrow();
    expect(() => novoJogo(regras, ['azul', 'azul'], 1)).toThrow();
  });
});

describe('vez e movimento', () => {
  it('é puro, determinístico e passa a vez', () => {
    const e = jogo();
    const antes = JSON.stringify(e);
    const a = aplicar(e, { tipo: 'rolar' });
    expect(JSON.stringify(e)).toBe(antes);
    expect(aplicar(e, { tipo: 'rolar' })).toEqual(a);
    const [valor] = doTipo(a.eventos, 'rolou')[0]!.valores;
    expect(j(a.estado, 0).casa).toBe(valor);
    expect(a.estado.lancamentos).toBe(1);
  });

  it('moveu lista cada casa visitada', () => {
    const r = andar(jogo(), 2);
    expect(doTipo(r.eventos, 'moveu')[0]).toMatchObject({ de: 0, para: 2, caminho: [1, 2], andando: true, motivo: 'dado' });
    expect(r.estado.vez).toBe(1);
    expect(doTipo(r.eventos, 'passouVez')[0]!.cor).toBe(corDe(r.estado, 1));
  });

  it('nova rodada quando a vez volta ao primeiro', () => {
    const r = andar(andar(jogo(), 1).estado, 1);
    expect(r.estado.rodada).toBe(2);
    expect(doTipo(r.eventos, 'novaRodada')).toHaveLength(1);
  });

  it('lança erro para ação ilegal', () => {
    const e = jogo();
    expect(() => aplicar(e, { tipo: 'caminho', casa: 1 })).toThrow();
    expect(() => aplicar(e, { tipo: 'lancar', angulo: 0, forca: 0 })).toThrow();
    expect(() => aplicar(e, { tipo: 'usarCarta', indice: 0 })).toThrow();
  });

  it('para na bifurcação e segue pelo caminho escolhido', () => {
    const e = jogo();
    por(e, 0, 13);
    const a = andar(e, 3);
    expect([a.estado.fase, a.estado.passosRestantes, j(a.estado, 0).casa]).toEqual(['caminho', 2, 14]);
    expect(acoesLegais(a.estado)).toEqual([{ tipo: 'caminho', casa: 15 }, { tipo: 'caminho', casa: 60 }]);
    const b = aplicar(a.estado, { tipo: 'caminho', casa: 60 });
    expect(j(b.estado, 0).casa).toBe(61);
    expect(() => aplicar(a.estado, { tipo: 'caminho', casa: 20 })).toThrow();
  });
});

describe('casas', () => {
  const cairEm = (casa: number, ajudas = {}, preparar?: (e: EstadoJogo) => void, n = 2) => {
    const e = jogo(ajudas, n);
    por(e, 0, casa - 1);
    preparar?.(e);
    return andar(e, 1);
  };
  const achar = (tipo: string) => CASAS.find((c) => c.tipo === tipo && c.id > 0 && c.id < 60 && CASAS[c.id - 1]!.proximas.length === 1)!.id;

  it('catapulta voa 5 casas', () => {
    const c = achar('catapulta');
    const r = cairEm(c);
    expect(j(r.estado, 0).casa).toBeGreaterThanOrEqual(c + 2);
    expect(doTipo(r.eventos, 'moveu')[1]).toMatchObject({ motivo: 'catapulta', andando: false, para: c + 5 });
  });

  it('cipó leva ao atalho', () => {
    const r = cairEm(achar('cipo'));
    expect(doTipo(r.eventos, 'moveu')[1]!.motivo).toBe('cipo');
  });

  it('dado dourado dá dois dados na próxima vez', () => {
    const r = cairEm(achar('dadoDourado'));
    expect(j(r.estado, 0).dadoDourado).toBe(true);
    const e = r.estado;
    e.vez = 0;
    const s = aplicar(e, { tipo: 'rolar' });
    expect(doTipo(s.eventos, 'rolou')[0]!.valores).toHaveLength(2);
  });

  it('escudo, baú e joga de novo', () => {
    expect(j(cairEm(achar('escudo')).estado, 0).escudo).toBe(true);
    expect(j(cairEm(achar('bau')).estado, 0).cartas).toHaveLength(1);
    const r = cairEm(achar('jogaDeNovo'));
    expect(r.estado.vez).toBe(0);
    expect(doTipo(r.eventos, 'jogaDeNovo')).toHaveLength(1);
  });

  it('baú não passa de 3 cartas', () => {
    const c = achar('bau');
    const r = cairEm(c, {}, (e) => por(e, 0, c - 1, ['botas', 'botas', 'botas']));
    expect(j(r.estado, 0).cartas).toHaveLength(MAX_CARTAS);
  });

  it('buraco volta 4, e o escudo defende', () => {
    const c = achar('buraco');
    expect(j(cairEm(c).estado, 0).casa).toBe(c - 4);
    const r = cairEm(c, {}, (e) => { j(e, 0).escudo = true; });
    expect([j(r.estado, 0).casa, j(r.estado, 0).escudo]).toEqual([c, false]);
    expect(doTipo(r.eventos, 'defendeu')[0]!.com).toBe('escudo');
  });

  it('nem vem não vale contra castigo de casa', () => {
    const c = achar('buraco');
    const r = cairEm(c, {}, (e) => por(e, 0, c - 1, ['nemVem']));
    expect(j(r.estado, 0).casa).toBe(c - 4);
  });

  const naAreia = (castigosLeves: boolean) => {
    const e = cairEm(achar('areiaMovedica'), { castigosLeves }).estado;
    expect(j(e, 0).preso).toBe(true);
    e.vez = 0;
    return e;
  };
  it('areia movediça: par solta, ímpar prende até a 3ª tentativa', () => {
    const e = naAreia(false);
    expect(j(andar(e, 2).estado, 0).preso).toBe(false);
    let atual = e;
    for (let t = 0; t < 2; t++) {
      const r = andar(atual, 1);
      expect(doTipo(r.eventos, 'continuaPreso')).toHaveLength(1);
      atual = { ...r.estado, vez: 0 };
    }
    const fim = andar(atual, 1);
    expect([j(fim.estado, 0).preso, j(fim.estado, 0).casa]).toEqual([false, j(e, 0).casa + 1]);
  });
  it('castigos leves: a areia tira no máximo uma vez', () => {
    const r = andar(naAreia(true), 1);
    const s = andar({ ...r.estado, vez: 0 }, 1);
    expect(j(s.estado, 0).preso).toBe(false);
  });

  const redemoinho = (castigosLeves: boolean, ultimo: number) => {
    const c = achar('redemoinho');
    return { c, r: cairEm(c, { castigosLeves }, (e) => por(e, 1, ultimo)) };
  };
  it('redemoinho troca com o último', () => {
    const { c, r } = redemoinho(false, 2);
    expect([j(r.estado, 0).casa, j(r.estado, 1).casa]).toEqual([2, c]);
  });
  it('castigos leves: redemoinho não faz voltar mais de 4', () => {
    const { c, r } = redemoinho(true, 2);
    expect([j(r.estado, 0).casa, j(r.estado, 1).casa]).toEqual([c - 4, 2]);
  });

  it('desmorona: o primeiro passa e a casa vira buraco', () => {
    const c = achar('desmorona');
    const r = cairEm(c);
    expect([j(r.estado, 0).casa, r.estado.desmoronadas]).toEqual([c, [c]]);
    expect(doTipo(r.eventos, 'desmoronou')).toEqual([{ tipo: 'desmoronou', casa: c }]);
    const s = r.estado;
    por(s, 1, c - 1);
    expect(j(andar(s, 1).estado, 1).casa).toBe(c - 4);
  });

  it('macaco rouba uma carta e dá a quem está atrás', () => {
    const c = achar('macaco');
    const r = cairEm(c, {}, (e) => por(e, 0, c - 1, ['botas']));
    expect([j(r.estado, 0).cartas, j(r.estado, 1).cartas]).toEqual([[], ['botas']]);
  });

  it('vulcão: mirar e depois passar a vez', () => {
    const c = achar('vulcao');
    const r = cairEm(c);
    expect([r.estado.fase, r.estado.depoisDaMira, r.estado.vez]).toEqual(['mirar', 'passar', 0]);
    expect(acoesLegais(r.estado)).toEqual([]);
    const s = lancarEm(r.estado, 40);
    expect([s.estado.fase, s.estado.vez]).toEqual(['jogar', 1]);
  });

  it('casa de evento sorteia os quatro eventos', () => {
    const c = achar('evento');
    const vistos = new Set<string>();
    for (let s = 0; s < 80; s++) {
      const e = jogo({}, 2, 'aventura', s);
      por(e, 0, c - 1);
      por(e, 1, 30);
      const r = andar(e, 1);
      const nome = doTipo(r.eventos, 'eventoGeral')[0]!.evento;
      vistos.add(nome);
      if (nome === 'terremoto') expect(j(r.estado, 1).casa).toBe(28);
      if (nome === 'vento') expect(j(r.estado, 1).casa).toBe(32);
      if (nome === 'chuvaDeCartas') expect(j(r.estado, 1).cartas).toHaveLength(1);
      if (nome === 'erupcao') expect(doTipo(r.eventos, 'bolaDeFogo').map((b) => b.cor)).toEqual([null, null, null]);
    }
    expect(vistos.size).toBe(4);
  });

  it('nunca passa de 3 efeitos na mesma jogada', () => {
    for (let c = 1; c < 59; c++) {
      const e = jogo();
      por(e, 0, c - 1);
      const r = andar(e, 1);
      expect(doTipo(r.eventos, 'caiu').length).toBeLessThanOrEqual(3);
    }
  });
});

describe('cartas', () => {
  const com = (nome: Parameters<typeof por>[3], ajudas = {}) => {
    const e = jogo(ajudas, 3);
    por(e, 0, 10, nome);
    por(e, 1, 30);
    por(e, 2, 2);
    return e;
  };

  it('só uma por vez; botas anda 3 sem efeito da casa', () => {
    const r = carta(com(['botas', 'botas'], {}));
    expect([j(r.estado, 0).casa, r.estado.fase, r.estado.vez]).toEqual([13, 'jogar', 0]);
    expect(doTipo(r.eventos, 'caiu')).toHaveLength(0);
    expect(temCarta(r.estado)).toBe(false);
  });

  it('botas na bifurcação escolhe o caminho e volta a jogar', () => {
    const e = com(['botas']);
    por(e, 0, 13, ['botas']);
    const r = carta(e);
    expect(r.estado.fase).toBe('caminho');
    const s = aplicar(r.estado, { tipo: 'caminho', casa: 15 });
    expect([j(s.estado, 0).casa, s.estado.fase, s.estado.vez]).toEqual([16, 'jogar', 0]);
  });

  it('dado duplo e dado escolhido', () => {
    const d = aplicar(carta(com(['dadoDuplo'])).estado, { tipo: 'rolar' });
    expect(doTipo(d.eventos, 'rolou')[0]!.valores).toHaveLength(2);
    const r = carta(com(['dadoEscolhido']), { valor: 5 });
    expect(doTipo(aplicar(r.estado, { tipo: 'rolar' }).eventos, 'rolou')[0]!.valores).toEqual([5]);
    expect(() => carta(com(['dadoEscolhido']), { valor: 7 })).toThrow();
  });

  it('troca e ímã', () => {
    const e = com(['troca']);
    const r = carta(e, { alvo: corDe(e, 1) });
    expect([j(r.estado, 0).casa, j(r.estado, 1).casa]).toEqual([30, 10]);
    const f = com(['ima']);
    const s = carta(f, { alvo: corDe(f, 1) });
    expect(j(s.estado, 1).casa).toBe(26);
    expect(() => carta(f, { alvo: corDe(f, 0) })).toThrow();
  });

  it('castigos leves: na troca o alvo não volta mais de 4', () => {
    const e = com(['troca'], { castigosLeves: true });
    const r = carta(e, { alvo: corDe(e, 1) });
    expect([j(r.estado, 0).casa, j(r.estado, 1).casa]).toEqual([30, 26]);
  });

  it('nem vem defende e sai da mão; escudo vem antes', () => {
    const e = com(['ima']);
    j(e, 1).cartas = ['nemVem'];
    const r = carta(e, { alvo: corDe(e, 1) });
    expect([j(r.estado, 1).casa, j(r.estado, 1).cartas]).toEqual([30, []]);
    expect(doTipo(r.eventos, 'defendeu')[0]!.com).toBe('nemVem');
    j(e, 1).escudo = true;
    const s = carta(e, { alvo: corDe(e, 1) });
    expect([j(s.estado, 1).escudo, j(s.estado, 1).cartas]).toEqual([false, ['nemVem']]);
  });

  it('banana: quem para nela escorrega 3', () => {
    const r = carta(com(['banana']));
    expect(r.estado.bananas).toEqual([10]);
    const e = r.estado;
    e.vez = 2;
    por(e, 2, 8);
    const s = andar(e, 2);
    expect([j(s.estado, 2).casa, s.estado.bananas]).toEqual([7, []]);
  });

  it('bola de fogo da carta volta a jogar e recua 3 quem estiver perto, inclusive quem lançou', () => {
    const r = carta(com(['bolaDeFogo']));
    expect([r.estado.fase, r.estado.depoisDaMira]).toEqual(['mirar', 'jogar']);
    const s = lancarEm(r.estado, 30);
    expect([s.estado.fase, s.estado.vez, j(s.estado, 1).casa]).toEqual(['jogar', 0, 27]);
    expect(doTipo(s.eventos, 'bolaDeFogo')[0]!.atingidos).toEqual([corDe(r.estado, 1)]);
    const eu = lancarEm(r.estado, 10);
    expect(j(eu.estado, 0).casa).toBe(7);
  });

  it('recusa mira fora dos limites', () => {
    const e = carta(com(['bolaDeFogo'])).estado;
    for (const [angulo, forca] of [[360, 0], [-1, 0], [0, 101], [1.5, 0]] as const) {
      expect(() => aplicar(e, { tipo: 'lancar', angulo, forca })).toThrow();
    }
  });
});

describe('ajudas', () => {
  it('proteção depois do ataque: ligada impede novo ataque, desligada não', () => {
    for (const ligada of [true, false]) {
      const e = jogo({ protecaoDepoisDoAtaque: ligada }, 3);
      por(e, 0, 10, ['ima']);
      por(e, 1, 30);
      por(e, 2, 5, ['ima']);
      const r = carta(e, { alvo: corDe(e, 1) });
      expect(j(r.estado, 1).protegido).toBe(ligada);
      const s = r.estado;
      s.vez = 2;
      s.usouCarta = false;
      expect(acoesLegais(s).some((a) => a.tipo === 'usarCarta' && a.alvo === corDe(e, 1))).toBe(!ligada);
      s.vez = 1;
      expect(j(andar(s, 1).estado, 1).protegido).toBe(false);
    }
  });

  it('cartas melhores para quem está atrás', () => {
    const contar = (ligada: boolean) => {
      let trocas = 0;
      for (let s = 0; s < 600; s++) {
        const e = jogo({ cartasParaQuemEstaAtras: ligada }, 2, 'aventura', s);
        por(e, 0, 2);
        por(e, 1, 40);
        const c = j(andar(e, 1).estado, 0).cartas[0];
        if (c === 'troca' || c === 'dadoEscolhido') trocas++;
      }
      return trocas;
    };
    expect(contar(true)).toBeGreaterThan(contar(false) * 1.4);
  });

  it('mira assistida cai no ponto; sem ela há um desvio pequeno', () => {
    for (const assistida of [true, false]) {
      const e = jogo({ miraAssistida: assistida });
      e.fase = 'mirar';
      const alvo = pontoDeQueda(90, 50);
      const { impacto } = doTipo(aplicar(e, { tipo: 'lancar', angulo: 90, forca: 50 }).eventos, 'bolaDeFogo')[0]!;
      const d = Math.hypot(impacto.x - alvo.x, impacto.z - alvo.z);
      if (assistida) expect(d).toBe(0);
      else {
        expect(d).toBeGreaterThan(0);
        expect(d).toBeLessThanOrEqual(0.9);
      }
    }
  });

  it('chegada livre vence passando; chegada exata volta o excesso', () => {
    const fazer = (livre: boolean, valor: number) => {
      const e = jogo({ chegadaLivre: livre });
      por(e, 0, 57);
      return andar(e, valor);
    };
    expect(fazer(true, 4).estado.vencedor).not.toBeNull();
    expect(fazer(false, 2).estado.vencedor).not.toBeNull();
    const r = fazer(false, 4);
    expect([r.estado.vencedor, j(r.estado, 0).casa]).toEqual([null, 57]);
    expect(doTipo(r.eventos, 'passouDoBarco')).toHaveLength(1);
    expect(doTipo(r.eventos, 'moveu')[0]!.caminho).toEqual([58, 59, 58, 57]);
  });

  /** Último jogador da rodada joga 1 e a lava sobe. */
  const subir = (ninguemSai: boolean, casas: number[], lava = 10 / BARCO) => {
    const e = jogo({ ninguemSai }, casas.length);
    casas.forEach((c, i) => por(e, i, c, ['botas']));
    e.vez = casas.length - 1;
    e.rodada = 40;
    e.lava = lava;
    return andar(e, 1);
  };

  it('lava: ninguém sai, perde uma carta e corre para a frente', () => {
    const r = subir(true, [11, 30]);
    const e = r.estado;
    expect(CASAS[j(e, 0).casa]!.avanco).toBeGreaterThan(e.lava);
    expect([j(e, 0).cartas, j(e, 0).eliminado]).toEqual([[], false]);
    expect(doTipo(r.eventos, 'lavaSubiu')).toHaveLength(1);
  });

  it('lava: sem a ajuda, sai do jogo e sai da vez', () => {
    const r = subir(false, [11, 30, 40]);
    expect(j(r.estado, 0).eliminado).toBe(true);
    expect([r.estado.vez, r.estado.vencedor]).toEqual([1, null]);
  });

  it('lava: se sobrar um, ele vence; se pegar todos, vence quem estava à frente', () => {
    const um = subir(false, [11, 30]);
    expect(um.estado.vencedor).toBe(corDe(um.estado, 1));
    const todos = subir(false, [13, 11], 12 / BARCO);
    expect(todos.estado.vencedor).toBe(corDe(todos.estado, 0));
    expect([todos.estado.fase, j(todos.estado, 0).eliminado]).toEqual(['fim', false]);
  });

  it('lava no barco: o jogo acaba e vence o da frente', () => {
    const r = subir(true, [50, 57], 58 / BARCO);
    expect(r.estado.vencedor).toBe(corDe(r.estado, 1));
  });

  it('não volta para dentro da lava', () => {
    const e = jogo();
    e.lava = 8 / BARCO;
    e.fase = 'mirar';
    por(e, 1, 10);
    expect(j(lancarEm(e, 10).estado, 1).casa).toBe(9);
  });
});
