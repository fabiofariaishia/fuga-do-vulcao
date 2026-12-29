# Telas

## Catálogo (`src/ui/catalogo.ts`)

`CATALOGO_CASAS`, `CATALOGO_CARTAS` e `CATALOGO_EVENTOS`: um item por `TipoCasa`, `TipoCarta` e `EventoGeral`.

```ts
interface ItemCatalogo { nome: string; texto: string; tom: 'bom' | 'ruim' | 'neutro' | 'vulcao'; icone: () => string }
```

`icone()` devolve um SVG completo (96x96, viewBox 48x48, sem ids), que serve como `innerHTML` ou como imagem.

Os textos de "Casca de banana", "Chuva de cartas" e "Escudo" supõem o efeito pelo nome: conferir com o motor na junção.
