"use client";

import { isDesktop } from "@/lib/screen";
import { play } from "@/lib/sound";
import { ACCENT, GHOST, INK, drawCell, fitGrid } from "./brick-cells";
import { PAD_H } from "./game-pad";
import type { Game, GameApi } from "./game-shell";

// Falling blocks, handheld brick-game style: a well 15 wide (phones and
// tablets 14) filling the card, four-cell
// pieces drop in; slide (← →), turn (Space, ↑ or a
// tap), speed up (↓). Fill a row to clear it. Every 10 rows the drop gets
// faster. Phones and tablets: buttons under the well (game-pad.tsx), no
// gestures on the field. A 7-piece bag keeps the deal fair.

const FLASH = 0.3; // s a full row blinks before it clears
const ROW_POINTS = [0, 10, 30, 50, 80]; // × (level + 1)

type Shape = number[][]; // square matrix, 1 = filled
const PIECES: Shape[] = [
  [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // bar
  [[1, 1], [1, 1]], // square
  [[0, 1, 0], [1, 1, 1], [0, 0, 0]], // tee
  [[0, 1, 1], [1, 1, 0], [0, 0, 0]], // step right
  [[1, 1, 0], [0, 1, 1], [0, 0, 0]], // step left
  [[1, 0, 0], [1, 1, 1], [0, 0, 0]], // hook left
  [[0, 0, 1], [1, 1, 1], [0, 0, 0]], // hook right
];
// Turning keeps the piece where it is: three-wide pieces spin about their
// centre cell, the bar flips between flat and upright through its second
// cell (so it never creeps), the square doesn't change at all.
const rotate = (m: Shape): Shape => {
  if (m.length === 2) return m;
  if (m.length === 4) return m.map((row, y) => row.map((_, x) => m[x][y]));
  return m.map((row, y) => row.map((_, x) => m[m.length - 1 - x][y]));
};

type Piece = { shape: Shape; x: number; y: number };

export function createBlocks({ ctx, status, setScore, gameOver }: GameApi): Game {
  let COLS = 15; // set per run: one fewer below desktop
  let c = 1; // cell, CSS px
  let W = 0;
  let H = 0;
  let u = 1;
  let rows = 0; // set per run from the card's height
  let fx = 0; // well origin
  let fy = 0;

  let board: number[][] = [];
  let bag: number[] = [];
  let piece: Piece | null = null;
  let next = 0;
  let fall = 0; // s since the last drop
  let fast = false;
  let fresh = false; // the run just started: its first action is the start press
  let lines = 0;
  let score = 0;
  let clearing: number[] = [];
  let flash = 0;
  let stale = true; // the picture changed since it was last drawn
  let blink = false;

  const level = () => Math.floor(lines / 10);
  const dropEvery = () => (fast ? 0.035 : Math.max(0.08, 0.8 * 0.84 ** level()));

  const draw7 = () => {
    if (!bag.length) {
      bag = [0, 1, 2, 3, 4, 5, 6];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
    }
    return bag.pop()!;
  };

  const fits = (shape: Shape, px: number, py: number) =>
    shape.every((row, y) =>
      row.every((v, x) => {
        if (!v) return true;
        const bx = px + x;
        const by = py + y;
        return bx >= 0 && bx < COLS && by < rows && (by < 0 || !board[by][bx]);
      }),
    );

  const spawn = () => {
    const shape = PIECES[next];
    next = draw7();
    const p = { shape, x: Math.floor((COLS - shape.length) / 2), y: shape === PIECES[0] ? -1 : 0 };
    if (!fits(p.shape, p.x, p.y)) {
      piece = null;
      gameOver(score);
      return;
    }
    piece = p;
    stale = true;
    fall = 0;
    // A thumb still on ↓ has to press again for the next piece.
    if (!isDesktop()) fast = false;
  };

  const move = (dx: number) => {
    if (!piece || clearing.length || !fits(piece.shape, piece.x + dx, piece.y)) return false;
    piece.x += dx;
    stale = true;
    return true;
  };

  const turn = () => {
    if (!piece || clearing.length) return;
    const r = rotate(piece.shape);
    // Simple kicks: try in place, then nudged sideways (walls, the stack).
    for (const dx of [0, -1, 1, -2, 2]) {
      if (fits(r, piece.x + dx, piece.y)) {
        piece.shape = r;
        piece.x += dx;
        stale = true;
        play("flap");
        return;
      }
    }
  };

  const lock = () => {
    if (!piece) return;
    stale = true;
    const { shape, x: px, y: py } = piece;
    let above = false;
    shape.forEach((row, y) =>
      row.forEach((v, x) => {
        if (!v) return;
        if (py + y < 0) above = true;
        else board[py + y][px + x] = 1;
      }),
    );
    piece = null;
    if (above) {
      gameOver(score);
      return;
    }
    clearing = board.flatMap((row, y) => (row.every(Boolean) ? [y] : []));
    if (clearing.length) {
      flash = FLASH;
      play(clearing.length === 4 ? "milestone" : "brick");
    } else {
      play("paddle");
      spawn();
    }
  };

  const step = () => {
    if (!piece) return;
    if (fits(piece.shape, piece.x, piece.y + 1)) {
      piece.y++;
      stale = true;
      if (fast) setScore((score += 1)); // a point per row pushed down
    } else lock();
  };

  const finishClear = () => {
    const was = level();
    board = board.filter((_, y) => !clearing.includes(y));
    while (board.length < rows) board.unshift(new Array(COLS).fill(0));
    lines += clearing.length;
    score += ROW_POINTS[clearing.length] * (was + 1);
    setScore(score);
    if (level() > was) play("point");
    clearing = [];
    spawn();
  };

  const cell = (gx: number, gy: number, color: string, size = c, ox = fx, oy = fy) =>
    drawCell(ctx, ox + gx * size, oy + gy * size, size, color);

  return {
    resize(w, h) {
      W = w;
      H = isDesktop() ? h : h - PAD_H; // room for the buttons
      ({ u, c, rows, x: fx, y: fy } = fitGrid(W, H, COLS, rows || undefined));
    },

    reset() {
      COLS = isDesktop() ? 15 : 14;
      ({ u, c, rows, x: fx, y: fy } = fitGrid(W, H, COLS));
      board = Array.from({ length: rows }, () => new Array(COLS).fill(0));
      bag = [];
      next = draw7();
      lines = 0;
      score = 0;
      clearing = [];
      fast = false;
      fresh = true;
      spawn();
    },

    action() {
      // The press that starts a run isn't a turn.
      if (fresh) {
        fresh = false;
        return;
      }
      turn();
    },

    fieldTop: () => fy,

    key(code, down) {
      if (code === "ArrowDown" || code === "KeyS") {
        fast = down;
        if (down) fall = Math.max(fall, dropEvery()); // react right away
        return true;
      }
      if (!down) return false;
      if (code === "ArrowLeft" || code === "KeyA") {
        if (move(-1)) play("hover");
        return true;
      }
      if (code === "ArrowRight" || code === "KeyD") {
        if (move(1)) play("hover");
        return true;
      }
      return false;
    },

    update(dt) {
      if (dt > 0) {
        if (clearing.length) {
          flash -= dt;
          if (flash <= 0) finishClear();
        } else if (piece) {
          fall += dt;
          while (piece && fall >= dropEvery()) {
            fall -= dropEvery();
            step();
          }
        }
      }

      const lit = clearing.length > 0 && Math.floor(flash * 16) % 2 === 0;
      const changed = stale || lit !== blink;
      blink = lit;
      stale = false;
      return changed;
    },

    frame() {
      if (status() === "idle") return;

      // Well: faint empty cells, the stack, the falling piece.
      for (let y = 0; y < rows; y++) {
        const lit = clearing.includes(y);
        for (let x = 0; x < COLS; x++) {
          cell(x, y, board[y]?.[x] ? (lit && blink ? ACCENT : INK) : GHOST);
        }
      }
      if (piece) {
        const { shape, x: px, y: py } = piece;
        shape.forEach((row, y) =>
          row.forEach((v, x) => {
            if (v && py + y >= 0) cell(px + x, py + y, INK);
          }),
        );
      }

      // Next piece, small, in the card's top-left corner (the logo sits
      // centre, the score right).
      const s = Math.max(3, Math.round(8 * u));
      const nx = Math.round(20 * u);
      const ny = Math.round(20 * u); // level with the logo
      const shape = PIECES[next];
      const filled = shape.flatMap((row, y) => row.flatMap((v, x) => (v ? [[x, y]] : [])));
      const minY = Math.min(...filled.map(([, y]) => y));
      for (const [x, y] of filled) cell(x, y - minY, INK, s, nx, ny);
    },
  };
}
