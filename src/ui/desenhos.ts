import type { Cor } from '../shared/config';
import { HEX_COR, SIMBOLO_COR } from './cores';

/* Desenhos SVG fixos: o explorador de cada cor, o dado e os ícones dos botões. */

/** Explorador de chapéu, com a cor e o símbolo do jogador na camisa. */
export function exploradorSVG(cor: Cor): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 60" stroke="#2b1a12" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
  <ellipse cx="24" cy="56" rx="17" ry="3.5" fill="#000" opacity=".22" stroke="none"/>
  <path d="M15 44h7v11h-9zM26 44h7l2 11h-9z" fill="#6e4526"/>
  <rect x="7" y="27" width="9" height="16" rx="4" fill="#a8662f"/>
  <path d="M14 46c-1-14 2-21 10-21s11 7 10 21z" fill="${HEX_COR[cor]}"/>
  <circle cx="24" cy="19" r="10" fill="#eab385"/>
  <path d="M12 14c0-15 24-15 24 0z" fill="#e8cf8f"/><path d="M7 15h34" fill="none" stroke-width="4"/>
  <path d="M13 11h22" fill="none" stroke="${HEX_COR[cor]}" stroke-width="3.500"/>
  <path d="M20 20v.500M28 20v.500M21 24q3 2.500 6 0" fill="none"/>
  <text x="24" y="39" font-size="11" fill="#fff" stroke="none" text-anchor="middle" dominant-baseline="central" font-family="sans-serif">${SIMBOLO_COR[cor]}</text></svg>`;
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
