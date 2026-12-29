/** Página de demonstração: cada botão dispara um evento com um estado montado à mão (sem o motor). */
import '../shared/tokens.css';
import { pontoDeQueda } from '../engine/bola';
import type { EstadoJogo, Evento, JogadorEstado, Motivo } from '../engine/tipos';
import { CASAS, CIPO } from '../engine/trilha';
import { CORES, REGRAS_PADRAO, type Aparencia, type Cor } from '../shared/config';
import { Cena } from './cena';
import type { Mira } from './contrato';

const limpo = new URLSearchParams(location.search).has('limpo');
document.body.classList.toggle('limpo', limpo);

const jogador = (cor: Cor, casa: number): JogadorEstado => ({
  cor, casa, cartas: [], escudo: false, preso: false, tentativas: 0, perdeVez: 0, dadoDourado: false, protegido: false, eliminado: false,
});
const inicial = (): EstadoJogo => ({
  regras: { ...REGRAS_PADRAO.aventura },
  jogadores: CORES.map((cor, i) => jogador(cor, [5, 30, 30, 47][i]!)),
  vez: 0, fase: 'jogar', passosRestantes: 0, depoisDaMira: 'passar', depoisDoCaminho: 'passar', usouCarta: false, valorEscolhido: null,
  dados: [], rodada: 1, rodadaDaLava: 4, lava: -1, desmoronadas: [], bananas: [], semente: 1, vencedor: null, lancamentos: 0,
});

let estado = inicial();
const canvas = document.getElementById('cena') as HTMLCanvasElement;
// quatro visuais diferentes; `?roupas=1` troca, para conferir as demais opções
const ROUPAS: Partial<Record<Cor, Aparencia>>[] = [
  {
    verde: { corpo: 'feminino', chapeu: 'palha', blusa: 'florida', baixo: 'saia' },
    amarelo: { corpo: 'masculino', chapeu: 'bone', blusa: 'listrada', baixo: 'bermudaBolsos' },
    azul: { corpo: 'feminino', chapeu: 'pirata', blusa: 'colete', baixo: 'saiaPregas' },
  },
  {
    vermelho: { corpo: 'feminino', chapeu: 'bone', blusa: 'colete', baixo: 'saiaPregas' },
    verde: { corpo: 'masculino', chapeu: 'pirata', blusa: 'listrada', baixo: 'bermuda' },
    amarelo: { corpo: 'feminino', chapeu: 'explorador', blusa: 'florida', baixo: 'saia' },
    azul: { corpo: 'masculino', chapeu: 'palha', blusa: 'lisa', baixo: 'bermudaBolsos' },
  },
];
const cena = new Cena(canvas, estado, ROUPAS[Number(new URLSearchParams(location.search).get('roupas') ?? 0)]);
const registro: string[] = [];
const aviso = { evento: (e: Evento) => registro.push(e.tipo), passo: () => registro.push('passo') };

function redimensionar(): void {
  const [l, a] = [window.innerWidth, window.innerHeight];
  const margem = limpo ? 0 : 160;
  cena.redimensionar(l, a, { x: margem, y: 4, largura: l - margem - 4, altura: a - 8 });
}
window.addEventListener('resize', redimensionar);
redimensionar();

const eu = () => estado.jogadores[estado.vez]!;
const outro = () => estado.jogadores[(estado.vez + 1) % estado.jogadores.length]!;
const ir = async (eventos: Evento[], mudar: (e: EstadoJogo) => void = () => {}) => {
  const novo = structuredClone(estado);
  mudar(novo);
  estado = novo;
  await cena.encenar(eventos, estado, aviso);
};
const moveu = (j: JogadorEstado, para: number, motivo: Motivo, andando = false): Evento => ({
  tipo: 'moveu', cor: j.cor, de: j.casa, para, motivo, andando,
  caminho: andando ? Array.from({ length: Math.abs(para - j.casa) }, (_, i) => j.casa + (i + 1) * Math.sign(para - j.casa)) : [para],
});
const mover = (para: number, motivo: Motivo, andando = false) =>
  ir([moveu(eu(), para, motivo, andando)], (e) => (e.jogadores[e.vez]!.casa = para));
