/**
 * Capturas da partida de verdade no Chrome instalado: `node scripts/capturas-jogo.mjs [pasta]`.
 * Os estados vêm do próprio motor, jogado por robôs, e entram pelo "continuar partida".
 */
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const saida = resolve(process.argv[2] ?? `${raiz}docs/partida`);

const TELAS = {
  '1280x800': { viewport: { width: 1280, height: 800 }, hasTouch: true },
  '800x1280': { viewport: { width: 800, height: 1280 }, hasTouch: true },
  '412x915': { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true },
  '915x412': { viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true },
};

await mkdir(saida, { recursive: true });
const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 5314, strictPort: true, host: '127.0.0.1' } });
await servidor.listen();
const motor = await servidor.ssrLoadModule('/src/engine/motor.ts');
const { escolherAcao } = await servidor.ssrLoadModule('/src/bot/bot.ts');
const { REGRAS_PADRAO } = await servidor.ssrLoadModule('/src/shared/config.ts');
const { salvarPartida } = await servidor.ssrLoadModule('/src/shared/retomada.ts');

const roupa = (corpo, chapeu, blusa, baixo) => ({ corpo, chapeu, blusa, baixo });
const config = {
  participantes: [
    { cor: 'vermelho', nome: 'Marina', avatar: '🦊', tipo: 'humano', aparencia: roupa('feminino', 'palha', 'florida', 'saiaPregas') },
    { cor: 'verde', nome: 'Robô Verde', avatar: '🤖', tipo: 'maquina', nivel: 'medio', aparencia: roupa('masculino', 'bone', 'colete', 'bermudaBolsos') },
    { cor: 'amarelo', nome: 'Bernardo Lucas', avatar: '🐼', tipo: 'humano', aparencia: roupa('masculino', 'pirata', 'listrada', 'bermuda') },
    { cor: 'azul', nome: 'Robô Azul', avatar: '🤖', tipo: 'maquina', nivel: 'dificil', aparencia: roupa('feminino', 'explorador', 'lisa', 'saia') },
  ],
  regras: REGRAS_PADRAO.aventura,
};
const cores = config.participantes.map((p) => p.cor);
const humano = (e) => config.participantes.find((p) => p.cor === e.jogadores[e.vez].cor).tipo === 'humano';

/** Primeiro estado, em partidas de robôs, que satisfaz a condição na vez de uma pessoa. */
function achar(condicao) {
  for (let semente = 1; semente < 400; semente++) {
    let e = motor.novoJogo(config.regras, cores, semente);
    for (let i = 0; i < 800 && e.fase !== 'fim'; i++) {
      if (humano(e) && condicao(e)) return { estado: e, semente };
      e = motor.aplicar(e, escolherAcao(e, 'medio')).estado;
    }
  }
  throw new Error('estado não encontrado');
}

/** Mira que acerta mais gente sem atingir quem lança. */
function melhorMira(e) {
  let melhor = null;
  for (let angulo = 0; angulo < 360; angulo += 3) {
    for (let forca = 0; forca <= 100; forca += 5) {
      const bola = motor.aplicar(e, { tipo: 'lancar', angulo, forca }).eventos.find((v) => v.tipo === 'bolaDeFogo');
      if (bola && bola.atingidos.length > (melhor?.atingidos ?? 0)) melhor = { angulo, forca, atingidos: bola.atingidos.length };
    }
  }
  return melhor;
}

const cartaCom = (tipo) => (e) =>
  e.fase === 'jogar' && motor.acoesLegais(e).some((a) => a.tipo === 'usarCarta' && a[tipo] !== undefined);
const mira = achar((e) => e.fase === 'mirar' && !!melhorMira(e));
const ESTADOS = {
  jogar: achar((e) => e.fase === 'jogar' && e.lancamentos > 8 && e.jogadores[e.vez].cartas.length >= 2),
  alvo: achar(cartaCom('alvo')),
  numero: achar(cartaCom('valor')),
  caminho: achar((e) => e.fase === 'caminho'),
  mirar: mira,
  lava: achar((e) => e.fase === 'jogar' && e.lava > 0.12),
  fim: achar((e) => e.fase === 'jogar' && e.lancamentos > 25),
};
const acerto = melhorMira(mira.estado);
console.log(`sementes: ${Object.entries(ESTADOS).map(([n, v]) => `${n}=${v.semente}`).join(' ')}`);

/** Abre a carta que oferece a escolha pedida. */
const abrirCarta = async (p, escolha) => {
  const total = await p.locator('#opcoes .carta').count();
  for (let i = 0; i < total; i++) {
    await p.locator('#opcoes .carta').nth(i).tap();
    if (await p.locator(escolha).first().isVisible()) return;
    await p.locator('#opcoes .secundario').tap();
  }
};

