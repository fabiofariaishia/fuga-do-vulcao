/** Nome, texto curto, tom e ícone de cada casa, carta e evento. Usado pela partida e pelo "Como jogar". */
import type { EventoGeral, TipoCarta, TipoCasa } from '../engine/tipos';

export type Tom = 'bom' | 'ruim' | 'neutro' | 'vulcao';

export interface ItemCatalogo {
  nome: string;
  /** Até 60 caracteres. */
  texto: string;
  tom: Tom;
  /** SVG quadrado, completo (com xmlns), sem ids: serve no HTML e como imagem. */
  icone: () => string;
}

/* Peças dos ícones: traço escuro e cores chapadas, legíveis mesmo pequenos. */
const TRACO = '#2b1a12';
const svg = (miolo: string) => () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96" stroke="${TRACO}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${miolo}</svg>`;
const forma = (d: string, cor: string) => `<path d="${d}" fill="${cor}"/>`;
const linha = (d: string, cor = TRACO, largura = 3) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${largura}"/>`;
const bola = (x: number, y: number, r: number, cor: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/>`;
const caixa = (x: number, y: number, l: number, a: number, cor: string, raio = 3) =>
  `<rect x="${x}" y="${y}" width="${l}" height="${a}" rx="${raio}" fill="${cor}"/>`;
const pontos = (lista: readonly (readonly [number, number])[], r = 2.4) =>
  lista.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${TRACO}" stroke="none"/>`).join('');

const item = (nome: string, texto: string, tom: Tom, miolo: string): ItemCatalogo => ({ nome, texto, tom, icone: svg(miolo) });

const monte = forma('M3 43L17 17h14l14 26z', '#8a5a3c');
const cratera = forma('M17 17h14l-2 8-4-3-3 6-3-5z', '#ff6b1a');

