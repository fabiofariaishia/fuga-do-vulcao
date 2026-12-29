import { describe, expect, it } from 'vitest';
import { aplicar, novoJogo } from '../../src/engine/motor';
import { validarEstado } from '../../src/engine/validar';
import { AJUDAS, CORES, type ConfigPartida, type Estilo, type Modo } from '../../src/shared/config';
import { acaoAoAcaso } from './acaso';

describe('a partida sempre termina', () => {
  for (const modo of ['aventura', 'rapido'] as Modo[]) {
    for (const estilo of ['criancas', 'familia', 'desafio'] as Estilo[]) {
      it(`${modo} / ${estilo}, 2 a 4 jogadores`, () => {
        const regras = { modo, ...AJUDAS[estilo] };
        for (let semente = 0; semente < 150; semente++) {
          const cores = CORES.slice(0, 2 + (semente % 3));
          const config: ConfigPartida = {
            regras, participantes: cores.map((cor) => ({ cor, nome: cor, avatar: '', tipo: 'humano' })),
          };
          let e = novoJogo(regras, cores, semente);
          let passos = 0;
          while (e.fase !== 'fim' && passos < 3000) {
            e = aplicar(e, acaoAoAcaso(e, semente * 7919 + passos)).estado;
            if (passos++ % 7 === 0) expect(validarEstado(config, e), `semente ${semente} passo ${passos}`).not.toBeNull();
          }
          expect(e.fase, `semente ${semente}`).toBe('fim');
          expect(cores).toContain(e.vencedor);
          expect(validarEstado(config, e)).not.toBeNull();
        }
      });
    }
  }
});
