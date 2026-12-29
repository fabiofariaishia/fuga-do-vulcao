# Telas

## Catálogo (`src/ui/catalogo.ts`)

`CATALOGO_CASAS`, `CATALOGO_CARTAS` e `CATALOGO_EVENTOS`: um item por `TipoCasa`, `TipoCarta` e `EventoGeral`.

```ts
interface ItemCatalogo { nome: string; texto: string; tom: 'bom' | 'ruim' | 'neutro' | 'vulcao'; icone: () => string }
```

`icone()` devolve um SVG completo (96x96, viewBox 48x48, sem ids), que serve como `innerHTML` ou como imagem.

É o catálogo único do jogo. Os textos seguem "Detalhes de regra" de `docs/decisoes.md`; conferir com o motor na junção.

## Telas (`index.html`)

- **Início:** ilha em SVG (`src/ui/ilustracoes/ilha.ts`), sem WebGL. "Continuar partida" aparece quando `lerPartida()` devolve um save.
- **Nova partida:** contadores ou cartões; modo (Aventura ou Rápido) independente do estilo (`estiloDe`, `comEstilo`, `comModo` em `partida-config.ts`); "Personalizar" abre as seis ajudas; escolha da música com trecho. A última montagem é lembrada.
- **Como jogar:** páginas curtas, com os ícones e textos do catálogo.
- **Ajustes:** efeitos e música com chave e volume separados, faixa, vibração, velocidade e reduzir movimento.
- **Créditos** (botão em Ajustes): músicas, lidas de `public/musicas/CREDITOS.md`, e a fonte Fredoka com a licença dentro do app.
- `#/pausa` e `#/resultado` são demonstrações dos componentes `criarPausa` e `criarResultado`, só em desenvolvimento.

## Bonecos

- Só o modelo se escolhe (corpo, chapéu, blusa, bermuda ou saia, do contrato `Aparencia`). A roupa sai toda em tons da cor do jogador, então acompanha a troca de cor ou de lugar.
- Editor (`componentes/editor-boneco.ts`): abre no cartão de cada pessoa em "Nova partida" e no cadastro. Cadastrado guarda em `Jogador.aparencia`; quem só digita o nome, na montagem lembrada (`Rascunho.aparencias`).
- Robôs: `aparenciasDosRobos` veste cada um com o que menos se repete; é determinístico, para o cartão mostrar o que vai para o jogo.
- Desenho pequeno e miniaturas: `exploradorSVG(cor, aparencia)` em `desenhos.ts`.
- Prévia grande: `src/scene/boneco.ts`, carregada só quando o editor abre; sem WebGL fica o SVG. Há um só canvas, reaproveitado.

## Capturas

`node scripts/capturas-telas.mjs` (porta 5312) percorre as telas em 1280x800, 800x1280, 412x915 e 915x412, grava em `docs/telas/` e falha com erro no console, rolagem horizontal, alvo menor que 48 px ou texto cortado. Depois, `python scripts/compactar-capturas.py`. O save de "Continuar" é simulado.
