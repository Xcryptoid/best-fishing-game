// Keyboard and mouse input. The mouse aims the rod; holding the mouse
// button or SPACE charges and reels; B opens the tackle shop, L the catch
// log, 1-4 buy upgrades, M mutes. Pointer positions are converted into
// playfield coordinates by the renderer so aiming is screen-size proof.

import { ANGLER } from './config.js';
import { shopCardRects } from './hud.js';

export function attachInput(canvas, renderer, world, audio) {
  const state = world.state;

  function aimAt(clientX, clientY) {
    const p = renderer.toField(clientX, clientY);
    const angle = Math.atan2(p.y - ANGLER.handY, p.x - ANGLER.handX);
    world.setAimAngle(angle);
  }

  canvas.addEventListener('pointermove', (event) => aimAt(event.clientX, event.clientY));
  canvas.addEventListener('pointerdown', (event) => {
    audio.unlock();
    aimAt(event.clientX, event.clientY);
    if (state.overlay === 'shop') {
      const p = renderer.toField(event.clientX, event.clientY);
      for (const card of shopCardRects()) {
        if (p.x >= card.x && p.x <= card.x + card.w && p.y >= card.y && p.y <= card.y + card.h) {
          world.buy(card.index);
          return;
        }
      }
      return;
    }
    if (state.overlay) return;
    world.press();
  });
  window.addEventListener('pointerup', () => world.release());
  canvas.addEventListener('pointerleave', () => world.release());

  window.addEventListener('keydown', (event) => {
    if (event.repeat && event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') return;
    audio.unlock();
    switch (event.code) {
      case 'Space':
      case 'Enter':
        if (!state.overlay) world.press();
        event.preventDefault();
        break;
      case 'ArrowLeft':
      case 'KeyA':
        world.setAimAngle(state.rodAngle - 0.045);
        event.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        world.setAimAngle(state.rodAngle + 0.045);
        event.preventDefault();
        break;
      case 'KeyB':
        world.toggleOverlay('shop');
        break;
      case 'KeyL':
        world.toggleOverlay('log');
        break;
      case 'Escape':
        if (state.overlay) world.toggleOverlay(state.overlay);
        break;
      case 'KeyM':
        audio.toggleMute();
        break;
      case 'Digit1': case 'Digit2': case 'Digit3': case 'Digit4':
        if (state.overlay === 'shop') world.buy(Number(event.code.slice(-1)) - 1);
        break;
      default:
        break;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') world.release();
  });
}
