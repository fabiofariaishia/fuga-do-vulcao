/**
 * Joga partidas inteiras no Chrome, da tela inicial à vitória, só com toques:
 * `node scripts/jogar-completo.mjs rapido|aventura [pessoas]`.
 * Na primeira vez em cada fase (jogar, caminho, mirar) recarrega a página e confere que a partida volta igual.
 */
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const modo = process.argv[2] ?? 'rapido';
const pessoas = Number(process.argv[3] ?? 2);
const porta = modo === 'rapido' ? 5313 : 5315;

const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: porta, strictPort: true, host: '127.0.0.1' } });
await servidor.listen();
const navegador = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu'] });
const contexto = await navegador.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
const pagina = await contexto.newPage();
pagina.setDefaultTimeout(60000);
const erros = [];
pagina.on('console', (m) => ['error', 'warning'].includes(m.type()) && erros.push(`[${m.type()}] ${m.text()}`));
pagina.on('pageerror', (e) => erros.push(e.message));

const salva = () => pagina.evaluate(() => JSON.parse(localStorage.getItem('fugavulcao.partida') ?? 'null'));
const visivel = (seletor) => pagina.locator(seletor).first().isVisible();
const tocar = (seletor) => pagina.locator(seletor).first().tap({ force: true });

/** Puxa o dedo na ilha, como um estilingue. */
async function puxar(dx, dy) {
  const cdp = await contexto.newCDPSession(pagina);
  const [x, y] = [206, 430];
  const toque = (type, px, py) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y: py }] });
  await toque('touchStart', x, y);
  for (let i = 1; i <= 5; i++) await toque('touchMove', x + (dx * i) / 5, y + (dy * i) / 5);
  await toque('touchEnd');
  await cdp.detach();
}

const PRONTO = '#janela:not([hidden]), #faixa:not([hidden]), #lancar:enabled, #opcoes .caminho, #opcoes .principal.grande';
const recarregadas = {};
const contagem = { jogar: 0, caminho: 0, mirar: 0, cartas: 0, faixas: 0 };
/** A semente muda a cada ação: repetida quer dizer que o toque em "Lançar!" não pegou. */
const miras = new Set();
let semEfeito = 0;

/** Recarrega uma vez por fase e compara o estado salvo antes e depois. */
async function recarregar(fase, seletor) {
  if (recarregadas[fase] !== undefined) return;
  const antes = await salva();
  if (antes?.estado.fase !== fase || antes.estado.lancamentos < 1) return;
  await pagina.reload();
  await pagina.waitForSelector(seletor);
  await pagina.waitForTimeout(400);
  const depois = await salva();
  recarregadas[fase] = JSON.stringify(antes.estado) === JSON.stringify(depois.estado);
  recarregadasRoupa.push(await vestido());
}

const roupa = { corpo: 'feminino', chapeu: 'pirata', blusa: 'florida', baixo: 'saiaPregas' };
const recarregadasRoupa = [];
/** A partida salva guarda a roupa escolhida para o vermelho? */
async function vestido() {
  const { aparencia } = (await salva()).config.participantes.find((p) => p.cor === 'vermelho');
  return Object.entries(roupa).every(([campo, valor]) => aparencia?.[campo] === valor);
}

