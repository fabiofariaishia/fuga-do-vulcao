/** A camada HTML sobre o canvas. Textos vindos da configuração entram só como texto. */
import type { EstadoJogo } from '../engine/tipos';
import type { Cor, Participante } from '../shared/config';
import { NOME_COR, SIMBOLO_COR } from '../ui/cores';
import { exploradorSVG } from '../ui/desenhos';
import { desenho, h } from '../ui/dom';
import { CATALOGO_CARTAS, CATALOGO_CASAS } from '../ui/catalogo';
import type { Faixa } from './faixa';
import type { Pedido, TelaDaPartida } from './partida';
import { avisoDaLava, posicoes } from './placar';
import { criarTrava } from './trava';

/** O que os botões do painel pedem à partida. */
export interface Comandos {
  lancarDado(): void;
  tocarCarta(indice: number): void;
  usarCarta(): void;
  escolherAlvo(cor: Cor): void;
  escolherValor(valor: number): void;
  escolherCaminho(casa: number): void;
  girarMira(graus: number): void;
  definirForca(forca: number): void;
  lancarBola(): void;
}

export interface Janela {
  titulo: string;
  texto: string;
  /** Classificação, do primeiro ao último. */
  lista?: { cor: Cor; nome: string; posicao: number }[];
  principal: [string, () => void];
  outro: [string, () => void];
  /** Encosta o cartão embaixo, para a ilha continuar visível. */
  embaixo?: boolean;
}

const obter = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
/** Pontos de cada face, como posições numa grade 3x3. */
const FACES = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
const GIRO = 4;
/** Recorte do desenho do explorador que mostra rosto e chapéu. */
const CAIXA_DO_ROSTO = '9 3 30 30';

const face = (valor: number) =>
  h('span', { class: 'face' }, ...FACES[valor - 1]!.map((p) => h('span', { class: `pip p${p}` })));

/** Age no toque e repete enquanto o dedo segura. */
function repetir(botao: HTMLButtonElement, acao: () => void): void {
  let espera = 0;
  let repeticao = 0;
  const parar = () => {
    window.clearTimeout(espera);
    window.clearInterval(repeticao);
  };
  botao.addEventListener('pointerdown', () => {
    parar();
    acao();
    espera = window.setTimeout(() => (repeticao = window.setInterval(() => (botao.isConnected ? acao() : parar()), 70)), 350);
  });
  for (const fim of ['pointerup', 'pointerleave', 'pointercancel']) botao.addEventListener(fim, parar);
  botao.addEventListener('contextmenu', (e) => e.preventDefault());
  // teclado e leitor de tela chegam como clique sem ponteiro
  botao.addEventListener('click', (e) => e.detail === 0 && acao());
}

/**
 * Age ao levantar o dedo, sem depender do `click`: logo depois de um arrasto rápido
 * (o estilingue da mira), o navegador engole o `click` do toque seguinte.
 */
function aoSoltar(botao: HTMLButtonElement, acao: () => void): void {
  let apertado = false;
  botao.addEventListener('pointerdown', (e) => (apertado = e.button === 0));
  botao.addEventListener('pointercancel', () => (apertado = false));
  botao.addEventListener('pointerup', (e) => {
    const r = botao.getBoundingClientRect();
    const dentro = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (apertado && dentro) acao();
    apertado = false;
  });
  // teclado e leitor de tela chegam como clique sem ponteiro
  botao.addEventListener('click', (e) => e.detail === 0 && acao());
}

export class Hud implements TelaDaPartida {
  readonly botaoVista = obter<HTMLButtonElement>('vista');
  private cartoes = new Map<Cor, HTMLButtonElement>();
  private estado: EstadoJogo | null = null;
  private comandos: Comandos | null = null;
  private valores: number[] = [6];
  private avisoFixo = '';
  private aoDispensar: (() => void)[] = [];
  private trava = criarTrava();
  private mira: { forca: HTMLInputElement; numero: HTMLElement } | null = null;

