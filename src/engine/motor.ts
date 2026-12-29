/**
 * O motor da Fuga do Vulcão. Puro: o mesmo estado e a mesma ação dão sempre o mesmo resultado,
 * porque o acaso vem da `semente` guardada no estado. As regras em português estão em docs/regras.md.
 */
import type { Cor, Regras } from '../shared/config';
import { comprar } from './cartas';
import { pousar, RECUO_MAXIMO_LEVE } from './casas';
import { acaso, avanco, casasAFrente, copiar, daCor, inteiro, lider, vencer, vivos, type Contexto } from './contexto';
import { andar, bolaDeFogo, defendeu, marcarAtaque, mover, recuar, trilhaDeVolta } from './movimento';
import type { Acao, EstadoJogo, JogadorEstado, Resultado, TipoCarta } from './tipos';
import { BARCO, CASAS, INICIO, LAVA, SAIDA_RAPIDA } from './trilha';

export const PASSOS_DAS_BOTAS = 3;
export const RECUO_DO_IMA = 4;

export function novoJogo(regras: Regras, cores: Cor[], semente: number): EstadoJogo {
  if (cores.length < 2 || cores.length > 4 || new Set(cores).size !== cores.length) {
    throw new Error('a partida precisa de 2 a 4 cores diferentes');
  }
  const e: EstadoJogo = {
    regras: { ...regras }, jogadores: [], vez: 0, fase: 'jogar', passosRestantes: 0, depoisDaMira: 'passar',
    usouCarta: false, valorEscolhido: null, dados: [], rodada: 1, lava: -1, desmoronadas: [], bananas: [],
    semente: semente >>> 0, vencedor: null, lancamentos: 0,
  };
  const c: Contexto = { e, eventos: [] };
  const rapido = regras.modo === 'rapido';
  // quem começa é sorteado; a ordem da mesa continua a mesma
  const primeiro = inteiro(c, cores.length);
  e.jogadores = [...cores.slice(primeiro), ...cores.slice(0, primeiro)].map((cor) => ({
    cor, casa: rapido ? SAIDA_RAPIDA : INICIO, cartas: [], escudo: false, preso: false, tentativas: 0,
    perdeVez: 0, dadoDourado: false, protegido: false, eliminado: false,
  }));
  if (rapido) e.jogadores.forEach((j) => comprar(c, j));
  return e;
}

/** Os usos possíveis de uma carta agora. */
function usos(e: EstadoJogo, j: JogadorEstado, carta: TipoCarta, indice: number): Acao[] {
  const uso = (extra: { alvo?: Cor; valor?: number } = {}): Acao => ({ tipo: 'usarCarta', indice, ...extra });
  const alvos = vivos(e).filter((o) => o !== j && !o.protegido && o.casa !== j.casa);
  const dadoLivre = !j.dadoDourado && e.valorEscolhido === null;
  switch (carta) {
    case 'botas':
      return j.preso ? [] : [uso()];
    case 'dadoDuplo':
      return dadoLivre ? [uso()] : [];
    case 'dadoEscolhido':
      return dadoLivre ? [1, 2, 3, 4, 5, 6].map((valor) => uso({ valor })) : [];
    case 'troca':
      return alvos.map((o) => uso({ alvo: o.cor }));
    case 'ima':
      return vivos(e)
        .filter((o) => o !== j && !o.protegido && trilhaDeVolta({ e, eventos: [] }, o.casa, 1).length > 0)
        .map((o) => uso({ alvo: o.cor }));
    case 'banana':
      return j.casa === INICIO || j.casa === BARCO || e.bananas.includes(j.casa) ? [] : [uso()];
    case 'bolaDeFogo':
      return [uso()];
    case 'nemVem':
      return [];
  }
}

/** Tudo o que pode ser feito agora. Em `mirar`, devolve lista vazia: qualquer ângulo e força valem. */
export function acoesLegais(e: EstadoJogo): Acao[] {
  const j = e.jogadores[e.vez]!;
  if (e.fase === 'caminho') return CASAS[j.casa]!.proximas.map((casa) => ({ tipo: 'caminho', casa }));
  if (e.fase !== 'jogar') return [];
  const cartas = e.usouCarta ? [] : j.cartas.flatMap((carta, i) => usos(e, j, carta, i));
  return [{ tipo: 'rolar' }, ...cartas];
}

