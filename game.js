/* ── Configuration ── */
const CELL_SIZE = 20;
let BOARD_COLS = 40;
let BOARD_ROWS = 40;
let CANVAS_W = 800;
let CANVAS_H = 800;
const GAME_SPEED = 120;  // ms per tick

/* ── Responsive Canvas ── */
function resizeCanvas() {
    const availableWidth = window.innerWidth - 8;  // minimal padding
    const availableHeight = window.innerHeight - 40;  // space for UI
    
    // Calculate board dimensions based on fixed cell size
    BOARD_COLS = Math.floor(availableWidth / CELL_SIZE);
    BOARD_ROWS = Math.floor(availableHeight / CELL_SIZE);
    
    // Calculate canvas size (fill available space)
    CANVAS_W = BOARD_COLS * CELL_SIZE;
    CANVAS_H = BOARD_ROWS * CELL_SIZE;
    
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
}

/* ── Canvas Setup ── */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score');

/* ── State ── */
let gameOverState = false;
let gameInterval = null;
let score = 0;
let direction = {x: 1, y: 0};
let nextDirection = {x: 1, y: 0};

// Player snake
let player = {
    body: [],
    dir: {x: 1, y: 0},
    color: '#00ff00',
    glowColor: 'rgba(0, 255, 0, 0.6)'
};

// AI snake
let ai = {
    body: [],
    dir: {x: -1, y: 0},
    color: '#00ccff',
    glowColor: 'rgba(0, 204, 255, 0.6)'
};

// Food
let food = null;
let foodPulse = 0;
let aiScore = 0;

/* ── Init ── */
function startGame() {
    gameOverState = false;
    score = 0;
    direction = {x: 1, y: 0};
    nextDirection = {x: 1, y: 0};

    // Player starts top-left
    player.body = [
        {x: 5, y: 5},
        {x: 4, y: 5},
        {x: 3, y: 5}
    ];
    player.dir = {x: 1, y: 0};

    // AI starts bottom-right
    ai.body = [
        {x: BOARD_COLS - 6, y: BOARD_ROWS - 6},
        {x: BOARD_COLS - 5, y: BOARD_ROWS - 6},
        {x: BOARD_COLS - 4, y: BOARD_ROWS - 6}
    ];
    ai.dir = {x: -1, y: 0};

    food = spawnFood();
    foodPulse = 0;
    scoreDisplay.textContent = score;
    document.getElementById('aiScore').textContent = 0;
    hideGameOver();

    if (gameInterval) clearInterval(gameInterval);
    gameInterval = setInterval(gameLoop, GAME_SPEED);
}

/* ── Food ── */
function spawnFood() {
    let attempts = 0;
    while (attempts < 1000) {
        const x = Math.floor(Math.random() * BOARD_COLS);
        const y = Math.floor(Math.random() * BOARD_ROWS);
        // Make sure food doesn't spawn on either snake
        const onPlayer = player.body.some(s => s.x === x && s.y === y);
        const onAI = ai.body.some(s => s.x === x && s.y === y);
        if (!onPlayer && !onAI) {
            return {x, y};
        }
        attempts++;
    }
    return {x: 2, y: 2}; // fallback
}

function moveFood() {
    food = spawnFood();
}

/* ── Collision helpers ── */
function isWall(x, y) {
    return x < 0 || x >= BOARD_COLS || y < 0 || y >= BOARD_ROWS;
}

function onBody(x, y, body) {
    return body.some(s => s.x === x && s.y === y);
}

function collidesWithPlayer(x, y) {
    return onBody(x, y, player.body);
}

function collidesWithAI(x, y) {
    return onBody(x, y, ai.body);
}

function collidesWithAny(x, y, ignoreTail) {
    const pb = ignoreTail ? player.body.slice(0, -1) : player.body;
    const ab = ignoreTail ? ai.body.slice(0, -1) : ai.body;
    return collidesWithPlayer(x, y) || collidesWithAI(x, y);
}

