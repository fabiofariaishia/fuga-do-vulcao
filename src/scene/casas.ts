/** As casas da trilha: cor, formato e símbolo por tipo, fundidas numa malha. */
import {
  BufferGeometry,
  CylinderGeometry,
  LatheGeometry,
  Vector2,
} from 'three';
import type { TipoCasa } from '../engine/tipos';
import { CASAS } from '../engine/trilha';
import { RAIO_DA_CASA, TOPO_DA_CASA } from './geometria';
import { circulo, deCimaParaBaixo, disco, fita, fundir, pintar } from './materiais';

type XZ = readonly [number, number];

/**
 * O formato diz a família de longe, sem depender da cor: redonda é boa, estrela pontuda é ruim,
 * hexágono é do vulcão, losango é de todos.
 */
type Formato = 'redonda' | 'espinhos' | 'hexagono' | 'losango' | 'pedra';

export const ESTILOS: Readonly<Record<TipoCasa, { cor: string; formato: Formato }>> = {
  inicio: { cor: '#fff3d0', formato: 'redonda' },
  barco: { cor: '#fff3d0', formato: 'redonda' },
  comum: { cor: '#f6e3b4', formato: 'pedra' },
  catapulta: { cor: '#1fa855', formato: 'redonda' },
  cipo: { cor: '#8fd127', formato: 'redonda' },
  dadoDourado: { cor: '#ffc21a', formato: 'redonda' },
  escudo: { cor: '#2478e8', formato: 'redonda' },
  bau: { cor: '#ff8a1f', formato: 'redonda' },
  jogaDeNovo: { cor: '#14b8c8', formato: 'redonda' },
  buraco: { cor: '#6b4a3c', formato: 'espinhos' },
  areiaMovedica: { cor: '#b9892f', formato: 'espinhos' },
  redemoinho: { cor: '#5a3fc0', formato: 'espinhos' },
  desmorona: { cor: '#77808c', formato: 'espinhos' },
  macaco: { cor: '#b81f5e', formato: 'espinhos' },
  vulcao: { cor: '#e8321a', formato: 'hexagono' },
  evento: { cor: '#c04ad8', formato: 'losango' },
};

const BRANCO = '#ffffff';
const ESCURO = '#2a1c22';
const TOPO = TOPO_DA_CASA + 0.006;

/** Disco grosso de cantos arredondados; poucos lados viram hexágono ou losango. */
function bloco(raio: number, lados: number, cor: string, topo = TOPO_DA_CASA): BufferGeometry {
  const perfil = [[0, 0.02], [raio - 0.02, 0.02], [raio, 0.1], [raio, topo - 0.09], [raio - 0.04, topo - 0.02], [raio - 0.11, topo], [0, topo]];
  return pintar(new LatheGeometry(perfil.map(([x, y]) => new Vector2(x, y)), lados), cor);
}

function base(x: number, z: number, formato: Formato, cor: string): BufferGeometry[] {
  const mover = (g: BufferGeometry) => g.translate(x, 0, z);
  if (formato === 'pedra') return [mover(bloco(0.52, 14, cor, TOPO_DA_CASA - 0.04))];
  if (formato === 'redonda') {
    return [mover(bloco(RAIO_DA_CASA, 24, BRANCO, TOPO_DA_CASA - 0.02)), mover(bloco(RAIO_DA_CASA - 0.09, 24, cor))];
  }
  if (formato === 'hexagono') {
    return [mover(bloco(RAIO_DA_CASA + 0.08, 6, ESCURO, TOPO_DA_CASA - 0.02)), mover(bloco(RAIO_DA_CASA - 0.05, 6, cor))];
  }
  if (formato === 'losango') {
    return [mover(bloco(RAIO_DA_CASA + 0.14, 4, BRANCO, TOPO_DA_CASA - 0.02)), mover(bloco(RAIO_DA_CASA, 4, cor))];
  }
  // espinhos: a coroa de pontas escuras salta aos olhos
  const coroa = new CylinderGeometry(0.01, 0.17, 0.3, 4);
  const pontas = Array.from({ length: 8 }, (_, i) => {
    const g = coroa.clone().rotateZ(-Math.PI / 2).translate(RAIO_DA_CASA - 0.02, 0.15, 0).rotateY((i / 8) * Math.PI * 2);
    return mover(pintar(g, ESCURO));
  });
  coroa.dispose();
  return [...pontas, mover(bloco(RAIO_DA_CASA - 0.03, 8, ESCURO, TOPO_DA_CASA - 0.03)), mover(bloco(RAIO_DA_CASA - 0.13, 16, cor))];
}

