/** O caminho da ilha: espiral do templo, ao pé do vulcão, até o barco na praia. */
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
export const RAIO_DO_IMPACTO = 1.4;

const TIPOS: Readonly<Record<number, TipoCasa>> = {
  0: 'inicio', 3: 'bau', 5: 'catapulta', 7: 'vulcao', 9: 'buraco', 11: 'dadoDourado', 13: 'evento',
  16: 'macaco', 17: 'bau', 19: 'escudo', 21: 'areiaMovedica', 23: 'vulcao', 25: 'cipo', 27: 'desmorona',
  28: 'bau', 30: 'redemoinho', 32: 'jogaDeNovo', 34: 'buraco', 35: 'vulcao', 38: 'bau', 40: 'catapulta',
  42: 'evento', 43: 'desmorona', 46: 'macaco', 47: 'escudo', 49: 'vulcao', 51: 'areiaMovedica', 52: 'bau',
  54: 'redemoinho', 56: 'buraco', 57: 'vulcao', 59: 'barco',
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
