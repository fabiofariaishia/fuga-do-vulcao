/** A faixa curta que explica o que acabou de acontecer. */
import type { Evento } from '../engine/tipos';
import type { Cor } from '../shared/config';
import { CATALOGO_CARTAS, CATALOGO_CASAS, CATALOGO_EVENTOS, type ItemCatalogo, type Tom } from '../ui/catalogo';

export interface Faixa {
  titulo: string;
  texto: string;
  tom: Tom;
  icone: string;
}

const de = (item: ItemCatalogo, mudancas: Partial<Faixa> = {}): Faixa => ({
  titulo: item.nome,
  texto: item.texto,
  tom: item.tom,
  icone: item.icone(),
  ...mudancas,
});

/** `null`: o que se vê na ilha já basta. */
export function explicar(evento: Evento, nome: (cor: Cor) => string, regras?: { castigosLeves: boolean }): Faixa | null {
  switch (evento.tipo) {
    case 'caiu': {
      if (evento.efeito === 'comum' || evento.efeito === 'inicio' || evento.efeito === 'barco') return null;
      // na partida se sabe a regra: diz em qual tentativa a areia solta
      const texto = `Presa! Sai com número par ou na ${regras?.castigosLeves ? '2ª' : '3ª'} tentativa.`;
      return de(CATALOGO_CASAS[evento.efeito], evento.efeito === 'areiaMovedica' && regras ? { texto } : {});
    }
    case 'ganhouCarta': {
      const carta = CATALOGO_CARTAS[evento.carta];
      return de(carta, { titulo: `${nome(evento.cor)} ganhou: ${carta.nome}` });
    }
    case 'usouCarta': {
      const carta = CATALOGO_CARTAS[evento.carta];
      const alvo = evento.alvo ? ` Alvo: ${nome(evento.alvo)}.` : '';
      return de(carta, { titulo: `${nome(evento.cor)} usou: ${carta.nome}`, texto: carta.texto + alvo });
    }
    case 'perdeuCarta': {
      const carta = CATALOGO_CARTAS[evento.carta];
      const para = evento.para ? `A carta foi para ${nome(evento.para)}.` : 'A carta se perdeu.';
      return de(carta, { titulo: `${nome(evento.cor)} perdeu: ${carta.nome}`, texto: para, tom: 'ruim' });
    }
    case 'eventoGeral':
      return de(CATALOGO_EVENTOS[evento.evento]);
    case 'bolaDeFogo':
      return de(CATALOGO_CARTAS.bolaDeFogo, {
        titulo: evento.cor ? `Bola de fogo de ${nome(evento.cor)}` : 'Bola de fogo do vulcão',
        texto: evento.atingidos.length ? `Acertou: ${evento.atingidos.map(nome).join(' e ')}!` : 'Não acertou ninguém.',
      });
    case 'defendeu': {
      const com = { escudo: 'com o escudo', nemVem: 'com o "Nem vem!"', protecao: 'porque acabou de ser atacado' }[evento.com];
      const item = evento.com === 'nemVem' ? CATALOGO_CARTAS.nemVem : CATALOGO_CASAS.escudo;
      return de(item, { titulo: 'Defendeu!', texto: `${nome(evento.cor)} se protegeu ${com}.`, tom: 'bom' });
    }
    case 'passouDoBarco':
      return de(CATALOGO_CASAS.barco, { titulo: 'Quase lá!', texto: `${nome(evento.cor)} precisa tirar o número exato para embarcar.`, tom: 'neutro' });
    case 'continuaPreso':
      return de(CATALOGO_CASAS.areiaMovedica, { texto: `${nome(evento.cor)} ainda está preso.` });
    case 'banana':
      return evento.posta ? null : de(CATALOGO_CARTAS.banana, { titulo: 'Escorregou!', texto: 'Era uma casca de banana.', tom: 'ruim' });
    case 'lavaSubiu':
      return evento.de < 0 ? de(CATALOGO_CASAS.vulcao, { titulo: 'O vulcão acordou!', texto: 'Corra para o barco: a lava está subindo.' }) : null;
    case 'eliminado':
      return de(CATALOGO_CASAS.vulcao, { titulo: `${nome(evento.cor)} saiu da corrida`, texto: 'A lava alcançou. Na próxima tem revanche!' });
    default:
      return null;
  }
}
