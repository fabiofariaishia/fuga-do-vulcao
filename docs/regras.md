# Regras da Fuga do Vulcão, como o motor as aplica

Fonte: `src/engine/**`. As telas podem usar estes textos.

## Objetivo e partida

- De 2 a 4 exploradores. Cada um tem um boneco, que sai do Templo (casa 0) e corre até o Barco (casa 59). Quem chega primeiro vence.
- Quem começa é sorteado. A ordem da mesa continua a mesma a partir dele.
- **Aventura:** todos saem do Templo, sem cartas. **Rápido:** todos saem da casa 27, com uma carta, e o vulcão acorda mais cedo.
- A partida sempre tem vencedor.

## Na sua vez

1. Se quiser, use **uma** carta (antes de lançar).
2. Lance o dado e ande. Na bifurcação (casas 14 e 36), escolha o caminho principal ou o atalho.
3. A casa em que a jogada termina faz efeito. Uma catapulta ou um cipó levam a outra casa, que também faz efeito (no máximo 3 efeitos por jogada).

Ser empurrado para uma casa (buraco, bola de fogo, troca, vento e outros) não faz a casa agir.

## Chegada ao barco

- Só se chega ao barco na própria vez.
- **Chegada livre:** passar do barco também vence.
- **Chegada exata:** quem passaria fica onde está e a vez passa. Com as botas, a carta é gasta e o dado ainda é lançado.

## Casas

| Casa | O que faz |
|---|---|
| Catapulta | Voa 5 casas para a frente. |
| Cipó | Balança até um atalho adiante (da 25 para a 30). |
| Dado dourado | Na próxima vez, lança dois dados. |
| Escudo | Protege do próximo ataque ou castigo. |
| Baú | Ganha uma carta. |
| Joga de novo | Lança o dado outra vez (sem usar outra carta). |
| Buraco | Volta 4 casas. |
| Areia movediça | Fica preso: sai com soma par. Na 3ª tentativa sai de qualquer jeito (na 2ª com castigos leves). |
| Redemoinho | Troca de lugar com o último. Quem já é o último fica onde está. |
| Chão rachado | O primeiro que para nele escapa; a casa desmorona e vira buraco. Atravessar não derruba. |
| Macaco | Leva uma carta sua e entrega ao último. Se não couber na mão dele, a carta é descartada. O último não é roubado. |
| Vulcão | Você mira e lança uma bola de fogo. Depois a vez passa. |
| Surpresa | Acontece um evento com todo mundo. |

**Voltar casas** é sempre pela trilha principal; quem está num atalho volta por ele até a bifurcação.

## A trilha

Um terço das casas é comum, há só 7 buracos (nunca dois a menos de 4 casas), nenhum tipo aparece em casas seguidas, as primeiras casas não castigam e cada atalho tem pelo menos dois perigos. A lista está em `src/engine/trilha.ts` e é conferida em `tests/engine/trilha.test.ts`.

## Cartas

Até 3 na mão, à vista de todos. Uma carta que não cabe é descartada.

| Carta | O que faz |
|---|---|
| Botas | Anda 3 casas antes do dado. A casa em que parar não faz efeito. Não vale para quem está na areia. |
| Dado duplo | Lança dois dados nesta vez. |
| Dado escolhido | Você escolhe o número do dado. Com o dado dourado, escolhe o primeiro dos dois. |
| Troca | Troca de lugar com outro explorador (que não esteja na mesma casa). |
| Ímã | Puxa alguém 4 casas para trás. |
| Casca de banana | Fica na sua casa (não no Templo). Quem terminar a própria jogada ali volta 2, a casca some e a casa não faz efeito. |
| Bola de fogo | Mira e lança. Depois você ainda lança o dado. |
| Nem vem! | Usada sozinha quando o dono é atacado por outro jogador. |

Dois dados nunca viram três ou quatro: dourado e duplo não somam.

## Bola de fogo

- Escolha direção e força. Atinge quem estiver na casa em que cai ou nas vizinhas, menos quem lançou.
- Atingido volta 3 casas. No Templo não há para onde recuar: nada acontece.
- **Sem mira assistida**, a queda tem um pequeno desvio sorteado.

## Defesas

Na ordem, só a primeira que valer é usada:

1. **Proteção** (ajuda "proteção depois do ataque"): quem acabou de ser atacado não pode ser atacado de novo até lançar o dado.
2. **Escudo** (some ao defender).
3. **Nem vem!** (a carta some).

