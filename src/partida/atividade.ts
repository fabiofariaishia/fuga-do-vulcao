/** Página em segundo plano: congela animação, máquina e som; na volta, segue do mesmo ponto. */
export function pausarAoOcultar(
  doc: Pick<Document, 'hidden' | 'addEventListener'>,
  cena: { pausar(): void; continuar(): void },
  efeitos: { suspender(): void; retomar(): void },
): void {
  let parado = false;
  const conferir = () => {
    if (doc.hidden === parado) return;
    parado = doc.hidden;
    if (parado) {
      cena.pausar();
      efeitos.suspender();
    } else {
      efeitos.retomar();
      cena.continuar();
    }
  };
  doc.addEventListener('visibilitychange', conferir);
  conferir();
}

/** Junta os motivos de pausa (janela aberta, página oculta): só volta quando todos acabam. */
export function criarPausador(alvo: { pausar(): void; continuar(): void }) {
  const motivos = new Set<string>();
  return {
    pausar(motivo: string): void {
      if (!motivos.size) alvo.pausar();
      motivos.add(motivo);
    },
    continuar(motivo: string): void {
      if (motivos.delete(motivo) && !motivos.size) alvo.continuar();
    },
  };
}
