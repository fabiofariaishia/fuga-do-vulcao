/** O efeito da casa em que a jogada termina. */
import { comprar } from './cartas';
import { acaso, casasAFrente, inteiro, vencer, vivos, type Contexto } from './contexto';
import { bolaDeFogo, defendeu, derrubar, marcarAtaque, mover, recuar, trilhaDeVolta } from './movimento';
import type { EventoGeral, JogadorEstado, TipoCasa } from './tipos';
import { BARCO, CASAS, CIPO } from './trilha';

export const MAX_EFEITOS = 3;
export const SALTO_DA_CATAPULTA = 5;
export const RECUO_BURACO = 4;
export const RECUO_BANANA = 3;
export const RECUO_TERREMOTO = 2;
export const AVANCO_VENTO = 2;
/** Com `castigosLeves`, ninguém volta mais do que isto. */
export const RECUO_MAXIMO_LEVE = 4;
const EVENTOS: readonly EventoGeral[] = ['terremoto', 'chuvaDeCartas', 'vento', 'erupcao'];

/** Até `n` casas pelo caminho principal. */
function adiante(casa: number, n: number): number[] {
  const caminho: number[] = [];
  for (let atual = casa; caminho.length < n && CASAS[atual]!.proximas.length > 0; ) {
    caminho.push((atual = CASAS[atual]!.proximas[0]!));
  }
  return caminho;
}

/** Casa que desmoronou nesta mesma caminhada ainda não faz nada. */
export function tipoEfetivo(c: Contexto, casa: number, quebradas: number[]): TipoCasa {
  const { tipo } = CASAS[casa]!;
  if (tipo !== 'desmorona') return tipo;
  return c.e.desmoronadas.includes(casa) && !quebradas.includes(casa) ? 'buraco' : 'comum';
}

/** Resolve a casa final. Devolve `true` quando o jogador joga de novo. */
export function pousar(c: Contexto, j: JogadorEstado, quebradas: number[]): boolean {
  for (let efeitos = 0; efeitos < MAX_EFEITOS; efeitos++) {
    const casa = j.casa;
    if (c.e.bananas.includes(casa)) {
      c.e.bananas = c.e.bananas.filter((b) => b !== casa);
      c.eventos.push({ tipo: 'banana', casa, posta: false });
      if (!defendeu(c, j, true)) {
        recuar(c, j, RECUO_BANANA, 'banana', true);
        marcarAtaque(c, j);
        return false;
      }
    }
    const tipo = tipoEfetivo(c, casa, quebradas);
    if (tipo === 'comum' || tipo === 'inicio' || tipo === 'barco') return false;
    c.eventos.push({ tipo: 'caiu', cor: j.cor, casa, efeito: tipo });
    if (tipo !== 'catapulta' && tipo !== 'cipo') return efeito(c, j, tipo);

    let destino = tipo === 'cipo' ? CIPO[casa]! : (adiante(casa, SALTO_DA_CATAPULTA).at(-1) ?? casa);
    if (destino === BARCO && !c.e.regras.chegadaLivre && BARCO - casa !== SALTO_DA_CATAPULTA) destino = BARCO - 1;
    mover(c, j, [destino], tipo, false);
    if (destino === BARCO) {
      vencer(c, j);
      return false;
    }
    const antes = c.e.desmoronadas.length;
    derrubar(c, [destino]);
    quebradas = c.e.desmoronadas.slice(antes);
  }
  return false;
}

function efeito(c: Contexto, j: JogadorEstado, tipo: TipoCasa): boolean {
  const outros = vivos(c.e).filter((o) => o !== j);
  switch (tipo) {
    case 'jogaDeNovo':
      c.eventos.push({ tipo: 'jogaDeNovo', cor: j.cor });
      return true;
    case 'dadoDourado':
      j.dadoDourado = true;
      c.eventos.push({ tipo: 'ganhouDadoDourado', cor: j.cor });
      break;
    case 'escudo':
      j.escudo = true;
      c.eventos.push({ tipo: 'ganhouEscudo', cor: j.cor });
      break;
    case 'bau':
      comprar(c, j);
      break;
    case 'buraco':
      if (trilhaDeVolta(c, j.casa, 1).length > 0 && !defendeu(c, j, false)) recuar(c, j, RECUO_BURACO, 'buraco');
      break;
    case 'areiaMovedica':
      if (!defendeu(c, j, false)) {
        j.preso = true;
        j.tentativas = 0;
        c.eventos.push({ tipo: 'ficouPreso', cor: j.cor });
      }
      break;
    case 'redemoinho':
      redemoinho(c, j, outros);
      break;
    case 'macaco':
      macaco(c, j, outros);
      break;
    case 'vulcao':
      Object.assign(c.e, { fase: 'mirar', depoisDaMira: 'passar' });
      c.eventos.push({ tipo: 'vaiMirar', cor: j.cor });
      break;
    case 'evento':
      eventoGeral(c, EVENTOS[inteiro(c, EVENTOS.length)]!);
      break;
  }
  return false;
}

/** O mais atrasado entre os que estão atrás de `j`. */
function ultimoAtras(j: JogadorEstado, outros: JogadorEstado[]): JogadorEstado | undefined {
  return outros.filter((o) => casasAFrente(j, o) > 1e-9).sort((a, b) => casasAFrente(a, b))[0];
}

function redemoinho(c: Contexto, j: JogadorEstado, outros: JogadorEstado[]): void {
  const ultimo = ultimoAtras(j, outros);
  if (!ultimo || defendeu(c, j, false)) return;
  if (c.e.regras.castigosLeves && casasAFrente(j, ultimo) > RECUO_MAXIMO_LEVE + 1e-9) {
    recuar(c, j, RECUO_MAXIMO_LEVE, 'redemoinho');
    return;
  }
  const [minha, dele] = [j.casa, ultimo.casa];
  mover(c, j, [dele], 'redemoinho', false);
  mover(c, ultimo, [minha], 'redemoinho', false);
}

function macaco(c: Contexto, j: JogadorEstado, outros: JogadorEstado[]): void {
  if (j.cartas.length === 0 || defendeu(c, j, false)) return;
  const [carta] = j.cartas.splice(Math.floor(acaso(c) * j.cartas.length), 1);
  const quem = ultimoAtras(j, outros.filter((o) => o.cartas.length < 3));
  if (quem) quem.cartas.push(carta!);
  c.eventos.push({ tipo: 'perdeuCarta', cor: j.cor, carta: carta!, para: quem?.cor ?? null });
}

function eventoGeral(c: Contexto, evento: EventoGeral): void {
  c.eventos.push({ tipo: 'eventoGeral', evento });
  if (evento === 'erupcao') {
    for (let i = 0; i < 3; i++) bolaDeFogo(c, null, inteiro(c, 360), inteiro(c, 101));
    return;
  }
  for (const j of vivos(c.e)) {
    if (evento === 'chuvaDeCartas') comprar(c, j);
    // o vento não leva ninguém até o barco
    else if (evento === 'vento') mover(c, j, adiante(j.casa, AVANCO_VENTO).filter((id) => id !== BARCO), 'vento', true);
    else if (trilhaDeVolta(c, j.casa, 1).length > 0 && !defendeu(c, j, false)) {
      recuar(c, j, RECUO_TERREMOTO, 'terremoto', true);
    }
  }
}
