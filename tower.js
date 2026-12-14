import * as THREE from "three";

export function createTower() {
  const root = new THREE.Group();
  root.name = "HolographicTower";

  const structure = new THREE.MeshPhysicalMaterial({
    color: 0x40b8d5,
    emissive: 0x087baf,
    emissiveIntensity: 0.8,
    metalness: 0.72,
    roughness: 0.18,
    transparent: true,
    opacity: 0.82,
    clearcoat: 1
  });
  const light = new THREE.MeshBasicMaterial({
    color: 0x8af7ff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const crystal = new THREE.MeshPhysicalMaterial({
    color: 0xb9fbff,
    emissive: 0x32baff,
    emissiveIntensity: 1.4,
    metalness: 0.28,
    roughness: 0.08,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1
  });

  function addMesh(geometry, material, position, scale) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    if (scale) mesh.scale.set(...scale);
    root.add(mesh);
    return mesh;
  }

  function addRing(radius, tube, height, material = light) {
    const ring = addMesh(
      new THREE.TorusGeometry(radius, tube, 10, 64),
      material,
      [0, height, 0]
    );
    ring.rotation.x = Math.PI / 2;
    return ring;
  }

  addMesh(new THREE.CylinderGeometry(0.6, 0.72, 0.16, 8), structure, [0, 0.08, 0]);
  addMesh(new THREE.CylinderGeometry(0.43, 0.56, 0.22, 8), structure, [0, 0.25, 0]);
  addRing(0.65, 0.035, 0.16);
  addRing(0.45, 0.025, 0.38);

  const shaft = addMesh(
    new THREE.CylinderGeometry(0.12, 0.25, 2.15, 8, 1, true),
    structure,
    [0, 1.48, 0]
  );
  shaft.material.side = THREE.DoubleSide;

  const energyCore = addMesh(
    new THREE.CylinderGeometry(0.065, 0.065, 2.25, 8),
    light,
    [0, 1.48, 0]
  );
  energyCore.name = "TowerEnergyCore";

  const beacon = addMesh(
    new THREE.OctahedronGeometry(0.3, 1),
    crystal,
    [0, 2.78, 0]
  );
  beacon.name = "TowerBeacon";

  addMesh(new THREE.ConeGeometry(0.2, 0.72, 6), structure, [0, 3.22, 0]);
  addRing(0.3, 0.025, 2.66);
  addRing(0.22, 0.02, 2.25);
  const crownRing = addRing(0.43, 0.025, 2.78);

  const supportGeometry = new THREE.CylinderGeometry(0.035, 0.065, 1.75, 5);
  const supports = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const support = addMesh(
      supportGeometry,
      structure,
      [Math.cos(angle) * 0.36, 1.25, Math.sin(angle) * 0.36]
    );
    support.rotation.z = Math.cos(angle) * 0.12;
    support.rotation.x = -Math.sin(angle) * 0.12;
    supports.push(support);
  }

  const halo = addRing(0.9, 0.018, 0.55);
  halo.material = light.clone();
  halo.material.opacity = 0.5;

  const beaconLight = new THREE.PointLight(0x55dfff, 2.5, 6);
  beaconLight.position.set(0, 2.8, 0);
  root.add(beaconLight);

  return {
    mesh: root,
    update(delta, elapsed) {
      crownRing.rotation.z += delta * 0.55;
      halo.rotation.z -= delta * 0.25;
      beacon.rotation.y += delta * 0.7;
      beacon.scale.setScalar(1 + Math.sin(elapsed * 2.5) * 0.08);
      beaconLight.intensity = 2.1 + Math.sin(elapsed * 2) * 0.5;
      energyCore.material.opacity = 0.62 + Math.sin(elapsed * 3) * 0.2;
    },
    dispose() {
      root.traverse((object) => {
        if (!object.isMesh && !object.isLight) return;
        if (object.geometry) object.geometry.dispose();
        if (Array.isArray(object.material)) {
          object.material.forEach((material) => material.dispose());
        } else if (object.material) {
          object.material.dispose();
        }
      });
    }
  };
}
