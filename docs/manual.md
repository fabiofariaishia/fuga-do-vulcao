# Manual da Fuga do Vulcão

## Visão geral

Jogo de tabuleiro em 3D para telefones e tablets Android: 2 a 4 exploradores (pessoas e robôs, ao menos 1 pessoa) correm do Templo ao Barco antes que a lava os alcance. Todos jogam no mesmo aparelho, sem internet. É feito em TypeScript, Three.js e Vite, empacotado com Capacitor. As regras estão em [regras.md](regras.md).

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `src/engine` | Motor das regras (estado e ações em JSON) e a trilha |
| `src/bot` | Robôs fácil, médio e difícil |
| `src/scene` | Ilha e bonecos em 3D |
| `src/partida` | Condução da partida, HUD e toques (`jogo.html`) |
| `src/ui` | Menus, jogadores e ajustes (`index.html`) |
| `src/efeitos`, `src/musica` | Sons sintetizados e música |
| `src/shared` | Configuração das regras, partida salva e cores |
| `src/plataforma` | Botão voltar |
| `public/musicas` | Faixas e [créditos](../public/musicas/CREDITOS.md) |
| `recursos` | Arte do ícone e gerador dos PNGs |
| `android` | Projeto Android |
| `scripts` | Capturas, partida automática, conversão das músicas |
| `tests` | Testes por área; `tests/regras` é a conferência independente e `tests/medicao` mede o equilíbrio |

| Documento | Assunto |
|---|---|
| [decisoes.md](decisoes.md) | O que foi decidido e por quem |
| [diario.md](diario.md) | Andamento |
| [regras.md](regras.md) | Regras como o motor as aplica, robôs e medidas de ritmo |
| [partida.md](partida.md) | Condução, voltar, som e HUD |
| [telas.md](telas.md) | Menus, catálogo e bonecos |
| [cena.md](cena.md) | Cena 3D e desempenho |
| [musica.md](musica.md) | Faixas e música de tensão |
| [conferencia.md](conferencia.md) | Conferência independente das regras |
| [android.md](android.md) | Identidade do app, ícone e abertura |
| [emulador.md](emulador.md) | Teste do APK no emulador |
| [Plano 001](../planos/001-FUGA-DO-VULCAO.md) | Plano de implementação |

## Preparar

- Node 22 (usado: 22.2.0) e `npm ci`.
- Google Chrome instalado, para os scripts que abrem o navegador.
- Python com Pillow, só para compactar capturas.
- Para o APK: JDK 21 em `JAVA_HOME` e Android SDK (API 36).

Os comandos abaixo rodam na raiz do projeto.

## Rodar

```
npm run dev
```

Abre o jogo em `http://localhost:5173/`. Há também duas demonstrações no mesmo servidor: `/src/scene/demo.html` (cena) e `/src/efeitos/demo.html` (sons). `?pular=N` ou `?pular=fim` em `jogo.html` adianta a partida, só em desenvolvimento.

## Testar

| Comando | O que faz |
|---|---|
| `npm run verificar` | Tipos, todos os testes e build |
| `npm test` | Só os testes |
| `npm test -- tests/regras` | Conferência das regras |
| `node scripts/jogar-completo.mjs rapido` (ou `aventura`) | Joga da tela inicial à vitória, só com toques |
| `node tests/efeitos/medir-audio.mjs` | Mede o volume dos efeitos |
| `npx vite-node tests/medicao/balanco.ts ritmo` (ou `estilos`, `duelos`, `atalhos`) | Ritmo e equilíbrio; aceita o número de partidas no fim |

Conferência funda, no PowerShell: `$env:SEMENTES=20; npm test -- tests/regras` (depois, `Remove-Item Env:SEMENTES`). No Git Bash: `SEMENTES=20 npm test -- tests/regras`.

## Refazer as capturas

```
node scripts/capturas-telas.mjs              # menus, em docs/telas (aceita prefixos: 06 07)
python scripts/compactar-capturas.py
node scripts/capturas-jogo.mjs               # partida, em docs/partida (aceita outra pasta)
python scripts/compactar-capturas.py --pasta partida
```

`capturas-telas.mjs` apaga e regrava as imagens das telas pedidas. As capturas da cena em `docs/cena` não têm script.

Ícone: ver [android.md](android.md). Músicas: ver [musica.md](musica.md).

## Gerar o APK de depuração

Crie `android/local.properties` (não versionado), com o caminho do seu SDK:

```
sdk.dir=C:/Users/<usuario>/AppData/Local/Android/Sdk
```

Depois:

```
npm run android
cd android
./gradlew assembleDebug        # no PowerShell: .\gradlew.bat assembleDebug
```

`npm run android` compila a parte web e a copia para o projeto Android; sem ele o APK leva a versão web antiga. Rode um Gradle por vez. O APK sai em `android/app/build/outputs/apk/debug/app-debug.apk`.

## Instalar

Com a depuração USB ligada no aparelho, na raiz do projeto:

```
adb devices
adb -s <serial> install -r android/app/build/outputs/apk/debug/app-debug.apk
```

`-r` mantém a partida salva, os jogadores e os ajustes.

No tablet (Redmi, HyperOS), a instalação por USB abre uma confirmação na tela, que precisa de um toque da pessoa. Sem o toque, o comando falha com `INSTALL_FAILED_USER_RESTRICTED`: rode de novo com alguém junto ao aparelho.

Para o emulador, atenção: `D:/emuladores/parar.ps1` encerra o servidor do adb, o que derruba também a conexão do tablet e de qualquer outra sessão que o use.

## O que falta para a loja (Google Play)

Nada disto está feito.

- **Assinatura própria.** Criar a chave de publicação e guardá-la, com cópia de segurança, fora do repositório (que é público), junto com as senhas. O `.gitignore` já barra `*.jks`, `*.keystore` e `keystore.properties`. O `android/app/build.gradle` ainda não configura assinatura de versão final.
- **Pacote para envio.** Gerar o Android App Bundle (AAB) assinado e aumentar `versionCode` a cada envio (hoje 1, versão `0.1.0`). A API alvo já é a 36.
- **Política de privacidade.** O Play exige uma em endereço público (não em PDF) e um link para ela dentro do app, mesmo sem coleta de dados ([ajuda do Play](https://support.google.com/googleplay/android-developer/answer/9859455)). Falta escrever, publicar e pôr o link no app.
- **Teste fechado.** Contas pessoais criadas depois de 13/11/2023 precisam de ao menos 12 testadores inscritos por 14 dias seguidos antes de pedir acesso à produção ([ajuda do Play](https://support.google.com/googleplay/android-developer/answer/14151465)).
- **Cadastro no Play Console.** Ficha da loja e declarações sobre o app. Como o jogo é também para crianças, conferir as regras de público infantil.

Quem tiver o APK de depuração instalado terá de desinstalá-lo antes de instalar o da loja, porque a assinatura é outra; a partida salva se perde.

## Ainda não conferido

- O [teste no emulador](emulador.md) usou um APK anterior a correções da faixa no recorte da câmera, da letra em 1,3x e do voltar com carta escolhida; elas não foram testadas de novo lá.
- No tablet, o desempenho só foi medido pelo Chrome (ver [cena.md](cena.md)); faltam o desempenho no APK e o som no aparelho.
- As faixas de música ainda não foram ouvidas na escolha (ver [musica.md](musica.md)).
