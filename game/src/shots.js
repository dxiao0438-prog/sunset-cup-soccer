// Screenshot staging: ?shot=start|play|goal|end (with &seed=N) paints one
// fixed scene instead of running the loop, twice, then sets
// window.__shotReady so a screenshot tool knows the frame is settled.
// The scenes are the same states the live game reaches; nothing here is
// drawn only for the camera.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

export function stageShot(name, world) {
  world.stageShot(name);
  if (name === 'start') return { screen: SCREEN_TITLE, best: 0 };
  if (name === 'end') return { screen: SCREEN_OVER, best: 2 };
  return { screen: SCREEN_PLAY, best: 0 };
}
