import { AJUDAS, CORES, urlDaPartida, type Ajudas, type Aparencia, type Cor, type Estilo, type Modo, type Nivel } from '../../shared/config';
import { lerPartida } from '../../shared/retomada';
import { abrirEditorDeBoneco } from '../componentes/editor-boneco';
import { escolhaDeMusica } from '../componentes/escolha-musica';
import { interruptor, segmentos } from '../componentes/controles';
import { abrirDialogo, confirmar } from '../componentes/dialogo';
import { MAX_NOME } from '../armazenamento';
import { guardarJogadores, guardarMontagem, jogadoresSalvos, montagemSalva, type Tela } from '../contexto';
import { NOME_COR, SIMBOLO_COR } from '../cores';
import { desenho, h } from '../dom';
import { exploradorSVG, ICONES } from '../desenhos';
import {
  aparenciasDoRascunho, AVATAR_CONVIDADO, AVATAR_MAQUINA, comEstilo, comModo, contar, distribuirAssentos, estiloDe, limparNome, montarConfig, regrasDoModo,
  type Assento, type Rascunho,
} from '../partida-config';
import { moldura } from './moldura';

/** Fica na memória para quem vai e volta entre as telas. */
let rascunho: Rascunho | undefined;

const MODOS: ReadonlyArray<readonly [Modo, string, string]> = [
  ['aventura', 'Aventura', 'De 10 a 15 minutos.'],
  ['rapido', 'Rápido', 'Uns 5 minutos.'],
];
const ESTILOS: Record<Estilo, [nome: string, resumo: string]> = {
  criancas: ['Crianças', 'Todas as ajudas e castigos leves.'],
  familia: ['Família', 'Ajudas ligadas e castigos normais.'],
  desafio: ['Desafio', 'Sem ajudas. A lava elimina!'],
};
const AJUDAS_NA_TELA: ReadonlyArray<readonly [keyof Ajudas, string, string]> = [
  ['cartasParaQuemEstaAtras', 'Força para quem está atrás', 'Quem está atrás ganha cartas melhores.'],
  ['protecaoDepoisDoAtaque', 'Proteção depois do ataque', 'Quem foi atacado fica a salvo até jogar.'],
  ['castigosLeves', 'Castigos leves', 'Volta no máximo 4 casas e solta antes da areia.'],
  ['ninguemSai', 'Ninguém sai do jogo', 'A lava empurra para a frente, sem eliminar.'],
  ['miraAssistida', 'Mira assistida', 'Mostra onde a bola de fogo vai cair.'],
  ['chegadaLivre', 'Chegada livre', 'Passar do barco também vence.'],
];

