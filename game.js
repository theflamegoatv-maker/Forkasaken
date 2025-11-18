// Game Configuration
const GRID_SIZE = 6;
const CELL_SIZE = 70;
const COLORS = ['#FF6B6B', '#FF8C42', '#FFD93D', '#6BE3B8', '#4ECDC4', '#95E1D3', '#C7CEEA', '#A29BFE', '#FF8B94', '#FF69B4', '#9AE3FF', '#F7A8B8'];
const LINE_WIDTH = 14;

// Game State
const gameState = {
    currentLevel: 1,
    moves: 0,
    canvas: null,
    ctx: null,
    dots: [],
    paths: [],
    grid: {},
    isDrawing: false,
    currentPath: null,
    isLevelComplete: false,
    boardOffset: { x: 0, y: 0 }
};

// Level Definitions - build (and export) up to N solvable levels programmatically.
function generateLevels(count) {
    // Handcrafted starter levels (kept for variety and difficulty progression)
    const base = [
        // Level 1: 4x4, 3 pairs
        {
            width: 4,
            height: 4,
            dots: [
                { row: 0, col: 0, number: 1 },
                { row: 0, col: 3, number: 1 },
                { row: 1, col: 1, number: 2 },
                { row: 2, col: 2, number: 2 },
                { row: 3, col: 1, number: 3 },
                { row: 3, col: 3, number: 3 }
            ]
        },

        // Level 2: 5x5, 4 pairs
        {
            width: 5,
            height: 5,
            dots: [
                { row: 0, col: 0, number: 1 },
                { row: 4, col: 0, number: 1 },
                { row: 0, col: 4, number: 2 },
                { row: 4, col: 4, number: 2 },
                { row: 1, col: 2, number: 3 },
                { row: 3, col: 2, number: 3 },
                { row: 2, col: 1, number: 4 },
                { row: 2, col: 3, number: 4 }
            ]
        },

        // Level 3: 5x5, 5 pairs (edge column pairs)
        {
            width: 5,
            height: 5,
            dots: [
                { row: 0, col: 0, number: 1 }, { row: 0, col: 4, number: 1 },
                { row: 1, col: 0, number: 2 }, { row: 1, col: 4, number: 2 },
                { row: 2, col: 0, number: 3 }, { row: 2, col: 4, number: 3 },
                { row: 3, col: 0, number: 4 }, { row: 3, col: 4, number: 4 },
                { row: 4, col: 0, number: 5 }, { row: 4, col: 4, number: 5 }
            ]
        },

        // Level 4: 6x4, 6 pairs (column top-to-bottom pairs)
        {
            width: 6,
            height: 4,
            dots: [
                { row: 0, col: 0, number: 1 }, { row: 3, col: 0, number: 1 },
                { row: 0, col: 1, number: 2 }, { row: 3, col: 1, number: 2 },
                { row: 0, col: 2, number: 3 }, { row: 3, col: 2, number: 3 },
                { row: 0, col: 3, number: 4 }, { row: 3, col: 3, number: 4 },
                { row: 0, col: 4, number: 5 }, { row: 3, col: 4, number: 5 },
                { row: 0, col: 5, number: 6 }, { row: 3, col: 5, number: 6 }
            ]
        },

        // Level 5: 6x6, 11 pairs (kept as a denser challenge)
        {
            width: 6,
            height: 6,
            dots: [
                { row: 0, col: 0, number: 1 }, { row: 0, col: 1, number: 1 },
                { row: 0, col: 5, number: 2 }, { row: 1, col: 5, number: 2 },
                { row: 5, col: 0, number: 3 }, { row: 5, col: 1, number: 3 },
                { row: 5, col: 5, number: 4 }, { row: 4, col: 5, number: 4 },
                { row: 2, col: 2, number: 5 }, { row: 3, col: 2, number: 5 },
                { row: 2, col: 4, number: 6 }, { row: 2, col: 3, number: 6 },
                { row: 1, col: 2, number: 7 }, { row: 1, col: 3, number: 7 },
                { row: 3, col: 0, number: 8 }, { row: 4, col: 0, number: 8 },
                { row: 3, col: 5, number: 9 }, { row: 4, col: 4, number: 9 },
                { row: 0, col: 3, number: 10 }, { row: 0, col: 4, number: 10 },
                { row: 5, col: 2, number: 11 }, { row: 4, col: 2, number: 11 }
            ]
        }
    ];

    const results = base.slice();

    // Sizes we'll cycle through for generated levels (kept small-to-medium)
    const sizeCycle = [ [5,5], [6,6], [5,4], [6,4], [4,4] ];

    function buildSnake(w,h) {
        const path = [];
        for (let r = 0; r < h; r++) {
            if (r % 2 === 0) {
                for (let c = 0; c < w; c++) path.push([r,c]);
            } else {
                for (let c = w - 1; c >= 0; c--) path.push([r,c]);
            }
        }
        return path;
    }

    // Generate levels by selecting randomized, disjoint snake segments for endpoints.
    // Each chosen segment is disjoint from the others and forms a long path (follow the snake),
    // so the level is guaranteed solvable while producing varied, intertwined-looking puzzles.
    while (results.length < count) {
        const idx = results.length;
        const [w,h] = sizeCycle[idx % sizeCycle.length];
        const snake = buildSnake(w,h);
        const N = snake.length;

        // Number of pairs controls difficulty: fewer pairs -> longer paths -> harder.
        const pairs = Math.min(Math.max(4, Math.floor(N / 4)), 12);

        // We'll attempt to place 'pairs' disjoint segments on the snake with varied lengths.
        const used = Array(N).fill(false);
        const segments = [];

        const minLen = Math.max(2, Math.floor(N / (pairs * 2)));
        const maxLen = Math.max(minLen, Math.floor(N / pairs) * 2);

        let attempts = 0;
        while (segments.length < pairs && attempts < N * 10) {
            attempts++;
            const len = minLen + Math.floor(Math.random() * (maxLen - minLen + 1));
            const start = Math.floor(Math.random() * (N - len + 1));
            // check overlap
            let ok = true;
            for (let i = start; i < start + len; i++) {
                if (used[i]) { ok = false; break; }
            }
            if (!ok) continue;
            // mark used
            for (let i = start; i < start + len; i++) used[i] = true;
            segments.push([start, start + len - 1]);
        }

        // If we failed to find enough randomized segments, fall back to even partitioning.
        if (segments.length < pairs) {
            segments.length = 0;
            const baseLen = Math.floor(N / pairs);
            let remainder = N - baseLen * pairs;
            let pos = 0;
            for (let p = 0; p < pairs; p++) {
                const segLen = baseLen + (remainder > 0 ? 1 : 0);
                if (remainder > 0) remainder--;
                const startIdx = pos;
                const endIdx = pos + segLen - 1;
                segments.push([startIdx, endIdx]);
                pos += segLen;
            }
        }

        const dots = [];
        for (let p = 0; p < segments.length; p++) {
            const [s, e] = segments[p];
            const [ar, ac] = snake[s];
            const [br, bc] = snake[e];
            dots.push({ row: ar, col: ac, number: p + 1 });
            dots.push({ row: br, col: bc, number: p + 1 });
        }

        results.push({ width: w, height: h, dots });
    }

    return results.slice(0, count);
}

