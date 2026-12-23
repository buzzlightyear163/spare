import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Voxel = { x: number; y: number; z: number; part: number; shade: number };
export type Model = { voxels: Voxel[]; colors: string[]; height: number; floor: number; tilt: number; yaw: number };
export const PARTS = ['#ffa800', '#ff1f55', '#00a368', '#1650ff', '#0c0c10'];
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

class Blocks {
  m = new Map<string, Voxel>();
  put(x: number, y: number, z: number, part: number) { this.m.set(`${x},${y},${z}`, { x, y, z, part, shade: 1 }); }
  /** A box; `cut` 2 trims its edges by one block, 3 only its corners. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, part: number, cut = 0) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const e = +(x === x0 || x === x1) + +(y === y0 || y === y1) + +(z === z0 || z === z1);
      if (!cut || e < cut) this.put(x, y, z, part);
    }
  }
  drop(x: number, y: number, z: number) { this.m.delete(`${x},${y},${z}`); }
  /** Only what can be seen, with corners a little darker, as in a real toy. */
  skin(): Voxel[] {
    const at = (x: number, y: number, z: number) => this.m.get(`${x},${y},${z}`), out: Voxel[] = [];
    for (const v of this.m.values()) {
      let open = false, near = 0;
      for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (at(v.x + a, v.y + b, v.z + c)?.part !== v.part) open = true;
      if (!open) continue;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (at(v.x + a, v.y + b, v.z + c)) near++;
      v.shade = 1 - Math.max(0, near - 17) * 0.035;
      out.push(v);
    }
    return out;
  }
}

function keyBlocks(): Blocks {
  const k = new Blocks();
  for (let x = -11; x <= 11; x++) for (let y = -11; y <= 11; y++) for (let z = -3; z <= 3; z++) {
    const az = Math.abs(z), r = Math.hypot(x, y), hole = Math.hypot(x, y - 4);
    const edge = az === 3 ? 9.6 : az === 2 ? 10.6 : 11.3, inn = az === 3 ? 4.2 : 3.2;
    if (az === 3 && r < 7.7 && hole > 5.3) continue;
    if (r <= edge && hole >= inn) k.put(x, y + 14, z, 0);
  }
  k.box(-3, 3, -19, 0, -2, 2, 2, 2);
  k.box(-6, 6, 0, 4, -4, 4, 1, 2);
  k.box(4, 9, -11, -7, -2, 2, 3, 2); k.box(3, 4, -10, -8, -1, 1, 3);
  k.box(4, 11, -19, -14, -2, 2, 4, 2); k.box(3, 4, -18, -15, -1, 1, 4);
  return k;
}
export const keyModel = (): Model => ({ voxels: keyBlocks().skin(), colors: PARTS, height: 60, floor: -23.5, tilt: -0.2, yaw: -0.5 });

/** A printed sheet with a small key, lines of text and a code square. */
export function paperModel(): Model {
  const b = new Blocks();
  b.box(-12, 12, -17, 17, -1, 0, 0);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6 - i; j++) for (const z of [-1, 0]) b.drop(12 - i, 17 - j, z);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6 - i; j++) b.put(7 + j, 12 + i, 1, 1);
  const icon = ['.000..', '00000.', '00.00.', '00000.', '.000..', '11111.', '..2...', '..2...', '..233.', '..2...', '..2444', '..2444'];
  icon.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') b.put(-9 + x, 14 - y, 1, 2 + +c); }));
  for (const [y, w] of [[8, 8], [5, 10]]) b.box(0, w, y, y, 1, 1, 7);
  for (const [y, w] of [[-1, 9], [-4, 9], [-7, 5], [-10, 9], [-13, 7]]) b.box(1, 1 + w, y, y, 1, 1, 7);
  const code = ['###.#.###', '#.#..##.#', '###.#.###', '...##.#..', '#.#.###.#', '.##..#.#.', '###.##..#', '#.#.#.##.', '###..#.##'];
  code.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') b.put(-10 + x, -5 - y, 1, 6); }));
  return { voxels: b.skin(), colors: ['#eeeef2', '#c9c9d2', ...PARTS, '#b9b9c4'], height: 47, floor: -18.5, tilt: -0.06, yaw: -0.55 };
}

