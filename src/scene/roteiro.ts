/** A ordem das animações de uma ação e o instante em que cada evento é avisado. */
import type { Evento, Motivo } from '../engine/tipos';
import type { AvisoDaCena } from './contrato';

export type Moveu = Extract<Evento, { tipo: 'moveu' }>;

/** As animações que a cena sabe fazer. */
export interface Palco {
  /** `grupo`: quem se move ao mesmo tempo. `pisou` a cada casa de quem vai andando. */
  mover(grupo: Moveu[], pisou: () => void): Promise<void>;
  efeito(e: Exclude<Evento, Moveu>): Promise<void>;
}

/** Nestes motivos, os movimentos seguidos acontecem juntos. */
const JUNTOS: readonly Motivo[] = ['troca', 'redemoinho', 'vento', 'terremoto'];

/** Andando, o aviso vem na chegada; voando, na decolagem; nos demais eventos, no começo. */
export async function encenarJogada(eventos: Evento[], palco: Palco, aviso: AvisoDaCena): Promise<void> {
  for (let i = 0; i < eventos.length; i++) {
    const evento = eventos[i]!;
    if (evento.tipo === 'rolou') continue;
    if (evento.tipo !== 'moveu') {
      aviso.evento(evento);
      await palco.efeito(evento);
      continue;
    }
    const grupo = [evento];
    while (JUNTOS.includes(evento.motivo)) {
      const seguinte = eventos[i + 1];
      if (seguinte?.tipo !== 'moveu' || seguinte.motivo !== evento.motivo) break;
      grupo.push(seguinte);
      i++;
    }
    const andando = grupo.every((e) => e.andando);
    if (!andando) grupo.forEach((e) => aviso.evento(e));
    await palco.mover(grupo, () => aviso.passo());
    if (andando) grupo.forEach((e) => aviso.evento(e));
  }
}
