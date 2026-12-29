/**
 * Segunda implementação das regras, escrita só a partir de docs/decisoes.md, config, tipos, trilha e bola.
 * Não sorteia nada: tudo o que é acaso vem de uma `Fonte` (os eventos do motor, na conferência).
 * As interpretações do texto estão em docs/conferencia.md.
 */
import { pontoDeQueda } from '../../src/engine/bola';
import type { Cor } from '../../src/shared/config';
import {
  MAX_CARTAS, type Acao, type EstadoJogo, type Evento, type EventoGeral, type JogadorEstado,
  type Motivo, type PontoChao, type TipoCarta, type TipoCasa,
} from '../../src/engine/tipos';
import {
  BARCO, CASAS, CIPO, DESVIO_DA_MIRA, LAVA, RAIO_DO_IMPACTO, TOTAL_PRINCIPAL, ULTIMA_DA_LAVA,
} from '../../src/engine/trilha';

export const ULTIMA_EM_TERRA = BARCO - 1;
export const TETO_DA_LAVA = CASAS[ULTIMA_DA_LAVA]!.avanco;
const MAXIMO_DE_EFEITOS = 3;

export interface Lance { angulo: number; forca: number; impacto: PontoChao }

export interface Fonte {
  dados(quantos: number, escolhido: number | null, cor: Cor): number[];
  /** `maoCheia`: a carta comprada vai ser descartada. */
  carta(cor: Cor, maoCheia: boolean): TipoCarta;
  eventoGeral(): EventoGeral;
  erupcao(): Lance;
  /** Bola de um jogador: o motor pode aplicar um desvio; sem evento, vale a mira pedida. */
  lance(cor: Cor, mirado: Lance): Lance;
  /** Carta que some da mão por causa da lava. */
  cartaPerdida(cor: Cor, mao: readonly TipoCarta[]): TipoCarta;
  /** Macaco: o que rouba do jogador e se chegou ao último colocado (`null`: não coube). */
  roubo(cor: Cor, mao: readonly TipoCarta[], ultimo: JogadorEstado): { carta: TipoCarta; para: Cor | null };
}

export class AcaoIlegal extends Error {}
/** Falta nos eventos algo que o oráculo precisa, ou o que veio não é possível. */
export class Inconsistencia extends Error {}

export const coberta = (casa: number, lava: number): boolean => lava >= 0 && CASAS[casa]!.avanco <= lava + 1e-9;

export function tipoEm(estado: EstadoJogo, casa: number): TipoCasa {
  return estado.desmoronadas.includes(casa) ? 'buraco' : CASAS[casa]!.tipo;
}

/** Casa anterior: pelo atalho até a bifurcação; na principal, sempre pela principal. */
function anterior(casa: number): number {
  if (casa > 0 && casa < TOTAL_PRINCIPAL) return casa - 1;
  const antes = CASAS.find((c) => c.proximas.includes(casa));
  return antes ? antes.id : casa;
}

export function voltar(casa: number, passos: number): number[] {
  const caminho: number[] = [];
  let atual = casa;
  for (let i = 0; i < passos && atual !== 0; i++) caminho.push((atual = anterior(atual)));
  return caminho;
}

/** `a` está atrás de `b`; no empate, está atrás quem joga depois. */
export function atrasDe(estado: EstadoJogo, a: JogadorEstado, b: JogadorEstado): boolean {
  const [x, y] = [CASAS[a.casa]!.avanco, CASAS[b.casa]!.avanco];
  return x < y || (x === y && estado.jogadores.indexOf(a) > estado.jogadores.indexOf(b));
}

/** Quem a lava alcançou foge pelo próprio caminho (atalho inclusive) até a primeira casa descoberta. */
function frenteDaLava(casa: number, lava: number): number {
  let adiante = casa;
  while (coberta(adiante, lava)) adiante = CASAS[adiante]!.proximas[0]!;
  return adiante;
}

/** Último colocado; no empate, quem joga depois. */
function ultimoDe(estado: EstadoJogo): JogadorEstado {
  return estado.jogadores.filter((j) => !j.eliminado).reduce((u, o) => (atrasDe(estado, o, u) ? o : u));
}

export function atingidosPor(estado: EstadoJogo, impacto: PontoChao, lancador: Cor | null): Cor[] {
  return estado.jogadores
    .filter((j) => !j.eliminado && j.cor !== lancador)
    .filter((j) => Math.hypot(CASAS[j.casa]!.x - impacto.x, CASAS[j.casa]!.z - impacto.z) <= RAIO_DO_IMPACTO)
    .map((j) => j.cor);
}

