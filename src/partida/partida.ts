/**
 * Conduz a partida: espera uma ação (deste aparelho, de um robô ou de fora), aplica no motor,
 * salva e manda animar. Motor, cena, tela e sons chegam prontos pelo construtor.
 */
import type { Efeitos } from '../efeitos/tipos';
import type { Acao, EstadoJogo, Evento, Resultado } from '../engine/tipos';
import { TOTAL_PRINCIPAL } from '../engine/trilha';
import type { ContratoCena, Mira } from '../scene/contrato';
import type { Cor, Nivel, Participante } from '../shared/config';
import { explicar, type Faixa } from './faixa';
import { lavaPerto } from './placar';

export interface Motor {
  aplicar(estado: EstadoJogo, acao: Acao): Resultado;
  acoesLegais(estado: EstadoJogo): Acao[];
}

/** O que a tela deve oferecer à pessoa deste aparelho. */
export type Pedido =
  | { tipo: 'jogar'; cartas: { indice: number; usavel: boolean }[]; escolhida: number | null; alvos: Cor[]; valores: number[] }
  | { tipo: 'caminho'; opcoes: { casa: number; curto: boolean }[] }
  | { tipo: 'mirar'; mira: Mira };

export interface TelaDaPartida {
  atualizar(estado: EstadoJogo): void;
  mensagem(texto: string): void;
  dados(valores: number[]): void;
  pedir(pedido: Pedido | null): void;
  explicar(faixa: Faixa | null): void;
  /** Resolve quando a pessoa toca na faixa para dispensá-la. */
  dispensada(): Promise<void>;
}

export interface Dependencias {
  motor: Motor;
  robo(estado: EstadoJogo, nivel: Nivel): Acao;
  cena: ContratoCena;
  tela: TelaDaPartida;
  efeitos: Efeitos;
  /** Chamado a cada ação aplicada, antes de animar: é onde a partida é salva. */
  aoMudar(estado: EstadoJogo): void;
  aoVencer(vencedor: Participante, estado: EstadoJogo): void;
  /** A música aperta quando a lava está perto de alguém. */
  musica: { tensao(ligada: boolean): void };
  /** Todas as pessoas saíram: true = "Ver até o fim"; false = sair. */
  aoSemPessoas(): Promise<boolean>;
}

export interface OpcoesDaPartida {
  /** Partida nova: diz quem começa. */
  anunciar?: boolean;
  /** Cores jogadas em outro aparelho: as ações delas chegam por `receber`. */
  remotos?: readonly Cor[];
}

/** Tempos, em ms de cena, para a família acompanhar. */
const PAUSA_DO_ROBO = 700;
const PAUSA_DA_MIRA = 1300;
const PAUSA_DA_FAIXA = 2600;
/** Na velocidade normal, o dado rola por 850 ms e a bola de fogo voa por 1000. */
const DADO_NORMAL = 850;
const VOO_NORMAL = 1000;
/** Mudança de força que merece um novo som de elástico. */
const DEGRAU_DO_SOM = 6;

export class Partida {
  private fila: Acao[] = [];
  private entregar: ((acao: Acao) => void) | null = null;
  /** true enquanto se espera a pessoa deste aparelho. */
  private local = false;
  private escolhida: number | null = null;
  private mira: Mira = { angulo: 0, forca: 50 };
  private forcaSoada = 50;
  private corDaVez: Cor | null = null;
  private ultimaPessoa: Cor | null = null;

  constructor(
    private estado: EstadoJogo,
    private participantes: Participante[],
    private deps: Dependencias,
    private opcoes: OpcoesDaPartida = {},
  ) {}

  private get cor(): Cor {
    return this.estado.jogadores[this.estado.vez]!.cor;
  }

  private participante(cor: Cor): Participante {
    return this.participantes.find((p) => p.cor === cor)!;
  }

  private remoto(cor: Cor): boolean {
    return !!this.opcoes.remotos?.includes(cor);
  }

