import manifest from '../../manifest.json';
import type { WorldModule } from '../types';
export function defineRoom(id: string, scene: Pick<WorldModule, 'mount'>): WorldModule {
  if (id !== manifest.id) throw new Error('Room ID does not match package manifest');
  return { manifest: manifest as unknown as WorldModule['manifest'], mount: scene.mount };
}
