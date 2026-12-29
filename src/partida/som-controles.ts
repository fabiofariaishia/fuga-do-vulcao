/** Botões de efeitos e de música no tabuleiro, e o painel com os dois volumes. */
import { alternar, comEscolha, comVolume, escolhaAtual, escolhaVizinha, nomeDaEscolha, type Canal } from '../musica/escolha';
import type { Ajustes } from '../ui/armazenamento';
import { ICONES } from '../ui/desenhos';
import { ICONES_DO_SOM } from './icones';
import { desenho, h } from '../ui/dom';

export function montarControlesDeSom(
  barra: HTMLElement,
  inicial: Ajustes,
  aoMudar: (ajustes: Ajustes) => void,
  /** Um toque de confirmação, já no volume novo. */
  amostra: () => void,
): void {
  let ajustes = inicial;
  const mudar = (novos: Ajustes) => {
    ajustes = novos;
    aoMudar(novos);
    pintar();
  };
  const interruptor = (canal: Canal) =>
    h('button', {
      type: 'button', class: 'redondo', id: `som-${canal}`,
      onclick: () => {
        mudar(alternar(ajustes, canal));
        amostra();
      },
    });
  const efeitos = interruptor('efeitos');
  const musica = interruptor('musica');

  const volume = (canal: Canal, rotulo: string, valor: number) => {
    const controle = h('input', { type: 'range', min: 0, max: 100, step: 5, value: valor, 'aria-label': `Volume: ${rotulo}` });
    controle.addEventListener('input', () => mudar(comVolume(ajustes, canal, Number(controle.value))));
    if (canal === 'efeitos') controle.addEventListener('change', amostra);
    return h('label', {}, h('span', {}, rotulo), controle);
  };
  const faixa = h('output', { 'aria-live': 'polite' });
  const seta = (passo: 1 | -1, rotulo: string, icone: string) =>
    h('button', {
      type: 'button', class: 'som-seta', 'aria-label': rotulo,
      onclick: () => {
        mudar(comEscolha(ajustes, escolhaVizinha(escolhaAtual(ajustes), passo)));
        amostra();
      },
    }, desenho(icone));
  const painel = h('div', { id: 'som-painel', role: 'dialog', 'aria-label': 'Som e música', hidden: true },
    volume('efeitos', 'Efeitos', ajustes.volumeEfeitos),
    volume('musica', 'Música', ajustes.volumeMusica),
    h('div', { class: 'som-faixa' },
      seta(-1, 'Música anterior', ICONES.voltar), faixa, seta(1, 'Próxima música', ICONES.avancar)),
  );
  const mais = h('button', {
    type: 'button', class: 'redondo', id: 'som-mais', 'aria-label': 'Ajustar os volumes', 'aria-expanded': 'false',
    onclick: () => abrir(painel.hidden),
  }, desenho(ICONES.ajustes));

  function abrir(aberto: boolean): void {
    painel.hidden = !aberto;
    mais.setAttribute('aria-expanded', String(aberto));
  }

  function pintar(): void {
    faixa.textContent = nomeDaEscolha(escolhaAtual(ajustes));
    for (const [botao, ligado, nome, icone, mudo] of [
      [efeitos, ajustes.som, 'Sons de efeitos', ICONES_DO_SOM.som, ICONES_DO_SOM.somDesligado],
      [musica, ajustes.musica, 'Música de fundo', ICONES_DO_SOM.musica, ICONES_DO_SOM.musicaDesligada],
    ] as const) {
      botao.setAttribute('aria-pressed', String(ligado));
      botao.setAttribute('aria-label', nome);
      botao.replaceChildren(desenho(ligado ? icone : mudo));
    }
  }

  document.addEventListener(
    'pointerdown',
    (e) => {
      const alvo = e.target as Node;
      if (!painel.hidden && !painel.contains(alvo) && !mais.contains(alvo)) abrir(false);
    },
    { capture: true },
  );

  pintar();
  barra.append(efeitos, musica, mais, painel);
}
