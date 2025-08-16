import { Graphics, Ticker } from 'pixi.js';
import type { PixiStory } from '../types';
import { TYPES } from '../../../src/app/di.types';
import type { RNG } from '../../../src/app/services/rng';

export const RNGParticles: PixiStory = {
  meta: {
    id: 'rng-particles',
    title: 'RNG Particles (DI)',
    description: 'Uses RNG from host app container to place/move particles.',
    controls: [
      { type: 'number', key: 'particles', label: 'Particles', min: 50, max: 1000, step: 10, default: 200 },
      { type: 'number', key: 'speed', label: 'Speed', min: 10, max: 800, step: 1, default: 300 },
    ]
  },
  create(container, ctx) {
    const rng = ctx.di.get<RNG>(TYPES.RNG);
    const g = new Graphics(); container.addChild(g);

    const items = Array.from({ length: Number(ctx.controls.particles) }, () => ({
      x: rng.next() * ctx.app.renderer.width,
      y: rng.next() * ctx.app.renderer.height,
      vx: (rng.next() - 0.5),
      vy: (rng.next() - 0.5),
    }));

    function draw(dt: number) {
      g.clear();
      const speed = Number(ctx.controls.speed);
      for (const it of items) {
        it.x += it.vx * speed * dt; it.y += it.vy * speed * dt;
        if (it.x < 0 || it.x > ctx.app.renderer.width) it.vx *= -1;
        if (it.y < 0 || it.y > ctx.app.renderer.height) it.vy *= -1;
        g.rect(it.x, it.y, 2, 2).fill(0xffffff);
      }
    }

    const sub = Ticker.shared.add((t) => draw(t.deltaMS / 1000));

    ctx.onChange(() => {
      while (container.children.length) container.removeChild(container.children[0]);
      this.create(container, ctx);
    });

    return () => { Ticker.shared.remove(sub as any); g.destroy(); };
  }
};