/** The key in three pieces, one for each friend. */
export function splitModel(): Model {
  const k = keyBlocks(), b = new Blocks();
  for (const v of k.m.values()) {
    const zig = (v.x + 40) % 4 < 2 ? 1 : 0;
    if (v.y > 9 + zig) b.put(v.x - 5, v.y + 3, v.z, v.part);
    else if (v.y > -5 + zig) b.put(v.x + 6, v.y, v.z, v.part);
    else b.put(v.x - 5, v.y - 3, v.z, v.part);
  }
  return { voxels: b.skin(), colors: PARTS, height: 64, floor: -25, tilt: -0.1, yaw: -0.5 };
}

/** A small safe with a dial. */
export function vaultModel(): Model {
  const b = new Blocks();
  b.box(-14, 14, -13, 14, -9, 8, 0, 2);
  for (let x = -11; x <= 11; x++) for (let y = -10; y <= 11; y++) b.drop(x, y, 8);
  b.box(-10, 10, -9, 10, 7, 8, 1);
  for (const [x, y] of [[-10, -9], [10, -9], [-10, 10], [10, 10]]) b.drop(x, y, 8);
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const r = Math.hypot(x, y); if (r <= 5.6) b.put(x - 1, y + 1, 9, 2); if (r <= 4.6 && r >= 3) b.put(x - 1, y + 1, 10, 2); }
  b.box(-2, 0, 0, 2, 9, 11, 3); b.put(-1, 4, 10, 3); b.put(-1, 5, 10, 3);
  b.box(7, 8, -2, 4, 9, 10, 4);
  for (const y of [-6, 5]) b.box(-12, -11, y, y + 3, 8, 9, 5);
  for (const x of [-11, 8]) b.box(x, x + 3, -16, -14, -6, 5, 5);
  return { voxels: b.skin(), colors: ['#1650ff', '#e9e9ee', '#ffa800', '#ff1f55', '#00a368', '#0c0c10'], height: 47, floor: -16.5, tilt: 0, yaw: -0.55 };
}

const ease = (t: number) => 1 - Math.pow(1 - t, 4);
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const LIFT = [[0, 6, 0], [0, 0, 7], [-7, 0, 0], [7, 0, 0], [7, 0, 0]];
const M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), E = new T.Euler();

