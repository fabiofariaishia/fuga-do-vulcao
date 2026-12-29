import { describe, expect, it } from 'vitest';
import { CASAS } from '../../src/engine/trilha';
import { CATALOGO_CARTAS, CATALOGO_CASAS, CATALOGO_EVENTOS, type ItemCatalogo } from '../../src/ui/catalogo';

const CASAS_TIPOS = ['inicio', 'barco', 'comum', 'catapulta', 'cipo', 'dadoDourado', 'escudo', 'bau', 'jogaDeNovo',
  'buraco', 'areiaMovedica', 'redemoinho', 'desmorona', 'macaco', 'vulcao', 'evento'];
const CARTAS = ['botas', 'dadoDuplo', 'dadoEscolhido', 'troca', 'ima', 'banana', 'bolaDeFogo', 'nemVem'];
const EVENTOS = ['terremoto', 'chuvaDeCartas', 'vento', 'erupcao'];

const grupos: [string, Record<string, ItemCatalogo>, string[]][] = [
  ['casas', CATALOGO_CASAS, CASAS_TIPOS], ['cartas', CATALOGO_CARTAS, CARTAS], ['eventos', CATALOGO_EVENTOS, EVENTOS],
];

describe('catálogo', () => {
  it.each(grupos)('tem exatamente os itens do motor: %s', (_nome, catalogo, chaves) => {
    expect(Object.keys(catalogo).sort()).toEqual([...chaves].sort());
  });

  it('cobre toda casa que existe na trilha', () => {
    for (const casa of CASAS) expect(CATALOGO_CASAS[casa.tipo]).toBeDefined();
  });

  it.each(grupos)('tem nome, texto de até 60, tom e ícone SVG próprio: %s', (_nome, catalogo) => {
    const itens = Object.values(catalogo);
    expect(itens.length).toBeGreaterThan(0);
    for (const item of itens) {
      expect(item.nome.length).toBeGreaterThan(0);
      expect(item.texto.length).toBeGreaterThan(0);
      expect(item.texto.length, item.texto).toBeLessThanOrEqual(60);
      expect(['bom', 'ruim', 'neutro', 'vulcao']).toContain(item.tom);
      expect(item.icone()).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 48 48".*<\/svg>$/s);
    }
    expect(new Set(itens.map((i) => i.icone())).size).toBe(itens.length);
  });
});
