import {
  BufferAttribute,
  BufferGeometry,
  Color,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector4,
  WebGLRenderer,
} from "three";
import { THEME_EVENT } from "@/lib/theme-script";
import { MENU_EVENT, type MenuEventDetail } from "@/lib/ui-events";

/*
 * The landing's background: a few thousand dots, one of them you.
 *
 *  - At the top they stand in a serpentine queue that keeps shuffling forward.
 *  - Scrolling past the hero sets them free: the line dissolves into a drifting cloud.
 *  - Near the end they settle into a calm, breathing field.
 *
 * Every position is computed in the vertex shader from three precomputed layouts, so each frame
 * the CPU only updates a handful of uniforms. Scroll, pointer, the menu and the theme all feed
 * those uniforms, eased toward their targets.
 */

const ROWS = 9;

const vertex = /* glsl */ `
uniform float uTime, uFlow, uA, uB, uMenu, uWarp, uPixel, uPulse;
uniform vec2 uPointer;
uniform vec4 uQuiet; // the hero copy on screen: NDC centre (xy) and half size (zw)
uniform float uLineX;
attribute float aRow, aU, aSeed, aTint, aYou;
attribute vec2 aJit;
attribute vec3 aFree, aWave;
varying float vAlpha, vTint, vYou;

void main() {
  // The queue: rows across the floor, each flowing the other way, like a serpentine line.
  float dir = mod(aRow, 2.0) < 0.5 ? 1.0 : -1.0;
  float u = fract(aU + uFlow * dir * (1.0 - aYou));
  vec3 line = vec3((u - 0.5) * 12.0 + uLineX, -1.35 + aJit.y, 1.2 - aRow * 1.5 + aJit.x);
  float ends = smoothstep(0.0, 0.07, u) * smoothstep(1.0, 0.93, u);

  vec3 wave = aWave;
  wave.y += sin(wave.x * 0.55 + uTime * 0.9) * 0.35 + cos(wave.z * 0.45 + uTime * 0.7) * 0.3;

  vec3 p = mix(mix(line, aFree, uA), wave, uB);

  float t = uTime * 0.3 + aSeed * 6.2831;
  p += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * (0.03 + 0.22 * uA * (1.0 - uB));

  // The open menu turns the cloud and draws it in.
  float ang = uMenu * (0.35 + aSeed * 0.5);
  p.xz = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * p.xz;
  p *= 1.0 - uMenu * 0.16;

  // Scrolling fast stretches the field in depth.
  p.z += uWarp * (0.5 + aSeed);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  // The pointer pushes nearby dots aside, in screen space so it feels direct.
  vec2 d = gl_Position.xy / gl_Position.w - uPointer;
  gl_Position.xy += normalize(d + 1e-5) * exp(-dot(d, d) * 14.0) * 0.07 * gl_Position.w;

  float depth = -mv.z;
  float beat = aYou * (0.5 + 0.5 * sin(uTime * 2.4));
  float size = 2.8 + aSeed * 3.0 + aYou * (7.0 + 3.0 * beat);
  gl_PointSize = size * (1.0 + uPulse * aSeed) * uPixel * (9.0 / depth);
  vAlpha = clamp(1.25 - depth / 26.0, 0.05, 1.0) * mix(ends, 1.0, max(uA, aYou));
  // Keep the hero copy readable: dots behind it fade while the line is formed.
  vec2 outside = abs(gl_Position.xy / gl_Position.w - uQuiet.xy) - uQuiet.zw;
  float behindCopy = 1.0 - smoothstep(-0.04, 0.14, max(outside.x, outside.y));
  vAlpha *= 1.0 - 0.85 * behindCopy * (1.0 - uA) * (1.0 - aYou);
  vTint = aTint;
  vYou = aYou;
}
`;

const fragment = /* glsl */ `
uniform vec3 uInk, uAccent;
uniform float uOpacity;
varying float vAlpha, vTint, vYou;

void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float edge = smoothstep(0.5, 0.32, d);
  float halo = vYou * smoothstep(0.5, 0.0, d) * 0.45;
  vec3 color = mix(uInk, uAccent, max(vTint, vYou));
  gl_FragColor = vec4(color, edge * vAlpha * mix(uOpacity, 1.0, vYou) + halo);
}
`;

