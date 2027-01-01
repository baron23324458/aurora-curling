// All drawing: aurora arena, pebbled ice, house, stones, sweepers, HUD.
import { W, H, SHEET, CENTER_Y, HACK_X, HOG_X, TEE_X, BACK_X, SIDE_TOP, SIDE_BOT, STONE_R, HOUSE_R, TEAMS, SHOT_CALLS } from './config.js';
import { distToButton, inHouse } from './physics.js';

let iceCanvas = null;
function makeIce() {
  iceCanvas = document.createElement('canvas'); iceCanvas.width = W; iceCanvas.height = H;
  const c = iceCanvas.getContext('2d');
  const g = c.createLinearGradient(0, SHEET.y, 0, SHEET.y + SHEET.h);
  g.addColorStop(0, '#dff2fb'); g.addColorStop(0.5, '#f4fbff'); g.addColorStop(1, '#cfe9f7');
  c.fillStyle = g; c.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  // Pebble: thousands of frozen droplets catching the light.
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) {
    const x = SHEET.x + rnd() * SHEET.w, y = SHEET.y + rnd() * SHEET.h;
    c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(140,190,225,.28)';
    c.beginPath(); c.arc(x, y, 0.8 + rnd() * 1.5, 0, 6.29); c.fill();
  }
  // Faint skate scuffs along the sheet.
  c.strokeStyle = 'rgba(150,200,235,.16)'; c.lineWidth = 7;
  for (let i = 0; i < 26; i++) {
    c.beginPath();
    const y = SHEET.y + 30 + rnd() * (SHEET.h - 60);
    c.moveTo(SHEET.x + rnd() * 300, y);
    c.bezierCurveTo(480, y + rnd() * 24 - 12, 820, y + rnd() * 24 - 12, SHEET.x + SHEET.w - rnd() * 200, y);
    c.stroke();
  }
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, color, align = 'center', weight = 700, spacing = 0) {
  c.fillStyle = color; c.font = `${weight} ${size}px "Avenir Next","Segoe UI",system-ui,sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle';
  if (spacing && 'letterSpacing' in c) c.letterSpacing = spacing + 'px';
  c.fillText(s, x, y);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
}

export function drawArena(c, t, theme) {
  const th = theme || { sky:['#07182e','#0a2748','#04101f'], bands:['rgba(64,255,190,.13)','rgba(80,200,255,.10)','rgba(170,110,255,.09)'], board:'#0d3358', trim:'#ffd23c', name:'AURORA NIGHT' };
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, th.sky[0]); sky.addColorStop(0.55, th.sky[1]); sky.addColorStop(1, th.sky[2]);
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  for (let band = 0; band < 3; band++) {
    c.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 26 + band * 26 + Math.sin(x / 210 + t * 0.35 + band * 1.7) * 15 + Math.sin(x / 67 + t * 0.6) * 5;
      x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    for (let x = W; x >= 0; x -= 16) {
      const y = 66 + band * 26 + Math.sin(x / 210 + t * 0.35 + band * 1.7) * 15;
      c.lineTo(x, y);
    }
    c.closePath();
    c.fillStyle = th.bands[band];
    c.fill();
  }
  // Crowd dots behind the boards.
  let seed = 31; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) {
    const x = rnd() * W, y = 88 + rnd() * 34;
    c.fillStyle = `hsla(${190 + rnd() * 140},70%,${45 + rnd() * 35}%,.75)`;
    c.beginPath(); c.arc(x, y, 2.4, 0, 6.29); c.fill();
  }
  // Boards.
  c.fillStyle = th.board; c.fillRect(0, 122, W, 10);
  c.fillStyle = th.trim; c.fillRect(0, 122, W, 3);
  c.fillStyle = th.board; c.fillRect(0, SHEET.y + SHEET.h, W, 10);
  c.fillStyle = th.trim; c.fillRect(0, SHEET.y + SHEET.h + 7, W, 3);
  // Broadcast jumbotron strip naming the rink.
  c.fillStyle = 'rgba(3,14,28,.82)'; rr(c, 490, 682, 300, 30, 9); c.fill();
  c.strokeStyle = th.trim; c.lineWidth = 1.5; c.stroke();
  text(c, '✦ ' + th.name + ' RINK ✦', 640, 697, 15, th.trim, 'center', 800, 2);
}

export function drawSheet(c) {
  if (!iceCanvas) makeIce();
  c.save();
  rr(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); c.clip();
  c.drawImage(iceCanvas, 0, 0);
  // Aurora reflected in the polished ice + arena spotlight pools.
  for (let i = 0; i < 5; i++) {
    const gx = SHEET.x + 140 + i * 230;
    const rg = c.createRadialGradient(gx, CENTER_Y, 10, gx, CENTER_Y, 210);
    rg.addColorStop(0, i % 2 ? 'rgba(90,220,255,.20)' : 'rgba(80,255,190,.18)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = rg; c.fillRect(gx - 210, SHEET.y, 420, SHEET.h);
  }
  c.fillStyle = 'rgba(255,255,255,.35)';
  c.beginPath(); c.ellipse(TEE_X, CENTER_Y, 190, 150, 0, 0, 6.29); c.fill();
  // House rings: 12ft blue, 8ft white, 4ft red, button.
  const rings = [[HOUSE_R, '#1c6fd9'], [HOUSE_R * 0.66, '#ffffff'], [HOUSE_R * 0.34, '#e33b2e'], [13, '#ffffff']];
  for (const [r, col] of rings) {
    c.beginPath(); c.arc(TEE_X, CENTER_Y, r, 0, 6.29);
    c.fillStyle = col; c.globalAlpha = col === '#ffffff' ? 0.92 : 0.88; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(20,60,110,.35)'; c.lineWidth = 1.5; c.stroke();
  }
  // Lines.
  c.strokeStyle = 'rgba(28,90,160,.55)'; c.lineWidth = 2;
  line(c, SHEET.x, CENTER_Y, SHEET.x + SHEET.w, CENTER_Y);
  line(c, TEE_X, SIDE_TOP, TEE_X, SIDE_BOT);
  c.strokeStyle = '#e33b2e'; c.lineWidth = 7;
  line(c, HOG_X, SIDE_TOP, HOG_X, SIDE_BOT);            // hog line
  line(c, 300, SIDE_TOP, 300, SIDE_BOT);                // near hog line
  c.strokeStyle = 'rgba(28,90,160,.8)'; c.lineWidth = 3;
  line(c, BACK_X, SIDE_TOP, BACK_X, SIDE_BOT);          // back line
  line(c, SHEET.x + 8, SIDE_TOP, SHEET.x + SHEET.w - 8, SIDE_TOP);
  line(c, SHEET.x + 8, SIDE_BOT, SHEET.x + SHEET.w - 8, SIDE_BOT);
  // Free-guard-zone tint.
  c.fillStyle = 'rgba(255,210,60,.10)';
  c.fillRect(HOG_X, SIDE_TOP, TEE_X - HOUSE_R - HOG_X, SIDE_BOT - SIDE_TOP);
  // Hacks.
  for (const dy of [-16, 16]) {
    c.fillStyle = '#22303e'; rr(c, HACK_X - 26, CENTER_Y + dy - 6, 30, 12, 5); c.fill();
    c.fillStyle = '#54687c'; rr(c, HACK_X - 26, CENTER_Y + dy - 6, 30, 4, 2); c.fill();
  }
  // Line labels.
  text(c, 'HOG', HOG_X, SIDE_TOP + 14, 12, 'rgba(180,40,30,.8)');
  text(c, 'FREE GUARD ZONE', (HOG_X + TEE_X - HOUSE_R) / 2, SIDE_BOT - 13, 11, 'rgba(140,110,20,.75)');
  text(c, 'BACK', BACK_X, SIDE_TOP + 14, 12, 'rgba(28,90,160,.8)');
  c.restore();
  rr(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18);
  c.strokeStyle = 'rgba(120,190,240,.5)'; c.lineWidth = 2; c.stroke();
}
function line(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }

export function drawBrushTrail(c, trail, sweeping) {
  if (trail.length < 2) return;
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i];
    c.strokeStyle = b.swept ? 'rgba(255,255,255,.92)' : 'rgba(170,215,248,.45)';
    c.lineWidth = b.swept ? 21 : 8; c.lineCap = 'round';
    line(c, a.x, a.y, b.x, b.y);
  }
  if (sweeping) { // ice spray off the broom heads
    const p = trail[trail.length - 1];
    for (let i = 0; i < 14; i++) {
      c.fillStyle = 'rgba(255,255,255,.8)';
      c.beginPath();
      c.arc(p.x + 14 + Math.random() * 30, p.y + (Math.random() - 0.5) * 44, 1 + Math.random() * 2.2, 0, 6.29);
      c.fill();
    }
  }
}

export function drawStone(c, s, opts = {}) {
  const team = TEAMS[s.team];
  c.save(); c.globalAlpha = s.fade;
  // Shadow + reflection sheen.
  c.fillStyle = 'rgba(10,40,80,.28)';
  c.beginPath(); c.ellipse(s.x + 4, s.y + 7, STONE_R * 1.02, STONE_R * 0.62, 0, 0, 6.29); c.fill();
  if (opts.glow) { c.shadowColor = team.glow; c.shadowBlur = 22; }
  const g = c.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R);
  g.addColorStop(0, '#9fb2c4'); g.addColorStop(0.55, '#5d7186'); g.addColorStop(1, '#33465c');
  c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, STONE_R, 0, 6.29); c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = 'rgba(10,25,45,.6)'; c.lineWidth = 1.4; c.stroke();
  // Running band + coloured handle, rotating with the stone.
  c.strokeStyle = 'rgba(220,240,255,.5)'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(s.x, s.y, STONE_R - 3.5, 0, 6.29); c.stroke();
  c.translate(s.x, s.y); c.rotate(s.angle);
  c.fillStyle = team.deep; rr(c, -11, -4.5, 22, 9, 4.5); c.fill();
  c.fillStyle = team.color; rr(c, -11, -4.5, 22, 5.5, 3); c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)';
  c.beginPath(); c.arc(0, 0, 3.2, 0, 6.29); c.fill();
  c.restore();
  if (opts.shot) { // shot-stone crown marker
    c.fillStyle = '#ffd23c'; c.strokeStyle = '#8a6a00'; c.lineWidth = 1;
    c.beginPath();
    const x = s.x, y = s.y - STONE_R - 9;
    c.moveTo(x - 8, y + 5); c.lineTo(x - 8, y - 3); c.lineTo(x - 3, y + 1); c.lineTo(x, y - 6);
    c.lineTo(x + 3, y + 1); c.lineTo(x + 8, y - 3); c.lineTo(x + 8, y + 5); c.closePath();
    c.fill(); c.stroke();
  }
}

// A little curler figure: body, head, broom. side = -1 above stone, +1 below.
export function drawSweeper(c, x, y, team, t, sweeping, side) {
  const bob = sweeping ? Math.sin(t * 22) * 3 : Math.sin(t * 3) * 1;
  const col = TEAMS[team];
  c.save(); c.translate(x, y + bob * 0.4); c.scale(1.55, 1.55);
  c.fillStyle = 'rgba(10,40,80,.25)';
  c.beginPath(); c.ellipse(2, 16, 15, 5, 0, 0, 6.29); c.fill();
  // legs in a lunge
  c.strokeStyle = '#1b2a3d'; c.lineWidth = 6; c.lineCap = 'round';
  line(c, -2, 4, -13, 15); line(c, 2, 4, 11, 14);
  // torso leaning into the sweep
  c.strokeStyle = col.deep; c.lineWidth = 11;
  line(c, 0, 4, 7, -13);
  c.strokeStyle = col.color; c.lineWidth = 7;
  line(c, 1, 2, 7, -12);
  // head + cap
  c.fillStyle = '#f2c79b'; c.beginPath(); c.arc(10, -19, 6.5, 0, 6.29); c.fill();
  c.fillStyle = col.color; c.beginPath(); c.arc(10, -21, 6.5, Math.PI, 6.29); c.fill();
  c.fillRect(13, -22, 8, 3);
  // arms + broom down to the ice in front of the stone
  const sweepSwing = sweeping ? Math.sin(t * 22) * 9 : 0;
  const bx = 30 + sweepSwing, by = side * 20;
  c.strokeStyle = '#f2c79b'; c.lineWidth = 4.5;
  line(c, 7, -10, bx - 8, by * 0.55);
  c.strokeStyle = '#8a5a2b'; c.lineWidth = 3.5;
  line(c, bx - 16, by * 0.3 - 6, bx, by);
  c.fillStyle = sweeping ? '#ffd23c' : '#e8b93c';
  rr(c, bx - 3, by - 4, 16, 8, 3); c.fill();
  c.restore();
}

export function drawSkip(c, team, t, pointing) {
  // Skip stands behind the house, broom on the target spot.
  drawSweeper(c, TEE_X + 150, CENTER_Y - 128, team, t, false, 1);
  if (pointing) {
    c.strokeStyle = 'rgba(255,210,60,.9)'; c.lineWidth = 2.5; c.setLineDash([5, 5]);
    c.beginPath(); c.arc(pointing.x, pointing.y, 15 + Math.sin(t * 5) * 2, 0, 6.29); c.stroke();
    c.setLineDash([]);
    line(c, TEE_X + 150, CENTER_Y - 118, pointing.x, pointing.y);
  }
}

export function drawAim(c, game) {
  const { preview, aim } = game;
  if (!preview) return;
  preview.points.forEach((p, i) => {
    c.fillStyle = `rgba(255,255,255,${0.95 - i / (preview.points.length + 4)})`;
    c.strokeStyle = 'rgba(20,70,130,.55)'; c.lineWidth = 1;
    c.beginPath(); c.arc(p.x, p.y, 4.2, 0, 6.29); c.fill(); c.stroke();
  });
  // Predicted rest marker.
  const r = preview.rest;
  c.strokeStyle = TEAMS[game.turn].color; c.lineWidth = 2.5;
  c.beginPath(); c.arc(r.x, r.y, STONE_R, 0, 6.29); c.stroke();
  c.beginPath(); c.arc(r.x, r.y, 3, 0, 6.29); c.fillStyle = TEAMS[game.turn].color; c.fill();
  // Broom target where the skip is pointing.
  c.strokeStyle = 'rgba(255,210,60,.95)'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(aim.tx, aim.ty, 13, 0, 6.29); c.stroke();
  line(c, aim.tx - 19, aim.ty, aim.tx - 7, aim.ty); line(c, aim.tx + 7, aim.ty, aim.tx + 19, aim.ty);
}

export function drawHUD(c, game) {
  // Scoreboard bar.
  c.fillStyle = 'rgba(4,22,42,.88)'; rr(c, 56, 14, 1168, 74, 14); c.fill();
  c.strokeStyle = 'rgba(140,210,255,.4)'; c.lineWidth = 1.5; c.stroke();
  TEAMS.forEach((team, i) => {
    const x = i === 0 ? 86 : 1194, align = i === 0 ? 'left' : 'right';
    const dir = i === 0 ? 1 : -1;
    drawPortrait(c, i === 0 ? 102 : 1178, 51, team);
    text(c, team.name, x + dir * 46, 40, 21, '#fff', align, 800, 1);
    text(c, String(game.score[i]), x + dir * 46, 68, 26, team.color, align, 800);
    if (game.hammer === i) text(c, '🔨 HAMMER', x + dir * 150, 40, 14, '#ffd23c', align, 800);
    // Stones remaining as pips.
    for (let k = 0; k < game.stonesPerEnd; k++) {
      const px = x + dir * (150 + k * 21), py = 68;
      const used = k < game.thrown[i];
      c.beginPath(); c.arc(px, py, 7.5, 0, 6.29);
      c.fillStyle = used ? 'rgba(255,255,255,.14)' : team.color; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.stroke();
    }
  });
  text(c, game.extraEnd ? 'EXTRA END' : `END ${Math.min(game.end, game.endsTotal)} / ${game.endsTotal}`, 640, 38, 22, '#fff', 'center', 800, 2);
  const turnTeam = TEAMS[game.turn];
  text(c, game.phase === 'aim' ? `${turnTeam.name} TO THROW · STONE ${game.thrown[game.turn] + 1}` :
          game.phase === 'slide' ? (game.sweeping ? 'SWEEP! SWEEP!' : `${turnTeam.name} STONE AWAY…`) :
          game.banner || '', 640, 68, 15, game.sweeping ? '#ffd23c' : '#bfe4ff', 'center', 700, 1);
  // Per-end score strip.
  if (game.commentary) {
    c.fillStyle = 'rgba(4,22,42,.88)'; rr(c, 356, 90, 568, 24, 8); c.fill(); c.strokeStyle='rgba(255,210,60,.6)'; c.lineWidth=1; c.stroke();
    text(c, '🎙 ' + game.commentary, 640, 102, 13.5, '#ffe9a8', 'center', 700);
  }
  if (game.iceName) text(c, '❄ ' + game.iceName, 1180, 102, 12, '#9fd3ef', 'right', 800, 1);
  game.endScores.forEach((es, i) => {
    const x = 470 + i * 34;
    c.fillStyle = es.team >= 0 ? TEAMS[es.team].color : 'rgba(255,255,255,.18)';
    rr(c, x, 116, 28, 18, 5); c.fill();
    text(c, es.team >= 0 ? String(es.points) : '–', x + 14, 125, 12, '#fff');
  });
}

export function drawControls(c, game) {
  // Bottom control deck: shot calls, weight meter, curl dial, deliver button.
  const y = 656;
  c.fillStyle = 'rgba(4,22,42,.88)'; rr(c, 56, y, 1168, 56, 14); c.fill();
  c.strokeStyle = 'rgba(140,210,255,.35)'; c.lineWidth = 1.5; c.stroke();
  game.buttons = [];
  SHOT_CALLS.forEach((call, i) => {
    const x = 72 + i * 118, active = game.call === call.id;
    c.fillStyle = active ? TEAMS[game.turn].color : 'rgba(255,255,255,.10)';
    rr(c, x, y + 9, 108, 38, 9); c.fill();
    text(c, call.label, x + 54, y + 28, 15, active ? '#fff' : '#cfeaff', 'center', 800, 1);
    game.buttons.push({ id: 'call:' + call.id, x, y: y + 9, w: 108, h: 38 });
  });
  // Weight meter with hog/draw/takeout zones.
  const mx = 560, mw = 330;
  text(c, 'WEIGHT', mx, y + 16, 11, '#9fd3ef', 'left', 700, 2);
  const grad = c.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#37d67a'); grad.addColorStop(0.45, '#ffd23c'); grad.addColorStop(1, '#ff5a3c');
  c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, mx, y + 26, mw, 14, 7); c.fill();
  c.fillStyle = grad;
  const frac = (game.aim.power - 150) / (640 - 150);
  rr(c, mx, y + 26, Math.max(14, mw * frac), 14, 7); c.fill();
  text(c, game.aim.power < 275 ? 'GUARD WEIGHT' : game.aim.power < 380 ? 'DRAW WEIGHT' : game.aim.power < 480 ? 'HIT WEIGHT' : 'PEEL WEIGHT',
       mx + mw, y + 16, 11, '#ffd23c', 'right', 800, 1);
  // Curl dial.
  const cx = 952;
  text(c, 'CURL', cx, y + 16, 11, '#9fd3ef', 'left', 700, 2);
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.arc(cx + 34, y + 42, 17, Math.PI * 0.95, Math.PI * 2.05); c.stroke();
  const a = Math.PI * 1.5 + game.aim.curl * 0.85;
  c.strokeStyle = '#ffd23c'; c.lineWidth = 4;
  line(c, cx + 34, y + 42, cx + 34 + Math.cos(a) * 17, y + 42 + Math.sin(a) * 17);
  text(c, game.aim.curl < -0.15 ? 'IN-TURN' : game.aim.curl > 0.15 ? 'OUT-TURN' : 'STRAIGHT', cx + 66, y + 38, 12, '#fff', 'left', 800);
  // Deliver button.
  const bx = 1096;
  const canThrow = game.phase === 'aim' && game.humanTurn();
  c.fillStyle = canThrow ? '#37d67a' : 'rgba(255,255,255,.12)';
  rr(c, bx, y + 8, 112, 40, 10); c.fill();
  text(c, 'DELIVER ⏎', bx + 56, y + 28, 16, canThrow ? '#06351a' : '#7fa6c4', 'center', 800);
  game.buttons.push({ id: 'deliver', x: bx, y: y + 8, w: 112, h: 40 });
}

export function drawBanner(c, game) {
  if (!game.banner || game.phase === 'aim' || game.phase === 'slide') return;
  c.fillStyle = 'rgba(3,16,32,.72)'; rr(c, 340, 300, 600, 118, 18); c.fill();
  c.strokeStyle = 'rgba(255,210,60,.7)'; c.lineWidth = 2; c.stroke();
  text(c, game.banner, 640, 338, 34, '#fff', 'center', 800, 1);
  if (game.bannerSub) text(c, game.bannerSub, 640, 378, 17, '#bfe4ff', 'center', 600);
}

export function drawTitle(c, game) {
  c.fillStyle = 'rgba(3,14,28,.55)'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(5,26,48,.94)'; rr(c, 300, 92, 680, 520, 22); c.fill();
  c.strokeStyle = 'rgba(120,220,255,.55)'; c.lineWidth = 2; c.stroke();
  text(c, 'AURORA CURLING', 640, 152, 52, '#ffffff', 'center', 800, 3);
  text(c, 'EMBER  vs  GLACIER  ·  CHAMPIONSHIP SHEET', 640, 194, 16, '#8fe3ff', 'center', 700, 2);
  text(c, 'Call the shot, ride the curl, sweep it home.', 640, 228, 17, '#d8f2ff', 'center', 500);
  game.buttons = [];
  const opts = [
    ['vsai:club', '▶  VS GLACIER — CLUB'], ['vsai:pro', '▶  VS GLACIER — PRO'],
    ['vsai:world', '▶  VS GLACIER — WORLD'], ['2p', '▶  TWO PLAYERS — HOT SEAT'],
  ];
  opts.forEach(([id, label], i) => {
    const x = 430, y = 262 + i * 56;
    c.fillStyle = i === 1 ? '#ff5a3c' : 'rgba(255,255,255,.10)';
    rr(c, x, y, 420, 44, 11); c.fill();
    text(c, label, 640, y + 22, 18, '#fff', 'center', 800, 1);
    game.buttons.push({ id, x, y, w: 420, h: 44 });
  });
  text(c, `Match length:  ${[4, 8, 10].map((n) => n === game.endsTotal ? `[ ${n} ends ]` : `${n} ends`).join('   ')}   (press E)`, 640, 502, 15, '#bfe4ff');
  text(c, 'Mouse aim · ↑↓ weight · ←→ curl · SPACE deliver · hold S to sweep', 640, 536, 14, '#9fd3ef');
  text(c, 'Real rules: hammer, free-guard zone, hog line, blank ends.', 640, 562, 14, '#9fd3ef');
  text(c, '🏆 Tournament ladder: Rookie Rink → Aurora Semifinal → Championship Final (press L)', 640, 584, 13.5, '#ffd23c', 'center', 700);
  text(c, 'Career league (C) · Daily challenge (V) · Rink themes: Aurora / Volcano / Glacier (Y) · Replay (P)', 640, 604, 12.5, '#8fe3ff', 'center', 600);
}

export function drawGameOver(c, game) {
  c.fillStyle = 'rgba(3,14,28,.62)'; c.fillRect(0, 0, W, H);
  const winner = TEAMS[game.score[0] > game.score[1] ? 0 : 1];
  c.fillStyle = 'rgba(5,26,48,.95)'; rr(c, 330, 150, 620, 400, 22); c.fill();
  c.strokeStyle = winner.color; c.lineWidth = 3; c.stroke();
  text(c, '🏆', 640, 212, 44, '#ffd23c');
  text(c, `${winner.name} WINS`, 640, 272, 46, '#fff', 'center', 800, 2);
  text(c, `${game.score[0]} — ${game.score[1]}`, 640, 330, 40, winner.color, 'center', 800);
  game.endScores.forEach((es, i) => {
    const x = 640 - game.endScores.length * 21 + i * 42;
    c.fillStyle = es.team >= 0 ? TEAMS[es.team].color : 'rgba(255,255,255,.18)';
    rr(c, x, 372, 36, 26, 6); c.fill();
    text(c, es.team >= 0 ? String(es.points) : '–', x + 18, 385, 15, '#fff');
  });
  text(c, game.mode === '2p' ? 'A classic on the aurora sheet.' :
       winner.id === 0 ? 'You out-skipped the Glacier. The club is yours tonight.' :
       'Glacier takes it — run it back, skip.', 640, 438, 16, '#d8f2ff', 'center', 500);
  game.buttons = [{ id: 'again', x: 500, y: 468, w: 280, h: 46 }];
  c.fillStyle = '#37d67a'; rr(c, 500, 468, 280, 46, 11); c.fill();
  text(c, 'PLAY AGAIN', 640, 491, 18, '#06351a', 'center', 800, 1);
}

// House zoom inset, bottom-left of the sheet, while aiming or sliding.
export function drawHouseZoom(c, game) {
  const x = 72, y = 452, w = 196, h = 176, scale = 0.72;
  c.fillStyle = 'rgba(235,248,255,.94)'; rr(c, x, y, w, h, 12); c.fill();
  c.strokeStyle = 'rgba(28,90,160,.6)'; c.lineWidth = 2; c.stroke();
  c.save(); rr(c, x, y, w, h, 12); c.clip();
  const cx = x + w / 2, cy = y + h / 2 + 6;
  for (const [r, col] of [[HOUSE_R, '#1c6fd9'], [HOUSE_R * 0.66, '#fff'], [HOUSE_R * 0.34, '#e33b2e'], [13, '#fff']]) {
    c.beginPath(); c.arc(cx, cy, r * scale, 0, 6.29); c.fillStyle = col; c.fill();
  }
  for (const s of game.stones) {
    if (s.removed || distToButton(s) > 190) continue;
    const zx = cx + (s.x - TEE_X) * scale, zy = cy + (s.y - CENTER_Y) * scale;
    c.beginPath(); c.arc(zx, zy, STONE_R * scale, 0, 6.29);
    c.fillStyle = '#46586c'; c.fill();
    c.fillStyle = TEAMS[s.team].color; rr(c, zx - 8, zy - 3, 16, 6, 3); c.fill();
  }
  c.restore();
  text(c, 'HOUSE CAM', x + w / 2, y + 14, 11, '#14507e', 'center', 800, 2);
}

// Career league table overlay (press C).
export function drawLeague(c, league) {
  c.fillStyle = 'rgba(4,18,36,.94)'; rr(c, 84, 140, 372, 330, 16); c.fill();
  c.strokeStyle = 'rgba(255,210,60,.7)'; c.lineWidth = 2; c.stroke();
  text(c, '🏆 CAREER LEAGUE', 270, 170, 19, '#ffd23c', 'center', 800, 1);
  [...league].sort((a,b)=>b.pts-a.pts).forEach((row,i)=>{
    const y = 202 + i*32;
    if (row.club.includes('You')) { c.fillStyle='rgba(255,90,60,.25)'; rr(c, 102, y-14, 336, 28, 8); c.fill(); }
    text(c, String(i+1), 124, y, 15, '#9fd3ef', 'center', 800);
    text(c, row.club, 152, y, 15, '#ffffff', 'left', 700);
    text(c, row.pts + ' pts', 418, y, 15, '#ffd23c', 'right', 800);
  });
  text(c, 'Win ladder matches to climb · press C to close', 270, 452, 12, '#9fd3ef');
}
// Skip portraits beside the scoreboard.
export function drawPortrait(c, x, y, team) {
  c.fillStyle = team.color; c.beginPath(); c.arc(x, y, 17, 0, 6.29); c.fill();
  c.fillStyle = '#ffd9b3'; c.beginPath(); c.arc(x, y-3, 10, 0, 6.29); c.fill();
  c.fillStyle = team.deep; c.beginPath(); c.arc(x, y-9, 10, 3.14, 6.29); c.fill();
  c.fillStyle = '#223'; c.beginPath(); c.arc(x-3.5, y-3, 1.6, 0, 6.29); c.arc(x+3.5, y-3, 1.6, 0, 6.29); c.fill();
  c.strokeStyle = '#223'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y+1, 4.5, 0.3, 2.84); c.stroke();
}
