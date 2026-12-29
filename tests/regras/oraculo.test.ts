import { describe, expect, it } from 'vitest';
import { BARCO, CASAS, CIPO, DESVIO_DA_MIRA, LAVA } from '../../src/engine/trilha';
import type { Acao, EstadoJogo, Evento } from '../../src/engine/tipos';
import { pontoDeQueda } from '../../src/engine/bola';
import { ATALHO, BIFURCACAO, casaDe, miraEm, montar } from './montar';
import { legais, prever } from './oraculo';

const rolou = (...valores: number[]): Evento => ({ tipo: 'rolou', cor: 'vermelho', valores });
const rolar = (e: EstadoJogo, evs: Evento[]) => prever(e, { tipo: 'rolar' }, evs);
const usar = (e: EstadoJogo, alvo?: 'verde', evs: Evento[] = []) =>
  prever(e, { tipo: 'usarCarta', indice: 0, alvo }, evs);
const tipos = (evs: Evento[]) => evs.map((e) => e.tipo);
const casas = (e: EstadoJogo) => e.jogadores.map((j) => j.casa);
const moveu = (evs: Evento[], motivo: string) => evs.find((e) => e.tipo === 'moveu' && e.motivo === motivo);

describe('andar e casas', () => {
  it('anda o valor do dado e passa a vez', () => {
    const c = casaDe('comum', 3);
    const { estado, eventos } = rolar(montar([{ casa: c - 3 }, {}]), [rolou(3)]);
    expect(casas(estado)).toEqual([c, 1]);
    expect(estado.vez).toBe(1);
    expect(tipos(eventos)).toEqual(['rolou', 'moveu', 'passouVez']);
  });

  it('buraco volta 4 e a casa de chegada não faz efeito', () => {
    const b = casaDe('buraco', 4);
    const { estado, eventos } = rolar(montar([{ casa: b - 2 }, {}]), [rolou(2)]);
    expect(estado.jogadores[0]!.casa).toBe(b - 4);
    expect(tipos(eventos)).toEqual(['rolou', 'moveu', 'caiu', 'moveu', 'passouVez']);
  });

  it('escudo defende do buraco e é gasto', () => {
    const b = casaDe('buraco', 4);
    const { estado } = rolar(montar([{ casa: b - 2, escudo: true }, {}]), [rolou(2)]);
    expect(estado.jogadores[0]).toMatchObject({ casa: b, escudo: false });
  });

  it('catapulta anda 5; cipó leva ao destino', () => {
    const c = casaDe('catapulta', 3, 5);
    // A casa de chegada pode ser um baú.
    const { eventos } = rolar(montar([{ casa: c - 3 }, {}]),
      [rolou(3), { tipo: 'ganhouCarta', cor: 'vermelho', carta: 'ima' }]);
    expect(moveu(eventos, 'catapulta')).toMatchObject({ de: c, para: c + 5 });
    const cipo = casaDe('cipo', 2);
    const depois = rolar(montar([{ casa: cipo - 2 }, {}]), [rolou(2)]);
    expect(moveu(depois.eventos, 'cipo')).toMatchObject({ de: cipo, para: CIPO[cipo] });
  });

  it('desmorona: só quem para derruba; depois vira buraco', () => {
    const d = casaDe('desmorona', 4, 2);
    const para = rolar(montar([{ casa: d - 1 }, {}]), [rolou(1)]).estado;
    expect(para.jogadores[0]!.casa).toBe(d);
    expect(para.desmoronadas).toEqual([d]);
    expect(rolar(montar([{ casa: d - 1 }, {}]), [rolou(3)]).estado.desmoronadas).toEqual([]);
    const caiu = rolar(montar([{ casa: d - 1 }, {}], { desmoronadas: [d] }), [rolou(1)]);
    expect(caiu.estado.jogadores[0]!.casa).toBe(d - 4);
  });

  it('banana: volta 2, some, e a casa não faz efeito, mesmo com escudo', () => {
    const b = casaDe('buraco', 4);
    const semDefesa = rolar(montar([{ casa: b - 2 }, {}], { bananas: [b] }), [rolou(2)]).estado;
    expect(semDefesa.jogadores[0]!.casa).toBe(b - 2);
    expect(semDefesa.bananas).toEqual([]);
    const comEscudo = rolar(montar([{ casa: b - 2, escudo: true }, {}], { bananas: [b] }), [rolou(2)]);
    expect(comEscudo.estado.jogadores[0]).toMatchObject({ casa: b, escudo: false });
    expect(comEscudo.estado.bananas).toEqual([]);
    expect(tipos(comEscudo.eventos)).not.toContain('caiu');
  });

  it('banana não vale para quem é empurrado', () => {
    const ev = casaDe('evento', 1, 2);
    const e = montar([{ casa: ev - 1 }, { casa: 10 }], { bananas: [12] });
    const { estado } = rolar(e, [rolou(1), { tipo: 'eventoGeral', evento: 'vento' }]);
    expect(estado.jogadores[1]!.casa).toBe(12);
    expect(estado.bananas).toEqual([12]);
  });

  it('baú com a mão cheia descarta a carta', () => {
    const bau = casaDe('bau', 2);
    const mao = ['botas', 'botas', 'botas'] as const;
    const { estado, eventos } = rolar(montar([{ casa: bau - 2, cartas: [...mao] }, {}]),
      [rolou(2), { tipo: 'perdeuCarta', cor: 'vermelho', carta: 'ima', para: null }]);
    expect(estado.jogadores[0]!.cartas).toEqual([...mao]);
    expect(eventos).toContainEqual({ tipo: 'perdeuCarta', cor: 'vermelho', carta: 'ima', para: null });
  });
});

