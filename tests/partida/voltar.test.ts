import { describe, expect, it } from 'vitest';
import { oQueVoltarFaz } from '../../src/partida/voltar';

const nada = { janela: null, painelDeSom: false, faixa: false, mirando: false, cartaEscolhida: false, terminou: false } as const;

describe('botão voltar na partida', () => {
  it.each([
    ['sem nada aberto, pergunta se quer sair', nada, 'perguntar'],
    ['fecha o painel de som', { ...nada, painelDeSom: true }, 'fecharSom'],
    ['fecha a pausa', { ...nada, janela: 'sair' }, 'continuar'],
    ['janela de todos eliminados: segue assistindo', { ...nada, janela: 'semPessoas' }, 'continuar'],
    ['no resultado, vai para o menu', { ...nada, janela: 'fim' }, 'menu'],
    ['na mira não cancela nada', { ...nada, mirando: true }, 'ignorar'],
    ['desiste da carta escolhida', { ...nada, cartaEscolhida: true }, 'largarCarta'],
    ['fecha a faixa de aviso', { ...nada, faixa: true }, 'fecharFaixa'],
    ['a faixa fecha mesmo na mira', { ...nada, faixa: true, mirando: true }, 'fecharFaixa'],
    ['com o fim decidido, vai ao menu mesmo antes do resultado', { ...nada, terminou: true, faixa: true }, 'menu'],
  ] as const)('%s', (_nome, situacao, esperado) => {
    expect(oQueVoltarFaz(situacao)).toBe(esperado);
  });
});
