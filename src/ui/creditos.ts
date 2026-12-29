/** Os créditos saem da tabela de `public/musicas/CREDITOS.md`, para não haver duas listas. */
export interface Credito {
  nome: string;
  titulo: string;
  autor: string;
  licenca: string;
  origem: string;
}

export function lerCreditos(texto: string): Credito[] {
  return texto
    .split('\n')
    .map((linha) => linha.split('|').map((c) => c.trim()))
    // | arquivo | nome | título | autor | licença | origem |
    .filter((c) => c[1]?.endsWith('.ogg'))
    .map((c) => ({ nome: c[2]!, titulo: c[3]!, autor: c[4]!, licenca: c[5]!, origem: c[6]! }));
}
