// The match itself: players, the ball, the clock, the AI and the rules.
// Everything here is plain arithmetic on the state object, so a screenshot
// scene can set the state directly and the renderer will show it.
import { BALL, FIELD, FORMATION, MATCH_SECONDS, PLAYER, STEP, TEAMS } from './config.js';

export const EVENT_GOAL_HOME = 1;
export const EVENT_GOAL_AWAY = 2;
export const EVENT_FULLTIME = 4;
export const EVENT_KICK = 8;
export const EVENT_SAVE = 16;
export const EVENT_WHISTLE = 32;

const MID_X = (FIELD.left + FIELD.right) / 2;
const MID_Y = (FIELD.top + FIELD.bottom) / 2;
const PITCH_W = FIELD.right - FIELD.left;
const PITCH_H = FIELD.bottom - FIELD.top;

function spot(team, formation, index) {
  const f = FORMATION[index];
  const fx = team === 'home' ? f.x : 1 - f.x;
  return {
    x: FIELD.left + fx * PITCH_W,
    y: FIELD.top + f.y * PITCH_H,
  };
}

function makePlayer(team, index) {
  const home = spot(team, FORMATION, index);
  return {
    team,
    role: FORMATION[index].role,
    num: index + 1,
    x: home.x,
    y: home.y,
    homeX: home.x,
    homeY: home.y,
    vx: 0,
    vy: 0,
    faceX: team === 'home' ? 1 : -1,
    faceY: 0,
    stamina: PLAYER.staminaMax,
    kickCd: 0,
    tackleCd: 0,
    controlled: false,
  };
}

function kickoffSpots(state) {
  for (const p of state.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.faceX = p.team === 'home' ? 1 : -1;
    p.faceY = 0;
    p.kickCd = 0;
  }
  // The home forward takes the kickoff at the centre spot.
  const striker = state.players.find((p) => p.team === 'home' && p.role === 'FW');
  striker.x = MID_X - 30;
  striker.y = MID_Y;
  state.ball.x = MID_X;
  state.ball.y = MID_Y;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.carrier = striker;
}

