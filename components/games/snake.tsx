"use client";

import { play } from "@/lib/sound";
import { ACCENT, GHOST, INK, drawCell, fitGrid } from "./brick-cells";
import type { Game, GameApi } from "./game-shell";

// Snake, handheld brick-game style: steer with the arrows (or WASD), or tap
// the side of the snake you want it to turn toward. Eat the orange cell to
// grow; walls and your own tail end the run. It speeds up as it grows.

const COLS = 15;
const STEP_START = 0.16; // s per move
const STEP_MIN = 0.07;
const STEP_FASTER = 0.004; // per food
const POINTS = 10;

type Cell = { x: number; y: number };
type Dir = { x: number; y: number };
const UP: Dir = { x: 0, y: -1 };
const DOWN: Dir = { x: 0, y: 1 };
const LEFT: Dir = { x: -1, y: 0 };
const RIGHT: Dir = { x: 1, y: 0 };
const KEYS: Record<string, Dir> = {
  ArrowUp: UP, KeyW: UP,
  ArrowDown: DOWN, KeyS: DOWN,
  ArrowLeft: LEFT, KeyA: LEFT,
  ArrowRight: RIGHT, KeyD: RIGHT,
};

export function createSnake({ ctx, status, setScore, gameOver }: GameApi): Game {
  let W = 0;
  let H = 0;
  let c = 1;
  let rows = 0; // set per run from the card's height
  let fx = 0;
  let fy = 0;

  let snake: Cell[] = [];
  let dir: Dir = RIGHT;
  let queue: Dir[] = []; // turns waiting for the next moves (max 2)
  let food: Cell = { x: 0, y: 0 };
  let wait = 0;
  let eaten = 0;

  const stepTime = () => Math.max(STEP_MIN, STEP_START - eaten * STEP_FASTER);

  const placeFood = () => {
    const free: Cell[] = [];
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < COLS; x++) if (!snake.some((s) => s.x === x && s.y === y)) free.push({ x, y });
    food = free[Math.floor(Math.random() * free.length)] ?? { x: 0, y: 0 };
  };

  const turn = (d: Dir) => {
    const last = queue[queue.length - 1] ?? dir;
    // No reversing into yourself, no repeats.
    if ((d.x === -last.x && d.y === -last.y) || (d.x === last.x && d.y === last.y)) return;
    if (queue.length < 2) queue.push(d);
  };

  const move = () => {
    dir = queue.shift() ?? dir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    const grows = head.x === food.x && head.y === food.y;
    const body = grows ? snake : snake.slice(0, -1); // the tail moves away
    if (
      head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= rows ||
      body.some((s) => s.x === head.x && s.y === head.y)
    ) {
      gameOver(eaten * POINTS);
      return;
    }
    snake = [head, ...body];
    if (grows) {
      eaten++;
      setScore(eaten * POINTS);
      play(eaten % 5 === 0 ? "milestone" : "point");
      placeFood();
    }
  };

  return {
    resize(w, h) {
      W = w;
      H = h;
      ({ c, rows, x: fx, y: fy } = fitGrid(W, H, COLS, rows || undefined));
    },

    reset() {
      ({ c, rows, x: fx, y: fy } = fitGrid(W, H, COLS));
      const y = Math.floor(rows / 2);
      snake = [{ x: 4, y }, { x: 3, y }, { x: 2, y }];
      dir = RIGHT;
      queue = [];
      eaten = 0;
      wait = 0;
      placeFood();
    },

    fieldTop: () => fy,

    // A tap turns toward where it landed; Space / ↑ are taken by key().
    action(at) {
      if (!at || !snake.length) return;
      const last = queue[queue.length - 1] ?? dir;
      const hx = fx + (snake[0].x + 0.5) * c;
      const hy = fy + (snake[0].y + 0.5) * c;
      if (last.x !== 0) turn(at.y < hy ? UP : DOWN);
      else turn(at.x < hx ? LEFT : RIGHT);
    },

    key(code, down) {
      const d = KEYS[code];
      if (!d) return code === "Space"; // Space does nothing mid-run
      if (down) turn(d);
      return true;
    },

    frame(_time, dt) {
      if (status() === "idle") return;
      if (dt > 0) {
        wait += dt;
        while (status() === "running" && wait >= stepTime()) {
          wait -= stepTime();
          move();
        }
      }

      for (let y = 0; y < rows; y++)
        for (let x = 0; x < COLS; x++) drawCell(ctx, fx + x * c, fy + y * c, c, GHOST);
      // Food blinks gently so it stands out from the grid.
      const on = status() !== "running" || Math.floor(performance.now() / 300) % 2 === 0;
      drawCell(ctx, fx + food.x * c, fy + food.y * c, c, on ? ACCENT : "rgba(250, 86, 32, 0.45)");
      for (const s of snake) drawCell(ctx, fx + s.x * c, fy + s.y * c, c, INK);
    },
  };
}
