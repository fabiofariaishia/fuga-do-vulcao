/** O caminho da ilha: espiral do templo, ao pé do vulcão, até o barco na praia. */
import type { Modo } from '../shared/config';
import type { Casa, TipoCasa } from './tipos';

export const TOTAL_PRINCIPAL = 60;
export const INICIO = 0;
export const BARCO = TOTAL_PRINCIPAL - 1;
const VOLTAS = 1.75;
const RAIO_INICIAL = 4.6;
const RAIO_FINAL = 10.4;

/** Alcance da bola de fogo e raio em que ela atinge alguém, em unidades do chão. */
export const ALCANCE_MINIMO = 3.6;
export const ALCANCE_MAXIMO = 11;
export const RAIO_DO_IMPACTO = 1.5;

/** Um terço de casas comuns, no máximo 7 buracos (nunca perto um do outro) e nenhum tipo em sequência. */
const TIPOS: Readonly<Record<number, TipoCasa>> = {
  0: 'inicio', 1: 'bau', 2: 'dadoDourado', 3: 'vulcao', 5: 'escudo', 6: 'bau', 7: 'vulcao', 9: 'buraco',
  10: 'desmorona', 11: 'evento', 13: 'jogaDeNovo', 15: 'macaco', 17: 'vulcao', 18: 'buraco', 19: 'catapulta',
  21: 'areiaMovedica', 23: 'catapulta', 24: 'vulcao', 25: 'cipo', 26: 'jogaDeNovo', 28: 'vulcao', 29: 'bau',
  31: 'vulcao', 32: 'desmorona', 33: 'evento', 34: 'buraco', 36: 'vulcao', 37: 'desmorona', 38: 'evento',
  40: 'buraco', 42: 'bau', 44: 'vulcao', 46: 'redemoinho', 48: 'buraco', 50: 'macaco', 51: 'escudo', 52: 'buraco',
  54: 'evento', 56: 'buraco', 57: 'areiaMovedica', 59: 'barco',
};
/** Atalhos: mais curtos e mais perigosos. */
const ATALHOS: readonly { de: number; ate: number; raio: number; tipos: TipoCasa[] }[] = [
  { de: 14, ate: 22, raio: 3.9, tipos: ['areiaMovedica', 'comum', 'redemoinho'] },
  { de: 36, ate: 44, raio: 6.9, tipos: ['dadoDourado', 'areiaMovedica', 'redemoinho'] },
];
/** Para onde o cipó leva. */
export const CIPO: Readonly<Record<number, number>> = { 25: 30 };

const duas = (n: number) => Math.round(n * 100) / 100;

/** Ângulo em que a espiral já percorreu a fração `f` do comprimento. */
function anguloEm(f: number): number {
  const total = VOLTAS * 2 * Math.PI;
  const k = (RAIO_FINAL - RAIO_INICIAL) / total;
  const comprimento = (a: number) => RAIO_INICIAL * a + (k * a * a) / 2;
  const alvo = f * comprimento(total);
  return (Math.sqrt(RAIO_INICIAL ** 2 + 2 * k * alvo) - RAIO_INICIAL) / k;
}

function montar(): Casa[] {
  const total = VOLTAS * 2 * Math.PI;
  const angulos = Array.from({ length: TOTAL_PRINCIPAL }, (_, i) => anguloEm(i / BARCO));
  const casas: Casa[] = angulos.map((a, id) => {
    const raio = RAIO_INICIAL + ((RAIO_FINAL - RAIO_INICIAL) * a) / total;
    return {
      id, tipo: TIPOS[id] ?? 'comum', x: duas(raio * Math.cos(a)), z: duas(raio * Math.sin(a)),
      proximas: id === BARCO ? [] : [id + 1], avanco: id / BARCO,
    };
  });
  for (const { de, ate, raio, tipos } of ATALHOS) {
    casas[de]!.proximas.push(casas.length);
    tipos.forEach((tipo, i) => {
      const f = (i + 1) / (tipos.length + 1);
      const a = angulos[de]! + (angulos[ate]! - angulos[de]!) * f;
      const id = casas.length;
      casas.push({
        id, tipo, x: duas(raio * Math.cos(a)), z: duas(raio * Math.sin(a)),
        proximas: [i === tipos.length - 1 ? ate : id + 1], avanco: (de + (ate - de) * f) / BARCO,
      });
    });
  }
  return casas;
}

export const CASAS: readonly Casa[] = montar();

/** Desvio máximo da queda quando a mira não é assistida. */
export const DESVIO_DA_MIRA = 0.8;

/** A lava para aqui: a casa 58 e o barco nunca são cobertos. */
export const ULTIMA_DA_LAVA = BARCO - 2;

/** Casa de saída no modo rápido. */
export const SAIDA_RAPIDA = 27;
/** A lava sobe no começo de cada rodada a partir de `inicio`, `passo` casas por vez. */
export const LAVA: Readonly<Record<Modo, { inicio: number; passo: number }>> = {
  aventura: { inicio: 12, passo: 4 },
  rapido: { inicio: 3, passo: 3.6 },
};

/** Casa de trás de cada casa (no encontro dos caminhos, a do principal). */
export const ANTERIORES: readonly (number | undefined)[] = CASAS.map(
  (c) => CASAS.find((a) => a.proximas.includes(c.id))?.id,
);