const LEVELS = generateLevels(100);

// Export LEVELS for validator (Node.js) if available
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LEVELS };
}
// Initialize Game
function initGame() {
    const levelIndex = gameState.currentLevel - 1;
    if (levelIndex >= LEVELS.length) {
        showGameOver();
        return;
    }

    const level = LEVELS[levelIndex];
    
    // Initialize grid to track path occupancy
    gameState.grid = {};
    for (let r = 0; r < level.height; r++) {
        for (let c = 0; c < level.width; c++) {
            gameState.grid[`${r},${c}`] = null;
        }
    }
    
    // Get unique numbers and assign colors
    const uniqueNumbers = [...new Set(level.dots.map(d => d.number))];
    const numberColors = {};
    uniqueNumbers.forEach((num, idx) => {
        numberColors[num] = COLORS[idx];
    });
    
    gameState.dots = level.dots.map((dot, idx) => ({
        ...dot,
        color: numberColors[dot.number],
        pathIndex: null,
        id: idx,
        x: dot.col * CELL_SIZE + CELL_SIZE / 2 + gameState.boardOffset.x,
        y: dot.row * CELL_SIZE + CELL_SIZE / 2 + gameState.boardOffset.y
    }));
    
    gameState.paths = [];
    gameState.isLevelComplete = false;
    gameState.moves = 0;
    
    renderBoard();
    updateUI();
}

