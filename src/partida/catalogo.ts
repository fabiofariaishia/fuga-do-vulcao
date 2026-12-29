/**
 * Ponte para nomes, textos e ícones das casas, cartas e eventos.
 * PROVISÓRIO até o commit de `src/ui/catalogo.ts` (frente telas): na junção, este arquivo vira
 * `export * from '../ui/catalogo';`.
 */
import type { EventoGeral, TipoCarta, TipoCasa } from '../engine/tipos';

export type Tom = 'bom' | 'ruim' | 'neutro' | 'vulcao';

export interface ItemCatalogo {
  nome: string;
  texto: string;
  tom: Tom;
  /** SVG completo. */
  icone: () => string;
}

const item = (nome: string, texto: string, tom: Tom, emoji: string): ItemCatalogo => ({
  nome,
  texto,
  tom,
  icone: () =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><text x="24" y="37" font-size="36" text-anchor="middle">${emoji}</text></svg>`,
});

export const CATALOGO_CASAS: Readonly<Record<TipoCasa, ItemCatalogo>> = {
  inicio: item('Templo', 'Daqui todos começam a fugir.', 'neutro', '🛕'),
  barco: item('Barco', 'Quem chega primeiro vence!', 'bom', '⛵'),
  comum: item('Trilha', 'Casa tranquila: nada acontece.', 'neutro', '🟤'),
  catapulta: item('Catapulta', 'Voa 5 casas para a frente!', 'bom', '🚀'),
  cipo: item('Cipó', 'Balance no cipó e pegue um atalho.', 'bom', '🌿'),
  dadoDourado: item('Dado dourado', 'Na próxima vez, você lança dois dados.', 'bom', '🎲'),
  escudo: item('Escudo', 'Protege você do próximo ataque.', 'bom', '🛡️'),
  bau: item('Baú', 'Abra o baú e ganhe uma carta.', 'bom', '🎁'),
  jogaDeNovo: item('Joga de novo', 'Que sorte: lance o dado outra vez.', 'bom', '🔁'),
  buraco: item('Buraco', 'Caiu! Volte 4 casas.', 'ruim', '🕳️'),
  areiaMovedica: item('Areia movediça', 'Presa! Só sai tirando número par.', 'ruim', '⏳'),
  redemoinho: item('Redemoinho', 'Troca de lugar com quem está em último.', 'ruim', '🌀'),
  desmorona: item('Chão rachado', 'Você passa, mas depois vira um buraco.', 'ruim', '🪨'),
  macaco: item('Macaco', 'Ele leva sua carta para quem está atrás.', 'ruim', '🐒'),
  vulcao: item('Vulcão', 'Mire e lance uma bola de fogo!', 'vulcao', '🌋'),
  evento: item('Surpresa', 'Algo acontece com todo mundo!', 'neutro', '❓'),
};

export const CATALOGO_CARTAS: Readonly<Record<TipoCarta, ItemCatalogo>> = {
  botas: item('Botas', 'Ande 3 casas antes de lançar o dado.', 'bom', '🥾'),
  dadoDuplo: item('Dado duplo', 'Lance dois dados nesta vez.', 'bom', '🎲'),
  dadoEscolhido: item('Dado escolhido', 'Você escolhe o número do dado.', 'bom', '☝️'),
  troca: item('Troca', 'Troque de lugar com outro explorador.', 'bom', '🔄'),
  ima: item('Ímã', 'Puxe alguém 4 casas para trás.', 'bom', '🧲'),
  banana: item('Casca de banana', 'Quem parar nela escorrega.', 'bom', '🍌'),
  bolaDeFogo: item('Bola de fogo', 'Mire e jogue: quem for atingido recua.', 'vulcao', '🔥'),
  nemVem: item('Nem vem!', 'Guarde: ela defende você de um ataque.', 'bom', '✋'),
};

export const CATALOGO_EVENTOS: Readonly<Record<EventoGeral, ItemCatalogo>> = {
  terremoto: item('Terremoto', 'O chão treme: todos voltam 2 casas.', 'ruim', '💥'),
  chuvaDeCartas: item('Chuva de cartas', 'Caem cartas para todo mundo.', 'bom', '🃏'),
  vento: item('Vento a favor', 'Ventania boa: todos avançam 2 casas.', 'bom', '💨'),
  erupcao: item('Erupção', 'O vulcão solta três bolas de fogo!', 'vulcao', '🌋'),
};
