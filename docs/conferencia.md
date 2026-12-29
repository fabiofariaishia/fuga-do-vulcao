# Conferência das regras (oráculo)

`tests/regras/` é uma segunda implementação das regras, escrita a partir de `docs/decisoes.md`, `config.ts`, `tipos.ts`, `trilha.ts` e `bola.ts`, sem ler o motor. Ela não prevê sorteios: tira dos eventos o que foi sorteado (dados, carta, evento geral, bolas do vulcão, desvio), deduz o estado seguinte e os eventos, e compara.

## Como rodar

- `npm test -- tests/regras`
- Rodada funda (mais sementes por configuração): variável `SEMENTES=20` (o padrão é 4).
- A divergência sai com semente, passo, ação, estado anterior e a diferença.

## Arquivos

- `oraculo.ts`, `comparador.ts`, `invariantes.ts`: a conferência.
- `simulacao.ts`, `cobertura.ts`, `propriedades.ts`: jogador aleatório, mínimos de cobertura, início, ações e prontidão para online.
- `cobertura-1..4.test.ts`: 2 a 4 jogadores, 2 modos, 64 combinações de ajudas, com partidas "de cerco" (lava logo atrás) para exercitar a lava.
- `referencia*.ts`: motor de mentira (o próprio oráculo com acaso), só para ensaiar o harness.
- `motor-pronto.ts`: liga os testes do motor real.

## Interpretações onde o texto não decide

- Proteção: só quem sofreu o efeito fica protegido; na própria vez o campo não é comparado.
- Areia: ao sair, anda o mesmo lançamento.
- Carta "dado duplo": marca `dadoDourado`.
- Escudo só é gasto quando haveria efeito (não no redemoinho do último, no macaco sem carta ou no templo).
- Templo (casa 0): bola e ímã não fazem nada, nem gastam defesa nem dão proteção.
- Empate de posição: está atrás quem tem o índice maior em `jogadores`.
- `castigosLeves` na troca: vale para quem recuar, inclusive quem usou; o limite conta casas pela trilha de volta.
- Lava: `LAVA.passo` casas de avanço por rodada, a partir do avanço 0.
- Erupção com `castigosLeves`: quem já esteve em `atingidos` (mesmo defendido) não é atingido de novo.
- Desvio: ângulo e força são os pedidos; só o impacto desvia, até `DESVIO_DA_MIRA` de distância.

## O que o comparador tolera

- `semente`, `lancamentos` (só não pode diminuir), `dados` esvaziados, ordem das cartas na mão.
- `moveu` sem andar com `caminho` contendo só o destino.
- Sem `caiu` na casa que desmorona; `passouVez` livre quando o jogo acaba ou quem passou saiu; `eliminado` do vencedor livre.
- Ordem dos jogadores girada (quem começa é livre).
- Ações de pouco ou nenhum proveito podem ser listadas ou não: banana no templo ou onde já há banana, troca com quem está na mesma casa, ímã em quem está no templo, ataque barrado por proteção, botas que passam do barco, dado duplo com o dourado já ganho.

## Em aberto (aguarda decisão)

Troca (ou redemoinho) com `castigosLeves` quando o destino fica do outro lado de uma bifurcação, por exemplo quem está na casa 65 do atalho trocando com quem está na 37 da trilha principal.

- Oráculo: compara o avanço com o da casa 4 passos atrás (35). Como a 37 está à frente da 35, vai para a 37.
- Motor: conta a diferença de avanço x 59 (5 > 4) e manda para a 35, mais atrás do que a própria troca.

A suíte padrão não chega a esse caso; a rodada funda (`SEMENTES=20`) falha nele em 3 combinações de ajudas.

## Não conferido

- Sorteios em si: pesos das cartas (inclusive `cartasParaQuemEstaAtras`), que carta a lava toma, quem começa.
- Se a bola da erupção cai perto de algum explorador (o texto não dá limite).
- Bola na borda exata do raio de 1,5: decidida por ponto flutuante.
