import { MAX_CARTAS, type TipoCarta, type TipoCasa } from '../../engine/tipos';
import { CATALOGO_CARTAS, CATALOGO_CASAS, CATALOGO_EVENTOS, type ItemCatalogo } from '../catalogo';
import type { Tela } from '../contexto';
import { desenho, h } from '../dom';
import { ICONES } from '../desenhos';
import { lava, mira, objetivo, vez } from '../ilustracoes/regras';
import { moldura } from './moldura';

const casas = (...tipos: TipoCasa[]) => tipos.map((t) => CATALOGO_CASAS[t]);

const grade = (itens: ItemCatalogo[]) =>
  h('ul', { class: 'itens' }, ...itens.map((i) =>
    h('li', { class: `item tom-${i.tom}` }, desenho(i.icone(), 'desenho icone'), h('b', {}, i.nome), h('small', {}, i.texto))));
const cena = (marcacao: string) => desenho(marcacao, 'desenho cena-regra');

interface Pagina {
  titulo: string;
  texto: string;
  figura: () => HTMLElement;
}

const PAGINAS: Pagina[] = [
  { titulo: 'Fuja do vulcão!', texto: 'Saia do templo. Quem chegar primeiro ao barco vence.', figura: () => cena(objetivo()) },
  { titulo: 'Na sua vez', texto: 'Use uma carta, se quiser. Lance o dado e ande.', figura: () => cena(vez()) },
  {
    titulo: 'Casas boas', texto: 'Parou nelas? Sorte sua!',
    figura: () => grade(casas('catapulta', 'cipo', 'dadoDourado', 'escudo', 'bau', 'jogaDeNovo')),
  },
  {
    titulo: 'Casas ruins', texto: 'Cuidado onde pisa!',
    figura: () => grade(casas('buraco', 'areiaMovedica', 'redemoinho', 'desmorona', 'macaco')),
  },
  {
    titulo: 'Surpresas', texto: 'Na casa de surpresa, algo acontece com todos.',
    figura: () => grade(Object.values(CATALOGO_EVENTOS)),
  },
  {
    titulo: 'Cartas', texto: `Guarde até ${MAX_CARTAS} cartas. Todo mundo vê.`,
    figura: () => grade((Object.keys(CATALOGO_CARTAS) as TipoCarta[]).map((c) => CATALOGO_CARTAS[c])),
  },
  {
    titulo: 'Como se defender', texto: 'Nada segura o terremoto nem a lava.',
    figura: () => grade([CATALOGO_CASAS.escudo, CATALOGO_CARTAS.nemVem]),
  },
  { titulo: 'Mira', texto: 'Na casa do vulcão, puxe para trás e solte. Quem for atingido volta 3 casas. Sua bola nunca acerta você.', figura: () => cena(mira()) },
  {
    titulo: 'A lava sobe', texto: 'Corra! Quem a lava alcança perde uma carta e pula para a frente. Sem a ajuda "Ninguém sai", sai do jogo.',
    figura: () => cena(lava()),
  },
];

export function telaComoJogar(): Tela {
  let atual = 0;
  const folha = h('section', { class: 'painel folha', 'aria-live': 'polite' });
  const marcas = h('div', { class: 'marcas', 'aria-hidden': 'true' }, ...PAGINAS.map(() => h('i')));
  const conta = h('span', { class: 'conta' });
  const anterior = h('button', { type: 'button', class: 'botao', onclick: () => ir(atual - 1) }, desenho(ICONES.voltar), 'Antes');
  const proxima = h('button', {
    type: 'button', class: 'botao lava',
    onclick: () => (atual === PAGINAS.length - 1 ? (window.location.hash = '#/partida') : ir(atual + 1)),
  });

  function ir(n: number): void {
    atual = Math.max(0, Math.min(PAGINAS.length - 1, n));
    const { titulo, texto, figura } = PAGINAS[atual]!;
    folha.replaceChildren(h('h2', {}, titulo), figura(), h('p', {}, texto));
    [...marcas.children].forEach((m, i) => m.classList.toggle('aqui', i === atual));
    conta.textContent = `${atual + 1} de ${PAGINAS.length}`;
    anterior.disabled = atual === 0;
    const fim = atual === PAGINAS.length - 1;
    proxima.replaceChildren(fim ? 'Jogar!' : 'Próxima', desenho(fim ? ICONES.jogar : ICONES.avancar));
    window.scrollTo(0, 0);
  }
  ir(0);

  return {
    el: moldura('como-jogar', 'Como jogar',
      h('div', { class: 'corpo' }, folha),
      h('nav', { class: 'rodape paginas', 'aria-label': 'Páginas' }, anterior, h('div', { class: 'onde' }, marcas, conta), proxima),
    ),
  };
}
