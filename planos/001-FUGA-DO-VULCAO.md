# 001 - Fuga do Vulcão: da junção ao tablet
**Status:** IMPLEMENTANDO (só falta a Onda 9 no aparelho, que depende do usuário)
**Modo:** LEVE (greenfield com base pronta; 1 planner e 1 checker)
**Execução:** autorizada pelo usuário até o fim em 29/12/2026
**Contratos dos agentes:** `~/.claude/skills/plano-multiagente-ondas/references/agentes.md`

## Histórico
- 29/12/2026: plano entregue pelo planner enquanto a Onda 1 rodava. Alertas aceitos pelo orquestrador; a redação que vale está em `docs/decisoes.md`, seção "Detalhes de regra".
- 29/12/2026: depois da entrega, o usuário liberou o tablet. A Onda 9 deixa de estar bloqueada; medições podem ser antecipadas, uma frente por vez.
- 29/12/2026: checker DEVOLVEU com 14 correções, todas técnicas. Decididas pelo orquestrador na seção de ajustes e em `docs/decisoes.md`. Premissas do Android confirmadas nos pacotes.

Li o código do `main` (`ec02665`) e o andamento dos cinco worktrees, que mudam enquanto escrevo. Os alertas abaixo valem para agora: cada um já causou ou vai causar divergência entre frentes.

## Ajustes após a revisão (prevalecem sobre o resto do plano)
- **Regras:** valem "Detalhes de regra" e "Complemento" de `docs/decisoes.md`. Botas não ativam a casa do vulcão.
- **Junção:** feita direto no `main` pelo orquestrador, frente a frente, conforme terminam: música e telas (já juntadas) → regras → android → cena → partida → oraculo. `package.json` e o lock são só da Onda 4 até ela entrar. Quem liga as pontas na Onda 2 é um único dono, depois das junções.
- **Trilha:** a lista de tipos de `CASAS` muda na frente regras. A 3B começa atualizando a branch `oraculo` com o `main`, e lê de `trilha.ts` os números da lava, da saída do Rápido e do desvio da mira.
- **Donos nas Ondas 5 a 7:** Onda 5: também `src/shared/retomada.ts`, `tests/shared/**` e os números nos textos de `src/ui/catalogo.ts` (só isso em `src/ui`). Onda 7: também `src/shared/config.ts`, `src/efeitos/**` e `src/musica/**`.
- **Metas da Onda 5 com número:** cada atalho melhora o resultado em 30% a 70% dos casos; no Desafio, a lava elimina alguém em 20% a 60% das partidas e decide menos de 50%. Os números finais vão para `docs/regras.md`.
- **Onda 7, critérios a mais:** quatro nomes digitados direto e quatro jogadores cadastrados; cada uma das seis ajudas ligada e desligada pela tela chega à partida.
- **Onda 8, a mais:** medir de novo o tempo de partida com as durações finais da cena. Registrar a versão do WebView do emulador e do tablet: abaixo da 140, o Capacitor zera as variáveis de área segura.
- **Onda 9 liberada:** uma frente por vez no aparelho, sem interromper o Ludo. Correção de desempenho é da cena, com testes e APK refeitos.

- **Bonecos personalizáveis (pedido novo):** contrato `Aparencia` em `src/shared/config.ts`. Cena desenha as peças, telas fazem o editor com prévia, partida valida e repassa. Entra na Onda 1.
- **Reconferência do checker:** APROVADO. Avisos: no catálogo, macaco dá a carta "ao último" e "Nem vem!" não vale para erupção.

## Alertas para a Onda 1

**Travam a partida ou deixam o estado incompleto**

