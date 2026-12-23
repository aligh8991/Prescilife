export function div(cls: string): HTMLDivElement {
  const e = document.createElement('div');
  e.className = cls;
  return e;
}

export function span(text: string): HTMLSpanElement {
  const e = document.createElement('span');
  e.textContent = text;
  return e;
}

export function btn(label: string, onClick: () => void, cls = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = `ui-btn ${cls}`.trim();
  b.textContent = label;
  b.addEventListener('click', () => onClick());
  return b;
}

export const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
