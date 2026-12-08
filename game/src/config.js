// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.
export const FIELD = {
  width: 1280,
  height: 720,
  // The pitch itself, inside the stands.
  left: 96,
  right: 1184,
  top: 96,
  bottom: 624,
  goalHalf: 92, // half the height of a goal mouth
  goalDepth: 34,
};

export const STEP = 1 / 60;
export const MATCH_SECONDS = 120;

export const PLAYER = {
  radius: 15,
  accel: 1500,
  maxSpeed: 235,
  sprintSpeed: 305,
  staminaMax: 100,
  sprintDrain: 26, // per second while sprinting
  staminaRegen: 13, // per second while not sprinting
  kickCooldown: 0.28,
};

export const BALL = {
  radius: 10,
  friction: 0.985, // per step at 60Hz, rolling on grass
  maxSpeed: 980,
  dribbleGap: 24, // how far ahead of a dribbling carrier the ball sits
};

export const TEAMS = {
  home: {
    id: 'home',
    name: 'SUNSET FOXES',
    short: 'FOXES',
    shirt: '#ff7a1a',
    shorts: '#1c2733',
    socks: '#ff7a1a',
    trim: '#ffffff',
  },
  away: {
    id: 'away',
    name: 'HARBOR GULLS',
    short: 'GULLS',
    shirt: '#12b5a5',
    shorts: '#10202b',
    socks: '#12b5a5',
    trim: '#ffffff',
  },
};

// 5-a-side formation, given as fractions of the pitch (x from own goal).
// Home attacks right, away attacks left; away spots are mirrored at setup.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.24, y: 0.28 },
  { role: 'DF', x: 0.24, y: 0.72 },
  { role: 'FW', x: 0.58, y: 0.32 },
  { role: 'FW', x: 0.58, y: 0.68 },
];

export const PALETTE = {
  stand: '#17301f',
  standDark: '#122619',
  grassA: '#3da33f',
  grassB: '#359238',
  line: 'rgba(255,255,255,0.92)',
  net: 'rgba(255,255,255,0.85)',
  post: '#f5f5f5',
  ball: '#ffffff',
  ballPatch: '#1c2733',
  shadow: 'rgba(0,0,0,0.28)',
  panel: '#101820',
  panelEdge: '#2c3e50',
  text: '#f4f7f5',
  muted: '#b8c4bd',
  accent: '#ffd23f',
  goalFlash: '#ffd23f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'sunset-cup-soccer.best';
