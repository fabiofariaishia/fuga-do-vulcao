/** A ilha ao entardecer, em SVG. Fundo transparente: o céu e o mar de trás vêm da página. */
import { CORES } from '../../shared/config';
import { exploradorSVG } from '../desenhos';

const TRACO = '#2b1a12';

/** Pedras do caminho: espiral do templo, ao pé do vulcão, até a praia do barco. */
function caminho(): string {
  return Array.from({ length: 30 }, (_, i) => {
    const a = 1.9 + (i / 29) * 4.9;
    const r = 0.55 + (i / 29) * 0.42;
    const x = 400 + Math.cos(a) * r * 290;
    const y = 468 + Math.sin(a) * r * 112;
    const cor = i % 7 === 3 ? '#ff7a1a' : i % 5 === 2 ? '#2fb3bd' : '#fff1d2';
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="13" ry="8" fill="${cor}" stroke="${TRACO}" stroke-width="2.500"/>`;
  }).join('');
}

const palmeira = (x: number, y: number, escala: number, inclina: number) =>
  `<g transform="translate(${x} ${y}) scale(${escala})" stroke="${TRACO}" stroke-width="3" stroke-linejoin="round">
  <path d="M-7 0Q${inclina - 4}-45 ${inclina - 4}-92h9Q${inclina + 8}-45 7 0z" fill="#8a5530"/>
  <g transform="translate(${inclina} -92)" fill="#2e8b46">
  <path d="M0 0Q-25-35-62-12q24-4 62 12zM0 0Q25-38 64-16q-28-2-64 16zM0 0Q-40-4-50 32q20-24 50-32zM0 0Q40-2 48 34q-18-26-48-34zM0 0Q-8-40 12-52q-4 24-12 52z"/>
  <circle cx="-5" cy="5" r="7" fill="#6e4526"/><circle cx="8" cy="6" r="7" fill="#6e4526"/></g></g>`;

const explorador = (i: number, x: number, y: number) =>
  exploradorSVG(CORES[i]!).replace('<svg ', `<svg x="${x}" y="${y}" width="44" height="55" `);

export function ilhaSVG(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="30 30 740 600" preserveAspectRatio="xMidYMid meet">
  <circle cx="400" cy="265" r="185" fill="#ffb347" opacity=".55"/><circle cx="400" cy="265" r="130" fill="#ffd25a" opacity=".75"/>
  <ellipse cx="400" cy="500" rx="372" ry="122" fill="#2fb3bd"/>
  <ellipse cx="400" cy="486" rx="335" ry="108" fill="#8fe0dc"/>
  <ellipse cx="400" cy="476" rx="312" ry="100" fill="#f4cd7e" stroke="${TRACO}" stroke-width="3"/>
  <ellipse cx="400" cy="454" rx="262" ry="78" fill="#3f9a4a"/>
  <g class="fumaca" fill="#f3e3f0"><circle cx="404" cy="140" r="26"/><circle cx="436" cy="108" r="34"/><circle cx="480" cy="84" r="27"/></g>
  <path d="M208 470L346 176h108l138 294q-192 48-384 0z" fill="#7a4a34" stroke="${TRACO}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M454 176l138 294q-50 13-106 18z" fill="#5e3626"/>
  <path class="lava" d="M346 176h108l-6 44q-10 18-18-4l-8 98q-10 26-20 0l-4-72q-10 20-18 0l-8 110q-13 24-22-2l6-128z" fill="#ff6b1a" stroke="${TRACO}" stroke-width="3" stroke-linejoin="round"/>
  <ellipse class="lava" cx="400" cy="177" rx="54" ry="12" fill="#ffc53d" stroke="${TRACO}" stroke-width="3"/>
  ${caminho()}
  <g stroke="${TRACO}" stroke-width="3" stroke-linejoin="round">
    <path d="M250 522v-18h10v-16h10v-16h34v16h10v16h10v18z" fill="#d9b26f"/><path d="M278 522v-16a9 9 0 0 1 18 0v16z" fill="#5a3a26"/>
    <path d="M276 472l11-20 11 20z" fill="#ff8a2a"/>
  </g>
  ${palmeira(150, 488, 1.15, -14)}${palmeira(196, 462, 0.8, 10)}${palmeira(626, 456, 0.95, 16)}
  ${explorador(0, 310, 500)}${explorador(1, 344, 514)}${explorador(2, 380, 522)}${explorador(3, 416, 520)}
  <g class="barco" stroke="${TRACO}" stroke-width="3.500" stroke-linejoin="round">
    <path d="M668 442v94" fill="none" stroke-width="6"/><path d="M674 446l58 72h-58z" fill="#fff1d2"/><path d="M662 460l-44 58h44z" fill="#ff7a1a"/>
    <path d="M668 436l34 10-34 10z" fill="#e8353b"/><path d="M606 530h130l-24 36h-80z" fill="#a8662f"/>
  </g>
  <g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7">
    <path d="M70 540q15-10 30 0t30 0M160 590q15-10 30 0t30 0M470 604q15-10 30 0t30 0M590 588q15-10 30 0t30 0M300 608q15-10 30 0t30 0"/>
  </g>
  <g fill="#ffd9c2" opacity=".85"><path d="M90 190q4-28 34-22 14-32 46-14 32-6 30 24 22 14 0 22H100q-26-2-10-10z"/><path d="M590 130q4-22 28-18 14-24 38-8 26-2 22 20 16 14-4 16h-78q-20-2-6-10z"/></g>
</svg>`;
}
