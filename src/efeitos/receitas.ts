/** Receitas dos sons: só dados, sem WebAudio. */
export interface Camada {
  tipo: 'tom' | 'ruido';
  /** Segundos a partir do começo do som. */
  inicio: number;
  duracao: number;
  volume: number;
  /** Frequência do tom, ou centro do filtro do ruído (Hz). */
  freq: number;
  /** Se presente, a frequência desliza até este valor. */
  freqFinal?: number;
  onda?: OscillatorType;
}

export type NomeDoSom =
  | 'dado' | 'passo' | 'carta' | 'catapulta' | 'cipo' | 'buraco' | 'areia' | 'macaco' | 'escudo' | 'banana'
  | 'mira' | 'lancamento' | 'assobio' | 'explosao' | 'terremoto' | 'vento' | 'lava' | 'troca' | 'bom'
  | 'eliminado' | 'suaVez' | 'toque' | 'vitoria';

export const DURACAO_PADRAO_DO_DADO = 850;

const tom = (
  inicio: number, duracao: number, volume: number, freq: number, freqFinal?: number, onda: OscillatorType = 'sine',
): Camada => ({ tipo: 'tom', inicio, duracao, volume, freq, freqFinal, onda });

const ruido = (inicio: number, duracao: number, volume: number, freq: number): Camada =>
  ({ tipo: 'ruido', inicio, duracao, volume, freq });

/** Pancada de plástico: tom que cai depressa mais um estalido filtrado. */
const batida = (inicio: number, freq: number, volume: number, duracao = 0.07): Camada[] => [
  tom(inicio, duracao, volume, freq, freq * 0.55, 'triangle'),
  ruido(inicio, 0.025, volume * 0.8, freq * 6),
];

/** Nota de xilofone de brinquedo: fundamental e um harmônico curto. */
const nota = (inicio: number, freq: number, duracao: number, volume: number): Camada[] => [
  tom(inicio, duracao, volume, freq),
  tom(inicio, duracao * 0.5, volume * 0.25, freq * 3),
];

/** Chacoalho e três quiques nos instantes em que a cena encosta o dado na mesa. */
function dado(ms: number): Camada[] {
  const d = Math.min(3000, Math.max(200, Number.isFinite(ms) ? ms : DURACAO_PADRAO_DO_DADO)) / 1000;
  const estalidos = Math.max(5, Math.round((0.34 * d) / 0.042));
  const chacoalho = Array.from({ length: estalidos }, (_, i) =>
    // altura e força variam em ciclo fixo, para o chacoalho não soar mecânico
    ruido((i / estalidos) * 0.34 * d, 0.022, 0.3 + 0.08 * ((i * 3) % 4), 2200 + 450 * ((i * 5) % 7)),
  );
  return [
    ...chacoalho,
    ...batida(0.4 * d, 330, 0.55),
    ...batida(0.8 * d, 290, 0.4),
    ...batida(0.97 * d, 260, 0.25, 0.05),
  ];
}

/** Sobe um quarto de tom por casa, até meia oitava. */
function passo(casa: number): Camada[] {
  return batida(0, 520 * 2 ** (Math.min(12, Math.max(0, casa)) / 24), 0.38, 0.06);
}

/** Elástico esticando: quanto mais força, mais agudo. */
function mira(forca: number): Camada[] {
  const f = 200 + 5 * Math.min(100, Math.max(0, forca));
  return [tom(0, 0.09, 0.22, f, f * 1.18, 'triangle')];
}

