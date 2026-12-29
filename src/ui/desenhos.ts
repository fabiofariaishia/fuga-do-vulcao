import { APARENCIA_PADRAO, type Aparencia, type Cor } from '../shared/config';
import { HEX_COR, SIMBOLO_COR } from './cores';

/* Desenhos SVG fixos: o boneco de cada jogador, o dado e os ícones dos botões. */

/** Mistura a cor do jogador com branco (claro) ou preto (escuro): a roupa toda sai dela. */
function tom(hex: string, com: 'claro' | 'escuro', quanto: number): string {
  const alvo = com === 'claro' ? 255 : 0;
  return `#${[1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(v + (alvo - v) * quanto).toString(16).padStart(2, '0');
  }).join('')}`;
}

const PELE = '#eab385';
const CABELO = '#5a3418';

function chapeu(modelo: Aparencia['chapeu'], cor: string): string {
  const claro = tom(cor, 'claro', 0.55);
  const escuro = tom(cor, 'escuro', 0.4);
  switch (modelo) {
    case 'explorador':
      return `<path d="M13 13c0-15 22-15 22 0z" fill="${claro}"/><path d="M8 14h32" fill="none" stroke-width="4"/><path d="M14 10h20" fill="none" stroke="${cor}" stroke-width="3.5"/>`;
    case 'palha':
      return `<ellipse cx="24" cy="12.5" rx="20" ry="4.5" fill="${claro}"/><path d="M15 12c-1-12 19-12 18 0z" fill="${claro}"/><path d="M15.5 10h17" fill="none" stroke="${escuro}" stroke-width="3"/><path d="M7 13l4-1M17 15l3-1M28 15l3-1M38 13l3-1M20 5l2 1M27 5l-2 1" fill="none" stroke="${cor}" stroke-width="1.2"/>`;
    case 'bone':
      return `<path d="M13 14c0-15 22-15 22 0z" fill="${cor}"/><path d="M32 11c8-1 13 1 13 4-5 1-9 0-13-1z" fill="${escuro}"/><circle cx="24" cy="3" r="2" fill="${claro}"/><path d="M24 4v8" fill="none" stroke="${claro}" stroke-width="1.5"/>`;
    case 'pirata':
      return `<path d="M3 15q8-1 10-9q11-9 22 0q2 8 10 9q-21-6-42 0z" fill="${escuro}"/><circle cx="24" cy="7" r="3" fill="#fff" stroke="none"/><path d="M19 9l10 3M29 9l-10 3" fill="none" stroke="#fff" stroke-width="1.3"/>`;
  }
}

function embaixo(modelo: Aparencia['baixo'], cor: string): string {
  const fundo = tom(cor, 'escuro', 0.3);
  const claro = tom(cor, 'claro', 0.35);
  if (modelo === 'bermuda' || modelo === 'bermudaBolsos') {
    const bolsos = modelo === 'bermudaBolsos'
      ? `<path d="M15.5 45h6v4.5h-6zM26.5 45h6v4.5h-6z" fill="${claro}" stroke-width="1.3"/><path d="M15.5 46.5h6M26.5 46.5h6" fill="none" stroke-width="1.3"/>`
      : '';
    return `<path d="M15 41h18l1.5 11h-8.5l-2-6-2 6h-8.5z" fill="${fundo}"/>${bolsos}`;
  }
  const pregas = modelo === 'saiaPregas'
    ? `<path d="M19 43l-3 8M24 43v8M29 43l3 8" fill="none" stroke="${claro}" stroke-width="2.2"/>`
    : `<path d="M13 48.5h22" fill="none" stroke="${claro}" stroke-width="1.6"/>`;
  return `<path d="M16 41h16l6 11q-14 3-28 0z" fill="${fundo}"/>${pregas}`;
}

const TRONCO = 'M15 43v-9c0-5 4-8 9-8s9 3 9 8v9z';

function blusa(modelo: Aparencia['blusa'], cor: string): string {
  const claro = tom(cor, 'claro', 0.7);
  const escuro = tom(cor, 'escuro', 0.45);
  const corpo = (preenche: string) => `<path d="${TRONCO}" fill="${preenche}"/>`;
  switch (modelo) {
    case 'lisa':
      return corpo(cor);
    case 'listrada':
      return `${corpo(cor)}<path d="M16 31.500h16M16 36h16M16 40.500h16" fill="none" stroke="${claro}" stroke-width="2.200"/>`;
    case 'florida': {
      const flor = ([x, y]: readonly [number, number]) =>
        `<path d="M${x} ${y - 2}v.1M${x} ${y + 2}v.1M${x - 2} ${y}h.1M${x + 2} ${y}h.1" fill="none" stroke="${claro}" stroke-width="2.6"/><circle cx="${x}" cy="${y}" r="1.1" fill="${escuro}" stroke="none"/>`;
      return corpo(cor) + ([[19, 31], [29, 32], [18.5, 39], [29.500, 39.500]] as const).map(flor).join('');
    }
    case 'colete':
      return `${corpo(claro)}<path d="M15 43v-9c0-4 2-6 5-7.500l2 16.500zM33 43v-9c0-4-2-6-5-7.500l-2 16.500z" fill="${escuro}"/>`;
  }
}

