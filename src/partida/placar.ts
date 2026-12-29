/** Contas da HUD: posição na corrida e aviso da lava. */
import type { EstadoJogo, JogadorEstado } from '../engine/tipos';
import { BARCO, CASAS } from '../engine/trilha';
import type { Cor } from '../shared/config';

const CASAS_DE_PERIGO = 6;

/** Do 1º ao último: vencedor, depois quem andou mais; empate divide o lugar. */
export function posicoes(estado: EstadoJogo): Map<Cor, number> {
  const nota = (j: JogadorEstado) => (j.cor === estado.vencedor ? 2 : j.eliminado ? -1 : CASAS[j.casa]!.avanco);
  return new Map(estado.jogadores.map((j) => [j.cor, 1 + estado.jogadores.filter((o) => nota(o) > nota(j)).length]));
}

/** A lava já subiu e alguma destas pessoas está a até 6 casas dela. */
export function lavaPerto({ lava, jogadores }: EstadoJogo, pessoas: readonly Cor[]): boolean {
  if (lava < 0) return false;
  return jogadores.some(
    (j) => pessoas.includes(j.cor) && !j.eliminado && Math.round((CASAS[j.casa]!.avanco - lava) * BARCO) <= CASAS_DE_PERIGO,
  );
}

/** O que o resultado diz sobre a vitória. */
export function textoDaVitoria({ jogadores, vencedor }: EstadoJogo): string {
  return jogadores.find((j) => j.cor === vencedor)?.casa === BARCO
    ? 'Chegou primeiro ao barco.'
    : 'A lava pegou os outros: venceu quem foi mais longe.';
}

export function avisoDaLava({ lava, rodada, rodadaDaLava }: EstadoJogo): string {
  if (lava >= 0) return 'A lava está subindo!';
  const faltam = rodadaDaLava - rodada;
  if (faltam <= 0) return 'O vulcão vai acordar!';
  return `O vulcão acorda em ${faltam} ${faltam === 1 ? 'rodada' : 'rodadas'}`;
}
