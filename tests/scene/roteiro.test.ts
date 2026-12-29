import { describe, expect, it } from 'vitest';
import type { Evento, Motivo } from '../../src/engine/tipos';
import type { Cor } from '../../src/shared/config';
import { encenarJogada, type Palco } from '../../src/scene/roteiro';

async function encenar(eventos: Evento[]) {
  const log: string[] = [];
  const palco: Palco = {
    async mover(grupo, pisou) {
      log.push(`move ${grupo.map((e) => e.cor).join('+')}`);
      for (const casa of grupo[0]!.andando ? grupo[0]!.caminho : []) {
        await Promise.resolve();
        log.push(`pousa ${casa}`);
        pisou();
      }
    },
    async efeito(e) {
      log.push(`anima ${e.tipo}`);
    },
  };
  await encenarJogada(eventos, palco, {
    evento: (e) => log.push(`aviso ${e.tipo}`),
    passo: () => log.push('passo'),
  });
  return log;
}

const moveu = (cor: Cor, motivo: Motivo, andando = false): Evento =>
  ({ tipo: 'moveu', cor, de: 3, para: 5, caminho: [4, 5], andando, motivo });

describe('encenarJogada', () => {
  it('andando: um passo por casa e o aviso ao chegar; depois o efeito da casa', async () => {
    expect(await encenar([moveu('vermelho', 'dado', true), { tipo: 'caiu', cor: 'vermelho', casa: 5, efeito: 'catapulta' }])).toEqual([
      'move vermelho', 'pousa 4', 'passo', 'pousa 5', 'passo', 'aviso moveu', 'aviso caiu', 'anima caiu',
    ]);
  });

  it('voando: o aviso sai junto com a decolagem', async () => {
    expect(await encenar([moveu('verde', 'catapulta')])).toEqual(['aviso moveu', 'move verde']);
  });

  it.each(['troca', 'redemoinho', 'vento', 'terremoto'] as const)('%s move todos ao mesmo tempo', async (motivo) => {
    expect(await encenar([moveu('vermelho', motivo), moveu('azul', motivo)])).toEqual(['aviso moveu', 'aviso moveu', 'move vermelho+azul']);
  });

  it('atingidos pela bola de fogo voam um de cada vez', async () => {
    const log = await encenar([moveu('vermelho', 'bolaDeFogo'), moveu('azul', 'bolaDeFogo')]);
    expect(log).toEqual(['aviso moveu', 'move vermelho', 'aviso moveu', 'move azul']);
  });

  it('todo evento é avisado uma vez, inclusive a vitória', async () => {
    const eventos: Evento[] = [
      { tipo: 'lavaSubiu', de: -1, para: 0.1 },
      { tipo: 'passouVez', cor: 'vermelho' },
      { tipo: 'venceu', cor: 'vermelho' },
    ];
    expect((await encenar(eventos)).filter((l) => l.startsWith('aviso'))).toEqual(['aviso lavaSubiu', 'aviso passouVez', 'aviso venceu']);
  });
});