class Jogada {
  readonly e: EstadoJogo;
  readonly eventos: Evento[] = [];
  private readonly fonte: Fonte;

  constructor(estado: EstadoJogo, fonte: Fonte) {
    this.e = structuredClone(estado);
    this.fonte = fonte;
  }

  private get atual(): JogadorEstado { return this.e.jogadores[this.e.vez]!; }
  private get fim(): boolean { return this.e.fase === 'fim'; }
  private jogador(cor: Cor): JogadorEstado { return this.e.jogadores.find((j) => j.cor === cor)!; }
  private ativos(): JogadorEstado[] { return this.e.jogadores.filter((j) => !j.eliminado); }
  private emitir(evento: Evento): void { this.eventos.push(evento); }

  // ----- movimento -----

  private solta(j: JogadorEstado): void {
    if (!j.preso) return;
    j.preso = false;
    j.tentativas = 0;
    this.emitir({ tipo: 'soltou', cor: j.cor });
  }

  private mover(j: JogadorEstado, caminho: number[], motivo: Motivo): void {
    const para = caminho.at(-1);
    if (para === undefined || para === j.casa) return;
    const de = j.casa;
    j.casa = para;
    this.emitir({ tipo: 'moveu', cor: j.cor, de, para, caminho, andando: true, motivo });
  }

  /** Movimento que o jogador não escolheu: solta o preso. */
  private empurrar(j: JogadorEstado, caminho: number[], motivo: Motivo): void {
    if (caminho.length === 0 || caminho.at(-1) === j.casa) return;
    this.solta(j);
    this.mover(j, caminho, motivo);
  }

  private vencer(j: JogadorEstado): void {
    this.e.vencedor = j.cor;
    this.e.fase = 'fim';
    this.emitir({ tipo: 'venceu', cor: j.cor });
  }

  /** Lava conferida depois de todo movimento; um lote só, para decidir quem vence. */
  private conferirLava(): void {
    if (this.fim) return;
    const alcancados = this.ativos().filter((j) => coberta(j.casa, this.e.lava));
    if (alcancados.length === 0) return;
    if (this.e.regras.ninguemSai) {
      for (const j of alcancados) {
        if (j.cartas.length > 0) {
          const carta = this.fonte.cartaPerdida(j.cor, j.cartas);
          this.tirar(j, carta);
          this.emitir({ tipo: 'perdeuCarta', cor: j.cor, carta, para: null });
        }
        this.empurrar(j, [frenteDaLava(j.casa, this.e.lava)], 'lava');
      }
      return;
    }
    const todos = alcancados.length === this.ativos().length;
    // Se a lava pega todos, o mais avançado vence e não é anunciado como eliminado.
    const salvo = todos
      ? alcancados.reduce((m, j) => (CASAS[j.casa]!.avanco > CASAS[m.casa]!.avanco ? j : m)) : null;
    for (const j of alcancados) {
      j.eliminado = true;
      if (j !== salvo) this.emitir({ tipo: 'eliminado', cor: j.cor });
    }
    const restam = this.ativos();
    if (salvo) this.vencer(salvo);
    else if (restam.length === 1) this.vencer(restam[0]!);
  }

  // ----- cartas e defesas -----

  private tirar(j: JogadorEstado, carta: TipoCarta): void {
    const i = j.cartas.indexOf(carta);
    if (i < 0) throw new Inconsistencia(`${j.cor} não tem a carta ${carta}`);
    j.cartas.splice(i, 1);
  }

  private darCarta(j: JogadorEstado): void {
    const carta = this.fonte.carta(j.cor, j.cartas.length >= MAX_CARTAS);
    if (j.cartas.length >= MAX_CARTAS) {
      this.emitir({ tipo: 'perdeuCarta', cor: j.cor, carta, para: null });
    } else {
      j.cartas.push(carta);
      this.emitir({ tipo: 'ganhouCarta', cor: j.cor, carta });
    }
  }

