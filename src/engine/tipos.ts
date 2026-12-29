/** Tipos do motor. Tudo aqui é JSON puro, para o estado poder ir a um servidor. */
import type { Cor, Regras } from '../shared/config';

export type TipoCasa =
  | 'inicio' | 'barco' | 'comum'
  // boas
  | 'catapulta' | 'cipo' | 'dadoDourado' | 'escudo' | 'bau' | 'jogaDeNovo'
  // ruins
  | 'buraco' | 'areiaMovedica' | 'redemoinho' | 'desmorona' | 'macaco'
  // de todos
  | 'vulcao' | 'evento';

export interface Casa {
  /** Índice em `CASAS`. */
  id: number;
  tipo: TipoCasa;
  /** Posição no chão da ilha; o vulcão fica em (0, 0). */
  x: number;
  z: number;
  /** Para onde se vai andando. Duas = bifurcação; nenhuma = barco. */
  proximas: number[];
  /** Avanço de 0 a 1, para saber quem está na frente e o que a lava cobriu. */
  avanco: number;
}

export type TipoCarta =
  /** Usadas na própria vez, antes de lançar o dado. */
  | 'botas'        // anda 3 casas antes do dado
  | 'dadoDuplo'    // lança dois dados
  | 'dadoEscolhido'// escolhe o valor do dado (usa `valor`)
  | 'troca'        // troca de lugar com alguém (usa `alvo`)
  | 'ima'          // puxa alguém 4 casas para trás (usa `alvo`)
  | 'banana'       // deixa uma casca na casa em que está
  | 'bolaDeFogo'   // mira e lança uma bola de fogo
  /** Usada sozinha quando o dono é atacado. */
  | 'nemVem';

export const MAX_CARTAS = 3;

export interface JogadorEstado {
  cor: Cor;
  casa: number;
  cartas: TipoCarta[];
  /** Bloqueia o próximo ataque ou castigo. */
  escudo: boolean;
  /** Na areia movediça: só sai com número par. */
  preso: boolean;
  /** Tentativas de sair da areia já feitas. */
  tentativas: number;
  /** Reservado: hoje nenhuma regra usa, fica em 0. */
  perdeVez: number;
  /** Próximo lançamento com dois dados. */
  dadoDourado: boolean;
  /** Ajuda `protecaoDepoisDoAtaque`. */
  protegido: boolean;
  eliminado: boolean;
}

export type EventoGeral = 'terremoto' | 'chuvaDeCartas' | 'vento' | 'erupcao';

export interface EstadoJogo {
  regras: Regras;
  /** Em ordem de jogada. */
  jogadores: JogadorEstado[];
  vez: number;
  /** `jogar`: usar carta ou lançar o dado. `caminho`: escolher na bifurcação. `mirar`: lançar a bola de fogo. */
  fase: 'jogar' | 'caminho' | 'mirar' | 'fim';
  /** Casas que faltam andar depois da bifurcação. */
  passosRestantes: number;
  /** De `mirar`, volta para `jogar` (carta) ou encerra a vez (casa). */
  depoisDaMira: 'jogar' | 'passar';
  /** De `caminho`, volta para `jogar` (botas) ou encerra a vez (dado). */
  depoisDoCaminho: 'jogar' | 'passar';
  /** Uma carta por vez. */
  usouCarta: boolean;
  valorEscolhido: number | null;
  dados: number[];
  rodada: number;
  /** Rodada em que a lava começa a subir. */
  rodadaDaLava: number;
  /** Avanço (0 a 1) até onde a lava cobriu; -1 = vulcão calmo. */
  lava: number;
  /** Casas que desmoronaram: viraram buraco. */
  desmoronadas: number[];
  bananas: number[];
  semente: number;
  vencedor: Cor | null;
  lancamentos: number;
}

export type Acao =
  | { tipo: 'rolar' }
  | { tipo: 'usarCarta'; indice: number; alvo?: Cor; valor?: number }
  | { tipo: 'caminho'; casa: number }
  /** Inteiros: `angulo` de 0 a 359 (0 = +x, 90 = +z) e `forca` de 0 a 100. */
  | { tipo: 'lancar'; angulo: number; forca: number };

export type Motivo =
  | 'dado' | 'botas' | 'catapulta' | 'cipo' | 'buraco' | 'banana' | 'ima' | 'bolaDeFogo'
  | 'vento' | 'terremoto' | 'lava' | 'troca' | 'redemoinho';

export interface PontoChao { x: number; z: number }

export type Evento =
  | { tipo: 'rolou'; cor: Cor; valores: number[] }
  /** `caminho` lista cada casa visitada. `andando` anima casa a casa; senão, voa direto. */
  | { tipo: 'moveu'; cor: Cor; de: number; para: number; caminho: number[]; andando: boolean; motivo: Motivo }
  /** Caiu numa casa com efeito; os efeitos vêm nos eventos seguintes. */
  | { tipo: 'caiu'; cor: Cor; casa: number; efeito: TipoCasa }
  | { tipo: 'ganhouCarta'; cor: Cor; carta: TipoCarta }
  | { tipo: 'perdeuCarta'; cor: Cor; carta: TipoCarta; para: Cor | null }
  | { tipo: 'usouCarta'; cor: Cor; carta: TipoCarta; alvo?: Cor }
  | { tipo: 'ganhouEscudo'; cor: Cor }
  | { tipo: 'defendeu'; cor: Cor; com: 'escudo' | 'nemVem' | 'protecao' }
  | { tipo: 'ganhouDadoDourado'; cor: Cor }
  | { tipo: 'ficouPreso'; cor: Cor }
  | { tipo: 'continuaPreso'; cor: Cor }
  | { tipo: 'soltou'; cor: Cor }
  | { tipo: 'perdeuVez'; cor: Cor }
  | { tipo: 'desmoronou'; casa: number }
  | { tipo: 'banana'; casa: number; posta: boolean }
  | { tipo: 'bifurcacao'; cor: Cor; opcoes: number[] }
  | { tipo: 'vaiMirar'; cor: Cor }
  /** `cor` nula: o próprio vulcão lançou. */
  | { tipo: 'bolaDeFogo'; cor: Cor | null; angulo: number; forca: number; impacto: PontoChao; atingidos: Cor[] }
  | { tipo: 'eventoGeral'; evento: EventoGeral }
  | { tipo: 'lavaSubiu'; de: number; para: number }
  | { tipo: 'passouDoBarco'; cor: Cor }
  | { tipo: 'eliminado'; cor: Cor }
  | { tipo: 'jogaDeNovo'; cor: Cor }
  | { tipo: 'passouVez'; cor: Cor }
  | { tipo: 'novaRodada'; rodada: number }
  | { tipo: 'venceu'; cor: Cor };

export interface Resultado {
  estado: EstadoJogo;
  eventos: Evento[];
}