  async jogar(): Promise<void> {
    const { cena, tela, efeitos } = this.deps;
    let anunciar = this.opcoes.anunciar;
    let perguntou = false;
    cena.posicionar(this.estado);
    this.medirTensao();
    while (this.estado.fase !== 'fim') {
      if (!perguntou && this.semPessoas()) {
        perguntou = true;
        tela.atualizar(this.estado);
        if (!(await this.deps.aoSemPessoas())) return;
      }
      const vez = this.participante(this.cor);
      const pessoaAqui = vez.tipo === 'humano' && !this.remoto(vez.cor);
      tela.atualizar(this.estado);
      if (this.estado.fase === 'jogar') await cena.levarDado(vez.cor);
      if (vez.cor !== this.corDaVez) {
        this.corDaVez = vez.cor;
        if (pessoaAqui) {
          efeitos.suaVez();
          // o zoom é de quem estava jogando: outra pessoa começa com a vista inteira
          if (this.ultimaPessoa && this.ultimaPessoa !== vez.cor) await cena.vistaPadrao();
          this.ultimaPessoa = vez.cor;
        }
      }
      if (anunciar) {
        anunciar = false;
        tela.mensagem(`${vez.nome} começa!`);
        await cena.esperar(1200);
      }
      if (this.estado.fase === 'mirar') await cena.entrarNaMira(vez.cor, this.estado.regras.miraAssistida);

      const acao = await this.proximaAcao(vez);
      let resultado: Resultado;
      try {
        resultado = this.deps.motor.aplicar(this.estado, acao);
      } catch (erro) {
        // ação de fora que o motor recusa é ignorada; de um robô é defeito e precisa aparecer
        if (!this.remoto(vez.cor)) throw erro;
        continue;
      }
      this.estado = resultado.estado;
      this.deps.aoMudar(this.estado);
      await this.animar(acao, resultado.eventos, pessoaAqui);
    }
    this.deps.musica.tensao(false);
    const vencedor = this.participante(this.estado.vencedor!);
    tela.atualizar(this.estado);
    tela.mensagem(`${vencedor.nome} venceu!`);
    await cena.comemorar(vencedor.cor);
    this.deps.aoVencer(vencedor, this.estado);
  }

  private semPessoas(): boolean {
    return this.estado.jogadores.every((j) => j.eliminado || this.participante(j.cor).tipo === 'maquina');
  }

  private medirTensao(): void {
    const pessoas = this.participantes.filter((p) => p.tipo === 'humano').map((p) => p.cor);
    this.deps.musica.tensao(lavaPerto(this.estado, pessoas));
  }

  /** Ação vinda de fora deste aparelho (online). Se chegar antes da hora, fica na fila. */
  receber(acao: Acao): void {
    const entregar = this.entregar;
    if (entregar && !this.local && this.remoto(this.cor)) {
      this.entregar = null;
      entregar(acao);
    } else this.fila.push(acao);
  }

  private async proximaAcao(vez: Participante): Promise<Acao> {
    const { cena, tela } = this.deps;
    if (this.remoto(vez.cor) || vez.tipo === 'maquina') {
      tela.mensagem(`Vez de ${vez.nome}`);
      let acao: Acao;
      if (this.remoto(vez.cor)) {
        acao = this.fila.shift() ?? (await new Promise<Acao>((r) => (this.entregar = r)));
      } else {
        await cena.esperar(PAUSA_DO_ROBO);
        acao = this.deps.robo(this.estado, vez.nivel ?? 'medio');
      }
      // a mira de quem não está aqui aparece um instante antes do lançamento
      if (acao.tipo === 'lancar' && this.estado.fase === 'mirar') {
        cena.mostrarMira(acao);
        await cena.esperar(PAUSA_DA_MIRA);
      }
      return acao;
    }

    const espera = new Promise<Acao>((r) => (this.entregar = r));
    this.local = true;
    this.escolhida = null;
    const { fase } = this.estado;
    if (fase === 'jogar') {
      const preso = this.estado.jogadores[this.estado.vez]!.preso;
      tela.mensagem(preso ? `${vez.nome}, tire um número par para sair!` : `${vez.nome}, sua vez!`);
      this.pedirJogada();
    } else if (fase === 'caminho') {
      const botas = this.estado.depoisDoCaminho === 'jogar';
      tela.mensagem(`${vez.nome}, escolha o caminho${botas ? ' das botas' : ''}`);
      const casas = this.deps.motor.acoesLegais(this.estado).flatMap((a) => (a.tipo === 'caminho' ? [a.casa] : []));
      cena.destacarCasas(casas);
      // as casas depois da principal são as dos atalhos
      tela.pedir({ tipo: 'caminho', opcoes: casas.map((casa) => ({ casa, curto: casa >= TOTAL_PRINCIPAL })) });
    } else {
      tela.mensagem(`${vez.nome}, puxe para trás e solte; depois toque em Lançar!`);
      this.mira = { angulo: 0, forca: 50 };
      this.forcaSoada = 50;
      cena.mostrarMira(this.mira);
      tela.pedir({ tipo: 'mirar', mira: this.mira });
    }
    return espera;
  }

