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

/*
 * The hero's backdrop: a serpentine line of people seen from above, one of them you (cobalt).
 *
 * It lives inside the hero and scrolls away with it, so nothing on screen moves on its own while
 * you scroll. Scrolling through the hero plays the product's promise instead: the line moves.
 * People ahead of you are served one by one (they lift and fade), until you are at the front,
 * then the whole line fades out as the hero leaves.
 *
 * Positions are computed in the vertex shader; each frame the CPU only sets a few uniforms.
 */

const ROWS = 7;
/** Where you stand in the line, 0 = front. */
const YOU_ORDER = 0.45;

const vertex = /* glsl */ `
uniform float uTime, uFlow, uServe, uFade, uPixel, uPulse;
uniform vec2 uPointer;
uniform vec4 uQuiet; // the hero copy: NDC centre (xy) and half size (zw)
uniform float uLineX;
attribute float aRow, aU, aSeed, aTint, aYou;
attribute vec2 aJit;
varying float vAlpha, vTint, vYou;

void main() {
  // Rows flow in alternating directions, like a serpentine line shuffling forward.
  float dir = mod(aRow, 2.0) < 0.5 ? -1.0 : 1.0;
  float u = fract(aU + uFlow * dir * (1.0 - aYou));
  vec3 p = vec3((u - 0.5) * 12.0 + uLineX, -1.35 + aJit.y, 1.0 - aRow * 1.5 + aJit.x);
  float ends = smoothstep(0.0, 0.07, u) * smoothstep(1.0, 0.93, u);

  // Order along the line, 0 at the front. Everyone ahead of the serve mark has been served.
  float along = dir < 0.0 ? u : 1.0 - u;
  float order = (aRow + along) / ${ROWS.toFixed(1)};
  float served = (1.0 - aYou) * smoothstep(uServe, uServe - 0.05, order);
  p.y += served * (0.6 + aSeed * 1.4);

  float t = uTime * 0.3 + aSeed * 6.2831;
  p += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.03;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  // The pointer nudges nearby dots aside.
  vec2 d = gl_Position.xy / gl_Position.w - uPointer;
  gl_Position.xy += normalize(d + 1e-5) * exp(-dot(d, d) * 14.0) * 0.05 * gl_Position.w;

  float depth = -mv.z;
  float beat = aYou * (0.5 + 0.5 * sin(uTime * 2.4));
  float size = 2.8 + aSeed * 3.0 + aYou * (7.0 + 3.0 * beat);
  gl_PointSize = size * (1.0 + uPulse * aSeed) * uPixel * (9.0 / depth);

  vAlpha = clamp(1.25 - depth / 26.0, 0.05, 1.0) * mix(ends, 1.0, aYou) * (1.0 - served);
  // Dots behind the hero copy stay faint, so it always reads cleanly.
  vec2 outside = abs(gl_Position.xy / gl_Position.w - uQuiet.xy) - uQuiet.zw;
  vAlpha *= 1.0 - 0.85 * (1.0 - smoothstep(-0.04, 0.14, max(outside.x, outside.y))) * (1.0 - aYou);
  vAlpha *= 1.0 - uFade;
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
  float halo = vYou * smoothstep(0.5, 0.0, d) * 0.45 * vAlpha;
  vec3 color = mix(uInk, uAccent, max(vTint, vYou));
  gl_FragColor = vec4(color, edge * vAlpha * mix(uOpacity, 1.0, vYou) + halo);
}
`;

function layout(count: number) {
  const row = new Float32Array(count);
  const u = new Float32Array(count);
  const jit = new Float32Array(count * 2);
  const seed = new Float32Array(count);
  const tint = new Float32Array(count);
  const you = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    row[i] = i % ROWS;
    u[i] = Math.random();
    jit[i * 2] = (Math.random() - 0.5) * 0.36;
    jit[i * 2 + 1] = Math.random() * 0.12;
    seed[i] = Math.random();
    tint[i] = Math.random() < 0.06 ? 1 : 0;
  }
  // Dot 0 is you, held in place while the line moves up to you.
  const order = YOU_ORDER * ROWS;
  you[0] = 1;
  row[0] = Math.floor(order);
  const along = order - row[0];
  u[0] = row[0] % 2 === 0 ? along : 1 - along;
  return { row, u, jit, seed, tint, you };
}

export type SceneOptions = {
  canvas: HTMLCanvasElement;
  count: number;
  /** Scrolling through this element moves the line, then fades it. */
  hero: HTMLElement;
  /** Text the dots stay faint behind, so it stays readable. */
  quiet: HTMLElement | null;
  lowPower: boolean;
};

