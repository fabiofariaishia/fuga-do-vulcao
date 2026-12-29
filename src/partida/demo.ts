/**
 * SÓ EM DESENVOLVIMENTO (`jogo.html?demo=jogar|caminho|mirar|fim`): motor e cena falsos, mínimos,
 * para ver e testar a HUD sem as regras e sem o 3D. Não entra no app.
 */
import { pontoDeQueda } from '../engine/bola';
import type { Acao, EstadoJogo, Evento, Resultado } from '../engine/tipos';
import { BARCO, CASAS } from '../engine/trilha';
import type { Area } from '../scene/camera';
import type { AvisoDaCena, ContratoCena, Mira } from '../scene/contrato';
import { CORES, REGRAS_PADRAO, type ConfigPartida, type Cor } from '../shared/config';
import { HEX_COR, SIMBOLO_COR } from '../ui/cores';
import type { Abertura } from './abertura';
import type { Motor } from './partida';

const config: ConfigPartida = {
  participantes: [
    { cor: 'vermelho', nome: 'Marina', avatar: '🦊', tipo: 'humano' },
    { cor: 'verde', nome: 'Robô Verde', avatar: '🤖', tipo: 'maquina', nivel: 'medio' },
    { cor: 'amarelo', nome: 'Bernardo Lucas', avatar: '🐼', tipo: 'humano' },
    { cor: 'azul', nome: 'Robô Azul', avatar: '🤖', tipo: 'maquina', nivel: 'dificil' },
  ],
  regras: { ...REGRAS_PADRAO.aventura },
};

export function abrir(cena: string): Abertura {
  const casas = [14, 22, 30, 9];
  const estado: EstadoJogo = {
    regras: config.regras,
    jogadores: CORES.map((cor, i) => ({
      cor, casa: casas[i]!, cartas: [['botas', 'ima', 'dadoEscolhido'], ['banana'], [], ['nemVem', 'troca']][i] as never,
      escudo: i === 1, preso: i === 2, tentativas: 0, perdeVez: 0, dadoDourado: i === 0, protegido: false, eliminado: false,
    })),
    vez: 0,
    fase: cena === 'caminho' ? 'caminho' : cena === 'mirar' ? 'mirar' : cena === 'fim' ? 'fim' : 'jogar',
    passosRestantes: 2, depoisDaMira: 'passar', depoisDoCaminho: 'passar', usouCarta: false, valorEscolhido: null, dados: [4],
    rodada: 2, rodadaDaLava: 4, lava: -1, desmoronadas: [], bananas: [], semente: 1,
    vencedor: cena === 'fim' ? 'vermelho' : null, lancamentos: 9,
  };
  return { config, estado, recusada: false, retomada: true };
}

const proximaVez = (e: EstadoJogo) => (e.vez + 1) % e.jogadores.length;

export const motor: Motor = {
  acoesLegais(e) {
    const eu = e.jogadores[e.vez]!;
    if (e.fase === 'caminho') return CASAS[14]!.proximas.map((casa) => ({ tipo: 'caminho', casa }));
    if (e.fase !== 'jogar') return [];
    const outros = e.jogadores.filter((j) => j !== eu).map((j) => j.cor);
    const cartas = eu.cartas.flatMap((c, indice): Acao[] => {
      if (e.usouCarta || c === 'nemVem') return [];
      if (c === 'ima' || c === 'troca') return outros.map((alvo) => ({ tipo: 'usarCarta', indice, alvo }));
      if (c === 'dadoEscolhido') return [1, 2, 3, 4, 5, 6].map((valor) => ({ tipo: 'usarCarta', indice, valor }));
      return [{ tipo: 'usarCarta', indice }];
    });
    return [{ tipo: 'rolar' }, ...cartas];
  },
  aplicar(e, acao): Resultado {
    const jogadores = e.jogadores.map((j) => ({ ...j, cartas: [...j.cartas] }));
    const eu = jogadores[e.vez]!;
    const estado: EstadoJogo = { ...e, jogadores, semente: e.semente + 1 };
    const eventos: Evento[] = [];
    if (acao.tipo === 'usarCarta') {
      const carta = eu.cartas.splice(acao.indice, 1)[0]!;
      eventos.push({ tipo: 'usouCarta', cor: eu.cor, carta, alvo: acao.alvo });
      estado.usouCarta = true;
      if (carta === 'bolaDeFogo') estado.fase = 'mirar';
    } else if (acao.tipo === 'lancar') {
      eventos.push({ tipo: 'bolaDeFogo', cor: eu.cor, angulo: acao.angulo, forca: acao.forca, impacto: pontoDeQueda(acao.angulo, acao.forca), atingidos: [] });
      Object.assign(estado, { fase: 'jogar', vez: proximaVez(e), usouCarta: false });
    } else {
      const valor = 1 + (e.semente % 6);
      if (acao.tipo === 'rolar') eventos.push({ tipo: 'rolou', cor: eu.cor, valores: [valor] });
      const de = eu.casa;
      eu.casa = acao.tipo === 'caminho' ? acao.casa : Math.min(BARCO, CASAS[de]!.proximas[0] !== undefined ? de + valor : de);
      eventos.push({ tipo: 'moveu', cor: eu.cor, de, para: eu.casa, caminho: [eu.casa], andando: true, motivo: 'dado' });
      const efeito = CASAS[eu.casa]!.tipo;
      eventos.push({ tipo: 'caiu', cor: eu.cor, casa: eu.casa, efeito });
      if (eu.casa === BARCO) Object.assign(estado, { fase: 'fim', vencedor: eu.cor });
      else if (efeito === 'vulcao') estado.fase = 'mirar';
      else Object.assign(estado, { fase: 'jogar', vez: proximaVez(e), usouCarta: false });
      estado.dados = [valor];
    }
    return { estado, eventos };
  },
};

