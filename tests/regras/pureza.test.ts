/** O motor tem de rodar num servidor: nada de tela, Three.js, relógio ou Math.random. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const PASTA = join(import.meta.dirname, '../../src/engine');
const PROIBIDOS = /Math\s*\.\s*random|\b(Date|performance|setTimeout|setInterval|requestAnimationFrame|window|document|navigator|localStorage|crypto)\b/;

const semComentarios = (codigo: string) => codigo.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, '');
const arquivos = [
  ...readdirSync(PASTA, { recursive: true, encoding: 'utf-8' }).filter((f) => f.endsWith('.ts'))
    .map((f) => join(PASTA, f)),
  join(PASTA, '../shared/config.ts'),
];

describe('pureza do motor', () => {
  it.each(arquivos)('%s', (arquivo) => {
    const codigo = semComentarios(readFileSync(arquivo, 'utf-8'));
    const imports = [...codigo.matchAll(/(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]/g)].map((m) => m[1]!);
    expect(imports.filter((i) => !/^\.\/[\w-]+$/.test(i) && i !== '../shared/config')).toEqual([]);
    expect(codigo.match(PROIBIDOS)?.[0]).toBeUndefined();
  });
});
