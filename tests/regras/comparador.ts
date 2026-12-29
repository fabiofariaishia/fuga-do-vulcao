/** Compara o que o motor devolveu com o que o oráculo prevê e descreve a primeira divergência. */
import type { Cor } from '../../src/shared/config';
import type { Acao, EstadoJogo, Evento, Motivo, Resultado } from '../../src/engine/tipos';
import { prever } from './oraculo';

export interface Contexto { semente: number; passo: number }

/** Movimentos casa a casa, em que o caminho informado é conferido. */
const POR_CASAS: readonly Motivo[] = [
  'dado', 'botas', 'catapulta', 'buraco', 'banana', 'ima', 'bolaDeFogo', 'vento', 'terremoto',
];

const numero = (n: number) => Math.round(n * 1e6) / 1e6;
const texto = (v: unknown) => JSON.stringify(v, (_c, x) =>
  typeof x === 'number' ? numero(x)
    : x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x);

function chave(ev: Evento): string {
  switch (ev.tipo) {
    case 'moveu': return `moveu ${ev.cor} de ${ev.de} para ${ev.para} (${ev.motivo})`;
    case 'passouVez': return 'passouVez';
    case 'bolaDeFogo': return `bolaDeFogo ${texto({ ...ev, tipo: undefined, atingidos: undefined })}`;
    default: {
      const { tipo, ...resto } = ev;
      return `${tipo} ${texto(resto)}`;
    }
  }
}

/** Tira o que o texto das regras deixa livre. */
function relevantes(eventos: readonly Evento[], antes: EstadoJogo, acao: Acao, esperado: EstadoJogo): Evento[] {
  const ator = antes.jogadores[antes.vez]!.cor;
  const carta = acao.tipo === 'usarCarta' ? antes.jogadores[antes.vez]!.cartas[acao.indice] : undefined;
  const defendidos = new Set(eventos.flatMap((e) => (e.tipo === 'defendeu' && e.com === 'nemVem' ? [e.cor] : [])));
  return eventos.filter((ev) => {
    switch (ev.tipo) {
      case 'perdeuVez': return false;
      // Quando a lava pega todos juntos, anunciar o vencedor como eliminado é livre.
      case 'eliminado': return ev.cor !== esperado.vencedor;
      // Quem para nela não sofre nada: anunciar ou não a chegada é livre.
      case 'caiu': return ev.efeito !== 'desmorona';
      case 'moveu': return ev.de !== ev.para;
      case 'soltou': return acao.tipo === 'rolar' && ev.cor === ator;
      case 'ganhouDadoDourado': return carta !== 'dadoDuplo';
      case 'usouCarta': return ev.carta !== 'nemVem';
      case 'perdeuCarta': return !(ev.carta === 'nemVem' && ev.para === null && defendidos.has(ev.cor));
      // Quem saiu ou quando o jogo acaba, anunciar a passagem é livre.
      case 'passouVez': return !esperado.jogadores[antes.vez]!.eliminado && esperado.fase !== 'fim';
      default: return true;
    }
  });
}

function diferencasDeEventos(esperados: Evento[], vieram: Evento[], acao: Acao): string[] {
  const erros: string[] = [];
  const sobra = vieram.map(chave);
  for (const k of esperados.map(chave)) {
    const i = sobra.indexOf(k);
    if (i < 0) erros.push(`faltou o evento ${k}`);
    else sobra.splice(i, 1);
  }
  erros.push(...sobra.map((k) => `sobrou o evento ${k}`));
  if (erros.length > 0) return erros;

  if (acao.tipo === 'rolar' && vieram[0]?.tipo !== 'rolou') erros.push('o primeiro evento deveria ser rolou');
  const vitoria = vieram.findIndex((e) => e.tipo === 'venceu');
  if (vitoria >= 0 && vitoria !== vieram.length - 1) erros.push('há eventos depois de venceu');

  type Moveu = Extract<Evento, { tipo: 'moveu' }>;
  const moveu = (l: Evento[]) => l.filter((e): e is Moveu => e.tipo === 'moveu');
  const meus = moveu(esperados);
  const deles = moveu(vieram);
  for (const cor of new Set(meus.map((m) => m.cor))) {
    const a = meus.filter((m) => m.cor === cor);
    const b = deles.filter((m) => m.cor === cor);
    a.forEach((m, i) => {
      const outro = b[i]!;
      if (chave(m) !== chave(outro)) erros.push(`ordem dos movimentos de ${cor}: esperado ${chave(m)}, veio ${chave(outro)}`);
      else if (POR_CASAS.includes(m.motivo)
        && ![texto(m.caminho), texto([m.de, ...m.caminho]), ...(outro.andando ? [] : [texto([m.para])])]
          .includes(texto(outro.caminho))) {
        erros.push(`caminho de ${cor} (${m.motivo}): esperado ${texto(m.caminho)}, veio ${texto(outro.caminho)}`);
      }
    });
  }

  type Bola = Extract<Evento, { tipo: 'bolaDeFogo' }>;
  const bolas = (l: Evento[]) => l.filter((e): e is Bola => e.tipo === 'bolaDeFogo');
  const defendidos: Cor[] = esperados.flatMap((e) => (e.tipo === 'defendeu' ? [e.cor] : []));
  const recebidas = bolas(vieram);
  bolas(esperados).forEach((bola, i) => {
    const conjunto = (l: Cor[]) => texto([...l].sort());
    const veio = conjunto(recebidas[i]!.atingidos);
    if (veio !== conjunto(bola.atingidos) && veio !== conjunto(bola.atingidos.filter((c) => !defendidos.includes(c)))) {
      erros.push(`atingidos da bola ${i + 1}: esperado ${conjunto(bola.atingidos)}, veio ${veio}`);
    }
  });
  return erros;
}

