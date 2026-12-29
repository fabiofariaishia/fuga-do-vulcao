# Conhecimento durável candidato
- Com WebView abaixo da 140, o Capacitor aplica margem nativa e zera `--safe-area-inset-*`; testar áreas seguras exige 140 ou mais (`SystemBars.java`, `WEBVIEW_VERSION_WITH_SAFE_AREA_FIX`).
- Com `@capacitor/app` instalado e sem ouvinte, o botão voltar só navega no histórico e não fecha o app (`AppPlugin.java`, `handleOnBackPressed`).
