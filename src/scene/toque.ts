/** Que alvo o dedo quis. Puro: recebe tudo em pixels da tela. */
export function maisPerto<T>(toque: { x: number; y: number }, alvos: { id: T; x: number; y: number }[], raio: number): T | null {
  let melhor: T | null = null;
  let menor = raio;
  for (const alvo of alvos) {
    const d = Math.hypot(alvo.x - toque.x, alvo.y - toque.y);
    if (d <= menor) [melhor, menor] = [alvo.id, d];
  }
  return melhor;
}
