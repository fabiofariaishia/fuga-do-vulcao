/** Motor, cena e tela falsos: a `Partida` é testada sem regras nem 3D. */
import type { Acao, EstadoJogo, Evento, TipoCarta } from '../../src/engine/tipos';
import { Partida, type Dependencias, type OpcoesDaPartida, type Pedido } from '../../src/partida/partida';
import { REGRAS_PADRAO, type Participante } from '../../src/shared/config';

export const participantes: Participante[] = [
  { cor: 'vermelho', nome: 'Marina', avatar: '', tipo: 'humano' },
  { cor: 'amarelo', nome: 'Robô', avatar: '', tipo: 'maquina', nivel: 'dificil' },
];

export function estadoBase(mudancas: Partial<EstadoJogo> = {}, cartas: TipoCarta[] = []): EstadoJogo {
  return {
    regras: { ...REGRAS_PADRAO.aventura },
    jogadores: participantes.map((p, i) => ({
      cor: p.cor, casa: 0, cartas: i === 0 ? cartas : [], escudo: false, preso: false, tentativas: 0, perdeVez: 0,
      dadoDourado: false, protegido: false, eliminado: false,
    })),
    vez: 0, fase: 'jogar', passosRestantes: 0, depoisDaMira: 'passar', depoisDoCaminho: 'passar', usouCarta: false, valorEscolhido: null,
    dados: [], rodada: 1, rodadaDaLava: 3, lava: -1, desmoronadas: [], bananas: [], semente: 1, vencedor: null, lancamentos: 0,
    ...mudancas,
  };
}

/** Cada ação aplicada devolve o próximo passo do roteiro; o último encerra a partida. */
export type Passo = { estado: Partial<EstadoJogo>; eventos?: Evento[] };

export const FIM: Passo = { estado: { fase: 'fim', vencedor: 'vermelho' }, eventos: [{ tipo: 'venceu', cor: 'vermelho' }] };

export interface Montagem {
  inicial?: EstadoJogo;
  passos?: Passo[];
  legais?: (e: EstadoJogo) => Acao[];
  robo?: (e: EstadoJogo) => Acao;
  opcoes?: OpcoesDaPartida;
  quem?: Participante[];
  /** Resposta de "Ver até o fim" quando não resta pessoa. */
  verAteOFim?: boolean;
  /** Com ele, a cena falsa gasta tempo de verdade, no ritmo dado (usar com relógio falso). */
  fator?: number;
  /** A pessoa toca na faixa enquanto a cena ainda anima. */
  dispensarNaAnimacao?: boolean;
}

