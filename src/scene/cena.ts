/** A cena 3D da ilha: desenha o estado do motor e anima os eventos. Não decide nada do jogo. */
import {
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PMREMGenerator,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { pontoDeQueda } from '../engine/bola';
import type { EstadoJogo, Evento, Motivo } from '../engine/tipos';
import { CASAS } from '../engine/trilha';
import { APARENCIA_PADRAO, type Aparencia, type Cor } from '../shared/config';
import type { Ajustes } from '../ui/armazenamento';
import { materialDoExplorador, montarExplorador } from './boneco';
import { CameraDoJogo, type Area } from './camera';
import { criarLava } from './lava';
import { montarCasas, type MalhaDasCasas } from './casas';
import type { AvisoDaCena, ContratoCena, Mira } from './contrato';
import { criarDado, LADO_DO_DADO } from './dado3d';
import * as Enfeites from './enfeites';
import {
  arrumar, casasCobertas, CRATERA, faceParaCima, LUGAR_DO_BARCO, LUGAR_DO_DADO, miraNaTela, ORDEM_DA_LAVA, pontoDoArco,
  quaternionDaFace, TOPO_DA_CASA,
} from './geometria';
import { criarIlha, criarMar } from './ilha';
import { corDoJogador } from './materiais';
import { Particulas, type Receita } from './particulas';
import { Aneis, ALTURA_DO_EXPLORADOR, Exploradores, Setas, type Marca, type Visual } from './pecas';
import { FATOR_VELOCIDADE, Relogio } from './ritmo';
import { encenarJogada, type Moveu } from './roteiro';
import { maisPerto } from './toque';
import type { Movimento, Ponto } from './vista';

const PIXELS_MAXIMOS = 2_600_000;
const CIMA = new Vector3(0, 1, 0);
const DURACAO_DO_DADO = 850;
const DURACAO_DO_TIRO = 1000;
/** Deslocamento máximo da câmera num tremor, em unidades do chão. */
const TREMOR = 0.22;
const BRANCO = new Color('#ffffff');
const AREIA = new Color('#d9b366');
const POEIRA = new Color('#b9a076');
const FOGO = new Color('#ff8c14');
const OURO = new Color('#ffc21a');
const AZUL = new Color('#4cc8ff');
const ROCHA = new Color('#8a6f66');
const LUZ_AMBIENTE = 2.1;

const suave = (t: number) => t * t * (3 - 2 * t);

/** Como o explorador se desloca, por motivo, quando não vai andando. */
const VOOS: Readonly<Partial<Record<Motivo, { duracao: number; altura: number; voltas: number; tombo: number }>>> = {
  catapulta: { duracao: 950, altura: 5, voltas: 0, tombo: 2 },
  cipo: { duracao: 1000, altura: 2, voltas: 0, tombo: 0 },
  bolaDeFogo: { duracao: 800, altura: 3.5, voltas: 1, tombo: 2 },
  troca: { duracao: 900, altura: 3, voltas: 1, tombo: 0 },
  redemoinho: { duracao: 1100, altura: 2.5, voltas: 3, tombo: 0 },
  vento: { duracao: 800, altura: 1.4, voltas: 1, tombo: 0 },
  terremoto: { duracao: 700, altura: 1, voltas: 0, tombo: 1 },
  buraco: { duracao: 900, altura: 1.5, voltas: 2, tombo: 0 },
  ima: { duracao: 700, altura: 0.5, voltas: 0, tombo: -1 },
  banana: { duracao: 700, altura: 0.6, voltas: 2, tombo: 1 },
  lava: { duracao: 700, altura: 2.2, voltas: 0, tombo: 0 },
};
const VOO_PADRAO = { duracao: 700, altura: 2, voltas: 0, tombo: 0 };

interface Boneco {
  cor: Cor;
  casa: number;
  eliminado: boolean;
  preso: boolean;
  escudo: boolean;
}

export class Cena implements ContratoCena {
  private renderer: WebGLRenderer;
  private cena = new Scene();
  private camera = new CameraDoJogo();
  private relogio = new Relogio();
  private particulas = new Particulas();
  private ambiente = new HemisphereLight(0xfff6e4, 0x3f7a8c, LUZ_AMBIENTE);
  private bonecos: Boneco[];
  private exploradores: Exploradores;
  private aneis = new Aneis();
  private setas = new Setas();
  private dados: Mesh[];
  private lava = criarLava();
  private casas: MalhaDasCasas;
  private malhaDasCasas: Mesh;
  private desmoronadas = new Set<number>();
  private bananas = new Set<number>();
  private barco = Enfeites.criarBarco();
  private fumaca = Enfeites.criarFumaca();
  private cascas = Enfeites.criarBananas();
  private escudos = Enfeites.criarEscudos();
  private macaco = Enfeites.criarMacaco();
  private carta = Enfeites.criarCarta();
  private bolha = Enfeites.criarBolha();
  private bolaDeFogo = Enfeites.criarBolaDeFogo();
  private cipo = Enfeites.criarCipo();
  private mira = Enfeites.criarMira();
  /** Há uma mira aberta: com ajuda ou não. */
  private assistida: boolean | null = null;
  private vez: Cor;
  private casasTocaveis: number[] = [];
  private tocaveis: Cor[] = [];
  private reduzido = false;
  private tremor = 0;
  /** Muda a cada gesto, para uma transição de vista em andamento desistir. */
  private vezDaVista = 0;
  /** A vista mudou (zoom, deslocamento ou giro): a HUD mostra ou esconde o botão. */
  aoMudarVista: () => void = () => {};
  private quadro = 0;
  private anterior = 0;
  private ultimoDesenho = 0;
  private sujo = true;
  private corDoDado: Cor | null = null;
  /** O dado só pula quando a vez muda de fato. */
  private ultimoLevado: Cor | null = null;
  private largura = 1;
  private altura = 1;

  constructor(
    private canvas: HTMLCanvasElement,
    estado: EstadoJogo,
    /** Roupa de cada um; quem faltar usa `APARENCIA_PADRAO`. */
    aparencias: Partial<Record<Cor, Aparencia>> = {},
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor('#0f87b3');
    // o cenário não se mexe: a sombra é calculada uma vez e refeita só quando algo desmorona
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    const gerador = new PMREMGenerator(this.renderer);
    const reflexo = gerador.fromScene(new RoomEnvironment(), 0.04).texture;
    gerador.dispose();

    const sol = new DirectionalLight(0xfff0d2, 1.9);
    sol.position.set(-11, 20, 9);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    sol.shadow.radius = 3;
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.03;
    const s = sol.shadow.camera;
    [s.left, s.right, s.top, s.bottom, s.near, s.far] = [-16, 16, 16, -16, 6, 50];
    this.cena.add(this.ambiente, sol);

    this.vez = estado.jogadores[estado.vez]!.cor;
    this.bonecos = estado.jogadores.map((j) => ({ cor: j.cor, casa: j.casa, eliminado: j.eliminado, preso: j.preso, escudo: j.escudo }));
    this.exploradores = new Exploradores(
      this.bonecos.map((b) => montarExplorador(b.cor, aparencias[b.cor] ?? APARENCIA_PADRAO)),
      materialDoExplorador(reflexo),
    );
    this.dados = [criarDado(), criarDado()];
    for (const d of this.dados) {
      d.castShadow = false;
      const material = d.material as MeshStandardMaterial;
      material.envMap = reflexo;
      material.envMapIntensity = 0.5;
      d.quaternion.copy(quaternionDaFace(6)).premultiply(new Quaternion().setFromAxisAngle(CIMA, 0.4));
    }
    this.dados[1]!.visible = false;

    this.casas = montarCasas(this.desmoronadas);
    this.malhaDasCasas = new Mesh(this.casas.geometria, new MeshLambertMaterial({ vertexColors: true }));
    this.malhaDasCasas.castShadow = true;
    this.malhaDasCasas.receiveShadow = true;

    this.cena.add(
      criarMar(), criarIlha(), this.malhaDasCasas, this.lava.malha, ...this.exploradores.malhas,
      this.aneis.malha, this.setas.malha, ...this.dados, this.barco, this.fumaca.malha, this.cascas, this.escudos,
      this.macaco, this.carta, this.bolha, this.bolaDeFogo, this.cipo.malha, this.mira.grupo, this.particulas.malha,
    );

    this.posicionar(estado);
    this.ultimoLevado = this.vez;
    canvas.addEventListener('webglcontextrestored', () => {
      this.renderer.shadowMap.needsUpdate = true;
      this.redesenhar();
    });
  }

  /** Para a página de demonstração conferir o custo do quadro. */
  get chamadasDeDesenho(): number {
    return this.renderer.info.render.calls;
  }

  // ---------- vista e ritmo ----------

  redimensionar(largura: number, altura: number, areaLivre: Area): void {
    this.largura = largura;
    this.altura = altura;
    const limite = Math.sqrt(PIXELS_MAXIMOS / (largura * altura));
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, limite));
    this.renderer.setSize(largura, altura, false);
    this.vezDaVista++;
    this.camera.ajustar(largura, altura, areaLivre);
    this.redesenhar();
    this.aoMudarVista();
  }

  orbitar(dx: number, dy: number): void {
    this.vezDaVista++;
    this.camera.orbitar(dx, dy);
    this.redesenhar();
    this.aoMudarVista();
  }

  /** Pinça ou roda do mouse, com o foco em px da página. `comecou`: primeiro passo do gesto. */
  pincar({ foco, fator, dx, dy }: Movimento, comecou = true): void {
    this.vezDaVista++;
    this.camera.pincar({ foco: this.local(foco.x, foco.y), fator, dx, dy }, comecou);
    this.redesenhar();
    this.aoMudarVista();
  }

  get vistaAlterada(): boolean {
    return this.camera.alterada;
  }

  /** Volta ao enquadramento padrão, com animação curta (direto ao reduzir movimento). */
  vistaPadrao(): Promise<void> {
    if (!this.camera.alterada) return Promise.resolve();
    const quadro = this.camera.transicaoAoPadrao();
    const minha = ++this.vezDaVista;
    const passo = (k: number) => {
      if (minha !== this.vezDaVista) return;
      quadro(k);
      this.aoMudarVista();
    };
    if (this.reduzido) {
      passo(1);
      this.redesenhar();
      return Promise.resolve();
    }
    return this.animar(220, (t) => passo(suave(t)));
  }

  /** Com zoom, a ação não pode acontecer fora da vista. */
  private garantirNaVista(pontos: Vector3[]): Promise<void> {
    if (this.camera.zoom <= 1.001 || pontos.every((p) => this.camera.naAreaLivre(this.naTela(p)))) return Promise.resolve();
    return this.vistaPadrao();
  }

  redesenhar(): void {
    this.sujo = true;
    this.agendar();
  }

  /** Espera medida em tempo de tela: para junto com o app em segundo plano. */
  esperar(ms: number): Promise<void> {
    return this.animar(ms, () => {}, false);
  }

  private animar(duracao: number, passo: (t: number) => void, desenha = true): Promise<void> {
    const fim = this.relogio.animar(duracao, passo, desenha);
    this.agendar();
    return fim;
  }

  private agendar(): void {
    // pausada, só o redesenho (tela redimensionada) gasta um quadro
    if (!this.quadro && (!this.relogio.parado || this.sujo)) {
      this.anterior = performance.now();
      this.quadro = requestAnimationFrame(this.rodar);
    }
  }

  /** Congela animações e esperas, até `continuar()`. */
  pausar(): void {
    this.relogio.parado = true;
  }

  continuar(): void {
    this.relogio.parado = false;
    // o tempo parado não conta
    this.anterior = performance.now();
    this.agendar();
  }

  definirRitmo({ velocidade, reduzirMovimento }: Pick<Ajustes, 'velocidade' | 'reduzirMovimento'>): void {
    this.relogio.fator = FATOR_VELOCIDADE[velocidade];
    this.reduzido = reduzirMovimento;
    this.particulas.desligadas = reduzirMovimento;
    if (reduzirMovimento) this.particulas.limpar();
  }

  private get amplitude(): number {
    return this.reduzido ? 0.3 : 1;
  }

  /** Tempo real da rolagem, para o som acompanhar os quiques. */
  get duracaoDoDado(): number {
    return DURACAO_DO_DADO * this.relogio.fator;
  }

  private rodar = (agora: number): void => {
    const delta = this.relogio.parado ? 0 : Math.min(100, Math.max(0, agora - this.anterior));
    this.anterior = agora;
    // vida ambiente (fumaça e barco) só enquanto já há animação
    const animando = this.relogio.ativo;
    const passo = this.relogio.avancar(delta);
    let desenhar = this.sujo || passo.desenhar;
    // o pulso do destaque basta a 30 quadros por segundo
    if (this.aneis.pulsando && agora - this.ultimoDesenho >= 32) desenhar = true;
    if (this.particulas.ativas) {
      this.particulas.avancar(delta);
      desenhar = true;
    }
    if (desenhar) {
      if (animando && !this.reduzido) {
        this.fumaca.avancar(delta);
        this.barco.rotation.z = Math.sin(agora / 520) * 0.04;
      }
      this.aneis.pulsar(agora);
      const camera = this.camera.camera;
      // o rosto acompanha o giro da vista
      this.exploradores.atualizar(Math.atan2(camera.position.x, camera.position.z));
      camera.position.x += this.tremor;
      camera.updateMatrixWorld();
      this.renderer.render(this.cena, camera);
      camera.position.x -= this.tremor;
      camera.updateMatrixWorld();
      this.ultimoDesenho = agora;
      this.sujo = false;
    }
    const ativa = this.relogio.ativo || this.aneis.pulsando || this.particulas.ativas;
    this.quadro = ativa && !this.relogio.parado ? requestAnimationFrame(this.rodar) : 0;
    passo.terminadas.forEach((fim) => fim());
  };

  // ---------- estado ----------

  private boneco(cor: Cor): Boneco {
    return this.bonecos.find((b) => b.cor === cor)!;
  }

  private visual(cor: Cor): Visual {
    return this.exploradores.visuais[this.bonecos.findIndex((b) => b.cor === cor)]!;
  }

  private topoDe(cor: Cor): Vector3 {
    const v = this.visual(cor);
    return v.posicao.clone().setY(v.posicao.y + ALTURA_DO_EXPLORADOR * v.escala);
  }

  private chaoDa(casa: number): Vector3 {
    const c = CASAS[casa]!;
    return new Vector3(c.x, TOPO_DA_CASA, c.z);
  }

  /** Onde cada explorador deve ficar, com quem está preso afundado na areia. */
  private alvos() {
    return arrumar(this.bonecos).map((l, i) => ({
      posicao: new Vector3(l.x, l.y - (this.bonecos[i]!.preso ? 0.75 * l.escala : 0), l.z),
      escala: l.escala,
      chao: l.y,
    }));
  }

  private assentar(): void {
    this.alvos().forEach((alvo, i) => {
      const v = this.exploradores.visuais[i]!;
      v.posicao.copy(alvo.posicao);
      Object.assign(v, { escala: alvo.escala, chao: alvo.chao, achatamento: 1, giro: 0, tombo: 0 });
    });
  }

  /** Leva todos à arrumação atual; quem está em `voos` vai pelo alto. */
  private deslocar(
    duracao: number,
    voos: ReadonlyMap<Cor, { altura: number; voltas: number; tombo: number }> = new Map(),
    aCadaPasso?: (t: number) => void,
  ): Promise<void> {
    const alvos = this.alvos();
    const inicio = this.exploradores.visuais.map((v) => ({ posicao: v.posicao.clone(), escala: v.escala, chao: v.chao }));
    return this.animar(duracao, (t) => {
      this.exploradores.visuais.forEach((v, i) => {
        const voo = voos.get(this.bonecos[i]!.cor);
        const de = inicio[i]!;
        const para = alvos[i]!;
        const k = voo ? t : suave(t);
        v.escala = de.escala + (para.escala - de.escala) * k;
        v.chao = de.chao + (para.chao - de.chao) * k;
        v.posicao.copy(pontoDoArco(de.posicao, para.posicao, voo ? voo.altura * this.amplitude : 0, k));
        if (!voo) return;
        v.giro = t < 1 && !this.reduzido ? voo.voltas * Math.PI * 2 * suave(t) : 0;
        v.tombo = t < 1 && !this.reduzido ? Math.sin(Math.PI * t) * voo.tombo * 0.7 : 0;
        // estica no ar e achata ao pousar
        v.achatamento = t < 1 ? 1 + 0.14 * Math.sin(Math.PI * t) - (t > 0.82 ? 0.2 * Math.sin(((t - 0.82) / 0.18) * Math.PI) : 0) : 1;
      });
      aCadaPasso?.(t);
    });
  }

  private atualizarEnfeites(): void {
    Enfeites.espalhar(this.cascas, [...this.bananas].map((c) => this.chaoDa(c).add(new Vector3(0.22, 0, 0.18))));
    Enfeites.espalhar(
      this.escudos,
      this.bonecos.flatMap((b) => {
        const v = this.visual(b.cor);
        return b.escudo && !b.eliminado ? [new Vector3(v.posicao.x + 0.55 * v.escala, v.posicao.y + 0.8 * v.escala, v.posicao.z + 0.35)] : [];
      }),
    );
  }

  private atualizarMarcas(): void {
    const marcas: Marca[] = [];
    const setas: Marca[] = [];
    const vez = this.boneco(this.vez);
    const tinta = corDoJogador(this.vez);
    // a vez de quem joga: anel na cor dele, seta por cima e a borda da bandeja do dado
    if (this.corDoDado) {
      marcas.push({ posicao: new Vector3(LUGAR_DO_DADO.x, 0.2, LUGAR_DO_DADO.z), escala: 2.5, cor: corDoJogador(this.corDoDado) });
    }
    // um disco da cor sob cada um, para o olho achar os exploradores antes dos enfeites
    for (const b of this.bonecos.filter((o) => !o.eliminado)) {
      const v = this.visual(b.cor);
      marcas.push({ posicao: v.posicao.clone().setY(v.chao + 0.03), escala: v.escala * 0.95, cor: corDoJogador(b.cor) });
    }
    if (!vez.eliminado) {
      const v = this.visual(this.vez);
      // quem joga ganha um segundo anel, claro, por fora
      marcas.push({ posicao: v.posicao.clone().setY(v.chao + 0.04), escala: v.escala * 1.25, cor: BRANCO });
      setas.push({ posicao: this.topoDe(this.vez).add(new Vector3(0, 0.12, 0)), escala: 0.9, cor: tinta });
    }
    for (const id of this.casasTocaveis) {
      marcas.push({ posicao: this.chaoDa(id).setY(TOPO_DA_CASA + 0.08), escala: 1.3, cor: BRANCO, pulsa: true });
    }
    for (const cor of this.tocaveis) {
      const v = this.visual(cor);
      marcas.push({ posicao: v.posicao.clone().setY(v.chao + 0.09), escala: v.escala * 1.3, cor: BRANCO, pulsa: true });
      if (cor !== this.vez) setas.push({ posicao: this.topoDe(cor).add(new Vector3(0, 0.12, 0)), escala: 0.9, cor: corDoJogador(cor) });
    }
    this.aneis.definir(marcas);
    this.setas.definir(setas);
  }

  private refazerCasas(): void {
    this.casas.geometria.dispose();
    this.casas = montarCasas(this.desmoronadas);
    this.malhaDasCasas.geometry = this.casas.geometria;
    this.renderer.shadowMap.needsUpdate = true;
  }

  private copiar(estado: EstadoJogo): void {
    this.bonecos.forEach((b) => {
      const j = estado.jogadores.find((o) => o.cor === b.cor)!;
      Object.assign(b, { casa: j.casa, eliminado: j.eliminado, preso: j.preso, escudo: j.escudo });
    });
    this.vez = estado.jogadores[estado.vez]!.cor;
    this.bananas = new Set(estado.bananas);
    if (estado.desmoronadas.join() !== [...this.desmoronadas].join()) {
      this.desmoronadas = new Set(estado.desmoronadas);
      this.refazerCasas();
    }
    this.lava.cobrir(estado.lava);
  }

  posicionar(estado: EstadoJogo): void {
    this.copiar(estado);
    this.arrematar(estado);
  }

  /** O que `posicionar` e o fim de `encenar` deixam na tela: tem de ser a mesma coisa. */
  private arrematar(estado: EstadoJogo): void {
    this.casasTocaveis = [];
    this.tocaveis = [];
    this.assentar();
    if (estado.fase !== 'fim') this.barco.position.set(LUGAR_DO_BARCO.x, -0.25, LUGAR_DO_BARCO.z);
    for (const o of [this.macaco, this.carta, this.bolha, this.bolaDeFogo, this.cipo.malha]) o.visible = false;
    this.corDoDado = this.vez;
    this.porDadosNaBandeja(estado.dados.length > 1 ? 2 : 1);
    estado.dados.slice(0, 2).forEach((valor, i) => {
      const d = this.dados[i]!;
      if (faceParaCima(d.quaternion) !== valor) d.quaternion.copy(quaternionDaFace(valor));
    });
    this.atualizarEnfeites();
    this.atualizarMarcas();
    this.redesenhar();
  }

  // ---------- dado ----------

  private lugarDoDado(i: number, total: number): Vector3 {
    const lado = total > 1 ? (i ? 0.72 : -0.72) : 0;
    return new Vector3(LUGAR_DO_DADO.x + lado, 0.04 + LADO_DO_DADO / 2, LUGAR_DO_DADO.z - lado * 0.4);
  }

  private porDadosNaBandeja(total: number): void {
    this.dados.forEach((d, i) => {
      d.visible = i < total;
      d.position.copy(this.lugarDoDado(i, total));
      d.scale.setScalar(total > 1 ? 0.95 : 1.15);
    });
  }

  /** Passa a vez: o dado dá um pulinho e a bandeja e o anel mudam de cor. */
  async levarDado(cor: Cor): Promise<void> {
    if (cor === this.ultimoLevado) return;
    this.ultimoLevado = this.corDoDado = this.vez = cor;
    this.porDadosNaBandeja(1);
    this.atualizarMarcas();
    const d = this.dados[0]!;
    const repouso = d.position.clone();
    await this.garantirNaVista([repouso]);
    await this.animar(320, (t) => {
      d.position.y = repouso.y + Math.sin(Math.PI * t) * 2 * this.amplitude;
    });
  }

  /** Rola um ou dois dados e para nas faces que o motor sorteou. */
  async rolarDado(valores: number[]): Promise<void> {
    const total = Math.min(2, valores.length);
    this.porDadosNaBandeja(total);
    await this.garantirNaVista([this.dados[0]!.position]);
    const rolagens = valores.slice(0, total).map((valor, i) => {
      // o giro final e o eixo são só visuais: o valor já está decidido
      const alvo = quaternionDaFace(valor).premultiply(new Quaternion().setFromAxisAngle(CIMA, (Math.random() - 0.5) * 0.9));
      const eixo = new Vector3(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5).normalize();
      return { d: this.dados[i]!, alvo, eixo, repouso: this.dados[i]!.position.clone() };
    });
    const extra = new Quaternion();
    const giros = this.reduzido ? 2 : 6;
    // o quique toca o chão em 0,4 e em 0,8
    const toques = [0.4, 0.8];
    await this.animar(DURACAO_DO_DADO, (t) => {
      const resta = (1 - t) ** 2.2;
      const quique = Math.abs(Math.sin(t * Math.PI * 2.5)) * (1 - t) * (t < 0.4 ? 3.4 : 2);
      for (const r of rolagens) {
        extra.setFromAxisAngle(r.eixo, resta * Math.PI * giros);
        r.d.quaternion.copy(r.alvo).premultiply(extra);
        r.d.position.y = r.repouso.y + quique * this.amplitude;
      }
      while (toques.length && t >= toques[0]!) {
        toques.shift();
        rolagens.forEach((r) => this.particulas.emitir('poeira', r.repouso.clone().setY(0.35), AREIA));
      }
    });
    rolagens.forEach((r) => r.d.quaternion.copy(r.alvo));
    this.redesenhar();
  }

  // ---------- toque e destaques ----------

  private naTela(ponto: Vector3): { x: number; y: number } {
    const p = ponto.clone().project(this.camera.camera);
    return { x: ((p.x + 1) / 2) * this.largura, y: ((1 - p.y) / 2) * this.altura };
  }

  /** Tamanho aproximado de uma casa em pixels, para definir a folga do toque. */
  private casaEmPixels(): number {
    return Math.abs(this.naTela(new Vector3(0.65, 0, 0)).x - this.naTela(new Vector3(-0.65, 0, 0)).x);
  }

  private local(x: number, y: number): Ponto {
    const retangulo = this.canvas.getBoundingClientRect();
    return { x: x - retangulo.left, y: y - retangulo.top };
  }

  tocouNoDado(x: number, y: number): boolean {
    const toque = this.local(x, y);
    const alvos = this.dados.filter((d) => d.visible).map((d) => ({ id: true, ...this.naTela(d.position) }));
    return maisPerto(toque, alvos, Math.max(40, this.casaEmPixels() * 1.6)) !== null;
  }

  destacarCasas(ids: number[]): void {
    this.casasTocaveis = [...ids];
    this.atualizarMarcas();
    this.redesenhar();
  }

  destacarJogadores(cores: Cor[]): void {
    this.tocaveis = [...cores];
    this.atualizarMarcas();
    this.redesenhar();
  }

  casaNoPonto(x: number, y: number): number | null {
    const alvos = this.casasTocaveis.map((id) => ({ id, ...this.naTela(this.chaoDa(id)) }));
    return maisPerto(this.local(x, y), alvos, Math.max(36, this.casaEmPixels() * 1.3));
  }

  jogadorNoPonto(x: number, y: number): Cor | null {
    const alvos = this.tocaveis.map((cor) => {
      const v = this.visual(cor);
      return { id: cor, ...this.naTela(v.posicao.clone().setY(v.posicao.y + 1.2 * v.escala)) };
    });
    return maisPerto(this.local(x, y), alvos, Math.max(36, this.casaEmPixels() * 1.2));
  }

  // ---------- mira ----------

  async entrarNaMira(cor: Cor, assistida: boolean): Promise<void> {
    this.assistida = assistida;
    this.vez = cor;
    this.atualizarMarcas();
    await this.vistaPadrao();
    this.redesenhar();
  }

  mostrarMira({ angulo, forca }: Mira): void {
    const queda = this.assistida ? pontoDeQueda(angulo, forca) : null;
    this.mira.mostrar(angulo, forca, queda && new Vector3(queda.x, 0, queda.z));
    this.redesenhar();
  }

  miraDoArrasto(inicio: Ponto, atual: Ponto): Mira {
    this.camera.camera.updateMatrixWorld();
    return miraNaTela(
      this.camera.camera,
      { largura: this.largura, altura: this.altura },
      this.local(inicio.x, inicio.y),
      this.local(atual.x, atual.y),
    );
  }

  sairDaMira(): void {
    this.assistida = null;
    this.mira.grupo.visible = false;
    this.redesenhar();
  }

  // ---------- eventos ----------

  async encenar(eventos: Evento[], estado: EstadoJogo, aviso: AvisoDaCena): Promise<void> {
    this.casasTocaveis = [];
    this.tocaveis = [];
    await this.garantirNaVista(
      eventos.flatMap((e) => {
        if (e.tipo === 'moveu') return [this.visual(e.cor).posicao.clone(), this.chaoDa(e.para)];
        if (e.tipo === 'bolaDeFogo') return [CRATERA, new Vector3(e.impacto.x, 0, e.impacto.z)];
        return [];
      }),
    );
    await encenarJogada(
      eventos,
      { mover: (grupo, pisou) => this.mover(grupo, pisou), efeito: (e) => this.efeito(e, aviso) },
      aviso,
    );
    // o estado manda: o que a animação não cobriu se acerta aqui
    this.copiar(estado);
    await this.deslocar(200);
    this.arrematar(estado);
  }

  private async mover(grupo: Moveu[], pisou: () => void): Promise<void> {
    // a seta e o anel ficariam para trás durante o movimento
    this.aneis.definir([]);
    this.setas.definir([]);
    if (grupo.every((e) => e.andando)) {
      const passos = Math.max(...grupo.map((e) => e.caminho.length));
      for (let i = 0; i < passos; i++) {
        const andam = grupo.filter((e) => i < e.caminho.length);
        andam.forEach((e) => (this.boneco(e.cor).casa = e.caminho[i]!));
        this.atualizarEnfeites();
        await this.deslocar(190, new Map(andam.map((e) => [e.cor, { altura: 0.75, voltas: 0, tombo: 0 }])));
        pisou();
        andam.forEach((e) => this.particulas.emitir('poeira', this.chaoDa(e.caminho[i]!), POEIRA));
      }
      return;
    }
    const voo = VOOS[grupo[0]!.motivo] ?? VOO_PADRAO;
    const motivo = grupo[0]!.motivo;
    if (motivo === 'buraco') await this.afundar(grupo.map((e) => e.cor));
    grupo.forEach((e) => {
      const b = this.boneco(e.cor);
      b.casa = e.para;
      b.preso = false;
      if (motivo === 'redemoinho') this.particulas.emitir('vento', this.visual(e.cor).posicao, AZUL);
    });
    this.atualizarEnfeites();
    const ancora = new Vector3()
      .addVectors(this.chaoDa(grupo[0]!.de), this.chaoDa(grupo[0]!.para))
      .multiplyScalar(0.5)
      .setY(7);
    await this.deslocar(voo.duracao, new Map(grupo.map((e) => [e.cor, voo])), (t) => {
      if (motivo === 'cipo') {
        if (t < 1) this.cipo.ligar(ancora, this.topoDe(grupo[0]!.cor));
        else this.cipo.malha.visible = false;
      }
    });
    grupo.forEach((e) => this.particulas.emitir('poeira', this.chaoDa(e.para), motivo === 'lava' ? FOGO : POEIRA));
  }

  /** Some chão adentro antes de reaparecer lá atrás. */
  private async afundar(cores: Cor[]): Promise<void> {
    const visuais = cores.map((c) => this.visual(c));
    const inicio = visuais.map((v) => ({ y: v.posicao.y, escala: v.escala }));
    await this.animar(420, (t) => {
      visuais.forEach((v, i) => {
        v.giro = this.reduzido ? 0 : t * Math.PI * 4;
        v.escala = inicio[i]!.escala * (1 - 0.8 * suave(t));
        v.posicao.y = inicio[i]!.y - 0.3 * suave(t);
      });
    });
  }

  private emitirNa(cor: Cor, receita: Receita, tinta: Color): void {
    const v = this.visual(cor);
    this.particulas.emitir(receita, v.posicao.clone().setY(v.posicao.y + 0.9), tinta);
  }

  private pulinho(cores: Cor[], altura: number, voltas: number, duracao: number): Promise<void> {
    return this.deslocar(duracao, new Map(cores.map((c) => [c, { altura, voltas, tombo: 0 }])));
  }

  /** A carta sobe de quem tem e vai até o destino (ou some no alto). */
  private async voarCarta(de: Vector3, para: Vector3, altura = 1.6): Promise<void> {
    this.carta.visible = true;
    await this.animar(720, (t) => {
      this.carta.position.copy(pontoDoArco(de, para, altura * this.amplitude, suave(t)));
      this.carta.quaternion.copy(this.camera.camera.quaternion);
      this.carta.rotateY(this.reduzido ? 0 : suave(t) * Math.PI * 4);
      this.carta.scale.setScalar(0.7 + Math.sin(Math.PI * t) * 0.8);
    });
    this.carta.visible = false;
  }

  private async brilhar(centro: Vector3, cor: Color, raio: number, duracao: number): Promise<void> {
    this.bolha.visible = true;
    this.bolha.position.copy(centro);
    this.bolha.material.color.copy(cor);
    await this.animar(duracao, (t) => {
      this.bolha.scale.setScalar(0.3 + raio * suave(t));
      this.bolha.material.opacity = 0.75 * (1 - t * t);
    });
    this.bolha.visible = false;
  }

  private tremer(duracao: number, forca: number): Promise<void> {
    if (this.reduzido) return this.esperar(duracao);
    return this.animar(duracao, (t) => {
      this.tremor = Math.sin(t * duracao * 0.07) * (1 - t) * TREMOR * forca;
    });
  }

  private async explodir(impacto: Vector3, atingidos: Cor[]): Promise<void> {
    this.particulas.emitir('explosao', impacto, FOGO);
    // o clarão é a luz da cena: nada a mais para pintar
    const luz = this.reduzido ? 0 : 2.6;
    const feitos = [
      this.brilhar(impacto, new Color('#fff1a8'), 2.4, 420),
      this.tremer(420, 1),
      this.animar(420, (t) => (this.ambiente.intensity = LUZ_AMBIENTE + luz * (1 - t) ** 2)),
    ];
    if (atingidos.length) feitos.push(this.pulinho(atingidos, 2.2, 2, 600));
    await Promise.all(feitos);
  }

  private async atirar(e: Extract<Evento, { tipo: 'bolaDeFogo' }>, aviso: AvisoDaCena): Promise<void> {
    this.sairDaMira();
    const impacto = new Vector3(e.impacto.x, TOPO_DA_CASA + 0.2, e.impacto.z);
    this.particulas.emitir('brasas', CRATERA, FOGO);
    this.bolaDeFogo.visible = true;
    let rastro = 0;
    await this.animar(DURACAO_DO_TIRO, (t) => {
      this.bolaDeFogo.position.copy(pontoDoArco(CRATERA, impacto, Enfeites.ALTURA_DO_TIRO, t));
      this.bolaDeFogo.rotation.set(t * 9, t * 6, 0);
      this.bolaDeFogo.scale.setScalar(0.8 + 0.5 * t);
      if (t > rastro && t < 1) {
        rastro += 0.12;
        this.particulas.emitir('brasas', this.bolaDeFogo.position, FOGO);
      }
    });
    this.bolaDeFogo.visible = false;
    aviso.impacto?.();
    await this.explodir(impacto, e.atingidos);
  }

  private async cair(casa: number): Promise<void> {
    this.desmoronadas.add(casa);
    const trecho = this.casas.trechos[casa]!;
    const posicoes = this.casas.geometria.getAttribute('position');
    const original = new Float32Array(trecho.total);
    for (let i = 0; i < trecho.total; i++) original[i] = posicoes.getY(trecho.inicio + i);
    this.particulas.emitir('explosao', this.chaoDa(casa), ROCHA);
    await this.animar(520, (t) => {
      for (let i = 0; i < trecho.total; i++) posicoes.setY(trecho.inicio + i, original[i]! - 1.4 * t * t);
      posicoes.needsUpdate = true;
    });
    this.refazerCasas();
    this.particulas.emitir('poeira', this.chaoDa(casa), ROCHA);
  }

  private async subirLava(de: number, para: number): Promise<void> {
    let mostradas = casasCobertas(de);
    await this.animar(1100, (t) => {
      const lava = t >= 1 ? para : Math.max(de, 0) + (para - Math.max(de, 0)) * t;
      this.lava.cobrir(lava);
      for (const total = casasCobertas(lava); mostradas < total; mostradas++) {
        this.particulas.emitir('brasas', this.chaoDa(ORDEM_DA_LAVA[mostradas]!), FOGO);
      }
    });
  }

  private async terremoto(): Promise<void> {
    for (let i = 0; i < CASAS.length; i += 5) this.particulas.emitir('poeira', this.chaoDa(i), ROCHA);
    await this.tremer(900, 1.4);
  }

  private async ventania(): Promise<void> {
    for (const x of [-9, -3, 3]) {
      for (const z of [-6, 0, 6]) this.particulas.emitir('vento', new Vector3(x, 1.5, z), BRANCO);
    }
    await this.animar(700, () => {});
  }

  private async efeito(e: Exclude<Evento, Moveu>, aviso: AvisoDaCena): Promise<void> {
    switch (e.tipo) {
      case 'caiu':
        if (e.efeito === 'comum') return;
        this.particulas.emitir('chegada', this.chaoDa(e.casa), OURO);
        return this.pulinho([e.cor], 0.9, 0, 320);
      case 'ganhouCarta': {
        this.emitirNa(e.cor, 'brasas', OURO);
        return this.voarCarta(this.chaoDa(this.boneco(e.cor).casa), this.topoDe(e.cor).add(new Vector3(0, 0.8, 0)), 2);
      }
      case 'perdeuCarta': {
        const de = this.topoDe(e.cor);
        if (e.para) {
          const v = this.visual(e.cor);
          this.macaco.position.copy(this.chaoDa(this.boneco(e.cor).casa)).add(new Vector3(v.posicao.x > 0 ? -1.25 : 1.25, 0, 0.3));
          this.macaco.visible = true;
          this.particulas.emitir('poeira', this.macaco.position, POEIRA);
          await this.animar(360, (t) => this.macaco.scale.setScalar(1.5 * suave(t)));
          await this.voarCarta(de, this.topoDe(e.para), 3);
          this.macaco.visible = false;
          return;
        }
        return this.voarCarta(de, de.clone().add(new Vector3(0, 2.5, 0)), 0);
      }
      case 'usouCarta': {
        const de = this.topoDe(e.cor).add(new Vector3(0, 0.4, 0));
        return this.voarCarta(de, e.alvo ? this.topoDe(e.alvo) : de.clone().add(new Vector3(0, 1.4, 0)));
      }
      case 'ganhouEscudo':
        this.boneco(e.cor).escudo = true;
        this.atualizarEnfeites();
        return this.brilhar(this.visual(e.cor).posicao.clone().setY(1.6), AZUL, 1.4, 500);
      case 'defendeu':
        if (e.com === 'escudo') this.boneco(e.cor).escudo = false;
        this.atualizarEnfeites();
        this.emitirNa(e.cor, 'chegada', AZUL);
        return this.brilhar(this.visual(e.cor).posicao.clone().setY(1.6), AZUL, 1.7, 650);
      case 'ganhouDadoDourado':
        this.emitirNa(e.cor, 'chegada', OURO);
        return this.pulinho([e.cor], 1.2, 1, 500);
      case 'ficouPreso':
        this.boneco(e.cor).preso = true;
        this.particulas.emitir('captura', this.chaoDa(this.boneco(e.cor).casa), AREIA);
        return this.deslocar(550);
      case 'continuaPreso':
        this.emitirNa(e.cor, 'poeira', AREIA);
        return this.pulinho([e.cor], 0.25, 0, 360);
      case 'soltou':
        this.boneco(e.cor).preso = false;
        this.emitirNa(e.cor, 'captura', AREIA);
        return this.pulinho([e.cor], 1.5, 1, 550);
      case 'perdeuVez':
        return this.pulinho([e.cor], 0.2, 2, 600);
      case 'desmoronou':
        return this.cair(e.casa);
      case 'banana':
        if (e.posta) this.bananas.add(e.casa);
        else this.bananas.delete(e.casa);
        this.atualizarEnfeites();
        this.particulas.emitir('chegada', this.chaoDa(e.casa), OURO);
        return this.esperar(350);
      case 'vaiMirar':
        this.particulas.emitir('brasas', CRATERA, FOGO);
        return this.pulinho([e.cor], 0.8, 0, 350);
      case 'bolaDeFogo':
        return this.atirar(e, aviso);
      case 'eventoGeral':
        if (e.evento === 'terremoto') return this.terremoto();
        if (e.evento === 'vento') return this.ventania();
        if (e.evento === 'erupcao') {
          this.particulas.emitir('explosao', CRATERA, FOGO);
          return this.tremer(700, 1);
        }
        // chuva de cartas: cai uma sobre cada um
        for (const b of this.bonecos.filter((o) => !o.eliminado)) {
          await this.voarCarta(this.topoDe(b.cor).add(new Vector3(0, 4, 0)), this.topoDe(b.cor), 0);
        }
        return;
      case 'lavaSubiu':
        return this.subirLava(e.de, e.para);
      case 'passouDoBarco':
        return this.pulinho([e.cor], 1.5, 1, 500);
      case 'eliminado':
        this.emitirNa(e.cor, 'explosao', FOGO);
        this.boneco(e.cor).eliminado = true;
        this.atualizarEnfeites();
        return this.deslocar(400);
      case 'jogaDeNovo':
        this.emitirNa(e.cor, 'chegada', OURO);
        return this.pulinho([e.cor], 1.4, 1, 480);
      default:
        return;
    }
  }

  /** O vencedor sobe no barco, que parte sob confete. */
  async comemorar(cor: Cor): Promise<void> {
    this.vez = cor;
    this.aneis.definir([]);
    this.setas.definir([]);
    const v = this.visual(cor);
    const tinta = corDoJogador(cor);
    const conves = (barco: Vector3) => new Vector3(barco.x - 0.75, barco.y + 0.35, barco.z + 0.15);
    const de = v.posicao.clone();
    await this.garantirNaVista([this.barco.position]);
    const origem = this.barco.position.clone();
    await this.animar(700, (t) => {
      v.posicao.copy(pontoDoArco(de, conves(origem), 2.5 * this.amplitude, t));
      v.escala = 1;
      v.chao = v.posicao.y;
    });
    this.particulas.emitir('confete', conves(origem).setY(1.5), tinta);
    this.particulas.emitir('confete', new Vector3(0, 4, 0), tinta);
    const destino = origem.clone().add(new Vector3(this.reduzido ? 0.8 : 5.5, 0, this.reduzido ? 0 : -0.6));
    let confetes = 1;
    await this.animar(2200, (t) => {
      this.barco.position.lerpVectors(origem, destino, suave(t));
      v.posicao.copy(conves(this.barco.position));
      v.posicao.y += Math.abs(Math.sin(t * Math.PI * 5)) * 0.5 * (1 - t) * this.amplitude;
      v.chao = v.posicao.y;
      if (t > confetes * 0.3 && t < 0.9) {
        confetes++;
        this.particulas.emitir('confete', conves(this.barco.position).setY(2), tinta);
      }
    });
  }
}