  /** Ordem: proteção, escudo, "Nem vem!". Proteção e carta só valem contra ataque de jogador. */
  private defende(j: JogadorEstado, ataque: boolean): boolean {
    if (ataque && this.e.regras.protecaoDepoisDoAtaque && j.protegido) {
      this.emitir({ tipo: 'defendeu', cor: j.cor, com: 'protecao' });
    } else if (j.escudo) {
      j.escudo = false;
      this.emitir({ tipo: 'defendeu', cor: j.cor, com: 'escudo' });
    } else if (ataque && j.cartas.includes('nemVem')) {
      this.tirar(j, 'nemVem');
      this.emitir({ tipo: 'defendeu', cor: j.cor, com: 'nemVem' });
    } else {
      if (ataque && this.e.regras.protecaoDepoisDoAtaque) j.protegido = true;
      return false;
    }
    return true;
  }

  /** `castigosLeves`: quem perde lugar recua no máximo 4 casas. */
  private lugarNaTroca(j: JogadorEstado, destino: number): number {
    if (!this.e.regras.castigosLeves || CASAS[destino]!.avanco >= CASAS[j.casa]!.avanco) return destino;
    const limite = voltar(j.casa, 4).at(-1) ?? j.casa;
    return CASAS[destino]!.avanco < CASAS[limite]!.avanco ? limite : destino;
  }

  private perdeNaTroca(alvo: JogadorEstado, autor: JogadorEstado): boolean {
    return CASAS[this.lugarNaTroca(alvo, autor.casa)]!.avanco < CASAS[alvo.casa]!.avanco;
  }

  private trocar(a: JogadorEstado, b: JogadorEstado, motivo: Motivo): void {
    const paraA = this.lugarNaTroca(a, b.casa);
    const paraB = this.lugarNaTroca(b, a.casa);
    this.empurrar(a, [paraA], motivo);
    this.empurrar(b, [paraB], motivo);
  }

  // ----- fogo e eventos gerais -----

  private bola(lancador: Cor | null, lance: Lance, poupados = new Set<Cor>()): void {
    const atingidos = atingidosPor(this.e, lance.impacto, lancador).filter((cor) => !poupados.has(cor));
    // Castigos leves: uma vez por erupção.
    if (lancador === null && this.e.regras.castigosLeves) for (const cor of atingidos) poupados.add(cor);
    this.emitir({ tipo: 'bolaDeFogo', cor: lancador, ...lance, atingidos });
    for (const cor of atingidos) {
      const j = this.jogador(cor);
      // No templo não há para onde recuar: não gasta defesa nem conta como ataque.
      if (j.casa !== 0 && !this.defende(j, lancador !== null)) this.empurrar(j, voltar(j.casa, 3), 'bolaDeFogo');
    }
    this.conferirLava();
  }

  /** A mira escolhida não muda; sem mira assistida, só a queda pode desviar. */
  private conferirDesvio(lance: Lance, mirado: Lance): void {
    const desvio = Math.hypot(lance.impacto.x - mirado.impacto.x, lance.impacto.z - mirado.impacto.z);
    // Folga do arredondamento em duas casas.
    const maximo = (this.e.regras.miraAssistida ? 0 : DESVIO_DA_MIRA) + 0.0075;
    if (lance.angulo !== mirado.angulo || lance.forca !== mirado.forca || desvio > maximo) {
      throw new Inconsistencia(`desvio de ${desvio.toFixed(3)} (mira ${mirado.angulo}/${mirado.forca}, `
        + `veio ${lance.angulo}/${lance.forca}; máximo ${maximo.toFixed(3)})`);
    }
  }

  private adiante(casa: number, passos: number): number[] {
    const caminho: number[] = [];
    let atual = casa;
    for (let i = 0; i < passos; i++) {
      const prox = CASAS[atual]!.proximas[0];
      if (prox === undefined || prox === BARCO) break;
      caminho.push((atual = prox));
    }
    return caminho;
  }

  private eventoGeral(): void {
    const evento = this.fonte.eventoGeral();
    this.emitir({ tipo: 'eventoGeral', evento });
    if (evento === 'erupcao') {
      const poupados = new Set<Cor>();
      for (let i = 0; i < 3 && !this.fim; i++) this.bola(null, this.fonte.erupcao(), poupados);
      return;
    }
    for (const j of this.ativos()) {
      if (evento === 'terremoto') this.empurrar(j, voltar(j.casa, 2), 'terremoto');
      else if (evento === 'vento') this.empurrar(j, this.adiante(j.casa, 2), 'vento');
      else this.darCarta(j);
    }
    this.conferirLava();
  }

  // ----- fim da jogada: efeitos das casas -----

