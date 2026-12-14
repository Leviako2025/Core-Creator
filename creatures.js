
import * as THREE from "three";

// CORE CREATOR — ORIGINAL HOLOGRAPHIC CREATURE ENGINE

export function createCreature() {
  const root = new THREE.Group();
  root.name = "CoreCreature";

  const model = new THREE.Group();
  root.add(model);

  const hue = Math.random();

  const mainColor = new THREE.Color().setHSL(hue, 0.85, 0.62);
  const glowColor = new THREE.Color().setHSL(hue, 1, 0.72);

  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: mainColor,
    emissive: glowColor,
    emissiveIntensity: 0.8,
    metalness: 0.35,
    roughness: 0.2,
    clearcoat: 1
  });

  const darkMaterial = new THREE.MeshStandardMaterial({
    color: 0x10152c,
    metalness: 0.4,
    roughness: 0.25
  });

  const glowMaterial = new THREE.MeshBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  function sphere(name, position, scale, material) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 32),
      material
    );

    mesh.name = name;
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    model.add(mesh);

    return mesh;
  }

  // Main body
  sphere("CosmicBody", [0, 0.2, 0], [0.43, 0.55, 0.36], bodyMaterial);

  // Head
  sphere("CosmicHead", [0, 0.78, 0], [0.42, 0.39, 0.38], bodyMaterial);

  // Holographic outer aura
  const aura = sphere(
    "HolographicAura",
    [0, 0.43, 0],
    [0.58, 0.78, 0.5],
    glowMaterial
  );

  // Glowing eyes
  const eyeMaterial = new THREE.MeshBasicMaterial({
    color: 0x071020
  });

  const eyeGlow = new THREE.MeshBasicMaterial({
    color: 0xffffff
  });

  for (const side of [-1, 1]) {
    sphere(
      "Eye",
      [side * 0.17, 0.82, 0.325],
      [0.065, 0.09, 0.035],
      eyeMaterial
    );

    sphere(
      "EyeLight",
      [side * 0.17 - 0.015, 0.85, 0.36],
      [0.018, 0.025, 0.012],
      eyeGlow
    );

    // Crystal ears
    const ear = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.42, 5),
      bodyMaterial
    );

    ear.position.set(side * 0.3, 1.12, 0);
    ear.rotation.z = -side * 0.3;
    model.add(ear);
  }

  // Four small floating energy particles
  const particles = [];

  for (let i = 0; i < 4; i++) {
    const particle = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );

    particle.userData.phase = i * Math.PI / 2;
    particles.push(particle);
    model.add(particle);
  }

  // Energy ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.67, 0.018, 12, 80),
    new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.85
    })
  );

  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.35;
  model.add(ring);

  // Tail
  const tail = sphere(
    "EnergyTail",
    [0, 0.05, -0.48],
    [0.13, 0.13, 0.42],
    bodyMaterial
  );

  const phase = Math.random() * Math.PI * 2;

  return {
    mesh: root,

    update(delta, elapsed) {
      const time = elapsed * 2 + phase;

      // Floating movement
      model.position.y = Math.sin(time) * 0.07;

      // Gentle body animation
      model.scale.y = 1 + Math.sin(time * 1.5) * 0.035;
      model.rotation.y = Math.sin(time * 0.5) * 0.12;

      // Holographic energy
      aura.material.opacity = 0.16 + Math.sin(time * 2) * 0.09;

      ring.rotation.z += delta * 0.8;

      tail.rotation.x = Math.sin(time * 1.5) * 0.25;

      // Orbiting energy particles
      particles.forEach((particle) => {
        const angle = time + particle.userData.phase;

        particle.position.set(
          Math.cos(angle) * 0.72,
          0.5 + Math.sin(angle * 1.4) * 0.35,
          Math.sin(angle) * 0.55
        );
      });
    },

    dispose() {
      root.traverse((object) => {
        if (!object.isMesh) return;

        object.geometry.dispose();

        if (Array.isArray(object.material)) {
          object.material.forEach((material) => material.dispose());
        } else {
          object.material.dispose();
        }
      });
    }
  };
    }

