# App Android

## Botão voltar

`src/plataforma/voltar.ts` oferece `aoVoltar(tratar)`. `tratar` devolve `true` se fechou ou tratou algo; com `false` o app é minimizado. No navegador, Esc faz o papel do voltar. Cada página (`index.html`, `jogo.html`) registra o seu uma vez: o Capacitor remove os ouvintes a cada troca de página.

## Identidade

- `appId` `br.com.fugadovulcao`, versão `0.1.0`.
- Sem permissão de internet; só `VIBRATE`. Backup do Android desligado (`allowBackup="false"`).

## Ícone e abertura

A arte é nossa e fica em `recursos/icone.svg`. Depois de mudar:

```
node recursos/gerar-icones.mjs [--previa caminho/previa.png]
```

O script usa o Playwright com o Chrome instalado e grava em `mipmap-*` os PNGs comum, redondo, primeiro plano e monocromático. A cor de fundo (`#17375E`, mar profundo) está em `values/ic_launcher_background.xml` e deve acompanhar o `fundo` do SVG.

A abertura é a nativa do tema (`AppTheme.NoActionBarLaunch`): fundo do ícone e primeiro plano do ícone, sem imagens `splash.png`.

## Gerar e instalar o APK de depuração

Requisitos: JDK 21 em `JAVA_HOME` e Android SDK. Crie `android/local.properties` (não versionado):

```
sdk.dir=C:/Users/<usuario>/AppData/Local/Android/Sdk
```

```
npm install
npm run android
cd android
./gradlew assembleDebug        # no PowerShell: .\gradlew.bat assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

`npm run android` compila a parte web e copia para o projeto Android (`cap sync`). `npm run verificar` roda tipos, testes e build. Rode um Gradle por vez.
