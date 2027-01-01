// Aurora Curling — match flow, input, rules (hammer, hog line, free-guard zone).
import { W, H, CENTER_Y, HACK_X, HOG_X, TEE_X, BACK_X, SIDE_TOP, SIDE_BOT, STONE_R, HOUSE_R, TEAMS, SHOT_CALLS, MIN_POWER, MAX_POWER, LADDER, ICE_CONDITIONS, THEMES, LEAGUE, dailyTarget } from './config.js';
import { makeStone, stepPhysics, anyMoving, previewPath, scoreEnd, speed, distToButton, inHouse, setIceFriction } from './physics.js';
import { chooseShot } from './ai.js';
import * as R from './render.js';
import * as A from './audio.js';

const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const game = {
  phase: 'title', // title | aim | slide | settle | endbanner | over
  mode: 'vsai', difficulty: 'pro',
  endsTotal: 8, end: 1, extraEnd: false,
  stonesPerEnd: 8, thrown: [0, 0], hammer: 1, turn: 0,
  score: [0, 0], endScores: [], stones: [],
  aim: { tx: TEE_X, ty: CENTER_Y, power: 318, curl: 0.7 },
  call: 'draw', preview: null, delivered: null, sweeping: false,
  banner: '', bannerSub: '', bannerUntil: 0, buttons: [],
  particles: [], shake: 0, aiTimer: 0, snapshot: null, contacted: false,
  theme: 0, showLeague: false, league: LEAGUE.map(r=>({...r})), daily: null,
  commentary: 'Welcome to the Aurora Curling Club championship sheet!',
  iceName: 'STANDARD ICE', ladder: 0, stats: { draws: 0, hits: 0, guards: 0 }, camera: null,
  humanTurn() { return this.mode === '2p' || this.turn === 0; },
};
window.__aurora = game; // handy for play-testing

function resetMatch() {
  game.end = 1; game.extraEnd = false; game.score = [0, 0]; game.endScores = [];
  game.hammer = 1; startEnd();
}
function startEnd() {
  const ice = ICE_CONDITIONS[(game.end - 1) % ICE_CONDITIONS.length];
  game.iceName = ice.name; setIceFriction(ice.friction);
  game.commentary = `End ${game.end}: ${ice.name.toLowerCase()} tonight — ${TEAMS[game.hammer].name} holds the hammer.`;
  game.stones = []; game.thrown = [0, 0];
  game.turn = 1 - game.hammer; // hammer throws last
  game.phase = 'aim'; game.delivered = null; game.sweeping = false;
  resetAim(); refreshPreview();
}
function resetAim() {
  game.aim = { tx: TEE_X, ty: CENTER_Y, power: 318, curl: game.aim.curl || 0.7 };
  game.call = 'draw';
}
function aimAngle() {
  // Aim the broom spot, offset against the coming curl bend.
  const bend = game.aim.curl * 46;
  return Math.atan2(game.aim.ty - bend - CENTER_Y, game.aim.tx - HACK_X);
}
function refreshPreview() {
  if (game.phase !== 'aim') { game.preview = null; return; }
  game.preview = previewPath(game.stones, {
    team: game.turn, x: HACK_X, y: CENTER_Y,
    angle: aimAngle(), power: game.aim.power, curl: game.aim.curl,
  });
}

function deliver(angle, power, curl) {
  const stone = makeStone(game.turn, HACK_X, CENTER_Y);
  stone.vx = Math.cos(angle) * power; stone.vy = Math.sin(angle) * power;
  stone.spin = curl; stone.trail = [{ x: stone.x, y: stone.y, swept: false }];
  // Snapshot for a free-guard-zone violation restore.
  game.snapshot = game.stones.map((s) => ({ ...s, trail: s.trail }));
  game.stones.push(stone);
  game.delivered = stone; game.contacted = false;
  game.thrown[game.turn]++;
  game.phase = 'slide'; game.preview = null;
  game.commentary = `${TEAMS[game.turn].name} delivers — ${game.call.toUpperCase()} called, sweepers ready!`;
  A.unlockAudio(); A.release();
}
function humanDeliver() {
  if (game.phase !== 'aim' || !game.humanTurn()) return;
  deliver(aimAngle(), game.aim.power, game.aim.curl);
}

