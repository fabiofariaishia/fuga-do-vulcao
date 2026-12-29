# Decisões

Registradas em 29/12/2026. Itens com "(usuário)" foram pedidos ou escolhidos por ele; os demais são do orquestrador e podem mudar.

## Produto

- **Jogo:** Fuga do Vulcão, escolhido entre quatro conceitos (usuário). Emocionante, claro, para família e crianças, com casas e cartas de bônus e de prejuízo (usuário).
- **Tecnologia:** cópia da base do Ludo 3D (Three.js + TypeScript + Vite + Capacitor) em repositório separado; o Ludo não é alterado (usuário). Origem: commit `e376e36` do repositório `ludo-3d`.
- **Partida:** todos no mesmo aparelho, sem internet, mas pronta para online depois (usuário). O motor não conhece tela, 3D, relógio nem `Math.random`; estado e ações são JSON.
- **Participantes:** 2 a 4, qualquer mistura de pessoas e robôs, pelo menos 1 pessoa. Nome digitado direto; até 4 jogadores cadastrados. Robôs fácil, médio e difícil (usuário).
- **Bonecos personalizáveis (usuário, 29/12/2026):** corpo feminino ou masculino e 4 opções de chapéu, de blusa e de parte de baixo (duas bermudas e duas saias), livres para os dois corpos. As roupas usam sempre a cor padrão do boneco, sem escolha de cor (usuário). Vale para quem é cadastrado e para quem só digita o nome; robôs recebem roupas variadas.
- **Som:** botões separados no tabuleiro para ligar e desligar efeitos e música, e dois volumes independentes (usuário). A música muda para faixas de **aventura**, escolhidas sem precisar de confirmação dele (usuário, 29/12/2026); as do Ludo saem. Só licença que permita uso comercial e redistribuição (de preferência CC0).
- **Também do Ludo (usuário):** salvar e retomar a partida, zoom por pinça com volta à vista padrão, em pé e deitado, APK agora e loja depois.
- **Tablet:** Redmi Pad 2 liberado para testes durante o desenvolvimento (usuário, 29/12/2026). A sessão do Ludo usa o mesmo aparelho: uma frente por vez, sem mexer no app do Ludo nem interromper quem estiver jogando.
- **Marcas:** Fireball Island, Jumanji e Mario Party serviram só de inspiração. Nomes, textos, personagens e arte são nossos.

## Regras

- Cada um tem **um** explorador, do templo ao pé do vulcão até o barco. Quem chega primeiro vence.
- Na vez: pode usar **uma** carta e lança o dado; anda e a casa em que parar faz efeito. Só a casa final da jogada e a de uma catapulta ou cipó contam (sem corrente infinita: no máximo 3 efeitos por jogada).
- **Casas boas:** catapulta (+5), cipó (atalho), dado dourado (dois dados na próxima vez), escudo, baú (carta), joga de novo.
- **Casas ruins:** buraco (volta 4), areia movediça (só sai com par; na 3ª tentativa sai de qualquer jeito), redemoinho (troca com o último), desmorona (quem pisa passa, depois vira buraco), macaco (rouba uma carta e dá a quem está atrás).
- **Casas do vulcão:** o jogador **mira e lança uma bola de fogo, escolhendo direção e força** (usuário). Atingido recua 3 casas; escudo ou "Nem vem!" defendem.
- **Casa de evento:** terremoto (todos voltam 2), chuva de cartas, vento (todos avançam 2), erupção (três bolas de fogo ao acaso).
- **Bifurcações:** dois atalhos curtos e perigosos.
- **Cartas (até 3 na mão, abertas):** botas, dado duplo, dado escolhido, troca, ímã, casca de banana, bola de fogo e "Nem vem!".
- **Lava:** depois de algumas rodadas sobe a cada rodada a partir do templo. Alcançou alguém: perde uma carta e corre para a frente da lava, ou sai do jogo, conforme a opção. É o que garante o fim da partida.
- **Variedade antes de duração (orquestrador, na ausência do usuário):** para chegar a 10 minutos a trilha precisaria de 17 buracos. Ficam no máximo 7, com casas variadas, e a Aventura passa a mirar 8 a 11 minutos.
- **Modos:** Aventura (8 a 11 minutos com 4 jogadores) e **Rápido** (usuário; cerca de 5 minutos: todos começam adiantados, com uma carta, e o vulcão acorda antes). Tempos a confirmar por simulação.
- **Ajudas para crianças são opções** (usuário), em `Ajudas` de `src/shared/config.ts`, com três pacotes: Crianças, Família (padrão) e Desafio.

## Detalhes de regra (revisão do planner, aceitos pelo orquestrador em 29/12/2026)

