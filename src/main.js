import Phaser from 'phaser';
import './style.css';
import { config } from './config.js';
import { DriveScene } from './scenes/DriveScene.js';
import { WorkshopScene } from './scenes/WorkshopScene.js';
import { GarageScene } from './scenes/GarageScene.js';
import { validateDesign } from './vehicle/design.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: config.width,
  height: config.height,
  backgroundColor: '#e8eee6',
  physics: { default: 'matter', matter: { gravity: { y: config.gravity }, enableSleeping: false, positionIterations: 10, velocityIterations: 8 } },
  scale: { mode: Phaser.Scale.RESIZE },
  scene: [DriveScene, WorkshopScene, GarageScene],
});

let activeScene = 'Drive';

function switchScene(key) {
  // Return keyboard input to the game: Space must brake, not click a focused tab.
  document.querySelector('#game').focus({ preventScroll: true });
  if (key === activeScene) return;
  if (key === 'Drive') {
    const error = validateDesign(game.registry.get('design'));
    if (error) {
      document.querySelector('#status').textContent = `Cannot open Drive: ${error}`;
      game.scene.getScene('Workshop').showValidationError(error);
      return;
    }
  }
  game.scene.stop(activeScene);
  game.scene.start(key);
  activeScene = key;
  for (const [id, scene] of [['drive', 'Drive'], ['workshop', 'Workshop'], ['garage', 'Garage']]) {
    const button = document.querySelector(`#${id}`);
    button.setAttribute('aria-pressed', String(key === scene));
  }
  const eraseButton = document.querySelector('#road-erase');
  eraseButton.style.display = key === 'Drive' ? '' : 'none';
  eraseButton.setAttribute('aria-pressed', 'false');
  eraseButton.textContent = 'Erase Road: Off';
  document.querySelector('#status').textContent = key === 'Drive'
    ? 'Take the buggy for a test drive, or open your workshop.'
    : key === 'Garage' ? 'Your parked cars are saved in this browser.' : 'Your workshop is ready for your ideas.';
}

document.querySelector('#drive').onclick = () => switchScene('Drive');
document.querySelector('#workshop').onclick = () => switchScene('Workshop');
document.querySelector('#garage').onclick = () => switchScene('Garage');
document.querySelector('#road-erase').onclick = () => game.events.emit('toggle-road-erase');
game.events.on('road-erase-changed', enabled => {
  const button = document.querySelector('#road-erase');
  button.textContent = `Erase Road: ${enabled ? 'On' : 'Off'}`;
  button.setAttribute('aria-pressed', String(enabled));
});
game.events.on('open-workshop', () => switchScene('Workshop'));
document.querySelector('#road-erase').style.display = '';
// Prevent page scrolling while driving, but preserve normal keyboard navigation elsewhere.
document.querySelector('#game').addEventListener('keydown', event => {
  if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  if (event.key === 'Escape') event.currentTarget.blur();
});
