import * as THREE from '../../vendor/three/three.module.js';
import { generatePresents } from './tree-points.js';
import { GOLD } from '../palette.js';

export function createPresents({ seed = 'merry-christmas', count = 8 } = {}) {
  const group = new THREE.Group();
  group.name = 'presents';
  group.position.y = 0.02;

  const data = generatePresents({ seed, count });
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const ribbonGeometry = new THREE.BoxGeometry(1, 1, 1);
  const ribbonMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(...GOLD).multiplyScalar(0.85),
    fog: false,
  });
  const boxes = [];
  const disposables = [];

  for (const present of data) {
    const item = new THREE.Group();
    item.position.set(...present.position);
    item.rotation.y = present.rotation;
    const baseY = present.position[1];

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(...present.color),
      roughness: 0.55,
      metalness: 0.1,
      emissive: new THREE.Color(...present.color).multiplyScalar(0.3),
      fog: false,
    });
    const box = new THREE.Mesh(boxGeometry, material);
    box.scale.set(...present.size);
    item.add(box);

    const ribbonA = new THREE.Mesh(ribbonGeometry, ribbonMaterial);
    ribbonA.scale.set(
      present.ribbon[0] * 0.12,
      present.ribbon[1],
      present.ribbon[2],
    );
    item.add(ribbonA);

    const ribbonB = new THREE.Mesh(ribbonGeometry, ribbonMaterial);
    ribbonB.scale.set(
      present.ribbon[0],
      present.ribbon[1],
      present.ribbon[2] * 0.12,
    );
    item.add(ribbonB);

    item.scale.setScalar(0.001);
    item.position.y = 0;
    group.add(item);
    boxes.push({ item, baseY });
    disposables.push(material);
  }

  return {
    group,
    update(time, tracks) {
      const progress = tracks.presents ?? 0;
      for (let i = 0; i < boxes.length; i++) {
        const local = Math.max(0, Math.min(1, progress * 1.45 - i * 0.045));
        const eased = 1 - Math.pow(1 - local, 3);
        const box = boxes[i];
        box.item.scale.setScalar(0.001 + 0.999 * eased);
        box.item.position.y = box.baseY * eased;
        box.item.rotation.y += 0.0009 * (i % 2 ? 1 : -1);
      }
    },
    dispose() {
      boxGeometry.dispose();
      ribbonGeometry.dispose();
      ribbonMaterial.dispose();
      for (const material of disposables) material.dispose();
    },
  };
}
