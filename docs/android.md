# App Android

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

O botão voltar está em [partida.md](partida.md); como gerar o APK e instalar, no [manual](manual.md).
