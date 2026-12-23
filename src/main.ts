import { Game } from './core/Game';

const root = document.getElementById('game');
if (!root) throw new Error('Missing #game root element');

new Game(root).start().catch((err) => {
  console.error('Failed to start Prescilife', err);
});
