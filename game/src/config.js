// Aurora Curling — sheet geometry and tuning, in canvas pixels (1280x720).
export const W = 1280, H = 720;
export const SHEET = { x: 56, y: 132, w: 1168, h: 512 };
export const CENTER_Y = 388;
export const HACK_X = 150;          // delivery hack
export const HOG_X = 742;           // far hog line
export const TEE_X = 1022;          // house centre (the button)
export const BACK_X = 1168;         // back line
export const SIDE_TOP = 168, SIDE_BOT = 608;
export const STONE_R = 20;
export const HOUSE_R = 122;         // 12-foot ring
export const FRICTION = 54;         // px/s^2 on unswept pebbled ice
export const SWEEP_FRICTION = 0.52; // sweeping melts a film: far less drag
export const CURL_ACCEL = 15;       // lateral px/s^2 at full handle
export const RESTITUTION = 0.93;    // granite on granite is lively
export const MIN_POWER = 150, MAX_POWER = 640;

export const TEAMS = [
  { id: 0, name: 'EMBER', short: 'EMB', color: '#ff5a3c', deep: '#b92c14', glow: 'rgba(255,90,60,.55)' },
  { id: 1, name: 'GLACIER', short: 'GLA', color: '#22b8f0', deep: '#0b6ea8', glow: 'rgba(34,184,240,.55)' },
];

export const DIFFICULTIES = {
  club:  { label: 'Club',  aimErr: 15, powErr: 17, smart: 0.45 },
  pro:   { label: 'Pro',   aimErr: 8,  powErr: 9,  smart: 0.75 },
  world: { label: 'World', aimErr: 4,  powErr: 4.5, smart: 0.95 },
};

// Weight presets a skip would call, as release speed in px/s.
export const SHOT_CALLS = [
  { id: 'guard',   label: 'GUARD',   power: 262, note: 'sit in front of the house' },
  { id: 'draw',    label: 'DRAW',    power: 318, note: 'come to rest on the button' },
  { id: 'freeze',  label: 'FREEZE',  power: 330, note: 'tap and stay glued' },
  { id: 'takeout', label: 'TAKEOUT', power: 520, note: 'blast it out of the house' },
];

// Tournament ladder: three Glacier skips of rising strength.
export const LADDER = [
  { name: 'Rookie Rink', skip: 'Mika Frost', difficulty: 'club', ends: 4 },
  { name: 'Aurora Semifinal', skip: 'Soren Vale', difficulty: 'pro', ends: 8 },
  { name: 'Championship Final', skip: 'Ingrid Halvorsen', difficulty: 'world', ends: 10 },
];
// Ice changes every end: keen, standard, or heavy — shown on the HUD.
export const ICE_CONDITIONS = [
  { name: 'KEEN ICE', friction: 0.88 },
  { name: 'STANDARD ICE', friction: 1.0 },
  { name: 'HEAVY ICE', friction: 1.14 },
];

// Three broadcast rink themes (press Y): aurora night, volcano caldera, glacier dawn.
export const THEMES = [
  { id:'aurora', name:'AURORA NIGHT', sky:['#07182e','#0a2748','#04101f'], bands:['rgba(64,255,190,.13)','rgba(80,200,255,.10)','rgba(170,110,255,.09)'], board:'#0d3358', trim:'#ffd23c' },
  { id:'volcano', name:'VOLCANO CALDERA', sky:['#2a0a08','#571c0e','#160503'], bands:['rgba(255,120,40,.16)','rgba(255,60,30,.12)','rgba(255,190,60,.10)'], board:'#3d1408', trim:'#ff8c3c' },
  { id:'glacier', name:'GLACIER DAWN', sky:['#0a2e4a','#17648c','#07263d'], bands:['rgba(160,240,255,.15)','rgba(255,180,220,.10)','rgba(120,255,230,.10)'], board:'#0e4a6e', trim:'#8fe3ff' },
];
// Career league table: eight clubs, points update as you win ladder matches.
export const LEAGUE = [
  { club:'Ember (You)', pts:14 }, { club:'Glacier', pts:13 }, { club:'Caldera', pts:11 },
  { club:'Northlight', pts:10 }, { club:'Moonrink', pts:9 }, { club:'Highland', pts:7 },
  { club:'Slate & Ember', pts:6 }, { club:'Button & Broom', pts:4 },
];
// Training drills + a seeded daily challenge target.
export const DRILLS = ['Draw to the button','Freeze on shot stone','Peel the guard','Double takeout'];
export function dailyTarget(dateStr){ let h=0; for(const ch of dateStr) h=(h*31+ch.charCodeAt(0))>>>0;
  return { x: 1022 + (h%81)-40, y: 360 + ((h>>4)%121)-60, drill: DRILLS[h%DRILLS.length] }; }
