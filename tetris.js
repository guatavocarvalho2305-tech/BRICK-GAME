const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const $ = id => document.getElementById(id);
const scoreEl = $("score"), linesEl = $("lines"), bestEl = $("best");
const message = $("message"), msgTitle = $("msgTitle"), msgText = $("msgText");

const COLS = 10, ROWS = 20, S = 20;
const SHAPES = [
    [[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]],
    [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]],
    [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]]
];

let board, piece, score, lines, running = false, last = 0, acc = 0, raf;
let best = Number(localStorage.getItem("tetrisBest") || 0);
bestEl.textContent = best;

const newPiece = () => {
    const m = SHAPES[Math.floor(Math.random() * SHAPES.length)].map(r => [...r]);
    return { m, x: Math.floor((COLS - m[0].length) / 2), y: 0 };
};

const hit = (m, x, y) => m.some((r, j) => r.some((v, i) =>
    v && (x + i < 0 || x + i >= COLS || y + j >= ROWS || board[y + j][x + i])));

function cell(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * S + 1, y * S + 1, S - 2, S - 2);
}

function draw() {
    ctx.fillStyle = "#a8bd75";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < ROWS; y++)
        for (let x = 0; x < COLS; x++)
            cell(x, y, board[y][x] ? "#26351d" : "#9db26b");
    piece.m.forEach((r, j) => r.forEach((v, i) => v && cell(piece.x + i, piece.y + j, "#26351d")));
}

function lock() {
    piece.m.forEach((r, j) => r.forEach((v, i) => {
        if (v) board[piece.y + j][piece.x + i] = 1;
    }));
    board = board.filter(r => r.some(c => !c));
    const cleared = ROWS - board.length;
    while (board.length < ROWS) board.unshift(Array(COLS).fill(0));
    sfx(cleared ? "line" : "drop");
    if (cleared) {
        score += [0, 100, 300, 500, 800][cleared];
        lines += cleared;
        scoreEl.textContent = score;
        linesEl.textContent = lines;
    }
    piece = newPiece();
    if (hit(piece.m, piece.x, piece.y)) gameOver();
}

function down(soft) {
    if (!running) return;
    if (!hit(piece.m, piece.x, piece.y + 1)) {
        piece.y++;
        if (soft) { score++; scoreEl.textContent = score; }
    } else lock();
    draw();
}

function shift(dx) {
    if (running && !hit(piece.m, piece.x + dx, piece.y)) { piece.x += dx; draw(); sfx("move"); }
}

function rotate() {
    if (!running) return;
    const m = piece.m[0].map((_, i) => piece.m.map(r => r[i]).reverse());
    for (const k of [0, -1, 1, -2, 2]) {
        if (!hit(m, piece.x + k, piece.y)) { piece.m = m; piece.x += k; sfx("rotate"); break; }
    }
    draw();
}

function loop(t = 0) {
    if (!running) return;
    acc += Math.min(t - last, 100);
    last = t;
    if (acc > Math.max(100, 700 - lines * 30)) { acc = 0; down(false); }
    if (running) raf = requestAnimationFrame(loop);
}

function startGame() {
    cancelAnimationFrame(raf);
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    piece = newPiece();
    score = 0; lines = 0; acc = 0; last = performance.now();
    scoreEl.textContent = "0"; linesEl.textContent = "0";
    running = true;
    sfx("start");
    message.style.display = "none";
    draw();
    raf = requestAnimationFrame(loop);
}

function gameOver() {
    running = false;
    cancelAnimationFrame(raf);
    if (score > best) {
        best = score;
        localStorage.setItem("tetrisBest", best);
        bestEl.textContent = best;
    }
    sfx("over");
    msgTitle.textContent = "GAME OVER";
    msgText.textContent = `PONTOS: ${score} | LINHAS: ${lines}`;
    $("start").textContent = "JOGAR NOVAMENTE";
    message.style.display = "flex";
}

$("left").onclick = () => shift(-1);
$("right").onclick = () => shift(1);
$("rotate").onclick = rotate;
$("down").onclick = () => down(true);
$("start").onclick = startGame;
$("restart").onclick = startGame;

document.addEventListener("keydown", e => {
    const k = e.key;
    if (k.startsWith("Arrow")) e.preventDefault();
    if (k === "ArrowLeft" || k === "a") shift(-1);
    if (k === "ArrowRight" || k === "d") shift(1);
    if (k === "ArrowUp" || k === "w") rotate();
    if (k === "ArrowDown" || k === "s") down(true);
});

board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
piece = newPiece();
draw();
