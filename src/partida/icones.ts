/** Ícones dos botões do tabuleiro. SVG fixo do próprio código. */
const traco = (d: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

const ALTO_FALANTE = 'M4 9h4l5-4v14l-5-4H4z';
const NOTA = 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0';

export const ICONES_DO_SOM = {
  som: traco(`${ALTO_FALANTE}M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11`),
  somDesligado: traco(`${ALTO_FALANTE}M16 9l6 6M22 9l-6 6`),
  musica: traco(NOTA),
  musicaDesligada: traco(`${NOTA}M3 3l18 18`),
  pausa: traco('M9 6v12M15 6v12'),
};
