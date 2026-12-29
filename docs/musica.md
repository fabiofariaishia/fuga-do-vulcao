# Música

Oito faixas de aventura em `public/musicas` (cerca de 8 MB), todas CC0; obra, autor e origem em `public/musicas/CREDITOS.md`. A lista que as telas mostram está em `src/musica/faixas.ts`.

| Id | Nome na tela | Clima | Duração do laço |
|---|---|---|---|
| ilha | Ilha tropical (padrão) | alegre, tropical | 0:53 |
| selva | Festa na selva | alegre, corrida na mata | 1:26 |
| piratas | Navio pirata | alegre, orquestra e acordeão | 1:47 |
| trilha | Trilha na mata | exploração | 1:11 |
| tesouro | Caça ao tesouro | exploração, orquestral | 1:04 |
| bambu | Tambores de bambu | tribal, xilofone | 1:17 |
| espreita | Pé ante pé | perigo leve | 1:32 |
| lava | Corrida da lava | tensão | 1:48 |

O clima vem do título e da descrição do autor: ninguém ouviu as faixas na escolha.

## Tensão (lava perto)

```ts
musica.tensao(true);  // passa para "Corrida da lava" em 2 s
musica.tensao(false); // volta à escolhida em 2 s, do ponto em que estava
```

- Chamar de novo com o mesmo valor não faz nada: pode ser chamado a cada vez de jogada.
- A escolha salva não muda. Com a música desligada, nada toca; se for religada com a tensão ligada, entra a da lava.
- Se o jogador trocar de faixa durante a tensão, a troca vale na volta.
- No "Variar", volta à faixa que tocava e a fila continua. A da lava fica fora do "Variar", mas pode ser escolhida na lista.
- `posicao()` (usada no "Jogar de novo") informa sempre o ponto da escolhida.
- Se o arquivo da tensão falhar, a escolhida continua.
- Quando desligar (fim da partida, por exemplo) é decisão de quem chama; `abaixar` continua funcionando junto.

## Trocar faixas

Só CC0, conferida na página da própria obra. Edite `FAIXAS` em `scripts/converter-musicas.mjs` e em `src/musica/faixas.ts`, rode `node scripts/converter-musicas.mjs <pasta com os originais>` e atualize os créditos.