  /** Entrega a ação escolhida neste aparelho. */
  private enviar(acao: Acao | undefined): void {
    const entregar = this.entregar;
    if (!acao || !entregar || !this.local) return;
    this.entregar = null;
    this.local = false;
    this.escolhida = null;
    this.deps.efeitos.toque();
    this.deps.cena.destacarCasas([]);
    this.deps.cena.destacarJogadores([]);
    this.deps.tela.pedir(null);
    entregar(acao);
  }

  private legal(serve: (a: Acao) => boolean): Acao | undefined {
    return this.local ? this.deps.motor.acoesLegais(this.estado).find(serve) : undefined;
  }

  private pedirJogada(): void {
    const legais = this.deps.motor.acoesLegais(this.estado).flatMap((a) => (a.tipo === 'usarCarta' ? [a] : []));
    const daEscolhida = legais.filter((a) => a.indice === this.escolhida);
    const alvos = [...new Set(daEscolhida.flatMap((a) => (a.alvo ? [a.alvo] : [])))];
    const valores = [...new Set(daEscolhida.flatMap((a) => (a.valor ? [a.valor] : [])))];
    this.deps.cena.destacarJogadores(alvos);
    this.deps.tela.pedir({
      tipo: 'jogar',
      cartas: this.estado.jogadores[this.estado.vez]!.cartas.map((_, indice) => ({
        indice,
        usavel: legais.some((a) => a.indice === indice),
      })),
      escolhida: this.escolhida,
      alvos,
      valores,
    });
  }

  /** Toque curto na ilha. Devolve se o toque fez algo. */
  tocar(x: number, y: number): boolean {
    if (!this.local) return false;
    const { cena } = this.deps;
    if (this.estado.fase === 'caminho') {
      const casa = cena.casaNoPonto(x, y);
      const acao = this.legal((a) => a.tipo === 'caminho' && a.casa === casa);
      this.enviar(acao);
      return !!acao;
    }
    if (this.estado.fase !== 'jogar') return false;
    if (this.escolhida !== null) {
      const cor = cena.jogadorNoPonto(x, y);
      const acao = this.legal((a) => a.tipo === 'usarCarta' && a.indice === this.escolhida && a.alvo === cor);
      this.enviar(cor ? acao : undefined);
      return !!(cor && acao);
    }
    if (!cena.tocouNoDado(x, y)) return false;
    this.lancarDado();
    return true;
  }

  lancarDado(): void {
    if (this.estado.fase === 'jogar') this.enviar(this.legal((a) => a.tipo === 'rolar'));
  }

  /** Escolhe a carta para ler e usar; tocar nela de novo desiste. */
  tocarCarta(indice: number): void {
    if (!this.local || this.estado.fase !== 'jogar') return;
    this.escolhida = this.escolhida === indice ? null : indice;
    this.deps.efeitos.toque();
    this.pedirJogada();
  }

  get cartaEscolhida(): boolean {
    return this.local && this.escolhida !== null;
  }

  largarCarta(): void {
    if (this.escolhida !== null) this.tocarCarta(this.escolhida);
  }

  /** Confirma uma carta que não pede alvo nem valor. */
  usarCarta(): void {
    this.enviar(
      this.legal((a) => a.tipo === 'usarCarta' && a.indice === this.escolhida && !a.alvo && a.valor === undefined),
    );
  }

