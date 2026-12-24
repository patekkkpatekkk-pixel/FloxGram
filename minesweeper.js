"use strict";

const crypto = require("node:crypto");

const BOARD_SIZE = 5;
const MINE_COUNT = 5;
const COLUMNS = "ABCDE";

function createMinesweeperState(randomInt = crypto.randomInt) {
  const mines = new Set();
  while (mines.size < MINE_COUNT) mines.add(randomInt(BOARD_SIZE * BOARD_SIZE));
  return { size: BOARD_SIZE, mines: [...mines], revealed: [], status: "active" };
}

function parseCoordinate(value) {
  const match = typeof value === "string" && value.match(/^([A-E])([1-5])$/i);
  if (!match) return null;
  return (Number(match[2]) - 1) * BOARD_SIZE + COLUMNS.indexOf(match[1].toUpperCase());
}

function adjacentMineCount(index, mines) {
  const row = Math.floor(index / BOARD_SIZE);
  const column = index % BOARD_SIZE;
  let count = 0;
  for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
    for (let columnOffset = -1; columnOffset <= 1; columnOffset += 1) {
      if (rowOffset === 0 && columnOffset === 0) continue;
      const neighborRow = row + rowOffset;
      const neighborColumn = column + columnOffset;
      if (neighborRow < 0 || neighborRow >= BOARD_SIZE || neighborColumn < 0 || neighborColumn >= BOARD_SIZE) continue;
      if (mines.has(neighborRow * BOARD_SIZE + neighborColumn)) count += 1;
    }
  }
  return count;
}

function formatMinesweeperBoard(state) {
  const mines = new Set(state.mines);
  const revealed = new Set(state.revealed);
  const showAll = state.status === "lost" || state.status === "won";
  const lines = [`   ${[...COLUMNS].join("  ")}`];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    const cells = [];
    for (let column = 0; column < BOARD_SIZE; column += 1) {
      const index = row * BOARD_SIZE + column;
      if (mines.has(index) && (showAll || revealed.has(index))) {
        cells.push("💣");
      } else if (revealed.has(index)) {
        cells.push(String(adjacentMineCount(index, mines) || "·"));
      } else {
        cells.push("⬜");
      }
    }
    lines.push(`${row + 1}  ${cells.join(" ")}`);
  }
  return lines.join("\n");
}

function revealMinesweeperCell(state, coordinate) {
  const index = parseCoordinate(coordinate);
  if (index === null) return { error: "Укажите клетку от A1 до E5, например /move A1." };
  if (state.status !== "active") return { error: "Эта партия уже завершена. Начните новую командой /game." };
  if (state.revealed.includes(index)) return { error: "Эта клетка уже открыта. Выберите другую." };

  const nextState = { ...state, revealed: [...state.revealed, index] };
  if (state.mines.includes(index)) {
    nextState.status = "lost";
    return { state: nextState, result: `💥 Мина! Партия окончена.\n\n${formatMinesweeperBoard(nextState)}` };
  }
  if (nextState.revealed.length === BOARD_SIZE * BOARD_SIZE - MINE_COUNT) {
    nextState.status = "won";
    return { state: nextState, result: `🏆 Вы нашли все безопасные клетки!\n\n${formatMinesweeperBoard(nextState)}` };
  }
  const count = adjacentMineCount(index, new Set(state.mines));
  return {
    state: nextState,
    result: `${count ? `Рядом мин: ${count}` : "Рядом мин нет"} · открыто ${nextState.revealed.length}/20.\n\n${formatMinesweeperBoard(nextState)}`
  };
}

module.exports = { createMinesweeperState, formatMinesweeperBoard, revealMinesweeperCell };
