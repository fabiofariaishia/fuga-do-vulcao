/**
 * Mede o ritmo e o equilíbrio do jogo. Rodar com: npx vite-node tests/medicao/balanco.ts [partidas]
 */
import { AJUDAS, CORES, REGRAS_PADRAO, type Estilo, type Modo, type Nivel, type Regras } from '../../src/shared/config';
import { disputa, jogarPartida } from './partidas';

const PARTIDAS = Number(process.argv[2] ?? 600);
const SEGUNDOS_POR_VEZ = 7;
const quantil = (v: number[], q: number) => [...v].sort((a, b) => a - b)[Math.floor(q * (v.length - 1))]!;
const media = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const n1 = (v: number) => v.toFixed(1);
const pc = (v: number) => `${(100 * v).toFixed(1)}%`;

function medir(regras: Regras, jogadores: number, nivel: Nivel) {
  const niveis = Object.fromEntries(CORES.slice(0, jogadores).map((c) => [c, nivel]));
  const lancamentos: number[] = [];
  const rodadas: number[] = [];
  const trocas: number[] = [];
  const bolas: number[] = [];
  const porPosicao = Array<number>(jogadores).fill(0);
  let pelaLava = 0;
  for (let s = 0; s < PARTIDAS; s++) {
    let lider: string | null = null;
    let t = 0;
    let b = 0;
    let lavaNaPraia = false;
    const { inicio, fim } = jogarPartida(regras, niveis, s, (e, eventos) => {
      b += eventos.filter((x) => x.tipo === 'bolaDeFogo').length;
      lavaNaPraia ||= e.lava === 1;
      const vivos = e.jogadores.filter((j) => !j.eliminado);
      const maior = Math.max(...vivos.map((j) => j.casa < 60 ? j.casa : 0));
      const primeiros = vivos.filter((j) => j.casa === maior);
      // só conta quando alguém passa a liderar sozinho
      if (primeiros.length === 1 && primeiros[0]!.cor !== lider) {
        if (lider) t++;
        lider = primeiros[0]!.cor;
      }
    });
    lancamentos.push(fim.lancamentos);
    rodadas.push(fim.rodada);
    trocas.push(t);
    bolas.push(b);
    if (lavaNaPraia) pelaLava++;
    porPosicao[inicio.jogadores.findIndex((j) => j.cor === fim.vencedor)]!++;
  }
  const min = (l: number) => n1((l * SEGUNDOS_POR_VEZ) / 60);
  return {
    lancamentos: n1(media(lancamentos)),
    'min (média)': min(media(lancamentos)),
    'min (10%-90%)': `${min(quantil(lancamentos, 0.1))}-${min(quantil(lancamentos, 0.9))}`,
    rodadas: n1(media(rodadas)),
    'trocas de líder': n1(media(trocas)),
    'bolas de fogo': n1(media(bolas)),
    'fim pela lava': pc(pelaLava / PARTIDAS),
    'vitórias por ordem': porPosicao.map((v) => pc(v / PARTIDAS)).join(' / '),
  };
}

for (const modo of ['aventura', 'rapido'] as Modo[]) {
  for (const jogadores of [4, 3, 2]) {
    console.log(modo, `${jogadores} médios`, 'familia', JSON.stringify(medir(REGRAS_PADRAO[modo], jogadores, 'medio')));
  }
  for (const estilo of ['criancas', 'desafio'] as Estilo[]) {
    console.log(modo, '4 médios', estilo, JSON.stringify(medir({ modo, ...AJUDAS[estilo] }, 4, 'medio')));
  }
}
const duelos = Math.min(PARTIDAS, 600);
for (const [a, b] of [['medio', 'facil'], ['dificil', 'medio'], ['dificil', 'facil']] as const) {
  console.log(`${a} x ${b}: ${pc(disputa(a, b, duelos))}`);
}
