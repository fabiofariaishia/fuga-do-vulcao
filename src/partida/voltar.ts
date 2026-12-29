/** O que o botão voltar do aparelho faz durante a partida. */
export type JanelaAberta = 'sair' | 'semPessoas' | 'fim' | null;

export type Voltar = 'fecharSom' | 'continuar' | 'menu' | 'ignorar' | 'perguntar';

export function oQueVoltarFaz(s: { janela: JanelaAberta; painelDeSom: boolean; mirando: boolean }): Voltar {
  // o resultado não tem o que fechar: voltar leva ao menu
  if (s.janela) return s.janela === 'fim' ? 'menu' : 'continuar';
  if (s.painelDeSom) return 'fecharSom';
  return s.mirando ? 'ignorar' : 'perguntar';
}
