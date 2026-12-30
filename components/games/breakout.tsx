"use client";

import { play } from "@/lib/sound";
import { illustrationBox, type Game, type GameApi } from "./game-shell";

// About's game: a brick-breaker. The character carries the paddle over its head;
// steer with the mouse, a drag, or ← → (A / D). Space / tap launches.
// Bricks higher up are worth more; clear the wall and a new one drops in.
// Same pixel grid as the other games: p = illustration size / 40.

const COLS = 6;
const ROWS = 5;
const BRICK_W = 14; // p
const BRICK_H = 5; // p
const BRICK_GAP = 1; // p
const PADDLE_W = 18; // p
const PADDLE_H = 3; // p
const BALL = 3; // p
const HERO_H = 0.15; // the hero's height, of the card's
const STRIDE = 0.055; // hero heights he moves on in one step picture
const CATCH = 0.12; // s he keeps running after the last move
// Speeds in card heights (H) so it plays the same at any viewport.
const SPEED_START = 0.62; // H/s
const SPEED_MAX = 1.0;
const SPEED_UP = 1.02; // per brick
const STEER = 1.2; // W/s with the keys
const MAX_ANGLE = Math.PI / 3; // off the paddle edge
const INK = "#1a1a1a";
const ACCENT = "#fa5620";
// Inner tone of each row, top to bottom: the top row is solid.
const ROW_TONE = [1, 0.6, 0.38, 0.2, 0];