export function robo(e: EstadoJogo): Acao {
  if (e.fase === 'mirar') return { tipo: 'lancar', angulo: (e.semente * 47) % 360, forca: 60 };
  return motor.acoesLegais(e)[0]!;
}

/** Desenha a trilha em 2D na área livre, só para conferir que a HUD não a cobre. */
export class CenaFalsa implements ContratoCena {
  private area: Area = { x: 0, y: 0, largura: 1, altura: 1 };
  private casas: number[] = [];
  private cores: Cor[] = [];
  private mira: Mira | null = null;
  private parada: Promise<void> = Promise.resolve();
  private seguir = () => {};
  readonly vistaAlterada = false;
  readonly duracaoDoDado = 850;
  aoMudarVista = () => {};

  constructor(private canvas: HTMLCanvasElement, private estado: EstadoJogo) {}

  private get escala() {
    return Math.min(this.area.largura, this.area.altura) / 23;
  }
  private ponto(x: number, z: number) {
    return { x: this.area.x + this.area.largura / 2 + x * this.escala, y: this.area.y + this.area.altura / 2 + z * this.escala };
  }

  redesenhar(): void {
    const c = this.canvas.getContext('2d')!;
    const bolinha = (x: number, z: number, r: number, cor: string) => {
      const p = this.ponto(x, z);
      c.fillStyle = cor;
      c.beginPath();
      c.arc(p.x, p.y, r * this.escala, 0, 7);
      c.fill();
    };
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    bolinha(0, 0, 11.4, '#3f8f4a');
    bolinha(0, 0, 3, '#7a4a30');
    bolinha(0, 0, 1.2, '#ff6b1a');
    for (const casa of CASAS) {
      bolinha(casa.x, casa.z, this.casas.includes(casa.id) ? 0.85 : 0.5, this.casas.includes(casa.id) ? '#ffc21a' : '#e6cfa3');
    }
    for (const j of this.estado.jogadores) {
      const { x, z } = CASAS[j.casa]!;
      if (this.cores.includes(j.cor)) bolinha(x, z, 1.1, '#ffc21a');
      bolinha(x, z, 0.75, HEX_COR[j.cor]);
      const p = this.ponto(x, z);
      c.fillStyle = '#fff';
      c.font = `${this.escala}px sans-serif`;
      c.textAlign = 'center';
      c.fillText(SIMBOLO_COR[j.cor], p.x, p.y + this.escala * 0.35);
    }
    if (this.mira) {
      const alvo = pontoDeQueda(this.mira.angulo, this.mira.forca);
      bolinha(alvo.x, alvo.z, 1.4, 'rgb(255 80 20 / 65%)');
    }
  }

  redimensionar(largura: number, altura: number, area: Area): void {
    Object.assign(this.canvas, { width: largura, height: altura });
    this.area = area;
    this.redesenhar();
  }
  orbitar(): void {}
  pincar(): void {}
  async vistaPadrao(): Promise<void> {}
  pausar(): void {
    this.parada = new Promise((r) => (this.seguir = r));
  }
  continuar(): void {
    this.seguir();
  }
  definirRitmo(): void {}
  async esperar(ms: number): Promise<void> {
    await new Promise((r) => setTimeout(r, ms));
    await this.parada;
  }
  posicionar(estado: EstadoJogo): void {
    this.estado = estado;
    this.redesenhar();
  }
  async levarDado(): Promise<void> {}
  async rolarDado(): Promise<void> {
    await this.esperar(this.duracaoDoDado);
  }
  tocouNoDado(x: number, y: number): boolean {
    const centro = this.ponto(0, 0);
    return Math.hypot(x - centro.x, y - centro.y) < 3 * this.escala;
  }
  destacarCasas(ids: number[]): void {
    this.casas = ids;
    this.redesenhar();
  }
  destacarJogadores(cores: Cor[]): void {
    this.cores = cores;
    this.redesenhar();
  }
  private perto(x: number, y: number, casa: number) {
    const p = this.ponto(CASAS[casa]!.x, CASAS[casa]!.z);
    return Math.hypot(x - p.x, y - p.y) < Math.max(24, this.escala);
  }
  casaNoPonto(x: number, y: number): number | null {
    return this.casas.find((id) => this.perto(x, y, id)) ?? null;
  }
  jogadorNoPonto(x: number, y: number): Cor | null {
    return this.estado.jogadores.find((j) => this.perto(x, y, j.casa))?.cor ?? null;
  }
  async entrarNaMira(): Promise<void> {}
  mostrarMira(mira: Mira): void {
    this.mira = mira;
    this.redesenhar();
  }
  miraDoArrasto(inicio: { x: number; y: number }, atual: { x: number; y: number }): Mira {
    const dx = inicio.x - atual.x;
    const dy = inicio.y - atual.y;
    return { angulo: (Math.atan2(dy, dx) * 180) / Math.PI, forca: Math.hypot(dx, dy) / 2 };
  }
  sairDaMira(): void {
    this.mira = null;
    this.redesenhar();
  }
  async encenar(eventos: Evento[], estado: EstadoJogo, aviso: AvisoDaCena): Promise<void> {
    this.estado = estado;
    for (const e of eventos) {
      if (e.tipo === 'moveu') aviso.passo();
      aviso.evento(e);
      this.redesenhar();
      await this.esperar(350);
    }
  }
  async comemorar(): Promise<void> {
    await this.esperar(300);
  }
}
