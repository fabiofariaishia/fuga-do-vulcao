/** ESBOÇO: assinaturas combinadas. O motor de verdade é da frente "regras". */
import type { Cor, Regras } from '../shared/config';
import type { Acao, EstadoJogo, Resultado } from './tipos';

export function novoJogo(_regras: Regras, _cores: Cor[], _semente: number): EstadoJogo {
  throw new Error('não implementado');
}
/** Pura: não altera `estado`. Lança erro para ação ilegal. */
export function aplicar(_estado: EstadoJogo, _acao: Acao): Resultado {
  throw new Error('não implementado');
}
/** Tudo o que pode ser feito agora. Em `mirar`, devolve lista vazia: qualquer ângulo e força valem. */
export function acoesLegais(_estado: EstadoJogo): Acao[] {
  throw new Error('não implementado');
}
