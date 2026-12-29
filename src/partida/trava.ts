/** O painel acabou de mudar: o segundo toque de um toque duplo não pode escolher o que apareceu ali. */
const DESCANSO = 350;

export function criarTrava(agora: () => number = () => performance.now()) {
  let ate = -Infinity;
  return {
    mudou(): void {
      ate = agora() + DESCANSO;
    },
    livre: (): boolean => agora() >= ate,
  };
}
