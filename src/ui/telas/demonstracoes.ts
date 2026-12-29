import { criarPausa } from '../componentes/pausa';
import { criarResultado } from '../componentes/resultado';
import { ajustesSalvos, guardarAjustes, type Tela } from '../contexto';
import { desenho, h } from '../dom';
import { ilhaSVG } from '../ilustracoes/ilha';

const ir = (rota: string) => () => {
  window.location.hash = rota;
};

/** Fundo que imita a partida, só para mostrar os componentes. */
const fundo = (camada: HTMLElement): Tela => ({
  el: h('div', { class: 'ui tela demonstracao' }, desenho(ilhaSVG(), 'desenho ilha-demo'), camada),
});

export function telaPausa(): Tela {
  return fundo(criarPausa({
    ajustes: ajustesSalvos(),
    aoMudarAjustes: guardarAjustes,
    aoContinuar: ir('#/resultado'),
    aoReiniciar: ir('#/partida'),
    aoSair: ir('#/'),
  }));
}

export function telaResultado(): Tela {
  return fundo(criarResultado({
    classificacao: [
      { cor: 'azul', nome: 'Ana', avatar: '🦊', aparencia: { corpo: 'feminino', chapeu: 'palha', blusa: 'florida', baixo: 'saiaPregas' }, detalhe: 'Chegou ao barco' },
      { cor: 'vermelho', nome: 'Robô Vermelho', avatar: '🤖', detalhe: 'Faltaram 4 casas' },
      { cor: 'amarelo', nome: 'Beto', avatar: '🐼', aparencia: { corpo: 'masculino', chapeu: 'pirata', blusa: 'listrada', baixo: 'bermudaBolsos' }, detalhe: 'Faltaram 12 casas' },
      { cor: 'verde', nome: 'Robô Verde', avatar: '🤖', detalhe: 'Faltaram 20 casas' },
    ],
    aoJogarDeNovo: ir('#/partida'),
    aoMenu: ir('#/'),
  }));
}
