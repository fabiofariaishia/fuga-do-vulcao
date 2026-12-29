/** Como os exploradores saem do lugar, e o que os defende. */
import { pontoDeQueda } from './bola';
import { acaso, avanco, vencer, vivos, type Contexto } from './contexto';
import type { Cor } from '../shared/config';
import type { JogadorEstado, Motivo } from './tipos';
import { ANTERIORES, BARCO, CASAS, DESVIO_DA_MIRA, RAIO_DO_IMPACTO } from './trilha';

export const RECUO_BOLA = 3;

function soltar(c: Contexto, j: JogadorEstado): void {
  if (!j.preso) return;
  j.preso = false;
  j.tentativas = 0;
  c.eventos.push({ tipo: 'soltou', cor: j.cor });
}

/** Leva direto ou pelo `caminho` (cada casa visitada). Movimento forçado tira da areia. */
export function mover(c: Contexto, j: JogadorEstado, caminho: number[], motivo: Motivo, andando: boolean): void {
  const para = caminho.at(-1);
  // o bate e volta do barco pode terminar onde começou, e ainda assim é animado
  if (para === undefined || (para === j.casa && !andando)) return;
  c.eventos.push({ tipo: 'moveu', cor: j.cor, de: j.casa, para, caminho: andando ? caminho : [para], andando, motivo });
  j.casa = para;
  soltar(c, j);
}

/** Até `n` casas para trás, sem entrar na lava. */
export function trilhaDeVolta(c: Contexto, casa: number, n: number): number[] {
  const caminho: number[] = [];
  for (let atual = casa; caminho.length < n; ) {
    const antes = ANTERIORES[atual];
    if (antes === undefined || CASAS[antes]!.avanco <= c.e.lava + 1e-9) break;
    caminho.push((atual = antes));
  }
  return caminho;
}

export function recuar(c: Contexto, j: JogadorEstado, n: number, motivo: Motivo, andando = false): void {
  mover(c, j, trilhaDeVolta(c, j.casa, n), motivo, andando);
}

export function derrubar(c: Contexto, casas: number[]): void {
  for (const casa of casas) {
    if (CASAS[casa]!.tipo !== 'desmorona' || c.e.desmoronadas.includes(casa)) continue;
    c.e.desmoronadas.push(casa);
    c.eventos.push({ tipo: 'desmoronou', casa });
  }
}

export type Caminhada = { fim: 'parou' | 'bifurcou' | 'venceu'; quebradas: number[] };

/** Anda `passos` casas para a frente; `escolha` é o lado tomado na bifurcação em que está. */
export function andar(c: Contexto, j: JogadorEstado, passos: number, motivo: Motivo, escolha?: number): Caminhada {
  const caminho: number[] = [];
  let casa = j.casa;
  let passou = false;
  let venceu = false;
  let resta = passos;
  while (resta > 0) {
    const proximas = CASAS[casa]!.proximas;
    if (proximas.length > 1 && (escolha === undefined || caminho.length > 0)) break;
    casa = caminho.length === 0 && escolha !== undefined ? escolha : proximas[0]!;
    caminho.push(casa);
    resta--;
    if (casa === BARCO) {
      if (resta === 0 || c.e.regras.chegadaLivre) {
        venceu = true;
      } else {
        // chegada exata: bate no barco e volta o que sobrou
        passou = true;
        caminho.push(...trilhaDeVolta(c, casa, resta));
      }
      resta = 0;
    }
  }
  const antes = c.e.desmoronadas.length;
  mover(c, j, caminho, motivo, true);
  if (passou) c.eventos.push({ tipo: 'passouDoBarco', cor: j.cor });
  derrubar(c, caminho);
  const quebradas = c.e.desmoronadas.slice(antes);
  if (venceu) {
    vencer(c, j);
    return { fim: 'venceu', quebradas };
  }
  if (resta > 0) {
    Object.assign(c.e, { fase: 'caminho', passosRestantes: resta });
    c.eventos.push({ tipo: 'bifurcacao', cor: j.cor, opcoes: [...CASAS[j.casa]!.proximas] });
    return { fim: 'bifurcou', quebradas };
  }
  c.e.passosRestantes = 0;
  return { fim: 'parou', quebradas };
}

/**
 * Tenta defender, na ordem: proteção, escudo, "Nem vem!". Ataque é o que vem de outro jogador ou de
 * uma bola de fogo; castigo de casa só é parado pelo escudo.
 */
export function defendeu(c: Contexto, j: JogadorEstado, ataque: boolean): boolean {
  let com: 'protecao' | 'escudo' | 'nemVem';
  if (ataque && j.protegido) com = 'protecao';
  else if (j.escudo) {
    com = 'escudo';
    j.escudo = false;
  } else if (ataque && j.cartas.includes('nemVem')) {
    com = 'nemVem';
    j.cartas.splice(j.cartas.indexOf('nemVem'), 1);
  } else return false;
  c.eventos.push({ tipo: 'defendeu', cor: j.cor, com });
  return true;
}

export function marcarAtaque(c: Contexto, j: JogadorEstado): void {
  if (c.e.regras.protecaoDepoisDoAtaque) j.protegido = true;
}

/** `cor` nula é o próprio vulcão. */
export function bolaDeFogo(c: Contexto, cor: Cor | null, angulo: number, forca: number): void {
  const impacto = pontoDeQueda(angulo, forca);
  if (cor !== null && !c.e.regras.miraAssistida) {
    const raio = DESVIO_DA_MIRA * Math.sqrt(0.05 + 0.95 * acaso(c));
    const rumo = 2 * Math.PI * acaso(c);
    impacto.x = Math.round((impacto.x + raio * Math.cos(rumo)) * 100) / 100;
    impacto.z = Math.round((impacto.z + raio * Math.sin(rumo)) * 100) / 100;
  }
  const atingidos = vivos(c.e).filter((j) => {
    const casa = CASAS[j.casa]!;
    return avanco(j) < 1 && Math.hypot(casa.x - impacto.x, casa.z - impacto.z) <= RAIO_DO_IMPACTO;
  });
  c.eventos.push({ tipo: 'bolaDeFogo', cor, angulo, forca, impacto, atingidos: atingidos.map((j) => j.cor) });
  for (const j of atingidos) {
    if (trilhaDeVolta(c, j.casa, 1).length === 0 || defendeu(c, j, true)) continue;
    recuar(c, j, RECUO_BOLA, 'bolaDeFogo');
    marcarAtaque(c, j);
  }
}
