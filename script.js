const appShell = document.getElementById("appShell");
const canvas = document.getElementById("boardCanvas");
const ctx = canvas.getContext("2d");
const statusText = document.getElementById("statusText");

const restartBtn = document.getElementById("restartBtn");
const undoBtn = document.getElementById("undoBtn");
const optionsBtn = document.getElementById("optionsBtn");

const leftCat = document.getElementById("leftCat");
const rightCat = document.getElementById("rightCat");

const optionsOverlay = document.getElementById("optionsOverlay");
const boardOverlay = document.getElementById("boardOverlay");
const pieceOverlay = document.getElementById("pieceOverlay");
const backgroundOverlay = document.getElementById("backgroundOverlay");

const closeOptionsBtn = document.getElementById("closeOptionsBtn");
const openBoardMenu = document.getElementById("openBoardMenu");
const openPieceMenu = document.getElementById("openPieceMenu");
const openBackgroundMenu = document.getElementById("openBackgroundMenu");

const boardColorButtons = document.querySelectorAll(".board-color");
const pieceStyleButtons = document.querySelectorAll(".piece-style");
const outerBgColorButtons = document.querySelectorAll(".outer-bg-color");
const useAuroraBgBtn = document.getElementById("useAuroraBg");
const closeOverlayButtons = document.querySelectorAll("[data-close-overlay]");

const boardSize = 15;
const logicalCanvasSize = 860;

let canvasSize = logicalCanvasSize;
let cellSize = 50;
let margin = 35;
let boardPixelSize = cellSize * (boardSize - 1);

let boardBgColor = "#D8B37A";
let pieceStyle = "stone";
let outerBgMode = "plain";
let outerBgColor = "#EEE6D8";

let board = [];
let currentPlayer = "X";
let gameOver = false;
let lastMove = null;
let moveHistory = [];
let winningCells = [];
let hoverCell = null;
let animatingPiece = null;

let winnerSide = null;
let winnerAnimPhase = 0;
let winnerAnimId = null;

const auroraImage = new Image();
auroraImage.src = "assets/backgrounds/aurora.jpg";

const catSources = {
  leftNormal: "assets/transparent/cat_left.png",
  rightNormal: "assets/transparent/cat_right.png",
  leftWin: "assets/transparent/cat_win_left.png",
  rightWin: "assets/transparent/cat_win_right.png"
};


function createBoard() {
  board = [];
  for (let row = 0; row < boardSize; row++) {
    const line = [];
    for (let col = 0; col < boardSize; col++) {
      line.push(".");
    }
    board.push(line);
  }
}

function resetGameState() {
  createBoard();
  currentPlayer = "X";
  gameOver = false;
  lastMove = null;
  moveHistory = [];
  winningCells = [];
  hoverCell = null;
  animatingPiece = null;
  winnerSide = null;
  stopWinnerAnimation();
  updateCats();
  updateStatus();
  drawBoard();
}

function updateStatus() {
  statusText.textContent = gameOver
    ? `Player ${winnerSide === "left" ? "X" : "O"} wins!`
    : `Current player: ${currentPlayer}`;
}

function updateCats() {
  if (winnerSide === "left") {
    leftCat.src = catSources.leftWin;
    rightCat.src = catSources.rightNormal;
  } else if (winnerSide === "right") {
    leftCat.src = catSources.leftNormal;
    rightCat.src = catSources.rightWin;
  } else {
    leftCat.src = catSources.leftNormal;
    rightCat.src = catSources.rightNormal;
  }
}

function boardToPixel(row, col) {
  return {
    x: margin + col * cellSize,
    y: margin + row * cellSize
  };
}

function resizeCanvas() {
  const cssSize = Math.min(canvas.clientWidth, 860);
  canvas.width = logicalCanvasSize;
  canvas.height = logicalCanvasSize;

  canvasSize = logicalCanvasSize;
  cellSize = 50;
  margin = 35;
  boardPixelSize = cellSize * (boardSize - 1);

  drawBoard();
}

function drawOuterBackground() {
  if (outerBgMode === "image" && auroraImage.complete) {
    appShell.style.background = `url("${auroraImage.src}") center center / cover no-repeat fixed`;
  } else {
    appShell.style.background = outerBgColor;
  }
}