  constructor(private participantes: Participante[]) {
    for (const p of participantes) {
      const cartao = h('button', { type: 'button', class: 'jogador', style: `--cor: var(--${p.cor})` });
      cartao.addEventListener('click', () => this.comandos?.escolherAlvo(p.cor));
      this.cartoes.set(p.cor, cartao);
      obter('jogadores').append(h('li', {}, cartao));
    }
    obter('faixa').addEventListener('click', () => {
      this.explicar(null);
      this.aoDispensar.splice(0).forEach((f) => f());
    });
  }

  ligar(comandos: Comandos): void {
    this.comandos = comandos;
  }

  /** Escolha que gasta a vez: não vale logo depois de o painel mudar (toque duplo). */
  private escolha(acao: () => void): () => void {
    return () => {
      if (this.trava.livre()) acao();
    };
  }

  private nome(cor: Cor): string {
    return this.participantes.find((p) => p.cor === cor)!.nome;
  }

  atualizar(estado: EstadoJogo): void {
    this.estado = estado;
    const lugares = posicoes(estado);
    const daVez = estado.jogadores[estado.vez]!.cor;
    for (const j of estado.jogadores) {
      const cartao = this.cartoes.get(j.cor)!;
      const p = this.participantes.find((q) => q.cor === j.cor)!;
      const marcas = (
        [
          [j.escudo, CATALOGO_CASAS.escudo, 'com escudo'],
          [j.preso, CATALOGO_CASAS.areiaMovedica, 'preso na areia'],
          [j.dadoDourado, CATALOGO_CASAS.dadoDourado, 'com dado dourado'],
        ] as const
      ).filter(([tem]) => tem);
      cartao.classList.toggle('vez', j.cor === daVez && estado.fase !== 'fim');
      cartao.classList.toggle('fora', j.eliminado);
      cartao.setAttribute(
        'aria-label',
        [
          `${p.nome}, ${NOME_COR[j.cor]}, ${lugares.get(j.cor)}º lugar`,
          j.eliminado ? 'fora da corrida' : '',
          ...marcas.map((m) => m[2]),
          j.cartas.length ? `cartas: ${j.cartas.map((c) => CATALOGO_CARTAS[c].nome).join(', ')}` : 'sem cartas',
        ].filter(Boolean).join(', '),
      );
      cartao.replaceChildren(
        h('span', { class: 'selo rosto', 'aria-hidden': 'true' },
          desenho(exploradorSVG(j.cor, p.aparencia, CAIXA_DO_ROSTO)),
          h('span', { class: 'simbolo' }, SIMBOLO_COR[j.cor]),
        ),
        h('span', { class: 'quem' },
          h('span', { class: 'nome' }, p.nome),
          h('span', { class: 'itens' },
            ...(j.eliminado
              ? [h('small', {}, 'saiu da corrida')]
              : [
                  ...j.cartas.map((c) => desenho(CATALOGO_CARTAS[c].icone(), 'desenho mini')),
                  ...marcas.map((m) => desenho(m[1].icone(), 'desenho mini marca')),
                  !j.cartas.length && !marcas.length && h('small', {}, p.tipo === 'maquina' ? 'robô' : 'sem cartas'),
                ]),
          ),
        ),
        h('span', { class: 'posicao', 'aria-hidden': 'true' }, `${lugares.get(j.cor)}º`),
      );
    }
    this.mostrarNoTopo(avisoDaLava(estado) || this.avisoFixo);
  }

  /** Fica no lugar do aviso da lava enquanto o vulcão não tiver o que dizer. */
  aviso(texto: string): void {
    this.avisoFixo = texto;
    this.mostrarNoTopo(texto);
  }

  private mostrarNoTopo(texto: string): void {
    const aviso = obter('lava');
    aviso.textContent = texto;
    aviso.hidden = !texto;
  }

