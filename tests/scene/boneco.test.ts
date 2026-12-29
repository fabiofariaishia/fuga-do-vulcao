import { Color, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { montarExplorador, NEUTROS } from '../../src/scene/boneco';
import { RAIO_DO_EXPLORADOR } from '../../src/scene/geometria';
import { APARENCIA_PADRAO, BLUSAS, CHAPEUS, CORES, CORPOS, PARTES_DE_BAIXO, type Aparencia } from '../../src/shared/config';
import { HEX_COR } from '../../src/ui/cores';

const OPCOES = { corpo: CORPOS, chapeu: CHAPEUS, blusa: BLUSAS, baixo: PARTES_DE_BAIXO } as const;
const TODAS: Aparencia[] = CORPOS.flatMap((corpo) =>
  CHAPEUS.flatMap((chapeu) => BLUSAS.flatMap((blusa) => PARTES_DE_BAIXO.map((baixo) => ({ corpo, chapeu, blusa, baixo })))),
);

const assinatura = (g: BufferGeometry) =>
  JSON.stringify([g.getAttribute('position').array.join(), g.getAttribute('color').array.join()]);

/** Área de cada cor de vértice (os triângulos têm uma cor só). */
function areas(g: BufferGeometry): { cor: Color; area: number }[] {
  const [p, c] = [g.getAttribute('position'), g.getAttribute('color')];
  return Array.from({ length: p.count / 3 }, (_, t) => {
    const [a, b, d] = [0, 1, 2].map((i) => new Vector3().fromBufferAttribute(p, t * 3 + i));
    return { cor: new Color().fromBufferAttribute(c, t * 3), area: b!.sub(a!).cross(d!.sub(a!)).length() / 2 };
  });
}

const igual = (a: Color, b: Color) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.002;
const neutros = NEUTROS.map((n) => new Color(n));

describe('explorador', () => {
  it.each(Object.entries(OPCOES))('cada opção de %s muda o modelo', (campo, opcoes) => {
    const modelos = opcoes.map((o) => assinatura(montarExplorador('azul', { ...APARENCIA_PADRAO, [campo]: o })));
    expect(new Set(modelos).size).toBe(opcoes.length);
  });

  it.each(CORES)('no %s, a roupa só usa tons da cor do jogador e ela domina', (cor) => {
    // clarear e escurecer no espaço linear mantêm o matiz
    const matiz = (c: Color) => c.getHSL({ h: 0, s: 0, l: 0 }, 'srgb-linear').h;
    const doJogador = matiz(new Color(HEX_COR[cor]));
    for (const aparencia of TODAS) {
      let [total, daCor, desvio] = [0, 0, 0];
      for (const { cor: c, area } of areas(montarExplorador(cor, aparencia))) {
        total += area;
        if (neutros.some((n) => igual(n, c))) continue;
        daCor += area;
        desvio = Math.max(desvio, Math.abs(matiz(c) - doJogador));
      }
      expect(desvio, JSON.stringify(aparencia)).toBeLessThan(0.01);
      expect(daCor / total, JSON.stringify(aparencia)).toBeGreaterThan(0.45);
    }
    // 128 modelos, triângulo a triângulo
  }, 40_000);

  it('toda combinação é grande e cabe no espaço que a arrumação reserva', () => {
    for (const aparencia of TODAS) {
      const p = montarExplorador('verde', aparencia).getAttribute('position');
      let [alto, raio] = [0, 0];
      for (let i = 0; i < p.count; i++) {
        alto = Math.max(alto, p.getY(i));
        raio = Math.max(raio, Math.hypot(p.getX(i), p.getZ(i)));
      }
      expect(alto).toBeGreaterThan(2.1);
      expect(raio, JSON.stringify(aparencia)).toBeLessThanOrEqual(RAIO_DO_EXPLORADOR);
    }
  });
});
