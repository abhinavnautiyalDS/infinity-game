import * as THREE from "three";

type PlatformData = { x: number; y: number; w: number; h?: number; kind?: "solid" | "moving" | "fragile" };
type FragmentData = { x: number; y: number };
type ChapterData = {
  title: string;
  subtitle: string;
  atmosphere: string;
  platforms: PlatformData[];
  fragments: FragmentData[];
  exitX: number;
};

const chapters: ChapterData[] = [
  {
    title: "THE FIRST BREATH",
    subtitle: "Something begins where nothing was.",
    atmosphere: "void",
    platforms: [
      {x:0,y:0,w:10},{x:12,y:0.4,w:3},{x:17,y:1.1,w:3},{x:22,y:0.2,w:4},
      {x:29,y:1.2,w:3},{x:35,y:0.1,w:4},{x:42,y:0.9,w:3},{x:48,y:0.1,w:4},
      {x:55,y:1.3,w:3},{x:62,y:0.2,w:5},{x:71,y:0.8,w:4},{x:79,y:0,w:8}
    ],
    fragments: [{x:19,y:2.3},{x:37,y:1.6},{x:57,y:2.2}],
    exitX: 82
  },
  {
    title: "THE FRACTURE",
    subtitle: "Even the shape of a world can break.",
    atmosphere: "fracture",
    platforms: [
      {x:0,y:0,w:8},{x:10,y:1,w:3},{x:16,y:2,w:3,kind:"fragile"},{x:22,y:0.4,w:3},
      {x:28,y:1.8,w:3},{x:34,y:0.2,w:3,kind:"fragile"},{x:40,y:2.3,w:4},{x:48,y:0.5,w:3},
      {x:55,y:1.7,w:3},{x:62,y:0,w:4},{x:70,y:1.3,w:3},{x:77,y:0,w:8}
    ],
    fragments: [{x:17,y:3},{x:42,y:3.3},{x:72,y:2.2}],
    exitX: 81
  },
  {
    title: "THE SILENCE OF TIME",
    subtitle: "The past does not disappear. It waits.",
    atmosphere: "time",
    platforms: [
      {x:0,y:0,w:9},{x:11,y:0.8,w:3},{x:17,y:1.6,w:3},{x:23,y:0.4,w:4},
      {x:30,y:1.5,w:3},{x:36,y:2.3,w:3},{x:42,y:0.5,w:4},{x:50,y:1.4,w:3},
      {x:56,y:0.2,w:3},{x:62,y:1.2,w:4},{x:70,y:0.2,w:3},{x:77,y:0,w:8}
    ],
    fragments: [{x:18,y:2.5},{x:38,y:3.2},{x:64,y:2.2}],
    exitX: 81
  },
  {
    title: "THE MIRROR",
    subtitle: "The thing following you has your shape.",
    atmosphere: "mirror",
    platforms: [
      {x:0,y:0,w:9},{x:11,y:1.4,w:3},{x:17,y:0.2,w:3},{x:23,y:1.8,w:3},
      {x:29,y:0.5,w:4},{x:36,y:1.8,w:3},{x:42,y:0.3,w:3},{x:48,y:1.6,w:4},
      {x:56,y:0.2,w:3},{x:62,y:1.5,w:3},{x:69,y:0.2,w:4},{x:77,y:0,w:8}
    ],
    fragments: [{x:18,y:1.3},{x:44,y:1.5},{x:64,y:2.4}],
    exitX: 81
  },
  {
    title: "THE COLLAPSE",
    subtitle: "What falls away makes room for what remains.",
    atmosphere: "collapse",
    platforms: [
      {x:0,y:0,w:8},{x:10,y:1.4,w:3,kind:"fragile"},{x:16,y:0.2,w:3,kind:"fragile"},
      {x:22,y:1.8,w:3,kind:"fragile"},{x:28,y:0.4,w:3},{x:34,y:2,w:3,kind:"fragile"},
      {x:40,y:0.3,w:3},{x:46,y:1.5,w:3,kind:"fragile"},{x:52,y:0.2,w:4},
      {x:60,y:1.7,w:3},{x:67,y:0.2,w:4},{x:76,y:0,w:9}
    ],
    fragments: [{x:23,y:2.7},{x:53,y:1.2},{x:70,y:2.2}],
    exitX: 81
  },
  {
    title: "THE INFINITE",
    subtitle: "A path can be endless without being lost.",
    atmosphere: "infinite",
    platforms: [
      {x:0,y:0,w:9},{x:11,y:1,w:3},{x:17,y:2,w:3},{x:23,y:0.5,w:4},
      {x:30,y:1.8,w:3},{x:36,y:0.4,w:3},{x:42,y:2.2,w:4},{x:50,y:0.4,w:3},
      {x:56,y:1.7,w:3},{x:62,y:0.3,w:4},{x:70,y:1.8,w:3},{x:77,y:0,w:9}
    ],
    fragments: [{x:18,y:3},{x:44,y:3.2},{x:72,y:2.8}],
    exitX: 82
  },
  {
    title: "THE RETURN",
    subtitle: "There was never an end.",
    atmosphere: "return",
    platforms: [
      {x:0,y:0,w:11},{x:13,y:0.3,w:4},{x:20,y:0.3,w:5},{x:28,y:0.3,w:5},
      {x:36,y:0.3,w:5},{x:44,y:0.3,w:5},{x:52,y:0.3,w:5},{x:60,y:0.3,w:5},
      {x:68,y:0.3,w:5},{x:76,y:0.3,w:12}
    ],
    fragments: [{x:22,y:1.8},{x:46,y:1.8},{x:70,y:1.8}],
    exitX: 83
  }
];

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