  mensagem(texto: string): void {
    obter('mensagem').textContent = texto;
  }

  dados(valores: number[]): void {
    if (valores.length) this.valores = valores;
    obter('opcoes').querySelector('.faces')?.replaceChildren(...this.valores.map(face));
  }

  pedir(pedido: Pedido | null): void {
    for (const [cor, cartao] of this.cartoes) {
      cartao.classList.toggle('alvo', pedido?.tipo === 'jogar' && pedido.alvos.includes(cor));
    }
    const opcoes = obter('opcoes');
    // a mira só atualiza os valores: recriar quebraria o arrasto e o segurar
    if (pedido?.tipo === 'mirar' && this.mira) {
      this.mira.forca.value = String(pedido.mira.forca);
      this.mira.numero.textContent = `${pedido.mira.forca}`;
      return;
    }
    this.mira = null;
    this.trava.mudou();
    if (!pedido) opcoes.replaceChildren(this.dado(false));
    else if (pedido.tipo === 'jogar') opcoes.replaceChildren(...this.jogada(pedido));
    else if (pedido.tipo === 'caminho') {
      opcoes.replaceChildren(
        ...pedido.opcoes.map(({ casa, curto }) =>
          h('button', { type: 'button', class: `caminho ${curto ? 'curto' : 'longo'}`, onclick: this.escolha(() => this.comandos?.escolherCaminho(casa)) },
            h('b', {}, curto ? 'Atalho' : 'Trilha'),
            curto ? 'mais curto e perigoso' : 'mais longo e seguro'),
        ),
      );
    } else opcoes.replaceChildren(...this.controlesDaMira(pedido.mira.forca));
  }

  private dado(ligado: boolean): HTMLButtonElement {
    const botao = h(
      'button',
      { type: 'button', id: 'lancar', onclick: this.escolha(() => this.comandos?.lancarDado()) },
      h('span', { class: 'faces', 'aria-hidden': 'true' }, ...this.valores.map(face)),
      h('span', {}, ligado ? 'Lançar o dado' : 'Aguarde'),
    );
    botao.disabled = !ligado;
    // o CSS escolhe o fundo e a letra de cada cor, pelo contraste
    if (this.estado) botao.dataset.cor = this.estado.jogadores[this.estado.vez]!.cor;
    return botao;
  }

  private jogada(pedido: Extract<Pedido, { tipo: 'jogar' }>): HTMLElement[] {
    const cartas = this.estado!.jogadores[this.estado!.vez]!.cartas;
    const mao = h('div', { class: 'mao' },
      ...pedido.cartas.map(({ indice, usavel }) => {
        const item = CATALOGO_CARTAS[cartas[indice]!];
        return h('button', {
          type: 'button', class: usavel ? 'carta' : 'carta guardada', 'aria-pressed': String(pedido.escolhida === indice),
          onclick: () => this.comandos?.tocarCarta(indice),
        }, desenho(item.icone()), h('span', {}, item.nome));
      }),
    );
    if (pedido.escolhida === null) return pedido.cartas.length ? [mao, this.dado(true)] : [this.dado(true)];

    const item = CATALOGO_CARTAS[cartas[pedido.escolhida]!];
    const usavel = pedido.cartas[pedido.escolhida]!.usavel;
    const escolhas = pedido.alvos.length
      ? pedido.alvos.map((cor) =>
          h('button', { type: 'button', class: 'alvo-botao', style: `--cor: var(--${cor})`, onclick: this.escolha(() => this.comandos?.escolherAlvo(cor)) },
            `${SIMBOLO_COR[cor]} ${this.nome(cor)}`))
      : pedido.valores.length
        ? pedido.valores.map((v) =>
            h('button', { type: 'button', class: 'valor', 'aria-label': `Tirar ${v}`, onclick: this.escolha(() => this.comandos?.escolherValor(v)) }, face(v)))
        : usavel
          ? [h('button', { type: 'button', class: 'principal', onclick: this.escolha(() => this.comandos?.usarCarta()) }, 'Usar carta')]
          : [];
    const voltar = h('button', {
      type: 'button', class: 'secundario', onclick: () => this.comandos?.tocarCarta(pedido.escolhida!),
    }, 'Voltar');
    const gasta = this.estado!.usouCarta && cartas[pedido.escolhida] !== 'nemVem';
    const texto = gasta ? `${item.texto} Só uma carta por vez.` : pedido.alvos.length ? `${item.texto} Toque em quem.` : item.texto;
    return [mao, h('p', { class: 'explica' }, texto), h('div', { class: 'escolhas' }, ...escolhas, voltar)];
  }

