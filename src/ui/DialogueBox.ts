import './screens.css';
import { btn, div } from './dom';

export class DialogueBox {
  private root = div('dialogue');
  private nameEl = div('dialogue-name');
  private textEl = div('dialogue-text');
  private choicesEl = div('dialogue-choices');

  constructor() {
    this.root.style.display = 'none';
    this.root.append(this.nameEl, this.textEl, this.choicesEl);
    document.body.appendChild(this.root);
  }

  show(name: string, text: string, labels: string[], onPick: (index: number) => void): void {
    this.nameEl.textContent = name;
    this.textEl.textContent = text;
    this.choicesEl.replaceChildren();
    labels.forEach((label, i) => this.choicesEl.append(btn(label, () => onPick(i))));
    this.root.style.display = 'block';
  }

  hide(): void {
    this.root.style.display = 'none';
  }

  destroy(): void {
    this.root.remove();
  }
}
