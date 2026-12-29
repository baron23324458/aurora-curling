// The Glacier skip: reads the house and calls guard / draw / freeze / takeout.
import { HACK_X, CENTER_Y, TEE_X, HOUSE_R, FRICTION, DIFFICULTIES } from './config.js';
import { distToButton, inHouse } from './physics.js';

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
// Release speed that stops a stone after travelling `dist` on unswept ice.
const weightFor = (dist) => Math.sqrt(2 * FRICTION * Math.max(40, dist));

// Decide a shot. Returns {angle, power, curl, call, target} from the hack.
export function chooseShot(stones, team, stonesLeft, hammer, difficulty) {
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.pro;
  const live = stones.filter((s) => !s.removed);
  const mine = live.filter((s) => s.team === team && inHouse(s)).sort((a, b) => distToButton(a) - distToButton(b));
  const theirs = live.filter((s) => s.team !== team && inHouse(s)).sort((a, b) => distToButton(a) - distToButton(b));
  const guards = live.filter((s) => s.x > 742 && s.x < TEE_X - HOUSE_R && Math.abs(s.y - CENTER_Y) < 95);
  const smart = Math.random() < diff.smart;
  let tx = TEE_X, ty = CENTER_Y, power = weightFor(TEE_X - HACK_X), call = 'DRAW';

  if (theirs.length && smart && (mine.length === 0 || distToButton(theirs[0]) < distToButton(mine[0]))) {
    const victim = theirs[0];
    const guardInWay = guards.some((g) => g.team !== team && Math.abs(g.y - victim.y) < 34 && g.x < victim.x);
    if (stonesLeft <= 3 || distToButton(victim) < 42) {
      // Takeout: hit it nose-on with peel weight, slight roll toward centre.
      tx = victim.x; ty = victim.y;
      power = weightFor(victim.x - HACK_X) + 128;
      call = 'TAKEOUT';
    } else {
      // Come around the guard and freeze to the shot stone.
      tx = victim.x - 36; ty = victim.y + (victim.y >= CENTER_Y ? 6 : -6);
      power = weightFor(Math.hypot(tx - HACK_X, ty - CENTER_Y)) + 14;
      call = 'FREEZE';
    }
  } else if (mine.length && smart && stonesLeft > 2) {
    // Sitting shot stone: guard it, or draw a second counter beside it.
    if (Math.random() < 0.55) {
      tx = TEE_X - HOUSE_R - 78; ty = mine[0].y * 0.55 + CENTER_Y * 0.45;
      power = weightFor(Math.hypot(tx - HACK_X, ty - CENTER_Y));
      call = 'GUARD';
    } else {
      tx = TEE_X + 34; ty = CENTER_Y + (mine[0].y >= CENTER_Y ? -52 : 52);
      power = weightFor(Math.hypot(tx - HACK_X, ty - CENTER_Y));
      call = 'DRAW';
    }
  } else if (!live.length && hammer && smart) {
    tx = TEE_X - HOUSE_R - 86; ty = CENTER_Y; // centre guard with hammer
    power = weightFor(tx - HACK_X); call = 'GUARD';
  } else {
    // Plain draw, a touch deep so it cannot hog out.
    tx = TEE_X + 12; ty = CENTER_Y + gauss() * 26;
    power = weightFor(Math.hypot(tx - HACK_X, ty - CENTER_Y)) + 6;
    call = 'DRAW';
  }

  // Aim off for the curl: the stone bends toward its handle side late.
  const curl = Math.random() < 0.5 ? -0.8 : 0.8;
  const bend = curl * 46;
  const aimY = ty - bend;
  let angle = Math.atan2(aimY - CENTER_Y, tx - HACK_X);
  angle += gauss() * diff.aimErr / Math.max(300, tx - HACK_X);
  power += gauss() * diff.powErr;
  return { angle, power: Math.max(170, Math.min(620, power)), curl, call, target: { x: tx, y: ty } };
}