// Render the Game Board
function renderBoard() {
    const boardDiv = document.getElementById('gameBoard');
    
    if (!gameState.canvas) {
        gameState.canvas = document.createElement('canvas');
        gameState.canvas.style.cursor = 'crosshair';
        gameState.canvas.style.display = 'block';
        boardDiv.innerHTML = '';
        boardDiv.appendChild(gameState.canvas);
        gameState.ctx = gameState.canvas.getContext('2d');
        
        gameState.canvas.addEventListener('mousedown', startDrawing);
        gameState.canvas.addEventListener('mousemove', drawPath);
        gameState.canvas.addEventListener('mouseup', endDrawing);
        gameState.canvas.addEventListener('mouseleave', endDrawing);

        // Pointer events (unified for mouse + stylus + some touch-enabled browsers)
        if (window.PointerEvent) {
            gameState.canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); startDrawing(e); });
            gameState.canvas.addEventListener('pointermove', (e) => { e.preventDefault(); drawPath(e); });
            gameState.canvas.addEventListener('pointerup', (e) => { e.preventDefault(); endDrawing(); });
            gameState.canvas.addEventListener('pointerleave', (e) => { e.preventDefault(); endDrawing(); });
        }

        // Touch events (for older mobile browsers). Use passive:false so we can prevent scrolling.
        gameState.canvas.style.touchAction = 'none';
        gameState.canvas.addEventListener('touchstart', function(e) {
            e.preventDefault();
            const t = (e.touches && e.touches[0]) || e;
            startDrawing({ clientX: t.clientX, clientY: t.clientY });
        }, { passive: false });
        gameState.canvas.addEventListener('touchmove', function(e) {
            e.preventDefault();
            const t = (e.touches && e.touches[0]) || e;
            drawPath({ clientX: t.clientX, clientY: t.clientY });
        }, { passive: false });
        gameState.canvas.addEventListener('touchend', function(e) {
            e.preventDefault();
            endDrawing();
        }, { passive: false });
        gameState.canvas.addEventListener('touchcancel', function(e) {
            e.preventDefault();
            endDrawing();
        }, { passive: false });
    }

    const level = LEVELS[gameState.currentLevel - 1];
    const width = level.width * CELL_SIZE + 30;
    const height = level.height * CELL_SIZE + 30;
    
    gameState.canvas.width = width;
    gameState.canvas.height = height;
    gameState.boardOffset = { x: 15, y: 15 };

    // Update dot positions
    for (const dot of gameState.dots) {
        dot.x = dot.col * CELL_SIZE + CELL_SIZE / 2 + gameState.boardOffset.x;
        dot.y = dot.row * CELL_SIZE + CELL_SIZE / 2 + gameState.boardOffset.y;
    }

    // Draw background
    const ctx = gameState.ctx;
    ctx.fillStyle = '#0a0e27';
    ctx.fillRect(0, 0, width, height);

    // Draw grid cells
    ctx.strokeStyle = '#1a1f3a';
    ctx.lineWidth = 2;
    for (let row = 0; row < level.height; row++) {
        for (let col = 0; col < level.width; col++) {
            const x = col * CELL_SIZE + gameState.boardOffset.x;
            const y = row * CELL_SIZE + gameState.boardOffset.y;
            ctx.fillStyle = '#141829';
            ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
            ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
        }
    }

    // Draw all paths
    for (let i = 0; i < gameState.paths.length; i++) {
        drawPathLine(gameState.paths[i]);
    }

    // Draw dots
    for (const dot of gameState.dots) {
        drawDot(dot);
    }
}

