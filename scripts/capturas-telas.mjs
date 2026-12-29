// Percorre as telas por clique no Chrome instalado e grava docs/telas/*.png.
// Falha se houver erro no console, rolagem horizontal ou alvo de toque menor que 48 px.
import { mkdir, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const saida = `${raiz}docs/telas`;

const MEDIDAS = {
  '412x915': { width: 412, height: 915 },
  '1280x800': { width: 1280, height: 800 },
  '915x412': { width: 915, height: 412 },
  '800x1280': { width: 800, height: 1280 },
};
/** Tela densa, como a de um tablet ou celular (em 1x os acentos pequenos saem retos). */
const DENSIDADE = 1.5;

const problemas = [];
await mkdir(saida, { recursive: true });
/** `node scripts/capturas-telas.mjs 06 07` regrava só essas telas; sem argumentos, todas. */
const filtro = process.argv.slice(2);
const querida = (nome) => !filtro.length || filtro.some((f) => nome.startsWith(f));
for (const nome of await readdir(saida)) if (nome.endsWith('.png') && querida(nome)) await rm(`${saida}/${nome}`);

const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 5312, strictPort: true }, optimizeDeps: { entries: ['index.html'] } });
await servidor.listen();
const base = servidor.resolvedUrls.local[0];
// Um navegador por medida: com WebGL, a captura trava nas abas em segundo plano de um mesmo navegador.
try {
  await Promise.all(Object.entries(MEDIDAS).map(async ([medida, viewport]) => {
    const navegador = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
    try {
      await percorrer(navegador, medida, viewport);
    } finally {
      await navegador.close();
    }
  }));
} finally {
  await servidor.close();
}

