/** Leitura e validação do `?config=`: a URL é entrada não confiável. */
import {
  AJUDAS, APARENCIA_PADRAO, BLUSAS, CHAPEUS, CORES, CORPOS, PARTES_DE_BAIXO, REGRAS_PADRAO,
  type Ajudas, type Aparencia, type ConfigPartida, type Cor, type Nivel, type Participante, type Regras,
} from '../shared/config';

export interface ConfigLida {
  config: ConfigPartida;
  /** true quando veio uma configuração inválida e o padrão foi usado. */
  recusada: boolean;
}

const TAMANHO_MAXIMO = 4000;
const NIVEIS: readonly Nivel[] = ['facil', 'medio', 'dificil'];
export const NOMES_DAS_CORES: Readonly<Record<Cor, string>> = {
  vermelho: 'Vermelho',
  verde: 'Verde',
  amarelo: 'Amarelo',
  azul: 'Azul',
};

function configPadrao(): ConfigPartida {
  return {
    participantes: CORES.map((cor, i): Participante =>
      i === 0
        ? { cor, nome: 'Jogador', avatar: '🙂', tipo: 'humano' }
        : { cor, nome: NOMES_DAS_CORES[cor], avatar: '🤖', tipo: 'maquina', nivel: 'medio' },
    ),
    regras: { ...REGRAS_PADRAO.aventura },
  };
}

type Objeto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Corta por caracteres completos, para não partir emojis ao meio. */
const aparar = (v: unknown, maximo: number) =>
  typeof v === 'string' ? Array.from(v.trim()).slice(0, maximo).join('') : '';

const PECAS = { corpo: CORPOS, chapeu: CHAPEUS, blusa: BLUSAS, baixo: PARTES_DE_BAIXO } as const;

/** Roupa inválida ou incompleta não derruba a partida: vira a padrão. */
function lerAparencia(v: unknown): Aparencia {
  const pecas = Object.entries(PECAS);
  if (!ehObjeto(v) || !pecas.every(([peca, opcoes]) => (opcoes as readonly unknown[]).includes(v[peca]))) {
    return { ...APARENCIA_PADRAO };
  }
  return Object.fromEntries(pecas.map(([peca]) => [peca, v[peca]])) as unknown as Aparencia;
}

function lerParticipante(v: unknown): Participante | null {
  if (!ehObjeto(v)) return null;
  const cor = CORES.find((c) => c === v.cor);
  const tipo = v.tipo === 'humano' || v.tipo === 'maquina' ? v.tipo : null;
  if (!cor || !tipo) return null;
  const participante: Participante = {
    cor,
    nome: aparar(v.nome, 14) || NOMES_DAS_CORES[cor],
    avatar: aparar(v.avatar, 24),
    tipo,
  };
  if (tipo === 'maquina') participante.nivel = NIVEIS.find((n) => n === v.nivel) ?? 'medio';
  participante.aparencia = lerAparencia(v.aparencia);
  return participante;
}

function lerRegras(v: unknown): Regras | null {
  if (!ehObjeto(v) || (v.modo !== 'aventura' && v.modo !== 'rapido')) return null;
  const regras: Regras = { ...REGRAS_PADRAO[v.modo] };
  for (const chave of Object.keys(AJUDAS.familia) as (keyof Ajudas)[]) {
    const valor = v[chave];
    if (typeof valor === 'boolean') regras[chave] = valor;
  }
  return regras;
}

export function validarConfig(v: unknown): ConfigPartida | null {
  if (!ehObjeto(v) || !Array.isArray(v.participantes)) return null;
  if (v.participantes.length < 2 || v.participantes.length > 4) return null;
  const participantes = v.participantes.map(lerParticipante);
  const regras = lerRegras(v.regras);
  if (!regras || !participantes.every((p): p is Participante => p !== null)) return null;
  if (new Set(participantes.map((p) => p.cor)).size !== participantes.length) return null;
  if (!participantes.some((p) => p.tipo === 'humano')) return null;
  const config: ConfigPartida = { participantes, regras };
  if (Number.isSafeInteger(v.semente)) config.semente = v.semente as number;
  return config;
}

/** `busca` é a parte da URL a partir de `?` (location.search). */
export function lerConfig(busca: string): ConfigLida {
  const texto = new URLSearchParams(busca).get('config');
  if (texto === null) return { config: configPadrao(), recusada: false };
  if (texto.length <= TAMANHO_MAXIMO) {
    try {
      const config = validarConfig(JSON.parse(texto));
      if (config) return { config, recusada: false };
    } catch {
      // JSON inválido: cai no padrão
    }
  }
  return { config: configPadrao(), recusada: true };
}
