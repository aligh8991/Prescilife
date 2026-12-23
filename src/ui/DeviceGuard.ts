import './guard.css';
import { enterFullscreen, exitFullscreen, fullscreenSupported, isFullscreen } from '../core/display';

function el(tag: string, cls: string, html = ''): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  e.innerHTML = html;
  return e;
}

export class DeviceGuard {
  private rotate = el('div', 'guard', '<div class="phone"></div><div>Rotate your device to <b>landscape</b></div>');
  private desktop = el('div', 'guard', '<div><b>PRESCILIFE</b></div><div>Mobile only. Open this page on your phone.</div>');
  private button = el('button', 'fs-btn', '&#x26F6;') as HTMLButtonElement;
  private allowDesktop = new URLSearchParams(location.search).has('desktop');

  constructor() {
    document.body.append(this.rotate, this.desktop, this.button);
    this.button.setAttribute('aria-label', 'Toggle fullscreen');
    this.button.style.display = fullscreenSupported() ? 'block' : 'none';
    this.button.addEventListener('click', () => {
      void (isFullscreen() ? exitFullscreen() : enterFullscreen());
    });
    const refresh = () => this.refresh();
    window.addEventListener('resize', refresh);
    window.addEventListener('orientationchange', refresh);
    this.refresh();
  }

  private isDesktop(): boolean {
    return !this.allowDesktop && !window.matchMedia('(pointer: coarse)').matches;
  }

  private isPortrait(): boolean {
    return window.innerHeight > window.innerWidth;
  }

  isBlocked(): boolean {
    return this.isDesktop() || this.isPortrait();
  }

  private refresh(): void {
    const desktop = this.isDesktop();
    this.desktop.classList.toggle('show', desktop);
    this.rotate.classList.toggle('show', !desktop && this.isPortrait());
  }
}
