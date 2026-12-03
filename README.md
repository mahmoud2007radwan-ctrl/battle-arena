# Battle Arena

A two-player fighting game that runs in the browser. Two fighters, three rounds,
one keyboard.

**[▶ Play it](https://mahmoud2007radwan-ctrl.github.io/battle-arena/)**

Built with React 19 and the Canvas 2D API. No game engine, and **no sprite sheets** —
every part of both fighters is drawn with raw canvas commands on each frame.

---

## Controls

Both players share one keyboard.

| | Move | Jump | Attack |
| --- | --- | --- | --- |
| **Player 1** | `A` / `D` | `W` | `F` |
| **Player 2** | `←` / `→` | `↑` | `Enter` |

---

## Rules

- A match is **best of three** rounds. First to two wins takes it.
- Each round lasts **60 seconds**.
- Every clean hit costs **10 health** out of 100, and knocks the opponent back.
- A round ends when someone hits zero health, or when the clock runs out — and then
  the fighter with **more health left** wins it.
- Equal health at the final whistle is a **draw**, both for the round and for the match.

---

## Running it locally

```bash
npm install
npm run dev
```

Then open the address Vite prints.

```bash
npm run build     # production build into dist/
npm run preview   # serve that build
npm run lint      # oxlint
```

### With saved results

When a match finishes, the game POSTs the result to `/api/matches`. A small Express
server stores those results in `server/data/matches.json`:

```bash
npm start
```

That runs the API and the dev server together, and Vite proxies `/api` to the API on
port 3001. Finish a match and the screen confirms "Result saved successfully."

| Method | Route | Does |
| --- | --- | --- |
| `GET` | `/api/matches` | Returns the stored matches, newest first |
| `POST` | `/api/matches` | Stores one result; rejects missing names or a round score outside 0–2 |

Only the last 100 matches are kept.

**The game does not need it.** Run `npm run dev` on its own, or play the published
version on GitHub Pages, and the match runs exactly the same — the save simply fails
and says so.

---

## How it works

### The fighters are drawings, not images

`drawFighter` builds a whole character out of lines, arcs and rectangles: boots, legs,
torso armour, a chest plate, a belt, two arms, a head, hair and a visor. It runs twice
per frame, once per fighter, and the fighter's own colour is threaded through the neon
seams and the glove glow.

Two small pieces of trigonometry carry most of the life in it:

- **The punch** is `Math.sin(progress × π)`. One value drives the elbow, the fist and
  the forward body lean, so the arm extends and retracts along a curve instead of
  snapping between two poses.
- **The walk** is `Math.sin(walkTime × 12)`, scaled by how fast the fighter is actually
  moving. Stand still and the legs stop on their own — no state machine, just a
  multiplication by zero.

### The game loop

A single `requestAnimationFrame` loop drives everything, and all movement is multiplied
by `dt`, the time since the previous frame, so the game runs at the same speed whatever
the refresh rate.

`dt` is clamped to **0.033 seconds**. Without that clamp, switching tabs and coming back
hands the loop a `dt` of several seconds, and the fighters teleport through the floor on
the first frame.

Physics is deliberately plain: gravity of 1500 px/s², a jump impulse of −620, a walk
speed of 260 px/s, and a clamp that keeps both fighters inside the arena.

### Hit detection

A punch has a **0.22 second** active window and a **0.55 second** cooldown. During the
active window the game checks whether the opponent is within 105px horizontally and
65px vertically.

That check runs every frame, which is what makes the `attackHit` flag necessary: without
it one punch registers on every frame of its window and takes 30 health instead of 10.
The flag is cleared when the next punch starts.

---

## Project structure

```
battle-arena/
├── src/
│   ├── App.jsx     drawing, physics, game loop and all four screens
│   ├── App.css     menu, registration, arena and result styling
│   └── main.jsx    React entry point
├── server/
│   └── server.js   optional Express match-history API
├── public/
├── index.html
└── .github/workflows/deploy.yml   builds and publishes to GitHub Pages
```

Everything lives in `src/App.jsx`. The first ~500 lines are pure canvas drawing with no
React in them — `drawFighter` and `drawScene` — and the rest is the React component that
owns the loop and the screens.
