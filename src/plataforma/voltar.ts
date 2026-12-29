import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

/**
 * Botão voltar do aparelho (Esc no navegador). `tratar` devolve `false` quando não há
 * o que fechar, e então o app é minimizado. Cada página registra o seu: o Capacitor
 * remove os ouvintes a cada troca de página.
 */
export function aoVoltar(tratar: () => boolean): void {
  if (Capacitor.isNativePlatform()) {
    void App.addListener('backButton', () => {
      if (!tratar()) void App.minimizeApp();
    });
    return;
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.repeat) tratar();
  });
}