  private macaco(j: JogadorEstado): void {
    const ultimo = ultimoDe(this.e);
    if (ultimo === j || j.cartas.length === 0 || this.defende(j, false)) return;
    const { carta, para } = this.fonte.roubo(j.cor, j.cartas, ultimo);
    this.tirar(j, carta);
    if (para !== null) ultimo.cartas.push(carta);
    this.emitir({ tipo: 'perdeuCarta', cor: j.cor, carta, para });
  }

  private redemoinho(j: JogadorEstado): void {
    const ultimo = ultimoDe(this.e);
    if (ultimo === j || this.defende(j, false)) return;
    this.trocar(j, ultimo, 'redemoinho');
    this.conferirLava();
  }

  /** O jogador da vez parou nesta casa por conta própria. */
  private parar(efeitos = 0): void {
    const j = this.atual;
    const casa = j.casa;
    if (casa === BARCO) return this.vencer(j);
    if (this.e.bananas.includes(casa)) {
      this.e.bananas = this.e.bananas.filter((b) => b !== casa);
      this.emitir({ tipo: 'banana', casa, posta: false });
      if (!this.defende(j, false)) this.empurrar(j, voltar(casa, 2), 'banana');
      return this.conferirLava();
    }
    const tipo = tipoEm(this.e, casa);
    if (tipo === 'comum' || tipo === 'inicio' || efeitos >= MAXIMO_DE_EFEITOS) return;
    if (tipo !== 'desmorona') this.emitir({ tipo: 'caiu', cor: j.cor, casa, efeito: tipo });
    switch (tipo) {
      case 'catapulta':
      case 'cipo': {
        const caminho: number[] = [];
        if (tipo === 'cipo') caminho.push(CIPO[casa]!);
        else for (let c = casa; caminho.length < 5 && c !== BARCO; ) caminho.push((c = CASAS[c]!.proximas[0]!));
        this.mover(j, caminho, tipo);
        this.conferirLava();
        if (!this.fim && !j.eliminado) this.parar(efeitos + 1);
        return;
      }
      case 'dadoDourado':
        j.dadoDourado = true;
        return this.emitir({ tipo: 'ganhouDadoDourado', cor: j.cor });
      case 'escudo':
        j.escudo = true;
        return this.emitir({ tipo: 'ganhouEscudo', cor: j.cor });
      case 'bau': return this.darCarta(j);
      case 'jogaDeNovo': return this.emitir({ tipo: 'jogaDeNovo', cor: j.cor });
      case 'buraco':
        if (!this.defende(j, false)) this.empurrar(j, voltar(casa, 4), 'buraco');
        return this.conferirLava();
      case 'areiaMovedica':
        if (!this.defende(j, false)) {
          j.preso = true;
          j.tentativas = 0;
          this.emitir({ tipo: 'ficouPreso', cor: j.cor });
        }
        return;
      case 'redemoinho': return this.redemoinho(j);
      case 'desmorona':
        this.e.desmoronadas.push(casa);
        return this.emitir({ tipo: 'desmoronou', casa });
      case 'macaco': return this.macaco(j);
      case 'vulcao':
        this.e.fase = 'mirar';
        this.e.depoisDaMira = 'passar';
        return this.emitir({ tipo: 'vaiMirar', cor: j.cor });
      case 'evento': return this.eventoGeral();
    }
  }

  // ----- vez, rodada e lava -----

  private passarVez(): void {
    const de = this.atual;
    de.protegido = false;
    const anuncio: Evento = { tipo: 'passouVez', cor: de.cor };
    this.emitir(anuncio);
    Object.assign(this.e, { usouCarta: false, valorEscolhido: null, fase: 'jogar', passosRestantes: 0 });
    while (!this.fim) {
      this.e.vez = (this.e.vez + 1) % this.e.jogadores.length;
      if (this.e.vez === 0) this.novaRodada();
      if (!this.atual.eliminado) break;
    }
    // Se o jogo acabou na virada, ninguém passa a vez.
    if (this.fim) this.eventos.splice(this.eventos.indexOf(anuncio), 1);
  }

  private novaRodada(): void {
    this.e.rodada++;
    this.emitir({ tipo: 'novaRodada', rodada: this.e.rodada });
    if (this.e.rodada < this.e.rodadaDaLava || this.e.lava >= TETO_DA_LAVA - 1e-9) return;
    const de = this.e.lava;
    const passo = LAVA[this.e.regras.modo].passo / BARCO;
    const para = Math.min(TETO_DA_LAVA, Math.max(de, 0) + passo);
    this.e.lava = para;
    this.emitir({ tipo: 'lavaSubiu', de, para });
    this.conferirLava();
  }