/** Pura: não altera `estado`. Lança erro para ação ilegal. */
export function aplicar(estado: EstadoJogo, acao: Acao): Resultado {
  if (!ehLegal(estado, acao)) {
    throw new Error(`ação ilegal na fase ${estado.fase}: ${JSON.stringify(acao)}`);
  }
  const c: Contexto = { e: copiar(estado), eventos: [] };
  const j = c.e.jogadores[c.e.vez]!;
  if (acao.tipo === 'rolar') rolar(c, j);
  else if (acao.tipo === 'usarCarta') usarCarta(c, j, acao);
  else if (acao.tipo === 'caminho') continuar(c, j, c.e.passosRestantes, acao.casa);
  else {
    bolaDeFogo(c, j.cor, acao.angulo, acao.forca);
    c.e.fase = 'jogar';
    if (c.e.depoisDaMira === 'passar') encerrarVez(c);
    c.e.depoisDaMira = 'passar';
  }
  return { estado: c.e, eventos: c.eventos };
}

function ehLegal(e: EstadoJogo, a: Acao): boolean {
  if (a.tipo === 'lancar') {
    const dentro = (v: number, max: number) => Number.isInteger(v) && v >= 0 && v <= max;
    return e.fase === 'mirar' && dentro(a.angulo, 359) && dentro(a.forca, 100);
  }
  return acoesLegais(e).some((l) => {
    if (l.tipo !== a.tipo) return false;
    if (l.tipo === 'caminho') return a.tipo === 'caminho' && a.casa === l.casa;
    if (l.tipo === 'usarCarta') {
      return a.tipo === 'usarCarta' && a.indice === l.indice && a.alvo === l.alvo && a.valor === l.valor;
    }
    return true;
  });
}

function rolar(c: Contexto, j: JogadorEstado): void {
  const { e } = c;
  j.protegido = false;
  e.lancamentos++;
  let valores = e.valorEscolhido === null ? null : [e.valorEscolhido];
  if (!valores) {
    valores = Array.from({ length: j.dadoDourado ? 2 : 1 }, () => 1 + inteiro(c, 6));
    j.dadoDourado = false;
  }
  e.valorEscolhido = null;
  e.dados = valores;
  c.eventos.push({ tipo: 'rolou', cor: j.cor, valores });
  const soma = valores.reduce((a, b) => a + b, 0);
  if (j.preso) {
    j.tentativas = (j.tentativas ?? 0) + 1;
    // sai com par; senão, na 2ª (castigos leves) ou 3ª tentativa
    if (soma % 2 !== 0 && j.tentativas < (e.regras.castigosLeves ? 2 : 3)) {
      c.eventos.push({ tipo: 'continuaPreso', cor: j.cor });
      encerrarVez(c);
      return;
    }
    j.preso = false;
    j.tentativas = 0;
    c.eventos.push({ tipo: 'soltou', cor: j.cor });
  }
  continuar(c, j, soma);
}

/** Anda e, se a caminhada terminou, resolve. Sem dados na mesa, são as botas. */
function continuar(c: Contexto, j: JogadorEstado, passos: number, escolha?: number): void {
  const botas = c.e.dados.length === 0;
  c.e.fase = 'jogar';
  const { fim, quebradas } = andar(c, j, passos, botas ? 'botas' : 'dado', escolha);
  if (fim !== 'parou' || botas) return;
  const deNovo = pousar(c, j, quebradas);
  // vulcão: a vez só acaba depois do lançamento; `pousar` pode ter mudado a fase
  const fase = c.e.fase as EstadoJogo['fase'];
  if (fase === 'jogar') encerrarVez(c, deNovo);
}

