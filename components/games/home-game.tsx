"use client";

import { BUDDY, buddyBitmap } from "@/components/illustrations/home-buddy";
import { createBlocks } from "./blocks";
import { createBreakout } from "./breakout";
import { GameShell, type Game, type GameApi, type Hero } from "./game-shell";
import { createSnake } from "./snake";
import { StartIdle } from "./start-idle";
import { isDesktop } from "@/lib/screen";

// The sidebar's game card, the same on every page: the mascot with a
// "▶ Start game" pill below it (start-idle.tsx). Start
// (or Space / tap) opens one of the three site games — falling blocks, snake,
// brick breaker — picked at random, never the same one twice in a row (phones
// and tablets: always the falling blocks). The
// mascot is the hero of the brick breaker (the grid games have none).

const ALL_GAMES = [
  { id: "blocks", create: createBlocks },
  { id: "snake", create: createSnake },
  { id: "breakout", create: createBreakout },
] as const;

// Where the drawing sits in the card (467 wide): as on the idle screen
// (start-idle.tsx: 220 wide, centred, 25.5 below the middle), so the brick
// breaker's hero starts there.
const CARD_W = 467;
const WIDTH = 220;
const BELOW = 25.5;

function buddyHero(): Hero {
  let bitmap: HTMLCanvasElement | null = null;
  return {
    ...BUDDY,
    bitmap: () => (bitmap ??= buddyBitmap()),
    hit: { left: 8, right: 31, top: 1, bottom: 19 },
    feet: BUDDY.rows,
    head: 0,
    box: (W, H) => {
      // As the idle drawing: --u on desktop, real pixels below it.
      const u = isDesktop() ? W / CARD_W : 1;
      const cell = (WIDTH * u) / BUDDY.cols;
      return {
        x: W / 2 - (WIDTH * u) / 2,
        y: H / 2 + BELOW * u - (cell * BUDDY.rows) / 2,
        cell,
      };
    },
  };
}

function createRandomGame(api: GameApi): Game {
  let W = 0;
  let H = 0;
  // Phones and tablets: only the falling blocks.
  const GAMES = isDesktop()
    ? ALL_GAMES
    : ALL_GAMES.filter((g) => g.id === "blocks");
  let pick = Math.floor(Math.random() * GAMES.length);
  let game = GAMES[pick].create(api);
  return {
    get id() {
      return GAMES[pick].id;
    },
    resize: (w, h) => {
      W = w;
      H = h;
      game.resize(w, h);
    },
    reset: () => {
      pick =
        (pick + 1 + Math.floor(Math.random() * (GAMES.length - 1))) %
        GAMES.length;
      game = GAMES[pick].create(api);
      if (W) game.resize(W, H);
      game.reset();
    },
    replay: () => game.reset(), // the same game again (reset picks another)
    action: (at) => game.action(at),
    key: (code, down) => game.key?.(code, down) ?? false,
    frame: (time, dt) => game.frame(time, dt),
    pointer: (x) => game.pointer?.(x),
    touch: (phase, x, y) => game.touch?.(phase, x, y) ?? false,
    fieldTop: () => game.fieldTop?.() ?? 0,
    steer: (dir) => game.steer?.(dir),
  };
}

export function HomeGame() {
  return (
    <GameShell
      label="Mini game. Press Start, Space or tap to play."
      storageKey="home-hi"
      idleHint=""
      overHint="Game over · space to retry"
      create={createRandomGame}
      hero={buddyHero}
      idleView={<StartIdle />}
    />
  );
}
