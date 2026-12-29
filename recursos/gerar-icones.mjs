// Gera os PNGs do ícone do app a partir de recursos/icone.svg.
// Uso: node recursos/gerar-icones.mjs [--previa <arquivo.png>]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const aqui = dirname(fileURLToPath(import.meta.url));
const res = join(aqui, '../android/app/src/main/res');
const svg = readFileSync(join(aqui, 'icone.svg'), 'utf8').replace(/<\?xml[^>]*>/, '');

const DENSIDADES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
// dp: lado do PNG; recorte: viewBox usado; margem e raio (fração do lado) formam a máscara
const INTEIRO = '0 0 108 108';
const VISIVEL = '18 18 72 72';
const VARIANTES = {
  ic_launcher: { dp: 48, recorte: VISIVEL, grupos: ['fundo', 'frente'], margem: 2 / 48, raio: '18%' },
  ic_launcher_round: { dp: 48, recorte: VISIVEL, grupos: ['fundo', 'frente'], margem: 1 / 48, raio: '50%' },
  ic_launcher_foreground: { dp: 108, recorte: INTEIRO, grupos: ['frente'] },
  ic_launcher_monochrome: { dp: 108, recorte: INTEIRO, grupos: ['mono'] },
};

const navegador = await chromium.launch({ channel: 'chrome' });
const pagina = await navegador.newPage();

async function renderizar(lado, { recorte, grupos, margem = 0, raio = '0' }) {
  const util = lado - 2 * Math.round(lado * margem);
  await pagina.setViewportSize({ width: lado, height: lado });
  await pagina.setContent(
    `<style>html,body{margin:0;background:transparent}
     div{width:${util}px;height:${util}px;margin:${(lado - util) / 2}px;overflow:hidden;border-radius:${raio}}
     svg{display:block;width:100%;height:100%}</style><div>${svg}</div>`,
  );
  await pagina.evaluate(
    ([caixa, visiveis]) => {
      const raiz = document.querySelector('svg');
      raiz.setAttribute('viewBox', caixa);
      for (const g of raiz.querySelectorAll(':scope > g')) g.style.display = visiveis.includes(g.id) ? '' : 'none';
    },
    [recorte, grupos],
  );
  return pagina.screenshot({ omitBackground: true });
}

for (const [densidade, escala] of Object.entries(DENSIDADES)) {
  const pasta = join(res, `mipmap-${densidade}`);
  mkdirSync(pasta, { recursive: true });
  for (const [nome, variante] of Object.entries(VARIANTES)) {
    writeFileSync(join(pasta, `${nome}.png`), await renderizar(variante.dp * escala, variante));
  }
}

// prévia para conferir o desenho nas máscaras e em tamanho pequeno
const previa = process.argv[process.argv.indexOf('--previa') + 1];
if (process.argv.includes('--previa') && previa) {
  const base = { recorte: VISIVEL, grupos: ['fundo', 'frente'] };
  const amostras = [];
  for (const lado of [288, 48]) {
    for (const v of [
      { ...base, raio: '50%' },
      { ...base, raio: '22%' },
      { recorte: VISIVEL, grupos: ['mono'], raio: '50%', escuro: true },
      { recorte: INTEIRO, grupos: ['fundo', 'frente'] },
    ]) {
      amostras.push({ lado, escuro: v.escuro, dados: (await renderizar(lado, v)).toString('base64') });
    }
  }
  await pagina.setViewportSize({ width: 1280, height: 420 });
  await pagina.setContent(
    `<body style="margin:12px;background:#ddd;display:flex;flex-wrap:wrap;gap:16px;align-items:center">${amostras
      .map((a) => `<img width="${a.lado}" style="${a.escuro ? 'background:#345;border-radius:50%' : ''}" src="data:image/png;base64,${a.dados}">`)
      .join('')}</body>`,
  );
  await pagina.screenshot({ path: previa });
}

await navegador.close();
console.log('Ícones gerados em', res);