function layouts(count: number) {
  const row = new Float32Array(count);
  const u = new Float32Array(count);
  const jit = new Float32Array(count * 2);
  const free = new Float32Array(count * 3);
  const wave = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const tint = new Float32Array(count);
  const you = new Float32Array(count);
  const cols = Math.ceil(Math.sqrt(count * 1.8));
  const rows = Math.ceil(count / cols);
  for (let i = 0; i < count; i++) {
    row[i] = i % ROWS;
    u[i] = Math.random();
    jit[i * 2] = (Math.random() - 0.5) * 0.36;
    jit[i * 2 + 1] = Math.random() * 0.12;
    // Free: a wide, deep cloud, denser toward the middle.
    const r = Math.pow(Math.random(), 0.7);
    const a = Math.random() * Math.PI * 2;
    free[i * 3] = Math.cos(a) * r * 11;
    free[i * 3 + 1] = (Math.random() - 0.4) * 8;
    free[i * 3 + 2] = 2.5 - Math.random() * 22;
    // Wave: a regular field on the floor.
    wave[i * 3] = ((i % cols) / (cols - 1) - 0.5) * 26;
    wave[i * 3 + 1] = -1.7;
    wave[i * 3 + 2] = 2 - (Math.floor(i / cols) / Math.max(rows - 1, 1)) * 24;
    seed[i] = Math.random();
    tint[i] = Math.random() < 0.08 ? 1 : 0;
  }
  // Dot 0 is you: front row, right of center, held in place while the others move.
  you[0] = 1;
  row[0] = 0;
  u[0] = 0.64;
  free.set([2.4, 0.7, 0.6], 0);
  wave.set([0, -0.9, 0.8], 0);
  return { row, u, jit, free, wave, seed, tint, you };
}

export type SceneOptions = {
  canvas: HTMLCanvasElement;
  count: number;
  /** Leaving this element sets the line free. */
  hero: HTMLElement | null;
  /** Reaching this element settles the field. */
  finale: HTMLElement | null;
  /** Text the dots fade behind, so it stays readable. */
  quiet: HTMLElement | null;
  lowPower: boolean;
};

