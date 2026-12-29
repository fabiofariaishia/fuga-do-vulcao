/**
 * Converte as faixas originais (todas CC0) para public/musicas em Ogg Opus:
 *   node scripts/converter-musicas.mjs <pasta com os originais> [nome…]
 * As páginas de origem estão em public/musicas/CREDITOS.md. Volume igualado em -16 LUFS
 * (medido pelo loudnorm, aplicado como ganho fixo para não mexer na emenda da repetição).
 * Exige ffmpeg com libopus.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ALVO = -16;
/**
 * `origem`: caminho dentro da pasta dos originais (os pacotes de Junkala vão extraídos em `jrpg/`).
 * `emenda`: só em quem não vem pronto para repetir. Descarta os `inicio` segundos de silêncio,
 * corta em `fim` e mistura os últimos `cruza` segundos com o começo. O laço dura `fim - cruza`,
 * escolhido num múltiplo do compasso (nos piratas, onde o tema volta ao começo).
 */
const FAIXAS = {
  ilha: { origem: 'jrpg/Exploration6 - Tropical Island.ogg' },
  selva: { origem: 'joyful.ogg' },
  piratas: { origem: 'pirates-orchestra.mp3', emenda: { fim: 109.656, cruza: 3 } },
  trilha: { origem: 'jrpg/Exploration1 - Grasslands.ogg' },
  tesouro: { origem: 'treasure.mp3', emenda: { inicio: 0.35, fim: 64.5, cruza: 0.5 } },
  bambu: { origem: 'bamboo.flac' },
  espreita: { origem: 'jrpg/Exploration5 - Sneaking Around.ogg' },
  lava: { origem: 'pursuit.wav' },
};
const KBPS = 96;

const [pasta, ...pedidas] = process.argv.slice(2);
if (!pasta) throw new Error('uso: node scripts/converter-musicas.mjs <pasta com os originais> [nome…]');
const saida = fileURLToPath(new URL('../public/musicas/', import.meta.url));
mkdirSync(saida, { recursive: true });

/** Volume integrado (LUFS) medido pelo loudnorm. */
function medir(arquivo) {
  const { stderr } = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', arquivo, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1e8 });
  return Number(JSON.parse(stderr.slice(stderr.lastIndexOf('{'), stderr.lastIndexOf('}') + 1)).input_i);
}

let total = 0;
for (const [nome, { origem, emenda }] of Object.entries(FAIXAS)) {
  const destino = join(saida, `${nome}.ogg`);
  if (!pedidas.length || pedidas.includes(nome)) {
    const entrada = join(pasta, origem);
    const volume = `volume=${(ALVO - medir(entrada)).toFixed(2)}dB,alimiter=limit=0.84:level=false:latency=true`;
    // 4 ms em cada ponta: inaudível, e a emenda da repetição não estala
    const pontas = 'afade=t=in:d=0.004,areverse,afade=t=in:d=0.004,areverse';
    // o `acrossfade` sai vazio no ffmpeg 7.1 quando as duas pontas vêm do mesmo arquivo: faz-se à mão
    const sobe = (e) => `afade=t=in:d=${e.cruza}:curve=qsin`;
    const desce = (e) => `afade=t=out:st=${(e.fim - 2 * e.cruza).toFixed(3)}:d=${e.cruza}:curve=qsin`;
    const semSilencio = `[0:a]atrim=start=${emenda?.inicio ?? 0},asetpts=PTS-STARTPTS`;
    const grafo = emenda
      ? `${semSilencio},asplit[a][b];` +
        `[a]atrim=${emenda.cruza}:${emenda.fim},asetpts=PTS-STARTPTS,${desce(emenda)}[corpo];` +
        `[b]atrim=0:${emenda.cruza},${sobe(emenda)},adelay=${Math.round((emenda.fim - 2 * emenda.cruza) * 1000)}:all=1[cabeca];` +
        `[corpo][cabeca]amix=inputs=2:duration=first:normalize=0,${volume},${pontas}[s]`
      : `[0:a]${volume},${pontas}[s]`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', entrada, '-filter_complex', grafo, '-map', '[s]',
      '-map_metadata', '-1', '-c:a', 'libopus', '-b:a', `${KBPS}k`, '-vbr', 'constrained', '-ar', '48000', destino], { stdio: 'inherit' });
    console.log(`${nome}.ogg  ${medir(destino).toFixed(1)} LUFS  ${(statSync(destino).size / 1e6).toFixed(2)} MB`);
  }
  total += statSync(destino).size;
}
console.log(`total: ${(total / 1e6).toFixed(2)} MB`);
