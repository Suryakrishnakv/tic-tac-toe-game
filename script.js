// ─── Game State Variables ────────────────────────────────────────────────────
let board = ['', '', '', '', '', '', '', '', ''];
let currentPlayer = 'X';
let startingPlayer = 'X'; // Tracks who starts the current round
let scores = { X: 0, O: 0 };
let gameActive = true;
let gameMode = 'pvp'; // 'pvp' or 'ai'
let aiPlayer = 'O';   // AI always plays as O; human is X
let aiThinkTimeout = null;

// ─── DOM Elements ─────────────────────────────────────────────────────────────
const cells = document.querySelectorAll('.cell');
const gameBoard = document.getElementById('game-board');
const turnIndicator = document.getElementById('turn-indicator');
const currentPlayerText = document.getElementById('current-player-text');
const scoreXElement = document.getElementById('score-x');
const scoreOElement = document.getElementById('score-o');
const cardX = document.getElementById('card-x');
const cardO = document.getElementById('card-o');
const labelO = document.getElementById('label-o');

const btnNextRound = document.getElementById('btn-next');
const btnResetGame = document.getElementById('btn-reset');

const resultModal = document.getElementById('result-modal');
const modalBtnNext = document.getElementById('modal-btn-next');
const resultTitle = document.getElementById('result-title');
const winnerSymbol = document.getElementById('winner-symbol');
const resultText = document.getElementById('result-text');

// Mode buttons
const btnPvp = document.getElementById('btn-pvp');
const btnAi = document.getElementById('btn-ai');

// ─── Win Conditions ───────────────────────────────────────────────────────────
const WIN_CONDITIONS = [
    [0, 1, 2], // Top row
    [3, 4, 5], // Middle row
    [6, 7, 8], // Bottom row
    [0, 3, 6], // Left column
    [1, 4, 7], // Middle column
    [2, 5, 8], // Right column
    [0, 4, 8], // Diagonal ↘
    [2, 4, 6]  // Diagonal ↙
];

// ─── Initialize ───────────────────────────────────────────────────────────────
function init() {
    cells.forEach(cell => {
        cell.addEventListener('click', handleCellClick);
    });

    btnNextRound.addEventListener('click', nextRound);
    btnResetGame.addEventListener('click', resetGame);
    modalBtnNext.addEventListener('click', nextRound);

    btnPvp.addEventListener('click', () => setGameMode('pvp'));
    btnAi.addEventListener('click', () => setGameMode('ai'));

    updateTurnUI();
}

// ─── Mode Switching ───────────────────────────────────────────────────────────
function setGameMode(mode) {
    if (gameMode === mode) return;

    // Cancel any pending AI move
    clearTimeout(aiThinkTimeout);

    gameMode = mode;

    // Update button styles
    if (mode === 'pvp') {
        btnPvp.classList.add('mode-btn-active');
        btnPvp.classList.remove('ai-active');
        btnAi.classList.remove('mode-btn-active', 'ai-active');
        labelO.textContent = 'Player 2';
    } else {
        btnAi.classList.add('mode-btn-active', 'ai-active');
        btnPvp.classList.remove('mode-btn-active');
        labelO.textContent = 'AI';
    }

    // Full reset when switching modes
    scores = { X: 0, O: 0 };
    scoreXElement.textContent = '0';
    scoreOElement.textContent = '0';
    startingPlayer = 'X';
    nextRound();
}

// ─── Cell Click Handler ───────────────────────────────────────────────────────
function handleCellClick(event) {
    const clickedCell = event.target;
    const cellIndex = parseInt(clickedCell.getAttribute('data-index'));

    // Block if game over, cell taken, or it's the AI's turn
    if (!gameActive || board[cellIndex] !== '') return;
    if (gameMode === 'ai' && currentPlayer === aiPlayer) return;

    placeMarker(cellIndex, currentPlayer);
    checkResult();
}

// ─── Place a marker on the board ─────────────────────────────────────────────
function placeMarker(index, player) {
    board[index] = player;
    cells[index].innerHTML = player;
    cells[index].setAttribute('data-marker', player);
}

// ─── Turn UI Update ───────────────────────────────────────────────────────────
function updateTurnUI() {
    if (gameMode === 'ai' && currentPlayer === aiPlayer) {
        currentPlayerText.textContent = 'AI Thinking…';
    } else {
        currentPlayerText.textContent = `Player ${currentPlayer}`;
    }

    if (currentPlayer === 'X') {
        turnIndicator.className = 'turn-indicator player-x-active';
        cardX.classList.add('active-turn');
        cardO.classList.remove('active-turn');
    } else {
        turnIndicator.className = 'turn-indicator player-o-active';
        cardO.classList.add('active-turn');
        cardX.classList.remove('active-turn');
    }
}

// ─── Switch Player ────────────────────────────────────────────────────────────
function switchPlayer() {
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    updateTurnUI();
}