  /** Depois de tudo o que a ação causou: joga de novo, mira ou passa a vez. */
  private encerrar(): void {
    if (this.fim || this.e.fase === 'mirar') {
      if (!this.fim && this.atual.eliminado) this.passarVez();
      return;
    }
    const denovo = this.eventos.some((ev) => ev.tipo === 'jogaDeNovo');
    if (denovo && !this.atual.eliminado) this.e.fase = 'jogar';
    else this.passarVez();
  }

  // ----- ações -----

  /** Anda por escolha do jogador (dado ou botas), parando para perguntar nas bifurcações. */
  private andar(passos: number, motivo: 'dado' | 'botas', escolha?: number): void {
    const j = this.atual;
    const caminho: number[] = [];
    let casa = j.casa;
    let faltam = passos;
    let primeira = escolha;
    while (faltam > 0 && casa !== BARCO) {
      const { proximas } = CASAS[casa]!;
      if (proximas.length > 1 && primeira === undefined) break;
      casa = primeira ?? proximas[0]!;
      primeira = undefined;
      caminho.push(casa);
      faltam--;
    }
    if (casa === BARCO && faltam > 0 && !this.e.regras.chegadaLivre) {
      this.emitir({ tipo: 'passouDoBarco', cor: j.cor });
      this.e.passosRestantes = 0;
      this.e.fase = 'jogar';
      // Nas botas a carta se perde e o dado ainda é lançado.
      return motivo === 'botas' ? undefined : this.passarVez();
    }
    this.mover(j, caminho, motivo);
    if (faltam > 0 && casa !== BARCO) {
      this.e.fase = 'caminho';
      this.e.passosRestantes = faltam;
      this.e.depoisDoCaminho = motivo === 'botas' ? 'jogar' : 'passar';
      return this.emitir({ tipo: 'bifurcacao', cor: j.cor, opcoes: [...CASAS[casa]!.proximas] });
    }
    this.e.passosRestantes = 0;
    this.e.fase = 'jogar';
    if (motivo === 'botas') {
      if (casa === BARCO) this.vencer(j);
      return;
    }
    this.parar();
    this.encerrar();
  }

  private rolar(): void {
    const j = this.atual;
    j.protegido = false;
    const quantos = j.dadoDourado ? 2 : 1;
    const valores = this.fonte.dados(quantos, this.e.valorEscolhido, j.cor);
    if (valores.length !== quantos || valores.some((v) => !Number.isInteger(v) || v < 1 || v > 6)
      || (this.e.valorEscolhido !== null && valores[0] !== this.e.valorEscolhido)) {
      throw new Inconsistencia(`dados ${JSON.stringify(valores)}: esperados ${quantos}, escolhido ${this.e.valorEscolhido}`);
    }
    j.dadoDourado = false;
    this.e.dados = valores;
    this.e.valorEscolhido = null;
    this.e.lancamentos++;
    this.emitir({ tipo: 'rolou', cor: j.cor, valores });
    const soma = valores.reduce((a, b) => a + b, 0);
    if (j.preso) {
      const limite = this.e.regras.castigosLeves ? 2 : 3;
      if (soma % 2 !== 0 && j.tentativas + 1 < limite) {
        j.tentativas++;
        this.emitir({ tipo: 'continuaPreso', cor: j.cor });
        return this.passarVez();
      }
      this.solta(j);
    }
    this.andar(soma, 'dado');
  }

  private usarCarta(indice: number, alvo?: Cor, valor?: number): void {
    const j = this.atual;
    const carta = j.cartas[indice]!;
    j.cartas.splice(indice, 1);
    this.e.usouCarta = true;
    this.emitir({ tipo: 'usouCarta', cor: j.cor, carta, ...(alvo ? { alvo } : {}) });
    switch (carta) {
      case 'botas': return this.andar(3, 'botas');
      case 'dadoDuplo': j.dadoDourado = true; return;
      case 'dadoEscolhido': this.e.valorEscolhido = valor!; return;
      case 'banana':
        if (!this.e.bananas.includes(j.casa)) this.e.bananas.push(j.casa);
        return this.emitir({ tipo: 'banana', casa: j.casa, posta: true });
      case 'bolaDeFogo':
        this.e.fase = 'mirar';
        this.e.depoisDaMira = 'jogar';
        return this.emitir({ tipo: 'vaiMirar', cor: j.cor });
      case 'ima':
      case 'troca': {
        const outro = this.jogador(alvo!);
        // Na troca, a defesa só age se o alvo perder terreno.
        const perde = carta === 'ima' ? outro.casa !== 0 : this.perdeNaTroca(outro, j);
        if (perde && this.defende(outro, true)) return;
        if (carta === 'troca') this.solta(j);
        if (carta === 'ima') this.empurrar(outro, voltar(outro.casa, 4), 'ima');
        else this.trocar(j, outro, 'troca');
        this.conferirLava();
        if (!this.fim && j.eliminado) this.passarVez();
        return;
      }
      case 'nemVem': return;
    }
  }

