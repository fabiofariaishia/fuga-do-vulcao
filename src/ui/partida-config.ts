import { AJUDAS, APARENCIA_PADRAO, CORES, REGRAS_PADRAO, type Ajudas, type Aparencia, type ConfigPartida, type Cor, type Estilo, type Modo, type Participante, type Nivel, type Regras } from '../shared/config';
import { MAX_NOME, type Jogador } from './armazenamento';
import { aparenciasDosRobos } from './aparencia';
import { SIMBOLO_COR } from './cores';

export type Assento =
  | { tipo: 'vazio' }
  | { tipo: 'humano'; jogadorId: string | null }
  | { tipo: 'maquina'; nivel: Nivel };

/** O que o usuário está montando na tela "Nova partida". Um assento por cor. */
export interface Rascunho {
  assentos: Record<Cor, Assento>;
  regras: Regras;
  /** Nome digitado por assento. Fica na cor, mesmo que o assento mude de ocupante e volte. */
  nomes?: Partial<Record<Cor, string>>;
  /** Boneco de quem só digita o nome. Cadastrado usa o do cadastro. */
  aparencias?: Partial<Record<Cor, Aparencia>>;
}

/** Tira quebras, controles e espaços sobrando e corta no limite, sem partir emoji. */
export function limparNome(texto: string): string {
  const limpo = texto.replace(/\s+/g, ' ').replace(/\p{Cc}/gu, '').trim();
  return cortar(limpo, MAX_NOME);
}

const cortar = (texto: string, maximo: number) => Array.from(texto).slice(0, maximo).join('').trim();

/** Nomes repetidos ganham o símbolo da cor, ainda dentro do limite que a partida aceita. */
function distinguirRepetidos(participantes: readonly Participante[]): Participante[] {
  const chave = (p: Participante) => p.nome.toLocaleLowerCase('pt-BR');
  return participantes.map((p) =>
    participantes.some((outro) => outro !== p && chave(outro) === chave(p))
      ? { ...p, nome: `${cortar(p.nome, MAX_NOME - 2)} ${SIMBOLO_COR[p.cor]}` }
      : p,
  );
}

const VAZIO: Assento = { tipo: 'vazio' };
export const AVATAR_MAQUINA = '🤖';
export const AVATAR_CONVIDADO = '🙂';

export function nomeDaMaquina(cor: Cor): string {
  return `Robô ${cor.charAt(0).toUpperCase()}${cor.slice(1)}`;
}

/** O boneco de cada lugar, como aparece no cartão e como vai para o jogo. */
export function aparenciasDoRascunho(rascunho: Rascunho, jogadores: readonly Jogador[]): Record<Cor, Aparencia> {
  const todas = Object.fromEntries(CORES.map((c) => [c, { ...APARENCIA_PADRAO }])) as Record<Cor, Aparencia>;
  const pessoas: Aparencia[] = [];
  for (const cor of CORES) {
    const a = rascunho.assentos[cor];
    if (a.tipo !== 'humano') continue;
    const cadastrado = jogadores.find((j) => j.id === a.jogadorId);
    todas[cor] = { ...(cadastrado?.aparencia ?? rascunho.aparencias?.[cor] ?? APARENCIA_PADRAO) };
    pessoas.push(todas[cor]);
  }
  const robos = CORES.filter((c) => rascunho.assentos[c].tipo === 'maquina');
  aparenciasDosRobos(robos.length, pessoas).forEach((roupa, i) => (todas[robos[i]!] = roupa));
  return todas;
}

export type Montagem = { ok: true; config: ConfigPartida } | { ok: false; erros: string[] };

export function montarConfig(rascunho: Rascunho, jogadores: readonly Jogador[]): Montagem {
  const ocupados = CORES.flatMap((cor) => {
    const assento = rascunho.assentos[cor];
    return assento.tipo === 'vazio' ? [] : [{ cor, assento }];
  });
  const erros: string[] = [];
  const humanos = ocupados.filter((o) => o.assento.tipo === 'humano').length;
  if (ocupados.length < 2) erros.push('Escolha pelo menos 2 participantes.');
  if (humanos === 0) erros.push('É preciso pelo menos 1 jogador humano.');

  const roupas = aparenciasDoRascunho(rascunho, jogadores);
  const digitado = (cor: Cor) => limparNome(rascunho.nomes?.[cor] ?? '');
  const semNome = ocupados.filter((o) => o.assento.tipo === 'humano' && o.assento.jogadorId === null && !digitado(o.cor)).length;
  const usados = new Set<string>();
  let convidado = 0;
  const participantes: Participante[] = [];
  for (const { cor, assento } of ocupados) {
    if (assento.tipo === 'maquina') {
      participantes.push({ cor, nome: nomeDaMaquina(cor), avatar: AVATAR_MAQUINA, tipo: 'maquina', nivel: assento.nivel, aparencia: roupas[cor] });
    } else if (assento.jogadorId === null) {
      let nome = digitado(cor);
      if (!nome) {
        convidado += 1;
        nome = semNome > 1 ? `Convidado ${convidado}` : 'Convidado';
      }
      participantes.push({ cor, nome, avatar: AVATAR_CONVIDADO, tipo: 'humano', aparencia: roupas[cor] });
    } else {
      const jogador = jogadores.find((j) => j.id === assento.jogadorId);
      if (!jogador) {
        erros.push('Um jogador escolhido não existe mais.');
        continue;
      }
      if (usados.has(jogador.id)) erros.push(`${jogador.nome} está em duas cores.`);
      usados.add(jogador.id);
      participantes.push({ cor, nome: jogador.nome, avatar: jogador.avatar, tipo: 'humano', aparencia: roupas[cor] });
    }
  }
  if (erros.length > 0) return { ok: false, erros };
  return { ok: true, config: { participantes: distinguirRepetidos(participantes), regras: { ...rascunho.regras } } };
}

