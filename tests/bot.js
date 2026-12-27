import { HAZARDS } from '../src/config/biomes.js';
import { createRng } from '../src/core/math.js';
import { createRoute } from '../src/world/route.js';
import { Run } from '../src/game/run.js';

/**
 * A simple automatic rider. `look` is how far ahead it plans, `react` how many
 * frames pass between decisions, so a human-like rider has a low look and a high react.
 */
export function ride(level, stats, { look = 60, react = 12, seed = 1, idle = false } = {}) {
  const run = new Run({ route: createRoute(level), stats, rng: createRng(seed) });
  const controls = { gas: !idle };
  let target = 0;
  for (let frame = 0; run.status === 'riding' && frame < 60 * 500; frame++) {
    if (!idle && frame % react === 0) {
      let best = -Infinity;
      let danger = false;
      for (let u = -5.4; u <= 5.4; u += 0.6) {
        let score = -Math.abs(u - run.u) * 0.25 - Math.abs(u) * 0.05;
        for (let i = run.first; i < run.items.length; i++) {
          const item = run.items[i];
          const ahead = item.s - run.s;
          if (ahead > look * 1.6) break;
          if (item.gone || ahead < -4 || item.kind === 'ramp') continue;
          if (item.pickup) {
            const worth = item.kind === 'coin' ? 0.6 : 5;
            if (ahead > 0 && ahead < look && Math.abs(item.u - u) < 1.2) score += worth;
            continue;
          }
          const eta = ahead / Math.max(8, run.speed - item.vs);
          if (eta > 2) continue;
          const at = item.u + item.vu * eta;
          if (Math.abs(at - u) < HAZARDS[item.kind].half + stats.half + 0.4) score -= 30 / (0.3 + eta);
          if (Math.abs(ahead) < 6 && (at - u) * (at - run.u) < 0) score -= 60;
          if (HAZARDS[item.kind].living && Math.abs(item.u - run.u) < 2) danger = true;
        }
        if (score > best) [best, target] = [score, u];
      }
      controls.horn = danger;
    }
    controls.left = !idle && target < run.u - 0.35 ? 1 : 0;
    controls.right = !idle && target > run.u + 0.35 ? 1 : 0;
    run.update(1 / 60, controls);
  }
  return run.summary();
}
