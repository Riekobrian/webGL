import * as THREE from "https://unpkg.com/three@0.158.0/build/three.module.js";

// If you renamed the file with an X prefix, update this name to match.
const IMAGE_URL = "XGemini_Generated_Image_1xlmvy1xlmvy1xlm.png";

const prefersReducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

// Create a full-screen WebGL canvas behind the content.
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

Object.assign(renderer.domElement.style, {
  position: "fixed",
  inset: "0",
  width: "100%",
  height: "100%",
  zIndex: "-1",
  pointerEvents: "none",
});

document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 0, 6);

// Soft ambient light so the texture reads nicely.
const light = new THREE.AmbientLight(0xffffff, 1.0);
scene.add(light);

let plane;
let startTime = 0;

// Mouse state for hover-driven smoke motion & particle interactions.
let mouse = { x: 0, y: 0 };
let hoverStrength = 0;
let pulses = []; // click ripples on the smoke

// Kenyan-flag-colored particle field (small dots), Antigravity-style.
const FLAG_PARTICLE_COUNT = 900;
const flagParticleGeometry = new THREE.BufferGeometry();
const flagParticlePositions = new Float32Array(FLAG_PARTICLE_COUNT * 3);
const flagParticleVelocities = new Float32Array(FLAG_PARTICLE_COUNT * 3);
// Store each particle's home position so motion stays evenly scattered.
const flagParticleHome = new Float32Array(FLAG_PARTICLE_COUNT * 3);
const flagParticleColors = new Float32Array(FLAG_PARTICLE_COUNT * 3);

const flagColorValues = [
  new THREE.Color(0x000000), // black
  new THREE.Color(0xff0000), // red
  new THREE.Color(0x008000), // green
  new THREE.Color(0xffffff), // white
];

for (let i = 0; i < FLAG_PARTICLE_COUNT; i++) {
  const i3 = i * 3;

  // Start around the center in a loose cloud in front of the plane.
  const radius = 0.5 + Math.random() * 2.6;
  const angle = Math.random() * Math.PI * 2;
  const ySpread = (Math.random() - 0.5) * 2.4;

  const px = Math.cos(angle) * radius;
  const py = ySpread;
  const pz = 1.0 + Math.random() * 0.4;

  flagParticlePositions[i3 + 0] = px;
  flagParticlePositions[i3 + 1] = py;
  flagParticlePositions[i3 + 2] = pz;

  flagParticleHome[i3 + 0] = px;
  flagParticleHome[i3 + 1] = py;
  flagParticleHome[i3 + 2] = pz;

  flagParticleVelocities[i3 + 0] = 0;
  flagParticleVelocities[i3 + 1] = 0;
  flagParticleVelocities[i3 + 2] = 0;

  const color = flagColorValues[Math.floor(Math.random() * flagColorValues.length)];
  flagParticleColors[i3 + 0] = color.r;
  flagParticleColors[i3 + 1] = color.g;
  flagParticleColors[i3 + 2] = color.b;
}

flagParticleGeometry.setAttribute(
  "position",
  new THREE.BufferAttribute(flagParticlePositions, 3)
);
flagParticleGeometry.setAttribute(
  "color",
  new THREE.BufferAttribute(flagParticleColors, 3)
);

const flagParticleMaterial = new THREE.PointsMaterial({
  size: 0.035,
  sizeAttenuation: true,
  vertexColors: true,
  transparent: true,
  opacity: 0.95,
});

const flagParticles = new THREE.Points(
  flagParticleGeometry,
  flagParticleMaterial
);
scene.add(flagParticles);

const loader = new THREE.TextureLoader();
loader.load(
  IMAGE_URL,
  (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;

    // Maintain the image aspect ratio on the plane.
    const imgAspect = texture.image.width / texture.image.height;
    const baseHeight = 6;
    const baseWidth = baseHeight * imgAspect;

    const geometry = new THREE.PlaneGeometry(baseWidth, baseHeight, 80, 40);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: false,
    });

    plane = new THREE.Mesh(geometry, material);
    scene.add(plane);

    if (prefersReducedMotion) {
      renderer.render(scene, camera);
      return;
    }

    startTime = performance.now();
    animate();
  },
  undefined,
  () => {
    // Fallback: simple light background if texture fails.
    renderer.setClearColor(0xffffff, 1);
    renderer.render(scene, camera);
  }
);

// Track mouse movement across the whole window and smoothly ease hover strength.
window.addEventListener("pointermove", (event) => {
  const nx = (event.clientX / window.innerWidth) * 2 - 1;
  const ny = -((event.clientY / window.innerHeight) * 2 - 1);
  mouse.x = nx;
  mouse.y = ny;
  hoverStrength = 1; // will decay over time in the render loop
});

window.addEventListener("pointerleave", () => {
  hoverStrength = 0;
});

// Click to create a circular pulse that pushes the smoke outwards.
window.addEventListener("pointerdown", (event) => {
  const nx = (event.clientX / window.innerWidth) * 2 - 1;
  const ny = -((event.clientY / window.innerHeight) * 2 - 1);
  pulses.push({
    x: nx,
    y: ny,
    start: performance.now(),
  });
});

