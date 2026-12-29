/**
 * O motor da Fuga do Vulcão. Puro: o mesmo estado e a mesma ação dão sempre o mesmo resultado,
 * porque o acaso vem da `semente` guardada no estado. As regras em português estão em docs/regras.md.
 */
import type { Cor, Regras } from '../shared/config';
import { comprar } from './cartas';
import { pousar, RECUO_MAXIMO_LEVE } from './casas';
import { casasAFrente, copiar, daCor, inteiro, vivos, type Contexto } from './contexto';
import { andar, bolaDeFogo, conferirLava, defendeu, marcarAtaque, mover, perdeMaisQue, recuar, trilhaDeVolta } from './movimento';
import type { Acao, EstadoJogo, JogadorEstado, Resultado, TipoCarta } from './tipos';
import { BARCO, CASAS, INICIO, LAVA, SAIDA_RAPIDA, ULTIMA_DA_LAVA } from './trilha';

export { tipoAtual } from './contexto';

export const PASSOS_DAS_BOTAS = 3;
export const RECUO_DO_IMA = 4;

export function novoJogo(regras: Regras, cores: Cor[], semente: number): EstadoJogo {
  if (cores.length < 2 || cores.length > 4 || new Set(cores).size !== cores.length) {
    throw new Error('a partida precisa de 2 a 4 cores diferentes');
  }
  const e: EstadoJogo = {
    regras: { ...regras }, jogadores: [], vez: 0, fase: 'jogar', passosRestantes: 0, depoisDaMira: 'passar', depoisDoCaminho: 'passar',
    usouCarta: false, valorEscolhido: null, dados: [], rodada: 1, rodadaDaLava: LAVA[regras.modo].inicio, lava: -1, desmoronadas: [], bananas: [],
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
  // quem está protegido pode ser escolhido: a proteção defende na hora
  const outros = vivos(e).filter((o) => o !== j);
  switch (carta) {
    case 'botas':
      return j.preso ? [] : [uso()];
    case 'dadoDuplo':
      return j.dadoDourado ? [] : [uso()];
    case 'dadoEscolhido':
      return [1, 2, 3, 4, 5, 6].map((valor) => uso({ valor }));
    case 'troca':
      return outros.filter((o) => o.casa !== j.casa).map((o) => uso({ alvo: o.cor }));
    case 'ima':
      return outros.filter((o) => trilhaDeVolta(o.casa, 1).length > 0).map((o) => uso({ alvo: o.cor }));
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
    const passa = c.e.depoisDaMira === 'passar';
    c.e.depoisDaMira = 'passar';
    if (c.e.fase === 'mirar') c.e.fase = 'jogar';
    if (passa) encerrarVez(c);
  }
  // eliminado no meio da própria vez: passa
  if (c.e.fase !== 'fim' && c.e.jogadores[c.e.vez]!.eliminado) encerrarVez(c);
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
  // o valor escolhido fixa o primeiro; o dourado (ou duplo) dá dois dados, nunca mais
  const valores = Array.from({ length: j.dadoDourado ? 2 : 1 }, (_, i) =>
    i === 0 && e.valorEscolhido !== null ? e.valorEscolhido : 1 + inteiro(c, 6));
  j.dadoDourado = false;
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
  e.depoisDoCaminho = 'passar';
  continuar(c, j, soma);
}

/** Anda e resolve. Botas (`depoisDoCaminho: 'jogar'`) não têm efeito de casa nem passam a vez. */
function continuar(c: Contexto, j: JogadorEstado, passos: number, escolha?: number): void {
  const botas = c.e.depoisDoCaminho === 'jogar';
  c.e.fase = 'jogar';
  const fim = andar(c, j, passos, botas ? 'botas' : 'dado', escolha);
  if (fim === 'bifurcou') return;
  c.e.depoisDoCaminho = 'passar';
  if (fim === 'venceu' || botas) return;
  const deNovo = fim === 'parou' && pousar(c, j);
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
      e.depoisDoCaminho = 'jogar';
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
        conferirLava(c);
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
  const vantagem = casasAFrente(j, alvo);
  // só é ataque quando o alvo perde terreno
  const ataque = vantagem < -1e-9;
  if (ataque && defendeu(c, alvo, true)) return;
  // castigos leves: quem perde lugar volta no máximo 4
  const [de, para] = vantagem > 0 ? [minha, dele] : [dele, minha];
  const leve = c.e.regras.castigosLeves && perdeMaisQue(de, para, RECUO_MAXIMO_LEVE);
  if (leve && vantagem > 0) recuar(c, j, RECUO_MAXIMO_LEVE, 'troca');
  else mover(c, j, [dele], 'troca', false);
  if (leve && vantagem < 0) recuar(c, alvo, RECUO_MAXIMO_LEVE, 'troca');
  else mover(c, alvo, [minha], 'troca', false);
  if (ataque) marcarAtaque(c, alvo);
  conferirLava(c);
}

function encerrarVez(c: Contexto, deNovo = false): void {
  const { e } = c;
  if (e.fase === 'fim') return;
  Object.assign(e, { fase: 'jogar', dados: [], valorEscolhido: null, passosRestantes: 0, depoisDoCaminho: 'passar' });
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
  if (e.rodada < e.rodadaDaLava) return;
  const de = e.lava;
  const para = Math.min(CASAS[ULTIMA_DA_LAVA]!.avanco, Math.max(0, de) + LAVA[e.regras.modo].passo / BARCO);
  if (para <= de) return;
  e.lava = para;
  c.eventos.push({ tipo: 'lavaSubiu', de, para });
  conferirLava(c);
}
