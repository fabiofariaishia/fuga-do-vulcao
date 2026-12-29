/** O efeito da casa em que a jogada termina. */
import { comprar } from './cartas';
import { miraPara } from './bola';
import { casasAFrente, inteiro, tipoAtual, ultimo, vencer, vivos, type Contexto } from './contexto';
import { bolaDeFogo, conferirLava, defendeu, derrubar, mover, recuar, trilhaDeVolta } from './movimento';
import { MAX_CARTAS, type EventoGeral, type JogadorEstado, type TipoCasa } from './tipos';
import { BARCO, CASAS, CIPO } from './trilha';

export const MAX_EFEITOS = 3;
export const SALTO_DA_CATAPULTA = 5;
export const RECUO_BURACO = 4;
export const RECUO_BANANA = 2;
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
function efeitoDaCasa(c: Contexto, casa: number, quebradas: number[]): TipoCasa {
  if (quebradas.includes(casa)) return 'comum';
  const tipo = tipoAtual(c.e, casa);
  // o primeiro a pisar passa
  return tipo === 'desmorona' ? 'comum' : tipo;
}

/** Resolve a casa final. Devolve `true` quando o jogador joga de novo. */
export function pousar(c: Contexto, j: JogadorEstado, quebradas: number[]): boolean {
  for (let efeitos = 0; efeitos < MAX_EFEITOS; efeitos++) {
    const casa = j.casa;
    if (c.e.bananas.includes(casa)) {
      c.e.bananas = c.e.bananas.filter((b) => b !== casa);
      c.eventos.push({ tipo: 'banana', casa, posta: false });
      if (!defendeu(c, j, false)) {
        recuar(c, j, RECUO_BANANA, 'banana', true);
        conferirLava(c);
        return false;
      }
    }
    const tipo = efeitoDaCasa(c, casa, quebradas);
    if (tipo === 'comum' || tipo === 'inicio' || tipo === 'barco') return false;
    c.eventos.push({ tipo: 'caiu', cor: j.cor, casa, efeito: tipo });
    if (tipo !== 'catapulta' && tipo !== 'cipo') {
      const deNovo = efeito(c, j, tipo);
      conferirLava(c);
      return deNovo;
    }

    const salto = tipo === 'cipo' ? [CIPO[casa]!] : adiante(casa, SALTO_DA_CATAPULTA);
    if (tipo === 'catapulta' && salto.length < SALTO_DA_CATAPULTA && !c.e.regras.chegadaLivre) {
      c.eventos.push({ tipo: 'passouDoBarco', cor: j.cor });
      return false;
    }
    const destino = salto.at(-1)!;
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
      if (trilhaDeVolta(j.casa, 1).length > 0 && !defendeu(c, j, false)) recuar(c, j, RECUO_BURACO, 'buraco');
      break;
    case 'areiaMovedica':
      if (!defendeu(c, j, false)) {
        j.preso = true;
        j.tentativas = 0;
        c.eventos.push({ tipo: 'ficouPreso', cor: j.cor });
      }
      break;
    case 'redemoinho':
      redemoinho(c, j);
      break;
    case 'macaco':
      macaco(c, j);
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

function redemoinho(c: Contexto, j: JogadorEstado): void {
  const outro = ultimo(c.e);
  if (outro === j || defendeu(c, j, false)) return;
  const [minha, dele] = [j.casa, outro.casa];
  if (c.e.regras.castigosLeves && casasAFrente(j, outro) > RECUO_MAXIMO_LEVE + 1e-9) {
    recuar(c, j, RECUO_MAXIMO_LEVE, 'redemoinho');
  } else mover(c, j, [dele], 'redemoinho', false);
  mover(c, outro, [minha], 'redemoinho', false);
}

function macaco(c: Contexto, j: JogadorEstado): void {
  const quem = ultimo(c.e);
  if (quem === j || j.cartas.length === 0 || defendeu(c, j, false)) return;
  const [carta] = j.cartas.splice(inteiro(c, j.cartas.length), 1);
  const cabe = quem.cartas.length < MAX_CARTAS;
  if (cabe) quem.cartas.push(carta!);
  c.eventos.push({ tipo: 'perdeuCarta', cor: j.cor, carta: carta!, para: cabe ? quem.cor : null });
}

function eventoGeral(c: Contexto, evento: EventoGeral): void {
  c.eventos.push({ tipo: 'eventoGeral', evento });
  if (evento === 'erupcao') {
    for (let i = 0; i < 3 && c.e.fase !== 'fim'; i++) {
      const alvos = vivos(c.e);
      const { angulo, forca } = miraPara(CASAS[alvos[inteiro(c, alvos.length)]!.casa]!);
      bolaDeFogo(c, null, angulo, forca);
    }
    return;
  }
  for (const j of vivos(c.e)) {
    if (evento === 'chuvaDeCartas') comprar(c, j);
    // o vento não leva ninguém até o barco
    else if (evento === 'vento') mover(c, j, adiante(j.casa, AVANCO_VENTO).filter((id) => id !== BARCO), 'vento', true);
    else recuar(c, j, RECUO_TERREMOTO, 'terremoto', true); // nada defende do terremoto
  }
}
