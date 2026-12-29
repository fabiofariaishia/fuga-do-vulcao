/**
 * Lista única das faixas: telas, tocador e créditos saem daqui.
 * Para incluir ou tirar uma: edite esta lista, o arquivo em public/musicas (ver
 * scripts/converter-musicas.mjs) e public/musicas/CREDITOS.md.
 */
export interface Faixa {
  /** Guardado nos ajustes; é também o nome do arquivo (`<id>.ogg`). */
  id: string;
  /** Nome na tela. */
  nome: string;
  titulo: string;
  autor: string;
  pagina: string;
}

const faixa = (id: string, nome: string, titulo: string, autor: string, pagina: string): Faixa =>
  ({ id, nome, titulo, autor, pagina: `https://opengameart.org/${pagina}` });

export const FAIXAS: readonly Faixa[] = [
  faixa('ilha', 'Ilha tropical', 'Tropical Island', 'Juhani Junkala', 'content/jrpg-pack-1-exploration'),
  faixa('selva', 'Festa na selva', 'Joyful Jungle', 'MintoDog', 'content/joyful-jungle'),
  faixa('piratas', 'Navio pirata', "Pirate's Orchestra", 'Dizzy Crow', 'content/pirates-orchestra-208'),
  faixa('trilha', 'Trilha na mata', 'Grasslands', 'Juhani Junkala', 'content/jrpg-pack-1-exploration'),
  faixa('tesouro', 'Caça ao tesouro', 'Treasure Hunter', 'TAD', 'content/treasure-hunter'),
  faixa('bambu', 'Tambores de bambu', 'Bamboo Blitz', 'Tsorthan Grove', 'content/bamboo-blitz'),
  faixa('espreita', 'Pé ante pé', 'Sneaking Around', 'Juhani Junkala', 'content/jrpg-pack-1-exploration'),
  faixa('lava', 'Corrida da lava', 'Determined Pursuit', 'Emma_MA', 'content/determined-pursuit-epic-orchestra-loop'),
];

/** Escolha especial: todas menos a de tensão, em ordem embaralhada. */
export const VARIAR = 'variar';

/** Toca quando a lava está perto (`Musica.tensao`). */
export const FAIXA_TENSAO = 'lava';

export const arquivoDaFaixa = (id: string): string => `musicas/${id}.ogg`;