export const CATALOGO_CASAS: Readonly<Record<TipoCasa, ItemCatalogo>> = {
  inicio: item('Templo', 'Daqui todos começam a fugir.', 'neutro',
    forma('M4 43h40v-8h-6v-8h-6v-9H16v9h-6v8H4z', '#d9b26f') + forma('M20 43v-9a4 4 0 0 1 8 0v9z', '#5a3a26') + forma('M18 18l6-12 6 12z', '#ff8a2a')),
  barco: item('Barco', 'Chegou primeiro ao barco? Você venceu!', 'bom',
    linha('M24 6v26') + forma('M26 8l14 20H26z', '#fff3d6') + forma('M22 12L10 28h12z', '#ff6b1a') + forma('M5 31h38l-7 11H12z', '#a8662f')),
  comum: item('Trilha', 'Casa tranquila: nada acontece.', 'neutro',
    `<ellipse cx="24" cy="30" rx="19" ry="11" fill="#b99a72"/><ellipse cx="24" cy="25" rx="19" ry="11" fill="#e6cfa3"/>` + pontos([[18, 24], [30, 22], [27, 30]], 1.8)),
  catapulta: item('Catapulta', 'Voa 5 casas para a frente!', 'bom',
    forma('M5 36h34v5H5z', '#a8662f') + linha('M15 36l8-12 8 12', '#6e3f1c', 4) + linha('M8 32L37 12', '#a8662f', 6) + bola(38, 11, 6, '#ffc21a') + bola(12, 41, 4.5, '#6e3f1c') + bola(34, 41, 4.5, '#6e3f1c')),
  cipo: item('Cipó', 'Balance no cipó e pegue um atalho.', 'bom',
    linha('M14 3c14 10-8 18 6 26s18 6 18 16', '#2f7d32', 5) + forma('M19 13c6-9 16-8 20-6-2 9-11 13-20 6z', '#4cbb4f') + forma('M16 30c-9-5-12 2-13 7 6 4 12 1 13-7z', '#4cbb4f')),
  dadoDourado: item('Dado dourado', 'Na próxima vez, você lança dois dados.', 'bom',
    caixa(9, 9, 30, 30, '#ffc21a', 8) + pontos([[17, 17], [31, 17], [24, 24], [17, 31], [31, 31]]) + linha('M41 3v8M37 7h8M7 37v8M3 41h8', '#e08600', 2.5)),
  escudo: item('Escudo', 'Defende de um ataque ou castigo de casa.', 'bom',
    forma('M24 4l17 6v12c0 12-8 19-17 22C15 41 7 34 7 22V10z', '#12a5b0') + forma('M24 13l3.2 7 7.6.8-5.700 5 1.600 7.500L24 29.500l-6.700 3.800 1.600-7.500-5.700-5 7.600-.8z', '#ffd84a')),
  bau: item('Baú', 'Abra o baú e ganhe uma carta.', 'bom',
    forma('M6 22v-4c0-6 5-10 11-10h14c6 0 11 4 11 10v4z', '#c4813c') + caixa(6, 22, 36, 19, '#a8662f') + linha('M14 9v31M34 9v31', '#ffc21a', 3.5) + caixa(19, 19, 10, 11, '#ffd84a', 2) + pontos([[24, 24]], 2)),
  jogaDeNovo: item('Joga de novo', 'Que sorte: lance o dado outra vez.', 'bom',
    bola(24, 24, 20, '#2e9e4f') + linha('M34 19a11 11 0 1 0 1 9', '#fff', 5) + forma('M39 11v13H26z', '#fff')),
  buraco: item('Buraco', 'Caiu! Volte 4 casas.', 'ruim',
    `<ellipse cx="24" cy="30" rx="20" ry="12" fill="#b98a55"/><ellipse cx="24" cy="31" rx="14" ry="8" fill="#1c100a"/>` + linha('M24 3v14M18 12l6 7 6-7', '#d92b1f', 4)),
  areiaMovedica: item('Areia movediça', 'Sai com número par, ou na 3ª tentativa (2ª se leves).', 'ruim',
    `<ellipse cx="24" cy="33" rx="21" ry="11" fill="#e0b25a"/>` + linha('M11 33c4-5 9 3 14 0s8-3 11 0', '#8d6326', 2.5) + forma('M19 31V15a2.500 2.500 0 0 1 5 0v6-11a2.500 2.500 0 0 1 5 0v12l3-4c3-2 5 1 3 3l-5 9v3H19z', '#f2c09a')),
  redemoinho: item('Redemoinho', 'Troca de lugar com quem está em último.', 'ruim',
    bola(24, 24, 20, '#3b7fd4') + linha('M24 24c3 0 3 5-1 5-6 0-7-10 1-11 10-1 13 12 4 17-12 6-24-7-17-18 5-8 17-10 25-4', '#fff', 3.5)),
  desmorona: item('Chão rachado', 'Você passa, mas depois vira um buraco.', 'ruim',
    forma('M5 14h38l-4 26H9z', '#c9a97a') + linha('M22 14l5 8-8 6 7 6-3 6M27 22l9 3M19 28l-8 2') + forma('M36 41l6-2 2 6-6 1z', '#c9a97a')),
  macaco: item('Macaco', 'Ele leva sua carta para o último colocado.', 'ruim',
    bola(9, 22, 6, '#8a5530') + bola(39, 22, 6, '#8a5530') + bola(24, 23, 17, '#8a5530') + forma('M24 18c5-7 14-1 10 7 6 5 2 15-10 15s-16-10-10-15c-4-8 5-14 10-7z', '#f2c896') + pontos([[19, 23], [29, 23]], 2.6) + linha('M19 33q5 4 10 0', TRACO, 2.5)),
  vulcao: item('Vulcão', 'Mire e lance uma bola de fogo!', 'vulcao',
    monte + cratera + bola(24, 9, 6, '#ff8a2a') + bola(24, 9, 2.5, '#ffd84a')),
  evento: item('Surpresa', 'Algo acontece com todo mundo!', 'neutro',
    forma('M24 3l6 10 12-2-4 11 8 9-12 3-2 11-8-8-8 8-2-11-12-3 8-9-4-11 12 2z', '#b56ad9') + linha('M19 20a5 5 0 1 1 7 4.500c-2 1-2 2-2 4', '#fff', 4) + bola(24, 34, 1.5, '#fff')),
};

