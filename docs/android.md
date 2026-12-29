# App Android

## Botão voltar

`src/plataforma/voltar.ts` oferece `aoVoltar(tratar)`. `tratar` devolve `true` se fechou ou tratou algo; com `false` o app é minimizado. No navegador, Esc faz o papel do voltar. Cada página (`index.html`, `jogo.html`) registra o seu uma vez: o Capacitor remove os ouvintes a cada troca de página.

## Identidade

- `appId` `br.com.fugadovulcao`, versão `0.1.0`.
- Sem permissão de internet; só `VIBRATE`. Backup do Android desligado (`allowBackup="false"`).
