import { Sprite, Texture, Shader } from 'pixi.js';
import type { PixiStory } from '@pixibook/types';

const frag = /* glsl */`
precision mediump float;

uniform vec2  uResolution;
uniform float uTime;
uniform float uHue;        // 0..1
uniform float uSpeed;      // 0..2
uniform float uDistort;    // 0..4
uniform float uScale;      // 0.5..2
uniform float uBrightness; // 0.5..2
uniform float uGrain;      // 0..0.2

// tiny helpers
vec3 h2rgb(float h) {
  return 0.5 + 0.5 * cos(6.28318 * (h + vec3(0.0, 0.33, 0.66)));
}
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution.xy;
  vec2 p = (uv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0) * uScale;

  float t = uTime * uSpeed;

  // flowing noise to wiggle bands
  float n = fbm(p + vec2(0.0, t * 0.1));
  float wiggle = 0.4 + 0.6 * sin(3.0 * p.y + t + uDistort * n);

  // band pattern
  float band = smoothstep(0.0, 1.0, sin(6.0 * p.x + wiggle * 4.0 + t));
  float mask = pow(band, 2.0) * (0.4 + 0.6 * n);

  vec3 base = h2rgb(uHue) * uBrightness;
  vec3 col = base * mask;

  // subtle film grain
  float g = (hash(gl_FragCoord.xy + uTime * 10.0) - 0.5) * uGrain;
  col += g;

  gl_FragColor = vec4(col, 1.0);
}
`;

export const AuroraRibbons: PixiStory = {
  meta: {
    id: 'aurora-ribbons',
    title: 'Aurora Ribbons (Shader + Time)',
    description: 'Flowing neon ribbons driven by time and noise, with live controls.',
    controls: [
      { type: 'number', key: 'hue',        label: 'Hue',        min: 0,   max: 1,    step: 0.001, default: 0.6 },
      { type: 'number', key: 'speed',      label: 'Speed',      min: 0,   max: 2,    step: 0.01,  default: 1.0 },
      { type: 'number', key: 'distort',    label: 'Distort',    min: 0,   max: 4,    step: 0.01,  default: 1.4 },
      { type: 'number', key: 'scale',      label: 'Scale',      min: 0.5, max: 2.0,  step: 0.01,  default: 1.0 },
      { type: 'number', key: 'brightness', label: 'Brightness', min: 0.5, max: 2.0,  step: 0.01,  default: 1.0 },
      { type: 'number', key: 'grain',      label: 'Grain',      min: 0.0, max: 0.2,  step: 0.001, default: 0.03 },
    ]
  },

  create(container, ctx) {
    // full-screen quad
    const quad = new Sprite(Texture.WHITE);
    quad.width = ctx.app.renderer.width;
    quad.height = ctx.app.renderer.height;

    // uniforms (kept in a plain object for easy live updates)
    const uniforms = {
      uResolution: new Float32Array([ctx.app.renderer.width, ctx.app.renderer.height]),
      uTime: 0,
      uHue: Number(ctx.controls.hue),
      uSpeed: Number(ctx.controls.speed),
      uDistort: Number(ctx.controls.distort),
      uScale: Number(ctx.controls.scale),
      uBrightness: Number(ctx.controls.brightness),
      uGrain: Number(ctx.controls.grain),
    };

    const shader = Shader.from({ gl: { fragment: frag } }, uniforms);
    quad.shader = shader;
    container.addChild(quad);

    // maintain full-screen on resize
    const resize = () => {
      quad.width  = ctx.app.renderer.width;
      quad.height = ctx.app.renderer.height;
      uniforms.uResolution[0] = ctx.app.renderer.width;
      uniforms.uResolution[1] = ctx.app.renderer.height;
    };
    resize();

    // per-frame updates from global time + controls
    const tick = () => {
      uniforms.uTime       = ctx.uTime;
      uniforms.uHue        = Number(ctx.controls.hue);
      uniforms.uSpeed      = Number(ctx.controls.speed);
      uniforms.uDistort    = Number(ctx.controls.distort);
      uniforms.uScale      = Number(ctx.controls.scale);
      uniforms.uBrightness = Number(ctx.controls.brightness);
      uniforms.uGrain      = Number(ctx.controls.grain);
      // keep resolution fresh in case of layout changes
      uniforms.uResolution[0] = ctx.app.renderer.width;
      uniforms.uResolution[1] = ctx.app.renderer.height;
    };
    ctx.app.ticker.add(tick);

    // rebuild if you prefer full reset on control changes (not strictly needed here)
    // ctx.onChange(() => { /* no-op; we live-update uniforms */ });

    // cleanup
    return () => {
      ctx.app.ticker.remove(tick);
      container.removeChild(quad);
      quad.destroy({ texture: false, baseTexture: false });
    };
  }
};
