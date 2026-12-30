"use client";

import { buddyBitmap } from "@/components/illustrations/home-buddy";
import { heroPicture } from "@/components/toy";
import { isActive } from "@/lib/site";
import { pageNow } from "@/lib/study-url";
import { HERO } from "@/lib/toy/messages";
import { createBlocks } from "./blocks";
import { createBreakout } from "./breakout";
import { GameShell, type Game, type GameApi, type Hero } from "./game-shell";
import { createSnake } from "./snake";
import { StartIdle } from "./start-idle";

// The sidebar's game card, the same on every page: the figure with a
// "Start game" pill below it (start-idle.tsx). Start
// (the button only, not the card) opens the page's own game: falling blocks on
// Work (All projects and the case studies too), the brick breaker on About,
// snake on Gallery. Desktop only: phones and tablets have no game. The
// figure is the hero of the brick breaker (the grid games have none).

const WORK = { id: "blocks", create: createBlocks };
const ABOUT = { id: "breakout", create: createBreakout };
const GALLERY = { id: "snake", create: createSnake };

const gameOf = (page: string) =>
  isActive("/about", page)
    ? ABOUT
    : isActive("/gallery", page)
      ? GALLERY
      : WORK;

// Who carries the paddle in the brick breaker: the figure from the idle
// screen, empty-handed (components/toy.tsx takes his pictures), or, where
// there's no 3D, the pixel mascot.
const hero: Hero = {
  shape: HERO.shape,
  picture: (side, step) => {
    const him = heroPicture(side, step);
    return him === "none" ? buddyBitmap() : him;
  },
};

// The card stays from page to page, so the game is looked up at every start.
function createPageGame(api: GameApi): Game {
  let W = 0;
  let H = 0;
  let mine = WORK;
  let game = mine.create(api);
  return {
    get id() {
      return mine.id;
    },
    resize: (w, h) => {
      W = w;
      H = h;
      game.resize(w, h);
    },
    reset: () => {
      mine = gameOf(pageNow());
      game = mine.create(api);
      if (W) game.resize(W, H);
      game.reset();
    },
    action: (at) => game.action(at),
    key: (code, down) => game.key?.(code, down) ?? false,
    frame: (time, dt) => game.frame(time, dt),
    update: (dt) => game.update?.(dt) ?? true,
    pointer: (x) => game.pointer?.(x),
    fieldTop: () => game.fieldTop?.() ?? 0,
    steer: (dir) => game.steer?.(dir),
  };
}

/** `page`: when it changes, a game that's on ends. The card itself stays, so
 *  the figure in it goes from one page's scene to the next in one move. */
export function HomeGame({ page }: { page: string }) {
  return (
    <GameShell
      page={page}
      label="Mini game. Press Start to play."
      storageKey="home-hi"
      idleHint=""
      create={createPageGame}
      hero={hero}
      idleView={<StartIdle />}
    />
  );
}