  executar(acao: Acao): void {
    exigirLegal(this.e, acao);
    switch (acao.tipo) {
      case 'rolar': return this.rolar();
      case 'usarCarta': return this.usarCarta(acao.indice, acao.alvo, acao.valor);
      case 'caminho': {
        const motivo = this.e.depoisDoCaminho === 'jogar' ? 'botas' : 'dado';
        return this.andar(this.e.passosRestantes, motivo, acao.casa);
      }
      case 'lancar': {
        const { angulo, forca } = acao;
        const volta = this.e.depoisDaMira;
        this.e.fase = 'jogar';
        const mirado = { angulo, forca, impacto: pontoDeQueda(angulo, forca) };
        const lance = this.fonte.lance(this.atual.cor, mirado);
        this.conferirDesvio(lance, mirado);
        this.bola(this.atual.cor, lance);
        if (this.fim) return;
        if (volta === 'passar' || this.atual.eliminado) this.passarVez();
        return;
      }
    }
  }
}

// ----- ações legais -----

/** Uma ação sem o índice da carta, para comparar listas. */
export function chaveDaAcao(estado: EstadoJogo, acao: Acao): string {
  switch (acao.tipo) {
    case 'rolar': return 'rolar';
    case 'caminho': return `caminho ${acao.casa}`;
    case 'lancar': return `lancar ${acao.angulo} ${acao.forca}`;
    case 'usarCarta': {
      const carta = estado.jogadores[estado.vez]!.cartas[acao.indice] ?? `índice ${acao.indice}`;
      return [carta, acao.alvo, acao.valor].filter((p) => p !== undefined).join(' ');
    }
  }
}

/**
 * `obrigatorias` têm de ser listadas pelo motor; `opcionais` (jogadas sem proveito) ele pode listar ou não.
 * Em `mirar`, qualquer mira inteira vale, listada ou não.
 */
export function legais(estado: EstadoJogo): { obrigatorias: string[]; opcionais: string[] } {
  const obrigatorias: string[] = [];
  const opcionais: string[] = [];
  const j = estado.jogadores[estado.vez]!;
  if (estado.fase === 'caminho') {
    for (const casa of CASAS[j.casa]!.proximas) obrigatorias.push(`caminho ${casa}`);
  }
  if (estado.fase !== 'jogar') return { obrigatorias, opcionais };
  obrigatorias.push('rolar');
  if (estado.usouCarta) return { obrigatorias, opcionais };
  const outros = estado.jogadores.filter((o) => o !== j && !o.eliminado);
  const por = (chave: string, proveito = true) => {
    const lista = proveito ? obrigatorias : opcionais;
    if (!lista.includes(chave)) lista.push(chave);
  };
  for (const carta of j.cartas) {
    if (carta === 'nemVem' || (carta === 'botas' && j.preso)) continue;
    if (carta === 'dadoEscolhido') for (let v = 1; v <= 6; v++) por(`${carta} ${v}`);
    else if (carta === 'troca' || carta === 'ima') {
      for (const o of outros) {
        const barrada = estado.regras.protecaoDepoisDoAtaque && o.protegido
          && (carta === 'ima' || CASAS[j.casa]!.avanco < CASAS[o.casa]!.avanco);
        if (carta === 'troca' && o.casa === j.casa) continue;
        // Sem efeito: ímã em quem está no templo.
        const inutil = carta === 'ima' && o.casa === 0;
        por(`${carta} ${o.cor}`, !barrada && !inutil);
      }
    } else if (carta === 'botas') {
      por(carta, estado.regras.chegadaLivre || j.casa + 3 <= BARCO || j.casa >= TOTAL_PRINCIPAL);
    } else if (carta === 'banana') { if (j.casa !== 0) por(carta, !estado.bananas.includes(j.casa)); }
    else if (carta === 'dadoDuplo') por(carta, !j.dadoDourado);
    else por(carta);
  }
  return { obrigatorias, opcionais };
}

