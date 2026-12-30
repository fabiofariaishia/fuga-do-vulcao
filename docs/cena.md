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
- `casas.ts` trata a casa desmoronada como buraco por conta própria.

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

O Chrome do aparelho entregou no máximo 60 quadros por segundo. A tabela acima é anterior aos bonecos personalizáveis; a medição do APK está mais abaixo.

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

### APK no tablet (29/12/2026)

App `br.com.fugadovulcao` no Redmi Pad 2 (Android 15, WebView 159.0.8154.107), tela a 90 Hz, medido pelo WebView de depuração (CDP). Mesmos estados e cenários do item anterior, 30 s por orientação, 1 pessoa e 3 robôs, intervalos em que a cena desenhou.

| Orientação | Canvas | Mediana | p95 | Pior |
|---|---|---|---|---|
| Em pé (1ª vez) | 1274x2039 | 11,2 ms | 22,4 ms | 78,1 ms |
| Em pé (repetida) | 1274x2039 | 11,2 ms | 22,6 ms | 67,2 ms |
| Deitado | 2039x1274 | 11,2 ms | 22,4 ms | 100,4 ms |

A meta (mediana até 16,7 ms, p95 até 33 ms) é cumprida no conjunto. Nessas três medições o cenário de andar ficou em 22,2 ms (45 quadros por segundo). Ele era sempre o primeiro da rodada: repetindo em outra ordem, o mesmo cenário dá 11,2 ou 22,3 ms. A queda é intermitente e não depende da lava.

#### Causa e correção (29/12/2026)

Cada quadro custava perto do limite de 11,1 ms e às vezes perdia o vsync. Na demo (build de produção, Chrome do tablet), renderizando sem parar com 4 vezes os pixels, o quadro levava 30,0 ms; sem o mar, 22,0; com ilha e mar desenhados de cima para baixo, 26,5; sem a sombra na ilha e nas casas, 25,3; sem a lava, 30,8 (ela não custa nada). CPU: 4 ms por quadro, andando ou não.

- O mar era pintado em seis discos inteiros, por baixo da ilha e repetindo a cor de fundo. Agora são anéis só onde aparece, desenhados por último.
- Ilha e casas têm os triângulos ordenados do mais alto ao mais baixo: o escondido é recusado antes de gastar luz e sombra.
- A aparência, os pixels, as sombras e as partículas não mudaram.

**Falta medir a correção no tablet:** o aparelho passou a ser usado por outra pessoa durante o trabalho, e a medição parou ali. Repetir o roteiro de quadros no próximo APK.

Conferido no aparelho, com toques por `adb shell input`:

- Duas partidas Rápidas inteiras, 1 pessoa contra 1 robô (uma vitória de cada), com toque no dado da ilha e no botão, carta, escolha de caminho e mira (arrasto e "Lançar!").
- Voltar: no menu minimiza, em Ajustes volta ao menu, na partida pergunta se quer sair, larga a carta escolhida e é ignorado na mira (de propósito).
- Girar na vez de jogar e na mira, minimizar e voltar, encerrar o processo e "Continuar partida": o estado volta igual.
- Som: cada botão desliga só o seu; com a lava perto a faixa muda; em segundo plano os dois contextos de áudio ficam suspensos. O volume do aparelho não foi alterado.
- Memória (PSS): 256 MB no menu recém-aberto, até 371 MB em partida, 294 MB no fim. Bateria a 42% (no cabo), temperatura de 30 para 32 °C, sem redução por calor. `logcat` sem travamento.
- A trava contra toque duplo ignora, sem aviso, toques nos 350 ms depois de o painel mudar (comportamento esperado).

Ressalva: a página registra no console "Error injecting safe area CSS" ao carregar (sem efeito visível). A bandeja do dado, que encostava na borda direita em pé, foi recuada para o centro e entrou no enquadramento; conferida em 1280x800, 800x1280, 412x915, 915x412 e 711x1138 (o tamanho do tablet em pé).

## Demonstração

`npx vite --port 5311 --strictPort` e abrir `/src/scene/demo.html` (`?limpo` esconde o painel).

![ilha](cena/ilha.png)
![mira](cena/mira.png)
![explosão](cena/explosao.png)
![lava](cena/lava.png)
![chegada](cena/chegada.png)