export function startScene({ canvas, count, hero, quiet, lowPower }: SceneOptions) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1.25 : 1.75));

  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.1, 80);

  const data = layout(count);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aJit", new BufferAttribute(data.jit, 2));
  geometry.setAttribute("aRow", new BufferAttribute(data.row, 1));
  geometry.setAttribute("aU", new BufferAttribute(data.u, 1));
  geometry.setAttribute("aSeed", new BufferAttribute(data.seed, 1));
  geometry.setAttribute("aTint", new BufferAttribute(data.tint, 1));
  geometry.setAttribute("aYou", new BufferAttribute(data.you, 1));

  const uniforms = {
    uTime: { value: 0 },
    uFlow: { value: 0 },
    uServe: { value: 0 },
    uFade: { value: 0 },
    uPulse: { value: 0 },
    uPixel: { value: renderer.getPixelRatio() },
    uPointer: { value: new Vector2(9, 9) },
    uQuiet: { value: new Vector4(9, 9, 0, 0) },
    uLineX: { value: 2.6 },
    uInk: { value: new Color() },
    uAccent: { value: new Color() },
    uOpacity: { value: 0 },
  };
  const material = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms,
    transparent: true,
    depthWrite: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  const target = { ink: new Color(), accent: new Color(), opacity: 0, pointer: new Vector2(9, 9), px: 0, py: 0 };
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

  let heroTop = 0;
  let heroHeight = 1;
  let portrait = false;
  const measure = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    portrait = camera.aspect < 1;
    camera.fov = portrait ? 64 : 45;
    camera.updateProjectionMatrix();
    // Wide screens: the line runs under the hero ticket, beside the copy. Portrait: centered.
    uniforms.uLineX.value = portrait ? 0 : 2.6;
    const box = canvas.getBoundingClientRect();
    heroTop = hero.getBoundingClientRect().top + window.scrollY;
    heroHeight = hero.offsetHeight || window.innerHeight;
    // The copy scrolls with the canvas, so its place in the canvas is fixed until a resize.
    if (quiet) {
      const q = quiet.getBoundingClientRect();
      uniforms.uQuiet.value.set(
        ((q.left - box.left + q.width / 2) / box.width) * 2 - 1,
        1 - ((q.top - box.top + q.height / 2) / box.height) * 2,
        q.width / box.width,
        q.height / box.height,
      );
    }
  };
  measure();
  const resizes = new ResizeObserver(measure);
  resizes.observe(canvas);
  resizes.observe(document.body);

  const onTheme = () => readTheme(true);
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    target.px = ((e.clientX - box.left) / box.width) * 2 - 1;
    target.py = -(((e.clientY - box.top) / box.height) * 2 - 1);
    target.pointer.set(target.px, target.py);
  };
  const onLeave = () => target.pointer.set(9, 9);
  window.addEventListener(THEME_EVENT, onTheme);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);

  let last = performance.now();
  let frame = 0;
  let camX = 0;
  let camY = 0;
  const ease = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));

  const tick = (now: number) => {
    frame++;
    if (lowPower && frame % 2) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    // 0 with the hero in full view, 1 once it has mostly scrolled away.
    const progress = Math.min(Math.max((window.scrollY - heroTop) / (heroHeight * 0.7), 0), 1);

    const u = uniforms;
    u.uTime.value += dt;
    u.uFlow.value += dt * 0.004;
    // The first 70% of the way serves everyone ahead of you; the rest fades the line out.
    u.uServe.value = ease(u.uServe.value, Math.min(progress / 0.7, 1) * YOU_ORDER - 0.01, 6, dt);
    u.uFade.value = ease(u.uFade.value, Math.max((progress - 0.7) / 0.3, 0), 6, dt);
    u.uPulse.value = ease(u.uPulse.value, 0, 2.5, dt);
    u.uPointer.value.lerp(target.pointer, 1 - Math.exp(-10 * dt));
    u.uInk.value.lerp(target.ink, 1 - Math.exp(-5 * dt));
    u.uAccent.value.lerp(target.accent, 1 - Math.exp(-5 * dt));
    u.uOpacity.value = ease(u.uOpacity.value, target.opacity, 4, dt);

    // A small parallax toward the pointer; otherwise the camera stays put.
    camX = ease(camX, target.px * 0.3, 3, dt);
    camY = ease(camY, target.py * 0.15, 3, dt);
    camera.position.set(camX, 3.4 - camY, portrait ? 10.5 : 8.5);
    camera.lookAt(portrait ? 0 : 1.2, portrait ? 0.2 : -1.5, -5);
    renderer.render(scene, camera);
  };

  // Render only while the hero is on screen and the tab is visible.
  let onScreen = true;
  const run = () => renderer.setAnimationLoop(onScreen && !document.hidden ? tick : null);
  const visible = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    last = performance.now();
    run();
  });
  visible.observe(canvas);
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
      visible.disconnect();
      window.removeEventListener(THEME_EVENT, onTheme);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
