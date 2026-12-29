# Telas

## Catálogo (`src/ui/catalogo.ts`)

`CATALOGO_CASAS`, `CATALOGO_CARTAS` e `CATALOGO_EVENTOS`: um item por `TipoCasa`, `TipoCarta` e `EventoGeral`.

```ts
interface ItemCatalogo { nome: string; texto: string; tom: 'bom' | 'ruim' | 'neutro' | 'vulcao'; icone: () => string }
```

`icone()` devolve um SVG completo (96x96, viewBox 48x48, sem ids), que serve como `innerHTML` ou como imagem.

Os textos de "Casca de banana", "Chuva de cartas" e "Escudo" supõem o efeito pelo nome: conferir com o motor na junção.

## Telas (`index.html`)

- **Início:** ilha em SVG (`src/ui/ilustracoes/ilha.ts`), sem WebGL. "Continuar partida" aparece quando `lerPartida()` devolve um save.
- **Nova partida:** contadores ou cartões; modo (Aventura ou Rápido) independente do estilo (`estiloDe`, `comEstilo`, `comModo` em `partida-config.ts`); "Personalizar" abre as seis ajudas; escolha da música com trecho. A última montagem é lembrada.
- **Como jogar:** páginas curtas, com os ícones e textos do catálogo.
- **Ajustes:** efeitos e música com chave e volume separados, faixa, vibração, velocidade e reduzir movimento.
- `#/pausa` e `#/resultado` são demonstrações dos componentes `criarPausa` e `criarResultado`.

## Capturas

`node scripts/capturas-telas.mjs` (porta 5312) percorre as telas em 1280x800, 800x1280, 412x915 e 915x412, grava em `docs/telas/` e falha com erro no console, rolagem horizontal, alvo menor que 48 px ou texto cortado. Depois, `python scripts/compactar-capturas.py`. O save de "Continuar" é simulado.

Os efeitos sonoros não têm prévia nas telas: `src/efeitos` ainda usa o tabuleiro do Ludo.
