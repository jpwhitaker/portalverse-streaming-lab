import { expect, it } from 'vitest';
import catalog from '../registry.json';
import { routeGates } from '../packages/core/src/portal/roomLayout';
import type { RegistryFile } from '../packages/core/src/types';

it('keeps both directions of the hosted room loop at the player-owned thresholds', () => {
  const worlds = (catalog as unknown as RegistryFile).worlds;
  expect(worlds.map(w => w.id)).toEqual(['stream-lobby', 'jp-visages-synthesis', 'jp-abyss']);
  worlds.forEach((room, i) => {
    const gates = routeGates(room.id, worlds);
    const entrance = gates.find(g => g.id === 'entrance')!;
    const exit = gates.find(g => g.id === 'exit')!;
    expect(entrance.position).toEqual([0,0,36.25]);
    expect(exit.position).toEqual([0,0,-36.25]);
    expect(exit.targetWorldId).toBe(worlds[(i+1)%worlds.length].id);
    expect(entrance.targetWorldId).toBe(worlds[(i+worlds.length-1)%worlds.length].id);
  });
});
