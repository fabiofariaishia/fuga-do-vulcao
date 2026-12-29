import './estilo/base.css';
import './estilo/telas.css';
import { ligarVoltar } from '../plataforma/voltar';
import { aplicarMovimento, type Tela } from './contexto';
import { ligarSomDosBotoes } from './toque';
import { telaAjustes } from './telas/ajustes';
import { telaComoJogar } from './telas/como-jogar';
import { telaCreditos } from './telas/creditos';
import { telaInicio } from './telas/inicio';
import { telaJogadores } from './telas/jogadores';
import { telaPartida } from './telas/partida';

const aoVoltar = ligarVoltar();
ligarSomDosBotoes();
let largarVoltar: (() => void) | undefined;

const ROTAS: Record<string, () => Tela> = {
  '#/': telaInicio,
  '#/jogadores': telaJogadores,
  '#/partida': telaPartida,
  '#/como-jogar': telaComoJogar,
  '#/ajustes': telaAjustes,
  '#/creditos': telaCreditos,
};

const app = document.getElementById('app')!;
let atual: Tela | undefined;

function navegar(): void {
  document.querySelectorAll('dialog').forEach((d) => {
    d.close();
    d.remove();
  });
  atual?.destruir?.();
  largarVoltar?.();
  const criar = ROTAS[window.location.hash] ?? telaInicio;
  // no início ninguém atende, e o app só vai para segundo plano
  largarVoltar = criar === telaInicio ? undefined : aoVoltar(() => (window.location.hash = '#/'));
  atual = criar();
  app.replaceChildren(atual.el);
  window.scrollTo(0, 0);
}

aplicarMovimento();
window.addEventListener('hashchange', navegar);
navegar();

// demonstrações dos componentes, só em desenvolvimento: ficam fora do app
if (import.meta.env.DEV) {
  void import('./telas/demonstracoes').then(({ telaPausa, telaResultado }) => {
    Object.assign(ROTAS, { '#/pausa': telaPausa, '#/resultado': telaResultado });
    if (window.location.hash in ROTAS) navegar();
  });
}