function drawDot(dot) {
    const ctx = gameState.ctx;
    
    // Draw dot circle
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 18, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Add number
    ctx.fillStyle = 'white';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dot.number, dot.x, dot.y);
}

function drawPathLine(path) {
    if (path.cells.length < 2) return;
    
    const ctx = gameState.ctx;
    const level = LEVELS[gameState.currentLevel - 1];
    
    // Draw path through cells
    ctx.strokeStyle = path.color;
    ctx.lineWidth = LINE_WIDTH;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    for (let i = 0; i < path.cells.length; i++) {
        const [row, col] = path.cells[i];
        const x = col * CELL_SIZE + CELL_SIZE / 2 + gameState.boardOffset.x;
        const y = row * CELL_SIZE + CELL_SIZE / 2 + gameState.boardOffset.y;
        
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }
    ctx.stroke();
}

// Drawing Functions
function startDrawing(e) {
    if (gameState.isLevelComplete) return;

    const rect = gameState.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if clicked on a dot
    const dot = gameState.dots.find(d => 
        Math.hypot(d.x - x, d.y - y) < 25
    );

    if (!dot) return;

    // If dot already has a path, erase it
    if (dot.pathIndex !== null) {
        erasePath(dot.pathIndex);
        return;
    }

    gameState.isDrawing = true;
    gameState.moves++;
    updateUI();

    // Find matching dot with same number
    const matchingDot = gameState.dots.find((d, idx) => 
        d !== dot && d.number === dot.number
    );

    gameState.currentPath = {
        startDot: dot,
        endDot: matchingDot,
        color: dot.color,
        number: dot.number,
        cells: [[dot.row, dot.col]],
        startId: dot.id,
        endId: matchingDot.id
    };
    
    // Mark start cell as used
    gameState.grid[`${dot.row},${dot.col}`] = gameState.paths.length;
}

function drawPath(e) {
    if (!gameState.isDrawing || !gameState.currentPath) return;

    const rect = gameState.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Find which cell we're in
    const level = LEVELS[gameState.currentLevel - 1];
    const col = Math.floor((x - gameState.boardOffset.x) / CELL_SIZE);
    const row = Math.floor((y - gameState.boardOffset.y) / CELL_SIZE);

    // Validate cell is in bounds
    if (row < 0 || row >= level.height || col < 0 || col >= level.width) {
        return;
    }

    const lastCell = gameState.currentPath.cells[gameState.currentPath.cells.length - 1];
    
    // Only allow adjacent cells (no diagonals)
    if (Math.abs(row - lastCell[0]) + Math.abs(col - lastCell[1]) !== 1) {
        return;
    }

    // Prevent backtracking to the same cell
    if (gameState.currentPath.cells.length > 1) {
        const prevCell = gameState.currentPath.cells[gameState.currentPath.cells.length - 2];
        if (prevCell[0] === row && prevCell[1] === col) {
            // Allow backtracking
            gameState.currentPath.cells.pop();
            gameState.grid[`${lastCell[0]},${lastCell[1]}`] = null;
            redraw();
            return;
        }
    }

    // Check if cell is already occupied
    const cellKey = `${row},${col}`;
    if (gameState.grid[cellKey] !== null && gameState.grid[cellKey] !== gameState.paths.length) {
        // Hit another path - can't cross
        endDrawing();
        return;
    }

    // Check if this is the matching dot
    if (row === gameState.currentPath.endDot.row && col === gameState.currentPath.endDot.col) {
        gameState.currentPath.cells.push([row, col]);
        completePath();
        return;
    }

    // Check if we're trying to enter another dot (not our target)
    const hitDot = gameState.dots.find(d => 
        d.row === row && d.col === col &&
        !(d.row === gameState.currentPath.endDot.row && d.col === gameState.currentPath.endDot.col)
    );
    if (hitDot) {
        endDrawing();
        return;
    }

    // Add cell to path
    gameState.currentPath.cells.push([row, col]);
    gameState.grid[cellKey] = gameState.paths.length;
    
    redraw();
}