function isGuard(s) {
  return s.x > HOG_X && s.x < TEE_X - HOUSE_R && Math.abs(s.y - CENTER_Y) < 110 && !inHouse(s);
}

function settleShot() {
  const d = game.delivered;
  const totalThrown = game.thrown[0] + game.thrown[1];
  // Hog-line rule: a stone that stops short without touching another is removed.
  if (d && !d.removed && d.x < HOG_X && !game.contacted) {
    d.removed = true;
    flash('HOGGED OUT', 'The stone never crossed the hog line.');
  }
  // Free-guard zone: before the sixth stone, an opponent guard may not be
  // removed from play — restore the sheet and take the delivered stone off.
  if (totalThrown <= 5 && game.snapshot) {
    const violated = game.snapshot.some((before) => {
      if (before.team === d.team || !isGuard(before)) return false;
      const now = game.stones.find((s) => s.id === before.id);
      return !now || now.removed || !isGuard(now) && now.x > BACK_X;
    });
    const guardGone = game.snapshot.some((before) => {
      if (before.team === d.team || !isGuard(before)) return false;
      const now = game.stones.find((s) => s.id === before.id);
      return now && now.removed;
    });
    if (violated && guardGone) {
      game.stones = game.snapshot;
      flash('FREE-GUARD VIOLATION', 'Guards are protected early — sheet restored, stone removed.');
    }
  }
  const shotNow = scoreEnd(game.stones).shot;
  game.commentary = shotNow ? `${TEAMS[shotNow.team].name} sits shot stone, ${Math.round(distToButton(shotNow))} from the button.` : 'House is empty — the next draw owns it.';
  game.delivered = null; game.sweeping = false; A.setSlide(0);
  if (game.thrown[0] >= game.stonesPerEnd && game.thrown[1] >= game.stonesPerEnd) return finishEnd();
  game.turn = 1 - game.turn;
  game.phase = 'aim'; resetAim(); refreshPreview();
  if (!game.humanTurn()) game.aiTimer = 1.15;
}

function finishEnd() {
  const { team, points } = scoreEnd(game.stones);
  game.endScores.push({ team, points });
  if (team >= 0) { game.score[team] += points; game.hammer = 1 - team; }
  // Blank end: hammer stays where it was.
  const lastEnd = game.end >= game.endsTotal;
  if (lastEnd && game.score[0] !== game.score[1]) return gameOver();
  if (lastEnd && game.score[0] === game.score[1]) game.extraEnd = true;
  game.phase = 'endbanner';
  game.banner = team >= 0 ? `${TEAMS[team].name} SCORES ${points}` : 'BLANK END';
  game.bannerSub = `End ${game.end} · Ember ${game.score[0]} — ${game.score[1]} Glacier` +
    (game.extraEnd ? ' · tied — extra end!' : ` · hammer to ${TEAMS[game.hammer].name}`);
  game.bannerUntil = performance.now() / 1000 + 3.2;
  if (team >= 0) A.scoreChime(points); else A.horn();
}
function gameOver() {
  game.phase = 'over'; A.horn(); A.scoreChime(3);
  for (let i = 0; i < 160; i++) game.particles.push({
    x: 200 + Math.random() * 880, y: -10 - Math.random() * 200,
    vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 90,
    color: ['#ff5a3c', '#22b8f0', '#ffd23c', '#37d67a'][i % 4], r: 2 + Math.random() * 3,
  });
}
function flash(title, sub) {
  game.banner = title; game.bannerSub = sub;
  game.bannerUntil = performance.now() / 1000 + 2.4;
  game.phase = 'endbanner'; game.flashOnly = true;
}

// ---- input ---------------------------------------------------------------
const keys = new Set();
let mouse = { x: TEE_X, y: CENTER_Y, down: false };
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', (e) => {
  mouse = { ...toGame(e), down: mouse.down };
  if (game.phase === 'aim' && game.humanTurn() && mouse.x > 330 && mouse.y > 130 && mouse.y < 650) {
    game.aim.tx = mouse.x; game.aim.ty = mouse.y; refreshPreview();
  }
});
canvas.addEventListener('pointerdown', (e) => {
  A.unlockAudio();
  const p = toGame(e); mouse.down = true;
  const btn = game.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { pressButton(btn.id); return; }
  if (game.phase === 'endbanner') advanceBanner();
});
window.addEventListener('pointerup', () => { mouse.down = false; });

