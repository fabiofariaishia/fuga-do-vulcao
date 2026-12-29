/** ESBOÇO: assinaturas combinadas. O motor de verdade é da frente "regras". */
import type { Cor, Regras } from '../shared/config';
import type { Acao, EstadoJogo, Resultado, TipoCasa } from './tipos';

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
/** Tipo que vale agora: casa desmoronada é `buraco`. Cena, HUD e robô usam esta função, não `CASAS[i].tipo`. */
export function tipoAtual(_estado: EstadoJogo, _casa: number): TipoCasa {
  throw new Error('não implementado');
}
