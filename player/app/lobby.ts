import * as THREE from 'three/webgpu';
import { defineRoom } from '@portalverse/core/portal/defineRoom';
import { createFloatingLabel } from '@portalverse/core/engine/signage';

export default defineRoom('stream-lobby', {
  mount(ctx) {
    ctx.scene.background = new THREE.Color('#0c1820');
    ctx.scene.fog = new THREE.Fog('#0c1820', 45, 110);
    const geometry = new THREE.PlaneGeometry(90, 110);
    const material = new THREE.MeshStandardMaterial({ color: '#263c46', roughness: .95 });
    const floor = new THREE.Mesh(geometry, material);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -.02;
    ctx.scene.add(floor, new THREE.HemisphereLight('#b6e5ff', '#182528', 2));
    const light = new THREE.DirectionalLight('#e5f7ff', 2);
    light.position.set(10, 20, 10); ctx.scene.add(light);
    const labels = [
      ['STREAMING LAB', 'One player · independently hosted rooms', 0],
      ['VISAGES →', 'Continue through the far portal', -22],
      ['← ABYSS', 'Return through the entrance portal', 22],
    ].map(([title, subtitle, z]) => {
      const label = createFloatingLabel({ title: String(title), subtitle: String(subtitle), accentColor: '#6acbdd', width: 10 });
      label.sprite.position.set(0, 5, Number(z)); ctx.scene.add(label.sprite); return label;
    });
    ctx.onDispose(() => { geometry.dispose(); material.dispose(); labels.forEach(label => label.dispose()); });
  },
});
