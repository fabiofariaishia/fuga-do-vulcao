# Teste do APK no emulador de telefone (29/12/2026)

APK de depuração gerado às 19:41 em `jogo_tabuleiro` (MD5 `f7aa8a5be37fd87402fdafecbb6297eb`), anterior a `5076cea` (HUD) e à partida salva na versão 3. Esses commits posteriores **não** foram testados aqui.

Emulador `termux_test` (pixel_6 com recorte de câmera, 1080x2460, API 35), WebView **124.0.6367.219**, modo avião. Telas montadas e jogadas com toques e arrastos por `adb`; o CDP do WebView serviu para localizar elementos, conferir o estado e, nas conferências de tela, navegar entre rotas. Desempenho e som não foram avaliados.

| # | Item | Resultado |
|---|------|-----------|
| 1 | Instala, abre sem internet, ícone e abertura próprios | passou |
| 1 | Tela cheia | **falhou** (defeito 1) |
| 2 | Partida Rápida, 1 pessoa x 1 robô, até o fim | passou (2 partidas) |
| 3 | Voltar nas telas, no início, na partida, em diálogos e na mira | passou |
| 4 | Girar em `jogar` e na mira | passou |
| 5 | Minimizar; encerrar o processo e "Continuar partida" | passou (ver nota da mira) |
| 6 | `install -r` mantém partida, jogador e ajustes | passou (mesmo APK) |
| 7 | Editor com prévia 3D; roupa aparece no tabuleiro | passou |
| 8 | Letra em 1,3x | **falhou** neste APK (defeito 2) |
| 9 | `logcat` sem erro fatal ou travamento do app | passou (ver defeito 3) |

## Defeitos, do mais grave ao menos grave

### 1. Faixa branca no lugar do recorte da câmera

Faixa de 128 px no topo em pé, e à esquerda deitado, em todas as telas.

Reproduzir: abrir o app num aparelho com recorte e WebView anterior ao 140.

Causa provável: abaixo do WebView 140, o `SystemBars` do Capacitor afasta o WebView com `padding` e pinta o fundo com `android:windowBackground`, que no tema `AppTheme.NoActionBar` não é definido (fica claro). Sugestão: definir `android:windowBackground` com a cor do mar (`#17375E`) nesse tema. Em WebView 140 ou mais novo a faixa não deve aparecer, mas isso não foi testado.

![início](emulador/01-faixa-branca.jpg)
![deitado](emulador/02-faixa-branca-deitado.jpg)

### 2. Letra 1,3x corta o nome no cartão do jogador

"Robô Amarelo" vira "Robô Am..." (em pé) ou "Robô Amare..." (deitado).

Reproduzir: letra do sistema em 1,3x, abrir o app, começar uma partida com o Robô Amarelo. `5076cea` troca o corte por quebra de linha; falta conferir num APK novo.

![letra grande](emulador/03-letra-13x.jpg)

### 3. Erro no console na abertura

`Error injecting safe area CSS: TypeError: Cannot read properties of null (reading 'style')`, 3 vezes no `logcat`. Vem do `SystemBars` do Capacitor, que injeta o CSS antes de a página existir. Sem efeito visível.

## Observações (não são falhas do roteiro)

- Com uma carta escolhida (botões "Usar carta"/"Voltar" na tela), o voltar do aparelho pergunta "Sair da partida?" em vez de desfazer a escolha.
- Na mira, encerrar o processo mantém a fase, mas direção e força voltam ao padrão (força 50). Girar e minimizar mantêm a mira.
- O nome sob o ícone aparece como "Fuga do Vul..." na gaveta de apps.
- Com o teclado aberto, o primeiro voltar fecha o teclado e o segundo fecha o diálogo (padrão do Android).

![editor](emulador/04-editor.jpg)
![mira](emulador/05-mira.jpg)
![ícone](emulador/06-icone.jpg)
