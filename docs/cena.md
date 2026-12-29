# Cena 3D: a ilha

`src/scene/cena.ts` implementa `ContratoCena`. Tudo é gerado por código.

## Mapa dos arquivos

| Arquivo | O que tem |
|---|---|
| `geometria.ts` | Contas puras: lugares na casa, arco da bola, estilingue, ordem da lava |
| `roteiro.ts` | Ordem das animações e instante de cada aviso |
| `ilha.ts` | Mar, praia, selva, vulcão, templo, caverna (atalho de trás), ponte de corda (atalho da frente), cais |
| `casas.ts` | Casas: o formato diz a família (redonda boa, estrela ruim, hexágono do vulcão, losango de todos) e o símbolo diz o tipo |
| `lava.ts` | Cratera e rio de lava (`setDrawRange` por avanço) |
| `boneco.ts` | O desenho do explorador e a prévia das telas |
| `pecas.ts` | Exploradores (um lote de quatro formas), sombras, anéis e setas |
| `enfeites.ts` | Barco, fumaça, banana, macaco, carta, escudo, bola de fogo e mira |

## O que as outras frentes precisam saber

- Aviso: `moveu` andando é avisado na chegada (com um `passo` por casa); voando, na decolagem. Os demais, no começo. `venceu` também é avisado por `encenar`; o barco parte só em `comemorar`.
- A bola de fogo voa por 1 s na velocidade normal; a explosão vem no fim do voo, não no instante do aviso.
- `casaNoPonto` e `jogadorNoPonto` só devolvem o que está destacado.
- O dado fica numa bandeja no mar, com a borda na cor de quem joga.
- `casas.ts` trata a casa desmoronada como buraco por conta própria. Quando o motor existir, trocar por `tipoAtual`.

## Bonecos personalizáveis

- `montarExplorador(cor, aparencia)` devolve uma geometria só, de pé em y = 0 e de frente para +z. `new Cena(canvas, estado, aparencias)` usa `APARENCIA_PADRAO` para quem faltar.
- `criarPrevia(canvas)` devolve `mostrar(cor, aparencia)`, `redesenhar()` e `descartar()`. O canvas precisa de tamanho por CSS; o fundo é transparente; gira com o arrasto e não desenha parada.
- As roupas usam só tons da cor do jogador (usuário): as opções se distinguem pela forma e pela estampa. O símbolo da cor (● ▲ ■ ◆) vai no peito e no alto do chapéu.
- Cada um tem um disco da sua cor no chão; quem joga ganha um anel claro e um triângulo por cima.
- Sozinho na casa o boneco aparece maior (1,35); com 4, em 2 x 2, sem se cobrirem.

![opções](cena/bonecos.png)
![quatro na mesma casa](cena/quatro-na-casa.png)

## Desempenho

- Até 14 chamadas de desenho (13 medidas na demo, com os quatro exploradores numa só); nenhum quadro com a cena parada. Sombra calculada uma vez (refeita só quando uma casa desmorona), mar sem luz, sem pós-processamento.
- Redmi Pad 2, Chrome, demo pelo Vite em modo de desenvolvimento (29/12/2026). Andar, bola de fogo, erupção, terremoto, vento, chuva de cartas, lava, vitória e zoom com erupção:

| Orientação | Canvas | Quadros | Mediana | p95 | Pior |
|---|---|---|---|---|---|
| Em pé | 1363x1906 | 2005 | 16,7 ms | 16,7 ms | 66,6 ms (um quadro, na chuva de cartas) |
| Deitado | 2276x1136 | 2012 | 16,7 ms | 16,8 ms | 33,4 ms |

O Chrome do aparelho entregou no máximo 60 quadros por segundo; falta medir os 90 no APK. A tabela acima é anterior aos bonecos personalizáveis.

### Jogo completo (build de produção, `vite preview`, 29/12/2026)

30 s por orientação no Chrome do Redmi Pad 2, 1 pessoa e 3 robôs, partidas retomadas de estados gerados pelo motor: andar com lava subindo (8 s), bola de fogo com explosão (7 s), terremoto (8 s) e vitória (7 s). "Desenhando" conta só os intervalos em que a cena desenhou.

| Orientação | Canvas | Intervalos | Quadros | Mediana | p95 | Pior |
|---|---|---|---|---|---|---|
| Em pé | 1363x1906 | desenhando | 1102 | 16,7 ms | 16,8 ms | 66,7 ms |
| Em pé | 1363x1906 | todos | 1740 | 16,7 ms | 20,1 ms | 83,3 ms |
| Deitado | 2276x1136 | desenhando | 1100 | 16,7 ms | 16,8 ms | 83,3 ms |
| Deitado | 2276x1136 | todos | 1749 | 16,7 ms | 20,1 ms | 83,3 ms |

Meta (mediana até 16,7 ms e p95 até 33 ms) cumprida, sem mudar pixels, sombras ou partículas.

Leitura a essa resolução (capturas do aparelho, com a barra do Chrome): as famílias das casas se distinguem pelo formato e os símbolos se reconhecem; os bonecos são o que mais aparece, e os chapéus os diferenciam. Ressalva: bonecos em casas vizinhas, uma atrás da outra, se cobrem em parte (o tamanho de quem está sozinho é a causa; baixar de 1,35 reduz).

## Demonstração

`npx vite --port 5311 --strictPort` e abrir `/src/scene/demo.html` (`?limpo` esconde o painel).

![ilha](cena/ilha.png)
![mira](cena/mira.png)
![explosão](cena/explosao.png)
![lava](cena/lava.png)
![chegada](cena/chegada.png)
