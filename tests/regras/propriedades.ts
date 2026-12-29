/** Checagens que valem para qualquer motor: início, ações e prontidão para jogar online. */
import { describe, expect, it } from 'vitest';
import { REGRAS_PADRAO, type Modo } from '../../src/shared/config';
import { MAX_CARTAS, type Acao, type EstadoJogo } from '../../src/engine/tipos';
import { CASAS, LAVA, SAIDA_RAPIDA } from '../../src/engine/trilha';
import { conferirPasso } from './comparador';
import { invariantes } from './invariantes';
import { chaveDaAcao } from './oraculo';
import { coresDe, jogar, regrasDe, type Motor, type Partida } from './simulacao';

export function congelar<T>(valor: T): T {
  if (valor && typeof valor === 'object') {
    Object.values(valor).forEach(congelar);
    Object.freeze(valor);
  }
  return valor;
}

/** Partidas variadas: 2 a 4 jogadores, os 2 modos e combinações espalhadas de ajudas. */
const PARTIDAS: Partida[] = Array.from({ length: 24 }, (_, i) => ({
  semente: 9000 + i,
  jogadores: 2 + (i % 3),
  regras: regrasDe(i % 2 === 0 ? 'aventura' : 'rapido', (i * 11) % 64),
}));

export function conferirInicio(motor: Motor): void {
  describe('novoJogo', () => {
    for (const quantos of [2, 3, 4]) {
      it(`monta a partida de ${quantos} nos dois modos`, () => {
        const inicio = (modo: Modo) => motor.novoJogo({ ...REGRAS_PADRAO[modo] }, coresDe(quantos), 77);
        for (const modo of ['aventura', 'rapido'] as const) {
          const e = inicio(modo);
          expect(e).toMatchObject({
            regras: REGRAS_PADRAO[modo], vez: 0, fase: 'jogar', usouCarta: false, valorEscolhido: null,
            lava: -1, desmoronadas: [], bananas: [], vencedor: null,
          });
          // Quem começa é livre; a ordem em volta da mesa, não.
          const cores = e.jogadores.map((j) => j.cor);
          const inicioDaRoda = coresDe(quantos).indexOf(cores[0]!);
          expect(cores).toEqual([...coresDe(quantos).slice(inicioDaRoda), ...coresDe(quantos).slice(0, inicioDaRoda)]);
          expect(e.rodadaDaLava).toBe(LAVA[modo].inicio);
          expect(invariantes(e)).toEqual([]);
          const casa = e.jogadores[0]!.casa;
          for (const j of e.jogadores) {
            expect(j).toMatchObject({
              casa, escudo: false, preso: false, tentativas: 0, perdeVez: 0,
              dadoDourado: false, protegido: false, eliminado: false,
            });
            expect(j.cartas).toHaveLength(modo === 'rapido' ? 1 : 0);
          }
          expect(casa).toBe(modo === 'rapido' ? SAIDA_RAPIDA : 0);
        }
      });
    }
  });
}

/** Tudo o que um cliente mal-intencionado poderia mandar fora da lista. */
function candidatas(e: EstadoJogo): Acao[] {
  const jogador = e.jogadores[e.vez]!;
  const lista: Acao[] = [{ tipo: 'rolar' }, { tipo: 'caminho', casa: 0 }];
  for (const casa of CASAS[jogador.casa]!.proximas) lista.push({ tipo: 'caminho', casa });
  if (e.fase !== 'mirar') lista.push({ tipo: 'lancar', angulo: 0, forca: 50 });
  for (const [angulo, forca] of [[360, 50], [-1, 50], [0, 101], [0, -1], [1.5, 50]] as const) {
    lista.push({ tipo: 'lancar', angulo, forca });
  }
  for (let indice = 0; indice <= MAX_CARTAS; indice++) {
    const carta = jogador.cartas[indice];
    lista.push({ tipo: 'usarCarta', indice });
    if (carta === 'troca' || carta === 'ima') {
      for (const o of e.jogadores) lista.push({ tipo: 'usarCarta', indice, alvo: o.cor });
    }
    if (carta === 'dadoEscolhido') {
      for (const valor of [0, 1, 6, 7, 2.5]) lista.push({ tipo: 'usarCarta', indice, valor });
    }
  }
  return lista;
}

export function conferirAcoes(motor: Motor): void {
  describe('ações', { timeout: 60_000 }, () => {
    it('toda ação listada é aceita e confere; fora da lista lança erro', () => {
      for (const partida of PARTIDAS.slice(0, 8)) {
        let passo = 0;
        jogar(motor, partida, {}, (antes) => {
          const listadas = motor.acoesLegais(antes);
          for (const acao of listadas) {
            const resultado = motor.aplicar(antes, acao);
            expect(conferirPasso({ semente: partida.semente, passo }, antes, acao, resultado)).toBeNull();
          }
          const chaves = new Set(listadas.map((a) => chaveDaAcao(antes, a)));
          for (const acao of candidatas(antes)) {
            const valeMira = antes.fase === 'mirar' && acao.tipo === 'lancar' && Number.isInteger(acao.angulo)
              && acao.angulo >= 0 && acao.angulo < 360 && acao.forca >= 0 && acao.forca <= 100;
            if (!valeMira && !chaves.has(chaveDaAcao(antes, acao))) {
              expect(() => motor.aplicar(antes, acao), `${JSON.stringify(acao)} em ${JSON.stringify(antes)}`).toThrow();
            }
          }
          passo++;
        });
      }
    });
  });
}

export function conferirOnline(motor: Motor): void {
  describe('prontidão para online', { timeout: 60_000 }, () => {
    it('ida e volta em JSON no meio da partida não muda nada', () => {
      const viaJson: Motor = {
        novoJogo: motor.novoJogo,
        acoesLegais: (e) => motor.acoesLegais(JSON.parse(JSON.stringify(e)) as EstadoJogo),
        aplicar(estado, acao) {
          const copia = JSON.parse(JSON.stringify(estado)) as EstadoJogo;
          expect(copia).toStrictEqual(estado);
          return motor.aplicar(copia, JSON.parse(JSON.stringify(acao)) as Acao);
        },
      };
      for (const partida of PARTIDAS) expect(jogar(viaJson, partida)).toStrictEqual(jogar(motor, partida));
    });

    it('mesma semente e mesmas ações dão os mesmos eventos e o mesmo fim', () => {
      for (const partida of PARTIDAS) {
        const eventos: unknown[] = [];
        const { acoes, estado } = jogar(motor, partida, {}, (_a, _b, r) => eventos.push(r.eventos));
        let repetido = motor.novoJogo(partida.regras, coresDe(partida.jogadores), partida.semente);
        acoes.forEach((acao, i) => {
          const r = motor.aplicar(repetido, acao);
          expect(r.eventos).toStrictEqual(eventos[i]);
          repetido = r.estado;
        });
        expect(repetido).toStrictEqual(estado);
      }
    });

    it('aplicar e acoesLegais não alteram o que recebem', () => {
      const vigiado: Motor = {
        novoJogo: motor.novoJogo,
        acoesLegais: (e) => motor.acoesLegais(congelar(e)),
        aplicar(estado, acao) {
          const antes = JSON.stringify(estado);
          const resultado = motor.aplicar(congelar(estado), congelar(acao));
          expect(JSON.stringify(estado)).toBe(antes);
          return resultado;
        },
      };
      for (const partida of PARTIDAS) jogar(vigiado, partida);
    });
  });
}
