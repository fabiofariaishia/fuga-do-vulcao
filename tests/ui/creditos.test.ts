/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import texto from '../../public/musicas/CREDITOS.md?raw';
import { FAIXAS } from '../../src/musica/faixas';
import { lerCreditos } from '../../src/ui/creditos';

describe('créditos das músicas', () => {
  it('toda faixa do jogo tem autor, licença e origem', () => {
    const creditos = lerCreditos(texto);
    expect(creditos.map((c) => c.nome)).toEqual(FAIXAS.map((f) => f.nome));
    for (const c of creditos) {
      expect(c.titulo).not.toBe('');
      expect(c.autor).not.toBe('');
      expect(c.licenca).toBe('CC0 1.0');
      expect(c.origem).toMatch(/^https:\/\//);
    }
  });
});