- **Chegar ao barco só na própria vez:** vento, lava e demais empurrões param na casa 58; a lava para de subir na 57.
- **Fim sempre tem vencedor:** sobrou um, ele vence. Se a lava tirar todos os restantes de uma vez, vence o mais avançado; no empate, o primeiro na ordem de jogada.
- **Lava conferida depois de todo movimento:** quem recuar para dentro dela é tratado na hora. Quem recua por um efeito nunca fica em casa coberta.
- **Areia:** todo movimento involuntário solta o preso; preso não usa botas. Sai com soma par; na 3ª tentativa sai de qualquer jeito (na 2ª com `castigosLeves`). `preso` só existe em casa de areia.
- **Voltar casas:** pela trilha principal. Quem está num atalho volta por ele até a bifurcação e segue pela principal.
- **Bifurcação:** só dado e botas perguntam o caminho; os outros movimentos seguem `proximas[0]`. Botas voltam para `jogar`; dado encerra a vez.
- **Defesas, nesta ordem:** proteção, escudo, "Nem vem!". Escudo defende de bola, ímã, troca, banana, buraco, areia, redemoinho e macaco. Proteção e "Nem vem!" só de ataques de jogadores: bola, ímã e troca. Nada defende de terremoto nem da lava.
- **Banana:** quem **parar** nela volta 2, a casca some e a casa não faz efeito. Quem a deixou não escorrega enquanto não sair da casa.
- **`castigosLeves`:** quem perde lugar em troca ou redemoinho recua no máximo 4 casas, e nenhum outro castigo passa de 4.
- **Último, empate e mão cheia:** ordem por `avanco`; no empate, está atrás quem joga depois. O último não é roubado pelo macaco nem trocado pelo redemoinho. Carta que não cabe na mão é descartada (`para: null`).
- **Dados:** dourado e duplo não somam: são dois dados. O valor escolhido fixa o primeiro.
- **Joga de novo:** não libera outra carta; `usouCarta` só zera quando a vez passa.
- **Chegada exata:** se passar do barco, fica onde está, emite `passouDoBarco` e a vez passa.
- **Casa desmoronada:** usar `tipoAtual(estado, casa)` do motor.
- **Bola de fogo:** raio 1,5 (a casa e as vizinhas). Quem lança nunca se atinge.
- **Erupção:** cada bola sorteia um explorador e cai perto dele, com desvio.
- **Robô:** não lê `semente` para avaliar jogadas; no online, o servidor a retira antes de enviar o estado e confere se o autor da ação é `jogadores[vez]`.
- **Partidas salvas:** subir `versao` em `src/shared/retomada.ts` sempre que `CASAS` mudar.
- **Todas as pessoas eliminadas:** a partida oferece "Ver até o fim" ou "Sair".
- **Lava perto (`tensao`):** ligada quando a lava já subiu e alguma pessoa está a até 6 casas dela.

### Complemento (revisão do checker, 29/12/2026; prevalece sobre o texto acima)

1. **Botas e chegada:** com chegada exata, se passarem do barco a pessoa fica onde está, a carta é gasta, sai `passouDoBarco` e ela ainda lança o dado. Botas que chegam ao barco vencem.
2. **Botas não ativam a casa nem a banana** em que param.
3. **Lava num atalho:** quem está no atalho foge pelo próprio atalho (`proximas[0]`) até a primeira casa descoberta.
4. **Bola lançada pelo vulcão (erupção):** só o escudo defende. Com `castigosLeves`, cada um é atingido no máximo uma vez por erupção.
5. **Banana:** só vale para quem termina ali a própria jogada (dado, catapulta ou cipó), não para quem foi empurrado. Mesmo defendida pelo escudo, a casca some e a casa não faz efeito.
6. **Troca:** as defesas só agem quando o alvo perderia terreno. Quem está preso e usa a troca se solta.
7. **Macaco:** a carta vai para o último colocado.
8. **Desmorona:** só conta quem para na casa; atravessar não a derruba.
9. **Fim:** se a lava pega todos juntos, o vencedor pode estar em casa coberta.
10. **Limite de 4 casas na troca e no redemoinho:** nunca deixa a pessoa pior do que a troca deixaria. Se a conta do limite cair atrás do lugar da troca, vale o lugar da troca (da 65 para a 37, fica na 37).
11. **No templo:** ataque em quem está na casa 0 não gasta defesa nem dá proteção, porque não há para onde recuar; a banana não pode ser deixada ali.
12. **Troca entre dois na mesma casa** não é oferecida.
13. **Ordem de jogada:** a lista de jogadores é girada para começar por quem foi sorteado.
14. **Eventos:** quem voa tem no `caminho` só o destino; casa que desmorona não emite `caiu`; não há `passouVez` quando o jogo acaba; o vencedor não recebe `eliminado` quando a lava pega todos.