export function telaPartida(): Tela {
  const jogadores = jogadoresSalvos();
  if (!rascunho) {
    rascunho = montagemSalva(jogadores) ?? { assentos: distribuirAssentos(1, 3, jogadores), regras: regrasDoModo('aventura'), nomes: {} };
  } else {
    // Quem foi excluído vira convidado.
    for (const cor of CORES) {
      const a = rascunho.assentos[cor];
      if (a.tipo === 'humano' && a.jogadorId && !jogadores.some((j) => j.id === a.jogadorId)) {
        rascunho.assentos[cor] = { tipo: 'humano', jogadorId: null };
        delete rascunho.nomes?.[cor];
      }
    }
  }
  const r = rascunho;
  const nomes = (r.nomes ??= {});

  const contagem = h('div', { class: 'contagem' });
  const lugares = h('div', { class: 'lugares' });
  const estilos = h('div', { class: 'estilos' });
  const erro = h('p', { class: 'erro', role: 'alert' });
  const comecar = h('button', { type: 'button', class: 'botao lava grande', onclick: iniciar }, desenho(ICONES.jogar), 'Começar partida');
  const musica = escolhaDeMusica();

  function iniciar(): void {
    const montagem = montarConfig(r, jogadores);
    if (!montagem.ok) return;
    const abrir = () => {
      guardarMontagem(r);
      window.location.href = urlDaPartida(montagem.config);
    };
    if (lerPartida()) confirmar('Começar outra partida?', 'A partida salva será substituída.', 'Começar', abrir);
    else abrir();
  }

  function mudar(assentos: Rascunho['assentos']): void {
    const foco = document.activeElement?.getAttribute('data-foco');
    r.assentos = assentos;
    pintar();
    if (foco) document.querySelector<HTMLElement>(`[data-foco="${foco}"]`)?.focus();
  }

  function passo(rotulo: string, valor: number, minimo: number, maximo: number, aoMudar: (v: number) => void): HTMLElement {
    const botao = (delta: number, icone: string, verbo: string) =>
      h('button', {
        type: 'button', class: 'botao redondo amarelo', 'aria-label': `${verbo} ${rotulo.toLowerCase()}`, 'data-foco': `${rotulo}${delta}`,
        disabled: valor + delta < minimo || valor + delta > maximo,
        onclick: () => aoMudar(valor + delta),
      }, desenho(icone));
    return h('div', { class: 'passo' },
      h('b', {}, rotulo),
      h('div', {}, botao(-1, ICONES.menos, 'Menos'), h('output', { 'aria-label': rotulo }, String(valor)), botao(1, ICONES.mais, 'Mais')),
    );
  }

  /** Ação secundária: trocar o nome digitado por um jogador já cadastrado (ou voltar). */
  function escolherPessoa(cor: Cor): void {
    const lista = h('div', { class: 'pessoas' });
    const opcoes = [{ id: null as string | null, nome: 'Digitar um nome', avatar: AVATAR_CONVIDADO }, ...jogadores];
    const atual = r.assentos[cor];
    const dialogo = abrirDialogo(`Quem joga de ${NOME_COR[cor].toLowerCase()}?`, lista);
    for (const o of opcoes) {
      const outra = o.id === null ? undefined : CORES.find((c) => { const a = r.assentos[c]; return c !== cor && a.tipo === 'humano' && a.jogadorId === o.id; });
      lista.append(h('button', {
        type: 'button', class: 'botao', 'aria-pressed': String(atual.tipo === 'humano' && atual.jogadorId === o.id),
        onclick: () => {
          const novos = { ...r.assentos, [cor]: { tipo: 'humano', jogadorId: o.id } as Assento };
          // Jogador já sentado em outra cor troca de lugar, levando o nome digitado.
          if (outra) {
            novos[outra] = atual;
            [nomes[cor], nomes[outra]] = [nomes[outra], nomes[cor]];
            const roupas = (r.aparencias ??= {});
            [roupas[cor], roupas[outra]] = [roupas[outra], roupas[cor]];
          }
          dialogo.close();
          mudar(novos);
          if (o.id === null) document.querySelector<HTMLElement>(`[data-foco="${cor}-nome"]`)?.focus();
        },
      }, h('span', { class: 'retrato', 'aria-hidden': 'true' }, o.avatar), h('span', { class: 'quem' }, h('b', {}, o.nome), outra ? h('small', {}, `agora no ${NOME_COR[outra].toLowerCase()}`) : null)));
    }
    dialogo.append(h('div', { class: 'acoes' }, h('button', { type: 'button', class: 'botao', onclick: () => dialogo.close() }, 'Cancelar')));
  }

  /** Campo de nome no próprio cartão. Enter ou OK confirmam e fecham o teclado. */
  function campoNome(cor: Cor): HTMLElement {
    const campo: HTMLInputElement = h('input', {
      type: 'text', maxlength: MAX_NOME, placeholder: 'Seu nome', 'data-foco': `${cor}-nome`,
      'aria-label': `Seu nome, ${NOME_COR[cor].toLowerCase()}`,
      autocomplete: 'off', autocorrect: 'off', autocapitalize: 'sentences', spellcheck: 'false', enterkeyhint: 'done',
      oninput: () => (nomes[cor] = campo.value),
      onfocus: () => mostrarAcimaDoTeclado(campo),
      onblur: () => (campo.value = nomes[cor] = limparNome(campo.value)),
    });
    campo.value = nomes[cor] ?? '';
    return h('form', {
      class: 'nome-convidado',
      onsubmit: (evento: Event) => {
        evento.preventDefault();
        campo.blur();
      },
    },
      h('span', { class: 'retrato', 'aria-hidden': 'true' }, AVATAR_CONVIDADO),
      campo,
      // mousedown sem efeito: o campo não perde o foco antes do clique, e nada se desloca.
      h('button', { type: 'submit', class: 'botao verde', 'aria-label': 'Confirmar nome', onmousedown: (e: Event) => e.preventDefault() }, 'OK'),
    );
  }

  /** Leva o campo para o alto da tela, onde o teclado não alcança. */
  function mostrarAcimaDoTeclado(campo: HTMLElement): void {
    const { top, bottom } = campo.getBoundingClientRect();
    if (bottom > window.innerHeight * 0.4 || top < 0) window.scrollBy(0, top - Math.min(80, window.innerHeight * 0.15));
  }

  /** Cadastrado guarda o boneco no cadastro; quem só digita o nome, no lugar. */
  function vestir(cor: Cor): void {
    const assento = r.assentos[cor];
    const jogador = assento.tipo === 'humano' ? jogadores.find((j) => j.id === assento.jogadorId) : undefined;
    abrirEditorDeBoneco(cor, aparenciasDoRascunho(r, jogadores)[cor], (aparencia) => {
      if (jogador) {
        jogador.aparencia = aparencia;
        guardarJogadores(jogadores);
      } else {
        (r.aparencias ??= {})[cor] = aparencia;
      }
      pintar();
      document.querySelector<HTMLElement>(`[data-foco="${cor}-boneco"]`)?.focus();
    });
  }

  /** Só o boneco de pessoa abre o editor; o do robô e o do lugar vazio são figura. */
  function boneco(cor: Cor, aparencia: Aparencia): HTMLElement {
    const figura = desenho(exploradorSVG(cor, aparencia), 'desenho mini-explorador');
    if (r.assentos[cor].tipo !== 'humano') return figura;
    return h('button', {
      type: 'button', class: 'boneco-botao', 'aria-label': `Mudar o boneco, ${NOME_COR[cor].toLowerCase()}`, 'data-foco': `${cor}-boneco`,
      onclick: () => vestir(cor),
    }, figura, desenho(ICONES.editar, 'desenho lapis'));
  }

  function lugar(cor: Cor, aparencia: Aparencia): HTMLElement {
    const assento = r.assentos[cor];
    const nome = NOME_COR[cor];
    const tipo = segmentos<Assento['tipo']>(
      `Quem ocupa o ${nome.toLowerCase()}`,
      [['humano', 'Pessoa'], ['maquina', 'Robô'], ['vazio', 'Vazio']],
      assento.tipo,
      (novo) => {
        if (novo === assento.tipo) return;
        const proximo: Assento = novo === 'maquina' ? { tipo: 'maquina', nivel: 'medio' } : novo === 'humano' ? { tipo: 'humano', jogadorId: null } : { tipo: 'vazio' };
        mudar({ ...r.assentos, [cor]: proximo });
      },
    );
    for (const b of tipo.children) b.setAttribute('data-foco', `${cor}-${b.getAttribute('data-valor')}`);

    let detalhe: HTMLElement;
    if (assento.tipo === 'humano') {
      const j = jogadores.find((x) => x.id === assento.jogadorId);
      const trocar = (classe: string, ...filhos: (Node | string)[]) =>
        h('button', { type: 'button', class: classe, 'data-foco': `${cor}-quem`, onclick: () => escolherPessoa(cor) }, ...filhos);
      if (j) {
        detalhe = trocar('quem-joga',
          h('span', { class: 'retrato', 'aria-hidden': 'true' }, j.avatar),
          h('b', {}, j.nome),
          h('span', { class: 'trocar' }, 'Trocar'),
        );
      } else {
        detalhe = h('div', { class: 'pessoa' }, campoNome(cor), jogadores.length ? trocar('usar-cadastrado', 'Usar jogador cadastrado') : null);
      }
    } else if (assento.tipo === 'maquina') {
      detalhe = h('div', { class: 'nivel' },
        h('span', { class: 'retrato', 'aria-hidden': 'true' }, AVATAR_MAQUINA),
        segmentos<Nivel>(`Nível do robô ${nome.toLowerCase()}`, [['facil', 'Fácil'], ['medio', 'Médio'], ['dificil', 'Difícil']], assento.nivel,
          (nivel) => (r.assentos = { ...r.assentos, [cor]: { tipo: 'maquina', nivel } })),
      );
    } else {
      detalhe = h('p', { class: 'ninguem' }, 'Ninguém joga com esta cor.');
    }

    return h('section', { class: `lugar-cartao cor-${cor} ${assento.tipo}`, 'aria-label': nome, 'data-cor': cor },
      h('header', {}, boneco(cor, aparencia), h('h3', {}, h('span', { class: 'simbolo', 'aria-hidden': 'true' }, SIMBOLO_COR[cor]), ` ${nome}`), tipo),
      detalhe,
    );
  }

  function pintar(): void {
    const { humanos, maquinas } = contar(r.assentos);
    contagem.replaceChildren(
      passo('Pessoas', humanos, 1, 4, (v) => mudar(distribuirAssentos(v, Math.min(maquinas, 4 - v), [], r.assentos))),
      passo('Robôs', maquinas, humanos === 1 ? 1 : 0, 4 - humanos, (v) => mudar(distribuirAssentos(humanos, v, [], r.assentos))),
    );
    const roupas = aparenciasDoRascunho(r, jogadores);
    lugares.replaceChildren(...CORES.map((cor) => lugar(cor, roupas[cor])));
    const montagem = montarConfig(r, jogadores);
    erro.textContent = montagem.ok ? '' : montagem.erros.join(' ');
    comecar.disabled = !montagem.ok;
  }

  function pintarEstilo(): void {
    const estilo = estiloDe(r.regras);
    const grupo = segmentos<Estilo>('Estilo de jogo', (Object.keys(AJUDAS) as Estilo[]).map((e) => [e, ESTILOS[e][0]] as const),
      estilo as Estilo, (novo) => {
        r.regras = comEstilo(r.regras, novo);
        pintarEstilo();
      });
    estilos.replaceChildren(
      grupo,
      h('p', { class: 'resumo', role: 'status' }, estilo ? ESTILOS[estilo][1] : h('b', {}, 'Personalizado')),
      h('button', { type: 'button', class: 'botao personalizar', onclick: personalizar }, desenho(ICONES.ajustes), 'Personalizar'),
    );
  }

  function personalizar(): void {
    const pronto = h('button', { type: 'button', class: 'botao verde' }, 'Pronto');
    const dialogo = abrirDialogo('Ajudas',
      h('div', { class: 'ajudas' }, ...AJUDAS_NA_TELA.map(([chave, titulo, explicacao]) =>
        interruptor(titulo, explicacao, r.regras[chave], (v) => {
          r.regras = { ...r.regras, [chave]: v };
          pintarEstilo();
        }))),
      h('div', { class: 'acoes' }, pronto),
    );
    pronto.addEventListener('click', () => dialogo.close());
  }

  const modos = h('div', { class: 'modos', role: 'radiogroup', 'aria-label': 'Modo de jogo' });
  for (const [modo, nome, resumo] of MODOS) {
    modos.append(h('button', {
      type: 'button', role: 'radio', 'data-modo': modo, 'aria-checked': String(r.regras.modo === modo),
      onclick: () => {
        r.regras = comModo(r.regras, modo);
        for (const b of modos.children) b.setAttribute('aria-checked', String(b.getAttribute('data-modo') === modo));
      },
    }, h('b', {}, nome), h('small', {}, resumo)));
  }

  const contraRobos = h('button', {
    type: 'button', class: 'botao azul atalho',
    onclick: () => mudar(distribuirAssentos(1, 3, [], r.assentos)),
  }, 'Eu contra 3 robôs');

  pintar();
  pintarEstilo();

  return {
    el: moldura('partida', 'Nova partida',
      h('div', { class: 'corpo' },
        h('section', { class: 'painel quem-painel' }, h('h2', {}, 'Quem joga?'), contraRobos, contagem),
        lugares,
        h('div', { class: 'opcoes' },
          h('section', { class: 'painel' }, h('h2', {}, 'Modo'), modos),
          h('section', { class: 'painel estilo-painel' }, h('h2', {}, 'Estilo'), estilos),
          h('section', { class: 'painel' }, h('h2', {}, 'Música'), musica.el),
        ),
        h('footer', { class: 'rodape', onmousedown: (e: Event) => e.preventDefault() }, erro, comecar),
      ),
    ),
    destruir: musica.destruir,
  };
}