export function createWorld(random) {
  const players = [];
  for (let i = 0; i < 5; i++) players.push(makePlayer('home', i));
  for (let i = 0; i < 5; i++) players.push(makePlayer('away', i));

  const state = {
    players,
    ball: { x: MID_X, y: MID_Y, vx: 0, vy: 0, z: 0, vz: 0 },
    carrier: null,
    score: { home: 0, away: 0 },
    clock: MATCH_SECONDS,
    phase: 'kickoff', // kickoff | play | goal | fulltime
    goalTimer: 0,
    goalScorer: null,
    lastTouch: 'home',
    crowd: 0.25,
    message: '',
    messageTimer: 0,
    shots: { home: 0, away: 0 },
    passes: { home: 0, away: 0 },
    best: 0,
  };

  function reset(kickoffTeam) {
    state.clock = MATCH_SECONDS;
    state.score = { home: 0, away: 0 };
    state.shots = { home: 0, away: 0 };
    state.passes = { home: 0, away: 0 };
    state.phase = 'kickoff';
    state.goalTimer = 0;
    state.goalScorer = null;
    state.message = '';
    state.messageTimer = 0;
    state.crowd = 0.25;
    kickoffSpots(state);
    if (kickoffTeam === 'away') {
      const striker = state.players.find((p) => p.team === 'away' && p.role === 'FW');
      striker.x = MID_X + 30;
      striker.y = MID_Y;
      state.carrier = striker;
    }
  }

  function nearestOutfield(team, x, y, excludeGoalie = true) {
    let best = null;
    let bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== team) continue;
      if (excludeGoalie && p.role === 'GK') continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function nearestPlayer(team, x, y) {
    return nearestOutfield(team, x, y, false);
  }

  function pickControlled() {
    for (const p of state.players) p.controlled = false;
    const pick = nearestOutfield('home', state.ball.x, state.ball.y);
    if (pick) pick.controlled = true;
    return pick;
  }

  function movePlayer(p, tx, ty, dt, sprint) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const dist = Math.hypot(dx, dy);
    const max = sprint && p.stamina > 1 ? PLAYER.sprintSpeed : PLAYER.maxSpeed;
    if (dist > 4) {
      const want = Math.min(max, dist * 6);
      const ax = (dx / dist) * want;
      const ay = (dy / dist) * want;
      p.vx += (ax - p.vx) * Math.min(1, dt * 10);
      p.vy += (ay - p.vy) * Math.min(1, dt * 10);
      p.faceX = dx / dist;
      p.faceY = dy / dist;
    } else {
      p.vx *= Math.max(0, 1 - dt * 8);
      p.vy *= Math.max(0, 1 - dt * 8);
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = Math.max(FIELD.left - 26, Math.min(FIELD.right + 26, p.x));
    p.y = Math.max(FIELD.top - 14, Math.min(FIELD.bottom + 14, p.y));
    if (sprint && dist > 4) {
      p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
    } else {
      p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
    }
    if (p.kickCd > 0) p.kickCd -= dt;
    if (p.tackleCd > 0) p.tackleCd -= dt;
  }

  function shoot(p, aimY) {
    if (p.kickCd > 0) return 0;
    const goalX = p.team === 'home' ? FIELD.right : FIELD.left;
    const goalY = MID_Y + (aimY ?? (random.range(-52, 52)));
    const dx = goalX - state.ball.x;
    const dy = goalY - state.ball.y;
    const dist = Math.hypot(dx, dy);
    const power = Math.min(BALL.maxSpeed, 560 + dist * 0.9);
    state.ball.vx = (dx / dist) * power;
    state.ball.vy = (dy / dist) * power;
    state.ball.vz = 170; // a shot rises off the grass
    state.carrier = null;
    state.lastTouch = p.team;
    state.shots[p.team] += 1;
    state.crowd = Math.min(1, state.crowd + 0.25);
    p.kickCd = PLAYER.kickCooldown;
    return EVENT_KICK;
  }

  function passBall(p, pointer) {
    if (p.kickCd > 0) return 0;
    // Best teammate: the one most in the direction of the pointer.
    let best = null;
    let bestScore = -Infinity;
    const px = (pointer?.x ?? (p.team === 'home' ? FIELD.right : FIELD.left)) - p.x;
    const py = (pointer?.y ?? MID_Y) - p.y;
    const plen = Math.hypot(px, py) || 1;
    for (const mate of state.players) {
      if (mate.team !== p.team || mate === p) continue;
      const mx = mate.x - p.x;
      const my = mate.y - p.y;
      const mlen = Math.hypot(mx, my) || 1;
      const align = (mx * px + my * py) / (mlen * plen);
      const forward = p.team === 'home' ? mx : -mx;
      const score = align * 2 + forward / 400 + (mate.role === 'FW' ? 0.15 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (!best) return 0;
    // Lead the receiver slightly along its run.
    const tx = best.x + best.vx * 0.25;
    const ty = best.y + best.vy * 0.25;
    const dx = tx - state.ball.x;
    const dy = ty - state.ball.y;
    const dist = Math.hypot(dx, dy) || 1;
    const power = Math.min(640, 380 + dist * 0.7);
    state.ball.vx = (dx / dist) * power;
    state.ball.vy = (dy / dist) * power;
    state.ball.vz = 40;
    state.carrier = null;
    state.lastTouch = p.team;
    state.passes[p.team] += 1;
    p.kickCd = PLAYER.kickCooldown;
    return EVENT_KICK;
  }

  function placeDeadBall(team, x, y, label) {
    const taker = nearestPlayer(team, x, y);
    state.ball.x = Math.max(FIELD.left + 14, Math.min(FIELD.right - 14, x));
    state.ball.y = Math.max(FIELD.top + 14, Math.min(FIELD.bottom - 14, y));
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.z = 0;
    state.ball.vz = 0;
    taker.x = state.ball.x;
    taker.y = state.ball.y;
    taker.vx = 0;
    taker.vy = 0;
    state.carrier = taker;
    state.lastTouch = team;
    state.message = label;
    state.messageTimer = 1.4;
  }

  function checkGoal() {
    const b = state.ball;
    if (b.x < FIELD.left && Math.abs(b.y - MID_Y) < FIELD.goalHalf - 4) {
      return 'away'; // into the home goal: away scores
    }
    if (b.x > FIELD.right && Math.abs(b.y - MID_Y) < FIELD.goalHalf - 4) {
      return 'home';
    }
    return null;
  }

  function stepBall(dt) {
    const b = state.ball;
    if (state.carrier) {
      const c = state.carrier;
      b.x = c.x + c.faceX * BALL.dribbleGap;
      b.y = c.y + c.faceY * BALL.dribbleGap;
      b.vx = c.vx;
      b.vy = c.vy;
      b.z = 0;
      b.vz = 0;
      return 0;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    // Height: a struck ball rises, gravity brings it back down.
    if (b.z > 0 || b.vz > 0) {
      b.vz -= 520 * dt;
      b.z += b.vz * dt;
      if (b.z <= 0) {
        b.z = 0;
        b.vz = 0;
      }
    }
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 0) {
      const keep = Math.pow(BALL.friction, dt / STEP);
      b.vx *= keep;
      b.vy *= keep;
      if (speed < 12) {
        b.vx = 0;
        b.vy = 0;
      }
    }
    // Goal posts: small circles the ball bounces off.
    for (const gx of [FIELD.left, FIELD.right]) {
      for (const gy of [MID_Y - FIELD.goalHalf, MID_Y + FIELD.goalHalf]) {
        const dx = b.x - gx;
        const dy = b.y - gy;
        const d = Math.hypot(dx, dy);
        if (d < BALL.radius + 5 && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          const dot = b.vx * nx + b.vy * ny;
          if (dot < 0) {
            b.vx -= 2 * dot * nx;
            b.vy -= 2 * dot * ny;
            b.vx *= 0.7;
            b.vy *= 0.7;
          }
          b.x = gx + nx * (BALL.radius + 5);
          b.y = gy + ny * (BALL.radius + 5);
        }
      }
    }
    const scorer = state.phase === 'play' ? checkGoal() : null;
    if (scorer) {
      state.score[scorer] += 1;
      state.phase = 'goal';
      state.goalTimer = 2.6;
      state.goalScorer = scorer;
      state.crowd = 1;
      state.message = '';
      // Let the ball settle in the net.
      b.vx *= 0.2;
      b.vy *= 0.2;
      b.x = Math.max(FIELD.left - FIELD.goalDepth + 8, Math.min(FIELD.right + FIELD.goalDepth - 8, b.x));
      return scorer === 'home' ? EVENT_GOAL_HOME : EVENT_GOAL_AWAY;
    }
    // Inside the goal mouth the net holds the ball; elsewhere the line is a wall.
    const inMouth = Math.abs(b.y - MID_Y) < FIELD.goalHalf - BALL.radius;
    if (b.x < FIELD.left - FIELD.goalDepth) {
      b.x = FIELD.left - FIELD.goalDepth;
      b.vx = Math.abs(b.vx) * 0.4;
    } else if (b.x > FIELD.right + FIELD.goalDepth) {
      b.x = FIELD.right + FIELD.goalDepth;
      b.vx = -Math.abs(b.vx) * 0.4;
    }
    if (!inMouth) {
      if (b.x < FIELD.left + BALL.radius) {
        b.x = FIELD.left + BALL.radius;
        b.vx = Math.abs(b.vx) * 0.55;
      } else if (b.x > FIELD.right - BALL.radius) {
        b.x = FIELD.right - BALL.radius;
        b.vx = -Math.abs(b.vx) * 0.55;
      }
    }
    if (b.y < FIELD.top + BALL.radius) {
      b.y = FIELD.top + BALL.radius;
      b.vy = Math.abs(b.vy) * 0.55;
      return deadBall('side');
    }
    if (b.y > FIELD.bottom - BALL.radius) {
      b.y = FIELD.bottom - BALL.radius;
      b.vy = -Math.abs(b.vy) * 0.55;
      return deadBall('side');
    }
    if (b.x <= FIELD.left + BALL.radius || b.x >= FIELD.right - BALL.radius) {
      return deadBall('line');
    }
    return 0;
  }

  function deadBall(kind) {
    const b = state.ball;
    const attackingHome = b.x > MID_X;
    if (kind === 'side') {
      const team = state.lastTouch === 'home' ? 'away' : 'home';
      placeDeadBall(team, b.x, b.y < MID_Y ? FIELD.top + 16 : FIELD.bottom - 16, 'THROW-IN');
      return 0;
    }
    // Goal line, outside the mouth.
    if (attackingHome) {
      if (state.lastTouch === 'home') placeDeadBall('away', MID_X + 260, MID_Y, 'GOAL KICK');
      else placeDeadBall('home', FIELD.right - 24, b.y < MID_Y ? FIELD.top + 24 : FIELD.bottom - 24, 'CORNER');
    } else {
      if (state.lastTouch === 'away') placeDeadBall('home', MID_X - 260, MID_Y, 'GOAL KICK');
      else placeDeadBall('away', FIELD.left + 24, b.y < MID_Y ? FIELD.top + 24 : FIELD.bottom - 24, 'CORNER');
    }
    return 0;
  }

  function aiThink(p, dt) {
    const b = state.ball;
    const ownGoalX = p.team === 'home' ? FIELD.left : FIELD.right;
    const attackX = p.team === 'home' ? FIELD.right : FIELD.left;
    if (p.role === 'GK') {
      // Hold the line, track the ball, charge a close shot.
      const ballThreat = p.team === 'home' ? b.x < MID_X - 60 : b.x > MID_X + 60;
      const tx = ownGoalX + (p.team === 'home' ? 22 : -22);
      const ty = Math.max(MID_Y - FIELD.goalHalf + 10, Math.min(MID_Y + FIELD.goalHalf - 10, b.y));
      if (ballThreat && Math.hypot(b.x - p.x, b.y - p.y) < 150) {
        movePlayer(p, b.x, b.y, dt, true);
      } else {
        movePlayer(p, tx, ty, dt, false);
      }
      return;
    }
    const isCarrier = state.carrier === p;
    if (isCarrier) {
      // Dribble upfield, shoot in range, pass when pressed.
      const distGoal = Math.hypot(attackX - p.x, MID_Y - p.y);
      const presser = nearestOutfield(p.team === 'home' ? 'away' : 'home', p.x, p.y);
      const pressed = presser && Math.hypot(presser.x - p.x, presser.y - p.y) < 55;
      if (distGoal < 270 && random.next() < dt * 1.6) {
        shoot(p);
        return;
      }
      if (pressed && random.next() < dt * 2.4) {
        passBall(p, { x: attackX, y: MID_Y + random.range(-160, 160) });
        return;
      }
      const tx = attackX + (p.team === 'home' ? -40 : 40);
      const ty = MID_Y + (p.y - MID_Y) * 0.4 + random.range(-8, 8);
      movePlayer(p, tx, ty, dt, distGoal < 320);
      return;
    }
    const teamHasBall = state.carrier && state.carrier.team === p.team;
    if (teamHasBall) {
      // Support run: push up into space ahead of the ball.
      const ahead = p.team === 'home' ? 150 : -150;
      const tx = Math.max(FIELD.left + 30, Math.min(FIELD.right - 30, p.homeX + ahead * 0.6 + (b.x - MID_X) * 0.25));
      const ty = Math.max(FIELD.top + 30, Math.min(FIELD.bottom - 30, p.homeY + (b.y - MID_Y) * 0.3));
      movePlayer(p, tx, ty, dt, false);
      return;
    }
    // Defending: the two nearest press, the rest fall back to shape.
    const distBall = Math.hypot(b.x - p.x, b.y - p.y);
    const mates = state.players.filter((q) => q.team === p.team && q.role !== 'GK');
    const sorted = [...mates].sort((a, c) => Math.hypot(b.x - a.x, b.y - a.y) - Math.hypot(b.x - c.x, b.y - c.y));
    const pressing = sorted[0] === p || sorted[1] === p;
    if (pressing && state.carrier) {
      movePlayer(p, b.x, b.y, dt, true);
    } else {
      const tx = Math.max(FIELD.left + 30, Math.min(FIELD.right - 30, p.homeX + (b.x - MID_X) * 0.35));
      const ty = Math.max(FIELD.top + 30, Math.min(FIELD.bottom - 30, p.homeY + (b.y - MID_Y) * 0.35));
      movePlayer(p, tx, ty, dt, false);
    }
    if (distBall < 30) {
      // A defender arriving at a loose ball clears it upfield.
      const dx = attackX - b.x;
      const dy = (MID_Y - b.y) * 0.5;
      const d = Math.hypot(dx, dy) || 1;
      state.ball.vx = (dx / d) * 560;
      state.ball.vy = (dy / d) * 560;
      state.ball.vz = 60;
      state.carrier = null;
      state.lastTouch = p.team;
    }
  }

  function tryTackle(dt) {
    if (!state.carrier) return;
    const c = state.carrier;
    for (const p of state.players) {
      if (p.team === c.team || p.tackleCd > 0) continue;
      if (Math.hypot(p.x - c.x, p.y - c.y) < 26) {
        if (random.next() < dt * 1.8) {
          state.carrier = p;
          state.lastTouch = p.team;
          p.tackleCd = 0.6;
          state.ball.vx = p.vx * 0.4;
          state.ball.vy = p.vy * 0.4;
        }
      }
    }
  }

  function tryPickup() {
    if (state.carrier) return;
    const b = state.ball;
    if (Math.hypot(b.vx, b.vy) > 420) return; // too hot to trap
    let best = null;
    let bestD = 26;
    for (const p of state.players) {
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) {
      state.carrier = best;
      state.lastTouch = best.team;
    }
  }

  function step(dt, input, actions, pointer) {
    let events = 0;
    if (state.messageTimer > 0) {
      state.messageTimer -= dt;
      if (state.messageTimer <= 0) state.message = '';
    }
    state.crowd = Math.max(0.12, state.crowd - dt * 0.12);
    if (state.phase === 'goal') {
      state.goalTimer -= dt;
      stepBall(dt);
      if (state.goalTimer <= 0) {
        state.phase = 'play';
        kickoffSpots(state);
        state.carrier = state.players.find((p) => p.team === (state.goalScorer === 'home' ? 'away' : 'home') && p.role === 'FW');
        if (state.carrier) {
          state.carrier.x = state.goalScorer === 'home' ? MID_X + 30 : MID_X - 30;
          state.carrier.y = MID_Y;
        }
      }
      return events;
    }
    if (state.phase === 'fulltime' || state.phase === 'kickoff') {
      if (state.phase === 'kickoff') {
        // Idle sway before kickoff so the title scene feels alive.
        for (const p of state.players) {
          p.x = p.homeX + Math.sin(performance.now() / 900 + p.num) * 2;
        }
      }
      return events;
    }
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = 'fulltime';
      state.message = '';
      return EVENT_FULLTIME | EVENT_WHISTLE;
    }
    const controlled = pickControlled();
    const move = input.moveVector();
    const sprint = input.sprinting();
    // actions arrives as a bitmask: 1 = shoot, 2 = pass (see input.js).
    const wantShoot = (actions & 1) !== 0;
    const wantPass = (actions & 2) !== 0;
    if (controlled) {
      const tx = controlled.x + move.x * 60;
      const ty = controlled.y + move.y * 60;
      movePlayer(controlled, tx, ty, dt, sprint && controlled.stamina > 1);
      if (state.carrier === controlled) {
        if (wantShoot) events |= shoot(controlled, pointer ? pointer.y : undefined);
        else if (wantPass) events |= passBall(controlled, pointer);
      } else if (wantShoot || wantPass) {
        // Off the ball, a press: burst toward the ball.
        movePlayer(controlled, state.ball.x, state.ball.y, dt, true);
      }
    }
    for (const p of state.players) {
      if (p === controlled) continue;
      aiThink(p, dt);
    }
    tryTackle(dt);
    events |= stepBall(dt);
    tryPickup();
    return events;
  }

  reset('home');

  return {
    state,
    reset,
    step,
    pickControlled,
    shoot,
    passBall,
    stageShot,
  };

  // Stage a fixed scene for a screenshot. Called by shots.js through the
  // world's state; kept here so staging and play share one state shape.
  function stageShot(name) {
    reset('home');
    if (name === 'start') {
      state.phase = 'kickoff';
      state.clock = MATCH_SECONDS;
      state.crowd = 0.4;
      return;
    }
    if (name === 'play') {
      state.phase = 'play';
      state.clock = 72;
      state.score = { home: 1, away: 0 };
      state.crowd = 0.55;
      const fw = state.players.find((p) => p.team === 'home' && p.role === 'FW' && p.num === 5);
      fw.x = 930;
      fw.y = 330;
      fw.faceX = 1;
      fw.faceY = 0.1;
      state.ball.x = 956;
      state.ball.y = 334;
      state.ball.vx = 420;
      state.ball.vy = 30;
      state.ball.vz = 60;
      state.carrier = null;
      const gk = state.players.find((p) => p.team === 'away' && p.role === 'GK');
      gk.x = 1150;
      gk.y = 330;
      const df = state.players.find((p) => p.team === 'away' && p.role === 'DF' && p.num === 2);
      df.x = 1010;
      df.y = 300;
      const mate = state.players.find((p) => p.team === 'home' && p.role === 'FW' && p.num === 4);
      mate.x = 860;
      mate.y = 430;
      pickControlled();
      return;
    }
    if (name === 'goal') {
      state.phase = 'goal';
      state.goalTimer = 2.2;
      state.clock = 47;
      state.score = { home: 2, away: 0 };
      state.goalScorer = 'home';
      state.crowd = 1;
      state.ball.x = FIELD.right + 18;
      state.ball.y = MID_Y - 20;
      state.ball.vx = 0;
      state.ball.vy = 0;
      const gk = state.players.find((p) => p.team === 'away' && p.role === 'GK');
      gk.x = 1130;
      gk.y = MID_Y + 60;
      const fw = state.players.find((p) => p.team === 'home' && p.role === 'FW' && p.num === 5);
      fw.x = 1000;
      fw.y = 300;
      pickControlled();
      return;
    }
    if (name === 'end') {
      state.phase = 'fulltime';
      state.clock = 0;
      state.score = { home: 2, away: 1 };
      state.shots = { home: 9, away: 6 };
      state.passes = { home: 41, away: 33 };
      state.crowd = 0.7;
      state.ball.x = MID_X;
      state.ball.y = MID_Y;
      return;
    }
  }
}
