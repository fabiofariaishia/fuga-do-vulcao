import { alternar, comVolume, type Canal } from '../../musica/escolha';
import type { Ajustes } from '../armazenamento';
import { interruptor, segmentos } from '../componentes/controles';
import { escolhaDeMusica } from '../componentes/escolha-musica';
import { controleDeVolume } from '../componentes/volume';
import { ajustesSalvos, guardarAjustes, type Tela } from '../contexto';
import { h } from '../dom';
import { moldura } from './moldura';

export function telaAjustes(): Tela {
  const inicial = ajustesSalvos();
  const aviso = h('p', { class: 'aviso', role: 'status' });
  const gravar = (ajustes: Ajustes) => {
    aviso.textContent = guardarAjustes(ajustes) ? 'Ajustes salvos neste aparelho.' : 'Não foi possível salvar neste aparelho.';
  };
  const mudar = <K extends keyof Ajustes>(campo: K, valor: Ajustes[K]) => gravar({ ...ajustesSalvos(), [campo]: valor });

  const marcar = (botao: HTMLElement, ligado: boolean) => botao.setAttribute('aria-checked', String(ligado));
  const chave = (canal: Canal, titulo: string, ligado: boolean) =>
    interruptor(titulo, '', ligado, () => {
      gravar(alternar(ajustesSalvos(), canal));
      musica.atualizar();
    });
  const efeitos = chave('efeitos', 'Efeitos sonoros', inicial.som);
  const ligarMusica = chave('musica', 'Música', inicial.musica);
  const musica = escolhaDeMusica(() => marcar(ligarMusica, ajustesSalvos().musica));
  // mexer no volume de um som desligado liga o som
  const volume = (canal: Canal, rotulo: string, valor: number, botao: HTMLElement) =>
    controleDeVolume(rotulo, valor, (v) => {
      gravar(comVolume(ajustesSalvos(), canal, v));
      marcar(botao, true);
      musica.atualizar();
    }).el;

  return {
    el: moldura('ajustes', 'Ajustes',
      h('div', { class: 'corpo' },
        h('section', { class: 'painel' },
          h('h2', {}, 'Efeitos'),
          efeitos,
          volume('efeitos', 'efeitos', inicial.volumeEfeitos, efeitos),
        ),
        h('section', { class: 'painel' },
          h('h2', {}, 'Música'),
          ligarMusica,
          volume('musica', 'música', inicial.volumeMusica, ligarMusica),
          musica.el,
        ),
        h('section', { class: 'painel' },
          h('h2', {}, 'Toque e animação'),
          interruptor('Vibração', 'Vibra em ataques e na sua vez.', inicial.vibracao, (v) => {
            mudar('vibracao', v);
            if (v) navigator.vibrate?.(40);
          }),
          h('p', {}, 'Velocidade'),
          segmentos<Ajustes['velocidade']>('Velocidade da animação', [['lenta', 'Lenta'], ['normal', 'Normal'], ['rapida', 'Rápida']], inicial.velocidade,
            (v) => mudar('velocidade', v)),
          interruptor('Reduzir movimento', 'Menos giros, saltos e tremores.', inicial.reduzirMovimento, (v) => mudar('reduzirMovimento', v)),
        ),
        h('a', { class: 'botao creditos-botao', href: '#/creditos' }, 'Créditos'),
        aviso,
      ),
    ),
    destruir: musica.destruir,
  };
}
