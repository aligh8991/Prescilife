import './settings.css';
import { getSettings, updateSettings, onSettingsChange, type ControlMode } from '../save/settings';

const LABELS: Record<ControlMode, string> = { joystick: 'Joystick', tap: 'Tap to move' };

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
      '<button data-role="close">Close</button></div>';

    const modeBtn = panel.querySelector<HTMLButtonElement>('[data-role="mode"]')!;
    const closeBtn = panel.querySelector<HTMLButtonElement>('[data-role="close"]')!;
    const renderMode = () => {
      modeBtn.textContent = LABELS[getSettings().controlMode];
    };

    modeBtn.addEventListener('click', () => {
      updateSettings({ controlMode: getSettings().controlMode === 'joystick' ? 'tap' : 'joystick' });
    });
    gear.addEventListener('click', () => panel.classList.add('show'));
    closeBtn.addEventListener('click', () => panel.classList.remove('show'));
    onSettingsChange(renderMode);
    renderMode();

    document.body.append(gear, panel);
  }
}