export function createBreakout({ ctx, hero, setScore, gameOver }: GameApi): Game {
  let W = 0;
  let H = 0;
  let p = 1;
  let tall = 1; // the hero, CSS px
  let side = 0; // running left / right (-1 / 1), or standing
  let strides = 0;
  let still = 0; // s since he last moved
  let lastX = 0;
  let wallLeft = 0;
  let wallTop = 0;
  let paddleY = 0;

  let alive: boolean[] = [];
  let paddleX = 0; // centre
  let target: number | null = null; // pointer x, when steering by mouse/drag
  let steer = 0;
  let ballX = 0; // top-left
  let ballY = 0;
  let vx = 0;
  let vy = 0;
  let speed = 0;
  let stuck = true; // ball resting on the paddle
  let relaunchIn = 0;
  let score = 0;

  const px = (x: number, y: number, w: number, h: number) =>
    ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));

  const brickRect = (i: number) => {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    return {
      x: wallLeft + col * (BRICK_W + BRICK_GAP) * p,
      y: wallTop + row * (BRICK_H + BRICK_GAP) * p,
      w: BRICK_W * p,
      h: BRICK_H * p,
      row,
    };
  };

  const newWall = () => {
    alive = Array.from({ length: COLS * ROWS }, () => true);
  };

  const clampPaddle = (x: number) => {
    const half = (PADDLE_W * p) / 2;
    return Math.max(half, Math.min(W - half, x));
  };

  const launch = () => {
    if (!stuck) return;
    stuck = false;
    play("launch");
    const a = (Math.random() * 2 - 1) * (Math.PI / 9); // ±20°
    vx = speed * Math.sin(a);
    vy = -speed * Math.cos(a);
  };

  const rest = () => {
    stuck = true;
    ballX = paddleX - (BALL * p) / 2;
    ballY = paddleY - BALL * p;
  };

  const overlaps = (r: { x: number; y: number; w: number; h: number }) => {
    const b = BALL * p;
    return ballX < r.x + r.w && ballX + b > r.x && ballY < r.y + r.h && ballY + b > r.y;
  };

  // Returns true if the ball hit a brick (and breaks it).
  const hitBrick = () => {
    for (let i = 0; i < alive.length; i++) {
      if (!alive[i]) continue;
      const r = brickRect(i);
      if (!overlaps(r)) continue;
      alive[i] = false;
      play("brick");
      score += ROWS - r.row;
      setScore(score);
      speed = Math.min(SPEED_MAX * H, speed * SPEED_UP);
      const k = speed / Math.hypot(vx, vy);
      vx *= k;
      vy *= k;
      if (!alive.includes(true)) {
        relaunchIn = 0.6;
        play("milestone"); // wall cleared
      }
      return true;
    }
    return false;
  };

  const step = (dt: number) => {
    // Paddle
    if (steer) {
      target = null;
      paddleX = clampPaddle(paddleX + steer * STEER * W * dt);
    } else if (target !== null) {
      paddleX = clampPaddle(target);
    }

    // A cleared wall: short pause, then a fresh wall and the ball goes again.
    if (relaunchIn > 0) {
      relaunchIn -= dt;
      rest();
      if (relaunchIn <= 0) {
        newWall();
        launch();
      }
      return;
    }
    if (stuck) {
      rest();
      return;
    }

    // Ball, in small sub-steps so it never tunnels through a brick.
    const b = BALL * p;
    const n = Math.max(1, Math.ceil((speed * dt) / (b / 2)));
    const sdt = dt / n;
    for (let s = 0; s < n; s++) {
      ballX += vx * sdt;
      if (ballX < 0) {
        ballX = 0;
        vx = Math.abs(vx);
        play("wall");
      } else if (ballX + b > W) {
        ballX = W - b;
        vx = -Math.abs(vx);
        play("wall");
      }
      if (hitBrick()) {
        ballX -= vx * sdt;
        vx = -vx;
      }

      const prevBottom = ballY + b;
      ballY += vy * sdt;
      if (ballY < 0) {
        ballY = 0;
        vy = Math.abs(vy);
        play("wall");
      }
      if (hitBrick()) {
        ballY -= vy * sdt;
        vy = -vy;
      }

      // Paddle: the angle depends on where it lands, like the original.
      const pw = PADDLE_W * p;
      const paddle = { x: paddleX - pw / 2, y: paddleY, w: pw, h: PADDLE_H * p };
      if (vy > 0 && prevBottom <= paddleY + 1 && overlaps(paddle)) {
        const rel = (ballX + b / 2 - paddleX) / (pw / 2 + b / 2);
        const a = Math.max(-1, Math.min(1, rel)) * MAX_ANGLE;
        vx = speed * Math.sin(a);
        vy = -speed * Math.cos(a);
        ballY = paddleY - b;
        play("paddle");
      }

      if (ballY > H) {
        gameOver(score);
        return;
      }
    }
  };

  // ── drawing ─────────────────────────────────────────────
  const drawBrick = (i: number) => {
    const r = brickRect(i);
    const tone = ROW_TONE[r.row] ?? 0;
    // Snap the brick's edges once, then draw everything from them: rounding
    // each side on its own left some frames a pixel out of line.
    const x0 = Math.round(r.x);
    const y0 = Math.round(r.y);
    const w = Math.round(r.x + r.w) - x0;
    const h = Math.round(r.y + r.h) - y0;
    const line = Math.max(1, Math.round(p * 0.5)); // a thin frame
    if (tone > 0) {
      ctx.fillStyle = `rgba(26, 26, 26, ${tone})`;
      ctx.fillRect(x0 + line, y0 + line, w - 2 * line, h - 2 * line);
    }
    ctx.fillStyle = INK;
    ctx.fillRect(x0, y0, w, line);
    ctx.fillRect(x0, y0 + h - line, w, line);
    ctx.fillRect(x0, y0 + line, line, h - 2 * line);
    ctx.fillRect(x0 + w - line, y0 + line, line, h - 2 * line);
  };

  const drawPaddle = () => {
    const pw = PADDLE_W * p;
    const ph = PADDLE_H * p;
    const x = paddleX - pw / 2;
    ctx.fillStyle = INK; // solid
    px(x, paddleY, pw, ph);
  };

  const drawCharacter = () => {
    const img = hero.picture(side, strides);
    if (!img) return;
    const w = tall * hero.shape;
    // Head just under the paddle, as if carrying it.
    // (his pictures are made smaller, the pixel mascot larger: crisp)
    ctx.imageSmoothingEnabled = img.width > w;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, paddleX - w / 2, paddleY + PADDLE_H * p, w, tall);
  };

  return {
    fieldTop: () => wallTop,

    resize(w, h) {
      W = w;
      H = h;
      p = illustrationBox(w, h).p;
      tall = HERO_H * H;
      const wallW = (COLS * BRICK_W + (COLS - 1) * BRICK_GAP) * p;
      wallLeft = (W - wallW) / 2;
      wallTop = 0.13 * H; // clear of the logo
      // The character stands at the bottom of the card, its feet as far
      // from the edge as the wall is from the sides.
      paddleY = H - wallLeft - tall - PADDLE_H * p;
      paddleX = clampPaddle(paddleX || W / 2);
      if (stuck) rest();
    },

    reset() {
      newWall();
      paddleX = lastX = W / 2;
      side = 0;
      target = null;
      speed = SPEED_START * H;
      relaunchIn = 0;
      score = 0;
      rest();
    },

    action: launch,

    pointer(x) {
      target = x;
    },

    steer(dir) {
      steer = dir;
    },

    frame(_time, dt) {
      if (dt > 0) {
        step(dt);
        // He runs with the paddle, and stands a moment after it does.
        const dx = paddleX - lastX;
        lastX = paddleX;
        still = Math.abs(dx) > 0.3 ? 0 : still + dt;
        if (!still) side = Math.sign(dx);
        else if (still > CATCH) side = 0;
        strides += Math.abs(dx) / (tall * STRIDE);
      }

      alive.forEach((on, i) => on && drawBrick(i));
      drawCharacter();
      drawPaddle();
      // The ball: a round orange dot (hit-tested as its square box).
      const r = (BALL * p) / 2;
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(ballX + r, ballY + r, r, 0, Math.PI * 2);
      ctx.fill();
    },
  };
}