function diferencasDeEstado(e: EstadoJogo, r: EstadoJogo, antes: EstadoJogo): string[] {
  const erros: string[] = [];
  const ver = (campo: string, esperado: unknown, veio: unknown) => {
    if (texto(esperado) !== texto(veio)) erros.push(`${campo}: esperado ${texto(esperado)}, veio ${texto(veio)}`);
  };
  const conjunto = (l: readonly unknown[]) => l.map((x) => String(x)).sort();
  const fim = e.fase === 'fim';
  ver('fase', e.fase, r.fase);
  ver('vencedor', e.vencedor, r.vencedor);
  ver('lava', e.lava, r.lava);
  ver('quantidade de jogadores', e.jogadores.length, r.jogadores.length);
  e.jogadores.forEach((j, i) => {
    const o = r.jogadores[i];
    if (!o) return;
    const nome = `jogadores[${i}] (${j.cor})`;
    ver(`${nome}.cor`, j.cor, o.cor);
    // Se todos saíram de uma vez, o vencedor também foi alcançado; a marca dele é livre.
    if (j.cor !== e.vencedor) ver(`${nome}.eliminado`, j.eliminado, o.eliminado);
    if (j.eliminado && j.cor !== e.vencedor) return;
    ver(`${nome}.casa`, j.casa, o.casa);
    if (fim) return;
    ver(`${nome}.cartas`, conjunto(j.cartas), conjunto(o.cartas));
    for (const campo of ['escudo', 'preso', 'tentativas', 'perdeVez', 'dadoDourado'] as const) {
      ver(`${nome}.${campo}`, j[campo], o[campo]);
    }
    // Na própria vez a proteção não tem efeito: o momento de desligá-la é livre.
    if (i !== e.vez) ver(`${nome}.protegido`, j.protegido, o.protegido);
  });
  if (fim) return erros;

  for (const campo of ['regras', 'vez', 'rodada', 'rodadaDaLava', 'usouCarta', 'valorEscolhido'] as const) {
    ver(campo, e[campo], r[campo]);
  }
  ver('desmoronadas', conjunto(e.desmoronadas), conjunto(r.desmoronadas));
  ver('bananas', conjunto(e.bananas), conjunto(r.bananas));
  if (e.fase === 'caminho') {
    ver('passosRestantes', e.passosRestantes, r.passosRestantes);
    ver('depoisDoCaminho', e.depoisDoCaminho, r.depoisDoCaminho);
  }
  if (e.fase === 'mirar') ver('depoisDaMira', e.depoisDaMira, r.depoisDaMira);
  if (r.dados.length > 0) ver('dados', e.dados, r.dados);
  if (r.lancamentos < antes.lancamentos) erros.push(`lancamentos diminuiu: ${antes.lancamentos} -> ${r.lancamentos}`);
  return erros;
}

/** `null` quando o motor bate com o oráculo. */
export function conferirPasso(contexto: Contexto, antes: EstadoJogo, acao: Acao, r: Resultado): string | null {
  let erros: string[];
  try {
    const esperado = prever(antes, acao, r.eventos);
    erros = [
      ...diferencasDeEventos(
        relevantes(esperado.eventos, antes, acao, esperado.estado),
        relevantes(r.eventos, antes, acao, esperado.estado), acao),
      ...diferencasDeEstado(esperado.estado, r.estado, antes),
    ];
  } catch (erro) {
    erros = [(erro as Error).message];
  }
  if (erros.length === 0) return null;
  const ator = antes.jogadores[antes.vez]!;
  return [
    `Divergência: semente ${contexto.semente}, passo ${contexto.passo}, ação ${JSON.stringify(acao)}`,
    `vez de ${ator.cor} na casa ${ator.casa}, fase ${antes.fase}, mão [${ator.cartas.join(', ')}]`,
    ...erros.map((e) => `  - ${e}`),
    `eventos do motor: ${JSON.stringify(r.eventos)}`,
    `estado anterior: ${JSON.stringify(antes)}`,
  ].join('\n');
}
