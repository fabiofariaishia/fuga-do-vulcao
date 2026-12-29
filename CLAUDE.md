# Fuga do Vulcão

Jogo de tabuleiro 3D para Android (TypeScript, Three.js, Vite, Capacitor). Tudo em português do Brasil.

## Comandos

- `npm ci`, `npm run dev`
- `npm run verificar`: tipos, testes e build
- `npm run android` e, em `android/`, `.\gradlew.bat assembleDebug`
- Capturas, instalação e o resto: `docs/manual.md`

## Arquitetura

- `src/engine`: motor das regras; `aplicar(estado, acao)` devolve estado e eventos.
- `src/bot`: robôs; usam o motor e não leem a semente.
- `src/scene`: cena 3D, atrás de `ContratoCena` (`contrato.ts`).
- `src/partida` (`jogo.html`): aplica a ação, salva e só então anima.
- `src/ui` (`index.html`): menus, em rotas por `#/`.
- `src/efeitos`, `src/musica`: som.
- `src/shared`: regras configuráveis (`config.ts`), partida salva (`retomada.ts`), cores.
- `src/plataforma`: botão voltar.
- `android/`: projeto nativo; `recursos/`: arte do ícone.
- `tests/`: por área; `tests/medicao` mede o equilíbrio.

## Regras que não se veem no código

- O motor é puro e pronto para online: sem tela, 3D, relógio nem `Math.random`; estado e ações são JSON.
- Mudou `CASAS`? Suba a `versao` da partida salva em `src/shared/retomada.ts`.
- `tests/regras` é um oráculo independente, escrito a partir das decisões. Se divergir do motor, decida pela regra em `docs/decisoes.md`; nunca corrija copiando o motor.
- `D:/emuladores/parar.ps1` derruba o adb de todos (tablet e outras sessões).
- O Capacitor remove os ouvintes a cada troca de página: cada página liga o voltar uma vez (`ligarVoltar`).
- WebView anterior ao 140 não expõe as áreas seguras: o Capacitor afasta o WebView e zera as variáveis.
- Superfícies grandes usam `MeshLambertMaterial`: o gargalo é o preenchimento de pixels.
- O repositório é público: nada de chave, senha ou dado pessoal.

## Documentos

- `docs/manual.md`: ponto de partida e índice
- `docs/decisoes.md` (o que vale) e `docs/diario.md` (andamento)
- `docs/regras.md`, `partida.md`, `telas.md`, `cena.md`, `musica.md`, `conferencia.md`, `android.md`, `emulador.md`
