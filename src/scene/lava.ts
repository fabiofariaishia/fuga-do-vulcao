/** A lava: a cratera sempre acesa e, depois, o rio que cobre a trilha casa a casa. Sem luz, para brilhar. */
import { BufferGeometry, Mesh, MeshBasicMaterial } from 'three';
import { CASAS } from '../engine/trilha';
import { casasCobertas, ORDEM_DA_LAVA, TOPO_DA_CASA } from './geometria';
import { acaso, circulo, disco, fita, fundir, vara } from './materiais';
import { pontoDaEncosta } from './ilha';

function cratera(): BufferGeometry[] {
  const sorte = acaso(91);
  const partes = [disco([0, 0], circulo(0, 0, 0.86, 16), 3.06, '#ff7a12'), disco([0.1, -0.05], circulo(0.1, -0.05, [0.5, 0.34], 12), 3.07, '#ffd11f')];
  // línguas de lava descendo pela encosta
  for (const [angulo, ate] of [[0.5, 1.1], [1.75, 0.5], [2.9, 1.6], [4.3, 0.8], [5.5, 1.9]] as const) {
    let anterior = pontoDaEncosta(angulo, 3.3);
    for (let i = 1; i <= 5; i++) {
      const y = 3.3 - ((3.3 - ate) * i) / 5;
      const atual = pontoDaEncosta(angulo + (sorte() - 0.5) * 0.25, y);
      partes.push(vara(anterior, atual, 0.13 - i * 0.012, i > 3 ? '#ff5a0a' : '#ff8c14', 0.13 - (i + 1) * 0.012, 5));
      anterior = atual;
    }
  }
  return partes;
}

/** O pedaço de rio que chega a uma casa. */
function trecho(id: number, ordem: number): BufferGeometry[] {
  const casa = CASAS[id]!;
  const sorte = acaso(1000 + id);
  const y = TOPO_DA_CASA + 0.045 + ordem * 0.0002;
  const raios = Array.from({ length: 14 }, () => 0.7 + sorte() * 0.22);
  const partes = CASAS.filter((c) => c.proximas.includes(id)).map((c) =>
    fita([[c.x, c.z], [casa.x, casa.z]], 1.05, y - 0.012, '#f2480c'),
  );
  partes.push(disco([casa.x, casa.z], circulo(casa.x, casa.z, raios, 14), y, '#f9560c'));
  partes.push(disco([casa.x, casa.z], circulo(casa.x, casa.z, raios.map((r) => r * 0.62), 14, 0.5), y + 0.004, '#ff8c14'));
  for (let i = 0; i < 3; i++) {
    const [x, z] = [casa.x + (sorte() - 0.5) * 0.8, casa.z + (sorte() - 0.5) * 0.8];
    partes.push(disco([x, z], circulo(x, z, 0.08 + sorte() * 0.12, 8), y + 0.008, i ? '#ffc81f' : '#7a1c10'));
  }
  return partes;
}

export function criarLava() {
  const base = fundir(cratera());
  const daCratera = base.getAttribute('position').count;
  let total = daCratera;
  const fim: number[] = [];
  const partes = [base];
  ORDEM_DA_LAVA.forEach((id, i) => {
    const g = fundir(trecho(id, i));
    total += g.getAttribute('position').count;
    fim.push(total);
    partes.push(g);
  });
  const geometria = fundir(partes);
  geometria.setDrawRange(0, daCratera);
  const malha = new Mesh(geometria, new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

  return {
    malha,
    /** Cobre a trilha até o avanço `lava` (-1 = só a cratera). */
    cobrir(lava: number): void {
      const n = casasCobertas(lava);
      geometria.setDrawRange(0, n ? fim[n - 1]! : daCratera);
    },
  };
}