| # | Furo | Correção em uma linha |
|---|---|---|
| A1 | As botas podem parar na bifurcação antes do dado. `depoisDaMira` diz para onde voltar após a mira, mas nada diz isso após `caminho` (`tipos.ts:65-68`). A vez se perde ou o dado é lançado duas vezes. | Acrescentar `depoisDoCaminho: 'jogar' \| 'passar'` (Item 1). |
| A2 | "Na 3ª tentativa sai de qualquer jeito", mas o estado só tem `preso: boolean`. Não há onde contar. | Acrescentar `tentativas: number`, zerado ao soltar ou ao ser movido. |
| A3 | A lava pode eliminar todos na mesma subida. `fase: 'fim'` com `vencedor: null` quebra a partida (`partida.ts:215` usa `vencedor!`). | Sobrou um: ele vence na hora. Caíram todos juntos: vence o mais avançado, e no empate o primeiro na ordem de jogada. `fim` sempre tem vencedor. |
| A4 | Lava e vento podem empurrar alguém, ou vários, para o barco fora da vez. | Só se chega ao barco na própria vez: vento e lava param na casa 58, e a lava para de subir na 57. |
| A5 | Quem recua para dentro da lava (buraco, ímã, bola, terremoto) fica num lugar proibido até a próxima subida. | Conferir a lava depois de **todo** movimento, não só quando ela sobe. |
| A6 | Quem está preso e é trocado, puxado ou atingido continua `preso` em outra casa. | Todo movimento involuntário solta. Invariante: `preso` só em `areiaMovedica`. Preso não usa botas. |

**Fazem duas frentes divergirem**

| # | Furo | Correção em uma linha |
|---|---|---|
| B1 | "Voltar N" é ambíguo: as casas 22 e 44 têm duas anteriores, e do atalho (60 a 65) não há regra. | Volta pela trilha principal. No atalho, volta por ele até a bifurcação (14 ou 36) e segue pela principal. |
| B2 | O vento atravessa bifurcações (13→15, 35→37) de quem não está jogando. | Movimento que não é dado nem botas segue `proximas[0]`, sem perguntar. |
| B3 | O escudo bloqueia "ataque ou castigo" em `tipos.ts:44`, mas o catálogo das telas diz só "ataque". | Escudo: bola, ímã, troca, banana, buraco, areia, redemoinho e macaco. "Nem vem!" e proteção: só bola, ímã e troca. Nada defende de terremoto nem da lava. Ordem: proteção, escudo, "Nem vem!". Ajustar o texto. |
| B4 | O efeito da banana não está definido, e nenhuma regra usa `perdeVez`. | Quem **parar** nela volta 2, a casca some e a casa não faz efeito. `perdeVez` fica em 0, reservado. |
| B5 | `castigosLeves` promete no máximo 4 casas para trás, mas redemoinho e troca podem custar 40. | Com a ajuda ligada, quem perde lugar nessas trocas recua no máximo 4. Na areia, sai na 2ª tentativa. |
| B6 | A frente partida criou `rodadaDaLava?` em `tipos.ts`, e o motor não sabe disso. | Tornar obrigatório e preenchido por `novoJogo`. |
| B7 | Há dois catálogos: `src/ui/catalogo.ts` (telas, pronto) e `src/partida/catalogo.ts` (ponte da partida). | Vale o das telas. A ponte só reexporta e sai na junção. |
| B8 | A construção da `Cena` não está no contrato. | Congelar `new Cena(canvas, estado)`, como em `cena.ts:69`. |
| B9 | "Último" e "quem está atrás" não tratam empate, vítima em último nem mão cheia. | Ordenar por `avanco`; no empate, quem joga depois. Último não é roubado nem trocado. Mão cheia: carta descartada, com `para: null`. |
| B10 | Combinações de dado sem regra. | Dourado e duplo não somam: são dois dados. O escolhido fixa o primeiro. Na areia, "par" é a soma par. |
| B11 | `jogaDeNovo` libera outra carta? | Não. `usouCarta` só zera quando a vez passa. |
| B12 | Com chegada exata, o que acontece ao passar do barco? | Fica onde está, emite `passouDoBarco` e a vez passa. |
| B13 | `desmoronadas` muda a casa, mas `CASAS[i].tipo` continua `desmorona`. | Exportar `tipoAtual(estado, casa)` do motor. Cena, HUD e robô usam essa função. |

**Diversão e online**