/** Sons de brinquedo: graves e médios, sem nada estridente nem assustador. */
const RECEITAS: Record<Exclude<NomeDoSom, 'dado' | 'passo' | 'mira'>, () => Camada[]> = {
  carta: () => [ruido(0, 0.12, 0.3, 1800), ...nota(0.08, 659.3, 0.14, 0.3), ...nota(0.17, 987.8, 0.24, 0.3)],
  catapulta: () => [...batida(0, 190, 0.55, 0.1), tom(0.1, 0.5, 0.34, 240, 920, 'triangle')],
  cipo: () => [
    tom(0, 0.28, 0.32, 330, 660, 'triangle'),
    tom(0.28, 0.28, 0.3, 660, 390, 'triangle'),
    ...nota(0.56, 880, 0.3, 0.28),
  ],
  buraco: () => [tom(0, 0.55, 0.36, 620, 120), ...batida(0.57, 130, 0.5, 0.18)],
  areia: () => [
    ruido(0, 0.6, 0.28, 650),
    tom(0.05, 0.22, 0.36, 180, 280),
    tom(0.3, 0.22, 0.32, 160, 250),
    tom(0.55, 0.3, 0.3, 200, 100),
  ],
  macaco: () => [0, 0.13, 0.32, 0.45].map((t, i) =>
    tom(t, 0.11, 0.3, i < 2 ? 390 : 560, i < 2 ? 520 : 760, 'triangle')),
  escudo: () => [ruido(0, 0.05, 0.3, 3200), ...nota(0, 523.3, 0.3, 0.3), ...nota(0.08, 784, 0.35, 0.28), ...nota(0.16, 1046.5, 0.45, 0.24)],
  banana: () => [tom(0, 0.3, 0.34, 950, 240, 'triangle'), tom(0.3, 0.18, 0.34, 240, 480, 'triangle'), ...batida(0.5, 200, 0.45, 0.1)],
  lancamento: () => [ruido(0, 0.24, 0.45, 900), tom(0, 0.2, 0.4, 150, 430, 'triangle')],
  assobio: () => [tom(0, 0.7, 0.2, 1350, 520)],
  explosao: () => [tom(0, 0.42, 0.38, 160, 60), ruido(0, 0.38, 0.27, 380), ruido(0.03, 0.22, 0.14, 1300)],
  terremoto: () => [
    ruido(0, 1, 0.42, 170),
    ...[0, 0.17, 0.34, 0.51, 0.68].map((t, i) => tom(t, 0.22, 0.4, i % 2 ? 98 : 82, 64, 'triangle')),
  ],
  vento: () => [ruido(0, 0.95, 0.3, 560), ruido(0.25, 0.65, 0.22, 1150), tom(0.1, 0.8, 0.1, 440, 700)],
  lava: () => [
    ruido(0, 0.95, 0.24, 300),
    ...[0, 0.18, 0.33, 0.55, 0.74].map((t, i) => tom(t, 0.14, 0.34, 120 + 25 * ((i * 3) % 4), 300)),
  ],
  troca: () => [523.3, 784, 659.3, 987.8].flatMap((f, i) => nota(i * 0.11, f, 0.2, 0.3)),
  bom: () => [...nota(0, 784, 0.14, 0.3), ...nota(0.1, 987.8, 0.14, 0.3), ...nota(0.2, 1174.7, 0.34, 0.3)],
  eliminado: () => [...nota(0, 587.3, 0.2, 0.3), ...nota(0.2, 493.9, 0.2, 0.3), ...nota(0.4, 392, 0.5, 0.3)],
  suaVez: () => [...nota(0, 587.3, 0.14, 0.34), ...nota(0.11, 784, 0.26, 0.34)],
  toque: () => batida(0, 720, 0.34, 0.05),
  vitoria: () => [
    ...[523.3, 659.3, 784, 1046.5].flatMap((f, i) => nota(i * 0.13, f, 0.22, 0.34)),
    ...[523.3, 659.3, 784, 1046.5].flatMap((f) => nota(0.56, f, 0.7, 0.16)),
  ],
};

/** `parametro`: duração em ms (dado), número da casa (passo) ou força de 0 a 100 (mira). */
export function receita(nome: NomeDoSom, parametro?: number): Camada[] {
  if (nome === 'dado') return dado(parametro ?? DURACAO_PADRAO_DO_DADO);
  if (nome === 'passo') return passo(parametro ?? 0);
  if (nome === 'mira') return mira(parametro ?? 50);
  return RECEITAS[nome]();
}
