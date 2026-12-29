import { describe, expect, it } from 'vitest';
import { receita, type NomeDoSom } from '../../src/efeitos/receitas';

const NOMES: NomeDoSom[] = [
  'dado', 'passo', 'carta', 'catapulta', 'cipo', 'buraco', 'areia', 'macaco', 'escudo', 'banana', 'mira',
  'lancamento', 'assobio', 'explosao', 'terremoto', 'vento', 'lava', 'troca', 'bom', 'eliminado', 'suaVez', 'toque', 'vitoria',
];
const fim = (nome: NomeDoSom, p?: number) => Math.max(0, ...receita(nome, p).map((c) => c.inicio + c.duracao));

describe('receitas', () => {
  it.each(NOMES)('%s tem camadas válidas, é curto e não é estridente', (nome) => {
    const camadas = receita(nome);
    expect(camadas.length).toBeGreaterThan(0);
    for (const c of camadas) {
      expect(c.inicio).toBeGreaterThanOrEqual(0);
      expect(c.duracao).toBeGreaterThan(0);
      // o ruído de um som dura no máximo o que o amortecedor tem
      if (c.tipo === 'ruido') expect(c.duracao).toBeLessThanOrEqual(1);
      expect(c.volume).toBeGreaterThan(0);
      expect(c.volume).toBeLessThanOrEqual(0.7);
      expect(c.freq).toBeGreaterThan(50);
      expect(c.freqFinal ?? c.freq).toBeGreaterThan(50);
      if (c.tipo === 'tom') expect(Math.max(c.freq, c.freqFinal ?? 0)).toBeLessThanOrEqual(4000);
    }
    expect(fim(nome)).toBeLessThanOrEqual(nome === 'vitoria' ? 2 : 1.2);
  });

  it.each([382, 850, 1275])('o dado de %i ms bate na mesa nos quiques da animação', (ms) => {
    const d = ms / 1000;
    const batidas = receita('dado', ms).filter((c) => c.tipo === 'tom').map((c) => c.inicio);
    expect(batidas).toHaveLength(3);
    expect(batidas[0]).toBeCloseTo(0.4 * d, 3);
    expect(batidas[1]).toBeCloseTo(0.8 * d, 3);
    expect(batidas[2]).toBeCloseTo(0.97 * d, 3);
    expect(Math.abs(fim('dado', ms) - d)).toBeLessThan(0.1);
  });

  it('duração absurda do dado é limitada', () => {
    expect(fim('dado', 0)).toBeGreaterThan(0.1);
    expect(fim('dado', 60000)).toBeLessThan(3.2);
    expect(fim('dado', NaN)).toBeCloseTo(fim('dado', 850), 5);
  });

  it('o passo sobe a cada casa, até um teto', () => {
    const altura = (n: number) => receita('passo', n)[0]!.freq;
    for (let n = 1; n <= 6; n++) expect(altura(n)).toBeGreaterThan(altura(n - 1));
    expect(altura(100)).toBe(altura(12));
  });

  it('o elástico da mira sobe com a força', () => {
    expect(receita('mira', 90)[0]!.freq).toBeGreaterThan(receita('mira', 10)[0]!.freq);
  });
});
