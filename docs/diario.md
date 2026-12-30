# Diário

## 29/12/2026

- Base copiada do Ludo (`e376e36`), contratos escritos em `src/shared/config.ts`, `src/engine/tipos.ts`, `src/engine/trilha.ts` e `src/scene/contrato.ts`.
- `src/engine/motor.ts`, `src/engine/validar.ts` e `src/bot/bot.ts` são esboços até a junção da frente de regras.
- Repositório: https://github.com/fabiofariaishia/fuga-do-vulcao (público). Frentes em `../jogo_tabuleiro-{regras,cena,telas,partida,musica}`, uma branch cada.
- Onda 1 em execução por cinco agentes (regras, cena, telas, partida, música), mais o planner escrevendo o plano 001 e revisando os contratos. Regras comuns em `planos/001-FUGA-DO-VULCAO/agentes/regras-comuns.md`. Vigia de 20 minutos armado.
- **Pendente, pedido do usuário:** renomear a pasta raiz para `fuga-do-vulcao`. Só depois de juntar as frentes e remover os worktrees, com a sessão do Claude fechada (hoje a pasta está em uso pela sessão e pelos agentes).
- O usuário liberou o tablet e vai mantê-lo conectado. Na Onda 1, só a frente cena o usa, para medir quadros.
- Plano 001 entregue e gravado; alertas aceitos e contratos ajustados. Começam já as Ondas 3A (oráculo, `../jogo_tabuleiro-oraculo`) e 4 (Android, `../jogo_tabuleiro-android`). Cuidado: `D:/emuladores/parar.ps1` derruba o adb do tablet.
- Frente música juntada no `main`: 8 faixas CC0 de aventura e `tensao()`. Ninguém ouviu ainda; o que conferir está em `docs/musica.md`. Na junção, trocar a faixa `paz` por `selva` em `tests/ui/armazenamento.test.ts:45`.
- Frente telas juntada no `main` (92 testes de telas e música). Capturas reais em `docs/telas/` para o usuário aprovar.
- Onda 4 (Android) juntada: ícone, abertura, botão voltar pronto para ligar, backup desligado. APK completo depende da partida.
- Pedido do usuário: bonecos personalizáveis (corpo, chapéu, blusa, bermuda ou saia). Contrato no `main`; em execução nas frentes cena, telas e partida. Plano 001 aprovado pelo checker.
- Frente cena juntada (37 testes; no Chrome do tablet, 60 quadros por segundo, mediana 16,7 ms). Frente partida pronta com motor e cena falsos (163 testes), trocando agora pela cena real. Roupas dos bonecos: sempre na cor do boneco (usuário).
- Motor juntado no `main` em versão intermediária (`add9d16`): 95 testes passam; falha só a comparação de força dos robôs, em ajuste na frente regras. Partida e oráculo já podem usá-lo.
- 18h48: primeiro vigia terminou com todas as frentes progredindo; segundo vigia armado.
- O usuário se ausentou e autorizou o orquestrador a decidir as dúvidas dos agentes e aprovar o trabalho desta entrega sem consultá-lo. Decisões tomadas nesse período ficam aqui e em `docs/decisoes.md`, para ele revisar na volta.
- Editor de bonecos juntado (69 testes de telas). A prévia 3D ainda usa desenho provisório; o definitivo vem da frente cena.
- Conferência independente das regras juntada. Rodada funda (SEMENTES=20): 210 testes, nenhuma divergência. Restam 2 falhas em tests/bot (força do difícil e tempo do teste), com a frente regras. O Ludo atualizou voltar e som; a frente partida está trazendo o que serve.
- Partida real juntada: Rápido e Aventura jogados até a vitória só com toques no Chrome, 583 testes, build ok. Em andamento: trilha com menos buracos (regras) e retoques da HUD (partida). Depois: APK, emulador e tablet.
- Trilha final juntada (7 buracos, 20 casas comuns, Aventura 8,6 min e Rápido 4,8 min de mediana). Suíte: 589 testes. APK de depuração gerado às 20h02 (12,5 MB). Teste no emulador em andamento. Tablet: Ludo em primeiro plano; perguntado à sessão do Ludo quando fica livre.
- 20h13: emulador aprovou o APK (docs/emulador.md); corrigidos a faixa branca do recorte e o voltar com carta escolhida (590 testes). Instalação no tablet: o HyperOS pediu confirmação na tela e expirou (INSTALL_FAILED_USER_RESTRICTED); **precisa de um toque do usuário**. Em andamento: medição pelo Chrome do tablet, verificação final e manual.
- Verificação final: base aprovada, com correções em andamento na frente partida (toque duplo na carta, texto da vitória pela lava, tempo do texto da bola de fogo, créditos e outras). O número de série do tablet saiu deste diário, mas continua no histórico do repositório público; reescrever o histórico é decisão do usuário.
- 20h45: correções finais juntadas (600 testes). APK final de depuração das 20h32, SHA-256 02b023fb…ecc8bf8, aprovado nos 8 itens do reteste no emulador. **Falta só com o usuário:** aceitar a instalação no tablet, ouvir músicas e sons, sentir a mira no dedo, jogar com as crianças. Depois: renomear a pasta raiz com a sessão fechada.
- APK testado no tablet (docs/cena.md): 90 quadros por segundo na mediana, som, voltar, giro e retomada certos. Queda intermitente a 45 quadros corrigida (o mar era pintado por baixo da ilha) e bandeja do dado com respiro; 608 testes. APK das 21h24 instalado no tablet às 21h25; falta repetir a medição de quadros com o aparelho livre.