export function exigirLegal(estado: EstadoJogo, acao: Acao): void {
  const recusar = () => { throw new AcaoIlegal(`ação ilegal na fase ${estado.fase}: ${JSON.stringify(acao)}`); };
  if (acao.tipo === 'lancar') {
    const vale = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;
    if (estado.fase !== 'mirar' || !vale(acao.angulo, 359) || !vale(acao.forca, 100)) recusar();
    return;
  }
  if (acao.tipo === 'usarCarta' && !estado.jogadores[estado.vez]!.cartas[acao.indice]) recusar();
  const { obrigatorias, opcionais } = legais(estado);
  const chave = chaveDaAcao(estado, acao);
  if (!obrigatorias.includes(chave) && !opcionais.includes(chave)) recusar();
}

export function executar(estado: EstadoJogo, acao: Acao, fonte: Fonte): { estado: EstadoJogo; eventos: Evento[] } {
  const jogada = new Jogada(estado, fonte);
  jogada.executar(acao);
  return { estado: jogada.e, eventos: jogada.eventos };
}

/** Fonte que tira dos eventos do motor tudo o que foi sorteado. */
export function fonteDosEventos(eventos: readonly Evento[]): Fonte {
  const usados = new Set<Evento>();
  function tirar<T extends Evento['tipo']>(
    tipo: T, oQue: string, serve: (ev: Extract<Evento, { tipo: T }>) => boolean = () => true,
  ): Extract<Evento, { tipo: T }> {
    const achado = eventos.find(
      (ev): ev is Extract<Evento, { tipo: T }> => ev.tipo === tipo && !usados.has(ev) && serve(ev as never),
    );
    if (!achado) throw new Inconsistencia(`falta nos eventos: ${oQue}`);
    usados.add(achado);
    return achado;
  }
  return {
    dados: (_q, _e, cor) => tirar('rolou', `rolou de ${cor}`, (ev) => ev.cor === cor).valores.slice(),
    carta(cor, maoCheia) {
      if (maoCheia) {
        const { carta } = tirar('perdeuCarta', `carta que não coube na mão de ${cor}`,
          (ev) => ev.cor === cor && ev.para === null);
        // O motor pode anunciar a compra antes do descarte.
        const compra = eventos.find((e) => !usados.has(e) && e.tipo === 'ganhouCarta'
          && e.cor === cor && e.carta === carta);
        if (compra) usados.add(compra);
        return carta;
      }
      return tirar('ganhouCarta', `carta comprada por ${cor}`, (ev) => ev.cor === cor).carta;
    },
    eventoGeral: () => tirar('eventoGeral', 'eventoGeral').evento,
    erupcao() {
      const { angulo, forca, impacto } = tirar('bolaDeFogo', 'bola de fogo do vulcão', (ev) => ev.cor === null);
      return { angulo, forca, impacto };
    },
    lance(cor, mirado) {
      const ev = eventos.find((e) => e.tipo === 'bolaDeFogo' && e.cor === cor);
      if (ev?.tipo !== 'bolaDeFogo') return mirado;
      return { angulo: ev.angulo, forca: ev.forca, impacto: ev.impacto };
    },
    cartaPerdida: (cor) =>
      tirar('perdeuCarta', `carta que ${cor} perdeu para a lava`, (ev) => ev.cor === cor && ev.para === null).carta,
    roubo(cor, _mao, ultimo) {
      const { carta, para } = tirar('perdeuCarta', `carta que o macaco roubou de ${cor}`, (ev) => ev.cor === cor);
      const certo = ultimo.cartas.length < MAX_CARTAS ? ultimo.cor : null;
      if (para !== certo) throw new Inconsistencia(`macaco: a carta deveria ir para ${certo}, foi para ${para}`);
      return { carta, para };
    },
  };
}

/** O estado e os eventos que o motor deveria ter produzido, dado o que ele sorteou. */
export function prever(estado: EstadoJogo, acao: Acao, eventos: readonly Evento[]): { estado: EstadoJogo; eventos: Evento[] } {
  return executar(estado, acao, fonteDosEventos(eventos));
}