export function startScene({ canvas, count, hero, finale, quiet, lowPower }: SceneOptions) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1.25 : 1.75));

  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.1, 80);

  const data = layouts(count);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(data.free, 3));
  geometry.setAttribute("aFree", new BufferAttribute(data.free, 3));
  geometry.setAttribute("aWave", new BufferAttribute(data.wave, 3));
  geometry.setAttribute("aJit", new BufferAttribute(data.jit, 2));
  geometry.setAttribute("aRow", new BufferAttribute(data.row, 1));
  geometry.setAttribute("aU", new BufferAttribute(data.u, 1));
  geometry.setAttribute("aSeed", new BufferAttribute(data.seed, 1));
  geometry.setAttribute("aTint", new BufferAttribute(data.tint, 1));
  geometry.setAttribute("aYou", new BufferAttribute(data.you, 1));

  const uniforms = {
    uTime: { value: 0 },
    uFlow: { value: 0 },
    uA: { value: 0 },
    uB: { value: 0 },
    uMenu: { value: 0 },
    uWarp: { value: 0 },
    uPulse: { value: 0 },
    uPixel: { value: renderer.getPixelRatio() },
    uPointer: { value: new Vector2(9, 9) },
    uQuiet: { value: new Vector4(9, 9, 0, 0) },
    uLineX: { value: 2.6 },
    uInk: { value: new Color() },
    uAccent: { value: new Color() },
    uOpacity: { value: 0 },
  };
  const material = new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, transparent: true, depthWrite: false });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  // Targets the frame loop eases toward.
  const target = { ink: new Color(), accent: new Color(), opacity: 0, menu: 0, pointer: new Vector2(9, 9), px: 0, py: 0 };
  const readTheme = (pulse: boolean) => {
    const style = getComputedStyle(document.documentElement);
    target.ink.set(style.getPropertyValue("--particle").trim() || "#f8f9fb");
    target.accent.set(style.getPropertyValue("--accent").trim() || "#7b8fff");
    target.opacity = document.documentElement.dataset.theme === "light" ? 0.42 : 0.55;
    if (pulse) uniforms.uPulse.value = 1;
  };
  readTheme(false);
  uniforms.uInk.value.copy(target.ink);
  uniforms.uAccent.value.copy(target.accent);

  let heroHeight = 1;
  let finaleTop = Infinity;
  const quietBox = { left: 0, top: 0, width: 0, height: 0 };
  const measure = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Portrait screens need a wider lens to keep the queue in frame.
    const portrait = camera.aspect < 1;
    camera.fov = portrait ? 64 : 45;
    // Wide screens: the line runs under the hero ticket, beside the copy. Portrait: centered.
    uniforms.uLineX.value = portrait ? 0 : 2.6;
    if (quiet) {
      const box = quiet.getBoundingClientRect();
      Object.assign(quietBox, { left: box.left, top: box.top + window.scrollY, width: box.width, height: box.height });
    }
    camera.updateProjectionMatrix();
    heroHeight = hero?.offsetHeight || window.innerHeight;
    finaleTop = finale ? finale.getBoundingClientRect().top + window.scrollY : Infinity;
  };
  measure();
  const resizes = new ResizeObserver(measure);
  resizes.observe(canvas);
  resizes.observe(document.body);

  const onTheme = () => readTheme(true);
  const onMenu = (e: Event) => {
    target.menu = (e as CustomEvent<MenuEventDetail>).detail.open ? 1 : 0;
  };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    target.px = (e.clientX / window.innerWidth) * 2 - 1;
    target.py = -((e.clientY / window.innerHeight) * 2 - 1);
    target.pointer.set(target.px, target.py);
  };
  const onLeave = () => target.pointer.set(9, 9);
  window.addEventListener(THEME_EVENT, onTheme);
  window.addEventListener(MENU_EVENT, onMenu);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);

  let last = performance.now();
  let lastY = window.scrollY;
  let warp = 0;
  let frame = 0;
  let camX = 0;
  let camY = 0;
  const ease = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));

  const tick = (now: number) => {
    frame++;
    if (lowPower && frame % 2) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const a = Math.min(Math.max(y / (heroHeight * 0.85), 0), 1);
    const b = Math.min(Math.max((y + vh - finaleTop) / (vh * 0.9), 0), 1);
    const speed = (y - lastY) / Math.max(dt, 1 / 120);
    lastY = y;
    warp = ease(warp, Math.max(-2.5, Math.min(2.5, speed * 0.003)), 6, dt);

    const u = uniforms;
    const vw = window.innerWidth;
    u.uQuiet.value.set(
      ((quietBox.left + quietBox.width / 2) / vw) * 2 - 1,
      1 - ((quietBox.top - y + quietBox.height / 2) / vh) * 2,
      quietBox.width / vw,
      quietBox.height / vh,
    );
    u.uTime.value += dt;
    u.uFlow.value += dt * 0.006;
    u.uA.value = ease(u.uA.value, a, 5, dt);
    u.uB.value = ease(u.uB.value, b, 4, dt);
    u.uMenu.value = ease(u.uMenu.value, target.menu, 3.5, dt);
    u.uWarp.value = warp;
    u.uPulse.value = ease(u.uPulse.value, 0, 2.5, dt);
    u.uPointer.value.lerp(target.pointer, 1 - Math.exp(-10 * dt));
    u.uInk.value.lerp(target.ink, 1 - Math.exp(-5 * dt));
    u.uAccent.value.lerp(target.accent, 1 - Math.exp(-5 * dt));
    // Quieter behind the reading sections in the middle of the page.
    u.uOpacity.value = ease(u.uOpacity.value, target.opacity * (1 - 0.55 * a * (1 - b)), 4, dt);

    // The camera leans toward the pointer and leans in while the menu is open.
    camX = ease(camX, target.px * 0.5, 3, dt);
    camY = ease(camY, target.py * 0.25, 3, dt);
    const portrait = camera.aspect < 1;
    // Seen from above, like a queue hall from a balcony; the view levels out as the line dissolves.
    const lift = 3.4 - 1.6 * u.uA.value;
    camera.position.set(camX, lift - camY - u.uMenu.value * 0.4, (portrait ? 10.5 : 8.5) - u.uMenu.value * 1.6);
    camera.lookAt(portrait ? 0 : 1.2 * (1 - u.uA.value), -1.5 + 1.1 * u.uA.value, -5);
    renderer.render(scene, camera);
  };

  const run = () => renderer.setAnimationLoop(document.hidden ? null : tick);
  const onVisibility = () => {
    last = performance.now();
    run();
  };
  document.addEventListener("visibilitychange", onVisibility);
  run();

  return {
    dispose() {
      renderer.setAnimationLoop(null);
      resizes.disconnect();
      window.removeEventListener(THEME_EVENT, onTheme);
      window.removeEventListener(MENU_EVENT, onMenu);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