export const CATALOGO_CARTAS: Readonly<Record<TipoCarta, ItemCatalogo>> = {
  botas: item('Botas', 'Ande 3 casas antes de lançar o dado.', 'bom',
    forma('M14 5h15v21l12 7c3 2 3 6 2 8H12z', '#c4672d') + forma('M12 41h31v4H12z', '#5a3a26') + linha('M19 13h10M19 19h10', '#ffd84a') + linha('M2 17h7M1 25h8M3 33h6', '#12a5b0')),
  dadoDuplo: item('Dado duplo', 'Lance dois dados nesta vez.', 'bom',
    caixa(3, 6, 25, 25, '#fff', 6) + pontos([[10, 13], [21, 24]]) + caixa(20, 19, 25, 25, '#fff3d6', 6) + pontos([[27, 26], [32.5, 31.5], [38, 37]])),
  dadoEscolhido: item('Dado escolhido', 'Você escolhe o número do dado.', 'bom',
    caixa(5, 5, 30, 30, '#7fd0d6', 8) + pontos([[13, 13], [27, 13], [13, 27], [27, 27]]) + forma('M24 24l20 8-8 3 6 7-5 3-6-7-5 7z', '#fff')),
  troca: item('Troca', 'Troque de lugar com outro explorador.', 'bom',
    forma('M5 12h24V5l14 11-14 11v-7H5z', '#ff8a2a') + forma('M43 31H19v-6L5 36l14 9v-6h24z', '#12a5b0')),
  ima: item('Ímã', 'Puxe alguém 4 casas para trás.', 'bom',
    forma('M7 8h11v17a6 6 0 0 0 12 0V8h11v17a17 17 0 0 1-34 0z', '#d92b1f') + forma('M7 8h11v9H7zM30 8h11v9H30z', '#e9eef2') + linha('M20 4l3 4M28 4l-3 4', '#e08600', 2.5)),
  banana: item('Casca de banana', 'Quem parar na casca volta 2 casas.', 'bom',
    forma('M24 20c-2 10-10 14-20 13 4 8 16 10 20-2 4 12 16 10 20 2-10 1-18-3-20-13z', '#ffd21f') + forma('M24 20c-6-5-4-12-2-16h6c-2 6 4 9-4 16z', '#ffe66b') + forma('M22 4h6v-2h-6z', '#6e3f1c')),
  bolaDeFogo: item('Bola de fogo', 'Mire e jogue: quem for atingido volta 3 casas.', 'vulcao',
    forma('M45 3c-4 8-3 10 0 13-6 0-6 4-5 8a15 15 0 1 1-18-12c5-1 4-4 3-7 5 1 6 4 9 3s7-4 11-5z', '#ff6b1a') + bola(25, 29, 10, '#ffb21a') + bola(23, 31, 5, '#fff0a0')),
  nemVem: item('Nem vem!', 'Só contra jogadores: bola, ímã e troca. Erupção, não.', 'bom',
    bola(24, 24, 21, '#d92b1f') + forma('M16 27v-12a2.500 2.500 0 0 1 5 0v8-12a2.500 2.500 0 0 1 5 0v12-10a2.500 2.500 0 0 1 5 0v11-6a2.500 2.500 0 0 1 5 0v13c0 7-4 11-10 11s-8-3-13-12c-1-4 2-4 4-2z', '#fff3d6')),
};

export const CATALOGO_EVENTOS: Readonly<Record<EventoGeral, ItemCatalogo>> = {
  terremoto: item('Terremoto', 'O chão treme: todos voltam 2 casas.', 'ruim',
    forma('M3 25h17l-4 8 6 4-4 8H3z', '#b98a55') + forma('M28 25h17v20H26l4-8-6-4z', '#b98a55') + linha('M10 17l-5-6M24 17V7M38 17l5-6', '#d92b1f', 4)),
  chuvaDeCartas: item('Chuva de cartas', 'Caem cartas do céu para todo mundo.', 'bom',
    `<g transform="rotate(-18 13 27)">${caixa(5, 15, 16, 23, '#fff3d6')}${bola(13, 26, 4, '#d92b1f')}</g><g transform="rotate(14 34 31)">${caixa(26, 19, 16, 23, '#fff3d6')}${bola(34, 30, 4, '#12a5b0')}</g>` + linha('M16 3v7M27 6v9M39 3v8', '#3b7fd4', 3)),
  vento: item('Vento a favor', 'Ventania boa: todos avançam 2 casas.', 'bom',
    linha('M4 17h24c8 0 8-11 1-11-3 0-5 2-5 4M4 26h34c9 0 9 13 1 13-3 0-5-2-5-4M8 35h15', '#12a5b0', 4.5)),
  erupcao: item('Erupção', 'O vulcão solta três bolas de fogo!', 'vulcao',
    forma('M5 45l11-17h16l11 17z', '#8a5a3c') + forma('M16 28h16l-3 8-5-4-4 6z', '#ff6b1a') + bola(10, 14, 6, '#ff6b1a') + bola(25, 8, 6, '#ffb21a') + bola(39, 17, 6, '#ff6b1a') + linha('M20 26l-6-7M25 24v-6M30 26l5-5', '#ff6b1a', 2.5)),
};