/** Nome da foto: estado de partida e o que fazer antes dela. */
const CENAS = {
  jogar: ['jogar'],
  alvo: ['alvo', (p) => abrirCarta(p, '#opcoes .alvo-botao')],
  numero: ['numero', (p) => abrirCarta(p, '#opcoes .valor')],
  faixa: ['jogar', async (p) => {
    // logo depois de o painel aparecer o toque é ignorado (proteção do toque duplo)
    await p.waitForTimeout(400);
    await p.locator('#lancar').tap({ force: true });
    await p.waitForSelector('#faixa:not([hidden])').catch(() => {});
  }],
  caminho: ['caminho'],
  mira: ['mirar', async (p) => {
    await p.evaluate(({ angulo, forca }) => {
      const partida = window.__vulcao.partida;
      partida.girarMira(angulo);
      partida.definirForca(forca);
    }, acerto);
  }],
  explosao: ['mirar', async (p) => {
    await p.evaluate(({ angulo, forca }) => {
      const partida = window.__vulcao.partida;
      partida.girarMira(angulo);
      partida.definirForca(forca);
      partida.lancarBola();
      // congela logo depois de a bola cair (voo de 1000 ms), medido no relógio da própria cena
      const { cena } = window.__vulcao;
      return cena.esperar(1110).then(() => cena.pausar());
    }, acerto);
  }],
  lava: ['lava'],
  volume: ['jogar', (p) => p.locator('#som-mais').tap()],
  sair: ['jogar', (p) => p.locator('#sair').tap()],
  // a vitória vem de verdade: os robôs e a pessoa seguem pelo atalho de desenvolvimento
  fim: ['fim', async (p) => {
    await p.waitForSelector('#janela:not([hidden])');
  }],
};

const navegador = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu'] });
const erros = [];

function fimDeJogo() {
  let e = ESTADOS.fim.estado;
  while (e.fase !== 'fim') {
    const proximo = motor.aplicar(e, escolherAcao(e, 'medio')).estado;
    if (proximo.fase === 'fim') return { antes: e, acao: escolherAcao(e, 'medio') };
    e = proximo;
  }
}
const ultimo = fimDeJogo();
ESTADOS.fim = { estado: ultimo.antes };
// quem joga o último lance vira robô, para a partida terminar sozinha
const robos = {
  ...config,
  participantes: config.participantes.map((p, i) => ({
    ...p,
    tipo: p.cor === ultimo.antes.jogadores[ultimo.antes.vez].cor || i === 1 ? 'maquina' : 'humano',
    nivel: 'medio',
  })),
};

async function fotografar([tela, opcoes]) {
  const contexto = await navegador.newContext(opcoes);
  for (const [nome, [estado, preparar]] of Object.entries(CENAS)) {
    const pagina = await contexto.newPage();
    pagina.setDefaultTimeout(60000);
    pagina.on('console', (m) => ['error', 'warning'].includes(m.type()) && erros.push(`${tela} ${nome}: ${m.text()}`));
    pagina.on('pageerror', (e) => erros.push(`${tela} ${nome}: ${e.message}`));
    // o próprio jogo monta o save, com a versão que ele aceita
    let texto = '';
    salvarPartida(nome === 'fim' ? robos : config, ESTADOS[estado].estado, { setItem: (_c, v) => (texto = v) });
    await pagina.addInitScript((v) => localStorage.setItem('fugavulcao.partida', v), texto);
    await pagina.goto(`${servidor.resolvedUrls.local[0]}jogo.html?retomar=1`);
    await pagina.waitForSelector(nome === 'fim' ? '#hud' : '#opcoes button:enabled');
    await preparar?.(pagina);
    // um instante para a cena desenhar e os destaques aparecerem
    if (nome !== 'explosao') await pagina.waitForTimeout(400);
    // a HUD não pode passar das bordas
    const fora = await pagina.evaluate(() =>
      [...document.querySelectorAll('#hud button, #hud p, #janela .cartao')]
        .filter((e) => e.offsetParent !== null || e.closest('#janela:not([hidden])'))
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1;
        })
        .map((e) => e.id || e.className || e.tagName),
    );
    if (fora.length) erros.push(`${tela} ${nome}: fora da tela: ${fora.join(', ')}`);
    await pagina.screenshot({ path: `${saida}/${tela}-${nome}.png` });
    await pagina.close();
  }
  await contexto.close();
}

try {
  // duas telas por vez, para não sobrecarregar a máquina
  const telas = Object.entries(TELAS);
  for (let i = 0; i < telas.length; i += 2) await Promise.all(telas.slice(i, i + 2).map(fotografar));
} finally {
  await navegador.close();
  await servidor.close();
}

if (erros.length) {
  console.error(erros.join('\n'));
  process.exitCode = 1;
} else console.log(`Capturas gravadas em ${saida}, sem erros no console.`);
