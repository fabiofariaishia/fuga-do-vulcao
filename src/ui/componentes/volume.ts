/** Controle deslizante de volume. */
import { h } from '../dom';

export interface ControleDeVolume {
  el: HTMLElement;
  definir(volume: number): void;
}

export function controleDeVolume(rotulo: string, volume: number, aoMudar: (volume: number) => void): ControleDeVolume {
  const numero = h('span', { 'aria-hidden': 'true' });
  const trilho: HTMLInputElement = h('input', {
    type: 'range', min: 0, max: 100, step: 1, 'aria-label': `Volume: ${rotulo}`,
    oninput: () => {
      numero.textContent = `${trilho.value}%`;
      aoMudar(Number(trilho.value));
    },
  });
  const definir = (v: number) => {
    trilho.value = String(v);
    numero.textContent = `${v}%`;
  };
  definir(volume);
  return { el: h('label', { class: 'volume' }, h('span', { class: 'volume-nome' }, h('b', {}, 'Volume'), numero), trilho), definir };
}