  escolherAlvo(cor: Cor): void {
    this.enviar(this.legal((a) => a.tipo === 'usarCarta' && a.indice === this.escolhida && a.alvo === cor));
  }

  escolherValor(valor: number): void {
    this.enviar(this.legal((a) => a.tipo === 'usarCarta' && a.indice === this.escolhida && a.valor === valor));
  }

  escolherCaminho(casa: number): void {
    this.enviar(this.legal((a) => a.tipo === 'caminho' && a.casa === casa));
  }

  get mirando(): boolean {
    return this.local && this.estado.fase === 'mirar';
  }

  private ajustarMira(angulo: number, forca: number): void {
    if (!this.mirando) return;
    this.mira = {
      angulo: ((Math.round(angulo) % 360) + 360) % 360,
      forca: Math.min(100, Math.max(0, Math.round(forca))),
    };
    this.deps.cena.mostrarMira(this.mira);
    this.deps.tela.pedir({ tipo: 'mirar', mira: this.mira });
    if (Math.abs(this.mira.forca - this.forcaSoada) >= DEGRAU_DO_SOM) {
      this.forcaSoada = this.mira.forca;
      this.deps.efeitos.mira(this.mira.forca);
    }
  }

  /** Estilingue: puxar na tela ajusta ao vivo; soltar só deixa a mira parada. */
  arrastarMira(inicio: { x: number; y: number }, atual: { x: number; y: number }): void {
    if (!this.mirando) return;
    const { angulo, forca } = this.deps.cena.miraDoArrasto(inicio, atual);
    this.ajustarMira(angulo, forca);
  }

  girarMira(graus: number): void {
    this.ajustarMira(this.mira.angulo + graus, this.mira.forca);
  }

  definirForca(forca: number): void {
    this.ajustarMira(this.mira.angulo, forca);
  }

  lancarBola(): void {
    if (this.mirando) this.enviar({ tipo: 'lancar', ...this.mira });
  }

  private async animar(acao: Acao, eventos: Evento[], pessoaAqui: boolean): Promise<void> {
    const { cena, tela, efeitos } = this.deps;
    const contexto = { humano: pessoaAqui };
    /** Criada junto com a faixa: quem a dispensa durante a animação não espera depois. */
    let dispensada: Promise<void> | null = null;
    const mostrar = (faixa: Faixa | null) => {
      if (!faixa) return;
      dispensada = tela.dispensada();
      tela.explicar(faixa);
    };
    /** O resultado da bola de fogo, guardado até ela cair. */
    let daBola: Faixa | null = null;
    const aviso = {
      passo: () => efeitos.passo(),
      impacto: () => mostrar(daBola),
      evento: (e: Evento) => {
        const faixa = explicar(e, (cor) => this.participante(cor).nome, this.estado.regras);
        if (e.tipo === 'bolaDeFogo') {
          daBola = faixa;
          // o som corre no relógio real: o voo já vem no ritmo escolhido
          efeitos.evento(e, { ...contexto, duracaoMs: (VOO_NORMAL * cena.duracaoDoDado) / DADO_NORMAL });
          return;
        }
        // na vitória, vibra se quem venceu é uma pessoa
        efeitos.evento(e, e.tipo === 'venceu' ? { humano: this.participante(e.cor).tipo === 'humano' } : contexto);
        mostrar(faixa);
      },
    };
    const encenar = async (lista: Evento[]) => {
      if (lista.length) await cena.encenar(lista, this.estado, aviso);
    };
    if (acao.tipo === 'lancar') cena.sairDaMira();
    const i = eventos.findIndex((e) => e.tipo === 'rolou');
    const rolou = eventos[i];
    if (rolou?.tipo === 'rolou') {
      await encenar(eventos.slice(0, i));
      efeitos.evento(rolou, { ...contexto, duracaoMs: cena.duracaoDoDado });
      await cena.rolarDado(rolou.valores);
      tela.dados(rolou.valores);
    }
    await encenar(eventos.slice(i + 1));
    this.medirTensao();
    tela.atualizar(this.estado);
    if (dispensada) {
      await Promise.race([cena.esperar(PAUSA_DA_FAIXA), dispensada]);
      tela.explicar(null);
    }
  }
}