| # | Furo | Correção em uma linha |
|---|---|---|
| C1 | Erupção com ângulo e força ao acaso acerta cada explorador em só 1% a 3% das bolas (calculado com a trilha real). O evento parecerá quebrado. | Cada bola sorteia um explorador e cai perto dele, com desvio sorteado. |
| C2 | O raio da bola é 1,40 e as casas vizinhas ficam de 1,39 a 1,41: 31 dos 59 pares são atingidos juntos e 28 não, por arredondamento. | Usar 1,5 (a casa e as vizinhas). Quem lança nunca se atinge. |
| C3 | O robô recebe `semente` e pode prever o dado. No online, o cliente também poderia. | O robô não lê `semente` para avaliar jogadas. No servidor, ela é removida antes do envio. |
| C4 | `Acao` não diz quem agiu. | Não mudar o motor: o servidor compara o autor com `jogadores[vez].cor`. |
| C5 | Mudar a trilha invalida partidas salvas sem que o validador perceba (`retomada.ts:34` fixa a versão 1). | Subir `versao` sempre que `CASAS` mudar. |
| C6 | `acoesLegais` vazia em `mirar` parece estado sem saída. | Documentado e correto. Todo teste de "sem saída" precisa excluir `mirar` e `fim`. |

`tests/shared/**`, `src/shared/retomada.ts` e `README.md` não têm dono. `retomada.test.ts` ainda usa `criarPartida` e `escolherJogada`, do Ludo. Ficam para a junção.

---

### TL;DR
- **Duas frentes podem começar já**, sem esperar a junção: o oráculo das regras (3A) e o Android nativo (4).
- A junção (2) é em série: regras → telas → música → cena → partida. Ela termina com uma partida completa jogada no navegador.
- Depois dela, três frentes em paralelo: equilíbrio (5), cena (6) e partida com telas (7).
- A Onda 8 gera o APK, testa no emulador e fecha a documentação. A 9 espera o tablet.
- O emulador não mede desempenho nem som. Isso só o tablet responde.

### Decisões

| Tema | Alternativas | Escolha e motivo |
|---|---|---|
| Junção | direto no `main`; branch `integracao` | **`integracao`**, em worktree próprio. O `main` só avança quando tudo estiver verde. |
| Conferência das regras | só invariantes; só oráculo; os dois | **Os dois.** O oráculo acha regra errada; as invariantes acham estado impossível. O oráculo é escrito por quem não leu o motor. |
| Botão voltar | código na `MainActivity`; `@capacitor/app` | **`@capacitor/app` 8.1.3.** Já trata o `OnBackPressedCallback` e tem `minimizeApp`. Sem ele, voltar fecha o app. |
| Vibração | Haptics; `navigator.vibrate` | **Manter `navigator.vibrate`.** Já funciona e a permissão está no manifesto. |
| Abertura | plugin; tema nativo | **Tema nativo**, sem dependência nova. |
| Backup do Android | ligado; desligado | **Desligado.** Os nomes das crianças não vão para a nuvem. |
| Assinatura | agora; na etapa da loja | **Na etapa da loja.** Agora só o APK de depuração. |

### Descobertas que zeraram ambiguidade
- **Voltar:** o Android do Capacitor não trata o botão sozinho. `BridgeWebViewClient.java:64` chama `bridge.reset()` a cada página, então `index.html` e `jogo.html` precisam registrar cada um o seu ouvinte.
- **Áreas seguras:** o CSS usa `env(safe-area-inset-*)`, mas o `SystemBars` injeta `--safe-area-inset-*` (`SystemBars.java:284-287`). É preciso ler os dois.
- **Áudio:** o WebView já libera som sem toque (`Bridge.java:650`).
- **Internet:** o Ludo abre no tablet sem essa permissão, e o manifesto daqui também não a tem.
- **Ícone e abertura** ainda são os do Capacitor.
- **Ambiente:** `JAVA_HOME` (JDK 21) e `GRADLE_USER_HOME` (`D:\gradle_home`) estão definidos; `ANDROID_HOME` não. O SDK 36 está na pasta padrão do usuário.
- **Desempenho no Ludo:** o gargalo era o preenchimento de pixels. `MeshLambertMaterial` no tabuleiro levou a mediana de 22,3 para 11,2 ms.
- **`D:\emuladores\parar.ps1` executa `adb kill-server`**, o que derruba a conexão do tablet em uso pelo Ludo. Não usar.

### Cenários

| Cenário | Situação |
|---|---|
| `jogo.html?config=` salva e vira `?retomar=1` ⭐ | referência (`main.ts:29`) |
| Retomar em `jogar`, `caminho` e `mirar` 🆕 | três fases, não duas |
| Voltar na partida 🆕 | fecha a janela aberta; na mira vinda de carta ou casa, não cancela; senão, abre "Sair da partida?" |
| Voltar nas telas 🆕 | tela anterior; no início, minimiza |
| Todas as pessoas eliminadas 🆕 | oferece "Ver até o fim" ou "Sair" |