export function montar({ inicial = estadoBase(), passos = [FIM], legais, robo, opcoes, quem = participantes, verAteOFim = true, fator, dispensarNaAnimacao }: Montagem = {}) {
  const instantes: { voo?: number; faixa?: number } = {};
  let dispensar = () => {};
  const passar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms * fator!));
  const log: string[] = [];
  const acoes: Acao[] = [];
  const salvos: EstadoJogo[] = [];
  const pedidos: (Pedido | null)[] = [];
  const faixas: (string | null)[] = [];
  const sons: string[] = [];
  const contextos = new Map<string, { humano: boolean; duracaoMs?: number }>();
  let vencedor = '';
  let destaques = { casas: [] as number[], jogadores: [] as string[] };
  const fila = [...passos];
  const cena = {
    duracaoDoDado: 850 * (fator ?? 1),
    posicionar: () => void log.push('posicionar'),
    levarDado: async () => {},
    rolarDado: async (v: number[]) => void log.push(`rola ${v}`),
    tocouNoDado: (x: number) => x === 1,
    destacarCasas: (ids: number[]) => void (destaques = { ...destaques, casas: ids }),
    destacarJogadores: (cores: string[]) => void (destaques = { ...destaques, jogadores: cores }),
    casaNoPonto: (x: number) => x,
    jogadorNoPonto: (x: number) => (x === 2 ? 'amarelo' : null),
    entrarNaMira: async (cor: string, assistida: boolean) => void log.push(`entra na mira ${cor} ${assistida}`),
    mostrarMira: (m: { angulo: number; forca: number }) => void log.push(`mira ${m.angulo} ${m.forca}`),
    miraDoArrasto: (i: { x: number; y: number }, a: { x: number; y: number }) => ({ angulo: a.x - i.x, forca: a.y - i.y }),
    sairDaMira: () => void log.push('sai da mira'),
    encenar: async (eventos: Evento[], _e: EstadoJogo, aviso: { evento(e: Evento): void; passo(): void; impacto?(): void }) => {
      log.push(`encena ${eventos.map((e) => e.tipo)}`);
      for (const e of eventos) {
        if (e.tipo === 'bolaDeFogo') instantes.voo = Date.now();
        aviso.evento(e);
        if (e.tipo !== 'bolaDeFogo') continue;
        if (fator) await passar(1000);
        aviso.impacto?.();
      }
      if (dispensarNaAnimacao) dispensar();
    },
    comemorar: async () => void log.push('comemora'),
    esperar: async (ms: number) => {
      log.push(`espera ${ms}`);
      // a pausa da faixa não termina sozinha quando o teste é sobre dispensar
      if (dispensarNaAnimacao && ms === 2600) await new Promise(() => {});
      if (fator) await passar(ms);
    },
    vistaPadrao: async () => void log.push('vista padrão'),
  };
  const tela = {
    atualizar: () => {},
    mensagem: (t: string) => void log.push(`msg ${t}`),
    dados: () => {},
    pedir: (p: Pedido | null) => void pedidos.push(p),
    explicar: (f: { titulo: string } | null) => {
      faixas.push(f?.titulo ?? null);
      if (!f) return;
      log.push(`faixa ${f.titulo}`);
      instantes.faixa = Date.now();
    },
    dispensada: () => new Promise<void>((r) => (dispensar = r)),
  };
  const efeitos = {
    definir: () => {},
    evento: (e: Evento, c: { humano: boolean; duracaoMs?: number }) => void (sons.push(e.tipo), contextos.set(e.tipo, c)),
    passo: () => void sons.push('passo'),
    toque: () => void sons.push('toque'),
    suaVez: () => void sons.push('suaVez'),
    mira: (f: number) => void sons.push(`mira ${f}`),
    suspender: () => {},
    retomar: () => {},
  };
  let estado = inicial;
  const deps: Dependencias = {
    motor: {
      aplicar: (e, acao) => {
        if (acao.tipo === 'caminho' && acao.casa === 999) throw new Error('ilegal');
        acoes.push(acao);
        const passo = fila.shift() ?? FIM;
        estado = { ...e, ...passo.estado };
        return { estado, eventos: passo.eventos ?? [] };
      },
      acoesLegais: legais ?? ((e) => (e.fase === 'jogar' ? [{ tipo: 'rolar' }] : [])),
    },
    robo: robo ?? (() => ({ tipo: 'rolar' })),
    cena: cena as never,
    tela,
    efeitos,
    aoMudar: (e) => void (salvos.push(e), log.push('salvar')),
    aoVencer: (p) => void (vencedor = p.cor),
    musica: { tensao: (ligada) => void log.push(`tensao ${ligada}`) },
    aoSemPessoas: async () => (log.push('sem pessoas'), verAteOFim),
  };
  const partida = new Partida(inicial, quem, deps, opcoes);
  const fim = partida.jogar();
  return {
    partida, fim, log, acoes, salvos, pedidos, faixas, sons, contextos, instantes,
    vencedor: () => vencedor,
    destaques: () => destaques,
    pedido: () => pedidos.at(-1),
    /** Deixa a partida andar até precisar de alguém. */
    assentar: () => new Promise<void>((r) => setTimeout(r, 0)),
  };
}
