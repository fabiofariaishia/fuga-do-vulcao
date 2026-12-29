/** As roupas do boneco: leitura do que foi salvo, sorteio e roupas dos robôs. A cor é sempre a do jogador. */
import { APARENCIA_PADRAO, BLUSAS, CHAPEUS, CORPOS, PARTES_DE_BAIXO, type Aparencia } from '../shared/config';

export const OPCOES: { readonly [K in keyof Aparencia]: readonly Aparencia[K][] } = {
  corpo: CORPOS, chapeu: CHAPEUS, blusa: BLUSAS, baixo: PARTES_DE_BAIXO,
};
const CAMPOS = Object.keys(OPCOES) as (keyof Aparencia)[];

/** Monta uma aparência escolhendo o valor de cada campo. */
const montar = (valor: (campo: keyof Aparencia, opcoes: readonly string[]) => string): Aparencia =>
  Object.fromEntries(CAMPOS.map((c) => [c, valor(c, OPCOES[c])])) as unknown as Aparencia;

/** Dado salvo é entrada não confiável: o que não for uma das opções vira o padrão. */
export function lerAparencia(valor: unknown): Aparencia {
  const bruto = (typeof valor === 'object' && valor !== null ? valor : {}) as Record<string, unknown>;
  return montar((c, opcoes) => opcoes.find((o) => o === bruto[c]) ?? APARENCIA_PADRAO[c]);
}

export function sortearAparencia(atual: Aparencia, aleatorio: () => number = Math.random): Aparencia {
  const nova = montar((_, opcoes) => opcoes[Math.floor(aleatorio() * opcoes.length)]!);
  // "Surpresa!" sempre muda alguma coisa.
  if (CAMPOS.every((c) => nova[c] === atual[c])) nova.chapeu = CHAPEUS[(CHAPEUS.indexOf(nova.chapeu) + 1) % CHAPEUS.length]!;
  return nova;
}

/** Cada robô fica com o que menos se vê entre os que já estão vestidos. */
export function aparenciasDosRobos(quantos: number, jaUsadas: readonly Aparencia[]): Aparencia[] {
  const usadas = [...jaUsadas];
  return Array.from({ length: quantos }, (_, robo) => {
    const nova = montar((c, opcoes) => {
      const vezes = (o: string) => usadas.filter((a) => a[c] === o).length;
      // no empate, cada robô começa a procurar num ponto diferente
      const emRoda = opcoes.map((_o, i) => opcoes[(i + robo) % opcoes.length]!);
      return emRoda.reduce((melhor, o) => (vezes(o) < vezes(melhor) ? o : melhor));
    });
    usadas.push(nova);
    return nova;
  });
}
