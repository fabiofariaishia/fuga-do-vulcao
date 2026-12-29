/** Só em desenvolvimento: adianta a partida com o robô, para capturas e testes manuais. */
import { escolherAcao } from '../bot/bot';
import { aplicar } from '../engine/motor';
import type { EstadoJogo } from '../engine/tipos';
import type { Participante } from '../shared/config';

/** `ate` é o número de ações (para na vez seguinte de uma pessoa) ou "fim". */
export function pular(estado: EstadoJogo, participantes: Participante[], ate: string): EstadoJogo {
  const minimo = ate === 'fim' ? Infinity : Number(ate);
  for (let i = 0; estado.fase !== 'fim' && i < 20000; i++) {
    const cor = estado.jogadores[estado.vez]!.cor;
    if (i >= minimo && participantes.find((p) => p.cor === cor)!.tipo === 'humano') break;
    estado = aplicar(estado, escolherAcao(estado, 'medio')).estado;
  }
  return estado;
}