function animate() {
  requestAnimationFrame(animate);

  if (!plane) {
    return;
  }

  const now = performance.now();
  const t = (now - startTime) / 1000;

  // Gently decay hover influence so the effect trails off.
  hoverStrength *= 0.94;

  // Slow orbital camera motion around the plane.
  const radius = 6.4;
  const orbitSpeed = 0.1;
  camera.position.x = Math.sin(t * orbitSpeed) * radius * 0.35;
  camera.position.z = 6 + Math.cos(t * orbitSpeed) * 0.4;
  camera.position.y = Math.sin(t * orbitSpeed * 0.5) * 0.4;

  // Mouse-based parallax: small extra camera offset following the cursor.
  camera.position.x += mouse.x * 0.6;
  camera.position.y += mouse.y * 0.45;
  camera.lookAt(0, 0, 0);

  // Stronger, smoke-like breathing of the plane vertices,
  // intensified around the current mouse position.
  const pos = plane.geometry.attributes.position;
  const original = plane.geometry.attributes.position.array;
  const waveAmp = 0.6; // stronger depth for visible "smoke" motion
  const primaryFreq = 0.9;
  const secondaryFreq = 1.8;

  for (let i = 0; i < pos.count; i++) {
    const x = original[i * 3];
    const y = original[i * 3 + 1];
    const baseZ = 0;

    // Multi-layer waves with a slight upward drift over time
    const slowDrift = t * 0.15;
    const wave =
      Math.sin(x * primaryFreq + slowDrift) * 0.6 +
      Math.cos((y + t * 0.2) * primaryFreq * 0.7) * 0.3 +
      Math.sin((x + y * 0.5) * secondaryFreq - t * 0.9) * 0.2;

    // Map plane coordinates into NDC-like space (-1..1) to compare with mouse.
    const nx = x / (plane.geometry.parameters.width * 0.5);
    const ny = y / (plane.geometry.parameters.height * 0.5);
    const dist = Math.hypot(nx - mouse.x, ny - mouse.y);

    // Local hover influence: strongest directly under the cursor,
    // fading out as we move away.
    const localHover = Math.max(0, 1 - dist * 1.3) * hoverStrength;

    // Click pulses: outward-travelling ripples that briefly push the smoke.
    let pulseBoost = 0;
    const nowMs = performance.now();
    for (let p = pulses.length - 1; p >= 0; p--) {
      const pulse = pulses[p];
      const age = (nowMs - pulse.start) / 1000; // seconds
      const duration = 1.6;
      if (age > duration) {
        pulses.splice(p, 1);
        continue;
      }
      const progress = age / duration;
      const radiusNorm = progress * 2.2; // how far the ring has travelled
      const d = Math.hypot(nx - pulse.x, ny - pulse.y);

      const ringThickness = 0.55;
      const ring = 1 - Math.abs(d - radiusNorm) / ringThickness;
      if (ring > 0) {
        const fade = 1 - progress;
        pulseBoost += ring * fade;
      }
    }

    const localAmp = waveAmp * (1 + localHover * 3.0 + pulseBoost * 3.2);

    pos.setZ(i, baseZ + wave * localAmp);
  }
  pos.needsUpdate = true;
  plane.geometry.computeVertexNormals();

  // Kenyan flag particle physics: small dots drifting, reacting to cursor
  // with repulsion and gentle spring back to center.
  const planeWidth = plane.geometry.parameters.width;
  const planeHeight = plane.geometry.parameters.height;
  const mousePlaneX = (planeWidth * 0.5) * mouse.x;
  const mousePlaneY = (planeHeight * 0.5) * mouse.y;

  // Tuned so particles stay as a loose, even "cloud" that gently wobbles,
  // rather than collapsing into a single clump.
  const influenceRadius = 1.8;
  const cursorRepelStrength = 2.4;
  const homeSpring = 0.9;
  const verticalDrift = 0.02;
  const damping = 0.93;

  const pPos = flagParticleGeometry.attributes.position.array;
  const pVel = flagParticleVelocities;

  for (let i = 0; i < FLAG_PARTICLE_COUNT; i++) {
    const i3 = i * 3;

    let px = pPos[i3 + 0];
    let py = pPos[i3 + 1];
    let pz = pPos[i3 + 2];

    const hx = flagParticleHome[i3 + 0];
    const hy = flagParticleHome[i3 + 1];
    const hz = flagParticleHome[i3 + 2];

    let vx = pVel[i3 + 0];
    let vy = pVel[i3 + 1];
    let vz = pVel[i3 + 2];

    // Spring back toward this particle's personal home position so the
    // overall field stays evenly scattered, like a cloud.
    vx += (hx - px) * homeSpring * 0.016;
    vy += (hy - py) * homeSpring * 0.016;
    vz += (hz - pz) * homeSpring * 0.008;

    // Gentle upward / outward drift so they don’t just sit still.
    vy += verticalDrift * 0.016;

    // Repulsion from cursor projected into plane-space: pushes particles
    // away locally without sucking the whole field into one spot.
    const dx = px - mousePlaneX;
    const dy = py - mousePlaneY;
    const dist = Math.hypot(dx, dy);
    if (dist < influenceRadius && dist > 0.0001) {
      const repel = (influenceRadius - dist) / influenceRadius;
      const nxr = dx / dist;
      const nyr = dy / dist;
      vx += nxr * cursorRepelStrength * repel * 0.08;
      vy += nyr * cursorRepelStrength * repel * 0.08;
    }

    // Small noise to keep motion organic.
    vx += (Math.random() - 0.5) * 0.0006;
    vy += (Math.random() - 0.5) * 0.0006;

    // Damping for stability.
    vx *= damping;
    vy *= damping;
    vz *= damping;

    px += vx;
    py += vy;
    pz += vz;

    pPos[i3 + 0] = px;
    pPos[i3 + 1] = py;
    pPos[i3 + 2] = pz;

    pVel[i3 + 0] = vx;
    pVel[i3 + 1] = vy;
    pVel[i3 + 2] = vz;
  }

  flagParticleGeometry.attributes.position.needsUpdate = true;

  renderer.render(scene, camera);
}

function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", onResize);
