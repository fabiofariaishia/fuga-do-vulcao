/** Como os exploradores saem do lugar, e o que os defende. */
import { pontoDeQueda } from './bola';
import { acaso, avanco, lider, vencer, vivos, type Contexto } from './contexto';
import type { Cor } from '../shared/config';
import type { JogadorEstado, Motivo, PontoChao } from './tipos';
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

/** Até `n` casas para trás pela trilha; quem está num atalho volta por ele até a bifurcação. */
export function trilhaDeVolta(casa: number, n: number): number[] {
  const caminho: number[] = [];
  for (let atual = casa; caminho.length < n && ANTERIORES[atual] !== undefined; ) {
    caminho.push((atual = ANTERIORES[atual]!));
  }
  return caminho;
}

/**
 * Indo de `de` para `para`, perde-se mais de `n` casas? Conta as casas da trilha de volta; se `para`
 * está em outro caminho (o outro lado de uma bifurcação), conta pelo avanço.
 */
export function perdeMaisQue(de: number, para: number, n: number): boolean {
  const passos = trilhaDeVolta(de, CASAS.length).indexOf(para);
  if (passos >= 0) return passos >= n;
  return (CASAS[de]!.avanco - CASAS[para]!.avanco) * BARCO > n + 1e-9;
}

/** Quem recuar para dentro da lava precisa passar por `conferirLava` em seguida. */
export function recuar(c: Contexto, j: JogadorEstado, n: number, motivo: Motivo, andando = false): void {
  mover(c, j, trilhaDeVolta(j.casa, n), motivo, andando);
}

/** Trata quem está em casa coberta: perde uma carta e corre para a frente, ou sai do jogo. */
export function conferirLava(c: Contexto): void {
  const { e } = c;
  if (e.fase === 'fim' || e.lava < 0) return;
  const antes = vivos(e);
  const pegos = antes.filter((j) => avanco(j) <= e.lava + 1e-9);
  if (pegos.length === 0) return;
  if (!e.regras.ninguemSai) {
    // todos de uma vez: vence o mais avançado
    const salvo = pegos.length === antes.length ? lider(e) : null;
    for (const j of pegos) {
      if (j === salvo) continue;
      Object.assign(j, { eliminado: true, preso: false, tentativas: 0 });
      c.eventos.push({ tipo: 'eliminado', cor: j.cor });
    }
    const restam = vivos(e);
    if (restam.length === 1) vencer(c, restam[0]!);
    return;
  }
  for (const j of pegos) {
    if (j.cartas.length > 0) {
      const [carta] = j.cartas.splice(Math.floor(acaso(c) * j.cartas.length), 1);
      c.eventos.push({ tipo: 'perdeuCarta', cor: j.cor, carta: carta!, para: null });
    }
    // foge pelo caminho em que está (no atalho, pelo atalho)
    let casa = j.casa;
    while (CASAS[casa]!.avanco <= e.lava + 1e-9) casa = CASAS[casa]!.proximas[0]!;
    mover(c, j, [casa], 'lava', false);
  }
}

/** Só quem para na casa a derruba. */
export function derrubar(c: Contexto, casa: number): void {
  c.e.desmoronadas.push(casa);
  c.eventos.push({ tipo: 'desmoronou', casa });
}

export type Caminhada = 'parou' | 'passou' | 'bifurcou' | 'venceu';

/** Anda `passos` casas para a frente; `escolha` é o lado tomado na bifurcação em que está. */
export function andar(c: Contexto, j: JogadorEstado, passos: number, motivo: Motivo, escolha?: number): Caminhada {
  const caminho: number[] = [];
  let casa = j.casa;
  let resta = passos;
  c.e.passosRestantes = 0;
  while (resta > 0 && casa !== BARCO) {
    const proximas = CASAS[casa]!.proximas;
    if (proximas.length > 1 && (escolha === undefined || caminho.length > 0)) break;
    casa = caminho.length === 0 && escolha !== undefined ? escolha : proximas[0]!;
    caminho.push(casa);
    resta--;
  }
  const chegou = casa === BARCO;
  // chegada exata: quem passaria do barco fica onde está
  if (chegou && resta > 0 && !c.e.regras.chegadaLivre) {
    c.eventos.push({ tipo: 'passouDoBarco', cor: j.cor });
    return 'passou';
  }
  mover(c, j, caminho, motivo, true);
  if (chegou) {
    vencer(c, j);
    return 'venceu';
  }
  if (resta > 0) {
    Object.assign(c.e, { fase: 'caminho', passosRestantes: resta });
    c.eventos.push({ tipo: 'bifurcacao', cor: j.cor, opcoes: [...CASAS[j.casa]!.proximas] });
    return 'bifurcou';
  }
  return 'parou';
}

/**
 * Tenta defender, na ordem: proteção, escudo, "Nem vem!". Proteção e "Nem vem!" só valem contra
 * ataque de jogador (bola de fogo, ímã e troca); o resto, só o escudo.
 */
export function defendeu(c: Contexto, j: JogadorEstado, deJogador: boolean): boolean {
  let com: 'protecao' | 'escudo' | 'nemVem';
  if (deJogador && j.protegido) com = 'protecao';
  else if (j.escudo) {
    com = 'escudo';
    j.escudo = false;
  } else if (deJogador && j.cartas.includes('nemVem')) {
    com = 'nemVem';
    j.cartas.splice(j.cartas.indexOf('nemVem'), 1);
  } else return false;
  c.eventos.push({ tipo: 'defendeu', cor: j.cor, com });
  return true;
}

export function marcarAtaque(c: Contexto, j: JogadorEstado): void {
  if (c.e.regras.protecaoDepoisDoAtaque) j.protegido = true;
}

function desviar(c: Contexto, p: PontoChao): PontoChao {
  const raio = DESVIO_DA_MIRA * Math.sqrt(0.05 + 0.95 * acaso(c));
  const rumo = 2 * Math.PI * acaso(c);
  const duas = (n: number) => Math.round(n * 100) / 100;
  return { x: duas(p.x + raio * Math.cos(rumo)), z: duas(p.z + raio * Math.sin(rumo)) };
}

/** `cor` nula é a erupção: sempre com desvio. Quem lança nunca se atinge. */
export function bolaDeFogo(c: Contexto, cor: Cor | null, angulo: number, forca: number, poupados?: Set<Cor>): void {
  const queda = pontoDeQueda(angulo, forca);
  const impacto = cor === null || !c.e.regras.miraAssistida ? desviar(c, queda) : queda;
  const atingidos = vivos(c.e).filter((j) => {
    const casa = CASAS[j.casa]!;
    return j.cor !== cor && !poupados?.has(j.cor) && j.casa !== BARCO && Math.hypot(casa.x - impacto.x, casa.z - impacto.z) <= RAIO_DO_IMPACTO;
  });
  c.eventos.push({ tipo: 'bolaDeFogo', cor, angulo, forca, impacto, atingidos: atingidos.map((j) => j.cor) });
  for (const j of atingidos) {
    poupados?.add(j.cor);
    if (ANTERIORES[j.casa] === undefined || defendeu(c, j, cor !== null)) continue;
    recuar(c, j, RECUO_BOLA, 'bolaDeFogo');
    if (cor !== null) marcarAtaque(c, j);
  }
  conferirLava(c);
}