if (problemas.length) {
  console.error(`${problemas.length} problema(s):\n- ${[...new Set(problemas)].join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log('Fluxo completo sem erros no console, sem rolagem horizontal e com alvos de 48 px.');
}

async function percorrer(navegador, medida, viewport) {
  const contexto = await navegador.newContext({ viewport, deviceScaleFactor: DENSIDADE, hasTouch: true, locale: 'pt-BR' });
  const pagina = await contexto.newPage();
  pagina.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall') && problemas.push(`${medida} console: ${m.text()}`));
  pagina.on('pageerror', (e) => problemas.push(`${medida} exceção: ${e.message}`));
  // A partida é de outra frente: aqui basta conferir o endereço pedido.
  await pagina.route(/jogo\.html/, (rota) => rota.fulfill({ contentType: 'text/html', body: '<!doctype html><title>partida</title>' }));

  const conferir = async (nome) => {
    const achados = await pagina.evaluate(() => {
      const lista = [];
      if (document.documentElement.scrollWidth > window.innerWidth) lista.push('rolagem horizontal');
      const raizAtual = document.querySelector('dialog[open]') ?? document.querySelector('.camada') ?? document;
      for (const el of raizAtual.querySelectorAll('button, a, input')) {
        const { width, height } = el.getBoundingClientRect();
        if (width && (width < 47.5 || height < 47.5)) lista.push(`alvo ${Math.round(width)}x${Math.round(height)}: ${el.textContent || el.getAttribute('aria-label')}`);
      }
      for (const el of document.querySelectorAll('button, a.botao, h1, h2, h3, output, .item, .item b, .ficha b')) {
        if (el.clientWidth && el.scrollWidth > el.clientWidth + 2) lista.push(`texto cortado: ${el.textContent}`);
      }
      return lista;
    });
    problemas.push(...achados.map((a) => `${medida} ${nome}: ${a}`));
  };

  const foto = async (nome, inteira = true) => {
    await pagina.evaluate(() => document.fonts.ready);
    await conferir(nome);
    if (!querida(`${nome}-${medida}`)) return;
    // Para mostrar o conteúdo inteiro, a janela cresce até a altura da página
    // (o rodapé fixo fica no fim, e não no meio da imagem).
    const altura = inteira ? await pagina.evaluate(() => document.documentElement.scrollHeight) : viewport.height;
    if (altura > viewport.height) await pagina.setViewportSize({ width: viewport.width, height: altura });
    await pagina.screenshot({ path: `${saida}/${nome}-${medida}.png`, animations: 'disabled' });
    if (altura > viewport.height) await pagina.setViewportSize(viewport);
  };
  const semRolagem = async (nome) => {
    const sobra = await pagina.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    if (sobra > 0) problemas.push(`${medida} ${nome}: passa ${sobra} px da altura da tela`);
  };
  const botao = (nome) => pagina.getByRole('button', { name: nome, exact: true });
  const voltar = () => pagina.getByRole('link', { name: 'Voltar ao início' }).click();
  const menu = (nome) => pagina.getByRole('link', { name: nome, exact: true }).click();

  const pedidos = [];
  pagina.on('request', (req) => pedidos.push(req.url()));
  const em3d = () => pedidos.some((url) => /three|scene\/boneco/.test(url));

  await pagina.goto(base);
  await semRolagem('início');
  assert.equal(em3d(), false, 'o menu não carrega o 3D');
  await foto('01-inicio', false);

  // Jogadores: cadastrar, excluir e limite
  await menu('Jogadores');
  const cadastrar = async (nome) => {
    await pagina.getByRole('button', { name: 'Novo jogador' }).first().click();
    await pagina.getByLabel('Nome', { exact: true }).fill(nome);
    await botao('Salvar').click();
  };
  await pagina.getByRole('button', { name: 'Novo jogador' }).first().click();
  await botao('Salvar').click();
  assert.equal(await pagina.getByRole('alert').textContent(), 'Digite um nome.');
  await pagina.getByLabel('Nome', { exact: true }).fill('Ana');
  await pagina.getByRole('radio', { name: 'Azul' }).click();
  await foto('07-jogadores-editor', false);
  await botao('Mudar o boneco').click();
  await pagina.getByRole('radio', { name: 'Menina' }).click();
  await pagina.getByRole('radio', { name: 'Saia de pregas' }).click();
  await botao('Pronto').click();
  await botao('Salvar').click();
  await cadastrar('Beto');
  await cadastrar('Carolina Maria');
  await cadastrar('Davi');
  assert.equal(await pagina.getByRole('button', { name: 'Novo jogador' }).count(), 0, 'limite de 4');
  await botao('Excluir Davi').click();
  await pagina.getByRole('dialog').getByRole('button', { name: 'Excluir', exact: true }).click();
  await pagina.reload();
  assert.equal(await pagina.locator('.ficha').count(), 3, 'jogadores persistem');
  const salvos = () => pagina.evaluate(() => JSON.parse(localStorage.getItem('fugavulcao.jogadores')));
  assert.equal((await salvos())[0].aparencia.baixo, 'saiaPregas', 'o cadastro guarda o boneco');
  await foto('06-jogadores');
  await voltar();

  // Nova partida
  await menu('Jogar');
  await botao('Eu contra 3 robôs').click();
  if (viewport.width >= 1000 && viewport.height > 520) await semRolagem('nova partida');
  await foto('03-partida');
  await foto('04-partida-na-tela', false);

  const campo = (cor) => pagina.getByRole('textbox', { name: `Seu nome, ${cor}` });
  await botao('Mais pessoas').click();
  assert.equal(await pagina.locator('.lugar-cartao.humano').count(), 2);
  // Ana prefere azul; a segunda pessoa senta de frente, no verde.
  await campo('verde').click();
  await campo('verde').pressSequentially('  Lia  ');
  await campo('verde').press('Enter');
  assert.equal(await campo('verde').inputValue(), 'Lia');

  // O boneco de quem só digita o nome: prévia 3D, opções, surpresa.
  await botao('Mudar o boneco, verde').click();
  await pagina.locator('.previa canvas').waitFor();
  assert.equal(em3d(), true);
  await pagina.getByRole('radio', { name: 'Menina' }).click();
  await pagina.getByRole('radio', { name: 'Chapéu de palha' }).click();
  await pagina.getByRole('radio', { name: 'Blusa florida' }).click();
  await pagina.getByRole('radio', { name: 'Saia', exact: true }).click();
  const sobra = await pagina.locator('dialog[open]').evaluate((el) => el.scrollHeight - el.clientHeight);
  if (sobra > 0) problemas.push(`${medida} editor do boneco: passa ${sobra} px`);
  await foto('12-boneco', false);
  const marcados = () => pagina.locator('.editor [aria-checked="true"]').evaluateAll((l) => l.map((b) => b.dataset.valor).join());
  const antes = await marcados();
  await botao('Surpresa!').click();
  assert.notEqual(await marcados(), antes);
  await pagina.getByRole('radio', { name: 'Chapéu de pirata' }).click();
  await botao('Pronto').click();

  // Teclado virtual simulado: a janela encolhe com o campo em foco.
  await campo('verde').click();
  const teclado = { '412x915': 380, '915x412': 210, '1280x800': 380, '800x1280': 420 }[medida];
  await pagina.setViewportSize({ width: viewport.width, height: viewport.height - teclado });
  for (const alvo of [campo('verde'), pagina.locator('[data-cor="verde"]').getByRole('button', { name: 'Confirmar nome' })]) {
    const livre = await alvo.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    });
    if (!livre) problemas.push(`${medida}: campo ou OK encoberto com o teclado aberto`);
  }
  await pagina.locator('[data-cor="verde"]').getByRole('button', { name: 'Confirmar nome' }).click();
  await pagina.setViewportSize(viewport);

  // Modo e estilo são independentes; mexer numa ajuda vira "Personalizado".
  await pagina.getByRole('radio', { name: /Rápido/ }).click();
  await pagina.getByRole('radio', { name: 'Desafio' }).click();
  await botao('Personalizar').click();
  await pagina.getByRole('switch', { name: /Mira assistida/ }).click();
  await foto('05-partida-ajudas', false);
  await botao('Pronto').click();
  assert.equal(await pagina.locator('.estilos .resumo').textContent(), 'Personalizado');
  await botao('Próxima música').click();
  const faixaEscolhida = await pagina.locator('.musica-nome').textContent();
  await botao('Ouvir trecho').click();
  await botao('Parar').click();

  await botao('Começar partida').click();
  await pagina.waitForURL(/jogo\.html\?config=/);
  const config = JSON.parse(new URL(pagina.url()).searchParams.get('config'));
  assert.equal(config.participantes.length, 4);
  assert.deepEqual(config.participantes.filter((p) => p.tipo === 'humano').map((p) => p.nome).sort(), ['Ana', 'Lia']);
  assert.equal(config.participantes.find((p) => p.nome === 'Lia').aparencia.chapeu, 'pirata');
  assert.equal(config.participantes.find((p) => p.nome === 'Ana').aparencia.baixo, 'saiaPregas');
  const robos = config.participantes.filter((p) => p.tipo === 'maquina').map((p) => p.aparencia);
  assert.equal(new Set(robos.map((a) => a.blusa)).size, robos.length, 'robôs variados');
  assert.deepEqual(config.regras, {
    modo: 'rapido', cartasParaQuemEstaAtras: false, protecaoDepoisDoAtaque: false, castigosLeves: false,
    ninguemSai: false, miraAssistida: true, chegadaLivre: false,
  });

  // A última montagem volta ao reabrir o app.
  await pagina.goto(`${base}#/`);
  await pagina.reload();
  await menu('Jogar');
  assert.equal(await campo('verde').inputValue(), 'Lia');
  assert.equal(await pagina.getByRole('radio', { name: /Rápido/ }).getAttribute('aria-checked'), 'true');
  assert.equal(await pagina.locator('.estilos .resumo').textContent(), 'Personalizado');
  await voltar();

  await menu('Como jogar');
  for (let n = 1; ; n += 1) {
    // no celular em pé e nas telas grandes, cada página cabe sem rolar
    await semRolagem(`como jogar ${n}`);
    await foto(`08-como-jogar-${n}`);
    const proxima = botao('Próxima');
    if (!(await proxima.count())) break;
    await proxima.click();
  }
  await botao('Jogar!').click();
  await pagina.waitForURL(/#\/partida$/);
  await voltar();

  await menu('Ajustes');
  assert.equal(await pagina.locator('.musica-nome').textContent(), faixaEscolhida);
  const chave = pagina.getByRole('switch', { name: /Efeitos sonoros/ });
  await chave.click();
  assert.equal(await chave.getAttribute('aria-checked'), 'false');
  await pagina.getByRole('slider', { name: 'Volume: efeitos' }).fill('60');
  assert.equal(await chave.getAttribute('aria-checked'), 'true', 'mexer no volume liga o som');
  await chave.click();
  await pagina.getByRole('radio', { name: 'Rápida' }).click();
  await foto('09-ajustes');
  await pagina.reload();
  assert.equal(await chave.getAttribute('aria-checked'), 'false', 'ajustes persistem');
  assert.equal(await pagina.getByRole('slider', { name: 'Volume: efeitos' }).inputValue(), '60');

  // Créditos: as músicas e a licença da fonte vão dentro do app
  await pagina.getByRole('link', { name: 'Créditos' }).click();
  await pagina.getByRole('heading', { name: 'Fonte' }).waitFor();
  assert.equal(await pagina.locator('.lista-creditos li').count(), 8, 'uma linha por música');
  assert.match(await pagina.locator('.licenca').textContent(), /SIL OPEN FONT LICENSE/i);
  await foto('13-creditos');

  await pagina.goto(`${base}#/pausa`);
  const corte = await pagina.locator('.camada').evaluate((el) => el.scrollHeight - el.clientHeight);
  if (corte > 0) problemas.push(`${medida} pausa: passa ${corte} px da altura da tela`);
  await foto('10-pausa', false);
  await botao('Continuar').click();
  await pagina.getByRole('dialog', { name: 'Resultado da partida' }).waitFor();
  await foto('11-resultado', false);

  // "Continuar partida": a leitura do save é simulada (o motor é de outra frente).
  await pagina.route(/\/src\/shared\/retomada\.ts/, (rota) => rota.fulfill({ contentType: 'text/javascript', body: 'export const lerPartida = () => ({});' }));
  await pagina.goto(`${base}#/`);
  await pagina.reload();
  await pagina.getByRole('link', { name: 'Continuar partida' }).waitFor();
  await semRolagem('início com partida salva');
  await foto('02-inicio-continuar', false);

  await contexto.close();
}
