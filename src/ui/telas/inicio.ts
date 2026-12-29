import { ROTULO_CONTINUAR, URL_RETOMAR } from '../../shared/config';
import { lerPartida } from '../../shared/retomada';
import type { Tela } from '../contexto';
import { desenho, h } from '../dom';
import { ICONES } from '../desenhos';
import { ilhaSVG } from '../ilustracoes/ilha';

export function telaInicio(): Tela {
  const item = (rota: string, classe: string, icone: string, texto: string) =>
    h('a', { class: `botao ${classe}`, href: rota }, desenho(icone), h('span', {}, texto));
  const marca = h('h1', { class: 'marca', 'aria-label': 'Fuga do Vulcão' },
    h('span', { class: 'marca-cima', 'aria-hidden': 'true' }, 'Fuga do'),
    h('span', { class: 'marca-baixo', 'aria-hidden': 'true' }, 'Vulcão'),
  );
  const continuar = item(URL_RETOMAR, 'verde grande', ICONES.jogar, ROTULO_CONTINUAR);
  const el = h('div', { class: 'ui tela inicio' },
    marca,
    h('div', { class: 'palco', 'aria-hidden': 'true' }, desenho(ilhaSVG(), 'desenho ilha')),
    h('nav', { class: 'menu', 'aria-label': 'Menu principal' },
      item('#/partida', 'lava grande', ICONES.jogar, 'Jogar'),
      h('div', { class: 'menu-baixo' },
        item('#/jogadores', 'azul', ICONES.jogadores, 'Jogadores'),
        item('#/como-jogar', 'amarelo', ICONES.ajuda, 'Como jogar'),
        item('#/ajustes', 'madeira', ICONES.ajustes, 'Ajustes'),
      ),
    ),
  );

  // "voltar" do navegador pode devolver a tela pronta: confere de novo
  const conferirSalva = () => {
    if (lerPartida()) el.querySelector('.menu')!.prepend(continuar);
    else continuar.remove();
  };
  conferirSalva();
  window.addEventListener('pageshow', conferirSalva);

  return { el, destruir: () => window.removeEventListener('pageshow', conferirSalva) };
}