/* ── Game tick ── */
function gameLoop() {
    if (gameOverState) return;

    // Player movement
    player.dir = {...nextDirection};
    let pHead = player.body[0];
    let pNew = {x: pHead.x + player.dir.x, y: pHead.y + player.dir.y};

    // AI movement
    ai.dir = aiMove();
    let aHead = ai.body[0];
    let aNew = {x: aHead.x + ai.dir.x, y: aHead.y + ai.dir.y};

    // ── Wall collisions ──
    if (isWall(pNew.x, pNew.y)) { doGameOver(); return; }
    if (isWall(aNew.x, aNew.y)) { doGameOver(); return; }

    // ── Player collision with AI ──
    if (collidesWithAI(pNew.x, pNew.y)) { doGameOver(); return; }

    // ── Player collision with self ──
    if (collidesWithPlayer(pNew.x, pNew.y)) { doGameOver(); return; }

    // ── AI collision with player ──
    if (collidesWithPlayer(aNew.x, aNew.y)) { doGameOver(); return; }

    // ── AI collision with self ──
    if (collidesWithAI(aNew.x, aNew.y)) { doGameOver(); return; }

    // ── Head-to-head collision (tie → player wins, AI dies) ──
    if (pNew.x === aNew.x && pNew.y === aNew.y) {
        // AI dies, player survives (player gets a bonus)
        score += 2;
        scoreDisplay.textContent = score;
        // Remove AI head
        ai.body.shift();
        // Move player
        player.body.unshift(pNew);
        if (pNew.x === food.x && pNew.y === food.y) {
            score++;
            scoreDisplay.textContent = score;
            moveFood();
        } else {
            player.body.pop();
        }
        // Respawn AI somewhere far
        respawnAI();
        // Reset AI score to 0
        aiScore = 0;
        document.getElementById('aiScore').textContent = aiScore;
    } else {
        // Normal: move both
        player.body.unshift(pNew);
        ai.body.unshift(aNew);

        // Player eats food
        if (pNew.x === food.x && pNew.y === food.y) {
            score++;
            scoreDisplay.textContent = score;
            moveFood();
        } else {
            player.body.pop();
        }

        // AI eats food
        if (aNew.x === food.x && aNew.y === food.y) {
            aiScore++;
            document.getElementById('aiScore').textContent = aiScore;
            moveFood();
        } else {
            ai.body.pop();
        }
    }

    // Pulse animation
    foodPulse = (foodPulse + 1) % 30;
}

function doGameOver() {
    gameOverState = true;
    clearInterval(gameInterval);
    showGameOver(score);
}

function respawnAI() {
    let attempts = 0;
    while (attempts < 100) {
        const x = Math.floor(Math.random() * (BOARD_COLS - 10)) + 5;
        const y = Math.floor(Math.random() * (BOARD_ROWS - 10)) + 5;
        const body = [
            {x, y},
            {x: x + 1, y},
            {x: x + 2, y}
        ];
        const overlap = body.some(b => collidesWithPlayer(b.x, b.y) || isWall(b.x, b.y));
        if (!overlap) {
            ai.body = body;
            ai.dir = {x: -1, y: 0};
            return;
        }
        attempts++;
    }
    // Last resort: top-left corner
    ai.body = [
        {x: 3, y: BOARD_ROWS - 5},
        {x: 4, y: BOARD_ROWS - 5},
        {x: 5, y: BOARD_ROWS - 5}
    ];
    ai.dir = {x: -1, y: 0};
}

/* ═══════════════════════════════════
   AI — "stay alive, grab food"
   ═══════════════════════════════════ */
function aiMove() {
    const head = ai.body[0];
    const dirs = [
        {x: 0, y: -1},  // UP
        {x: 0, y: 1},   // DOWN
        {x: -1, y: 0},  // LEFT
        {x: 1, y: 0}    // RIGHT
    ];

    // Filter out reverse (can't go backward into own body)
    const reverse = {x: -ai.dir.x, y: -ai.dir.y};
    const candidates = dirs.filter(d => d.x !== reverse.x || d.y !== reverse.y);

    let bestDir = null;
    let bestScore = -Infinity;

    for (const d of candidates) {
        const nx = head.x + d.x;
        const ny = head.y + d.y;

        // Hard safety check — don't go into walls or self or player
        if (isWall(nx, ny)) continue;
        if (collidesWithPlayer(nx, ny)) continue;
        if (onBody(nx, ny, ai.body)) continue; // skip own body

        // Score this move
        let score = 0;

        // Distance to food (lower is better) — big weight
        const dist = Math.abs(nx - food.x) + Math.abs(ny - food.y);
        score -= dist * 2;

        // Flood-fill safety: count reachable empty cells from this position
        const safeCells = floodSafe(nx, ny, 30);
        score += safeCells * 1.5;

        // Prefer moving toward center when far from food (less risky)
        const centerDist = Math.abs(nx - BOARD_COLS/2) + Math.abs(ny - BOARD_ROWS/2);
        score += (BOARD_COLS + BOARD_ROWS - centerDist * 2) * 0.3;

        // Randomness — makes AI feel less robotic
        score += Math.random() * 3;

        // Edge preference: stay away from walls slightly (safer)
        const wallDist = Math.min(nx, ny, BOARD_COLS - 1 - nx, BOARD_ROWS - 1 - ny);
        score += wallDist * 1.2;

        if (score > bestScore) {
            bestScore = score;
            bestDir = d;
        }
    }

    // Fallback: pick any valid direction if nothing scored well
    if (!bestDir) {
        for (const d of candidates) {
            const nx = head.x + d.x;
            const ny = head.y + d.y;
            if (!isWall(nx, ny) && !collidesWithPlayer(nx, ny) && !onBody(nx, ny, ai.body)) {
                bestDir = d;
                break;
            }
        }
    }

    return bestDir || ai.dir; // never make things worse
}

