/** O que tem de valer em qualquer estado, seja qual for o caminho até ele. */
import { MAX_CARTAS, type EstadoJogo } from '../../src/engine/tipos';
import { BARCO, CASAS } from '../../src/engine/trilha';
import { coberta, TETO_DA_LAVA } from './oraculo';

export function invariantes(estado: EstadoJogo): string[] {
  const erros: string[] = [];
  const fim = estado.fase === 'fim';
  // Quando a lava pega todos juntos, o vencedor fica onde estava.
  const todosForam = fim && estado.jogadores.every((j) => j.eliminado || j.cor === estado.vencedor);
  for (const j of estado.jogadores) {
    if (j.cartas.length > MAX_CARTAS) erros.push(`${j.cor} com ${j.cartas.length} cartas`);
    if (!CASAS[j.casa]) erros.push(`${j.cor} em casa que não existe (${j.casa})`);
    if (j.eliminado || !CASAS[j.casa]) continue;
    if (coberta(j.casa, estado.lava) && !todosForam) erros.push(`${j.cor} em casa coberta pela lava (${j.casa})`);
    if (j.preso && CASAS[j.casa]!.tipo !== 'areiaMovedica') erros.push(`${j.cor} preso fora da areia (${j.casa})`);
    if (j.tentativas < 0 || j.tentativas > 2 || (!j.preso && j.tentativas !== 0)) {
      erros.push(`${j.cor} com ${j.tentativas} tentativas (preso: ${j.preso})`);
    }
    if (j.casa === BARCO && !(fim && estado.vencedor === j.cor)) erros.push(`${j.cor} no barco sem ter vencido`);
  }
  if (estado.bananas.includes(0)) erros.push('banana no templo');
  if (fim && !estado.jogadores.some((j) => j.cor === estado.vencedor)) erros.push('fim sem vencedor');
  if (!fim && estado.vencedor !== null) erros.push('vencedor antes do fim');
  if (!fim && estado.jogadores[estado.vez]?.eliminado !== false) erros.push(`vez de quem não joga (${estado.vez})`);
  if (estado.lava > TETO_DA_LAVA + 1e-9) erros.push(`lava passou da casa 57 (${estado.lava})`);
  return erros;
}
