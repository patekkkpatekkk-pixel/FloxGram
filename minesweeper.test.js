"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createMinesweeperState, formatMinesweeperBoard, revealMinesweeperCell } = require("./minesweeper");

test("creates a 5x5 board with five unique hidden mines", () => {
  let value = 0;
  const state = createMinesweeperState(() => value++);

  assert.equal(state.size, 5);
  assert.equal(state.mines.length, 5);
  assert.equal(new Set(state.mines).size, 5);
  assert.deepEqual(state.revealed, []);
  assert.equal(state.status, "active");
  assert.equal(formatMinesweeperBoard(state).split("\n").length, 6);
});

test("reveals safe cells, rejects repeats, and ends on a mine", () => {
  const state = { size: 5, mines: [0, 1, 2, 3, 4], revealed: [], status: "active" };
  const safeMove = revealMinesweeperCell(state, "A2");
  assert.equal(safeMove.state.revealed[0], 5);
  assert.equal(safeMove.state.status, "active");
  assert.match(revealMinesweeperCell(safeMove.state, "a2").error, /уже открыта/);

  const mineMove = revealMinesweeperCell(safeMove.state, "A1");
  assert.equal(mineMove.state.status, "lost");
  assert.match(mineMove.result, /💣/);
  assert.match(revealMinesweeperCell(mineMove.state, "B1").error, /завершена/);
});

test("rejects malformed coordinates and detects a win", () => {
  const state = { size: 5, mines: [0, 1, 2, 3, 4], revealed: [], status: "active" };
  assert.match(revealMinesweeperCell(state, "F1").error, /A1 до E5/);

  let winningState = state;
  let finalMove;
  for (let index = 5; index < 25; index += 1) {
    const move = revealMinesweeperCell(winningState, `${"ABCDE"[index % 5]}${Math.floor(index / 5) + 1}`);
    winningState = move.state;
    finalMove = move;
  }
  assert.equal(winningState.status, "won");
  assert.match(finalMove.result, /🏆/);
  assert.match(formatMinesweeperBoard(winningState), /💣/);
});
