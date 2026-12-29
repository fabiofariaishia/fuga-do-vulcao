# Frente partida

Condução da partida (`src/partida`), HUD, sons (`src/efeitos`), continuar partida (`src/shared/retomada.ts`) e a ligação final com motor, robôs, cena, música e telas.

## Condução

- `Partida` recebe pelo construtor o motor, o robô, a cena, a tela, os sons e a música. Os testes usam dublês (`tests/partida/apoio.ts`).
- A ação pode vir deste aparelho (HUD e toque), do robô ou de fora: cores em `remotos` só andam com `receber(acao)`. Ação de fora recusada pelo motor é ignorada.
- Cada ação é aplicada, salva e só então animada. A retomada volta na mesma fase; na mira, a pessoa mira de novo.
- Mira: puxar na tela ou usar a barra de força e os botões de girar. Soltar não lança; só o botão "Lançar!".
- Todas as pessoas eliminadas: "Ver até o fim" ou "Sair".
- Música tensa: lava subindo e alguma pessoa a até 6 casas (`lavaPerto`).
- A faixa da bola de fogo aparece quando a cena avisa o impacto (`aviso.impacto`); o som da explosão segue o ritmo da cena.
- Toque duplo: o painel ignora escolhas por 350 ms depois de mudar (`src/partida/trava.ts`). Roteiros de teste precisam esperar esse tempo.

## Botão voltar e Esc

`src/plataforma/voltar.ts` (trazido do Ludo): o `<dialog>` aberto fecha primeiro. Nas telas internas volta ao início; no início, o app vai para segundo plano. Na partida (`src/partida/voltar.ts`): com o fim decidido vai ao menu; fecha a janela, o painel de som ou a faixa; desiste da carta escolhida; na mira não cancela nada; senão, pergunta "Sair da partida?".

## Som

- No tabuleiro: um botão para efeitos, um para música e o painel com os dois volumes e a escolha da faixa (inclusive "Sem música").
- Nos menus: som de toque em todos os botões (`src/ui/toque.ts`).
- O áudio é liberado no primeiro toque. Depois de "Jogar de novo" a música segue do mesmo ponto.
- Sons sintetizados em `src/efeitos/receitas.ts`; audição em `/src/efeitos/demo.html` e medição com `node tests/efeitos/medir-audio.mjs`.

## Aparência da HUD

- Fonte Fredoka, a mesma dos menus (declarada em `src/shared/tokens.css`).
- O botão do dado tem pelo menos 4,5:1 nas quatro cores: vermelho e azul usam fundo mais escuro; verde e amarelo, letra escura.
- Cartões dos jogadores com o rosto do boneco escolhido, na cor dele, e o símbolo da cor no canto.
- Áreas seguras por `--area-topo`, `--area-direita`, `--area-baixo` e `--area-esquerda` (`tokens.css`), usadas na partida e nas telas.
- Com a letra do sistema em 1,3x nada é cortado nas quatro medidas: os nomes e a mão de cartas quebram linha.

## Conferir no navegador

- `node scripts/jogar-completo.mjs rapido|aventura`: joga da tela inicial à vitória só com toques, veste um boneco, recarrega em cada fase e pede a revanche.
- `node scripts/capturas-jogo.mjs [pasta]`: capturas da partida real em 1280x800, 800x1280, 412x915 e 915x412 (padrão `docs/partida`); depois `python scripts/compactar-capturas.py --pasta partida`.
- `?pular=N` (ou `fim`), só em desenvolvimento, adianta a partida com o robô.

## Capturas

![jogar](partida/412x915-jogar.png)
![mira](partida/412x915-mira.png)
![explosão](partida/1280x800-explosao.png)