const adiante = (n: number) => Math.max(0, Math.min(58, eu().casa + n));

/** Bola de fogo que acerta quem está em `casa`. */
function tiro(casa: number, cor: Cor | null = eu().cor): Promise<void> {
  const { x, z } = CASAS[casa]!;
  const angulo = (Math.round((Math.atan2(z, x) * 180) / Math.PI) + 360) % 360;
  const forca = Math.round(((Math.hypot(x, z) - 3.6) / 7.4) * 100);
  const atingidos = estado.jogadores.filter((j) => j.casa === casa && !j.eliminado);
  return ir(
    [
      { tipo: 'bolaDeFogo', cor, angulo, forca, impacto: pontoDeQueda(angulo, forca), atingidos: atingidos.map((j) => j.cor) },
      ...atingidos.map((j) => moveu(j, Math.max(0, j.casa - 3), 'bolaDeFogo')),
    ],
    (e) => e.jogadores.forEach((j) => j.casa === casa && (j.casa = Math.max(0, casa - 3))),
  );
}

let mira: Mira = { angulo: 30, forca: 60 };
let mirando = false;
async function abrirMira(assistida: boolean): Promise<void> {
  await cena.entrarNaMira(eu().cor, assistida);
  mirando = true;
  cena.mostrarMira(mira);
}

let inicioDoToque: { x: number; y: number } | null = null;
canvas.addEventListener('pointerdown', (e) => (inicioDoToque = { x: e.clientX, y: e.clientY }));
canvas.addEventListener('pointermove', (e) => {
  if (!inicioDoToque) return;
  if (mirando) {
    mira = cena.miraDoArrasto(inicioDoToque, { x: e.clientX, y: e.clientY });
    cena.mostrarMira(mira);
  } else cena.orbitar(e.movementX, e.movementY);
});
canvas.addEventListener('pointerup', (e) => {
  inicioDoToque = null;
  const [casa, cor] = [cena.casaNoPonto(e.clientX, e.clientY), cena.jogadorNoPonto(e.clientX, e.clientY)];
  registro.push(cena.tocouNoDado(e.clientX, e.clientY) ? 'dado' : `casa ${casa} jogador ${cor}`);
});
canvas.addEventListener('wheel', (e) => cena.pincar({ foco: { x: e.clientX, y: e.clientY }, fator: Math.exp(-e.deltaY * 0.0015), dx: 0, dy: 0 }));