| Contra | Proteção e Nem vem! | Escudo |
|---|---|---|
| Bola de fogo de um jogador, ímã, troca em que você perderia terreno | sim | sim |
| Bola da erupção, banana, buraco, areia, redemoinho, macaco | não | sim |
| Terremoto e lava | não | não |

## Eventos das casas Surpresa

- **Terremoto:** todos voltam 2 casas.
- **Chuva de cartas:** cada um ganha uma carta.
- **Vento a favor:** todos avançam 2 casas (no máximo até a casa 58).
- **Erupção:** três bolas de fogo, cada uma perto de um explorador sorteado. Com castigos leves, cada um é atingido no máximo uma vez.

## A lava

- Sobe no começo de cada rodada a partir da rodada 12 (Aventura, 4 casas por vez) ou 3 (Rápido, 3,6 casas por vez). Para na casa 57.
- É conferida depois de todo movimento: quem terminar em casa coberta é tratado na hora.
- **Com "ninguém sai":** perde uma carta e corre para a primeira casa descoberta (no atalho, pelo atalho).
- **Sem ela:** sai do jogo. Se sobrar um, ele vence. Se a lava levar todos os que restam de uma vez, vence o mais avançado (no empate, o primeiro na ordem de jogada).

## Ajudas

| Ajuda | Ligada | Desligada |
|---|---|---|
| Cartas para quem está atrás | Quem está 6 casas ou mais atrás do líder tira cartas melhores. | Todos tiram do mesmo jeito. |
| Proteção depois do ataque | Ver "Defesas". | Pode ser atacado em sequência. |
| Castigos leves | Na troca e no redemoinho, ninguém volta mais de 4 casas (e nunca fica pior do que a própria troca deixaria); areia prende no máximo uma vez; erupção atinge cada um uma vez. | Sem limite. |
| Ninguém sai | A lava empurra. | A lava elimina. |
| Mira assistida | Cai onde foi mirado. | Há um desvio. |
| Chegada livre | Passar do barco vence. | Precisa do número certo. |

## Robôs

- **Fácil:** joga quase ao acaso e raramente lembra das cartas.
- **Médio:** prioridades simples; usa carta só de vez em quando e a mão treme na mira.
- **Difícil:** experimenta cada jogada no próprio motor e escolhe a de melhor resultado esperado.

Nenhum deles lê a semente da partida.

## Medidas

Feitas com `npx vite-node tests/medicao/balanco.ts ritmo|estilos|duelos|atalhos`, contando 7 s por lançamento, com robôs médios.

| Partida (ajudas Família) | Mediana | 90% terminam até | Vitórias por ordem de início |
|---|---|---|---|
| Aventura, 4 | 8,6 min | 11,0 min | 26 / 25 / 24 / 25 % |
| Aventura, 3 | 6,4 min | 8,3 min | 34 / 33 / 34 % |
| Aventura, 2 | 4,3 min | 5,6 min | 52 / 48 % |
| Rápido, 4 | 4,8 min | 7,0 min | 25 / 25 / 24 / 26 % |
| Rápido, 3 | 3,6 min | 5,1 min | 35 / 32 / 33 % |
| Rápido, 2 | 2,5 min | 3,6 min | 52 / 48 % |

| Com 4 médios | Mediana | Alguém eliminado | A lava decide |
|---|---|---|---|
| Aventura, Crianças | 8,2 min | 0 % | 0 % |
| Aventura, Desafio | 9,1 min | 47 % | 17 % |
| Rápido, Crianças | 4,5 min | 0 % | 0 % |
| Rápido, Desafio | 5,4 min | 40 % | 14 % |

- Por partida de 4 na Aventura: 15 trocas de líder, 19 bolas de fogo, 18 rodadas. No Rápido: 10 trocas, 11 bolas, 11 rodadas.

| Duelo (2 jogadores, Aventura, 4000 partidas) | Vitórias do primeiro |
|---|---|
| Médio x Fácil | 60,1 % |
| Difícil x Médio | 62,3 % |
| Difícil x Fácil | 71,6 % |

- O dado pesa muito: o que separa os níveis é sobretudo o uso das cartas e, na trilha, os perigos que o dado escolhido permite evitar.
- Atalhos: chegam antes do caminho principal em 54 % dos casos (casa 14) e 57 % (casa 36), com empate valendo meio. No Rápido, que sai depois da casa 14, só o segundo atalho conta.