function pressButton(id) {
  A.uiClick();
  if (id.startsWith('vsai:')) { game.mode = 'vsai'; game.difficulty = id.slice(5); resetMatch(); }
  else if (id === '2p') { game.mode = '2p'; resetMatch(); }
  else if (id === 'again') { game.phase = 'title'; }
  else if (id === 'deliver') humanDeliver();
  else if (id.startsWith('call:')) {
    const call = SHOT_CALLS.find((s) => s.id === id.slice(5));
    game.call = call.id; game.aim.power = call.power; refreshPreview();
  }
}
function advanceBanner() {
  if (game.flashOnly) {
    game.flashOnly = false; game.banner = '';
    if (game.thrown[0] >= game.stonesPerEnd && game.thrown[1] >= game.stonesPerEnd) return finishEnd();
    game.turn = 1 - game.turn; game.phase = 'aim'; resetAim(); refreshPreview();
    if (!game.humanTurn()) game.aiTimer = 1.0;
    return;
  }
  game.banner = ''; game.end++; startEnd();
  if (!game.humanTurn()) game.aiTimer = 1.0;
}

window.addEventListener('keydown', (e) => {
  A.unlockAudio();
  const k = e.key.toLowerCase();
  keys.add(k);
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (k === 'y') { game.theme = (game.theme + 1) % THEMES.length; game.commentary = 'Now playing the ' + THEMES[game.theme].name + ' rink!'; }
  if (k === 'c') game.showLeague = !game.showLeague;
  if (k === 'v') { game.daily = dailyTarget(new Date().toISOString().slice(0,10));
    game.commentary = 'Daily challenge: ' + game.daily.drill + ' — land closest to the gold target!'; }
  if (k === 'm') A.toggleMute();
  if (game.phase === 'title') {
    if (k === 'e') game.endsTotal = game.endsTotal === 4 ? 8 : game.endsTotal === 8 ? 10 : 4;
    if (k === '1') pressButton('vsai:club');
    if (k === '2') pressButton('vsai:pro');
    if (k === '3') pressButton('vsai:world');
    if (k === '4') pressButton('2p');
    if (k === 'l') { const rung = LADDER[game.ladder % LADDER.length]; game.ladder++;
      game.mode = 'vsai'; game.difficulty = rung.difficulty; game.endsTotal = rung.ends; resetMatch();
      game.commentary = `Tournament: ${rung.name} vs skip ${rung.skip}!`; }
    return;
  }
  if (game.phase === 'over' && (k === ' ' || k === 'enter')) { game.phase = 'title'; return; }
  if (game.phase === 'endbanner' && (k === ' ' || k === 'enter')) { advanceBanner(); return; }
  if (game.phase !== 'aim' || !game.humanTurn()) return;
  if (k === ' ' || k === 'enter') humanDeliver();
  if (k === 'arrowup' || k === 'w') game.aim.power = Math.min(MAX_POWER, game.aim.power + 6);
  if (k === 'arrowdown') game.aim.power = Math.max(MIN_POWER, game.aim.power - 6);
  if (k === 'arrowleft' || k === 'a') game.aim.curl = Math.max(-1, game.aim.curl - 0.15);
  if (k === 'arrowright' || k === 'd') game.aim.curl = Math.min(1, game.aim.curl + 0.15);
  const callKeys = { g: 'guard', r: 'draw', f: 'freeze', t: 'takeout' };
  if (callKeys[k]) pressButton('call:' + callKeys[k]);
  refreshPreview();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('wheel', (e) => {
  if (game.phase !== 'aim' || !game.humanTurn()) return;
  e.preventDefault();
  game.aim.power = Math.max(MIN_POWER, Math.min(MAX_POWER, game.aim.power - Math.sign(e.deltaY) * 7));
  refreshPreview();
}, { passive: false });

// ---- per-frame update ----------------------------------------------------
let last = performance.now() / 1000, swishAt = 0;
function update(now) {
  if (game.frozen) { last = now; return; }
  const dt = Math.min(0.05, now - last); last = now;
  if (game.phase === 'aim' && !game.humanTurn()) {
    game.aiTimer -= dt;
    if (game.aiTimer <= 0) {
      const shot = chooseShot(game.stones, game.turn, game.stonesPerEnd - game.thrown[game.turn],
                              game.hammer === game.turn, game.difficulty);
      game.call = shot.call.toLowerCase();
      game.aim = { tx: shot.target.x, ty: shot.target.y, power: shot.power, curl: shot.curl };
      deliver(shot.angle, shot.power, shot.curl);
    }
  }
  if (game.phase === 'slide') {
    const humanSweep = keys.has('s') || mouse.down;
    const aiSweep = !game.humanTurn() && game.delivered && speed(game.delivered) < 330 && speed(game.delivered) > 60;
    game.sweeping = !!(humanSweep || aiSweep) && game.delivered && !game.delivered.removed;
    if (game.sweeping && now - swishAt > 0.22) { A.swish(); swishAt = now; }
    const events = stepPhysics(game.stones, dt, game.sweeping, game.delivered?.id ?? -1);
    for (const ev of events) {
      if (ev.a === game.delivered || ev.b === game.delivered) game.contacted = true;
      if (ev.strength > 25) {
        A.clack(ev.strength);
        game.shake = Math.min(5, ev.strength / 90);
        for (let i = 0; i < 8; i++) game.particles.push({
          x: ev.x, y: ev.y, vx: (Math.random() - 0.5) * 130, vy: (Math.random() - 0.5) * 130,
          color: '#ffffff', r: 1.4, life: 0.35,
        });
      }
    }
    const d = game.delivered;
    if (d) {
      const lastPt = d.trail[d.trail.length - 1];
      if (!lastPt || Math.hypot(d.x - lastPt.x, d.y - lastPt.y) > 9)
        d.trail.push({ x: d.x, y: d.y, swept: game.sweeping });
      A.setSlide(speed(d));
    }
    for (const s of game.stones) {
      if (!s.removed && (s.x > BACK_X + STONE_R || s.y < SIDE_TOP - STONE_R || s.y > SIDE_BOT + STONE_R || s.x < 60))
        s.removed = true;
    }
    if (!anyMoving(game.stones)) settleShot();
  }
  if (game.phase === 'endbanner' && now > game.bannerUntil) advanceBanner();
  for (const s of game.stones) if (s.removed && s.fade > 0) s.fade = Math.max(0, s.fade - dt * 1.4);
  game.particles = game.particles.filter((p) => {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.life ? -60 : 26) * dt;
    if (p.life !== undefined) p.life -= dt;
    return p.y < H + 20 && (p.life === undefined || p.life > 0);
  });
  game.shake = Math.max(0, game.shake - dt * 14);
}

function draw(now) {
  c.save();
  if (game.shake > 0) c.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  R.drawArena(c, now, THEMES[game.theme]);
  if (game.camera) { c.translate(game.camera.x, game.camera.y); c.scale(game.camera.scale, game.camera.scale); c.translate(-game.camera.cx, -game.camera.cy); }
  R.drawSheet(c);
  // Brush trails under the stones.
  for (const s of game.stones) R.drawBrushTrail(c, s.trail, game.sweeping && s === game.delivered);
  if (game.phase === 'aim') {
    // Stone waiting in the hack + skip pointing at the broom spot.
    const waiting = { team: game.turn, x: HACK_X, y: CENTER_Y, angle: game.aim.curl * 0.7, fade: 1 };
    R.drawStone(c, waiting, { glow: true });
    R.drawSkip(c, game.turn, now, { x: game.aim.tx, y: game.aim.ty });
    R.drawAim(c, game);
  }
  const shotStone = scoreEnd(game.stones).shot;
  const sorted = [...game.stones].sort((a, b) => a.y - b.y);
  for (const s of sorted) if (s.fade > 0) R.drawStone(c, s, { shot: s === shotStone, glow: s === game.delivered });
  // Sweepers flank the delivered stone; the skip watches from the house.
  if (game.phase === 'slide' && game.delivered && !game.delivered.removed) {
    const d = game.delivered;
    R.drawSweeper(c, d.x - 6, d.y - 52, d.team, now, game.sweeping, -1);
    R.drawSweeper(c, d.x - 6, d.y + 52, d.team, now + 0.4, game.sweeping, 1);
    R.drawSkip(c, d.team, now, null);
  }
  for (const p of game.particles) {
    c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.29); c.fill();
  }
  c.restore();
  R.drawHUD(c, game);
  if (game.showLeague) R.drawLeague(c, game.league);
  if (game.phase === 'aim' || game.phase === 'slide') {
    R.drawHouseZoom(c, game);
    R.drawControls(c, game);
  }
  if (game.phase === 'endbanner') R.drawBanner(c, game);
  if (game.phase === 'title') R.drawTitle(c, game);
  if (game.phase === 'over') R.drawGameOver(c, game);
}

