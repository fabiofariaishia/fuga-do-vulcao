/** Créditos: as músicas e a fonte, com a licença dela dentro do app. */
import musicas from '../../../public/musicas/CREDITOS.md?raw';
import licencaDaFonte from '../fontes/LICENCA-Fredoka.txt?raw';
import type { Tela } from '../contexto';
import { lerCreditos } from '../creditos';
import { h } from '../dom';
import { moldura } from './moldura';

export function telaCreditos(): Tela {
  return {
    el: moldura('creditos', 'Créditos',
      h('div', { class: 'corpo' },
        h('section', { class: 'painel' },
          h('h2', {}, 'Músicas'),
          h('p', {}, 'Todas em domínio público (CC0 1.0).'),
          h('ul', { class: 'lista-creditos' },
            ...lerCreditos(musicas).map((c) =>
              h('li', {},
                h('b', {}, c.nome),
                h('span', {}, `${c.titulo}, de ${c.autor} (${c.licenca})`),
                h('small', {}, c.origem),
              )),
          ),
        ),
        h('section', { class: 'painel' },
          h('h2', {}, 'Fonte'),
          h('p', {}, 'Fredoka, sob a licença abaixo (SIL Open Font License).'),
          h('pre', { class: 'licenca', tabindex: 0, lang: 'en' }, licencaDaFonte),
        ),
      ),
    ),
  };
}