/** One block toy that puts itself together from flying blocks. */
export class Toy {
  scene = new T.Scene(); turn = new T.Group(); mesh: T.InstancedMesh; ghost?: T.InstancedMesh; shadow: T.Mesh;
  /** When each part starts to fly in; Infinity waits. */
  start: number[]; push: number[]; want: number[];
  private flights: { from: T.Vector3; spin: T.Vector3; delay: number }[];
  constructor(public model: Model, env: T.Texture, opts: { waits?: boolean; spread?: number } = {}) {
    const { voxels, colors } = model, spread = opts.spread ?? 1;
    this.scene.environment = env; this.scene.environmentIntensity = 0.5;
    const sun = new T.DirectionalLight('#ffffff', 2);
    sun.position.set(-26, 44, 48); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 45, bottom: -45, near: 1, far: 180 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; sun.shadow.radius = 5;
    this.scene.add(sun);
    const geo = new RoundedBoxGeometry(0.998, 0.998, 0.998, 1, 0.07);
    this.mesh = new T.InstancedMesh(geo, new T.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.35 }), voxels.length);
    const tilt = new T.Group(); tilt.rotation.z = model.tilt; tilt.add(this.mesh); this.turn.add(tilt); this.scene.add(this.turn);
    const c = new T.Color();
    if (opts.waits) {
      this.ghost = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: '#f3f3f6', roughness: 0.8 }), voxels.length);
      this.ghost.castShadow = this.ghost.receiveShadow = true; this.ghost.frustumCulled = false; tilt.add(this.ghost);
    }
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.start = colors.map(() => (opts.waits ? Infinity : 0)); this.push = colors.map(() => 0); this.want = colors.map(() => 0);
    const low = Math.min(...voxels.map(v => v.y));
    this.flights = voxels.map((v, i) => {
      this.mesh.setColorAt(i, c.set(colors[v.part]).multiplyScalar(v.shade));
      const a = Math.random() * 6.283, r = (26 + Math.random() * 34) * spread;
      return {
        from: new T.Vector3(Math.cos(a) * r, (Math.random() - 0.5) * 76 * spread, Math.sin(a) * r * 0.7),
        spin: new T.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        delay: (opts.waits || spread < 1 ? 0 : [0.55, 0.4, 0, 0.95, 1.1][v.part] ?? 0) + (v.y - low) / 46 * 0.75 + Math.random() * 0.45,
      };
    });
    const dot = document.createElement('canvas'); dot.width = dot.height = 256;
    const g = dot.getContext('2d')!, fade = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    fade.addColorStop(0, 'rgba(20,20,30,.42)'); fade.addColorStop(0.35, 'rgba(20,20,30,.17)'); fade.addColorStop(1, 'rgba(20,20,30,0)');
    g.fillStyle = fade; g.fillRect(0, 0, 256, 256);
    this.shadow = new T.Mesh(new T.PlaneGeometry(38, 19), new T.MeshBasicMaterial({ map: new T.CanvasTexture(dot), transparent: true, depthWrite: false, toneMapped: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.set(2, model.floor, 0); this.scene.add(this.shadow);
  }
  place(t: number): boolean {
    let busy = false;
    this.model.voxels.forEach((v, i) => {
      const f = this.flights[i], k = clamp((t - this.start[v.part] - f.delay) / 1.5) || 0, e = ease(k), d = LIFT[v.part] ?? LIFT[0], p = this.push[v.part];
      if (k < 1 && this.start[v.part] < Infinity) busy = true;
      P.set(v.x + d[0] * p, v.y + d[1] * p, v.z + d[2] * p);
      if (this.ghost) this.ghost.setMatrixAt(i, M.compose(P, Q.identity(), S.setScalar(e > 0.94 ? 0 : 0.97)));
      P.lerp(f.from, 1 - e);
      Q.setFromEuler(E.set(f.spin.x * (1 - e), f.spin.y * (1 - e), f.spin.z * (1 - e)));
      this.mesh.setMatrixAt(i, M.compose(P, Q, S.setScalar(this.ghost && k <= 0 ? 0 : (0.35 + 0.65 * e) * clamp(t * 4))));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.ghost) this.ghost.instanceMatrix.needsUpdate = true;
    return busy;
  }
  aim(camera: T.PerspectiveCamera, aspect: number) {
    camera.aspect = aspect;
    const need = Math.max(this.model.height, (this.model.height * 0.68) / aspect), dist = need / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, dist * 0.2, dist * 0.98); camera.lookAt(0, this.model.floor / 2 + 11.6 * (this.model.height / 60), 0); camera.updateProjectionMatrix();
  }
}

export function makeRenderer(canvas?: HTMLCanvasElement) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 0.98; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const env = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.05).texture;
  return { r, env };
}