let pausada = false;
let reduzida = false;
const acoes: Record<string, () => unknown> = {
  'reiniciar': () => cena.posicionar((estado = inicial())),
  'vista padrão': () => cena.vistaPadrao(),
  'passar a vez': async () => {
    estado = { ...estado, vez: (estado.vez + 1) % 4 };
    await cena.levarDado(eu().cor);
  },
  'rolar 1 dado': () => cena.rolarDado([5]),
  'rolar 2 dados': () => cena.rolarDado([6, 3]),
  '4 na mesma casa': () => cena.posicionar((estado = { ...estado, jogadores: estado.jogadores.map((j) => ({ ...j, casa: 29 })) })),
  'andar 4': () => mover(adiante(4), 'dado', true),
  'catapulta': () => mover(adiante(5), 'catapulta'),
  'cipó': () => mover(CIPO[25]!, 'cipo'),
  'buraco': () => mover(adiante(-4), 'buraco'),
  'troca': () => {
    const [a, b] = [eu(), outro()];
    return ir([moveu(a, b.casa, 'troca'), moveu(b, a.casa, 'troca')], (e) => {
      e.jogadores[e.vez]!.casa = b.casa;
      e.jogadores[(e.vez + 1) % 4]!.casa = a.casa;
    });
  },
  'escudo': () => ir([{ tipo: 'ganhouEscudo', cor: eu().cor }], (e) => (e.jogadores[e.vez]!.escudo = true)),
  'defender': () => ir([{ tipo: 'defendeu', cor: eu().cor, com: 'escudo' }], (e) => (e.jogadores[e.vez]!.escudo = false)),
  'preso na areia': () => ir([{ tipo: 'ficouPreso', cor: eu().cor }], (e) => (e.jogadores[e.vez]!.preso = true)),
  'soltar': () => ir([{ tipo: 'soltou', cor: eu().cor }], (e) => (e.jogadores[e.vez]!.preso = false)),
  'desmoronar': () => ir([{ tipo: 'desmoronou', casa: 27 }], (e) => e.desmoronadas.push(27)),
  'pôr banana': () => ir([{ tipo: 'banana', casa: 31, posta: true }], (e) => e.bananas.push(31)),
  'escorregar': () =>
    ir([{ tipo: 'banana', casa: 31, posta: false }, moveu(eu(), adiante(-2), 'banana')], (e) => {
      e.bananas = [];
      e.jogadores[e.vez]!.casa = adiante(-2);
    }),
  'macaco': () => ir([{ tipo: 'perdeuCarta', cor: eu().cor, carta: 'botas', para: outro().cor }]),
  'ganhar carta': () => ir([{ tipo: 'ganhouCarta', cor: eu().cor, carta: 'botas' }]),
  'usar carta': () => ir([{ tipo: 'usouCarta', cor: eu().cor, carta: 'ima', alvo: outro().cor }]),
  'chuva de cartas': () => ir([{ tipo: 'eventoGeral', evento: 'chuvaDeCartas' }]),
  'terremoto': () =>
    ir(
      [{ tipo: 'eventoGeral', evento: 'terremoto' }, ...estado.jogadores.map((j) => moveu(j, Math.max(0, j.casa - 2), 'terremoto'))],
      (e) => e.jogadores.forEach((j) => (j.casa = Math.max(0, j.casa - 2))),
    ),
  'vento': () =>
    ir(
      [{ tipo: 'eventoGeral', evento: 'vento' }, ...estado.jogadores.map((j) => moveu(j, Math.min(58, j.casa + 2), 'vento'))],
      (e) => e.jogadores.forEach((j) => (j.casa = Math.min(58, j.casa + 2))),
    ),
  'bola de fogo': () => tiro(outro().casa),
  'erupção': async () => {
    await ir([{ tipo: 'eventoGeral', evento: 'erupcao' }]);
    for (const casa of [12, 40, 55]) await tiro(casa, null);
  },
  'mira assistida': () => abrirMira(true),
  'mira sem ajuda': () => abrirMira(false),
  'sair da mira': () => {
    mirando = false;
    cena.sairDaMira();
  },
  'subir lava': () => {
    const para = Math.min(1, Math.max(estado.lava, 0) + 0.22);
    return ir([{ tipo: 'lavaSubiu', de: estado.lava, para }], (e) => (e.lava = para));
  },
  'eliminar': () => ir([{ tipo: 'eliminado', cor: outro().cor }], (e) => (e.jogadores[(e.vez + 1) % 4]!.eliminado = true)),
  'destacar': () => {
    cena.destacarCasas([37, 63]);
    cena.destacarJogadores([outro().cor]);
  },
  'vitória': async () => {
    await mover(59, 'dado', false);
    await cena.comemorar(eu().cor);
  },
  'pausa': () => ((pausada = !pausada) ? cena.pausar() : cena.continuar()),
  'reduzir movimento': () => cena.definirRitmo({ velocidade: 'normal', reduzirMovimento: (reduzida = !reduzida) }),
};

const painel = document.getElementById('painel')!;
for (const [nome, acao] of Object.entries(acoes)) {
  const botao = document.createElement('button');
  botao.textContent = nome;
  botao.onclick = () => void acao();
  painel.append(botao);
}

const info = document.getElementById('info')!;
if (!limpo) {
  setInterval(() => {
    info.textContent = `chamadas: ${cena.chamadasDeDesenho}\nmira: ${mira.angulo}° ${mira.forca}\n${registro.slice(-6).join('\n')}`;
  }, 500);
}

// para o roteiro de capturas
Object.assign(window, { demo: { acoes, cena, estado: () => estado, mirar: (m: Mira) => cena.mostrarMira((mira = m)) } });
