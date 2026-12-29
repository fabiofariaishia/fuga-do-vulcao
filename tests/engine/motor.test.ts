import { describe, expect, it } from 'vitest';
import './tabuleiro-de-ensaio';
import { miraPara, pontoDeQueda } from '../../src/engine/bola';
import { acoesLegais, aplicar, novoJogo, tipoAtual } from '../../src/engine/motor';
import { BARCO, CASAS, INICIO, LAVA, SAIDA_RAPIDA } from '../../src/engine/trilha';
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
    const e = cairEm(26, { castigosLeves }).estado;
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
    expect([j(r.estado, 0).casa, j(r.estado, 1).casa]).toEqual([c - 4, c]);
  });

  it('desmorona: atravessar não derruba', () => {
    const c = achar('desmorona');
    const e = jogo();
    por(e, 0, c - 1);
    expect(andar(e, 2).estado.desmoronadas).toEqual([]);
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

  it('banana: quem para nela volta 2, a casca some e a casa não faz efeito', () => {
    const r = carta(com(['banana']));
    expect(r.estado.bananas).toEqual([10]);
    const e = r.estado;
    e.vez = 2;
    por(e, 2, 8);
    j(e, 2).protegido = true;
    const s = andar(e, 2);
    expect([j(s.estado, 2).casa, s.estado.bananas]).toEqual([8, []]);
    expect(doTipo(s.eventos, 'caiu')).toHaveLength(0);
    j(e, 2).escudo = true;
    por(e, 2, 1);
    e.bananas = [3];
    const d = andar(e, 2);
    expect([j(d.estado, 2).casa, d.estado.bananas, j(d.estado, 2).cartas]).toEqual([3, [], []]);
    expect(doTipo(d.eventos, 'caiu')).toHaveLength(0);
  });

  it('banana: quem a deixou não escorrega enquanto não sai da casa', () => {
    const e = com(['banana']);
    por(e, 0, 21, ['banana']);
    j(e, 0).preso = true;
    const s = andar(carta(e).estado, 1);
    expect([j(s.estado, 0).casa, s.estado.bananas]).toEqual([21, [21]]);
  });

  it('bola de fogo da carta volta a jogar, recua 3 quem estiver perto e nunca quem lançou', () => {
    const r = carta(com(['bolaDeFogo']));
    expect([r.estado.fase, r.estado.depoisDaMira]).toEqual(['mirar', 'jogar']);
    const s = lancarEm(r.estado, 30);
    expect([s.estado.fase, s.estado.vez, j(s.estado, 1).casa]).toEqual(['jogar', 0, 27]);
    expect(doTipo(s.eventos, 'bolaDeFogo')[0]!.atingidos).toEqual([corDe(r.estado, 1)]);
    const eu = lancarEm(r.estado, 10);
    expect([j(eu.estado, 0).casa, doTipo(eu.eventos, 'bolaDeFogo')[0]!.atingidos]).toEqual([10, []]);
  });

  it('o impacto pega a casa e as vizinhas', () => {
    const e = com(['bolaDeFogo']);
    por(e, 1, 31);
    por(e, 2, 29);
    const s = lancarEm(carta(e).estado, 30);
    expect(doTipo(s.eventos, 'bolaDeFogo')[0]!.atingidos).toHaveLength(2);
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
      const de = j(s, 1).casa;
      const outro = carta(s, { alvo: corDe(e, 1) });
      expect(j(outro.estado, 1).casa).toBe(ligada ? de : de - 4);
      expect(doTipo(outro.eventos, 'defendeu').map((d) => d.com)).toEqual(ligada ? ['protecao'] : []);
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
    expect(contar(true)).toBeGreaterThan(contar(false) * 1.2);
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

  it('chegada livre vence passando; na exata quem passaria fica onde está e a vez passa', () => {
    const fazer = (livre: boolean, valor: number) => {
      const e = jogo({ chegadaLivre: livre });
      por(e, 0, 57);
      return andar(e, valor);
    };
    expect(fazer(true, 4).estado.vencedor).not.toBeNull();
    expect(fazer(false, 2).estado.vencedor).not.toBeNull();
    const r = fazer(false, 4);
    expect([r.estado.vencedor, j(r.estado, 0).casa, r.estado.vez]).toEqual([null, 57, 1]);
    expect(doTipo(r.eventos, 'passouDoBarco')).toHaveLength(1);
    expect(doTipo(r.eventos, 'moveu')).toHaveLength(0);
    expect(doTipo(r.eventos, 'caiu')).toHaveLength(0);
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
    const r = subir(true, [11, 28]);
    const e = r.estado;
    expect(CASAS[j(e, 0).casa]!.avanco).toBeGreaterThan(e.lava);
    expect([j(e, 0).cartas, j(e, 0).eliminado]).toEqual([[], false]);
    expect(doTipo(r.eventos, 'lavaSubiu')).toHaveLength(1);
  });

  it('lava: sem a ajuda, sai do jogo e sai da vez', () => {
    const r = subir(false, [11, 40, 28]);
    expect(j(r.estado, 0).eliminado).toBe(true);
    expect([r.estado.vez, r.estado.vencedor]).toEqual([1, null]);
  });

  it('lava: se sobrar um, ele vence; se pegar todos, vence quem estava à frente', () => {
    const um = subir(false, [11, 28]);
    expect(um.estado.vencedor).toBe(corDe(um.estado, 1));
    const todos = subir(false, [15, 13], 14 / BARCO);
    expect(todos.estado.vencedor).toBe(corDe(todos.estado, 0));
    expect([todos.estado.fase, j(todos.estado, 0).eliminado]).toEqual(['fim', false]);
  });

  it('a lava para de subir na casa 57 e ninguém é empurrado até o barco', () => {
    const r = subir(true, [50, 57], 56.5 / BARCO);
    expect(r.estado.lava).toBe(57 / BARCO);
    expect([j(r.estado, 0).casa, j(r.estado, 1).casa, r.estado.vencedor]).toEqual([58, 58, null]);
    const s = subir(true, [58, 58], 57 / BARCO);
    expect(doTipo(s.eventos, 'lavaSubiu')).toHaveLength(0);
  });

  it('empate na lava: vence o primeiro na ordem de jogada', () => {
    const r = subir(false, [13, 12], 12.5 / BARCO);
    expect(r.estado.vencedor).toBe(corDe(r.estado, 0));
  });

  it('quem recua para dentro da lava é tratado na hora', () => {
    for (const ninguemSai of [true, false]) {
      const e = jogo({ ninguemSai }, 3);
      e.lava = 8 / BARCO;
      e.fase = 'mirar';
      por(e, 0, 30);
      por(e, 1, 10, ['botas']);
      por(e, 2, 40);
      const r = lancarEm(e, 10);
      if (ninguemSai) expect([j(r.estado, 1).casa, j(r.estado, 1).cartas]).toEqual([9, []]);
      else expect(j(r.estado, 1).eliminado).toBe(true);
    }
  });
});

describe('detalhes de regra', () => {
  const comEvento = (nome: string, preparar: (e: EstadoJogo) => void, ajudas = {}) => {
    for (let s = 0; s < 200; s++) {
      const e = jogo(ajudas, 3, 'aventura', s);
      por(e, 0, 12);
      por(e, 1, 30);
      por(e, 2, 45);
      preparar(e);
      const r = andar(e, 1);
      if (doTipo(r.eventos, 'eventoGeral')[0]?.evento === nome) return r;
    }
    throw new Error(`não saiu ${nome}`);
  };

  it('nada defende do terremoto', () => {
    const r = comEvento('terremoto', (e) => {
      j(e, 1).escudo = true;
      j(e, 1).protegido = true;
      j(e, 1).cartas = ['nemVem'];
    });
    expect([j(r.estado, 1).casa, j(r.estado, 1).escudo, j(r.estado, 1).cartas]).toEqual([28, true, ['nemVem']]);
  });

  it('o vento para na casa 58', () => {
    const r = comEvento('vento', (e) => por(e, 2, 57));
    expect([j(r.estado, 2).casa, r.estado.vencedor]).toEqual([58, null]);
  });

  it('erupção: cada bola cai perto de um explorador, e só o escudo defende', () => {
    for (let t = 0; t < 5; t++) {
      const r = comEvento('erupcao', (e) => {
        e.semente += t * 1000;
        for (const x of e.jogadores) Object.assign(x, { protegido: true, cartas: ['nemVem'] });
      });
      // onde alguém estava antes ou depois de cada recuo
      const casas = [13, 30, 45, ...doTipo(r.eventos, 'moveu').map((m) => m.para)];
      for (const bola of doTipo(r.eventos, 'bolaDeFogo')) {
        const perto = Math.min(...casas.map((c) => Math.hypot(CASAS[c]!.x - bola.impacto.x, CASAS[c]!.z - bola.impacto.z)));
        expect(perto).toBeLessThanOrEqual(1.05);
      }
      expect(doTipo(r.eventos, 'defendeu')).toEqual([]);
    }
  });

  it('proteção e "Nem vem!" defendem de ímã e troca; a proteção vem primeiro', () => {
    for (const nome of ['ima', 'troca'] as const) {
      const e = jogo({}, 2);
      por(e, 0, 10, [nome]);
      por(e, 1, 30, ['nemVem']);
      j(e, 1).escudo = true;
      j(e, 1).protegido = true;
      const r = carta(e, { alvo: corDe(e, 1) });
      expect(doTipo(r.eventos, 'defendeu')[0]!.com).toBe('protecao');
      expect([j(r.estado, 0).casa, j(r.estado, 1).casa, j(r.estado, 1).escudo]).toEqual([10, 30, true]);
    }
  });

  it('castigos leves contam casas pela trilha: a partir do atalho, 3 casas cabem no limite', () => {
    const e = jogo({ castigosLeves: true });
    por(e, 0, 35, ['troca']);
    por(e, 1, 64);
    const r = carta(e, { alvo: corDe(e, 1) });
    expect([j(r.estado, 0).casa, j(r.estado, 1).casa]).toEqual([64, 35]);
  });

  it('castigos leves nunca deixam pior do que a própria troca', () => {
    const e = jogo({ castigosLeves: true });
    por(e, 0, 65, ['troca']);
    por(e, 1, 37);
    const r = carta(e, { alvo: corDe(e, 1) });
    expect([j(r.estado, 0).casa, j(r.estado, 1).casa]).toEqual([37, 65]);
  });

  it('quem está à frente na troca, com castigos leves, recua no máximo 4', () => {
    const e = jogo({ castigosLeves: true });
    por(e, 0, 40, ['troca']);
    por(e, 1, 10);
    const r = carta(e, { alvo: corDe(e, 1) });
    expect([j(r.estado, 0).casa, j(r.estado, 1).casa]).toEqual([36, 40]);
  });

  it('voltar casas a partir do atalho segue até a bifurcação e continua pela principal', () => {
    const e = jogo();
    e.fase = 'mirar';
    por(e, 1, 60);
    const r = lancarEm(e, 60);
    expect(doTipo(r.eventos, 'moveu')[0]!.para).toBe(12);
  });

  it('último e empate: o último não é trocado nem roubado; no empate está atrás quem joga depois', () => {
    const casaDe = (tipo: string) => CASAS.find((c) => c.tipo === tipo)!.id;
    for (const tipo of ['redemoinho', 'macaco']) {
      const c = casaDe(tipo);
      const e = jogo({ castigosLeves: false }, 2);
      por(e, 0, c - 1, ['botas']);
      por(e, 1, 50);
      const r = andar(e, 1);
      expect([j(r.estado, 0).casa, j(r.estado, 0).cartas]).toEqual([c, ['botas']]);
      // empatados: quem joga primeiro está à frente, então perde para o outro
      const f = jogo({ castigosLeves: false }, 2);
      por(f, 0, c - 1, ['botas']);
      por(f, 1, c);
      const s = andar(f, 1);
      if (tipo === 'macaco') expect(j(s.estado, 1).cartas).toEqual(['botas']);
    }
  });

  it('carta que não cabe na mão é descartada', () => {
    const c = CASAS.find((x) => x.tipo === 'macaco')!.id;
    const e = jogo();
    por(e, 0, c - 1, ['troca']);
    por(e, 1, 2, ['botas', 'botas', 'botas']);
    expect(doTipo(andar(e, 1).eventos, 'perdeuCarta')).toEqual([{ tipo: 'perdeuCarta', cor: corDe(e, 0), carta: 'troca', para: null }]);
    const f = jogo();
    por(f, 0, 2, ['botas', 'botas', 'botas']);
    const bau = andar(f, 1);
    expect(doTipo(bau.eventos, 'perdeuCarta')[0]!.para).toBeNull();
    expect(j(bau.estado, 0).cartas).toEqual(['botas', 'botas', 'botas']);
  });

  it('dado escolhido fixa o primeiro dos dois dados dourados', () => {
    const e = jogo();
    por(e, 0, 1, ['dadoEscolhido']);
    j(e, 0).dadoDourado = true;
    const r = aplicar(carta(e, { valor: 5 }).estado, { tipo: 'rolar' });
    const { valores } = doTipo(r.eventos, 'rolou')[0]!;
    expect([valores.length, valores[0]]).toEqual([2, 5]);
  });

  it('joga de novo não libera outra carta', () => {
    const c = CASAS.find((x) => x.tipo === 'jogaDeNovo')!.id;
    const e = jogo();
    por(e, 0, c - 4, ['botas', 'banana']);
    const r = andar(carta(e).estado, 1);
    expect([r.estado.vez, r.estado.usouCarta, temCarta(r.estado)]).toEqual([0, true, false]);
  });

  it('botas na bifurcação voltam para jogar; o dado encerra a vez', () => {
    const e = jogo();
    por(e, 0, 13, ['botas']);
    expect(carta(e).estado.depoisDoCaminho).toBe('jogar');
    const d = andar(e, 3).estado;
    expect(d.depoisDoCaminho).toBe('passar');
    expect(aplicar(d, { tipo: 'caminho', casa: 15 }).estado.vez).toBe(1);
  });

  it('areia: preso não usa botas e todo empurrão solta', () => {
    const e = jogo();
    por(e, 0, 21, ['botas']);
    j(e, 0).preso = true;
    expect(temCarta(e)).toBe(false);
    e.vez = 1;
    por(e, 1, 5, ['ima']);
    expect(j(carta(e, { alvo: corDe(e, 0) }).estado, 0).preso).toBe(false);
  });

  it('tipoAtual: casa desmoronada é buraco', () => {
    const e = jogo();
    expect([tipoAtual(e, 27), tipoAtual(e, 9), tipoAtual(e, 1)]).toEqual(['desmorona', 'buraco', 'comum']);
    e.desmoronadas = [27];
    expect(tipoAtual(e, 27)).toBe('buraco');
  });

  it('a rodada da lava fica no estado', () => {
    expect([jogo().rodadaDaLava, jogo({}, 2, 'rapido').rodadaDaLava]).toEqual([LAVA.aventura.inicio, LAVA.rapido.inicio]);
  });
  it('botas não ativam banana, desmorona nem a casa em que param', () => {
    const e = jogo();
    por(e, 0, 24, ['botas']);
    e.bananas = [27];
    const r = carta(e);
    expect([j(r.estado, 0).casa, r.estado.bananas, r.estado.desmoronadas]).toEqual([27, [27], []]);
  });

  it('botas com chegada exata: passando, fica, gasta a carta e ainda lança; chegando, vence', () => {
    const e = jogo({ chegadaLivre: false });
    por(e, 0, 57, ['botas']);
    const r = carta(e);
    expect([j(r.estado, 0).casa, j(r.estado, 0).cartas, r.estado.vez, r.estado.fase]).toEqual([57, [], 0, 'jogar']);
    expect(doTipo(r.eventos, 'passouDoBarco')).toHaveLength(1);
    expect(acoesLegais(r.estado)).toEqual([{ tipo: 'rolar' }]);
    por(e, 0, 56, ['botas']);
    expect(carta(e).estado.vencedor).toBe(corDe(e, 0));
  });

  it('lava num atalho: foge pelo próprio atalho', () => {
    const e = jogo();
    e.lava = CASAS[60]!.avanco - 1.4 / BARCO;
    e.vez = 1;
    e.rodada = 40;
    por(e, 0, 60);
    por(e, 1, 40);
    const r = andar(e, 3);
    expect(j(r.estado, 0).casa).toBe(61);
  });

  it('erupção com castigos leves atinge cada um no máximo uma vez', () => {
    let repetiu = false;
    for (const castigosLeves of [true, false]) {
      for (let t = 0; t < 8; t++) {
        const r = comEvento('erupcao', (e) => void (e.semente += t * 1000), { castigosLeves });
        const todos = doTipo(r.eventos, 'bolaDeFogo').flatMap((b) => b.atingidos);
        if (castigosLeves) expect(new Set(todos).size).toBe(todos.length);
        else repetiu ||= new Set(todos).size < todos.length;
      }
    }
    expect(repetiu).toBe(true);
  });

  it('troca: quem está preso se solta', () => {
    const e = jogo();
    por(e, 0, 21, ['troca']);
    por(e, 1, 30);
    j(e, 0).preso = true;
    expect(j(carta(e, { alvo: corDe(e, 1) }).estado, 0).preso).toBe(false);
  });

});
