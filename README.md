# Chess Motion

A small TypeScript library for a surprisingly awkward question in a chess UI. **Which pieces should move when the board changes?**

A puzzle can accept a move and play the reply before the next screen update. Castling moves two pieces. En passant takes a pawn off a square that the moving pawn never visits. This is the transition planner I extracted from my [chess room](https://chaiistasty.online/chess).

### Try it

```sh
npm install https://github.com/chaiistasty/chess-motion/releases/download/v1.0.0/chaiistasty-chess-motion-1.0.0.tgz
```

```js
import { planBoardTransition } from "@chaiistasty/chess-motion";

const start = "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1";
const end = "r3k2r/8/8/8/8/8/8/R4RK1 b kq - 1 1";
const [step] = planBoardTransition(start, end);
console.log(step.motions.map(({ from, to }) => [from, to]));
// [ [ 'e1', 'g1' ], [ 'h1', 'f1' ] ]
```

### Rendering a move

1. Start each step with its `beforeFen`. Animate all `motions` simultaneously.
2. Use `captured.square` for the victim. On undo, restore the victim there. Finish on `afterFen` to resolve promotions.
3. Animate a second step only after the first finishes. When the list is empty, draw the destination immediately.

| Function | Contract |
| --- | --- |
| `planBoardTransition(fromFen, toFen, options?)` | Standard chess. Returns zero, one or two steps. Compares complete normalized positions, including clocks. |
| `squarePosition("e4", flipped?)` | Top-left coordinates as percentages of board size. Invalid squares throw. |
| `pointerSquare(x, y, rect, flipped?)` | Client coordinates and the board's bounding rectangle. Returns a square or `null` outside. |
| `soundForTransition(step)` | Returns `move` or `capture` for the caller's sound system. |

For a move and its automatic reply, pass `{previousHistory: [], history: ["e2e4", "e7e5"]}`. Histories are UCI arrays with a common prefix. Only the changed suffix is replayed. A single reverse move is supported. Without histories, pass `{lastMove: {from: "e7", to: "e5"}}` to enable the bounded two-ply search. Large jumps, invalid inputs and mismatched positions return no steps.

### Develop

Use Node 24, `npm ci`, then `npm test`. The tests exercise the compiled ESM package. Run `npm pack` to generate an installable tarball. Move legality comes from [chess.js](https://github.com/jhlywa/chess.js).

[Contributing](CONTRIBUTING.md) · [MIT](LICENSE)
