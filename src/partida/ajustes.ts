import type { Ajustes } from '../ui/armazenamento';
import { aplicarMovimento } from '../ui/contexto';

/** Leva os ajustes salvos a tudo o que a partida usa, inclusive o `data-reduzir` da página. */
export function aplicarAjustes(
  ajustes: Ajustes,
  {
    cena,
    efeitos,
    musica,
  }: {
    cena: { definirRitmo(a: Ajustes): void };
    efeitos: { definir(a: Ajustes): void };
    musica?: { definir(a: Ajustes): void };
  },
): void {
  aplicarMovimento(ajustes);
  efeitos.definir(ajustes);
  musica?.definir(ajustes);
  cena.definirRitmo(ajustes);
}
