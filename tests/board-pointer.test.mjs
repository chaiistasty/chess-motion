import { test } from "node:test";
import assert from "node:assert/strict";
import { pointerSquare } from "../dist/index.js";
test("pointer hit testing respects flipped coordinates and outside releases", () => {
  const rect = { left: 100, top: 50, width: 400, height: 400 };
  assert.equal(pointerSquare(125, 75, rect, false), "a8");
  assert.equal(pointerSquare(125, 75, rect, true), "h1");
  assert.equal(pointerSquare(325, 375, rect, false), "e2");
  assert.equal(pointerSquare(500, 100, rect, false), null);
  assert.equal(pointerSquare(99, 100, rect, false), null);
  assert.equal(pointerSquare(100, 450, rect, false), null);
});