/** Desenho do tipo sobre a casa. Coordenadas locais: +z é para quem olha. */
function simbolo(tipo: TipoCasa, x: number, z: number): BufferGeometry[] {
  const p = (dx: number, dz: number): XZ => [x + dx, z + dz];
  const poli = (pontos: [number, number][], cor: string, y = TOPO, centro: [number, number] = [0, 0]) =>
    disco(p(...centro), pontos.map(([a, b]) => p(a, b)), y, cor);
  const redondo = (dx: number, dz: number, r: number, cor: string, y = TOPO, lados = 16) =>
    disco(p(dx, dz), circulo(x + dx, z + dz, r, lados), y, cor);
  const traco = (pontos: [number, number][], largura: number, cor: string, y = TOPO) =>
    fita(pontos.map(([a, b]) => p(a, b)), largura, y, cor);
  const caixa = (dx: number, dz: number, l: number, a: number, cor: string, y = TOPO) =>
    poli([[dx - l / 2, dz - a / 2], [dx + l / 2, dz - a / 2], [dx + l / 2, dz + a / 2], [dx - l / 2, dz + a / 2]], cor, y, [dx, dz]);

  switch (tipo) {
    case 'catapulta':
      return [traco([[-0.25, 0], [0, -0.27], [0.25, 0]], 0.12, BRANCO), traco([[-0.25, 0.26], [0, -0.01], [0.25, 0.26]], 0.12, BRANCO)];
    case 'cipo':
      return [
        traco([[-0.08, -0.34], [0.14, -0.2], [0.08, -0.02], [-0.12, 0.08], [-0.1, 0.24], [0.06, 0.34]], 0.09, '#1d5c23'),
        redondo(-0.17, -0.14, 0.13, '#1d5c23', TOPO + 0.002, 8),
        redondo(0.18, 0.13, 0.13, '#1d5c23', TOPO + 0.002, 8),
      ];
    case 'dadoDourado':
      return [
        poli([[-0.27, -0.21], [-0.21, -0.27], [0.21, -0.27], [0.27, -0.21], [0.27, 0.21], [0.21, 0.27], [-0.21, 0.27], [-0.27, 0.21]], BRANCO),
        ...[[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]].map(([a, b]) => redondo(a! * 0.15, b! * 0.15, 0.06, '#8a5a00', TOPO + 0.004, 8)),
      ];
    case 'escudo':
      return [
        poli([[-0.3, -0.29], [0.3, -0.29], [0.28, 0.06], [0, 0.34], [-0.28, 0.06]], BRANCO),
        caixa(0, -0.05, 0.11, 0.38, '#2478e8', TOPO + 0.004),
        caixa(0, -0.08, 0.36, 0.11, '#2478e8', TOPO + 0.006),
      ];
    case 'bau':
      return [
        poli([[-0.33, -0.08], [-0.28, -0.25], [-0.14, -0.31], [0.14, -0.31], [0.28, -0.25], [0.33, -0.08]], '#6e3a0c', TOPO, [0, -0.16]),
        caixa(0, 0.11, 0.66, 0.34, '#8a4a12'),
        caixa(0, -0.07, 0.66, 0.06, '#ffd84a', TOPO + 0.004),
        redondo(0, 0.04, 0.09, '#ffd84a', TOPO + 0.006),
      ];
    case 'jogaDeNovo': {
      const arco = Array.from({ length: 13 }, (_, i) => {
        const a = -0.2 + (i / 12) * 4.9;
        return [0.23 * Math.cos(a), 0.23 * Math.sin(a)] as [number, number];
      });
      return [traco(arco, 0.11, BRANCO), poli([[0.04, -0.4], [0.3, -0.23], [0.03, -0.07]], BRANCO, TOPO, [0.12, -0.23])];
    }
    case 'buraco':
      return [redondo(0, 0, 0.37, '#2c1a14', TOPO, 20), redondo(0, 0.04, 0.27, '#000000', TOPO + 0.004, 20)];
    case 'areiaMovedica':
      return [-0.22, 0, 0.22].map((dz) =>
        traco([[-0.3, dz], [-0.15, dz - 0.08], [0, dz], [0.15, dz + 0.08], [0.3, dz]], 0.085, '#4d3208'),
      );
    case 'redemoinho':
      return [
        traco(
          Array.from({ length: 26 }, (_, i) => {
            const a = (i / 25) * Math.PI * 4.2;
            const r = 0.03 + (i / 25) * 0.33;
            return [r * Math.cos(a), r * Math.sin(a)] as [number, number];
          }),
          0.08,
          BRANCO,
        ),
      ];
    case 'desmorona':
      return [
        traco([[-0.42, -0.12], [-0.16, -0.2], [-0.04, 0.02], [0.18, -0.04], [0.26, 0.2], [0.42, 0.24]], 0.09, ESCURO),
        traco([[-0.04, 0.02], [-0.14, 0.22], [-0.04, 0.4]], 0.07, ESCURO),
        traco([[0.18, -0.04], [0.22, -0.34]], 0.07, ESCURO),
      ];
    case 'macaco':
      return [
        redondo(-0.27, -0.05, 0.14, '#5a3018'), redondo(0.27, -0.05, 0.14, '#5a3018'),
        redondo(-0.27, -0.05, 0.07, '#f0bd86', TOPO + 0.003), redondo(0.27, -0.05, 0.07, '#f0bd86', TOPO + 0.003),
        redondo(0, 0, 0.28, '#5a3018', TOPO + 0.002, 20),
        redondo(-0.09, -0.03, 0.11, '#f0bd86', TOPO + 0.005), redondo(0.09, -0.03, 0.11, '#f0bd86', TOPO + 0.005),
        redondo(0, 0.12, 0.15, '#f0bd86', TOPO + 0.006),
        redondo(-0.09, -0.04, 0.045, ESCURO, TOPO + 0.009, 8), redondo(0.09, -0.04, 0.045, ESCURO, TOPO + 0.009, 8),
        traco([[-0.07, 0.15], [0.07, 0.15]], 0.04, ESCURO, TOPO + 0.009),
      ];
    case 'vulcao':
      return [
        poli([[0.02, -0.42], [0.13, -0.2], [0.24, -0.24], [0.29, 0.07], [0.19, 0.27], [0, 0.34], [-0.2, 0.27], [-0.29, 0.06], [-0.2, -0.13], [-0.12, -0.03]], '#ffc21a', TOPO, [0, 0.08]),
        poli([[0.01, -0.09], [0.13, 0.1], [0.1, 0.24], [0, 0.28], [-0.11, 0.23], [-0.12, 0.09]], '#fff6c0', TOPO + 0.004, [0, 0.13]),
      ];
    case 'evento':
      return [
        poli([[0.08, -0.4], [-0.24, 0.05], [0, 0.05]], '#fff06a', TOPO, [-0.06, -0.07]),
        poli([[0, -0.07], [0.24, -0.07], [-0.08, 0.4]], '#fff06a', TOPO, [0.05, 0.05]),
      ];
    case 'barco':
      return Array.from({ length: 16 }, (_, i) => {
        const [c, l] = [i % 4, Math.floor(i / 4)];
        return caixa(-0.27 + c * 0.18, -0.27 + l * 0.18, 0.18, 0.18, (c + l) % 2 ? ESCURO : BRANCO);
      });
    case 'inicio':
      return [redondo(0, 0, 0.36, '#e8a317'), redondo(0, 0, 0.22, '#fff3d0', TOPO + 0.004)];
    case 'comum':
      return [redondo(0, 0, 0.13, '#d9bd7e', TOPO_DA_CASA - 0.032, 10)];
  }
}

/** Uma casa inteira. Desmoronada vira buraco. */
export function pecasDaCasa(id: number, desmoronada: boolean): BufferGeometry[] {
  const { x, z } = CASAS[id]!;
  const tipo = desmoronada ? 'buraco' : CASAS[id]!.tipo;
  const { cor, formato } = ESTILOS[tipo];
  return [...base(x, z, formato, cor), ...simbolo(tipo, x, z)];
}

export interface MalhaDasCasas {
  geometria: BufferGeometry;
  /** Vértices de cada casa, para animar uma sozinha. */
  trechos: { inicio: number; total: number }[];
}

export function montarCasas(desmoronadas: ReadonlySet<number>): MalhaDasCasas {
  const trechos: MalhaDasCasas['trechos'] = [];
  let inicio = 0;
  const partes = CASAS.map((c) => {
    const casa = deCimaParaBaixo(fundir(pecasDaCasa(c.id, desmoronadas.has(c.id))));
    const total = casa.getAttribute('position').count;
    trechos.push({ inicio, total });
    inicio += total;
    return casa;
  });
  return { geometria: fundir(partes), trechos };
}
