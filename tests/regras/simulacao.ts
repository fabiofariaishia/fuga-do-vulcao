/** Joga partidas inteiras com um jogador aleatório, conferindo cada passo e contando o que aconteceu. */
import { AJUDAS, CORES, type Cor, type Modo, type Regras } from '../../src/shared/config';
import type { Acao, EstadoJogo, Evento, Resultado } from '../../src/engine/tipos';
import { BARCO, CASAS } from '../../src/engine/trilha';
import { conferirPasso } from './comparador';
import { invariantes } from './invariantes';
import { miraEm } from './montar';
import { chaveDaAcao, legais } from './oraculo';

export interface Motor {
  novoJogo(regras: Regras, cores: Cor[], semente: number): EstadoJogo;
  aplicar(estado: EstadoJogo, acao: Acao): Resultado;
  acoesLegais(estado: EstadoJogo): Acao[];
}

export type Acaso = () => number;

export function acaso(semente: number): Acaso {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const sortear = <T>(r: Acaso, lista: readonly T[]): T => lista[Math.floor(r() * lista.length)]!;

/** Exploradores espalhados, com uma carta, e a lava logo atrás do último. */
export function cerco(estado: EstadoJogo, r: Acaso): EstadoJogo {
  const comuns = CASAS.filter((c) => c.tipo === 'comum' && c.id >= 4 && c.id <= 24);
  const jogadores = estado.jogadores.map((j) => ({
    ...j, casa: sortear(r, comuns).id, cartas: [sortear(r, ['botas', 'ima', 'nemVem'] as const)],
  }));
  const atras = Math.min(...jogadores.map((j) => CASAS[j.casa]!.avanco));
  return { ...estado, jogadores, rodada: estado.rodadaDaLava, lava: atras - 0.5 / BARCO };
}

/** As 64 combinações das seis ajudas. */
export function regrasDe(modo: Modo, combinacao: number): Regras {
  const chaves = Object.keys(AJUDAS.familia) as (keyof typeof AJUDAS.familia)[];
  const regras: Regras = { modo, ...AJUDAS.desafio };
  chaves.forEach((c, i) => { regras[c] = (combinacao & (1 << i)) !== 0; });
  return regras;
}

export const coresDe = (quantos: number): Cor[] => CORES.slice(0, quantos);

export function escolher(estado: EstadoJogo, legaisDoMotor: Acao[], r: Acaso): Acao {
  if (estado.fase === 'mirar') {
    const alvos = estado.jogadores.filter((j, i) => i !== estado.vez && !j.eliminado);
    if (alvos.length > 0 && r() < 0.7) return { tipo: 'lancar', ...miraEm(sortear(r, alvos).casa) };
    return { tipo: 'lancar', angulo: Math.floor(r() * 360), forca: Math.floor(r() * 101) };
  }
  const cartas = legaisDoMotor.filter((a) => a.tipo === 'usarCarta');
  if (cartas.length > 0 && r() < 0.6) return sortear(r, cartas);
  const outras = legaisDoMotor.filter((a) => a.tipo !== 'usarCarta');
  return sortear(r, outras.length > 0 ? outras : legaisDoMotor);
}

export type Contagem = Record<string, number>;

export function contar(total: Contagem, eventos: readonly Evento[]): void {
  const mais = (k: string) => { total[k] = (total[k] ?? 0) + 1; };
  for (const ev of eventos) {
    switch (ev.tipo) {
      case 'caiu': if (ev.efeito !== 'desmorona') mais(`casa:${ev.efeito}`); break;
      case 'desmoronou': mais('casa:desmorona'); break;
      case 'usouCarta': mais(`carta:${ev.carta}`); break;
      case 'eventoGeral': mais(`evento:${ev.evento}`); break;
      case 'defendeu': mais(`defesa:${ev.com}`); if (ev.com === 'nemVem') mais('carta:nemVem'); break;
      case 'banana': if (!ev.posta) mais('escorregou'); break;
      case 'perdeuCarta': mais(ev.para ? 'macacoEntregou' : 'cartaSumiu'); break;
      case 'moveu': if (ev.motivo === 'lava') mais('correuDaLava'); break;
      case 'soltou': case 'continuaPreso': case 'passouDoBarco': case 'eliminado':
      case 'bifurcacao': case 'jogaDeNovo': case 'venceu': mais(ev.tipo); break;
    }
  }
}

/** Ações que o oráculo exige e o motor esqueceu, ou que o motor oferece a mais. */
export function diferencaDeAcoes(estado: EstadoJogo, listadas: Acao[]): string[] {
  if (estado.fase === 'fim') return listadas.length > 0 ? ['há ações depois do fim'] : [];
  if (estado.fase === 'mirar') return listadas.some((a) => a.tipo !== 'lancar') ? ['em mirar só se lança'] : [];
  const { obrigatorias, opcionais } = legais(estado);
  const chaves = listadas.map((a) => chaveDaAcao(estado, a));
  return [
    ...(listadas.length === 0 ? ['nenhuma ação fora de mirar e fim'] : []),
    ...obrigatorias.filter((c) => !chaves.includes(c)).map((c) => `ação não listada: ${c}`),
    ...chaves.filter((c) => !obrigatorias.includes(c) && !opcionais.includes(c)).map((c) => `ação indevida: ${c}`),
  ];
}

export interface Partida {
  semente: number;
  regras: Regras;
  jogadores: number;
  /** Mexe no estado inicial para chegar a situações que o jogo aleatório quase não alcança. */
  preparar?: (estado: EstadoJogo, r: Acaso) => EstadoJogo;
}

export const LIMITE_DE_PASSOS = 3000;

export function jogar(
  motor: Motor, partida: Partida, contagem: Contagem = {},
  aoPasso?: (antes: EstadoJogo, acao: Acao, resultado: Resultado) => void,
): { estado: EstadoJogo; acoes: Acao[] } {
  const { semente, regras, jogadores } = partida;
  const r = acaso(semente);
  let estado = motor.novoJogo(regras, coresDe(jogadores), semente);
  if (partida.preparar) estado = partida.preparar(estado, r);
  const acoes: Acao[] = [];
  const onde = () => `semente ${semente}, passo ${acoes.length}, ${jogadores} jogadores, ${JSON.stringify(regras)}`;
  const exigir = (erros: string[]) => {
    if (erros.length > 0) throw new Error(`${onde()}\n${erros.join('\n')}\nestado: ${JSON.stringify(estado)}`);
  };
  exigir(invariantes(estado));
  while (estado.fase !== 'fim') {
    if (acoes.length >= LIMITE_DE_PASSOS) exigir([`a partida não acabou em ${LIMITE_DE_PASSOS} passos`]);
    const listadas = motor.acoesLegais(estado);
    exigir(diferencaDeAcoes(estado, listadas));
    const acao = escolher(estado, listadas, r);
    const antes = estado;
    const resultado = motor.aplicar(antes, acao);
    const divergencia = conferirPasso({ semente, passo: acoes.length }, antes, acao, resultado);
    if (divergencia) throw new Error(`${jogadores} jogadores, ${JSON.stringify(regras)}\n${divergencia}`);
    aoPasso?.(antes, acao, resultado);
    contar(contagem, resultado.eventos);
    estado = resultado.estado;
    acoes.push(acao);
    exigir(invariantes(estado));
  }
  exigir(diferencaDeAcoes(estado, motor.acoesLegais(estado)));
  return { estado, acoes };
}