describe('areia, bifurcação e chegada', () => {
  const areia = casaDe('areiaMovedica', 0, 6);
  const preso = (tentativas: number, leves = false) =>
    montar([{ casa: areia, preso: true, tentativas }, {}], {}, { castigosLeves: leves });

  it('ímpar continua preso; par sai e anda', () => {
    const falha = rolar(preso(0), [rolou(3)]).estado;
    expect(falha.jogadores[0]).toMatchObject({ casa: areia, preso: true, tentativas: 1 });
    const sai = rolar(preso(0), [rolou(4)]);
    expect(sai.estado.jogadores[0]).toMatchObject({ preso: false, tentativas: 0 });
    expect(moveu(sai.eventos, 'dado')).toMatchObject({ de: areia, para: areia + 4 });
  });

  it('sai na 3ª tentativa, ou na 2ª com castigos leves', () => {
    // Pelo evento: a casa seguinte pode ser outra areia, que prende de novo (e pode pedir carta).
    const soltou = (e: EstadoJogo) => tipos(rolar(e, [rolou(1),
      { tipo: 'ganhouCarta', cor: 'vermelho', carta: 'ima' }]).eventos).includes('soltou');
    expect(soltou(preso(2))).toBe(true);
    expect(soltou(preso(1))).toBe(false);
    expect(soltou(preso(1, true))).toBe(true);
  });

  it('na bifurcação o dado pergunta o caminho', () => {
    const meio = rolar(montar([{ casa: BIFURCACAO - 1 }, {}]), [rolou(3)]).estado;
    expect(meio).toMatchObject({ fase: 'caminho', passosRestantes: 2, depoisDoCaminho: 'passar' });
    const fim = prever(meio, { tipo: 'caminho', casa: ATALHO }, []);
    expect(moveu(fim.eventos, 'dado')).toMatchObject({ de: BIFURCACAO, para: CASAS[ATALHO]!.proximas[0] });
  });

  it('recuo volta pelo atalho até a bifurcação', () => {
    const banana = CASAS[ATALHO]!.proximas[0]!;
    const { estado } = rolar(montar([{ casa: ATALHO }, {}], { bananas: [banana] }), [rolou(1)]);
    expect(estado.jogadores[0]!.casa).toBe(BIFURCACAO);
  });

  it('chegada exata: passar do barco não move', () => {
    const { estado, eventos } = rolar(montar([{ casa: BARCO - 1 }, {}]), [rolou(3)]);
    expect(estado.jogadores[0]!.casa).toBe(BARCO - 1);
    expect(tipos(eventos)).toEqual(['rolou', 'passouDoBarco', 'passouVez']);
  });

  it('chegada livre: passar do barco vence', () => {
    const { estado } = rolar(montar([{ casa: BARCO - 1 }, {}], {}, { chegadaLivre: true }), [rolou(3)]);
    expect(estado).toMatchObject({ fase: 'fim', vencedor: 'vermelho' });
    expect(estado.jogadores[0]!.casa).toBe(BARCO);
  });
});

