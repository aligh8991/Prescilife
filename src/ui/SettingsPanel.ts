import './settings.css';
import {
  getSettings,
  updateSettings,
  onSettingsChange,
  ZOOM_ORDER,
  type ControlMode,
  type ZoomLevel,
} from '../save/settings';

const MODE_LABELS: Record<ControlMode, string> = { joystick: 'Joystick', tap: 'Tap to move' };
const ZOOM_LABELS: Record<ZoomLevel, string> = { close: 'Close', default: 'Default', wide: 'Wide' };

export class SettingsPanel {
  constructor() {
    const gear = document.createElement('button');
    gear.className = 'gear-btn';
    gear.innerHTML = '&#x2699;';
    gear.setAttribute('aria-label', 'Settings');

    const panel = document.createElement('div');
    panel.className = 'settings';
    panel.innerHTML =
      '<div class="settings-box"><h3>SETTINGS</h3>' +
      '<div class="settings-row"><span>Controls</span><button data-role="mode"></button></div>' +
      '<div class="settings-row"><span>Camera zoom</span><button data-role="zoom"></button></div>' +
      '<button data-role="close">Close</button></div>';

    const modeBtn = panel.querySelector<HTMLButtonElement>('[data-role="mode"]')!;
    const zoomBtn = panel.querySelector<HTMLButtonElement>('[data-role="zoom"]')!;
    const closeBtn = panel.querySelector<HTMLButtonElement>('[data-role="close"]')!;
    const render = () => {
      const s = getSettings();
      modeBtn.textContent = MODE_LABELS[s.controlMode];
      zoomBtn.textContent = ZOOM_LABELS[s.zoom];
    };

    modeBtn.addEventListener('click', () => {
      updateSettings({ controlMode: getSettings().controlMode === 'joystick' ? 'tap' : 'joystick' });
    });
    zoomBtn.addEventListener('click', () => {
      const next = ZOOM_ORDER[(ZOOM_ORDER.indexOf(getSettings().zoom) + 1) % ZOOM_ORDER.length]!;
      updateSettings({ zoom: next });
    });
    gear.addEventListener('click', () => panel.classList.add('show'));
    closeBtn.addEventListener('click', () => panel.classList.remove('show'));
    onSettingsChange(render);
    render();

    document.body.append(gear, panel);
  }
}