// ─── Win / Draw Detection ─────────────────────────────────────────────────────
function checkResult() {
    const winningCombo = getWinningCombo(board);

    if (winningCombo) {
        winningCombo.forEach(idx => cells[idx].classList.add('winning-cell'));
        handleWin(currentPlayer);
        return;
    }

    if (!board.includes('')) {
        handleDraw();
        return;
    }

    // Continue game
    switchPlayer();

    // Trigger AI move if it's now the AI's turn
    if (gameMode === 'ai' && currentPlayer === aiPlayer && gameActive) {
        scheduleAiMove();
    }
}

// Returns the winning indices array or null
function getWinningCombo(b) {
    for (const [a, c, d] of WIN_CONDITIONS) {
        if (b[a] !== '' && b[a] === b[c] && b[c] === b[d]) {
            return [a, c, d];
        }
    }
    return null;
}

// ─── Win Handler ──────────────────────────────────────────────────────────────
function handleWin(winner) {
    gameActive = false;
    gameBoard.classList.remove('ai-thinking');
    scores[winner]++;

    const scoreElement = winner === 'X' ? scoreXElement : scoreOElement;
    scoreElement.textContent = scores[winner];
    scoreElement.classList.add('score-updated');
    setTimeout(() => scoreElement.classList.remove('score-updated'), 450);

    // Build modal content
    resultTitle.textContent = 'Victory!';
    winnerSymbol.textContent = winner;
    winnerSymbol.className = `winner-symbol symbol-${winner.toLowerCase()}`;

    const winnerName = (gameMode === 'ai' && winner === aiPlayer) ? 'AI' : `Player ${winner}`;
    resultText.textContent = `${winnerName} Wins the Round!`;

    // Winner starts next round (unless it's AI & PvP should stay X)
    startingPlayer = winner;

    setTimeout(() => resultModal.classList.add('show'), 600);
}

// ─── Draw Handler ─────────────────────────────────────────────────────────────
function handleDraw() {
    gameActive = false;
    gameBoard.classList.remove('ai-thinking');

    resultTitle.textContent = "It's a Draw!";
    winnerSymbol.textContent = '🤝';
    winnerSymbol.className = 'winner-symbol';
    resultText.textContent = "Nobody wins this round!";

    // Alternate starting player on draw
    startingPlayer = startingPlayer === 'X' ? 'O' : 'X';

    setTimeout(() => resultModal.classList.add('show'), 600);
}

// ─── Next Round ───────────────────────────────────────────────────────────────
function nextRound() {
    clearTimeout(aiThinkTimeout);
    resultModal.classList.remove('show');

    board = ['', '', '', '', '', '', '', '', ''];
    gameActive = true;

    currentPlayer = startingPlayer;
    updateTurnUI();

    cells.forEach(cell => {
        cell.innerHTML = '';
        cell.removeAttribute('data-marker');
        cell.classList.remove('winning-cell');
    });
    gameBoard.classList.remove('ai-thinking');

    // If AI starts the round, schedule its move
    if (gameMode === 'ai' && currentPlayer === aiPlayer) {
        scheduleAiMove();
    }
}

// ─── Reset Game ───────────────────────────────────────────────────────────────
function resetGame() {
    scores = { X: 0, O: 0 };
    scoreXElement.textContent = '0';
    scoreOElement.textContent = '0';
    startingPlayer = 'X';
    nextRound();
}

// ─── AI Logic: Schedule Move with Delay ──────────────────────────────────────
function scheduleAiMove() {
    gameBoard.classList.add('ai-thinking');
    // Random delay 450–750ms for a humanlike feel
    const delay = 450 + Math.random() * 300;
    aiThinkTimeout = setTimeout(() => {
        if (!gameActive) return;
        const bestIndex = getBestMove();
        gameBoard.classList.remove('ai-thinking');
        placeMarker(bestIndex, aiPlayer);
        checkResult();
    }, delay);
}

// ─── AI: Minimax Entry Point ──────────────────────────────────────────────────
function getBestMove() {
    let bestScore = -Infinity;
    let bestIndex = -1;

    for (let i = 0; i < 9; i++) {
        if (board[i] === '') {
            board[i] = aiPlayer;
            const score = minimax(board, 0, false);
            board[i] = '';
            if (score > bestScore) {
                bestScore = score;
                bestIndex = i;
            }
        }
    }
    return bestIndex;
}

// ─── Minimax Algorithm ────────────────────────────────────────────────────────
// aiPlayer maximizes, human player minimizes
function minimax(b, depth, isMaximizing) {
    const humanPlayer = aiPlayer === 'O' ? 'X' : 'O';
    const winCombo = getWinningCombo(b);

    if (winCombo) {
        // Determine who won
        const winnerMark = b[winCombo[0]];
        if (winnerMark === aiPlayer) return 10 - depth;
        return depth - 10;
    }

    if (!b.includes('')) return 0; // Draw

    if (isMaximizing) {
        // AI's turn — maximize score
        let best = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (b[i] === '') {
                b[i] = aiPlayer;
                best = Math.max(best, minimax(b, depth + 1, false));
                b[i] = '';
            }
        }
        return best;
    } else {
        // Human's turn — minimize score
        let best = Infinity;
        for (let i = 0; i < 9; i++) {
            if (b[i] === '') {
                b[i] = humanPlayer;
                best = Math.min(best, minimax(b, depth + 1, true));
                b[i] = '';
            }
        }
        return best;
    }
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', init);