describe('cartas e ataques', () => {
  it('botas andam 3, sem efeito de casa nem banana, e voltam a jogar', () => {
    const b = casaDe('buraco', 3);
    const { estado } = usar(montar([{ casa: b - 3, cartas: ['botas'] }, {}], { bananas: [b] }));
    expect(estado).toMatchObject({ fase: 'jogar', usouCarta: true, vez: 0, bananas: [b] });
    expect(estado.jogadores[0]!.casa).toBe(b);
  });

  it('botas que passam do barco gastam a carta e o dado ainda é lançado; chegando, vencem', () => {
    const passa = usar(montar([{ casa: BARCO - 2, cartas: ['botas'] }, {}]));
    expect(passa.estado).toMatchObject({ fase: 'jogar', vez: 0, usouCarta: true });
    expect(passa.estado.jogadores[0]).toMatchObject({ casa: BARCO - 2, cartas: [] });
    expect(tipos(passa.eventos)).toEqual(['usouCarta', 'passouDoBarco']);
    expect(usar(montar([{ casa: BARCO - 3, cartas: ['botas'] }, {}])).estado.vencedor).toBe('vermelho');
  });

  it('defesas na ordem: proteção, escudo, Nem vem!', () => {
    const base = (alvo: object) => montar(
      [{ cartas: ['ima'] }, { casa: 10, cartas: ['nemVem'], ...alvo }], {}, { protecaoDepoisDoAtaque: true });
    const com = (alvo: object) => usar(base(alvo), 'verde').estado.jogadores[1]!;
    expect(com({ protegido: true, escudo: true })).toMatchObject({ casa: 10, escudo: true, cartas: ['nemVem'] });
    expect(com({ escudo: true })).toMatchObject({ casa: 10, escudo: false, cartas: ['nemVem'] });
    expect(com({})).toMatchObject({ casa: 10, cartas: [] });
    expect(com({ cartas: [] })).toMatchObject({ casa: 6, protegido: true });
  });

  it('troca: a defesa só age se o alvo perder terreno', () => {
    const e = (alvo: number) => montar([{ casa: 20, cartas: ['troca'] }, { casa: alvo, escudo: true }]);
    const ganha = usar(e(10), 'verde').estado;
    expect(casas(ganha)).toEqual([10, 20]);
    expect(ganha.jogadores[1]!.escudo).toBe(true);
    const perde = usar(e(30), 'verde').estado;
    expect(casas(perde)).toEqual([20, 30]);
    expect(perde.jogadores[1]!.escudo).toBe(false);
  });

  it('preso que usa a troca se solta', () => {
    const areia = casaDe('areiaMovedica');
    const e = montar([{ casa: areia, preso: true, tentativas: 1, cartas: ['troca'] }, { casa: areia + 3 }]);
    expect(usar(e, 'verde').estado.jogadores[0]).toMatchObject({ casa: areia + 3, preso: false, tentativas: 0 });
  });

  it('troca com castigos leves: quem recua anda no máximo 4', () => {
    const e = montar([{ casa: 10, cartas: ['troca'] }, { casa: 30 }], {}, { castigosLeves: true });
    expect(casas(usar(e, 'verde').estado)).toEqual([30, 26]);
  });

  it('bola de fogo acerta a casa do impacto, nunca quem lançou', () => {
    const e = montar([{ casa: 30 }, { casa: 30 }], { fase: 'mirar' });
    const { estado } = prever(e, { tipo: 'lancar', ...miraEm(30) }, []);
    expect(casas(estado)).toEqual([30, 27]);
    expect(estado.vez).toBe(1);
  });

  describe('desvio da mira', () => {
    const lancar = (miraAssistida: boolean, desvio: number) => {
      const e = montar([{ casa: 2 }, { casa: 30 }], { fase: 'mirar' }, { miraAssistida });
      const mira = miraEm(45);
      const { x, z } = pontoDeQueda(mira.angulo, mira.forca);
      return prever(e, { tipo: 'lancar', ...mira }, [
        { tipo: 'bolaDeFogo', cor: 'vermelho', ...mira, impacto: { x: x + desvio, z }, atingidos: [] },
      ]).eventos.find((ev) => ev.tipo === 'bolaDeFogo');
    };

    it('sem mira assistida, o impacto vem do evento, até o máximo', () => {
      const { x } = pontoDeQueda(miraEm(45).angulo, miraEm(45).forca);
      expect(lancar(false, DESVIO_DA_MIRA)).toMatchObject({ impacto: { x: x + DESVIO_DA_MIRA } });
      expect(() => lancar(false, DESVIO_DA_MIRA + 0.1)).toThrow(/desvio/);
    });

    it('com mira assistida não há desvio', () => {
      expect(() => lancar(true, 0.1)).toThrow(/desvio/);
    });
  });

  it('quem está na casa 0 não tem o que perder: nem defesa nem proteção', () => {
    const e = montar([{ cartas: ['ima'] }, { casa: 0, escudo: true }], {}, { protecaoDepoisDoAtaque: true });
    const { estado, eventos } = usar(e, 'verde');
    expect(estado.jogadores[1]).toMatchObject({ escudo: true, protegido: false });
    expect(tipos(eventos)).toEqual(['usouCarta']);
  });

  it('não há troca na mesma casa nem banana no templo', () => {
    const areia = casaDe('areiaMovedica');
    const preso = montar([{ casa: areia, preso: true, cartas: ['troca'] }, { casa: areia }]);
    expect(() => usar(preso, 'verde')).toThrow(/ilegal/);
    expect(() => usar(montar([{ casa: 0, cartas: ['banana'] }, {}]))).toThrow(/ilegal/);
  });

  it('o limite da troca nunca deixa pior do que o lugar da troca', () => {
    // Do segundo atalho para a casa logo depois da bifurcação dele.
    const bifurcacao = CASAS.filter((c) => c.proximas.length > 1)[1]!;
    const noAtalho = CASAS[CASAS[bifurcacao.proximas[1]!]!.proximas[0]!]!.proximas[0]!;
    const e = montar([{ casa: noAtalho, cartas: ['troca'] }, { casa: bifurcacao.id + 1 }], {}, { castigosLeves: true });
    expect(casas(usar(e, 'verde').estado)).toEqual([bifurcacao.id + 1, noAtalho]);
  });

  it('lista as ações e recusa as de fora', () => {
    const e = montar([{ cartas: ['nemVem', 'botas'], preso: true, casa: casaDe('areiaMovedica') }, {}]);
    expect(legais(e).obrigatorias).toEqual(['rolar']);
    for (const acao of [{ tipo: 'usarCarta', indice: 0 }, { tipo: 'usarCarta', indice: 1 }] as Acao[]) {
      expect(() => prever(e, acao, [])).toThrow(/ilegal/);
    }
  });
});

