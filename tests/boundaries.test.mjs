import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { planBoardTransition, pointerSquare, squarePosition } from "../dist/index.js";

test("all square centers round-trip on a translated, non-square board", () => {
  const rect = { left: 11, top: 5, width: 719, height: 415 };
  for (const flipped of [true, false]) {
    for (const file of "abcdefgh") {
      for (const rank of "12345678") {
        const { x, y } = squarePosition(file + rank, flipped);
        assert.equal(pointerSquare(rect.left + (x + 6.25) * rect.width / 100,
          rect.top + (y + 6.25) * rect.height / 100, rect, flipped), file + rank);
      }
    }
  }
  assert.throws(() => squarePosition("h9"), RangeError);
  assert.equal(pointerSquare(NaN, 33, rect), null);
  assert.equal(pointerSquare(33, 33, { ...rect, width: -1 }), null);
});

test("undo of an underpromotion returns a knight and restores a captured rook", () => {
  const game = new Chess("1r5k/P7/8/8/8/8/8/7K w - - 0 1");
  const before = game.fen();
  game.move({ from: "a7", to: "b8", promotion: "n" });
  const [undo] = planBoardTransition(game.fen(), before);
  assert.equal(undo.reverse, true);
  assert.deepEqual(undo.motions[0], {from:"b8",to:"a7",piece:{color:"w",type:"n"}});
  assert.deepEqual(undo.captured, {square:"b8",piece:{color:"b",type:"r"}});
});

test("partial history and malformed UCI never cause a guessed move", () => {
  const game = new Chess();
  const before = game.fen();
  game.move("e4");
  for (const history of [["e2e4!"],["e2e4qmore"]]) {
    assert.deepEqual(planBoardTransition(before,game.fen(),{previousHistory:[],history}),[]);
  }
  assert.deepEqual(planBoardTransition(before,game.fen(),{history:["e2e4"]}),[]);
});
