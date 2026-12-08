// Everything the eye sees: the stands and crowd, the marked pitch, the goals,
// the players, the ball and the scoreboard. The renderer only reads state;
// it never changes it.
import { BALL, FIELD, FONT, PALETTE, TEAMS } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const MID_X = (FIELD.left + FIELD.right) / 2;
const MID_Y = (FIELD.top + FIELD.bottom) / 2;

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = FIELD.width;
  const H = FIELD.height;
  // The crowd is fixed at boot so it never shimmers between frames.
  const crowdRandom = createRandom(20261207);
  const crowdDots = [];
  const crowdColours = ['#ffd23f', '#ff7a1a', '#ffffff', '#12b5a5', '#f2f2f2', '#ff5d8f', '#7ec8ff'];
  for (let i = 0; i < 520; i++) {
    const side = i % 4;
    let x;
    let y;
    if (side === 0) {
      x = crowdRandom.range(8, W - 8);
      y = crowdRandom.range(8, FIELD.top - 18);
    } else if (side === 1) {
      x = crowdRandom.range(8, W - 8);
      y = crowdRandom.range(FIELD.bottom + 18, H - 8);
    } else if (side === 2) {
      x = crowdRandom.range(8, FIELD.left - 18);
      y = crowdRandom.range(FIELD.top, FIELD.bottom);
    } else {
      x = crowdRandom.range(FIELD.right + 18, W - 8);
      y = crowdRandom.range(FIELD.top, FIELD.bottom);
    }
    crowdDots.push({ x, y, c: crowdColours[i % crowdColours.length], ph: crowdRandom.range(0, Math.PI * 2) });
  }

  function resize() {
    const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    canvas.width = Math.round(W * (window.devicePixelRatio || 1));
    canvas.height = Math.round(H * (window.devicePixelRatio || 1));
    canvas.style.width = `${Math.floor(W * scale)}px`;
    canvas.style.height = `${Math.floor(H * scale)}px`;
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawStands(state, now) {
    ctx.fillStyle = PALETTE.stand;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.standDark;
    ctx.fillRect(0, 0, W, FIELD.top - 26);
    ctx.fillRect(0, FIELD.bottom + 26, W, H - FIELD.bottom - 26);
    ctx.fillRect(0, FIELD.top - 26, FIELD.left - 26, FIELD.bottom - FIELD.top + 52);
    ctx.fillRect(FIELD.right + 26, FIELD.top - 26, W - FIELD.right - 26, FIELD.bottom - FIELD.top + 52);
    // Ad boards around the pitch.
    ctx.fillStyle = '#f4f7f5';
    ctx.fillRect(FIELD.left - 24, FIELD.top - 24, FIELD.right - FIELD.left + 48, 10);
    ctx.fillRect(FIELD.left - 24, FIELD.bottom + 14, FIELD.right - FIELD.left + 48, 10);
    ctx.fillStyle = '#10202b';
    ctx.font = `bold 9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SUNSET CUP  •  MAKE.FUN  •  SUNSET CUP  •  MAKE.FUN', MID_X, FIELD.top - 19);
    ctx.fillText('DREAMSCAPE  •  FOXES vs GULLS  •  DREAMSCAPE  •  FOXES vs GULLS', MID_X, FIELD.bottom + 19);
    // The crowd: dots that jump higher the more excited they are.
    for (const d of crowdDots) {
      const jump = Math.abs(Math.sin(now / 260 + d.ph)) * state.crowd * 7;
      ctx.fillStyle = d.c;
      ctx.beginPath();
      ctx.arc(d.x, d.y - jump, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPitch() {
    // Mowing stripes.
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
      ctx.fillRect(FIELD.left + (i * (FIELD.right - FIELD.left)) / 10, FIELD.top, (FIELD.right - FIELD.left) / 10 + 1, FIELD.bottom - FIELD.top);
    }
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(MID_X, FIELD.top);
    ctx.lineTo(MID_X, FIELD.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(MID_X, MID_Y, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.arc(MID_X, MID_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and arcs, both ends.
    for (const side of [0, 1]) {
      const gx = side === 0 ? FIELD.left : FIELD.right;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(gx, MID_Y - 130, 150 * dir, 260);
      ctx.strokeRect(gx, MID_Y - 62, 62 * dir, 124);
      ctx.beginPath();
      ctx.arc(gx + 150 * dir, MID_Y, 54, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
      ctx.stroke();
      // Penalty spot.
      ctx.beginPath();
      ctx.arc(gx + 108 * dir, MID_Y, 4, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs.
      for (const cy of [FIELD.top, FIELD.bottom]) {
        ctx.beginPath();
        ctx.arc(gx, cy, 16, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawGoals() {
    for (const side of [0, 1]) {
      const gx = side === 0 ? FIELD.left : FIELD.right;
      const dir = side === 0 ? -1 : 1;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(gx, MID_Y - FIELD.goalHalf, FIELD.goalDepth * dir, FIELD.goalHalf * 2);
      ctx.strokeStyle = PALETTE.net;
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = MID_Y - FIELD.goalHalf + (i * FIELD.goalHalf * 2) / 4;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.lineTo(gx + FIELD.goalDepth * dir, y);
        ctx.stroke();
      }
      for (let i = 0; i <= 3; i++) {
        const x = gx + (i * FIELD.goalDepth * dir) / 3;
        ctx.beginPath();
        ctx.moveTo(x, MID_Y - FIELD.goalHalf);
        ctx.lineTo(x, MID_Y + FIELD.goalHalf);
        ctx.stroke();
      }
      // Posts.
      ctx.fillStyle = PALETTE.post;
      for (const py of [MID_Y - FIELD.goalHalf, MID_Y + FIELD.goalHalf]) {
        ctx.beginPath();
        ctx.arc(gx, py, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPlayer(p, now) {
    const team = TEAMS[p.team];
    // Shadow.
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 13, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: shirt circle with trim ring and number.
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.faceX * 19, p.y + p.faceY * 19);
    ctx.stroke();
    // Goalkeeper gloves: two white dots at the sides.
    if (p.role === 'GK') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x - 13, p.y + 6, 3.4, 0, Math.PI * 2);
      ctx.arc(p.x + 13, p.y + 6, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // The player you control wears a bouncing YOU marker.
    if (p.controlled) {
      const bob = Math.sin(now / 180) * 3;
      ctx.fillStyle = PALETTE.accent;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 30 + bob);
      ctx.lineTo(p.x - 8, p.y - 42 + bob);
      ctx.lineTo(p.x + 8, p.y - 42 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillText('YOU', p.x, p.y - 50 + bob);
      // Stamina ring under the controlled player.
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = p.stamina > 30 ? PALETTE.accent : '#ff5d5d';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 20, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p.stamina) / 100);
      ctx.stroke();
    }
  }

  function drawBall(b) {
    // Shadow stays on the grass; the ball itself rises with z.
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 8, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Speed streak when the ball is flying.
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 420) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x - (b.vx / speed) * 34, b.y - b.z - (b.vy / speed) * 34);
      ctx.lineTo(b.x - b.z * 0, b.y - b.z);
      ctx.stroke();
    }
    const by = b.y - b.z;
    ctx.fillStyle = PALETTE.ball;
    ctx.beginPath();
    ctx.arc(b.x, by, BALL.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ballPatch;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.ballPatch;
    ctx.beginPath();
    ctx.arc(b.x - 3, by - 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x + 4, by + 3, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScoreboard(state) {
    const w = 460;
    const h = 52;
    const x = MID_X - w / 2;
    const y = 12;
    ctx.fillStyle = 'rgba(16,24,32,0.88)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = TEAMS.home.shirt;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('FOXES', x + 82, y + 19);
    ctx.fillStyle = TEAMS.away.shirt;
    ctx.fillText('GULLS', x + w - 82, y + 19);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`${state.score.home}  –  ${state.score.away}`, MID_X, y + 20);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText(`⏱ ${fmtClock(state.clock)}  •  Shots ${state.shots.home}–${state.shots.away}  •  Passes ${state.passes.home}–${state.passes.away}`, MID_X, y + 40);
  }

  function drawHint(state) {
    ctx.fillStyle = 'rgba(16,24,32,0.72)';
    ctx.beginPath();
    ctx.roundRect(14, H - 34, 560, 24, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('WASD / arrows move  •  SPACE shoot  •  CLICK / K pass  •  SHIFT sprint  •  P pause', 26, H - 22);
    const controlled = state.players.find((p) => p.controlled);
    if (controlled) {
      ctx.fillStyle = 'rgba(16,24,32,0.72)';
      ctx.beginPath();
      ctx.roundRect(W - 260, H - 34, 246, 24, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'right';
      ctx.fillText(`Stamina ${Math.round(controlled.stamina)}%`, W - 26, H - 22);
      ctx.textAlign = 'left';
    }
  }

  function banner(title, sub, colour) {
    ctx.fillStyle = 'rgba(10,16,22,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colour || PALETTE.accent;
    ctx.font = `bold 84px ${FONT}`;
    ctx.fillText(title, MID_X, MID_Y - 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `24px ${FONT}`;
    ctx.fillText(sub, MID_X, MID_Y + 44);
  }

  function draw(state, screen, best) {
    const now = performance.now();
    ctx.clearRect(0, 0, W, H);
    drawStands(state, now);
    drawPitch();
    drawGoals();
    // Goalkeepers behind the ball, outfielders by depth.
    const sorted = [...state.players].sort((a, b) => a.y - b.y);
    for (const p of sorted) drawPlayer(p, now);
    drawBall(state.ball);
    if (screen !== SCREEN_TITLE) drawScoreboard(state);

    if (state.phase === 'goal' && screen === SCREEN_PLAY) {
      const scorer = TEAMS[state.goalScorer ?? 'home'];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(10,16,22,0.45)';
      ctx.fillRect(0, MID_Y - 92, W, 150);
      ctx.fillStyle = PALETTE.goalFlash;
      ctx.font = `bold 92px ${FONT}`;
      ctx.fillText('GOAL!', MID_X, MID_Y - 30);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillText(`${scorer.name} score — ${state.score.home}–${state.score.away}`, MID_X, MID_Y + 42);
    }
    if (state.message) {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(16,24,32,0.85)';
      ctx.beginPath();
      ctx.roundRect(MID_X - 110, 84, 220, 34, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillText(state.message, MID_X, 101);
    }
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(10,16,22,0.45)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillText('★  THE SUNSET CUP FINAL  ★', MID_X, 150);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 96px ${FONT}`;
      ctx.fillText('SUNSET CUP', MID_X, 232);
      ctx.font = `bold 34px ${FONT}`;
      ctx.fillStyle = TEAMS.home.shirt;
      ctx.fillText('FOXES', MID_X - 190, 306);
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('vs', MID_X, 306);
      ctx.fillStyle = TEAMS.away.shirt;
      ctx.fillText('GULLS', MID_X + 190, 306);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `20px ${FONT}`;
      ctx.fillText('5-a-side arcade soccer  •  2-minute match  •  most goals wins', MID_X, 356);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 22px ${FONT}`;
      const blink = Math.sin(now / 300) > -0.2;
      if (blink) ctx.fillText('Press SPACE or CLICK to kick off', MID_X, 420);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `16px ${FONT}`;
      ctx.fillText('WASD / arrows move   •   SPACE shoot   •   CLICK pass   •   SHIFT sprint', MID_X, 470);
      if (best > 0) {
        ctx.fillStyle = PALETTE.accent;
        ctx.font = `bold 16px ${FONT}`;
        ctx.fillText(`Best result: Foxes ${best}`, MID_X, 510);
      }
    }
    if (screen === SCREEN_PAUSED) {
      banner('PAUSED', 'Press P to keep playing', PALETTE.text);
    }
    if (screen === SCREEN_OVER) {
      const homeWon = state.score.home > state.score.away;
      const drawn = state.score.home === state.score.away;
      ctx.fillStyle = 'rgba(10,16,22,0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 76px ${FONT}`;
      ctx.fillText('FULL TIME', MID_X, 190);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 44px ${FONT}`;
      ctx.fillText(`FOXES ${state.score.home} – ${state.score.away} GULLS`, MID_X, 280);
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillStyle = homeWon ? TEAMS.home.shirt : drawn ? PALETTE.muted : TEAMS.away.shirt;
      ctx.fillText(drawn ? 'A draw under the sunset.' : homeWon ? 'The Foxes lift the Sunset Cup!' : 'The Gulls steal it at the death.', MID_X, 340);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `19px ${FONT}`;
      ctx.fillText(`Shots ${state.shots.home}–${state.shots.away}   •   Passes ${state.passes.home}–${state.passes.away}`, MID_X, 396);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 21px ${FONT}`;
      if (Math.sin(now / 300) > -0.2) ctx.fillText('Press SPACE to play again', MID_X, 452);
    }
    if (screen === SCREEN_PLAY) drawHint(state);
  }

  return { draw, resize };
}