### Itens de mudança

#### Item 1 — Completar o estado (A1, A2, B6) · `src/engine/tipos.ts:45-46`, `:67-68`, `:73` · Confiança: alta
Aplicar agora na frente regras e avisar a partida.

**Before:**
```ts
  /** Na areia movediça: só sai com número par. */
  preso: boolean;
```
```ts
  /** De `mirar`, volta para `jogar` (carta) ou encerra a vez (casa). */
  depoisDaMira: 'jogar' | 'passar';
```
```ts
  rodada: number;
```
**After:**
```ts
  /** Na areia movediça: só sai com número par. */
  preso: boolean;
  /** Tentativas de sair da areia já feitas. */
  tentativas: number;
```
```ts
  /** De `mirar`, volta para `jogar` (carta) ou encerra a vez (casa). */
  depoisDaMira: 'jogar' | 'passar';
  /** De `caminho`, volta para `jogar` (botas) ou encerra a vez (dado). */
  depoisDoCaminho: 'jogar' | 'passar';
```
```ts
  rodada: number;
  /** Rodada em que a lava começa a subir. */
  rodadaDaLava: number;
```

#### Item 2 — Plugin do botão voltar · `package.json:6-16` · Confiança: alta
**Before:**
```json
    "test": "vitest run"
  },
  "dependencies": {
    "@capacitor/android": "8.7.2",
```
**After:**
```json
    "test": "vitest run",
    "verificar": "tsc --noEmit && vitest run && vite build",
    "android": "npm run build && cap sync android"
  },
  "dependencies": {
    "@capacitor/android": "8.7.2",
    "@capacitor/app": "8.1.3",
```
O `cap sync` atualiza `capacitor.build.gradle` e `capacitor.settings.gradle`; não editar à mão.

**Novo `src/plataforma/voltar.ts`:** `aoVoltar(tratar: () => boolean): void`. No aparelho, ouve `backButton` e, se `tratar` devolver `false`, chama `App.minimizeApp()`. No navegador, usa Esc. A Onda 4 cria e testa; a 7 liga.

#### Item 3 — Manifesto · `android/app/src/main/AndroidManifest.xml:5` · Confiança: alta
**Before:** `        android:allowBackup="true"`
**After:** `        android:allowBackup="false"`

#### Item 4 — Ícone e abertura · `android/app/src/main/res/**`, `recursos/**` (novo) · Confiança: alta
**`values/styles.xml:19-21` — Before:**
```xml
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
    </style>
```
**After:**
```xml
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
```
**`values/ic_launcher_background.xml:3`:** `#FFFFFF` → `#17375e`.

**`mipmap-anydpi-v26/ic_launcher.xml:4` e `ic_launcher_round.xml:4` — Before:**
```xml
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
```
**After:**
```xml
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
```
- `recursos/icone.svg` (vulcão, bola de fogo e barco, arte própria) e `recursos/gerar-icones.mjs` geram os PNGs com o Playwright. O desenho cabe nos 66 dp centrais dos 108.
- Saem os 11 `drawable*/splash.png`.

#### Item 5 — Versão · `android/app/build.gradle:11` · Confiança: alta
**Before:** `        versionName "1.0"`
**After:** `        versionName "0.1.0"`

#### Item 6 — Áreas seguras · `src/shared/tokens.css:12` · Confiança: alta
**Before:** `  --toque-min: 48px;`
**After:**
```css
  --toque-min: 48px;
  /* O Capacitor injeta --safe-area-inset-*; no navegador vale env(). */
  --area-topo: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
  --area-direita: var(--safe-area-inset-right, env(safe-area-inset-right, 0px));
  --area-baixo: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
  --area-esquerda: var(--safe-area-inset-left, env(safe-area-inset-left, 0px));
```
Trocar os `env(...)` de `src/partida/estilo.css`, `src/ui/estilo/telas.css` e `src/ui/componentes/pausa-resultado.css` por esses nomes.

### Ondas

