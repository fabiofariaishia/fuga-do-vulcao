# Conferência das regras (oráculo)

`tests/regras/` é uma segunda implementação das regras, escrita a partir de `docs/decisoes.md`, `config.ts`, `tipos.ts`, `trilha.ts` e `bola.ts`, sem ler o motor. Ela não prevê sorteios: tira dos eventos o que foi sorteado (dados, carta, evento geral, bolas do vulcão, desvio), deduz o estado seguinte e os eventos, e compara.

## Como rodar

- `npm test -- tests/regras`
- Rodada funda (mais sementes por configuração): variável `SEMENTES=20` (o padrão é 4).
- Resultado da rodada funda (29/12/2026, 8 núcleos): 146 testes aprovados, 1 pulado (guarda do esboço), nenhuma divergência, saída 0 em 71 s. São 15.360 partidas na cobertura do motor.
- Cada partida devolve a vez ao Node; sem isso o Vitest acusa `Timeout calling onTaskUpdate`.
- A divergência sai com semente, passo, ação, estado anterior e a diferença.

## Arquivos

- `oraculo.ts`, `comparador.ts`, `invariantes.ts`: a conferência.
- `simulacao.ts`, `cobertura.ts`, `propriedades.ts`: jogador aleatório, mínimos de cobertura, início, ações e prontidão para online.
- `cobertura-1..8.test.ts`: 2 a 4 jogadores, 2 modos, 64 combinações de ajudas, com partidas "de cerco" (lava logo atrás) para exercitar a lava.
- `referencia.ts` e `referencia.test.ts`: motor de mentira (o próprio oráculo com acaso), só para ensaiar as checagens de início, ações e online.
- `motor-pronto.ts`: liga os testes do motor real.

## Interpretações onde o texto não decide

- Proteção: só quem sofreu o efeito fica protegido; na própria vez o campo não é comparado.
- Areia: ao sair, anda o mesmo lançamento.
- Carta "dado duplo": marca `dadoDourado`.
- Escudo só é gasto quando haveria efeito (não no redemoinho do último, no macaco sem carta ou no templo).
- Empate de posição: está atrás quem tem o índice maior em `jogadores`.
- `castigosLeves` na troca: vale para quem recuar, inclusive quem usou; o limite conta casas pela trilha de volta.
- Lava: `LAVA.passo` casas de avanço por rodada, a partir do avanço 0.
- Erupção com `castigosLeves`: quem já esteve em `atingidos` (mesmo defendido) não é atingido de novo.
- Desvio: ângulo e força são os pedidos; só o impacto desvia, até `DESVIO_DA_MIRA` de distância.

## O que o comparador tolera

- `semente`, `lancamentos` (só não pode diminuir), `dados` esvaziados, ordem das cartas na mão.
- Se quem jogava saiu, `passouVez` é opcional.
- Ações de pouco ou nenhum proveito podem ser listadas ou não: banana onde já há banana, ímã em quem está no templo, ataque barrado por proteção, botas que passam do barco, dado duplo com o dourado já ganho.

As decisões dos itens 10 a 14 do "Complemento" são exigidas, não toleradas.

## Não conferido

- Sorteios em si: pesos das cartas (inclusive `cartasParaQuemEstaAtras`), que carta a lava toma, quem começa.
- Se a bola da erupção cai perto de algum explorador (o texto não dá limite).
- Bola na borda exata do raio de 1,5: decidida por ponto flutuante.
