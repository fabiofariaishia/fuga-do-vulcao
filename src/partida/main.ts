import '../shared/tokens.css';
import './estilo.css';
import { escolherAcao } from '../bot/bot';
import { criarEfeitos } from '../efeitos';
import { acoesLegais, aplicar } from '../engine/motor';
import { guardarPosicao, retirarPosicao } from '../musica/continuacao';
import { criarMusica, type Musica } from '../musica/tocador';
import type { ContratoCena } from '../scene/contrato';
import { urlDaPartida, URL_RETOMAR } from '../shared/config';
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
import { Partida, type Motor } from './partida';
import { posicoes } from './placar';
import { montarControlesDeSom } from './som-controles';

async function iniciar(): Promise<void> {
  const parametros = new URLSearchParams(location.search);
  // só em desenvolvimento: `?demo=` troca motor e cena por falsos, para ver a HUD sozinha
  const demo = import.meta.env.DEV && parametros.has('demo') ? await import('./demo') : null;
  const abertura = demo
    ? demo.abrir(parametros.get('demo')!)
    : abrirPartida(location.search, () => crypto.getRandomValues(new Uint32Array(1))[0]!);
  if (!abertura) return location.replace('index.html');
  const { config, recusada, retomada } = abertura;
  const { participantes } = config;
  let { estado } = abertura;
  const motor: Motor = demo ? demo.motor : { aplicar, acoesLegais };
  const robo = demo ? demo.robo : escolherAcao;

  if (import.meta.env.DEV && !demo) {
    const ate = parametros.get('pular');
    if (ate && !retomada) estado = (await import('./pular')).pular(estado, participantes, ate);
  }
  const salvar = (e: typeof estado) => {
    if (demo) return false;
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

  const cena: ContratoCena = demo
    ? new demo.CenaFalsa(canvas, estado)
    : new (await import('../scene/cena')).Cena(canvas, estado);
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
  musica.liberar(!!anterior);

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
  botaoSair.addEventListener(
    'click',
    comToque(() => {
      pausa.pausar('janela');
      hud.abrirJanela({
        titulo: 'Pausa',
        texto: 'A partida fica salva para você continuar depois.',
        principal: ['Continuar jogando', comToque(() => (hud.fecharJanela(), pausa.continuar('janela')))],
        outro: ['Sair', sairParaMenu],
      });
    }),
  );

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
      motor,
      robo,
      cena,
      tela: hud,
      efeitos,
      aoMudar: salvar,
      // `tensao` chega com o tocador da frente música; sem ela, nada muda
      musica: { tensao: (ligada) => (musica as Musica & { tensao?(l: boolean): void }).tensao?.(ligada) },
      aoSemPessoas: () =>
        new Promise<boolean>((responder) =>
          hud.abrirJanela({
            titulo: 'A lava alcançou vocês!',
            texto: 'Os robôs continuam na corrida.',
            principal: ['Ver até o fim', comToque(() => (hud.fecharJanela(), responder(true)))],
            outro: ['Sair', () => (responder(false), sairParaMenu())],
          }),
        ),
      aoVencer: (vencedor, fim) => {
        musica.abaixar(true);
        const lugares = posicoes(fim);
        hud.abrirJanela({
          titulo: `🏆 ${vencedor.nome} venceu!`,
          texto: 'Chegou primeiro ao barco.',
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
