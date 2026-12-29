/**
 * Capturas da HUD no Chrome instalado: `node scripts/capturas-jogo.mjs [pasta]`.
 * Usa a demonstração (motor e cena falsos) até a junção; confere o console e toca nos controles.
 */
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const saida = resolve(process.argv[2] ?? `${raiz}docs/piloto`);

const TELAS = {
  '1280x800': { viewport: { width: 1280, height: 800 }, hasTouch: true },
  '800x1280': { viewport: { width: 800, height: 1280 }, hasTouch: true },
  '412x915': { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true },
  '915x412': { viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true },
};

/** Cada cena: fase da demonstração e o que fazer antes da foto. */
const CENAS = {
  jogar: ['jogar'],
  carta: ['jogar', (p) => p.click('.carta >> nth=1')],
  dado: ['jogar', (p) => p.click('.carta >> nth=2')],
  faixa: ['jogar', async (p) => {
    await p.click('#lancar', { force: true });
    await p.waitForSelector('#faixa:not([hidden])');
  }],
  caminho: ['caminho'],
  mirar: ['mirar', async (p) => {
    const caixa = await p.locator('#cena').boundingBox();
    const [x, y] = [caixa.width / 2, caixa.height / 2];
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x - 70, y + 90, { steps: 5 });
    await p.mouse.up();
  }],
  som: ['jogar', (p) => p.click('#som-mais')],
  fim: ['fim', (p) => p.waitForSelector('#janela:not([hidden])')],
};

await mkdir(saida, { recursive: true });
const servidor = await createServer({
  root: raiz,
  logLevel: 'warn',
  optimizeDeps: { entries: [], noDiscovery: true },
  server: { port: 5313, strictPort: true, host: '127.0.0.1' },
});
await servidor.listen();
const endereco = `${servidor.resolvedUrls.local[0]}jogo.html?demo=`;
const navegador = await chromium.launch({ channel: 'chrome' });
const erros = [];

async function fotografar([tela, opcoes]) {
  const contexto = await navegador.newContext(opcoes);
  for (const [nome, [fase, preparar]] of Object.entries(CENAS)) {
    const pagina = await contexto.newPage();
    pagina.setDefaultTimeout(20000);
    pagina.on('console', (m) => ['error', 'warning'].includes(m.type()) && erros.push(`${tela} ${nome}: ${m.text()}`));
    pagina.on('pageerror', (e) => erros.push(`${tela} ${nome}: ${e.message}`));
    await pagina.goto(endereco + fase, { waitUntil: 'networkidle' });
    await pagina.waitForSelector(fase === 'fim' ? '#janela:not([hidden])' : '#opcoes button:enabled');
    await preparar?.(pagina);
    // a HUD não pode passar das bordas
    const fora = await pagina.evaluate(() =>
      [...document.querySelectorAll('#hud button, #hud p, #janela .cartao')]
        .filter((e) => e.offsetParent !== null)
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
  await Promise.all(Object.entries(TELAS).map(fotografar));
} finally {
  await navegador.close();
  await servidor.close();
}

if (erros.length) {
  console.error(erros.join('\n'));
  process.exitCode = 1;
} else console.log(`Capturas gravadas em ${saida}, sem erros no console.`);