  private controlesDaMira(forca: number): HTMLElement[] {
    const giro = (graus: number, rotulo: string, sinal: string) => {
      const botao = h('button', { type: 'button', class: 'girar', 'aria-label': rotulo }, sinal);
      repetir(botao, () => this.comandos?.girarMira(graus));
      return botao;
    };
    const numero = h('output', {}, `${forca}`);
    const controle = h('input', { type: 'range', min: 0, max: 100, value: forca, id: 'forca', 'aria-label': 'Força' });
    controle.addEventListener('input', () => this.comandos?.definirForca(Number(controle.value)));
    this.mira = { forca: controle, numero };
    const lancar = h('button', { type: 'button', class: 'principal grande' }, 'Lançar!');
    aoSoltar(lancar, this.escolha(() => this.comandos?.lancarBola()));
    return [
      h('label', { class: 'forca' }, h('span', {}, 'Força ', numero), controle),
      h('div', { class: 'mira-botoes' },
        giro(-GIRO, 'Girar a mira para a esquerda', '↺'),
        lancar,
        giro(GIRO, 'Girar a mira para a direita', '↻'),
      ),
    ];
  }

  explicar(faixa: Faixa | null): void {
    const el = obter('faixa');
    el.hidden = !faixa;
    if (!faixa) return;
    el.className = faixa.tom;
    el.replaceChildren(
      desenho(faixa.icone),
      h('span', {}, h('b', {}, faixa.titulo), h('span', {}, faixa.texto), h('small', {}, 'toque para continuar')),
    );
  }

  dispensada(): Promise<void> {
    return new Promise((resolver) => this.aoDispensar.push(resolver));
  }

  abrirJanela({ titulo, texto, lista, principal, outro, embaixo }: Janela): void {
    obter('janela-titulo').textContent = titulo;
    obter('janela-texto').textContent = texto;
    obter('janela-lista').replaceChildren(
      ...(lista ?? []).map((l) =>
        h('li', { style: `--cor: var(--${l.cor})` }, h('b', {}, `${l.posicao}º`), h('span', { class: 'selo' }, SIMBOLO_COR[l.cor]), l.nome)),
    );
    for (const [id, [rotulo, acao]] of [['janela-principal', principal], ['janela-outro', outro]] as const) {
      const botao = obter<HTMLButtonElement>(id);
      botao.textContent = rotulo;
      botao.onclick = acao;
    }
    const veu = obter('janela');
    veu.classList.toggle('baixo', !!embaixo);
    veu.hidden = false;
  }

  fecharJanela(): void {
    obter('janela').hidden = true;
  }

  /** Retângulo da tela que sobra para a ilha. */
  areaLivre(largura: number, altura: number) {
    const topo = obter('topo').getBoundingClientRect();
    const painel = obter('painel').getBoundingClientRect();
    const folga = 6;
    if (largura > altura) {
      const x = topo.right + folga;
      return { x, y: folga, largura: painel.left - folga - x, altura: altura - 2 * folga };
    }
    const y = topo.bottom + folga;
    return { x: folga, y, largura: largura - 2 * folga, altura: painel.top - folga - y };
  }
}
