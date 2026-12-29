# Teste do APK no emulador de telefone (29/12/2026)

Emulador `termux_test` (pixel_6 com recorte de câmera, 1080x2460, API 35), WebView **124.0.6367.219**, modo avião. Toques e arrastos por `adb`; o CDP do WebView serviu para localizar elementos, ler o estado e, em algumas conferências, navegar entre rotas. Desempenho e som não foram avaliados.

## Reteste do APK final (MD5 `b908f7e76b682d9c0893918335f7a533`, 20:32)

| # | Item | Resultado |
|---|------|-----------|
| 1 | Faixa do recorte da câmera na cor do app, em pé e deitado | passou |
| 2 | Letra em 1,3x: "Robô Amarelo" (em pé e deitado), Ajustes e Créditos | passou: nada cortado, o nome quebra em duas linhas |
| 3 | Voltar com carta escolhida desiste da carta | passou: a carta não é gasta, "Lançar o dado" volta e não pergunta se sai |
| 4 | Dois toques rápidos (0 a 30 ms) numa carta, no dado, em "Lançar!" e num botão de caminho | passou: a carta fica só escolhida, o dado rola uma vez, a bola não rola o dado seguinte e o caminho é escolhido uma vez |
| 5 | Partida Rápida, 1 pessoa x 1 robô, até o fim por toque | passou |
| 6 | Minimizar, encerrar o processo e "Continuar partida" | passou: estado igual |
| 7 | `install -r` | passou: do APK anterior para o final, o jogador cadastrado e os ajustes ficaram; do final sobre ele mesmo, também a partida |
| 8 | `logcat` sem erro fatal ou travamento do app | passou, com a ressalva abaixo |

Ressalva: continuam 3 ocorrências, na abertura, de `Error injecting safe area CSS: TypeError: Cannot read properties of null (reading 'style')`. Vêm do `SystemBars` do Capacitor, sem efeito visível.

Limites do reteste: a partida salva do APK anterior não foi conferida após a atualização (o teste entre APKs usou só jogador e ajustes, gravados direto no armazenamento). O toque duplo no caminho foi feito uma vez, no atalho.

![em pé](emulador/01-faixa-cor-do-app.jpg)
![deitado](emulador/02-faixa-deitado.jpg)
![letra grande](emulador/03-letra-13x.jpg)
![carta escolhida](emulador/05-carta-escolhida.jpg)

## Primeiro teste (APK das 19:41)

Passaram: instalação, abertura sem internet, ícone e abertura próprios, duas partidas completas, voltar (telas, início, partida, diálogos e mira), girar em `jogar` e na mira, minimizar e continuar, `install -r`, editor de bonecos com prévia 3D e roupa no tabuleiro.

Defeitos achados e corrigidos no APK final: faixa branca no recorte da câmera, nome cortado com letra em 1,3x e voltar perguntando "Sair?" com carta escolhida.

Observações que ficam: encerrar o processo na mira mantém a fase, mas direção e força voltam ao padrão; o nome sob o ícone aparece como "Fuga do Vul...".

![editor](emulador/04-editor.jpg)
![ícone](emulador/06-icone.jpg)