function frame() {
  const now = performance.now() / 1000;
  update(now); draw(now);
  requestAnimationFrame(frame);
}

// ---- deterministic screenshot scenes (?shot=title|slide|house|score) -----
function placeStone(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y); s.angle = angle; game.stones.push(s); return s;
}
function setupShot(name) {
  game.mode = 'vsai'; game.difficulty = 'pro'; game.endsTotal = 8;
  game.end = 6; game.score = [4, 3]; game.hammer = 0;
  game.endScores = [{ team: 0, points: 2 }, { team: 1, points: 1 }, { team: 0, points: 1 },
                    { team: 1, points: 2 }, { team: 0, points: 1 }];
  if (name === 'title') {
    game.phase = 'title'; game.thrown = [0, 0]; game.turn = 0;
    game.end = 1; game.score = [0, 0]; game.endScores = []; game.hammer = 1;
    placeStone(1, TEE_X - 8, CENTER_Y - 30); placeStone(0, TEE_X + 42, CENTER_Y + 38);
    placeStone(0, TEE_X - 196, CENTER_Y - 6); placeStone(1, TEE_X - 70, CENTER_Y + 66);
    return;
  }
  game.thrown = [5, 5]; game.turn = 0; game.iceName = 'KEEN ICE';
  placeStone(1, TEE_X - 14, CENTER_Y - 26, 0.9);       // Glacier shot stone
  placeStone(0, TEE_X + 38, CENTER_Y + 34, 2.2);
  placeStone(1, TEE_X + 66, CENTER_Y - 58, 1.4);
  placeStone(0, TEE_X - 88, CENTER_Y + 52, 0.2);
  placeStone(0, TEE_X - 208, CENTER_Y - 72, 2.8);      // Ember guard
  placeStone(1, TEE_X - 168, CENTER_Y + 88, 1.1);
  placeStone(1, TEE_X + 96, CENTER_Y + 20, 0.6);
  if (name === 'slide') {
    game.phase = 'slide'; game.sweeping = true;
    const d = placeStone(0, 606, CENTER_Y + 40, 0.5);
    d.vx = 240; d.vy = -18; d.spin = 0.7;
    d.trail = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      d.trail.push({ x: HACK_X + (606 - HACK_X) * t, y: CENTER_Y + 40 * t * t + Math.sin(t * 5) * 3, swept: t > 0.4 });
    }
    game.delivered = d;
    game.camera = { x: 640, y: 400, cx: 730, cy: CENTER_Y, scale: 1.16 };
    game.commentary = 'SWEEP! Ember is dragging this draw right to the button!';
  } else if (name === 'house') {
    game.camera = { x: 640, y: 400, cx: 900, cy: CENTER_Y, scale: 1.14 };
    game.theme = 1; game.commentary = 'Volcano rink: last stone, takeout on the Glacier shot stone!';
    game.phase = 'aim'; game.thrown = [7, 7];
    game.aim = { tx: TEE_X - 14, ty: CENTER_Y - 26, power: 452, curl: -0.35 };
    game.call = 'takeout'; refreshPreview();
  } else if (name === 'score') {
    game.phase = 'endbanner'; game.thrown = [8, 8];
    game.showLeague = true; game.banner = 'EMBER SCORES 2'; game.commentary = 'Two counters for Ember — the aurora crowd erupts!';
    game.bannerSub = 'End 6 · Ember 6 — 3 Glacier · hammer to Glacier';
    game.bannerUntil = performance.now() / 1000 + 999;
    game.score = [6, 3]; game.hammer = 1;
    game.stones[0].x = TEE_X + 74; game.stones[0].y = CENTER_Y - 44;
    game.stones[1].x = TEE_X - 8; game.stones[1].y = CENTER_Y + 12;
    game.stones[3].x = TEE_X + 30; game.stones[3].y = CENTER_Y - 34;
    game.endScores.push({ team: 0, points: 2 });
  }
}
if (params.get('shot')) { setupShot(params.get('shot')); game.frozen = true; }
else if (params.get('play')) { game.mode = 'vsai'; resetMatch(); }
frame();
