
import * as THREE from "three";

/**
 * Creates a decorative 3D galaxy around the world.
 *
 * Usage:
 *   const galaxy = createGalaxy(scene);
 *   galaxy.update(deltaSeconds);
 */
export function createGalaxy(scene) {
  const galaxy = new THREE.Group();
  galaxy.name = "Galaxy";

  // Tilt the spiral so it can be seen from the starting camera.
  galaxy.rotation.x = 0.45;
  galaxy.rotation.z = 0.15;

  scene.add(galaxy);

  // Seeded random numbers keep the same galaxy on every reload.
  let seed = 472901;

  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function randomBetween(min, max) {
    return min + random() * (max - min);
  }

  function makeParticleMaterial({
    opacity = 1,
    maxPointSize = 64
  } = {}) {
    return new THREE.ShaderMaterial({
      uniforms: {
        pixelRatio: {
          value: Math.min(window.devicePixelRatio || 1, 2)
        },
        opacity: { value: opacity },
        maxPointSize: { value: maxPointSize }
      },

      vertexShader: `
        attribute float size;
        attribute vec3 particleColor;

        varying vec3 vColor;

        uniform float pixelRatio;
        uniform float maxPointSize;

        void main() {
          vColor = particleColor;

          vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);

          float distanceScale = 200.0 / max(1.0, -viewPosition.z);
          gl_PointSize = min(size * pixelRatio * distanceScale, maxPointSize);

          gl_Position = projectionMatrix * viewPosition;
        }
      `,

      fragmentShader: `
        varying vec3 vColor;
        uniform float opacity;

        void main() {
          vec2 center = gl_PointCoord - vec2(0.5);
          float distanceFromCenter = length(center);

          if (distanceFromCenter > 0.5) {
            discard;
          }

          float glow = 1.0 - smoothstep(0.0, 0.5, distanceFromCenter);
          glow = glow * glow;

          gl_FragColor = vec4(vColor, glow * opacity);
        }
      `,

      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }

  function makeParticles(positions, colors, sizes, material) {
    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
      "particleColor",
      new THREE.Float32BufferAttribute(colors, 3)
    );

    geometry.setAttribute(
      "size",
      new THREE.Float32BufferAttribute(sizes, 1)
    );

    return new THREE.Points(geometry, material);
  }

  // --------------------------------------------------
  // SPIRAL GALAXY
  // --------------------------------------------------

  const starPositions = [];
  const starColors = [];
  const starSizes = [];

  const starCount = 12000;
  const spiralArms = 4;

  const innerColor = new THREE.Color("#fff0bd");
  const middleColor = new THREE.Color("#a9baff");
  const outerColor = new THREE.Color("#7a5dff");

  for (let i = 0; i < starCount; i++) {
    const radius = randomBetween(48, 185);
    const normalizedRadius = (radius - 48) / (185 - 48);

    const arm = i % spiralArms;
    const armAngle = (arm / spiralArms) * Math.PI * 2;

    // Outer regions twist farther than inner regions.
    const spiralAngle = radius * 0.035;
    const scatter = randomBetween(-0.38, 0.38);

    const angle = armAngle + spiralAngle + scatter;

    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    // The disk is thicker near the middle.
    const thickness = 4 + (1 - normalizedRadius) * 12;
    const y = randomBetween(-thickness, thickness);

    starPositions.push(x, y, z);

    const color = new THREE.Color();

    if (normalizedRadius < 0.5) {
      color.lerpColors(innerColor, middleColor, normalizedRadius * 2);
    } else {
      color.lerpColors(
        middleColor,
        outerColor,
        (normalizedRadius - 0.5) * 2
      );
    }

    // Give some stars a warmer or cooler tint.
    color.offsetHSL(randomBetween(-0.03, 0.03), 0, randomBetween(-0.08, 0.08));

    starColors.push(color.r, color.g, color.b);
    starSizes.push(randomBetween(0.7, 2.8));
  }

  const spiralStars = makeParticles(
    starPositions,
    starColors,
    starSizes,
    makeParticleMaterial({ opacity: 0.95, maxPointSize: 32 })
  );

  galaxy.add(spiralStars);

  // --------------------------------------------------
  // NEBULA CLOUDS
  // --------------------------------------------------

  const nebulaPositions = [];
  const nebulaColors = [];
  const nebulaSizes = [];

  const nebulaPalette = [
    new THREE.Color("#5e42ff"),
    new THREE.Color("#c04fff"),
    new THREE.Color("#248fff"),
    new THREE.Color("#ff5fa2")
  ];

  const nebulaCount = 1600;

  for (let i = 0; i < nebulaCount; i++) {
    const radius = randomBetween(55, 175);
    const arm = i % spiralArms;
    const angle =
      (arm / spiralArms) * Math.PI * 2 +
      radius * 0.035 +
      randomBetween(-0.25, 0.25);

    const x = Math.cos(angle) * radius;
    const y = randomBetween(-12, 12);
    const z = Math.sin(angle) * radius;

    nebulaPositions.push(x, y, z);

    const color = nebulaPalette[Math.floor(random() * nebulaPalette.length)];
    nebulaColors.push(color.r, color.g, color.b);

    nebulaSizes.push(randomBetween(5, 15));
  }

  const nebula = makeParticles(
    nebulaPositions,
    nebulaColors,
    nebulaSizes,
    makeParticleMaterial({ opacity: 0.16, maxPointSize: 48 })
  );

  galaxy.add(nebula);

  // --------------------------------------------------
  // DISTANT STARS AROUND THE GALAXY
  // --------------------------------------------------

  const distantPositions = [];
  const distantColors = [];
  const distantSizes = [];

  for (let i = 0; i < 4000; i++) {
    const theta = randomBetween(0, Math.PI * 2);
    const vertical = randomBetween(-1, 1);
    const horizontal = Math.sqrt(1 - vertical * vertical);
    const distance = randomBetween(210, 260);

    distantPositions.push(
      Math.cos(theta) * horizontal * distance,
      vertical * distance,
      Math.sin(theta) * horizontal * distance
    );

    const brightness = randomBetween(0.6, 1);
    distantColors.push(brightness, brightness, 1);
    distantSizes.push(randomBetween(0.5, 1.8));
  }

  const distantStars = makeParticles(
    distantPositions,
    distantColors,
    distantSizes,
    makeParticleMaterial({ opacity: 0.9, maxPointSize: 16 })
  );

  scene.add(distantStars);

  return {
    update(deltaSeconds) {
      // Slow rotation around the galaxy's own axis.
      galaxy.rotation.y += deltaSeconds * 0.002;
    },

    dispose() {
      scene.remove(galaxy);
      scene.remove(distantStars);

      for (const points of [spiralStars, nebula, distantStars]) {
        points.geometry.dispose();
        points.material.dispose();
      }
    }
  };
}
