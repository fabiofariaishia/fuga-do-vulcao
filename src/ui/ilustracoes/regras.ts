/** Desenhos das páginas do "Como jogar" (quadro 360x200). */
import { CATALOGO_CARTAS, CATALOGO_CASAS } from '../catalogo';
import { dadoSVG, exploradorSVG } from '../desenhos';

const TRACO = '#2b1a12';
const quadro = (miolo: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200">${miolo}</svg>`;
/** Encaixa um SVG pronto dentro do quadro. */
const por = (marcacao: string, x: number, y: number, l: number, a: number) =>
  marcacao.replace(/ width="96" height="96"/, '').replace('<svg ', `<svg x="${x}" y="${y}" width="${l}" height="${a}" `);
const seta = (x: number, y: number) =>
  `<path d="M${x} ${y}h30m-12-12l13 12-13 12" fill="none" stroke="${TRACO}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
const passo = (x: number, n: number) =>
  `<circle cx="${x}" cy="174" r="17" fill="${TRACO}"/><text x="${x}" y="175" font-size="22" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="central" font-family="sans-serif">${n}</text>`;

export const objetivo = () => quadro(
  por(CATALOGO_CASAS.inicio.icone(), 14, 70, 90, 90) +
  [120, 152, 184, 216].map((x, i) => `<ellipse cx="${x}" cy="${150 - (i % 2) * 14}" rx="13" ry="8" fill="#fff1d2" stroke="${TRACO}" stroke-width="3"/>`).join('') +
  por(exploradorSVG('vermelho'), 140, 58, 56, 72) + por(CATALOGO_CASAS.barco.icone(), 246, 54, 104, 104));

export const vez = () => quadro(
  por(CATALOGO_CARTAS.botas.icone(), 16, 52, 82, 82) + passo(57, 1) + seta(106, 93) +
  por(dadoSVG(5), 146, 55, 72, 78) + passo(182, 2) + seta(230, 93) +
  por(exploradorSVG('azul'), 274, 36, 74, 100) + passo(310, 3));

// o dedo puxa para trás da cratera, como um estilingue
export const mira = () => quadro(
  `<path d="M76 182l48-106h40l48 106z" fill="#7a4a34" stroke="${TRACO}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M124 76h40l-7 30-10-14-9 22-8-18z" fill="#ff6b1a"/>
  <path d="M156 62Q232-14 300 132" fill="none" stroke="${TRACO}" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round"/>
  <ellipse cx="304" cy="170" rx="46" ry="16" fill="#ff7a1a" opacity=".5" stroke="#b8301c" stroke-width="3" stroke-dasharray="8 8"/>` +
  por(CATALOGO_CARTAS.bolaDeFogo.icone(), 190, 4, 60, 60) + por(exploradorSVG('verde'), 278, 100, 52, 68) +
  `<path d="M140 68L48 112" stroke="#b8301c" stroke-width="5" stroke-dasharray="10 8" stroke-linecap="round"/>
  <path d="M22 156l18-28" stroke="#eab385" stroke-width="18" stroke-linecap="round"/><circle cx="44" cy="116" r="17" fill="#eab385" stroke="${TRACO}" stroke-width="3"/>
  <path d="M74 122l-20 10m0 0l5-13m-5 13l14 2" fill="none" stroke="#b8301c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);

export const lava = () => quadro(
  `<path d="M0 20q60 0 90 70t96 56v54H0z" fill="#ff6b1a" stroke="${TRACO}" stroke-width="4"/>
  <path d="M0 62q44 6 70 62t80 46v30H0z" fill="#ffb21a"/>
  <circle cx="36" cy="96" r="11" fill="#fff0a0"/><circle cx="96" cy="164" r="8" fill="#fff0a0"/>` +
  por(exploradorSVG('amarelo'), 208, 84, 72, 94) +
  `<path d="M188 110h-18M192 134h-28M190 158h-20" stroke="${TRACO}" stroke-width="5" stroke-linecap="round"/>` + seta(300, 140));