**Regras comuns:** no total, 1 Gradle, 1 emulador e 3 páginas do Chrome por vez; `vitest --maxWorkers=2` nos worktrees; porta livre nos servidores; sem `sleep`. Ninguém edita fora da própria pasta; pedidos vão no relatório.

```
Onda 1 ──► 2 ──► 5, 6 e 7 (juntas) ──► 8 ──► 9 (tablet)
3A e 4: já    3B: assim que a branch regras fechar
```

#### Onda 1 — Cinco frentes (em execução)
Regras, cena, telas, partida e música, cada uma na sua pasta e branch. É código novo sobre os contratos. Falta aplicar os alertas e o Item 1.

#### Onda 2 — Junção e piloto no navegador · Confiança: alta na ordem, média nos conflitos
- **Objetivo:** partida completa jogável, das telas até a vitória.
- **Arquivos:** todos (dono único), mais `tests/shared/**`, `src/shared/retomada.ts`, `README.md` e `docs/diario.md`.
- **Ordem e conflitos prováveis:**
  1. **regras:** base das demais.
  2. **telas:** traz o catálogo usado pela HUD.
  3. **música:** encontra as telas em `src/ui/armazenamento.ts` (`faixa`) e na tela de ajustes.
  4. **cena:** alterou `tests/partida/geometria.test.ts`, pasta da partida.
  5. **partida:** conflita em `tipos.ts` (`rodadaDaLava`) e no catálogo duplicado.
- **Ligar:**
  - Catálogo: a HUD e `faixa.ts` usam `src/ui/catalogo.ts`; apagar a ponte.
  - Área livre: `hud.areaLivre` passa a descontar a mão de cartas. Chamar `redimensionar` quando a HUD muda de altura, não só no `resize`.
  - Lava perto: `tensao()` quando a lava já subiu e alguma pessoa está a até 6 casas dela. Avaliar depois de `encenar` e ao retomar; desligar no fim.
  - Fim de `encenar`: a cena termina igual a `posicionar(estado)`.
  - Reescrever `retomada.test.ts` para as três fases.
- **Verificação:** depois de cada junção, os testes daquela frente. Ao final, `tsc`, suíte e build ao mesmo tempo; depois as capturas de telas e partida.
- **Critérios de teste:** uma partida Rápida e uma Aventura até o fim, só por toque; recarregar em `jogar`, `caminho` e `mirar`; capturas em 412×915, 915×412, 1138×711 e 711×1138; console sem erros; nenhuma sobra do Ludo (`peao`, `classico`, `sairComUm`).
- **Concluída quando:** `integracao` está verde, entrou no `main` e as capturas estão em `docs/`.
- **Depende de:** Onda 1 · **Paralelizável com:** 3 e 4
- **Precisa de servidor/infra:** Vite e Chrome · **Worktree viável:** sim (`../jogo_tabuleiro-juncao`)

#### Onda 3 — Conferência independente das regras · Confiança: alta
- **Objetivo:** provar que o motor segue `docs/decisoes.md` e os alertas aceitos.
- **Arquivos:** `tests/regras/**`.
- **3A (já):** `oraculo.ts`, escrito só com as decisões, a trilha e os tipos, **sem ler o motor**.
- **3B (com a branch regras pronta):**
  - comparador: mesmos dados e escolhas nos dois lados, comparando estado a estado;
  - invariantes: 0 a 3 cartas; ninguém na lava; `preso` só na areia; `fim` tem vencedor; sempre há ação fora de `mirar` e `fim`; toda ação listada é aceita e as demais lançam erro;
  - prontidão online: ida e volta em JSON no meio da partida não muda nada; mesma semente e ações dão o mesmo fim; `src/engine` não importa tela, 3D nem relógio;
  - cobertura: 2 a 4 jogadores, 2 modos, as 64 combinações de ajudas, com contagem mínima de cada casa, carta e evento.
- **Concluída quando:** nenhuma divergência sem explicação. Erro do motor é corrigido pela frente regras (ou pela 5, depois da junção).
- **Depende de:** 3A: alertas decididos; 3B: branch regras · **Paralelizável com:** 2 e 4; 3B também com 6 e 7
- **Precisa de servidor/infra:** não · **Worktree viável:** sim

