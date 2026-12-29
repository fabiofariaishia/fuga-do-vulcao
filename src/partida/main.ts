import '../shared/tokens.css';
import './estilo.css';
import { escolherAcao } from '../bot/bot';
import { criarEfeitos } from '../efeitos';
import { acoesLegais, aplicar } from '../engine/motor';
import { guardarPosicao, retirarPosicao } from '../musica/continuacao';
import { criarMusica } from '../musica/tocador';
import { ligarVoltar } from '../plataforma/voltar';
import { Cena } from '../scene/cena';
import type { ContratoCena } from '../scene/contrato';
import { APARENCIA_PADRAO, urlDaPartida, URL_RETOMAR } from '../shared/config';
import { apagarPartida, salvarPartida } from '../shared/retomada';
import { ajustesSalvos, guardarAjustes } from '../ui/contexto';
import { desenho } from '../ui/dom';
import { abrirPartida } from './abertura';
import { aplicarAjustes } from './ajustes';
import { criarPausador, pausarAoOcultar } from './atividade';
import { efeitosDepoisDoToque } from './gesto-antes';
import { Gestos, ToqueDuplo } from './gestos';
import { Hud } from './hud';
import { ICONES_DO_SOM } from './icones';
import { Partida } from './partida';
import { posicoes, textoDaVitoria } from './placar';
import { montarControlesDeSom } from './som-controles';
import { oQueVoltarFaz, type JanelaAberta } from './voltar';

