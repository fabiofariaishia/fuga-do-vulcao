# Frente partida

Condução da partida (`src/partida`), HUD, sons (`src/efeitos`) e continuar partida (`src/shared/retomada.ts`).

## Condução

- `Partida` recebe pelo construtor o motor, o robô, a cena, a tela, os sons e a música. Os testes usam dublês (`tests/partida/apoio.ts`).
- A ação pode vir deste aparelho (HUD e toque), do robô ou de fora: cores em `remotos` só andam com `receber(acao)`. Ação de fora recusada pelo motor é ignorada.
- Cada ação é aplicada, salva e só então animada. A retomada volta na mesma fase; na mira, a pessoa mira de novo.
- Mira: puxar na tela ou usar a barra de força e os botões de girar. Soltar não lança; só o botão "Lançar!".
- Todas as pessoas eliminadas: "Ver até o fim" ou "Sair".
- Música tensa: lava subindo e alguma pessoa a até 6 casas (`lavaPerto`).

## O que a condução espera da cena

- `new Cena(canvas, estado)` seguindo `ContratoCena`.
- `aviso.evento` é chamado para cada evento de `encenar`: é a hora do som e da faixa de explicação.
- `sairDaMira` é chamado antes de encenar o lançamento.
- O som da bola de fogo é um só: lançamento em 0 s, assobio e explosão perto de 0,8 s.
- `redimensionar` é chamado no `resize` e sempre que o topo ou o painel da HUD mudam de altura.

## Para ver a HUD sem regras e sem 3D (só em desenvolvimento)

- `npm run dev` e abrir `jogo.html?demo=jogar` (ou `caminho`, `mirar`, `fim`). Motor e cena falsos em `src/partida/demo.ts`; não entram no app.
- `node scripts/capturas-jogo.mjs [pasta]`: capturas em 1280x800, 800x1280, 412x915 e 915x412 (padrão `docs/piloto`).
- `?pular=N` (ou `fim`) adianta a partida com o robô, com o motor de verdade.

## Sons

Sintetizados com WebAudio (`src/efeitos/receitas.ts`); audição em `/src/efeitos/demo.html` e medição com `node tests/efeitos/medir-audio.mjs`.