function usarCarta(c: Contexto, j: JogadorEstado, a: Extract<Acao, { tipo: 'usarCarta' }>): void {
  const { e } = c;
  const [carta] = j.cartas.splice(a.indice, 1);
  e.usouCarta = true;
  const alvo = daCor(e, a.alvo);
  c.eventos.push({ tipo: 'usouCarta', cor: j.cor, carta: carta!, ...(a.alvo && { alvo: a.alvo }) });
  switch (carta) {
    case 'botas':
      e.dados = [];
      continuar(c, j, PASSOS_DAS_BOTAS);
      break;
    case 'dadoDuplo':
      j.dadoDourado = true;
      break;
    case 'dadoEscolhido':
      e.valorEscolhido = a.valor!;
      break;
    case 'troca':
      troca(c, j, alvo!);
      break;
    case 'ima':
      if (!defendeu(c, alvo!, true)) {
        recuar(c, alvo!, RECUO_DO_IMA, 'ima', true);
        marcarAtaque(c, alvo!);
      }
      break;
    case 'banana':
      e.bananas.push(j.casa);
      c.eventos.push({ tipo: 'banana', casa: j.casa, posta: true });
      break;
    case 'bolaDeFogo':
      Object.assign(e, { fase: 'mirar', depoisDaMira: 'jogar' });
      c.eventos.push({ tipo: 'vaiMirar', cor: j.cor });
      break;
  }
}

function troca(c: Contexto, j: JogadorEstado, alvo: JogadorEstado): void {
  const [minha, dele] = [j.casa, alvo.casa];
  const recuo = casasAFrente(alvo, j);
  // só é ataque quando o alvo perde terreno
  const ataque = recuo > 1e-9;
  if (ataque && defendeu(c, alvo, true)) return;
  mover(c, j, [dele], 'troca', false);
  if (c.e.regras.castigosLeves && recuo > RECUO_MAXIMO_LEVE + 1e-9) recuar(c, alvo, RECUO_MAXIMO_LEVE, 'troca');
  else mover(c, alvo, [minha], 'troca', false);
  if (ataque) marcarAtaque(c, alvo);
}

function encerrarVez(c: Contexto, deNovo = false): void {
  const { e } = c;
  if (e.fase === 'fim') return;
  Object.assign(e, { fase: 'jogar', dados: [], valorEscolhido: null, passosRestantes: 0 });
  if (deNovo) return; // a carta desta vez continua gasta
  e.usouCarta = false;
  const n = e.jogadores.length;
  const proximo = (de: number) => {
    let i = de % n;
    while (e.jogadores[i]!.eliminado) i = (i + 1) % n;
    return i;
  };
  let vez = proximo(e.vez + 1);
  if (vez <= e.vez) {
    e.rodada++;
    c.eventos.push({ tipo: 'novaRodada', rodada: e.rodada });
    subirLava(c);
    if ((e.fase as EstadoJogo['fase']) === 'fim') return;
    vez = proximo(vez);
  }
  e.vez = vez;
  c.eventos.push({ tipo: 'passouVez', cor: e.jogadores[vez]!.cor });
}

function subirLava(c: Contexto): void {
  const { e } = c;
  const { inicio, passo } = LAVA[e.regras.modo];
  if (e.rodada < inicio) return;
  const de = e.lava;
  const para = Math.min(1, Math.max(0, de) + passo / BARCO);
  e.lava = para;
  c.eventos.push({ tipo: 'lavaSubiu', de, para });
  const antes = vivos(e);
  // a lava chegou à praia: o barco zarpa e leva quem estiver na frente
  if (para >= 1 - 1e-9) return vencer(c, lider(c, antes));
  const pegos = antes.filter((j) => avanco(j) <= para + 1e-9);
  if (!e.regras.ninguemSai) {
    const salvo = pegos.length === antes.length ? lider(c, antes) : null;
    for (const j of pegos) {
      if (j === salvo) continue;
      j.eliminado = true;
      c.eventos.push({ tipo: 'eliminado', cor: j.cor });
    }
    const restam = vivos(e);
    if (restam.length === 1) vencer(c, restam[0]!);
    return;
  }
  const frente = CASAS.find((casa) => casa.avanco > para + 1e-9)!.id;
  for (const j of pegos) {
    if (j.cartas.length > 0) {
      const [carta] = j.cartas.splice(Math.floor(acaso(c) * j.cartas.length), 1);
      c.eventos.push({ tipo: 'perdeuCarta', cor: j.cor, carta: carta!, para: null });
    }
    mover(c, j, [frente], 'lava', false);
  }
}
