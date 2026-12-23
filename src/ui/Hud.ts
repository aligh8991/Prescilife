import './screens.css';
import { btn, div } from './dom';

export class Hud {
  private clock = div('hud-clock');
  private talk: HTMLButtonElement;
  private talkName: string | null = null;
  private handler: (() => void) | null = null;

  constructor() {
    this.talk = btn('Talk', () => this.handler?.(), 'talk-btn primary');
    this.talk.style.display = 'none';
    document.body.append(this.clock, this.talk);
  }

  setTime(text: string): void {
    if (this.clock.textContent !== text) this.clock.textContent = text;
  }

  setTalk(name: string | null, handler?: () => void): void {
    if (name === this.talkName) {
      if (handler) this.handler = handler;
      return;
    }
    this.talkName = name;
    this.handler = handler ?? null;
    if (name) {
      this.talk.textContent = `Talk: ${name}`;
      this.talk.style.display = 'block';
    } else {
      this.talk.style.display = 'none';
    }
  }

  destroy(): void {
    this.clock.remove();
    this.talk.remove();
  }
}