function drawBoardBase() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = boardBgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#8A5A2B";
  ctx.lineWidth = 4;
  roundRect(ctx, 4, 4, canvas.width - 8, canvas.height - 8, 20, false, true);

  ctx.strokeStyle = "#4A3420";
  ctx.lineWidth = 2;

  for (let i = 0; i < boardSize; i++) {
    const x = margin + i * cellSize;
    ctx.beginPath();
    ctx.moveTo(x, margin);
    ctx.lineTo(x, margin + boardPixelSize);
    ctx.stroke();
  }

  for (let i = 0; i < boardSize; i++) {
    const y = margin + i * cellSize;
    ctx.beginPath();
    ctx.moveTo(margin, y);
    ctx.lineTo(margin + boardPixelSize, y);
    ctx.stroke();
  }

  const starPoints = [
    [3, 3], [3, 7], [3, 11],
    [7, 3], [7, 7], [7, 11],
    [11, 3], [11, 7], [11, 11]
  ];

  ctx.fillStyle = "#3A2618";
  for (const [row, col] of starPoints) {
    const { x, y } = boardToPixel(row, col);
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStonePiece(x, y, color, scale = 1) {
  const r = 16 * scale;

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "#222222";
  ctx.lineWidth = 2;
  ctx.stroke();

  if (color === "black") {
    ctx.beginPath();
    ctx.arc(x - 5 * scale, y - 5 * scale, 4 * scale, 0, Math.PI * 2);
    ctx.fillStyle = "#666666";
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(x - 6 * scale, y - 6 * scale, 4 * scale, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
  }
}

function drawXOPiece(x, y, player, scale = 1, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `bold ${Math.max(14, Math.floor(28 * scale))}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = player === "X" ? "#1E1E1E" : "#F8F8F8";
  ctx.fillText(player, x, y + 1);
  ctx.restore();
}

function drawPiece(row, col, player, scale = 1) {
  const { x, y } = boardToPixel(row, col);

  if (pieceStyle === "stone") {
    const color = player === "X" ? "black" : "white";
    drawStonePiece(x, y, color, scale);
  } else {
    drawXOPiece(x, y, player, scale);
  }
}

function drawHoverPiece(row, col, player) {
  const { x, y } = boardToPixel(row, col);

  if (pieceStyle === "stone") {
    ctx.save();
    ctx.globalAlpha = 0.55;
    const color = player === "X" ? "#555555" : "#F5F5F5";
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "#777777";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);
  } else {
    drawXOPiece(x, y, player, 1, 0.45);
  }
}

function drawLastMoveHighlight(row, col) {
  const { x, y } = boardToPixel(row, col);
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.strokeStyle = "#E85D04";
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawWinningHighlight(cells) {
  ctx.strokeStyle = "#E53935";
  ctx.lineWidth = 3;
  for (const cell of cells) {
    const { x, y } = boardToPixel(cell.row, cell.col);
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBoard() {
  drawOuterBackground();
  drawBoardBase();

  for (let row = 0; row < boardSize; row++) {
    for (let col = 0; col < boardSize; col++) {
      if (board[row][col] === "X" || board[row][col] === "O") {
        drawPiece(row, col, board[row][col], 1);
      }
    }
  }

  if (hoverCell && !gameOver && !animatingPiece) {
    if (board[hoverCell.row][hoverCell.col] === ".") {
      drawHoverPiece(hoverCell.row, hoverCell.col, currentPlayer);
    }
  }

  if (animatingPiece) {
    drawPiece(animatingPiece.row, animatingPiece.col, animatingPiece.player, animatingPiece.scale);
  }

  if (lastMove) {
    drawLastMoveHighlight(lastMove.row, lastMove.col);
  }

  if (winningCells.length > 0) {
    drawWinningHighlight(winningCells);
  }
}

function countInDirection(row, col, dr, dc, player) {
  const cells = [];
  let r = row + dr;
  let c = col + dc;

  while (
    r >= 0 &&
    r < boardSize &&
    c >= 0 &&
    c < boardSize &&
    board[r][c] === player
  ) {
    cells.push({ row: r, col: c });
    r += dr;
    c += dc;
  }

  return cells;
}

function checkWin(row, col, player) {
  const directions = [
    [[0, -1], [0, 1]],
    [[-1, 0], [1, 0]],
    [[-1, -1], [1, 1]],
    [[-1, 1], [1, -1]]
  ];

  for (const [d1, d2] of directions) {
    const side1 = countInDirection(row, col, d1[0], d1[1], player);
    const side2 = countInDirection(row, col, d2[0], d2[1], player);
    const lineCells = [...side1.reverse(), { row, col }, ...side2];

    if (lineCells.length >= 5) {
      return { win: true, cells: lineCells.slice(0, 5) };
    }
  }

  return { win: false, cells: [] };
}

function getCellFromMouse(mouseX, mouseY) {
  const col = Math.round((mouseX - margin) / cellSize);
  const row = Math.round((mouseY - margin) / cellSize);

  if (row < 0 || row >= boardSize || col < 0 || col >= boardSize) {
    return null;
  }

  const center = boardToPixel(row, col);

  if (
    Math.abs(mouseX - center.x) > cellSize / 2 ||
    Math.abs(mouseY - center.y) > cellSize / 2
  ) {
    return null;
  }

  return { row, col };
}

function playPlaceSound() {
  const audio = new (window.AudioContext || window.webkitAudioContext)();
  const osc = audio.createOscillator();
  const gain = audio.createGain();

  osc.type = "sine";
  osc.frequency.value = 880;
  gain.gain.value = 0.03;

  osc.connect(gain);
  gain.connect(audio.destination);

  osc.start();
  osc.stop(audio.currentTime + 0.06);
}

function playWinSound() {
  const audio = new (window.AudioContext || window.webkitAudioContext)();
  const notes = [900, 1100, 1300];
  const now = audio.currentTime;

  notes.forEach((freq, i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.value = 0.035;

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now + i * 0.12);
    osc.stop(now + i * 0.12 + 0.12);
  });
}

function startPieceAnimation(row, col, player, afterAnimation) {
  animatingPiece = {
    row,
    col,
    player,
    scale: 0.35
  };

  function step() {
    if (!animatingPiece) return;

    animatingPiece.scale += 0.16;

    if (animatingPiece.scale >= 1) {
      animatingPiece.scale = 1;
      drawBoard();
      animatingPiece = null;
      afterAnimation();
      return;
    }

    drawBoard();
    requestAnimationFrame(step);
  }

  step();
}

function stopWinnerAnimation() {
  if (winnerAnimId) {
    cancelAnimationFrame(winnerAnimId);
    winnerAnimId = null;
  }
  winnerAnimPhase = 0;
  leftCat.style.transform = "translateY(0)";
  rightCat.style.transform = "translateY(0)";
}

function startWinnerAnimation() {
  stopWinnerAnimation();

  function animate() {
    winnerAnimPhase += 0.28;
    const bounce = Math.abs(Math.sin(winnerAnimPhase)) * 18;

    if (winnerSide === "left") {
      leftCat.style.transform = `translateY(-${bounce}px)`;
      rightCat.style.transform = "translateY(0)";
    } else if (winnerSide === "right") {
      rightCat.style.transform = `translateY(-${bounce}px)`;
      leftCat.style.transform = "translateY(0)";
    }

    winnerAnimId = requestAnimationFrame(animate);
  }

  animate();
}

function finishTurn(row, col, player) {
  const result = checkWin(row, col, player);

  if (result.win) {
    winningCells = result.cells;
    gameOver = true;
    winnerSide = player === "X" ? "left" : "right";
    updateCats();
    updateStatus();
    drawBoard();
    playWinSound();
    startWinnerAnimation();
    return;
  }

  currentPlayer = currentPlayer === "X" ? "O" : "X";
  updateStatus();
  drawBoard();
}

function placeMove(row, col) {
  if (gameOver || animatingPiece) return;
  if (board[row][col] !== ".") return;

  board[row][col] = currentPlayer;
  lastMove = { row, col };
  moveHistory.push({ row, col, player: currentPlayer });

  try {
    playPlaceSound();
  } catch (e) {}

  const placedPlayer = currentPlayer;

  startPieceAnimation(row, col, placedPlayer, () => {
    finishTurn(row, col, placedPlayer);
  });
}

function undoMove() {
  if (animatingPiece || moveHistory.length === 0) return;

  const move = moveHistory.pop();
  board[move.row][move.col] = ".";
  currentPlayer = move.player;
  gameOver = false;
  winnerSide = null;
  winningCells = [];
  lastMove = moveHistory.length > 0
    ? {
        row: moveHistory[moveHistory.length - 1].row,
        col: moveHistory[moveHistory.length - 1].col
      }
    : null;

  stopWinnerAnimation();
  updateCats();
  updateStatus();
  drawBoard();
}

function openOverlay(overlay) {
  overlay.classList.remove("hidden");
}

function closeOverlay(overlay) {
  overlay.classList.add("hidden");
}

function closeAllOverlays() {
  closeOverlay(optionsOverlay);
  closeOverlay(boardOverlay);
  closeOverlay(pieceOverlay);
  closeOverlay(backgroundOverlay);
}

function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();

  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

function getPointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  let clientX;
  let clientY;

  if (event.touches && event.touches.length > 0) {
    clientX = event.touches[0].clientX;
    clientY = event.touches[0].clientY;
  } else {
    clientX = event.clientX;
    clientY = event.clientY;
  }

  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  };
}

canvas.addEventListener("click", (event) => {
  const pos = getPointerPosition(event);
  const cell = getCellFromMouse(pos.x, pos.y);
  if (!cell) return;
  placeMove(cell.row, cell.col);
});

canvas.addEventListener("mousemove", (event) => {
  if (gameOver || animatingPiece) {
    if (hoverCell) {
      hoverCell = null;
      drawBoard();
    }
    return;
  }

  const pos = getPointerPosition(event);
  const cell = getCellFromMouse(pos.x, pos.y);

  if (!cell || board[cell.row][cell.col] !== ".") {
    if (hoverCell) {
      hoverCell = null;
      drawBoard();
    }
    return;
  }

  if (!hoverCell || hoverCell.row !== cell.row || hoverCell.col !== cell.col) {
    hoverCell = cell;
    drawBoard();
  }
});

canvas.addEventListener("mouseleave", () => {
  if (hoverCell) {
    hoverCell = null;
    drawBoard();
  }
});

canvas.addEventListener("touchstart", (event) => {
  event.preventDefault();
  const pos = getPointerPosition(event);
  const cell = getCellFromMouse(pos.x, pos.y);
  if (!cell) return;
  placeMove(cell.row, cell.col);
}, { passive: false });

restartBtn.addEventListener("click", () => {
  resetGameState();
});

undoBtn.addEventListener("click", () => {
  undoMove();
});

optionsBtn.addEventListener("click", () => {
  openOverlay(optionsOverlay);
});

closeOptionsBtn.addEventListener("click", () => {
  closeOverlay(optionsOverlay);
});

openBoardMenu.addEventListener("click", () => {
  closeOverlay(optionsOverlay);
  openOverlay(boardOverlay);
});

openPieceMenu.addEventListener("click", () => {
  closeOverlay(optionsOverlay);
  openOverlay(pieceOverlay);
});

openBackgroundMenu.addEventListener("click", () => {
  closeOverlay(optionsOverlay);
  openOverlay(backgroundOverlay);
});

boardColorButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    boardBgColor = btn.dataset.boardColor;
    drawBoard();
  });
});

pieceStyleButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    pieceStyle = btn.dataset.pieceStyle;
    drawBoard();
  });
});

outerBgColorButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    outerBgMode = "plain";
    outerBgColor = btn.dataset.outerBg;
    drawOuterBackground();
    drawBoard();
  });
});

useAuroraBgBtn.addEventListener("click", () => {
  outerBgMode = "image";
  drawOuterBackground();
  drawBoard();
});

closeOverlayButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const id = btn.dataset.closeOverlay;
    closeOverlay(document.getElementById(id));
  });
});

[optionsOverlay, boardOverlay, pieceOverlay, backgroundOverlay].forEach((overlay) => {
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      closeOverlay(overlay);
    }
  });
});

window.addEventListener("resize", resizeCanvas);

auroraImage.addEventListener("load", () => {
  if (outerBgMode === "image") {
    drawOuterBackground();
    drawBoard();
  }
});

resetGameState();
resizeCanvas();
