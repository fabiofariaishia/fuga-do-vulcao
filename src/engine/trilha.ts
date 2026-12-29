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

const TIPOS: Readonly<Record<number, TipoCasa>> = {
  0: 'inicio', 3: 'bau', 5: 'catapulta', 6: 'buraco', 7: 'vulcao', 8: 'buraco', 9: 'buraco', 10: 'bau', 11: 'dadoDourado',
  12: 'vulcao', 13: 'evento', 15: 'buraco', 16: 'macaco', 17: 'bau', 18: 'buraco', 19: 'escudo',
  20: 'areiaMovedica', 21: 'areiaMovedica', 23: 'vulcao', 24: 'buraco', 25: 'cipo', 26: 'areiaMovedica',
  27: 'desmorona', 28: 'bau', 29: 'buraco', 30: 'buraco', 31: 'vulcao', 32: 'jogaDeNovo', 33: 'buraco',
  34: 'buraco', 35: 'vulcao', 36: 'buraco', 37: 'areiaMovedica', 38: 'bau', 39: 'buraco', 40: 'buraco', 41: 'vulcao',
  42: 'evento', 43: 'desmorona', 44: 'buraco', 45: 'bau', 46: 'macaco', 47: 'escudo', 48: 'buraco',
  49: 'vulcao', 50: 'redemoinho', 51: 'areiaMovedica', 52: 'bau', 53: 'vulcao', 54: 'buraco',
  55: 'areiaMovedica', 56: 'buraco', 57: 'vulcao', 58: 'buraco', 59: 'barco',
};
/** Atalhos: mais curtos e mais perigosos. */
const ATALHOS: readonly { de: number; ate: number; raio: number; tipos: TipoCasa[] }[] = [
  { de: 14, ate: 22, raio: 3.9, tipos: ['desmorona', 'vulcao', 'desmorona'] },
  { de: 36, ate: 44, raio: 6.9, tipos: ['macaco', 'areiaMovedica', 'bau'] },
];
/** Para onde o cipó leva. */
export const CIPO: Readonly<Record<number, number>> = { 25: 33 };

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
export const SAIDA_RAPIDA = 31;
/** A lava sobe no começo de cada rodada a partir de `inicio`, `passo` casas por vez. */
export const LAVA: Readonly<Record<Modo, { inicio: number; passo: number }>> = {
  aventura: { inicio: 13, passo: 2.3 },
  rapido: { inicio: 3, passo: 3.6 },
};

/** Casa de trás de cada casa (no encontro dos caminhos, a do principal). */
export const ANTERIORES: readonly (number | undefined)[] = CASAS.map(
  (c) => CASAS.find((a) => a.proximas.includes(c.id))?.id,
);
