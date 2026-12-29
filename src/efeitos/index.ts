/** Sons e vibração. Falha de áudio nunca interrompe a partida. */
import { ganhoDosEfeitos } from '../musica/volume';
import type { Evento } from '../engine/tipos';
import { receita, type Camada, type NomeDoSom } from './receitas';
import { criarSaida, tocarCamadas, VOLUME_MESTRE, type Voz } from './sintese';
import type { Efeitos, Impacto, OpcoesEfeitos, Vibrar } from './tipos';

export type { Efeitos, Impacto, OpcoesEfeitos, Vibrar, ContextoDoEvento } from './tipos';

export const MAX_VOZES = 6;

/** Milissegundos para `navigator.vibrate`. */
const PADROES: Record<Impacto, number | number[]> = { leve: 20, media: 45, forte: [60, 40, 90] };

const vibrarNoNavegador: Vibrar = (impacto) => {
  navigator.vibrate?.(PADROES[impacto]);
};

// no toque, o navegador só libera o áudio no `pointerup`; no mouse, já no `pointerdown`
const GESTOS = ['pointerdown', 'pointerup', 'keydown'];

/** Voo da bola na cena, na velocidade normal. */
const VOO_DA_BOLA = 1000;

const atrasar = (camadas: Camada[], segundos: number) => camadas.map((c) => ({ ...c, inicio: c.inicio + segundos }));

function somDoEvento(evento: Evento): NomeDoSom | null {
  switch (evento.tipo) {
    case 'rolou':
      return 'dado';
    case 'moveu':
      if (evento.motivo === 'catapulta' || evento.motivo === 'cipo' || evento.motivo === 'buraco') return evento.motivo;
      return evento.motivo === 'troca' || evento.motivo === 'redemoinho' || evento.motivo === 'ima' ? 'troca' : null;
    case 'desmoronou':
      return 'buraco';
    case 'ganhouCarta':
    case 'usouCarta':
      return 'carta';
    case 'perdeuCarta':
      return evento.para ? 'macaco' : 'carta';
    case 'ganhouEscudo':
    case 'defendeu':
      return 'escudo';
    case 'ficouPreso':
    case 'continuaPreso':
      return 'areia';
    case 'soltou':
    case 'jogaDeNovo':
    case 'ganhouDadoDourado':
      return 'bom';
    case 'banana':
      // pôr a casca já soa como carta usada
      return evento.posta ? null : 'banana';
    case 'eventoGeral':
      return { terremoto: 'terremoto', vento: 'vento', chuvaDeCartas: 'carta', erupcao: 'lava' }[evento.evento] as NomeDoSom;
    case 'lavaSubiu':
      return 'lava';
    case 'eliminado':
      return 'eliminado';
    case 'venceu':
      return 'vitoria';
    default:
      return null;
  }
}

/** `voo` em segundos: a explosão vem quando a bola chega, e o assobio dura até lá. */
function bolaDeFogo(voo: number): Camada[] {
  const assobio = receita('assobio').map((c) => ({ ...c, inicio: 0.1, duracao: voo - 0.1 }));
  return [...receita('lancamento'), ...assobio, ...atrasar(receita('explosao'), voo)];
}

function camadasDoEvento(evento: Evento, duracaoMs?: number): Camada[] | null {
  if (evento.tipo === 'bolaDeFogo') return bolaDeFogo((duracaoMs ?? VOO_DA_BOLA) / 1000);
  const som = somDoEvento(evento);
  return som && receita(som, som === 'dado' ? duracaoMs : undefined);
}

export function criarEfeitos(opcoes: OpcoesEfeitos = {}): Efeitos {
  const vibrar = opcoes.vibrar ? opcoes.vibrar.bind(opcoes) : vibrarNoNavegador;
  const criarContexto = opcoes.criarContexto ?? (() => new AudioContext());
  const alvo = opcoes.alvoDeDesbloqueio ?? (typeof window === 'undefined' ? null : window);
  let ajustes = { som: true, vibracao: true, volumeEfeitos: 80 };
  let suspenso = false;
  let audio: { contexto: AudioContext; saida: GainNode } | null = null;
  const volume = () => VOLUME_MESTRE * ganhoDosEfeitos(ajustes.volumeEfeitos);
  const vozes: Voz[] = [];
  let casa = 0;

  const ignorar = () => {};

  /** Contexto pronto para uso, criado sob demanda; `null` com som desligado ou em segundo plano. */
  function ligar() {
    if (!ajustes.som || suspenso) return null;
    try {
      if (!audio || audio.contexto.state === 'closed') {
        const contexto = criarContexto();
        const saida = criarSaida(contexto);
        saida.gain.value = volume();
        audio = { contexto, saida };
      }
      if (audio.contexto.state !== 'running') audio.contexto.resume().catch(ignorar);
      return audio;
    } catch {
      return null;
    }
  }

  /** `noGesto`: o pedido vem de um toque, então o contexto está sendo liberado agora. */
  function tocar(camadas: () => Camada[], noGesto = false): void {
    const pronto = ligar();
    // com o contexto parado, os sons ficariam na fila e sairiam todos juntos depois
    if (!pronto || (!noGesto && pronto.contexto.state !== 'running')) return;
    try {
      while (vozes.length >= MAX_VOZES) vozes.shift()!.parar();
      const voz: Voz = tocarCamadas(pronto.contexto, pronto.saida, camadas(), () => {
        const i = vozes.indexOf(voz);
        if (i >= 0) vozes.splice(i, 1);
      });
      vozes.push(voz);
    } catch {
      // sem som, a partida segue
    }
  }

  function calar(): void {
    for (const voz of vozes.splice(0)) {
      try {
        voz.parar();
      } catch {
        // voz já encerrada
      }
    }
  }

  function tremer(impacto: Impacto): void {
    if (!ajustes.vibracao || suspenso) return;
    try {
      void Promise.resolve(vibrar(impacto)).catch(ignorar);
    } catch {
      // aparelho sem vibração
    }
  }

  for (const gesto of GESTOS) alvo?.addEventListener(gesto, ligar, { capture: true, passive: true });

  return {
    definir(novos) {
      const antes = ajustes.volumeEfeitos;
      ajustes = { som: novos.som, vibracao: novos.vibracao, volumeEfeitos: novos.volumeEfeitos ?? antes };
      if (audio && ajustes.volumeEfeitos !== antes) audio.saida.gain.setTargetAtTime(volume(), audio.contexto.currentTime, 0.05);
      if (!ajustes.som) calar();
    },
    evento(evento, { humano, duracaoMs }) {
      // o passo recomeça grave a cada lançamento ou movimento
      if (evento.tipo === 'rolou' || evento.tipo === 'moveu') casa = 0;
      const camadas = camadasDoEvento(evento, duracaoMs);
      if (camadas) tocar(() => camadas);
      if (!humano) return;
      if (evento.tipo === 'bolaDeFogo' && evento.atingidos.length) tremer('media');
      else if (evento.tipo === 'venceu') tremer('forte');
    },
    mira(forca) {
      tocar(() => receita('mira', forca));
    },
    passo() {
      const atual = casa++;
      tocar(() => receita('passo', atual));
    },
    toque() {
      tocar(() => receita('toque'), true);
    },
    suaVez() {
      casa = 0;
      tocar(() => receita('suaVez'));
      tremer('leve');
    },
    suspender() {
      suspenso = true;
      calar();
      try {
        audio?.contexto.suspend().catch(ignorar);
      } catch {
        // contexto já fechado
      }
    },
    retomar() {
      suspenso = false;
      if (audio) ligar();
    },
  };
}