class OriginalScore {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer = 0;
  private note = 0;
  private readonly motif = [110, 146.83, 164.81, 220];

  start(): void {
    if (this.context) {
      void this.context.resume();
      return;
    }
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) return;
    this.context = new AudioContextClass();
    this.master = this.context.createGain();
    this.master.gain.value = 0.12;
    this.master.connect(this.context.destination);
    this.playDrone();
  }

  private playDrone(): void {
    if (!this.context || !this.master) return;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = "sine";
    osc.frequency.value = 55;
    gain.gain.value = 0.045;
    osc.connect(gain);
    gain.connect(this.master);
    osc.start();
  }

  update(delta: number, active: boolean): void {
    if (!active || !this.context || !this.master) return;
    this.timer += delta;
    if (this.timer < 2.8) return;
    this.timer = 0;
    const frequency = this.motif[this.note % this.motif.length] ?? 110;
    this.note += 1;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(frequency, this.context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(frequency * 0.5, this.context.currentTime + 2.2);
    gain.gain.setValueAtTime(0.0001, this.context.currentTime);
    gain.gain.linearRampToValueAtTime(0.045, this.context.currentTime + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.context.currentTime + 2.4);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start();
    osc.stop(this.context.currentTime + 2.5);
  }
}

export class InfinityGame {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 220);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly clock = new THREE.Clock();
  private readonly score = new OriginalScore();
  private readonly keys = new Set<string>();
  private readonly world = new THREE.Group();
  private readonly platforms: Array<{mesh: THREE.Mesh; data: PlatformData; broken: number}> = [];
  private readonly fragments: Array<{mesh: THREE.Mesh; x: number; y: number; collected: boolean}> = [];
  private readonly particles: THREE.Points;
  private readonly dot = new THREE.Group();
  private readonly body: THREE.Mesh;
  private readonly leftLeg: THREE.Group;
  private readonly rightLeg: THREE.Group;
  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly cosmos = new THREE.Group();
  private readonly core: THREE.PointLight;
  private readonly echo: THREE.Mesh;
  private readonly hud: HTMLDivElement;
  private readonly overlay: HTMLDivElement;
  private readonly prompt: HTMLDivElement;
  private readonly touchControls: HTMLDivElement;
  private readonly audioButton: HTMLButtonElement;
  private chapterIndex = 0;
  private x = 0;
  private y = 0.1;
  private vx = 0;
  private vy = 0;
  private grounded = false;
  private coyote = 0;
  private jumpBuffer = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private slowTimer = 0;
  private checkpointX = 0;
  private deaths = 0;
  private collected = 0;
  private started = false;
  private paused = false;
  private won = false;
  private touchLeft = false;
  private touchRight = false;
  private lastEchoX = 0;
  private elapsed = 0;

  constructor(canvas: HTMLCanvasElement, root: HTMLDivElement) {
    this.scene.background = new THREE.Color(0x000000);
    this.scene.fog = new THREE.FogExp2(0x000000, 0.012);
    this.camera.position.set(0, 4, 13);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.42));
    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(-4, 9, 6);
    this.scene.add(key);
    this.scene.add(this.world);
    this.scene.add(this.cosmos);

    const starsGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(1500 * 3);
    for (let i = 0; i < 1500; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 150;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 55;
      positions[i * 3 + 2] = -Math.random() * 90 - 10;
    }
    starsGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.particles = new THREE.Points(starsGeometry, new THREE.PointsMaterial({ color: 0xaaaaaa, size: 0.035, transparent: true, opacity: 0.5 }));
    this.scene.add(this.particles);

    const material = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.36 });
    // DOT is a small traveller, deliberately dwarfed by the cosmic scale.
    this.dot.scale.setScalar(0.58);
    this.body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.28, 5, 12), material);
    this.body.position.y = 0.49;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), material);
    head.position.y = 0.91;

    const limbMat = material;
    const legGeometry = new THREE.CapsuleGeometry(0.055, 0.26, 3, 8);
    this.leftLeg = new THREE.Group();
    this.rightLeg = new THREE.Group();
    this.leftLeg.position.set(-0.10, 0.30, 0);
    this.rightLeg.position.set(0.10, 0.30, 0);
    const leftLegMesh = new THREE.Mesh(legGeometry, limbMat);
    const rightLegMesh = new THREE.Mesh(legGeometry, limbMat);
    leftLegMesh.position.y = -0.15;
    rightLegMesh.position.y = -0.15;
    this.leftLeg.add(leftLegMesh);
    this.rightLeg.add(rightLegMesh);

    const armGeometry = new THREE.CapsuleGeometry(0.045, 0.22, 3, 8);
    this.leftArm = new THREE.Group();
    this.rightArm = new THREE.Group();
    this.leftArm.position.set(-0.18, 0.66, 0);
    this.rightArm.position.set(0.18, 0.66, 0);
    const leftArmMesh = new THREE.Mesh(armGeometry, limbMat);
    const rightArmMesh = new THREE.Mesh(armGeometry, limbMat);
    leftArmMesh.position.y = -0.13;
    rightArmMesh.position.y = -0.13;
    this.leftArm.add(leftArmMesh);
    this.rightArm.add(rightArmMesh);
    this.dot.add(this.body, head, this.leftLeg, this.rightLeg, this.leftArm, this.rightArm);
    this.core = new THREE.PointLight(0xffffff, 1.3, 3.2);
    this.core.position.set(0, 0.7, 0.18);
    this.dot.add(this.core);
    this.scene.add(this.dot);

    this.echo = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.48, 5, 12), new THREE.MeshBasicMaterial({ color: 0x999999, transparent: true, opacity: 0.28 }));
    this.echo.visible = false;
    this.scene.add(this.echo);

    this.hud = document.createElement("div");
    this.hud.className = "hud";
    this.hud.innerHTML = '<div class="hud-chapter"></div><div class="hud-right"><span class="hud-fragments">◇ 0 / 3</span><span class="hud-deaths">FALLS 0</span><button class="hud-pause" aria-label="Pause">Ⅱ</button></div>';
    root.append(this.hud);
    this.overlay = document.createElement("div");
    this.overlay.className = "overlay";
    root.append(this.overlay);
    this.prompt = document.createElement("div");
    this.prompt.className = "world-prompt";
    root.append(this.prompt);
    this.touchControls = document.createElement("div");
    this.touchControls.className = "touch-controls";
    this.touchControls.innerHTML = '<button data-control="left">←</button><button data-control="right">→</button><div class="touch-spacer"></div><button data-control="dash">◇</button><button data-control="jump">↑</button>';
    root.append(this.touchControls);
    this.audioButton = document.createElement("button");
    this.audioButton.className = "audio-button";
    this.audioButton.textContent = "SOUND OFF";
    root.append(this.audioButton);
    this.audioButton.addEventListener("click", () => {
      this.score.start();
      this.audioButton.textContent = "SOUND ON";
      this.audioButton.classList.add("is-on");
    });

    this.bindInput();
    this.loadChapter(0);
    this.showTitle();
    window.addEventListener("resize", this.resize);
    this.renderer.setAnimationLoop(this.frame);
  }

  private bindInput(): void {
    window.addEventListener("keydown", (event) => {
      this.keys.add(event.code);
      if (["Space", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
      if (event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW") this.jumpBuffer = 0.14;
      if (event.code === "ShiftLeft" || event.code === "ShiftRight" || event.code === "KeyK") this.tryDash();
      if (event.code === "KeyQ") this.slowTimer = 1.8;
      if (event.code === "Escape" || event.code === "KeyP") this.togglePause();
      if (event.code === "Enter" && !this.started) this.start();
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.code));
    this.touchControls.querySelectorAll<HTMLButtonElement>("button[data-control]").forEach((button) => {
      const control = button.dataset.control;
      const set = (value: boolean) => {
        if (control === "left") this.touchLeft = value;
        if (control === "right") this.touchRight = value;
        if (control === "jump" && value) this.jumpBuffer = 0.14;
        if (control === "dash" && value) this.tryDash();
      };
      button.addEventListener("pointerdown", (event) => { event.preventDefault(); button.setPointerCapture(event.pointerId); set(true); });
      button.addEventListener("pointerup", () => set(false));
      button.addEventListener("pointercancel", () => set(false));
      button.addEventListener("lostpointercapture", () => set(false));
    });
    this.hud.querySelector(".hud-pause")?.addEventListener("click", () => this.togglePause());
    this.overlay.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      if (target.closest("[data-action='start']")) this.start();
      if (target.closest("[data-action='resume']")) this.togglePause(false);
      if (target.closest("[data-action='restart']")) this.restartChapter();
      if (target.closest("[data-action='next']")) this.nextChapter();
    });
  }

  private showTitle(): void {
    this.overlay.innerHTML = '<div class="title-card"><div class="eyebrow">A COSMIC JOURNEY THROUGH EXISTENCE</div><h1>INFINITY</h1><p class="tagline">THE JOURNEY HAS NO END</p><p class="story-line">One small life. One impossible question: where does the universe end — and what is my purpose?</p><button class="primary-button" data-action="start">BEGIN THE JOURNEY</button><div class="title-controls">MOVE A / D OR ← → &nbsp; · &nbsp; JUMP SPACE &nbsp; · &nbsp; DASH SHIFT &nbsp; · &nbsp; SLOW TIME Q</div></div>';
    this.overlay.classList.remove("hidden");
  }

  private start(): void {
    if (this.started) return;
    this.started = true;
    this.score.start();
    this.audioButton.textContent = "SOUND ON";
    this.audioButton.classList.add("is-on");
    this.overlay.classList.add("hidden");
    this.prompt.textContent = "Move toward the light.";
    window.setTimeout(() => { this.prompt.textContent = ""; }, 3600);
  }

  private togglePause(force?: boolean): void {
    if (!this.started || this.won) return;
    this.paused = force ?? !this.paused;
    if (this.paused) {
      this.overlay.innerHTML = '<div class="dialog-card"><div class="eyebrow">THE VOID IS WAITING</div><h2>PAUSED</h2><button class="primary-button" data-action="resume">CONTINUE</button><button class="secondary-button" data-action="restart">RESTART CHAPTER</button></div>';
      this.overlay.classList.remove("hidden");
    } else {
      this.overlay.classList.add("hidden");
    }
  }

  private loadChapter(index: number): void {
    this.chapterIndex = clamp(index, 0, chapters.length - 1);
    const chapter = chapters[this.chapterIndex];
    this.world.clear();
    this.cosmos.clear();
    this.buildCosmos(this.chapterIndex);
    this.platforms.length = 0;
    this.fragments.length = 0;
    this.collected = 0;
    this.x = 0;
    this.y = 0.1;
    this.vx = 0;
    this.vy = 0;
    this.checkpointX = 0;
    this.grounded = false;
    this.won = false;
    const fracture = chapter.atmosphere === "fracture" || chapter.atmosphere === "collapse";
    this.scene.fog = new THREE.FogExp2(0x000000, chapter.atmosphere === "infinite" ? 0.006 : 0.012);
    const platformMat = new THREE.MeshStandardMaterial({ color: fracture ? 0x8d8d8d : 0xd8d8d8, roughness: 0.78, metalness: 0.12 });
    for (const data of chapter.platforms) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(data.w, data.h ?? 0.28, 2.7), platformMat);
      mesh.position.set(data.x + data.w / 2, data.y - 0.14, 0);
      mesh.userData.kind = data.kind ?? "solid";
      this.world.add(mesh);
      this.platforms.push({ mesh, data, broken: 0 });
    }
    const fragmentMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const data of chapter.fragments) {
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), fragmentMat);
      mesh.position.set(data.x, data.y, 0);
      this.world.add(mesh);
      this.fragments.push({ mesh, x: data.x, y: data.y, collected: false });
    }
    const portal = new THREE.Group();
    const curve = new THREE.EllipseCurve(0, 0, 1.05, 1.55, 0, Math.PI * 2, false, 0);
    const points = curve.getPoints(80).map((p) => new THREE.Vector3(p.x, p.y, 0));
    const ring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 120, 0.045, 8, true), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    portal.add(ring);
    portal.position.set(chapter.exitX, 1.6, 0);
    this.world.add(portal);
    portal.userData.isExit = true;
    const portalLight = new THREE.PointLight(0xffffff, 2.1, 9);
    portalLight.position.copy(portal.position);
    this.scene.add(portalLight);
    this.world.userData.portalLight = portalLight;
    const title = this.hud.querySelector(".hud-chapter");
    if (title) title.textContent = String(this.chapterIndex + 1).padStart(2, "0") + " / 07   " + chapter.title;
    this.updateHud();
    this.prompt.textContent = chapter.subtitle;
    window.setTimeout(() => { this.prompt.textContent = ""; }, 3600);
    this.dot.position.set(this.x, this.y, 0);
  }

  private buildCosmos(chapterIndex: number): void {
    const palettes = [
      [0x29384d, 0x55515d, 0x27394a, 0x77717a],
      [0x51434a, 0x343b4a, 0x5b5551, 0x303541],
      [0x344c5c, 0x4a465e, 0x29384d, 0x77717a],
      [0x4a465e, 0x343b4a, 0x5b5551, 0x29384d],
      [0x51434a, 0x303541, 0x5b5551, 0x343b4a],
      [0x344c5c, 0x4a465e, 0x29384d, 0x77717a],
      [0x29384d, 0x55515d, 0x27394a, 0x77717a]
    ][chapterIndex] ?? [0x29384d, 0x55515d, 0x27394a, 0x77717a];

    // Distant planets, moons and orbital rings create a sense of immense scale.
    const worlds = [
      { x: 8, y: 7, z: -24, radius: 3.1 },
      { x: 24, y: -4.5, z: -29, radius: 2.0 },
      { x: 43, y: 8.5, z: -34, radius: 4.0 },
      { x: 62, y: -3.5, z: -27, radius: 2.7 },
      { x: 78, y: 6, z: -38, radius: 3.4 }
    ];
    worlds.forEach((world, i) => {
      const color = palettes[i % palettes.length] ?? 0x444455;
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(world.radius, 32, 24),
        new THREE.MeshStandardMaterial({ color, roughness: 0.94, metalness: 0.02, emissive: color, emissiveIntensity: 0.08 })
      );
      planet.position.set(world.x, world.y, world.z);
      this.cosmos.add(planet);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(world.radius * 1.48, 0.025, 5, 96),
        new THREE.MeshBasicMaterial({ color: 0xb5b5c0, transparent: true, opacity: 0.34 })
      );
      ring.position.copy(planet.position);
      ring.rotation.set(0.6 + i * 0.13, 0.22, 0.18);
      this.cosmos.add(ring);
    });

    // A spiral galaxy far beyond the route.
    const galaxyPositions: number[] = [];
    for (let i = 0; i < 1100; i++) {
      const arm = i % 3;
      const radius = 1 + Math.random() * 7;
      const angle = arm * Math.PI * 2 / 3 + radius * 0.76 + (Math.random() - 0.5) * 0.4;
      galaxyPositions.push(55 + Math.cos(angle) * radius, 8 + Math.sin(angle) * radius * 0.48, -46 + (Math.random() - 0.5));
    }
    const galaxyGeometry = new THREE.BufferGeometry();
    galaxyGeometry.setAttribute("position", new THREE.Float32BufferAttribute(galaxyPositions, 3));
    this.cosmos.add(new THREE.Points(galaxyGeometry, new THREE.PointsMaterial({ color: 0xd2d2df, size: 0.06, transparent: true, opacity: 0.78 })));

    // Scattered ancient debris along the traveller's route.
    for (let i = 0; i < 42; i++) {
      const shard = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.12 + Math.random() * 0.2, 0),
        new THREE.MeshStandardMaterial({ color: 0x777b86, roughness: 0.92 })
      );
      shard.position.set(5 + i * 1.95, 2.5 + Math.sin(i * 1.7) * 4.2, -8 - (i % 6) * 2.3);
      shard.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
      this.cosmos.add(shard);
    }
  }

  private updateHud(): void {
    const fragments = this.hud.querySelector(".hud-fragments");
    const deaths = this.hud.querySelector(".hud-deaths");
    if (fragments) fragments.textContent = "◇ " + this.collected + " / 3";
    if (deaths) deaths.textContent = "FALLS " + this.deaths;
  }

  private tryDash(): void {
    if (!this.started || this.paused || this.dashCooldown > 0) return;
    const direction = this.inputX() || (this.body.rotation.y > 0 ? -1 : 1);
    this.vx = direction * 13;
    this.vy = Math.max(this.vy, 0.5);
    this.dashTimer = 0.16;
    this.dashCooldown = 0.72;
  }

  private inputX(): number {
    const pad = Array.from(navigator.getGamepads?.() ?? []).find((p) => p !== null);
    const padX = pad?.axes[0] ?? 0;
    const keyboard = Number(this.keys.has("KeyD") || this.keys.has("ArrowRight") || this.touchRight) -
      Number(this.keys.has("KeyA") || this.keys.has("ArrowLeft") || this.touchLeft);
    return Math.abs(padX) > 0.18 ? padX : keyboard;
  }

  private resetPlayer(): void {
    this.deaths += 1;
    this.x = this.checkpointX;
    this.y = 2.2;
    this.vx = 0;
    this.vy = 0;
    this.dashTimer = 0;
    this.updateHud();
    this.prompt.textContent = "A fall is not the end.";
    window.setTimeout(() => { this.prompt.textContent = ""; }, 1800);
  }

  private restartChapter(): void {
    this.deaths = 0;
    this.loadChapter(this.chapterIndex);
    this.paused = false;
    this.started = true;
    this.overlay.classList.add("hidden");
  }

  private nextChapter(): void {
    if (this.chapterIndex === chapters.length - 1) {
      this.overlay.innerHTML = '<div class="dialog-card ending-card"><div class="eyebrow">THE JOURNEY CONTINUES</div><h2>THERE WAS<br>NEVER AN END.</h2><p>The point of light returns to the dark. Somewhere, another beginning waits.</p><button class="primary-button" data-action="restart">RETURN TO THE BEGINNING</button></div>';
      this.chapterIndex = 0;
      return;
    }
    this.loadChapter(this.chapterIndex + 1);
    this.overlay.classList.add("hidden");
  }

  private checkCollisions(previousY: number): void {
    const halfWidth = 0.18;
    const feet = this.y;
    let landed = false;
    for (const platform of this.platforms) {
      const d = platform.data;
      const left = d.x;
      const right = d.x + d.w;
      const top = d.y;
      if (this.x + halfWidth > left && this.x - halfWidth < right &&
          previousY >= top - 0.08 && feet <= top && this.vy <= 0) {
        this.y = top;
        this.vy = 0;
        landed = true;
        if (d.kind === "fragile") {
          platform.broken += 0.016;
          if (platform.broken > 0.8) {
            platform.mesh.visible = false;
            platform.data.y = -100;
          }
        }
        if (this.x - this.checkpointX > 14) this.checkpointX = Math.floor(this.x / 14) * 14;
        break;
      }
    }
    this.grounded = landed;
    if (landed) this.coyote = 0.11;
  }

  private collectFragments(): void {
    for (const fragment of this.fragments) {
      if (fragment.collected) continue;
      if (Math.hypot(this.x - fragment.x, this.y + 0.8 - fragment.y) < 1.0) {
        fragment.collected = true;
        fragment.mesh.visible = false;
        this.collected += 1;
        this.updateHud();
        this.prompt.textContent = "A memory returns.";
        window.setTimeout(() => { this.prompt.textContent = ""; }, 1400);
      }
    }
  }

  private frame = (): void => {
    const dt = Math.min(this.clock.getDelta(), 0.033);
    this.elapsed += dt;
    if (this.started && !this.paused && !this.won) this.update(dt);
    this.score.update(dt, this.started && !this.paused);
    this.renderer.render(this.scene, this.camera);
  };

  private update(dt: number): void {
    const chapter = chapters[this.chapterIndex];
    const pad = Array.from(navigator.getGamepads?.() ?? []).find((p) => p !== null);
    if (pad?.buttons[0]?.pressed) this.jumpBuffer = 0.12;
    if (pad?.buttons[1]?.pressed) this.tryDash();
    if (pad?.buttons[2]?.pressed) this.slowTimer = Math.max(this.slowTimer, 0.1);
    const input = this.inputX();
    const slow = this.slowTimer > 0 || this.keys.has("KeyQ");
    if (this.slowTimer > 0) this.slowTimer -= dt;
    const timeScale = slow ? 0.48 : 1;
    const step = dt * timeScale;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.dashTimer = Math.max(0, this.dashTimer - dt);

    if (this.dashTimer <= 0) {
      const target = input * 6.2;
      this.vx = THREE.MathUtils.damp(this.vx, target, this.grounded ? 15 : 6, step);
    }
    if (this.jumpBuffer > 0 && (this.grounded || this.coyote > 0)) {
      this.vy = 8.2;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
    }
    const previousY = this.y;
    this.vy -= 19 * step;
    this.x += this.vx * step;
    this.y += this.vy * step;
    this.checkCollisions(previousY);
    this.x = Math.max(-0.4, this.x);
    if (this.y < -8) this.resetPlayer();
    this.collectFragments();

    const portalX = chapter.exitX;
    if (this.x > portalX - 1.1 && this.y < 3.5 && this.collected >= 1) {
      this.won = true;
      this.overlay.innerHTML = '<div class="dialog-card"><div class="eyebrow">MEMORY FRAGMENTS RECOVERED</div><h2>' + chapter.title + '</h2><p>' + chapter.subtitle + '</p><button class="primary-button" data-action="next">' + (this.chapterIndex === 6 ? "COMPLETE THE CYCLE" : "ENTER THE NEXT WORLD") + '</button></div>';
      this.overlay.classList.remove("hidden");
    }
    const moving = this.grounded && Math.abs(input) > 0.08;
    const runCycle = moving ? Math.sin(this.elapsed * 14) : 0;
    const runBob = moving ? Math.abs(runCycle) * 0.055 : Math.sin(this.elapsed * 2.1) * 0.012;
    this.dot.position.set(this.x, this.y + runBob, 0);
    this.body.rotation.z = THREE.MathUtils.damp(this.body.rotation.z, -input * 0.08, 8, dt);
    this.dot.rotation.y = input < -0.1 ? Math.PI : input > 0.1 ? 0 : this.dot.rotation.y;
    this.leftLeg.rotation.x = moving ? runCycle * 0.72 : 0;
    this.rightLeg.rotation.x = moving ? -runCycle * 0.72 : 0;
    this.leftArm.rotation.x = moving ? -runCycle * 0.58 : Math.sin(this.elapsed * 1.8) * 0.025;
    this.rightArm.rotation.x = moving ? runCycle * 0.58 : -Math.sin(this.elapsed * 1.8) * 0.025;
    this.body.scale.y = 1 + Math.sin(this.elapsed * (moving ? 14 : 4)) * 0.018;
    this.core.intensity = 1.25 + Math.sin(this.elapsed * 1.8) * 0.25;
    this.lastEchoX += (this.x - this.lastEchoX) * (1 - Math.exp(-1.2 * dt));
    this.echo.position.set(this.lastEchoX - 2.8, this.y, -0.12);
    this.echo.visible = this.chapterIndex >= 1 && this.x > 24;
    (this.echo.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(this.elapsed * 2) * 0.08;
    this.fragments.forEach((f) => {
      if (!f.collected) f.mesh.rotation.y += dt * 0.9;
      if (!f.collected) f.mesh.position.y = f.y + Math.sin(this.elapsed * 2 + f.x) * 0.12;
    });
    const light = this.world.userData.portalLight as THREE.PointLight | undefined;
    if (light) light.intensity = 1.5 + Math.sin(this.elapsed * 2) * 0.5;
    this.particles.rotation.y = this.elapsed * 0.002;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.x + 2.3, 2.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 4.2 + this.y * 0.28, 2.0, dt);
    this.camera.lookAt(this.x + 3.4, 1.2 + this.y * 0.2, -5);
  }

  private resize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  };
}