try {
  await pagina.goto(`http://127.0.0.1:${porta}/index.html`);
  // só para a partida de teste não demorar: a mesma opção "rápida" da tela de ajustes
  await pagina.evaluate(() => localStorage.setItem('fugavulcao.ajustes', JSON.stringify({ velocidade: 'rapida' })));
  await tocar('a[href="#/partida"]');
  await tocar(`[data-modo="${modo}"]`);
  for (let i = 1; i < pessoas; i++) await tocar('[aria-label="Mais pessoas"]');
  // veste o boneco da primeira pessoa
  await tocar('[data-foco="vermelho-boneco"]');
  for (const [campo, valor] of Object.entries(roupa)) await tocar(`[data-campo="${campo}"][data-valor="${valor}"]`);
  await tocar('dialog button:has-text("Pronto")');
  await tocar('button:has-text("Começar partida")');
  await pagina.waitForURL(/jogo\.html/);
  await pagina.waitForSelector(PRONTO);
  const aparencia = { noTabuleiro: await vestido() };

  const comeco = Date.now();
  let vencedor = null;
  while (!vencedor && Date.now() - comeco < 9 * 60000) {
    await pagina.waitForSelector(PRONTO);
    // o jogo ignora escolhas nos 350 ms seguintes à troca do painel (toque duplo): toca no tempo de uma pessoa
    await pagina.waitForTimeout(400);
    if (await visivel('#janela:not([hidden])')) {
      const titulo = await pagina.locator('#janela-titulo').textContent();
      if (titulo.includes('venceu')) vencedor = titulo;
      else await tocar('#janela-principal');
    } else if (await visivel('#faixa:not([hidden])')) {
      contagem.faixas++;
      await tocar('#faixa');
    } else if (await visivel('#opcoes .principal.grande')) {
      await recarregar('mirar', '#opcoes .principal.grande');
      contagem.mirar++;
      const { estado } = await salva();
      miras.add(estado.semente);
      await puxar(-90 + ((contagem.mirar * 53) % 180), 60 + ((contagem.mirar * 31) % 90));
      await tocar('#opcoes .principal.grande');
      const agiu = await pagina
        .waitForFunction(() => !document.querySelector('#opcoes .principal.grande'), null, { timeout: 1500 })
        .then(() => true, () => false);
      if (!agiu && ++semEfeito <= 3) {
        console.log('toque sem efeito', await pagina.evaluate(() => {
          const botao = document.querySelector('#opcoes .principal.grande');
          const r = botao.getBoundingClientRect();
          const em = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return { botao: [r.x, r.y, r.width, r.height], noPonto: `${em?.tagName} ${em?.id} ${em?.className}`, mirando: window.__vulcao.partida.mirando };
        }));
      }
    } else if (await visivel('#opcoes .caminho')) {
      await recarregar('caminho', '#opcoes .caminho');
      contagem.caminho++;
      await tocar(contagem.caminho % 2 ? '#opcoes .caminho.curto' : '#opcoes .caminho.longo');
    } else if (await visivel('#lancar:enabled')) {
      await recarregar('jogar', '#lancar:enabled');
      contagem.jogar++;
      // usa carta quando dá: a primeira que oferecer alvo, número ou "Usar"
      const cartas = pagina.locator('#opcoes .carta:not(.guardada)');
      if (await cartas.count()) {
        await cartas.first().tap({ force: true });
        const escolha = '#opcoes .escolhas button:not(.secundario)';
        if (await visivel(escolha)) {
          await pagina.waitForTimeout(400);
          contagem.cartas++;
          await tocar(escolha);
          continue;
        }
        await tocar('#opcoes .secundario');
      }
      await tocar('#lancar:enabled');
    }
  }
  const sobrou = await salva();
  aparencia.depoisDeRecarregar = recarregadasRoupa.every(Boolean) && recarregadasRoupa.length > 0;
  if (vencedor) {
    await tocar('#janela-principal');
    await pagina.waitForSelector('#janela', { state: 'hidden' });
    await pagina.waitForSelector(PRONTO);
    // o jogo ignora escolhas nos 350 ms seguintes à troca do painel (toque duplo): toca no tempo de uma pessoa
    await pagina.waitForTimeout(400);
    aparencia.naRevanche = await vestido();
  }
  console.log(JSON.stringify({
    modo, pessoas, vencedor, segundos: Math.round((Date.now() - comeco) / 1000),
    toques: contagem, mirasDistintas: miras.size, toquesSemEfeito: semEfeito, recarregouIgual: recarregadas, saveApagado: sobrou === null, aparencia, erros,
  }, null, 1));
  const falhou = Object.values(recarregadas).includes(false) || Object.values(aparencia).includes(false);
  if (!vencedor || erros.length || falhou) process.exitCode = 1;
} catch (e) {
  console.log(e.message.split('\n').slice(0, 6).join('\n'));
  console.log(JSON.stringify({ toques: contagem, recarregouIgual: recarregadas, erros, salva: (await salva())?.estado }));
  process.exitCode = 1;
} finally {
  await navegador.close();
  await servidor.close();
}