// Count safe reachable cells from (sx, sy) via BFS, up to maxCells
function floodSafe(sx, sy, maxCells) {
    const visited = new Set();
    const queue = [{x: sx, y: sy}];
    visited.add(sx + ',' + sy);
    let count = 0;

    while (queue.length > 0 && count < maxCells) {
        const cur = queue.shift();
        count++;

        const dirs = [{x:0,y:-1},{x:0,y:1},{x:-1,y:0},{x:1,y:0}];
        for (const d of dirs) {
            const nx = cur.x + d.x;
            const ny = cur.y + d.y;
            const key = nx + ',' + ny;
            if (visited.has(key)) continue;
            if (isWall(nx, ny)) continue;
            if (onBody(nx, ny, ai.body)) continue; // can't traverse own body
            // For player body, count as traversable (AI can reach the space, just can't move there)
            // Actually, treat player body as obstacle for safety calculation
            if (collidesWithPlayer(nx, ny)) continue;
            visited.add(key);
            queue.push({x: nx, y: ny});
        }
    }
    return count;
}

/* ═══════════════════════════════════
   Drawing
   ═══════════════════════════════════ */
function draw() {
    // ── Background ──
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // ── Grid lines ──
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= CANVAS_W; x += CELL_SIZE) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_H);
        ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_H; y += CELL_SIZE) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_W, y);
        ctx.stroke();
    }

    // ── Player snake ──
    drawSnake(player, true);

    // ── AI snake ──
    drawSnake(ai, false);

    // ── Food (pulsing) ──
    drawFood();
}

