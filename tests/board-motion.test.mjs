import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { planBoardTransition, squarePosition } from "../dist/index.js";
import { soundForTransition } from "../dist/index.js";
const initial = new Chess().fen();
function after(fen, ...moves) {
  const c = new Chess(fen);
  for (const uci of moves)
    c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return c.fen();
}
test("quiet move translates the pawn and classifies a move sound", () => {
  const steps = planBoardTransition(initial, after(initial, "e2e4"));
  assert.equal(steps.length, 1);
  assert.deepEqual(
    steps[0].motions.map((p) => [p.from, p.to, p.piece.type]),
    [["e2", "e4", "p"]],
  );
  assert.equal(soundForTransition(steps[0]), "move");
});
test("capture retains victim square and selects distinct capture sound", () => {
  const before = after(initial, "e2e4", "d7d5");
  const [step] = planBoardTransition(before, after(before, "e4d5"));
  assert.equal(step?.captured?.square, "d5");
  assert.equal(step?.captured?.piece.type, "p");
  assert.equal(soundForTransition(step ?? {}), "capture");
});
test("castling moves both king and rook", () => {
  const before = "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1";
  const [step] = planBoardTransition(before, after(before, "e1g1"));
  assert.deepEqual(
    step?.motions.map((p) => [p.from, p.to]),
    [
      ["e1", "g1"],
      ["h1", "f1"],
    ],
  );
});
test("en passant removes captured pawn from its actual square", () => {
  const before = after(initial, "e2e4", "a7a6", "e4e5", "d7d5");
  const [step] = planBoardTransition(before, after(before, "e5d6"));
  assert.equal(step?.captured?.square, "d5");
  assert.deepEqual(
    step?.motions.map((p) => [p.from, p.to]),
    [["e5", "d6"]],
  );
});
test("promotion moves pawn before revealing the promoted piece", () => {
  const before = "7k/P7/8/8/8/8/8/7K w - - 0 1";
  const [step] = planBoardTransition(before, after(before, "a7a8q"));
  assert.equal(step?.motions[0].piece.type, "p");
  assert.equal(step?.motions[0].promotion, "q");
});
test("single reverse navigation moves piece back", () => {
  const [step] = planBoardTransition(after(initial, "e2e4"), initial);
  assert.equal(step?.reverse, true);
  assert.deepEqual(
    step?.motions.map((p) => [p.from, p.to]),
    [["e4", "e2"]],
  );
});
test("two-ply training transition animates both accepted moves", () => {
  const next = after(initial, "e2e4", "e7e5");
  const steps = planBoardTransition(initial, next, {
    lastMove: { from: "e7", to: "e5" },
  });
  assert.deepEqual(
    steps.map((s) => s.motions[0].from),
    ["e2", "e7"],
  );
  assert.equal(steps[0]?.afterFen, steps[1]?.beforeFen);
});
test("explicit history validates two-ply transition and suppresses unrelated reset", () => {
  const next = after(initial, "e2e4", "e7e5");
  assert.equal(
    planBoardTransition(initial, next, {
      previousHistory: [],
      history: ["e2e4", "e7e5"],
    }).length,
    2,
  );
  assert.deepEqual(
    planBoardTransition(next, initial, {
      previousHistory: ["e2e4", "e7e5"],
      history: [],
    }),
    [],
  );
  assert.deepEqual(
    planBoardTransition(initial, next, {
      previousHistory: [],
      history: ["d2d4"],
    }),
    [],
  );
});
test("unchanged, invalid, unrelated and rejected positions produce no effects", () => {
  assert.deepEqual(planBoardTransition(initial, initial), []);
  assert.deepEqual(planBoardTransition(initial, "not a FEN"), []);
  assert.deepEqual(
    planBoardTransition(initial, "7k/8/8/8/8/8/8/7K w - - 0 1"),
    [],
  );
  const c = new Chess();
  assert.throws(() => c.move({ from: "e2", to: "e5" }));
  assert.deepEqual(planBoardTransition(initial, c.fen()), []);
});
test("square coordinates follow board orientation", () => {
  assert.deepEqual(squarePosition("a8"), { x: 0, y: 0 });
  assert.deepEqual(squarePosition("e4"), { x: 50, y: 50 });
  assert.deepEqual(squarePosition("e4", true), { x: 37.5, y: 37.5 });
  assert.deepEqual(squarePosition("a8", true), { x: 87.5, y: 87.5 });
});