#### Onda 4 — Android nativo · Confiança: alta
- **Objetivo:** identidade própria e botão voltar disponível.
- **Arquivos:** `android/**`, `recursos/**`, `package.json`, lock, `src/plataforma/**`, `tests/plataforma/**`.
- **Passos:** Itens 2 a 5.
- **Critérios de teste:** `voltar` testado com o plugin simulado; `assembleDebug` passa mesmo com o jogo incompleto (usar `vite build` direto, pois o `tsc` só fecha na junção); ícone conferido em máscara redonda e quadrada.
- **Concluída quando:** o APK sai com ícone e abertura próprios.
- **Depende de:** nenhuma · **Paralelizável com:** 1, 2 e 3
- **Precisa de servidor/infra:** Gradle · **Worktree viável:** sim, com `npm ci`

#### Onda 5 — Equilíbrio · Confiança: média (os números saem da simulação)
- **Objetivo:** partidas no tempo pedido e robôs com níveis distintos.
- **Arquivos:** `src/engine/**`, `src/bot/**`, `tests/engine/**`, `tests/bot/**`, `tests/medicao/**`, `docs/regras.md`.
- **Passos:** simular com 2, 3 e 4 jogadores, por modo e pacote de ajudas, em processos paralelos de até 1 minuto. Converter ações em tempo com as durações reais da cena mais um tempo de decisão por pessoa, declarado no relatório.
- **Metas:**
  - Aventura com 4: mediana de 10 a 15 minutos; Rápido: cerca de 5; p90 até 1,5 vez a mediana;
  - difícil vence médio, e médio vence fácil, em pelo menos 60% dos duelos;
  - quem começa não passa de 5 pontos acima da parte justa;
  - cada atalho compensa às vezes, nunca sempre;
  - no Desafio, a lava elimina alguém em parte das partidas, sem decidir a maioria.
- **Ajustar nesta ordem:** ritmo da lava, saída do Rápido, pesos das cartas e, por último, a trilha (exige C5 e avisar a cena).
- **Concluída quando:** as metas são atingidas, ou o desvio está explicado, e a 3B passa de novo.
- **Depende de:** 2 e 3B · **Paralelizável com:** 6 e 7
- **Precisa de servidor/infra:** não · **Worktree viável:** sim

#### Onda 6 — Polimento da cena · Confiança: média (julgamento visual)
- **Arquivos:** `src/scene/**`, `tests/scene/**`, `docs/cena.md`.
- **Passos:** revisar as capturas da 2; leitura das casas de longe; até 4 exploradores na mesma casa; lava, bola de fogo e vitória; enquadramento da mira em pé; "reduzir movimento" sem partículas nem tremor.
- **Limites:** `MeshLambertMaterial` nas superfícies grandes, peças repetidas instanciadas, teto de 2,6 milhões de pixels e cena parada sem animação. Registrar chamadas de desenho por quadro. O contrato não muda.
- **Concluída quando:** as novas capturas mostram cada tipo de casa reconhecível em 412×915.
- **Depende de:** 2 · **Paralelizável com:** 3B, 5 e 7
- **Precisa de servidor/infra:** Vite e Chrome · **Worktree viável:** sim

#### Onda 7 — Partida e telas: acabamento · Confiança: alta
- **Arquivos:** `src/partida/**`, `src/ui/**`, `src/shared/tokens.css`, `index.html`, `jogo.html`, `tests/{partida,ui}/**`, `scripts/capturas-*.mjs`, `docs/{partida,telas}.md`.
- **Passos:** Item 6; ligar `aoVoltar` nas duas páginas; "Ver até o fim"; textos do catálogo conforme os alertas; fonte do sistema em 1,3x e 2x; toque duplo rápido no dado e na carta.
- **Concluída quando:** os cenários de voltar passam com Esc e nada fica cortado nas quatro medidas.
- **Depende de:** 2 e 4 · **Paralelizável com:** 3B, 5 e 6
- **Precisa de servidor/infra:** Vite e Chrome · **Worktree viável:** sim

