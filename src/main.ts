import * as THREE from "three";
import "./style.css";

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
const interfaceRoot = document.querySelector<HTMLDivElement>("#interface");

if (!canvas || !interfaceRoot) {
  throw new Error("INFINITY could not find its canvas or interface root.");
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.FogExp2(0x000000, 0.018);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(0, 4.2, 10.5);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

scene.add(new THREE.AmbientLight(0xffffff, 0.42));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
keyLight.position.set(-4, 8, 5);
scene.add(keyLight);

const floorMaterial = new THREE.MeshStandardMaterial({
  color: 0x171717,
  roughness: 0.92,
  metalness: 0.08
});
const floor = new THREE.Mesh(new THREE.BoxGeometry(80, 0.5, 8), floorMaterial);
floor.position.set(0, -0.45, 0);
scene.add(floor);

const platformMaterial = new THREE.MeshStandardMaterial({
  color: 0xdedede,
  roughness: 0.7,
  metalness: 0.12
});
for (let i = 0; i < 9; i += 1) {
  const width = i % 3 === 0 ? 3.2 : 2.2;
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.18, 2.4),
    platformMaterial
  );
  platform.position.set(i * 4.4 - 7, -0.12 + (i % 2) * 0.28, 0);
  scene.add(platform);
}

const dot = new THREE.Group();
const bodyMaterial = new THREE.MeshStandardMaterial({
  color: 0xf4f4f4,
  roughness: 0.34,
  metalness: 0.04
});
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.55, 5, 10), bodyMaterial);
body.position.y = 0.53;
dot.add(body);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), bodyMaterial);
head.position.y = 1.12;
dot.add(head);
const core = new THREE.PointLight(0xffffff, 1.6, 3.5);
core.position.set(0, 0.72, 0.2);
dot.add(core);
dot.position.set(-7, 0, 0);
scene.add(dot);

const infinityGroup = new THREE.Group();
const infinityCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.1, 0, 0),
  new THREE.Vector3(-0.7, 0.55, 0),
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.7, -0.55, 0),
  new THREE.Vector3(1.1, 0, 0),
  new THREE.Vector3(0.7, 0.55, 0),
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(-0.7, -0.55, 0),
  new THREE.Vector3(-1.1, 0, 0)
], false, "catmullrom", 0.5);
const infinity = new THREE.Mesh(
  new THREE.TubeGeometry(infinityCurve, 160, 0.035, 8, false),
  new THREE.MeshBasicMaterial({ color: 0xffffff })
);
infinityGroup.add(infinity);
infinityGroup.position.set(1.5, 3.7, -12);
infinityGroup.scale.setScalar(1.7);
scene.add(infinityGroup);

const starGeometry = new THREE.BufferGeometry();
const starPositions = new Float32Array(900 * 3);
for (let i = 0; i < 900; i += 1) {
  starPositions[i * 3] = (Math.random() - 0.5) * 90;
  starPositions[i * 3 + 1] = (Math.random() - 0.5) * 42;
  starPositions[i * 3 + 2] = -Math.random() * 55 - 5;
}
starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(
  starGeometry,
  new THREE.PointsMaterial({ color: 0xaaaaaa, size: 0.035, transparent: true, opacity: 0.52 })
);
scene.add(stars);

const title = document.createElement("div");
title.className = "title-screen";
title.innerHTML = `<div class="wordmark">INFINITY</div><div class="tagline">THE JOURNEY HAS NO END</div><div class="hint">A WORLD IS WAITING TO BE REMEMBERED</div><div class="controls">MOVE&nbsp; A / D&nbsp; · &nbsp;JUMP&nbsp; SPACE&nbsp; · &nbsp;GAMEPAD SUPPORTED</div>`;
interfaceRoot.append(title);

const keys = new Set<string>();
window.addEventListener("keydown", (event) => {
  keys.add(event.code);
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) {
    event.preventDefault();
  }
});
window.addEventListener("keyup", (event) => keys.delete(event.code));

let velocityY = 0;
let grounded = true;
let started = false;
const clock = new THREE.Clock();

function animate(): void {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.033);
  const elapsed = clock.elapsedTime;

  const gamepads = navigator.getGamepads?.() ?? [];
  const gamepad = Array.from(gamepads).find((pad) => pad !== null);
  const stickX = gamepad?.axes[0] ?? 0;
  const padJump = Boolean(gamepad?.buttons[0]?.pressed);
  const keyboardX = Number(keys.has("KeyD") || keys.has("ArrowRight")) -
    Number(keys.has("KeyA") || keys.has("ArrowLeft"));
  const moveX = Math.abs(stickX) > 0.18 ? stickX : keyboardX;
  const jumpPressed = keys.has("Space") || keys.has("ArrowUp") || padJump;

  if (Math.abs(moveX) > 0.04 || jumpPressed) {
    started = true;
    title.classList.add("faded");
  }

  dot.position.x += moveX * delta * 4.2;
  dot.position.x = THREE.MathUtils.clamp(dot.position.x, -11, 27);
  if (moveX !== 0) dot.rotation.z = -moveX * 0.08;

  if (jumpPressed && grounded) {
    velocityY = 6.2;
    grounded = false;
  }
  velocityY -= 17 * delta;
  dot.position.y += velocityY * delta;
  if (dot.position.y <= 0) {
    dot.position.y = 0;
    velocityY = 0;
    grounded = true;
  }

  body.scale.y = 1 + Math.sin(elapsed * 2.4) * 0.012;
  core.intensity = 1.35 + Math.sin(elapsed * 1.8) * 0.28;
  infinityGroup.rotation.z = Math.sin(elapsed * 0.12) * 0.08;
  stars.rotation.y = elapsed * 0.003;

  const targetCameraX = dot.position.x * 0.38 + 1.2;
  camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCameraX, 1 - Math.exp(-2.5 * delta));
  camera.lookAt(dot.position.x + 1.2, 1.1, -4.5);

  if (!started) {
    dot.position.y = Math.sin(elapsed * 1.3) * 0.035;
  }
  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

animate();