function drawSnake(snakeObj, isPlayer) {
    const len = snakeObj.body.length;

    for (let i = len - 1; i >= 0; i--) {
        const seg = snakeObj.body[i];
        const x = seg.x * CELL_SIZE;
        const y = seg.y * CELL_SIZE;

        // Color gradient: head is bright, tail fades
        const t = len > 1 ? i / (len - 1) : 0; // 0=head, 1=tail

        if (isPlayer) {
            // Green gradient
            const r = Math.floor(0 + 0 * t);
            const g = Math.floor(255 - 100 * t);
            const b = Math.floor(0 + 50 * t);
            ctx.fillStyle = `rgb(${r},${g},${b})`;
        } else {
            // Blue gradient
            const r = Math.floor(0 + 50 * t);
            const g = Math.floor(204 - 80 * t);
            const b = Math.floor(255 - 50 * t);
            ctx.fillStyle = `rgb(${r},${g},${b})`;
        }

        // Rounded rect with slight inset for "cell" look
        const inset = 1;
        const radius = 3;
        const w = CELL_SIZE - inset * 2;
        const h = CELL_SIZE - inset * 2;
        const rx = x + inset + radius;
        const ry = y + inset + radius;

        ctx.beginPath();
        ctx.moveTo(rx, y + inset);
        ctx.lineTo(x + inset + w - radius, y + inset);
        ctx.quadraticCurveTo(x + inset + w, y + inset, x + inset + w, y + inset + radius);
        ctx.lineTo(x + inset + w, y + inset + h - radius);
        ctx.quadraticCurveTo(x + inset + w, y + inset + h, x + inset + w - radius, y + inset + h);
        ctx.lineTo(rx, y + inset + h);
        ctx.quadraticCurveTo(x + inset, y + inset + h, x + inset, y + inset + h - radius);
        ctx.lineTo(x + inset, y + inset + radius);
        ctx.quadraticCurveTo(x + inset, y + inset, x + inset + radius, y + inset);
        ctx.closePath();
        ctx.fill();

        // Glow on head
        if (i === 0) {
            ctx.save();
            ctx.shadowColor = snakeObj.glowColor;
            ctx.shadowBlur = 12;
            ctx.fillStyle = snakeObj.color;
            ctx.fillRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4);
            ctx.restore();
        }
    }

    // Eyes on head
    const head = snakeObj.body[0];
    const hx = head.x * CELL_SIZE + CELL_SIZE / 2;
    const hy = head.y * CELL_SIZE + CELL_SIZE / 2;
    const eyeOff = 3;
    const eyeR = 2.5;

    let e1x, e1y, e2x, e2y;
    const d = snakeObj.dir;

    if (d.x === 1) { // right
        e1x = hx + 2; e1y = hy - eyeOff;
        e2x = hx + 2; e2y = hy + eyeOff;
    } else if (d.x === -1) { // left
        e1x = hx - 2; e1y = hy - eyeOff;
        e2x = hx - 2; e2y = hy + eyeOff;
    } else if (d.y === -1) { // up
        e1x = hx - eyeOff; e1y = hy - 2;
        e2x = hx + eyeOff; e2y = hy - 2;
    } else { // down
        e1x = hx - eyeOff; e1y = hy + 2;
        e2x = hx + eyeOff; e2y = hy + 2;
    }

    // Eye whites
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(e1x, e1y, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(e2x, e2y, eyeR, 0, Math.PI * 2); ctx.fill();

    // Pupils
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(e1x + d.x * 1, e1y + d.y * 1, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(e2x + d.x * 1, e2y + d.y * 1, 1.2, 0, Math.PI * 2); ctx.fill();
}

function drawFood() {
    const fx = food.x * CELL_SIZE;
    const fy = food.y * CELL_SIZE;
    const inset = 2;
    const s = CELL_SIZE - inset * 2;

    // Pulse
    const pulse = 1 + Math.sin(foodPulse / 30 * Math.PI) * 0.15;

    // Glow behind (drawn first so it stays behind the square)
    ctx.save();
    ctx.shadowColor = '#ff2200';
    ctx.shadowBlur = 20 * pulse;
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(fx + inset, fy + inset, s, s);
    ctx.restore();

    // Core fill with linear gradient
    const core = ctx.createLinearGradient(fx, fy, fx + s, fy + s);
    core.addColorStop(0, '#ff6644');
    core.addColorStop(0.5, '#ff2200');
    core.addColorStop(1, '#cc0000');
    ctx.fillStyle = core;
    ctx.fillRect(fx + inset, fy + inset, s, s);

    // Highlight (top-left shine)
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(fx + inset + 2, fy + inset + 2, s * 0.35, 2);
    ctx.fillRect(fx + inset + 2, fy + inset + 2, 2, s * 0.35);

    // Sharp border
    ctx.strokeStyle = 'rgba(255, 120, 60, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(fx + inset + 0.5, fy + inset + 0.5, s - 1, s - 1);
    ctx.restore();
}

/* ── Game Over overlay ── */
function showGameOver(finalScore) {
    document.getElementById('finalScore').textContent = finalScore;
    document.getElementById('gameOver').style.display = 'flex';
}

function hideGameOver() {
    document.getElementById('gameOver').style.display = 'none';
}

/* ── Main loop (render) ── */
function renderLoop() {
    if (!gameOverState) draw();
    requestAnimationFrame(renderLoop);
}

/* ═══════════════════════════════════
   Input
   ═══════════════════════════════════ */
document.addEventListener('keydown', (e) => {
    const key = e.key;
    if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        if (player.dir.x !== -1) nextDirection = {x: 1, y: 0};
    } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        if (player.dir.x !== 1) nextDirection = {x: -1, y: 0};
    } else if (key === 'ArrowUp' || key === 'w' || key === 'W') {
        if (player.dir.y !== 1) nextDirection = {x: 0, y: -1};
    } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
        if (player.dir.y !== -1) nextDirection = {x: 0, y: 1};
    }
});

document.getElementById('restartBtn').addEventListener('click', startGame);

/* ═══════════════════════════════════
   Mobile Joystick Input
   ═══════════════════════════════════ */
let touchStartX = 0;
let touchStartY = 0;
let joystickActive = false;
const JOYSTICK_THRESHOLD = 5; // px before direction change registers

function handleDirectionChange(dx, dy) {
    // Determine dominant axis
    if (Math.abs(dx) > Math.abs(dy)) {
        // Horizontal movement
        if (dx > JOYSTICK_THRESHOLD && player.dir.x !== -1) nextDirection = {x: 1, y: 0};
        else if (dx < -JOYSTICK_THRESHOLD && player.dir.x !== 1) nextDirection = {x: -1, y: 0};
    } else {
        // Vertical movement
        if (dy > JOYSTICK_THRESHOLD && player.dir.y !== -1) nextDirection = {x: 0, y: 1};
        else if (dy < -JOYSTICK_THRESHOLD && player.dir.y !== 1) nextDirection = {x: 0, y: -1};
    }
}

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
    joystickActive = true;
}, {passive: false});

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (!joystickActive) return;
    
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;
    
    handleDirectionChange(dx, dy);
}, {passive: false});

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    joystickActive = false;
}, {passive: false});

/* ═══════════════════════════════════
   Responsive Setup
   ═══════════════════════════════════ */
window.addEventListener('resize', () => {
    resizeCanvas();
    // Redraw if game is active
    if (!gameOverState) draw();
});

// Initial resize
resizeCanvas();

/* ═══════════════════════════════════
   Boot
   ═══════════════════════════════════ */
startGame();
requestAnimationFrame(renderLoop);