#### Onda 8 — APK, emulador e documentação · Confiança: alta
- **Objetivo:** APK conferido em telefone e pronto para o tablet.
- **Arquivos:** correções pontuais, `docs/manual.md`, `docs/diario.md`, `README.md`.
- **Passos:**
  1. Juntar 5, 7 e 6, nessa ordem; `npm run verificar`; repetir a 3B.
  2. `npm run android` e `gradlew.bat assembleDebug`, com `ANDROID_HOME` só no processo.
  3. Subir `D:\emuladores\iniciar-telefone.ps1` em segundo plano.
  4. **Todo comando adb com `-s emulator-5554`.** Encerrar com `adb -s emulator-5554 emu kill`, nunca com `parar.ps1`.
  5. Ao mesmo tempo, outra frente escreve o manual: gerar, instalar, atualizar, onde fica cada coisa e créditos das músicas.
- **Critérios de teste:** abre sem internet; ícone e abertura; partida Rápida por toque; voltar em cada tela; girar durante a mira; encerrar o processo e continuar; instalar por cima mantendo a partida; áreas seguras com as barras visíveis; `logcat` sem erro do app.
- **Concluída quando:** tudo passa e o caminho e o SHA-256 do APK estão no diário.
- **Depende de:** 3 a 7 · **Paralelizável com:** nenhuma
- **Precisa de servidor/infra:** Gradle e emulador · **Worktree viável:** não (emulador único)

#### Onda 9 — Tablet real · BLOQUEADA até o aparelho voltar · Confiança: alta no roteiro
- **Passos:** confirmar com o usuário que o tablet está livre; instalar com `-s <serial>`; medir 30 s em pé e 30 s deitado; jogar com o dedo; ouvir efeitos e música; 20 minutos contínuos para calor e memória.
- **Metas:** mediana até 16,7 ms e p95 até 33 ms; menu em até 3 s.
- **Se faltar desempenho:** reduzir `PIXELS_MAXIMOS`, depois sombras, depois partículas.
- **Só uma pessoa avalia:** conforto do estilingue, volumes e se as crianças entendem.
- **Concluída quando:** o usuário joga e aprova.
- **Depende de:** 8 e o aparelho · **Paralelizável com:** nenhuma
- **Precisa de servidor/infra:** tablet por USB · **Worktree viável:** não

**Depois da 8:** remover os worktrees e renomear a pasta raiz para `fuga-do-vulcao`, com a sessão fechada (pedido registrado no diário).

### Pontos de validação
- **Felizes:** 1 pessoa contra 3 robôs; 4 pessoas; os dois modos; os três pacotes de ajudas; revanche.
- **Regressão:** `?config=`, `semente`, `?pular=`; zoom e volta à vista padrão; volumes e botões separados.
- **Atenção:** pinça durante a mira; botas parando na bifurcação e no vulcão; minimizar no voo da bola; dois exploradores na casa atingida; lava alcançando três de uma vez; retomar com a música tensa.

### Riscos
- **Alertas chegarem tarde às frentes** → enviar já; o que não entrar vira a primeira tarefa da junção.
- **Oráculo repetir o erro do motor** → autor diferente, sem ler `motor.ts`.
- **Cena pesar mais que a do Ludo** → limites da Onda 6; confirmação só na 9.
- **Emulador passar e o tablet falhar** → não declarar desempenho nem som como testados antes da 9.
- **Derrubar o adb do Ludo** → `-s` sempre, sem `kill-server`.
- **APK da loja com outra assinatura** → não instala por cima do de depuração; será preciso desinstalar, e a partida salva se perde.

### Premissas críticas
1. O motor é a única fonte do estado, em JSON completo e com semente.
2. Os alertas A1 a A6 entram antes da junção.
3. `ContratoCena` não muda depois da Onda 2.
4. Cada página registra o próprio ouvinte do botão voltar.
5. Nenhuma chave ou senha entra no repositório, que é público.
6. O tablet não é tocado até o usuário liberar.

### Pendências
- **`tensao()`** — [lacuna técnica] ainda não existe em nenhum worktree; conferir a assinatura no relatório da música.
- **Before das junções** — [lacuna técnica] os arquivos ainda mudam; ler na hora da Onda 2.
- **WebView do emulador** — [lacuna técnica] versão não verificada; registrar na Onda 8.
- **Alertas B3, B4, B5 e C1** — [decisão do orquestrador] são regras novas propostas por mim. Não contrariam escolha marcada como "(usuário)"; registrar em `docs/decisoes.md`.
- **Liberação do tablet** — [decisão do usuário] bloqueia só a Onda 9.

Nenhuma decisão do usuário bloqueia as Ondas 2 a 8.
