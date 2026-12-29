/** Confere um estado salvo, que é entrada não confiável; `null` se não servir. */
import type { ConfigPartida } from '../shared/config';
import { CARTAS } from './cartas';
import { MAX_CARTAS, type EstadoJogo, type JogadorEstado } from './tipos';
import { BARCO, CASAS, ULTIMA_DA_LAVA } from './trilha';
import { tipoAtual } from './contexto';

type Objeto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);
const inteiro = (v: unknown, min: number, max: number): v is number =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const sim = (v: unknown): v is boolean => typeof v === 'boolean';
const casa = (v: unknown): v is number => inteiro(v, 0, CASAS.length - 1);
const casasUnicas = (v: unknown): v is number[] => Array.isArray(v) && v.every(casa) && new Set(v).size === v.length;

function lerJogador(v: unknown): JogadorEstado | null {
  if (!ehObjeto(v)) return null;
  const { cor, cartas, escudo, preso, tentativas, perdeVez, dadoDourado, protegido, eliminado } = v;
  if (!casa(v.casa) || !inteiro(tentativas, 0, 2) || perdeVez !== 0) return null;
  if (!sim(escudo) || !sim(preso) || !sim(dadoDourado) || !sim(protegido) || !sim(eliminado)) return null;
  if (!Array.isArray(cartas) || cartas.length > MAX_CARTAS || !cartas.every((c) => CARTAS.includes(c))) return null;
  return {
    cor: cor as JogadorEstado['cor'], casa: v.casa, cartas: [...cartas], escudo, preso, tentativas, perdeVez,
    dadoDourado, protegido, eliminado,
  };
}

export function validarEstado(config: ConfigPartida, v: unknown): EstadoJogo | null {
  if (!ehObjeto(v) || !ehObjeto(v.regras) || !Array.isArray(v.jogadores)) return null;
  const regras = v.regras;
  const chaves = Object.keys(config.regras) as (keyof typeof config.regras)[];
  if (chaves.some((k) => regras[k] !== config.regras[k])) return null;

  // as mesmas cores da configuração, na ordem da mesa, a partir de quem começou
  const cores = config.participantes.map((p) => p.cor);
  const jogadores = v.jogadores.map(lerJogador);
  if (jogadores.length !== cores.length || !jogadores.every((j): j is JogadorEstado => j !== null)) return null;
  const primeiro = cores.indexOf(jogadores[0]!.cor);
  if (primeiro < 0 || jogadores.some((j, i) => j.cor !== cores[(primeiro + i) % cores.length])) return null;

  const { vez, fase, passosRestantes, depoisDaMira, depoisDoCaminho, usouCarta, valorEscolhido, dados } = v;
  const { rodada, rodadaDaLava, lava } = v;
  const { desmoronadas, bananas, semente, vencedor, lancamentos } = v;
  if (!inteiro(vez, 0, jogadores.length - 1) || !inteiro(passosRestantes, 0, 12)) return null;
  if (fase !== 'jogar' && fase !== 'caminho' && fase !== 'mirar' && fase !== 'fim') return null;
  if ((depoisDaMira !== 'jogar' && depoisDaMira !== 'passar') || !sim(usouCarta)) return null;
  if (valorEscolhido !== null && !inteiro(valorEscolhido, 1, 6)) return null;
  if (!Array.isArray(dados) || dados.length > 2 || !dados.every((d) => inteiro(d, 1, 6))) return null;
  if (!inteiro(rodada, 1, 10000) || !inteiro(lancamentos, 0, 1e6) || !inteiro(semente, 0, 0xffffffff)) return null;
  if (depoisDoCaminho !== 'jogar' && depoisDoCaminho !== 'passar') return null;
  if (!inteiro(rodadaDaLava, 1, 1000) || typeof lava !== 'number') return null;
  if (!(lava === -1 || (lava >= 0 && lava <= CASAS[ULTIMA_DA_LAVA]!.avanco))) return null;
  if (!casasUnicas(desmoronadas) || desmoronadas.some((id) => CASAS[id]!.tipo !== 'desmorona')) return null;
  if (!casasUnicas(bananas) || bananas.some((id) => id === 0 || id === BARCO)) return null;

  const estado = { desmoronadas } as EstadoJogo;
  if (jogadores.some((j) => j.preso && tipoAtual(estado, j.casa) !== 'areiaMovedica')) return null;
  const vivos = jogadores.filter((j) => !j.eliminado);
  if (config.regras.ninguemSai && vivos.length !== jogadores.length) return null;
  const daVez = jogadores[vez]!;
  if (fase === 'fim') {
    if (!vivos.some((j) => j.cor === vencedor)) return null;
  } else {
    if (vencedor !== null || vivos.length < 2 || daVez.eliminado) return null;
    if (vivos.some((j) => j.casa === BARCO || CASAS[j.casa]!.avanco <= lava)) return null;
  }
  if ((fase === 'caminho') !== passosRestantes > 0) return null;
  if (fase === 'caminho' && CASAS[daVez.casa]!.proximas.length < 2) return null;
  // voltar a jogar depois do caminho só com as botas, que são uma carta
  if (depoisDoCaminho === 'jogar' && (fase !== 'caminho' || !usouCarta)) return null;
  if (depoisDaMira === 'jogar' && (fase !== 'mirar' || !usouCarta)) return null;

  return {
    regras: { ...config.regras }, jogadores, vez, fase, passosRestantes, depoisDaMira, usouCarta, valorEscolhido,
    depoisDoCaminho, dados: [...dados], rodada, rodadaDaLava, lava, desmoronadas: [...desmoronadas], bananas: [...bananas], semente,
    vencedor: vencedor as EstadoJogo['vencedor'], lancamentos,
  };
}