function redraw() {
    renderBoard();
    if (gameState.currentPath) {
        drawCurrentPath();
    }
}

function drawCurrentPath() {
    const ctx = gameState.ctx;
    
    ctx.strokeStyle = gameState.currentPath.color;
    ctx.lineWidth = LINE_WIDTH;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    for (let i = 0; i < gameState.currentPath.cells.length; i++) {
        const [row, col] = gameState.currentPath.cells[i];
        const x = col * CELL_SIZE + CELL_SIZE / 2 + gameState.boardOffset.x;
        const y = row * CELL_SIZE + CELL_SIZE / 2 + gameState.boardOffset.y;
        
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }
    ctx.stroke();
}

function endDrawing() {
    if (!gameState.isDrawing) return;
    gameState.isDrawing = false;

    if (gameState.currentPath && gameState.currentPath.cells.length > 1) {
        gameState.paths.push(gameState.currentPath);
        gameState.currentPath.startDot.pathIndex = gameState.paths.length - 1;
        gameState.currentPath.endDot.pathIndex = gameState.paths.length - 1;
    }

    gameState.currentPath = null;
    redraw();
    checkCompletion();
}

function completePath() {
    gameState.isDrawing = false;
    const path = gameState.currentPath;

    gameState.paths.push(path);
    path.startDot.pathIndex = gameState.paths.length - 1;
    path.endDot.pathIndex = gameState.paths.length - 1;

    gameState.currentPath = null;
    redraw();
    checkCompletion();
}

function erasePath(pathIndex) {
    const path = gameState.paths[pathIndex];
    if (!path) return;

    // Clear grid
    for (const [row, col] of path.cells) {
        gameState.grid[`${row},${col}`] = null;
    }

    // Clear dot references
    path.startDot.pathIndex = null;
    path.endDot.pathIndex = null;

    // Remove path
    gameState.paths.splice(pathIndex, 1);

    // Update path indices for remaining paths
    for (let i = 0; i < gameState.paths.length; i++) {
        for (const [row, col] of gameState.paths[i].cells) {
            gameState.grid[`${row},${col}`] = i;
        }
        gameState.paths[i].startDot.pathIndex = i;
        gameState.paths[i].endDot.pathIndex = i;
    }

    redraw();
    checkCompletion();
}

// Utility Functions
function pixelKey(x, y) {
    return Math.round(x) + ',' + Math.round(y);
}

function checkCompletion() {
    const level = LEVELS[gameState.currentLevel - 1];
    const allDotsConnected = gameState.dots.every(dot => dot.pathIndex !== null);
    
    if (allDotsConnected) {
        gameState.isLevelComplete = true;
        setTimeout(() => showLevelComplete(), 300);
    }
}

function showLevelComplete() {
    const modal = document.createElement('div');
    modal.className = 'completion-modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>Level Complete! 🎉</h2>
            <p>Moves: ${gameState.moves}</p>
            <button id="nextLevelBtn" class="btn">Next Level</button>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('nextLevelBtn').addEventListener('click', () => {
        modal.remove();
        gameState.currentLevel++;
        if (gameState.currentLevel > LEVELS.length) {
            showGameOver();
        } else {
            initGame();
        }
    });
}

function showGameOver() {
    const modal = document.createElement('div');
    modal.className = 'completion-modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>You Completed All Levels! 🏆</h2>
            <p>Congratulations!</p>
            <button id="restartBtn" class="btn">Play Again</button>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('restartBtn').addEventListener('click', () => {
        modal.remove();
        gameState.currentLevel = 1;
        initGame();
    });
}

function updateUI() {
    document.getElementById('levelDisplay').textContent = `Level: ${gameState.currentLevel}`;
    if (document.getElementById('movesDisplay')) {
        document.getElementById('movesDisplay').textContent = `Moves: ${gameState.moves}`;
    }
}

// Event Listeners
document.getElementById('resetBtn').addEventListener('click', () => {
    initGame();
});

// Start the Game
initGame();