const oposta = (cor: Cor): Cor => CORES[(CORES.indexOf(cor) + 2) % 4]!;

/** Senta `humanos` e `maquinas` nas cores, respeitando quem já estava e a cor preferida. */
export function distribuirAssentos(
  humanos: number,
  maquinas: number,
  jogadores: readonly Jogador[],
  anterior?: Record<Cor, Assento>,
): Record<Cor, Assento> {
  const totalHumanos = Math.min(4, Math.max(1, humanos));
  const totalMaquinas = Math.min(4 - totalHumanos, Math.max(totalHumanos === 1 ? 1 : 0, maquinas));
  const assentos: Record<Cor, Assento> = { vermelho: VAZIO, verde: VAZIO, amarelo: VAZIO, azul: VAZIO };
  const ocupadas = () => CORES.filter((c) => assentos[c].tipo !== 'vazio');
  /** Cor livre para o próximo: a preferida, senão de frente para quem está sozinho. */
  const livre = (preferida?: Cor): Cor => {
    const postas = ocupadas();
    const candidatas = [preferida, postas.length === 1 ? oposta(postas[0]!) : undefined, ...CORES];
    return candidatas.find((c): c is Cor => c !== undefined && assentos[c].tipo === 'vazio')!;
  };
  const manter = (tipo: 'humano' | 'maquina', limite: number): number => {
    const frente = ocupadas()[0];
    const candidatas = CORES.filter((c) => anterior?.[c].tipo === tipo && assentos[c].tipo === 'vazio');
    if (frente) candidatas.sort((a, b) => Number(b === oposta(frente)) - Number(a === oposta(frente)));
    const mantidas = candidatas.slice(0, limite);
    for (const cor of mantidas) assentos[cor] = anterior![cor];
    return limite - mantidas.length;
  };

  let faltamHumanos = manter('humano', totalHumanos);
  for (; faltamHumanos > 0; faltamHumanos -= 1) {
    const sentados = new Set(CORES.map((c) => { const a = assentos[c]; return a.tipo === 'humano' ? a.jogadorId : null; }));
    const jogador = jogadores.find((j) => !sentados.has(j.id));
    assentos[livre(jogador?.corPreferida)] = { tipo: 'humano', jogadorId: jogador?.id ?? null };
  }
  let faltamMaquinas = manter('maquina', totalMaquinas);
  for (; faltamMaquinas > 0; faltamMaquinas -= 1) assentos[livre()] = { tipo: 'maquina', nivel: 'medio' };
  return assentos;
}

export function contar(assentos: Record<Cor, Assento>): { humanos: number; maquinas: number } {
  const tipos = CORES.map((c) => assentos[c].tipo);
  return { humanos: tipos.filter((t) => t === 'humano').length, maquinas: tipos.filter((t) => t === 'maquina').length };
}

/** Pacote pronto que bate com as seis ajudas; `null` é "Personalizado". */
export function estiloDe(regras: Regras): Estilo | null {
  return (Object.keys(AJUDAS) as Estilo[]).find((estilo) =>
    (Object.keys(AJUDAS[estilo]) as (keyof Ajudas)[]).every((chave) => regras[chave] === AJUDAS[estilo][chave])) ?? null;
}

export const comEstilo = (regras: Regras, estilo: Estilo): Regras => ({ ...AJUDAS[estilo], modo: regras.modo });
export const comModo = (regras: Regras, modo: Modo): Regras => ({ ...regras, modo });

/** Regras de partida nova no modo escolhido (estilo Família). */
export function regrasDoModo(modo: Modo): Regras {
  return { ...REGRAS_PADRAO[modo] };
}
