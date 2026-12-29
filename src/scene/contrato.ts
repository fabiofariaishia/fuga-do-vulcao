/** O que a partida pode pedir à cena 3D. A classe `Cena` (src/scene/cena.ts) implementa isto. */
import type { EstadoJogo, Evento } from '../engine/tipos';
import type { Cor } from '../shared/config';
import type { Ajustes } from '../ui/armazenamento';
import type { Area } from './camera';
import type { Movimento } from './vista';

export interface Mira { angulo: number; forca: number }

export interface AvisoDaCena {
  /** No instante em que o evento aparece na tela: hora do som e da mensagem. */
  evento(e: Evento): void;
  /** Cada casa pisada. */
  passo(): void;
  /** A bola de fogo chegou ao chão: hora de contar o resultado. */
  impacto?(): void;
}

export interface ContratoCena {
  // Construção: `new Cena(canvas, estado, aparencias?: Partial<Record<Cor, Aparencia>>)`. Ao fim de `encenar`, a tela é igual a `posicionar(estado)`.
  // vista e ritmo, iguais aos da base
  redimensionar(largura: number, altura: number, areaLivre: Area): void;
  orbitar(dx: number, dy: number): void;
  pincar(m: Movimento, comecou?: boolean): void;
  vistaPadrao(): Promise<void>;
  readonly vistaAlterada: boolean;
  aoMudarVista: () => void;
  pausar(): void;
  continuar(): void;
  definirRitmo(a: Pick<Ajustes, 'velocidade' | 'reduzirMovimento'>): void;
  esperar(ms: number): Promise<void>;
  redesenhar(): void;

  /** Coloca tudo no lugar, sem animar (início e retomada). */
  posicionar(estado: EstadoJogo): void;
  levarDado(cor: Cor): Promise<void>;
  readonly duracaoDoDado: number;
  /** Um ou dois valores. */
  rolarDado(valores: number[]): Promise<void>;
  tocouNoDado(x: number, y: number): boolean;

  /** Casas tocáveis (bifurcação) e jogadores tocáveis (alvo de carta). Lista vazia apaga. */
  destacarCasas(ids: number[]): void;
  destacarJogadores(cores: Cor[]): void;
  casaNoPonto(x: number, y: number): number | null;
  jogadorNoPonto(x: number, y: number): Cor | null;

  /** Mira: a câmera enquadra a ilha inteira e o vulcão mostra a direção e a força. */
  entrarNaMira(cor: Cor, assistida: boolean): Promise<void>;
  mostrarMira(mira: Mira): void;
  /** Converte o arrasto na tela (puxar para trás, como um estilingue) em inteiros de ângulo e força. */
  miraDoArrasto(inicio: { x: number; y: number }, atual: { x: number; y: number }): Mira;
  sairDaMira(): void;

  /** Anima em ordem os eventos de uma ação, exceto `rolou`. */
  encenar(eventos: Evento[], estado: EstadoJogo, aviso: AvisoDaCena): Promise<void>;
  comemorar(cor: Cor): Promise<void>;
}
