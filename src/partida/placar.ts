/** Contas da HUD: posição na corrida e aviso da lava. */
import type { EstadoJogo, JogadorEstado } from '../engine/tipos';
import { CASAS } from '../engine/trilha';
import type { Cor } from '../shared/config';

/** Do 1º ao último: vencedor, depois quem andou mais; empate divide o lugar. */
export function posicoes(estado: EstadoJogo): Map<Cor, number> {
  const nota = (j: JogadorEstado) => (j.cor === estado.vencedor ? 2 : j.eliminado ? -1 : CASAS[j.casa]!.avanco);
  return new Map(estado.jogadores.map((j) => [j.cor, 1 + estado.jogadores.filter((o) => nota(o) > nota(j)).length]));
}

export function avisoDaLava({ lava, rodada, rodadaDaLava }: EstadoJogo): string {
  if (lava >= 0) return 'A lava está subindo!';
  if (rodadaDaLava === undefined) return '';
  const faltam = rodadaDaLava - rodada;
  if (faltam <= 0) return 'O vulcão vai acordar!';
  return `O vulcão acorda em ${faltam} ${faltam === 1 ? 'rodada' : 'rodadas'}`;
}
