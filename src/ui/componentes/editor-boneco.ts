/** Editor do boneco: prévia grande e opções como figuras de tocar. Só modelo; a cor é a do jogador. */
import type { Aparencia, Cor } from '../../shared/config';
import type { Previa } from '../../scene/boneco';
import { OPCOES, sortearAparencia } from '../aparencia';
import { NOME_COR } from '../cores';
import { desenho, h } from '../dom';
import { exploradorSVG } from '../desenhos';
import { abrirDialogo } from './dialogo';

/** Campo, nome na tela, parte do boneco mostrada na miniatura e nome de cada opção. */
const GRUPOS: { [K in keyof Aparencia]: [titulo: string, caixa: string, nomes: Record<Aparencia[K], string>] } = {
  corpo: ['Corpo', '0 0 48 60', { feminino: 'Menina', masculino: 'Menino' }],
  chapeu: ['Chapéu', '4 0 40 30', { explorador: 'Chapéu de explorador', palha: 'Chapéu de palha', bone: 'Boné', pirata: 'Chapéu de pirata' }],
  blusa: ['Blusa', '10 24 28 22', { lisa: 'Blusa lisa', listrada: 'Blusa listrada', florida: 'Blusa florida', colete: 'Colete' }],
  baixo: ['Embaixo', '9 38 30 21', { bermuda: 'Bermuda', bermudaBolsos: 'Bermuda com bolsos', saia: 'Saia', saiaPregas: 'Saia de pregas' }],
};

/** A prévia 3D é uma só, reaproveitada: cada abertura não cria outro contexto WebGL. */
let previa3d: Promise<{ canvas: HTMLCanvasElement; previa: Previa }> | undefined;

/** Carregada só quando o editor abre, para o three.js não atrasar o menu. */
function carregarPrevia() {
  previa3d ??= import('../../scene/boneco').then(({ criarPrevia }) => {
    const canvas = h('canvas', { class: 'previa-3d', 'aria-hidden': 'true' });
    return { canvas, previa: criarPrevia(canvas) };
  });
  return previa3d;
}

/** `aoFechar` recebe o boneco escolhido, seja qual for o jeito de fechar. */
export function abrirEditorDeBoneco(cor: Cor, inicial: Aparencia, aoFechar: (aparencia: Aparencia) => void): void {
  let atual = { ...inicial };
  let previa: Previa | undefined;
  const palco = h('div', { class: 'previa', role: 'img', 'aria-label': `Boneco ${NOME_COR[cor].toLowerCase()}` });
  const opcoes = h('div', { class: 'editor-opcoes' });

  function pintar(): void {
    if (previa) previa.mostrar(cor, atual);
    else palco.replaceChildren(desenho(exploradorSVG(cor, atual), 'desenho previa-svg'));
    for (const botao of opcoes.querySelectorAll<HTMLElement>('[data-campo]')) {
      const campo = botao.dataset.campo as keyof Aparencia;
      const valor = botao.dataset.valor!;
      botao.setAttribute('aria-checked', String(atual[campo] === valor));
      // a miniatura mostra a opção vestida no boneco que se está montando
      botao.replaceChildren(desenho(exploradorSVG(cor, { ...atual, [campo]: valor }, GRUPOS[campo][1])));
    }
  }

  for (const campo of Object.keys(GRUPOS) as (keyof Aparencia)[]) {
    const [titulo, , nomes] = GRUPOS[campo];
    opcoes.append(h('div', { class: 'editor-grupo', role: 'radiogroup', 'aria-label': titulo },
      h('b', { 'aria-hidden': 'true' }, titulo),
      ...OPCOES[campo].map((valor) => h('button', {
        type: 'button', role: 'radio', 'data-campo': campo, 'data-valor': valor, 'aria-label': (nomes as Record<string, string>)[valor]!,
        onclick: () => {
          atual = { ...atual, [campo]: valor };
          pintar();
        },
      })),
    ));
  }

  const surpresa = h('button', { type: 'button', class: 'botao amarelo', onclick: () => {
    atual = sortearAparencia(atual);
    pintar();
  } }, 'Surpresa!');
  const pronto = h('button', { type: 'button', class: 'botao verde' }, 'Pronto');
  const dialogo = abrirDialogo('Meu boneco', h('div', { class: 'editor' }, palco, opcoes, h('div', { class: 'acoes' }, surpresa, pronto)));
  dialogo.classList.add('dialogo-boneco');
  pronto.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('close', () => aoFechar(atual));
  pintar();

  // Sem WebGL, fica o desenho.
  carregarPrevia().then((pronta) => {
    if (!dialogo.open) return;
    previa = pronta.previa;
    palco.replaceChildren(pronta.canvas);
    pintar();
    previa.redesenhar();
  }).catch(() => {});
}