async function iniciar(): Promise<void> {
  const abertura = abrirPartida(location.search, () => crypto.getRandomValues(new Uint32Array(1))[0]!);
  if (!abertura) return location.replace('index.html');
  const { config, recusada, retomada } = abertura;
  const { participantes } = config;
  let { estado } = abertura;
  if (import.meta.env.DEV) {
    const ate = new URLSearchParams(location.search).get('pular');
    if (ate && !retomada) estado = (await import('./pular')).pular(estado, participantes, ate);
  }
  const salvar = (e: typeof estado) => {
    if (e.fase !== 'fim') return salvarPartida(config, e);
    apagarPartida();
    return false;
  };
  // recarregar continua esta partida, em vez de criar outra
  if (!retomada && salvar(estado)) history.replaceState(null, '', URL_RETOMAR);

  // mesma ordem dos assentos do motor
  const emOrdem = estado.jogadores.map((j) => participantes.find((p) => p.cor === j.cor)!);
  const canvas = document.getElementById('cena') as HTMLCanvasElement;
  const hud = new Hud(emOrdem);
  hud.atualizar(estado);
  hud.dados(estado.dados);
  hud.pedir(null);
  if (recusada) hud.aviso('Configuração inválida: começou uma partida padrão.');

  const aparencias = Object.fromEntries(participantes.map((p) => [p.cor, p.aparencia ?? APARENCIA_PADRAO]));
  const cena: ContratoCena = new Cena(canvas, estado, aparencias);
  const efeitos = criarEfeitos(efeitosDepoisDoToque(navigator, () => new AudioContext()));
  const musica = criarMusica({
    alvoDeDesbloqueio: window,
    tocada: () => navigator.userActivation?.hasBeenActive ?? true,
  });
  const anterior = retirarPosicao(() => sessionStorage);
  if (anterior) musica.continuarDe(anterior);
  window.addEventListener('pagehide', () => guardarPosicao(() => sessionStorage, musica.posicao()));
  let ajustes = ajustesSalvos();
  aplicarAjustes(ajustes, { cena, efeitos, musica });
  // sem toque, só segue tocando depois de "Jogar de novo": numa recarga o navegador recusaria
  const [chegada] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  musica.liberar(!!anterior && chegada?.type !== 'reload');

  const pausa = criarPausador(cena);
  pausarAoOcultar(
    document,
    { pausar: () => pausa.pausar('oculta'), continuar: () => pausa.continuar('oculta') },
    {
      suspender: () => (efeitos.suspender(), musica.suspender()),
      retomar: () => (efeitos.retomar(), musica.retomar()),
    },
  );

  const comToque = (acao: () => void) => () => {
    efeitos.toque();
    acao();
  };
  const sairParaMenu = comToque(() => location.replace('index.html'));

  const barra = document.getElementById('barra')!;
  const botaoSair = document.createElement('button');
  botaoSair.type = 'button';
  botaoSair.id = 'sair';
  botaoSair.className = 'redondo';
  botaoSair.setAttribute('aria-label', 'Pausar ou sair da partida');
  botaoSair.append(desenho(ICONES_DO_SOM.pausa));
  barra.append(botaoSair);
  montarControlesDeSom(
    barra,
    ajustes,
    (novos) => {
      ajustes = novos;
      guardarAjustes(novos);
      aplicarAjustes(novos, { cena, efeitos, musica });
      musica.liberar();
    },
    () => efeitos.toque(),
  );
  let janela: JanelaAberta = null;
  let terminou = false;
  /** O que "continuar" faz na janela aberta agora. */
  let continuar = () => {};
  const perguntarSeSai = comToque(() => {
    janela = 'sair';
    pausa.pausar('janela');
    continuar = comToque(() => {
      janela = null;
      hud.fecharJanela();
      pausa.continuar('janela');
    });
    hud.abrirJanela({
      titulo: 'Sair da partida?',
      // na comemoração a partida já foi apagada: não há o que continuar
      texto: terminou ? 'A corrida já acabou.' : 'Ela fica salva para você continuar depois.',
      principal: ['Continuar jogando', continuar],
      outro: ['Sair', sairParaMenu],
    });
  });
  botaoSair.addEventListener('click', perguntarSeSai);

  const ajustar = () => {
    const largura = window.innerWidth;
    const altura = window.innerHeight;
    cena.redimensionar(largura, altura, hud.areaLivre(largura, altura));
  };
  cena.aoMudarVista = () => (hud.botaoVista.hidden = !cena.vistaAlterada);
  hud.botaoVista.addEventListener('click', comToque(() => void cena.vistaPadrao()));
  ajustar();
  window.addEventListener('resize', ajustar);
  // cartões, aviso da lava e mão de cartas mudam a altura da HUD durante a partida
  const observador = new ResizeObserver(ajustar);
  for (const id of ['topo', 'painel']) observador.observe(document.getElementById(id)!);

  const partida = new Partida(
    estado,
    emOrdem,
    {
      motor: { aplicar, acoesLegais },
      robo: escolherAcao,
      cena,
      tela: hud,
      efeitos,
      aoMudar: (e) => {
        terminou = e.fase === 'fim';
        salvar(e);
      },
      musica,
      aoSemPessoas: () =>
        new Promise<boolean>((responder) => {
          janela = 'semPessoas';
          continuar = comToque(() => {
            janela = null;
            hud.fecharJanela();
            responder(true);
          });
          hud.abrirJanela({
            titulo: 'A lava alcançou vocês!',
            texto: 'Os robôs continuam na corrida.',
            principal: ['Ver até o fim', continuar],
            outro: ['Sair', () => (responder(false), sairParaMenu())],
          });
        }),
      aoVencer: (vencedor, fim) => {
        musica.abaixar(true);
        janela = 'fim';
        const lugares = posicoes(fim);
        hud.abrirJanela({
          titulo: `🏆 ${vencedor.nome} venceu!`,
          texto: textoDaVitoria(fim),
          lista: emOrdem
            .map((p) => ({ cor: p.cor, nome: p.nome, posicao: lugares.get(p.cor)! }))
            .sort((a, b) => a.posicao - b.posicao),
          principal: ['Jogar de novo', comToque(() => location.replace(urlDaPartida({ ...config, semente: undefined })))],
          outro: ['Menu', sairParaMenu],
          embaixo: true,
        });
      },
    },
    { anunciar: !retomada && estado.lancamentos === 0 },
  );
  hud.ligar(partida);

  ligarVoltar()(() => {
    const painel = document.getElementById('som-painel')!;
    const faixa = document.getElementById('faixa')!;
    const acao = oQueVoltarFaz({ janela, painelDeSom: !painel.hidden, faixa: !faixa.hidden, mirando: partida.mirando, cartaEscolhida: partida.cartaEscolhida, terminou });
    if (acao === 'continuar') continuar();
    else if (acao === 'menu') sairParaMenu();
    else if (acao === 'fecharSom') document.getElementById('som-mais')!.click();
    else if (acao === 'fecharFaixa') faixa.click();
    else if (acao === 'largarCarta') partida.largarCarta();
    else if (acao === 'perguntar') perguntarSeSai();
  });

  // um dedo toca, gira a vista ou puxa a mira; dois aproximam e deslocam
  const gestos = new Gestos();
  const toqueDuplo = new ToqueDuplo();
  let inicio = { x: 0, y: 0 };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    if (e.isPrimary) inicio = { x: e.clientX, y: e.clientY };
    gestos.pressionar(e.pointerId, e.clientX, e.clientY, performance.now());
  });
  canvas.addEventListener('pointermove', (e) => {
    const g = gestos.mover(e.pointerId, e.clientX, e.clientY);
    if (g?.tipo === 'pinca') cena.pincar(g, g.comecou);
    else if (g?.tipo === 'girar') {
      if (partida.mirando) partida.arrastarMira(inicio, { x: e.clientX, y: e.clientY });
      else cena.orbitar(g.dx, g.dy);
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    const agora = performance.now();
    const g = gestos.soltar(e.pointerId, agora);
    if (g?.tipo !== 'toque' || partida.mirando) return;
    // o toque age na hora; o segundo toque à toa devolve a vista padrão
    if (toqueDuplo.registrar(g.x, g.y, agora, partida.tocar(g.x, g.y))) void cena.vistaPadrao();
  });
  const largar = (e: PointerEvent) => gestos.cancelar(e.pointerId, performance.now());
  canvas.addEventListener('pointercancel', largar);
  canvas.addEventListener('lostpointercapture', largar);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      cena.pincar({ foco: { x: e.clientX, y: e.clientY }, fator: Math.exp(-e.deltaY * 0.0015), dx: 0, dy: 0 });
    },
    { passive: false },
  );

  // só em desenvolvimento: para os testes no navegador
  if (import.meta.env.DEV) Object.assign(window, { __vulcao: { cena, partida } });

  void partida.jogar();
}

void iniciar();
