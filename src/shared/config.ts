/** Contrato entre as telas (index.html) e a partida 3D (jogo.html). */
export type Cor = 'vermelho' | 'verde' | 'amarelo' | 'azul';
export const CORES: readonly Cor[] = ['vermelho', 'verde', 'amarelo', 'azul'];

export type Nivel = 'facil' | 'medio' | 'dificil';
export type Modo = 'aventura' | 'rapido';

/** Roupas do explorador. Todas combinam com os dois corpos; a cor do jogador continua dominante. */
export const CORPOS = ['feminino', 'masculino'] as const;
export const CHAPEUS = ['explorador', 'palha', 'bone', 'pirata'] as const;
export const BLUSAS = ['lisa', 'listrada', 'florida', 'colete'] as const;
export const PARTES_DE_BAIXO = ['bermuda', 'bermudaBolsos', 'saia', 'saiaPregas'] as const;

export interface Aparencia {
  corpo: (typeof CORPOS)[number];
  chapeu: (typeof CHAPEUS)[number];
  blusa: (typeof BLUSAS)[number];
  baixo: (typeof PARTES_DE_BAIXO)[number];
}

export const APARENCIA_PADRAO: Readonly<Aparencia> = {
  corpo: 'masculino', chapeu: 'explorador', blusa: 'lisa', baixo: 'bermuda',
};

export interface Participante {
  cor: Cor;
  nome: string;
  avatar: string;
  tipo: 'humano' | 'maquina';
  /** Só para máquina. */
  nivel?: Nivel;
  /** Ausente: `APARENCIA_PADRAO`. */
  aparencia?: Aparencia;
}

/** As ajudas pensadas para crianças são todas opcionais: cada uma liga e desliga sozinha. */
export interface Ajudas {
  /** Quem está atrás compra cartas melhores. */
  cartasParaQuemEstaAtras: boolean;
  /** Quem acabou de ser atacado não pode ser atacado de novo até jogar. */
  protecaoDepoisDoAtaque: boolean;
  /** Nenhum castigo tira mais de uma vez, nem faz voltar mais de 4 casas. */
  castigosLeves: boolean;
  /** A lava empurra para a frente em vez de eliminar. */
  ninguemSai: boolean;
  /** Mostra na mira o caminho e o ponto de queda da bola de fogo. */
  miraAssistida: boolean;
  /** Passar do barco também vence; desligado, a chegada tem de ser exata. */
  chegadaLivre: boolean;
}

export interface Regras extends Ajudas {
  modo: Modo;
}

export type Estilo = 'criancas' | 'familia' | 'desafio';

/** Pacotes prontos; mexer em qualquer chave depois vira "Personalizado" na tela. */
export const AJUDAS: Readonly<Record<Estilo, Ajudas>> = {
  criancas: {
    cartasParaQuemEstaAtras: true, protecaoDepoisDoAtaque: true, castigosLeves: true,
    ninguemSai: true, miraAssistida: true, chegadaLivre: true,
  },
  familia: {
    cartasParaQuemEstaAtras: true, protecaoDepoisDoAtaque: true, castigosLeves: false,
    ninguemSai: true, miraAssistida: true, chegadaLivre: true,
  },
  desafio: {
    cartasParaQuemEstaAtras: false, protecaoDepoisDoAtaque: false, castigosLeves: false,
    ninguemSai: false, miraAssistida: false, chegadaLivre: false,
  },
};

export const REGRAS_PADRAO: Readonly<Record<Modo, Regras>> = {
  aventura: { modo: 'aventura', ...AJUDAS.familia },
  rapido: { modo: 'rapido', ...AJUDAS.familia },
};

export interface ConfigPartida {
  /** De 2 a 4 participantes, com pelo menos 1 humano e cores únicas. */
  participantes: Participante[];
  regras: Regras;
  /** Semente opcional, para repetir uma partida em testes. */
  semente?: number;
}

/** As telas abrem a partida em `jogo.html?config=<JSON codificado>`. */
export function urlDaPartida(config: ConfigPartida): string {
  return `jogo.html?config=${encodeURIComponent(JSON.stringify(config))}`;
}

/** Continua a partida salva. A partida nova troca a própria URL por esta depois do primeiro salvamento. */
export const URL_RETOMAR = 'jogo.html?retomar=1';
export const ROTULO_CONTINUAR = 'Continuar partida';