/** The big key: assembles, sways, and can be turned by hand. */
export function mountKey(canvas: HTMLCanvasElement, opts: { waits?: boolean } = {}) {
  const { r, env } = makeRenderer(canvas), toy = new Toy(keyModel(), env, opts), camera = new T.PerspectiveCamera(22, 1, 1, 600);
  const size = () => { const w = canvas.parentElement!.clientWidth, h = canvas.parentElement!.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false); toy.aim(camera, w / h); };
  size(); new ResizeObserver(size).observe(canvas.parentElement!);
  let yaw = 0, held = false, last = 0, seen = true;
  canvas.addEventListener('pointerdown', e => { held = true; last = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (held) { yaw += (e.clientX - last) * 0.011; last = e.clientX; } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { held = false; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);
  let clock = still ? 99 : 0, prev = performance.now(), settled = false;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (!seen) return;
    clock += dt;
    let moving = false;
    toy.want.forEach((w, i) => { const d = w - toy.push[i]; if (Math.abs(d) > 0.002) { toy.push[i] += d * (still ? 1 : Math.min(1, dt * 9)); moving = true; } else toy.push[i] = w; });
    if (!settled || moving) settled = !toy.place(clock) && clock > 1;
    if (!held) yaw *= Math.pow(0.35, dt);
    const intro = still || opts.waits ? 0 : (1 - ease(clamp(clock / 3.2))) * -1.6;
    toy.turn.rotation.y = toy.model.yaw + yaw + intro + (still ? 0 : Math.sin(clock * 0.55) * 0.16);
    const bob = still ? 0 : Math.sin(clock * 1.3) * 0.45; toy.turn.position.y = bob;
    (toy.shadow.material as T.MeshBasicMaterial).opacity = (opts.waits ? 1 : clamp((clock - 1) / 1.8)) * (0.95 - bob * 0.18);
    r.render(toy.scene, camera);
  };
  requestAnimationFrame(frame);
  return {
    lift: (part: number, on: boolean) => { toy.want[part] = on ? 1 : 0; },
    assemble: (part: number) => { if (toy.start[part] === Infinity) { toy.start[part] = still ? -99 : clock; settled = false; } },
    reset: () => { toy.start = toy.start.map(() => Infinity); settled = false; },
  };
}

/** Several small toys that share one graphics context. Each assembles when it scrolls into view and turns under the pointer. */
export function mountCards(list: { canvas: HTMLCanvasElement; model: Model }[]) {
  const { r, env } = makeRenderer(), camera = new T.PerspectiveCamera(22, 1, 1, 600); r.setPixelRatio(1);
  const cards = list.map(({ canvas, model }) => {
    const card = { canvas, toy: new Toy(model, env, { spread: 0.62 }), clock: still ? 99 : 0, seen: false, busy: true, turn: 0, want: 0 };
    const box = canvas.closest('article') ?? canvas;
    box.addEventListener('pointermove', e => { const q = canvas.getBoundingClientRect(); card.want = ((e as PointerEvent).clientX - q.left - q.width / 2) / q.width * 1.5; });
    box.addEventListener('pointerleave', () => { card.want = 0; });
    new IntersectionObserver(([e]) => { card.seen = e.isIntersecting; }, { threshold: 0.3 }).observe(canvas);
    new ResizeObserver(() => { card.busy = true; }).observe(canvas);
    return card;
  });
  let prev = performance.now();
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    for (const c of cards) {
      if (!c.seen) continue;
      const d = c.want - c.turn;
      if (!c.busy && Math.abs(d) < 0.002) continue;
      c.clock += dt; c.turn += d * (still ? 1 : Math.min(1, dt * 7));
      if (c.busy) c.busy = c.toy.place(c.clock) || c.clock < 1;
      const k = Math.min(devicePixelRatio, 2), w = Math.round(c.canvas.clientWidth * k), h = Math.round(c.canvas.clientHeight * k);
      if (!w || !h) continue;
      if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; }
      r.setSize(w, h, false); c.toy.aim(camera, w / h);
      c.toy.turn.rotation.y = c.toy.model.yaw + c.turn;
      (c.toy.shadow.material as T.MeshBasicMaterial).opacity = clamp((c.clock - 0.6) / 1.4);
      r.render(c.toy.scene, camera);
      const g = c.canvas.getContext('2d')!; g.clearRect(0, 0, w, h); g.drawImage(r.domElement, 0, 0);
    }
  };
  requestAnimationFrame(frame);
}