/** O boneco do jogador, todo em tons da cor dele, com o símbolo da cor no peito. */
export function exploradorSVG(cor: Cor, aparencia: Aparencia = APARENCIA_PADRAO, caixa = '0 0 48 60'): string {
  const hex = HEX_COR[cor];
  const menina = aparencia.corpo === 'feminino';
  const cabeloAtras = menina ? `<path d="M13 17c-2 9-2 12-5 16q7 3 11-2h10q4 5 11 2c-3-4-3-7-5-16z" fill="${CABELO}"/>` : '';
  const franja = menina
    ? `<path d="M14.500 20c0-13 19-13 19 0q-5-1-8-6q-4 5-11 6z" fill="${CABELO}"/>`
    : `<path d="M14.500 18c0-12 19-12 19 0l-3-3h-13z" fill="${CABELO}"/>`;
  const olhos = menina ? 'M20 20v.500M28 20v.500M17.500 18l2 1M30.500 18l-2 1' : 'M20 20v.500M28 20v.500';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caixa}" stroke="#2b1a12" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
  <ellipse cx="24" cy="57" rx="16" ry="2.800" fill="#000" opacity=".22" stroke="none"/>
  <rect x="7.500" y="29" width="9" height="14" rx="4" fill="#a8662f"/>
  ${cabeloAtras}
  <path d="M17.500 44h5v11h-5zM25.500 44h5v11h-5z" fill="${PELE}"/>
  <path d="M15.500 56.500v-2q0-2 3-2h4v4zM25.500 56.500v-4h4q3 0 3 2v2z" fill="#6e4526"/>
  ${embaixo(aparencia.baixo, hex)}
  <path d="M16 31l-5 9M32 31l5 9" fill="none" stroke-width="6.500"/><path d="M16 31l-5 9M32 31l5 9" fill="none" stroke="${PELE}" stroke-width="3.500"/>
  ${blusa(aparencia.blusa, hex)}
  <circle cx="24" cy="35.500" r="5" fill="${tom(hex, 'escuro', 0.45)}" stroke="#fff" stroke-width="1"/>
  <text x="24" y="35.800" font-size="7.500" fill="#fff" stroke="none" text-anchor="middle" dominant-baseline="central" font-family="sans-serif">${SIMBOLO_COR[cor]}</text>
  <circle cx="24" cy="19" r="9.500" fill="${PELE}"/>${franja}
  <path d="${olhos}M21 24q3 2.500 6 0" fill="none" stroke-width="1.700"/>
  ${chapeu(aparencia.chapeu, hex)}</svg>`;
}

const PONTOS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  1: [[24, 24]],
  3: [[14, 14], [24, 24], [34, 34]],
  5: [[14, 14], [34, 14], [24, 24], [14, 34], [34, 34]],
  6: [[15, 13], [33, 13], [15, 24], [33, 24], [15, 35], [33, 35]],
};

export function dadoSVG(valor: 1 | 3 | 5 | 6): string {
  const pontos = PONTOS[valor]!.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#2b1a12"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 52"><rect x="3" y="7" width="42" height="42" rx="11" fill="#c9a97a"/>
  <rect x="3" y="3" width="42" height="42" rx="11" fill="#fff" stroke="#2b1a12" stroke-width="2"/>${pontos}</svg>`;
}

const traco = (d: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

export const ICONES = {
  voltar: traco('M15 5l-7 7 7 7'),
  avancar: traco('M9 5l7 7-7 7'),
  jogar: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.500v15a1.500 1.500 0 0 0 2.300 1.300l11.500-7.500a1.500 1.500 0 0 0 0-2.600L9.300 3.200A1.500 1.500 0 0 0 7 4.500z"/></svg>',
  parar: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  jogadores: traco('M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 7M18 15c2.500.700 4 2.700 4 6'),
  ajuda: traco('M9 9a3 3 0 1 1 4.500 2.600c-1 .600-1.500 1.200-1.500 2.400M12 18v.100'),
  ajustes: traco('M4 7h10M19 7h1M4 17h1M10 17h10M16.500 4.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM7.500 14.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z'),
  editar: traco('M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3'),
  excluir: traco('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5'),
  mais: traco('M12 5v14M5 12h14'),
  menos: traco('M5 12h14'),
};
