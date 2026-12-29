import { describe, expect, it } from 'vitest';
import { CASAS } from '../../src/engine/trilha';
import type { TipoCasa } from '../../src/engine/tipos';

const quantas = (tipo: TipoCasa) => CASAS.filter((c) => c.tipo === tipo).length;

/** Casas entre `de` e `ate` andando para a frente; infinito se não se chega. */
function distancia(de: number, ate: number): number {
  let frente = [de];
  for (let passos = 0; frente.length > 0; passos++) {
    if (frente.includes(ate)) return passos;
    frente = frente.flatMap((id) => CASAS[id]!.proximas);
  }
  return Infinity;
}

describe('variedade da trilha', () => {
  it('tem no máximo 7 buracos, nunca dois a menos de 4 casas', () => {
    const buracos = CASAS.filter((c) => c.tipo === 'buraco').map((c) => c.id);
    expect(buracos.length).toBeLessThanOrEqual(7);
    for (const a of buracos) {
      for (const b of buracos) if (a !== b) expect(distancia(a, b), `${a} e ${b}`).toBeGreaterThanOrEqual(4);
    }
  });

  it('cerca de um terço das casas é comum', () => {
    const parte = quantas('comum') / (CASAS.length - 2);
    expect(parte).toBeGreaterThanOrEqual(0.3);
    expect(parte).toBeLessThanOrEqual(0.37);
  });

  it('cada casa boa e ruim aparece ao menos duas vezes (o cipó pode ser um só)', () => {
    const tipos: TipoCasa[] = ['catapulta', 'dadoDourado', 'escudo', 'bau', 'jogaDeNovo', 'buraco',
      'areiaMovedica', 'redemoinho', 'desmorona', 'macaco', 'vulcao', 'evento'];
    for (const tipo of tipos) expect(quantas(tipo), tipo).toBeGreaterThanOrEqual(2);
    expect(quantas('cipo')).toBeGreaterThanOrEqual(1);
  });

  it('nenhum tipo se repete em sequência', () => {
    for (const casa of CASAS) {
      for (const p of casa.proximas) expect(CASAS[p]!.tipo, `casa ${casa.id} e ${p}`).not.toBe(casa.tipo);
    }
  });

  const RUINS: TipoCasa[] = ['buraco', 'areiaMovedica', 'redemoinho', 'desmorona', 'macaco'];

  it('o começo não castiga e os atalhos são perigosos', () => {
    for (const casa of CASAS.slice(1, 5)) expect(RUINS).not.toContain(casa.tipo);
    for (const ids of [[60, 61, 62], [63, 64, 65]]) {
      const perigos = ids.filter((id) => [...RUINS, 'vulcao'].includes(CASAS[id]!.tipo));
      expect(perigos.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('vulcão e evento aparecem nos três terços do caminho', () => {
    for (const tipo of ['vulcao', 'evento'] as TipoCasa[]) {
      const tercos = new Set(CASAS.filter((c) => c.tipo === tipo).map((c) => Math.floor(c.avanco * 2.999)));
      expect(tercos.size, tipo).toBe(3);
    }
  });
});
