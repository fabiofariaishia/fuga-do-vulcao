import { AJUDAS, CORES, REGRAS_PADRAO, type Ajudas, type Aparencia, type Cor, type Regras } from '../shared/config';
import type { Deposito, Jogador } from './armazenamento';
import { lerAparencia } from './aparencia';
import { limparNome, type Assento, type Rascunho } from './partida-config';

export const CHAVE_MONTAGEM = 'fugavulcao.montagem';

export function salvarMontagem(deposito: Deposito, rascunho: Rascunho): boolean {
  try {
    deposito.setItem(CHAVE_MONTAGEM, JSON.stringify(rascunho));
    return true;
  } catch {
    return false;
  }
}

const comoObjeto = (valor: unknown): Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor) ? (valor as Record<string, unknown>) : {};

function lerRegras(valor: unknown): Regras {
  const bruto = comoObjeto(valor);
  const regras = { ...REGRAS_PADRAO[bruto.modo === 'rapido' ? 'rapido' : 'aventura'] };
  for (const chave of Object.keys(AJUDAS.familia) as (keyof Ajudas)[]) {
    const lido = bruto[chave];
    if (typeof lido === 'boolean') regras[chave] = lido;
  }
  return regras;
}

/** Última montagem usada. Devolve undefined se não houver uma que ainda dê partida. */
export function lerMontagem(deposito: Deposito, jogadores: readonly Jogador[]): Rascunho | undefined {
  let bruto: Record<string, unknown>;
  try {
    bruto = comoObjeto(JSON.parse(deposito.getItem(CHAVE_MONTAGEM) ?? 'null'));
  } catch {
    return undefined;
  }
  const salvos = comoObjeto(bruto.assentos);
  const digitados = comoObjeto(bruto.nomes);
  const assentos = {} as Record<Cor, Assento>;
  const nomes: Partial<Record<Cor, string>> = {};
  const roupas = comoObjeto(bruto.aparencias);
  const aparencias: Partial<Record<Cor, Aparencia>> = {};
  const sentados = new Set<string>();
  for (const cor of CORES) {
    const { tipo, jogadorId, nivel } = comoObjeto(salvos[cor]);
    const digitado = digitados[cor];
    let nome = typeof digitado === 'string' ? limparNome(digitado) : '';
    if (tipo === 'maquina') {
      assentos[cor] = { tipo, nivel: (['facil', 'medio', 'dificil'] as const).find((n) => n === nivel) ?? 'medio' };
    } else if (tipo === 'humano') {
      const jogador = jogadores.find((j) => j.id === jogadorId && !sentados.has(j.id));
      if (jogador) sentados.add(jogador.id);
      // Cadastrado que sumiu vira pessoa com o campo vazio.
      else if (typeof jogadorId === 'string' && !jogadores.some((j) => j.id === jogadorId)) nome = '';
      assentos[cor] = { tipo, jogadorId: jogador?.id ?? null };
    } else {
      assentos[cor] = { tipo: 'vazio' };
    }
    if (nome) nomes[cor] = nome;
    if (roupas[cor] !== undefined) aparencias[cor] = lerAparencia(roupas[cor]);
  }
  const tipos = CORES.map((c) => assentos[c].tipo);
  if (tipos.filter((t) => t !== 'vazio').length < 2 || !tipos.includes('humano')) return undefined;
  return { assentos, regras: lerRegras(bruto.regras), nomes, aparencias };
}
