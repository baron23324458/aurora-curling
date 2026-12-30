// Stone physics: pebbled-ice friction, handle curl, granite collisions.
import { FRICTION, SWEEP_FRICTION, CURL_ACCEL, RESTITUTION, STONE_R, TEE_X, CENTER_Y, HOUSE_R } from './config.js';

let nextId = 1;
let iceFriction = 1;
export function setIceFriction(m) { iceFriction = m; }
export function makeStone(team, x, y) {
  return { id: nextId++, team, x, y, vx: 0, vy: 0, spin: 0, angle: Math.random() * 6.28,
           moving: false, removed: false, fade: 1, trail: [] };
}
export const speed = (s) => Math.hypot(s.vx, s.vy);
export const distToButton = (s) => Math.hypot(s.x - TEE_X, s.y - CENTER_Y);
export const inHouse = (s) => !s.removed && distToButton(s) <= HOUSE_R + STONE_R * 0.55;

// Advance every stone by dt seconds. `sweeping` applies to the delivered stone.
// Returns collision events [{a, b, strength}] for sound and sparkle.
export function stepPhysics(stones, dt, sweeping, deliveredId) {
  const events = [];
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (s.removed) continue;
      const sp = speed(s);
      if (sp <= 0) continue;
      const swept = sweeping && s.id === deliveredId;
      const drag = FRICTION * iceFriction * (swept ? SWEEP_FRICTION : 1);
      // Curl: lateral acceleration, strongest as the stone slows, killed by sweeping.
      const curl = s.spin * CURL_ACCEL * Math.min(1, 260 / Math.max(sp, 60)) * (swept ? 0.35 : 1);
      const px = -s.vy / sp, py = s.vx / sp; // left-hand perpendicular
      s.vx += px * curl * h; s.vy += py * curl * h;
      const ns = Math.max(0, speed(s) - drag * h);
      const cur = speed(s) || 1;
      s.vx *= ns / cur; s.vy *= ns / cur;
      if (ns < 2.2) { s.vx = 0; s.vy = 0; }
      s.x += s.vx * h; s.y += s.vy * h;
      s.angle += s.spin * h * 1.6;
    }
    // Equal-mass elastic collisions with a little energy loss.
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        if (a.removed || b.removed) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy, min = STONE_R * 2;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        const overlap = (min - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
        const along = rvx * nx + rvy * ny;
        if (along >= 0) continue;
        const impulse = -(1 + RESTITUTION) * along / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        // A struck stone picks up a whisper of the striker's handle.
        b.spin += a.spin * 0.25; a.spin *= 0.6;
        events.push({ a, b, strength: Math.abs(along), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      }
    }
  }
  for (const s of stones) s.moving = speed(s) > 0;
  return events;
}

export const anyMoving = (stones) => stones.some((s) => !s.removed && speed(s) > 0);

// Simulate a delivery on a clone, for the aim preview dotted line.
export function previewPath(stones, shot) {
  const ghost = makeStone(shot.team, shot.x, shot.y);
  ghost.vx = Math.cos(shot.angle) * shot.power;
  ghost.vy = Math.sin(shot.angle) * shot.power;
  ghost.spin = shot.curl;
  const clones = stones.filter((s) => !s.removed).map((s) => ({ ...s, trail: [] }));
  const all = [...clones, ghost];
  const points = [];
  for (let t = 0; t < 14 && anyMoving(all); t += 1 / 60) {
    stepPhysics(all, 1 / 60, false, -1);
    if (points.length === 0 || Math.hypot(ghost.x - points[points.length - 1].x, ghost.y - points[points.length - 1].y) > 26)
      points.push({ x: ghost.x, y: ghost.y });
    if (ghost.x > 1240 || ghost.y < 120 || ghost.y > 660) break;
  }
  return { points, rest: { x: ghost.x, y: ghost.y } };
}

// End scoring: only the team with the shot stone scores, one per stone
// lying closer than the opponent's best.
export function scoreEnd(stones) {
  const live = stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: -1, points: 0, shot: null };
  const team = live[0].team;
  let points = 0;
  for (const s of live) { if (s.team !== team) break; points++; }
  return { team, points, shot: live[0] };
}