describe('redemoinho, macaco, evento e lava', () => {
  it('redemoinho troca com o último; o último não é trocado', () => {
    const r = casaDe('redemoinho', 1);
    expect(casas(rolar(montar([{ casa: r - 1 }, { casa: 12 }]), [rolou(1)]).estado)).toEqual([12, r]);
    expect(casas(rolar(montar([{ casa: r - 1 }, { casa: r + 2 }]), [rolou(1)]).estado)).toEqual([r, r + 2]);
  });

  it('macaco dá a carta ao último colocado', () => {
    const m = casaDe('macaco', 1, 0, 10);
    const e = () => montar([{ casa: m - 1, cartas: ['ima'] }, { casa: m - 3 }, { casa: 2 }]);
    const roubo = (para: 'verde' | 'amarelo'): Evento =>
      ({ tipo: 'perdeuCarta', cor: 'vermelho', carta: 'ima', para });
    const { estado } = rolar(e(), [rolou(1), roubo('amarelo')]);
    expect(estado.jogadores.map((j) => j.cartas)).toEqual([[], [], ['ima']]);
    expect(() => rolar(e(), [rolou(1), roubo('verde')])).toThrow(/macaco/);
  });

  it('vento para na casa 58', () => {
    const ev = casaDe('evento', 1, 2);
    const e = montar([{ casa: ev - 1 }, { casa: BARCO - 2 }]);
    const { estado } = rolar(e, [rolou(1), { tipo: 'eventoGeral', evento: 'vento' }]);
    expect(casas(estado)).toEqual([ev + 2, BARCO - 1]);
  });

  describe('erupção', () => {
    const ev = casaDe('evento', 1);
    const alvo = ev < 30 ? 45 : 12;
    const bola = (casa: number): Evento => ({
      tipo: 'bolaDeFogo', cor: null, ...miraEm(casa), impacto: { x: CASAS[casa]!.x, z: CASAS[casa]!.z }, atingidos: [],
    });
    const erupcao = (leves: boolean, verde: object = {}) => rolar(
      montar([{ casa: ev - 1 }, { casa: alvo, ...verde }], {}, { castigosLeves: leves, protecaoDepoisDoAtaque: true }),
      [rolou(1), { tipo: 'eventoGeral', evento: 'erupcao' }, bola(alvo), bola(alvo - 3), bola(alvo - 6)],
    ).estado.jogadores[1]!;

    it('cada bola atinge; com castigos leves, só uma vez por erupção', () => {
      expect(erupcao(false).casa).toBe(alvo - 9);
      expect(erupcao(true).casa).toBe(alvo - 3);
    });

    it('só o escudo defende', () => {
      expect(erupcao(true, { protegido: true, cartas: ['nemVem'] })).toMatchObject({ casa: alvo - 3, cartas: ['nemVem'] });
      expect(erupcao(true, { escudo: true })).toMatchObject({ casa: alvo, escudo: false });
    });
  });

  const { inicio, passo } = LAVA.aventura;
  /** Lava de onde a próxima subida alcança exatamente a casa. */
  const antesDe = (casa: number) => CASAS[casa]!.avanco - passo / BARCO;
  const c = casaDe('comum', 2, 0, 4);
  const virada = (ajudas: object, atras: object, extra: Evento[] = []) => rolar(
    montar([{ casa: 30 }, { casa: c - 2, ...atras }], { vez: 1, rodada: inicio - 1, lava: antesDe(c + 1) }, ajudas),
    [{ tipo: 'rolou', cor: 'verde', valores: [2] }, ...extra],
  );

  it('a lava sobe o passo do modo na virada da rodada, até a casa 57', () => {
    const subida = (modo: 'aventura' | 'rapido', lava: number) => rolar(
      montar([{ casa: 58 }, { casa: 58 }], { vez: 1, rodada: 20, lava, regras: { ...montar([]).regras, modo } }),
      [{ tipo: 'rolou', cor: 'verde', valores: [6] }],
    ).estado.lava;
    expect(subida('aventura', -1)).toBeCloseTo(passo / BARCO);
    expect(subida('rapido', 0.1)).toBeCloseTo(0.1 + LAVA.rapido.passo / BARCO);
    expect(subida('aventura', CASAS[57]!.avanco - 0.001)).toBeCloseTo(CASAS[57]!.avanco);
  });

  it('lava sobe na virada da rodada e elimina; sobrou um, vence', () => {
    const { estado } = virada({}, {});
    expect(estado).toMatchObject({ rodada: inicio, fase: 'fim', vencedor: 'vermelho' });
    expect(estado.jogadores[1]!.eliminado).toBe(true);
  });

  it('ninguém sai: perde carta e corre para a frente da lava', () => {
    const { estado } = virada({ ninguemSai: true }, { cartas: ['ima'] },
      [{ tipo: 'perdeuCarta', cor: 'verde', carta: 'ima', para: null }]);
    expect(estado.jogadores[1]).toMatchObject({ casa: c + 2, cartas: [], eliminado: false });
  });

  it('carta comprada e perdida para a lava na mesma jogada', () => {
    const bau = casaDe('bau', 2, 0, 4);
    const e = montar([{ casa: 30 }, { casa: bau - 2 }],
      { vez: 1, rodada: inicio - 1, lava: antesDe(bau) }, { ninguemSai: true });
    const { estado } = rolar(e, [
      { tipo: 'rolou', cor: 'verde', valores: [2] },
      { tipo: 'ganhouCarta', cor: 'verde', carta: 'ima' },
      { tipo: 'perdeuCarta', cor: 'verde', carta: 'ima', para: null },
    ]);
    expect(estado.jogadores[1]).toMatchObject({ casa: bau + 1, cartas: [] });
  });

  it('lava num atalho: foge pelo próprio atalho', () => {
    const e = montar([{ casa: ATALHO }, { casa: casaDe('comum', 1, 0, 40) - 1 }],
      { vez: 1, rodada: inicio - 1, lava: antesDe(ATALHO) }, { ninguemSai: true });
    const { estado } = rolar(e, [{ tipo: 'rolou', cor: 'verde', valores: [1] }]);
    expect(estado.jogadores[0]!.casa).toBe(CASAS[ATALHO]!.proximas[0]);
  });
});
