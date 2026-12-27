import {
  Chess,
  type Color,
  type PieceSymbol,
  type Move,
  type Square,
} from "chess.js";
export type MotionPiece = { color: Color; type: PieceSymbol };
export type PieceMotion = {
  from: string;
  to: string;
  piece: MotionPiece;
  promotion?: PieceSymbol;
};
export type BoardTransition = {
  beforeFen: string;
  afterFen: string;
  motions: PieceMotion[];
  captured?: { square: string; piece: MotionPiece };
  reverse: boolean;
};
export type TransitionOptions = {
  previousHistory?: string[];
  history?: string[];
  lastMove?: { from: string; to: string };
};
export function squarePosition(square: string, flipped = false) {
  if (!/^[a-h][1-8]$/.test(square))
    throw new RangeError("Invalid chess square");
  const file = square.charCodeAt(0) - 97,
    rank = Number(square[1]) - 1;
  return {
    x: (flipped ? 7 - file : file) * 12.5,
    y: (flipped ? rank : 7 - rank) * 12.5,
  };
}
function apply(chess: Chess, uci: string) {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci))
    throw new Error("Invalid UCI");
  return chess.move({
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci[4],
  });
}
function transition(beforeFen: string, move: Move): BoardTransition {
  const motions: PieceMotion[] = [
    {
      from: move.from,
      to: move.to,
      piece: { type: move.piece, color: move.color },
      ...(move.promotion ? { promotion: move.promotion } : {}),
    },
  ];
  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    const rank = move.from[1];
    motions.push({
      from: (move.isKingsideCastle() ? "h" : "a") + rank,
      to: (move.isKingsideCastle() ? "f" : "d") + rank,
      piece: { type: "r", color: move.color },
    });
  }
  const square = move.isEnPassant() ? move.to[0] + move.from[1] : move.to;
  return {
    beforeFen,
    afterFen: move.after,
    motions,
    reverse: false,
    ...(move.captured
      ? {
          captured: {
            square,
            piece: {
              type: move.captured,
              color: move.color === "w" ? "b" : "w",
            } as MotionPiece,
          },
        }
      : {}),
  };
}
function reverse(step: BoardTransition): BoardTransition {
  return {
    ...step,
    beforeFen: step.afterFen,
    afterFen: step.beforeFen,
    reverse: true,
    motions: step.motions.map((m) => ({
      from: m.to,
      to: m.from,
      piece: { ...m.piece, type: m.promotion ?? m.piece.type },
    })),
  };
}
export function planBoardTransition(
  previousFen: string,
  nextFen: string,
  options: TransitionOptions = {},
): BoardTransition[] {
  if (previousFen === nextFen) return [];
  try {
    const before = new Chess(previousFen),
      after = new Chess(nextFen);
    const { history, previousHistory } = options;
    if (!!history !== !!previousHistory) return [];
    if (history && previousHistory) {
      const common = Math.min(history.length, previousHistory.length);
      if (history.slice(0, common).some((m, i) => m !== previousHistory[i]))
        return [];
      const difference = history.length - previousHistory.length;
      if (difference === 1 || difference === 2) {
        const steps: BoardTransition[] = [];
        for (const uci of history.slice(previousHistory.length)) {
          const fen = before.fen();
          steps.push(transition(fen, apply(before, uci)));
        }
        return before.fen() === after.fen() ? steps : [];
      }
      if (difference === -1) {
        const original = after.fen(),
          move = apply(after, previousHistory[previousHistory.length - 1]);
        return after.fen() === before.fen()
          ? [reverse(transition(original, move))]
          : [];
      }
      return [];
    }
    for (const move of before.moves({ verbose: true }))
      if (move.after === after.fen()) return [transition(before.fen(), move)];
    for (const move of after.moves({ verbose: true }))
      if (move.after === before.fen())
        return [reverse(transition(after.fen(), move))];
    // Training can accept a player move and its reply in the same React update.
    // Only search two plies with the final move as a constraint; arbitrary jumps stay immediate.
    if (options.lastMove) {
      for (const first of before.moves({ verbose: true })) {
        const middle = new Chess(first.after);
        const second = middle
          .moves({ square: options.lastMove.from as Square, verbose: true })
          .find(
            (m) => m.to === options.lastMove!.to && m.after === after.fen(),
          );
        if (second)
          return [
            transition(before.fen(), first),
            transition(middle.fen(), second),
          ];
      }
    }
  } catch {
    /* Invalid positions and mismatched histories must never cause board effects. */
  }
  return [];
}
export function pointerSquare(
  x: number,
  y: number,
  rect: { left: number; top: number; width: number; height: number },
  flipped = false,
): string | null {
  if (
    ![x, y, rect.left, rect.top, rect.width, rect.height].every(
      Number.isFinite,
    ) ||
    rect.width <= 0 ||
    rect.height <= 0
  )
    return null;
  const column = Math.floor(((x - rect.left) / rect.width) * 8),
    row = Math.floor(((y - rect.top) / rect.height) * 8);
  if (
    !rect.width ||
    !rect.height ||
    column < 0 ||
    column > 7 ||
    row < 0 ||
    row > 7
  )
    return null;
  return (
    "abcdefgh"[flipped ? 7 - column : column] +
    String(flipped ? row + 1 : 8 - row)
  );
}
export function soundForTransition(
  step: Pick<BoardTransition, "captured">,
): "move" | "capture" {
  return step.captured ? "capture" : "move";
}
