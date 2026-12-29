/** O que o botão voltar do aparelho faz durante a partida. */
export type JanelaAberta = 'sair' | 'semPessoas' | 'fim' | null;
export type Voltar = 'fecharSom' | 'fecharFaixa' | 'largarCarta' | 'continuar' | 'menu' | 'ignorar' | 'perguntar';

export interface Situacao {
  janela: JanelaAberta;
  painelDeSom: boolean;
  /** A faixa que explica o que aconteceu está na tela. */
  faixa: boolean;
  mirando: boolean;
  /** Uma carta está escolhida, à espera de alvo, valor ou confirmação. */
  cartaEscolhida: boolean;
  /** O fim já está decidido, mesmo que a comemoração ainda não tenha acabado. */
  terminou: boolean;
}

export function oQueVoltarFaz(s: Situacao): Voltar {
  // o resultado não tem o que fechar: voltar leva ao menu
  if (s.terminou || s.janela === 'fim') return 'menu';
  if (s.janela) return 'continuar';
  if (s.painelDeSom) return 'fecharSom';
  if (s.faixa) return 'fecharFaixa';
  if (s.cartaEscolhida) return 'largarCarta';
  return s.mirando ? 'ignorar' : 'perguntar';
}
